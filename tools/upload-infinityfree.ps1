<#
.SYNOPSIS
  Uploads the contents of dist/ to the htdocs folder of an InfinityFree hosting account over FTP.

.DESCRIPTION
  The FTP password is typed by the owner at a hidden prompt. It is used only for the FTP connection of this
  script: it is not written to a file, not printed and not given to any other program.
  (Plain FTP is the only protocol the free InfinityFree plan offers, so the password is not encrypted on the wire.)

  Find the three values in the InfinityFree client area (dash.infinityfree.com) -> your account -> "FTP Details":
    * FTP username   e.g. if0_12345678
    * FTP hostname   ftpupload.net
    * FTP password   the hosting account password (not the password of the client area)

.EXAMPLE
  node build.mjs --release
  powershell -ExecutionPolicy Bypass -File .\tools\upload-infinityfree.ps1 -User if0_12345678

.EXAMPLE
  # show what would be uploaded, without connecting
  powershell -ExecutionPolicy Bypass -File .\tools\upload-infinityfree.ps1 -User if0_12345678 -DryRun

.NOTES
  Automated tests of this script may supply the password in the environment variable TSIS_FTP_PASSWORD.
  Do not use that variable for a real password.
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$User,
  [string]$FtpHost = 'ftpupload.net',
  [int]$Port = 21,
  [string]$Source = '',
  [string]$RemoteRoot = '/htdocs',
  [switch]$DryRun,
  [switch]$AllowDevBuild
)

$ErrorActionPreference = 'Stop'

# $PSScriptRoot is empty inside a param() default in Windows PowerShell 5.1, so the default is computed here
$here = $PSScriptRoot
if (-not $here) { $here = Split-Path -Parent $MyInvocation.MyCommand.Path }
if (-not $Source) { $Source = Join-Path $here '..\dist' }

# --- 1. check what is about to be published -------------------------------------------------------------
if (-not (Test-Path -LiteralPath $Source)) { throw "Folder not found: $Source. Run 'node build.mjs --release' first." }
$Source = (Resolve-Path -LiteralPath $Source).Path
if (-not (Test-Path -LiteralPath (Join-Path $Source 'index.html'))) { throw "No index.html in $Source. Run 'node build.mjs --release' first." }
if (-not $AllowDevBuild -and -not (Test-Path -LiteralPath (Join-Path $Source 'sitemap.xml'))) {
  throw "dist has no sitemap.xml, so it was built without a public address. Put the https address into siteUrl in site.config.json, run 'node build.mjs --release', then upload again."
}

# .htaccess goes last: it changes how the server treats every other file
$files = Get-ChildItem -LiteralPath $Source -Recurse -File -Force |
  Sort-Object @{ Expression = { $_.Name -eq '.htaccess' } }, FullName
if ($files.Count -eq 0) { throw "No files found in $Source" }
$totalBytes = ($files | Measure-Object -Property Length -Sum).Sum
Write-Host ("{0} files, {1:N0} KB, from {2}" -f $files.Count, ($totalBytes / 1KB), $Source)
Write-Host ("target: ftp://{0}:{1}{2}   user: {3}" -f $FtpHost, $Port, $RemoteRoot, $User)

if ($DryRun) {
  foreach ($f in $files) {
    $rel = $f.FullName.Substring($Source.Length).TrimStart('\', '/').Replace('\', '/')
    Write-Host ("  would upload {0}/{1}" -f $RemoteRoot, $rel)
  }
  Write-Host 'Dry run: nothing was sent.'
  return
}

# --- 2. password: hidden prompt, kept only in memory ---------------------------------------------------
if ($env:TSIS_FTP_PASSWORD) {
  $secure = ConvertTo-SecureString $env:TSIS_FTP_PASSWORD -AsPlainText -Force
} else {
  $secure = Read-Host -Prompt "FTP password for $User (typing is hidden)" -AsSecureString
}
$cred = New-Object System.Net.NetworkCredential($User, $secure)

# --- 3. small FTP helpers -------------------------------------------------------------------------------
function New-FtpRequest([string]$RemotePath, [string]$Method) {
  $segments = @($RemotePath.Split('/') | Where-Object { $_ -ne '' } | ForEach-Object { [Uri]::EscapeDataString($_) })
  $uri = 'ftp://{0}:{1}/{2}' -f $FtpHost, $Port, ($segments -join '/')
  $req = [System.Net.FtpWebRequest]::Create($uri)
  $req.Credentials = $cred
  $req.Method = $Method
  $req.UseBinary = $true
  $req.UsePassive = $true
  $req.EnableSsl = $false
  $req.Timeout = 30000
  $req.ReadWriteTimeout = 60000
  return $req
}

$madeDirs = @{}
function Confirm-RemoteDirectory([string]$RemoteDir) {
  $path = ''
  foreach ($part in @($RemoteDir.Split('/') | Where-Object { $_ -ne '' })) {
    $path = "$path/$part"
    if ($madeDirs.ContainsKey($path)) { continue }
    try {
      $resp = (New-FtpRequest $path ([System.Net.WebRequestMethods+Ftp]::MakeDirectory)).GetResponse()
      $resp.Close()
    } catch [System.Net.WebException] {
      # 550 / 553 / 521 normally mean "already exists"; a real permission problem shows up at the upload that follows
      $r = $_.Exception.Response
      if ($null -eq $r -or @(550, 553, 521) -notcontains [int]$r.StatusCode) { throw }
    }
    $madeDirs[$path] = $true
  }
}

function Send-RemoteFile([string]$LocalPath, [string]$RemotePath) {
  $req = New-FtpRequest $RemotePath ([System.Net.WebRequestMethods+Ftp]::UploadFile)
  $bytes = [System.IO.File]::ReadAllBytes($LocalPath)
  $req.ContentLength = $bytes.Length
  $stream = $req.GetRequestStream()
  try { $stream.Write($bytes, 0, $bytes.Length) } finally { $stream.Close() }
  $resp = $req.GetResponse()
  $code = [int]$resp.StatusCode
  $resp.Close()
  return $code
}

# --- 4. upload ------------------------------------------------------------------------------------------
$ok = 0
$failed = New-Object System.Collections.Generic.List[string]
try {
  Confirm-RemoteDirectory $RemoteRoot
} catch {
  Write-Host ("Could not log in to ftp://{0}:{1} or open {2}." -f $FtpHost, $Port, $RemoteRoot) -ForegroundColor Red
  Write-Host ("Server answer: {0}" -f $_.Exception.Message) -ForegroundColor Red
  Write-Host 'Check the user name and the password. The FTP password is the hosting account password under "FTP Details", not the password of the client area. If the connection only times out, use FileZilla instead.' -ForegroundColor Red
  exit 1
}
foreach ($f in $files) {
  $rel = $f.FullName.Substring($Source.Length).TrimStart('\', '/').Replace('\', '/')
  $remote = "$RemoteRoot/$rel"
  $remoteDir = $remote.Substring(0, $remote.LastIndexOf('/'))
  try {
    Confirm-RemoteDirectory $remoteDir
    $code = Send-RemoteFile $f.FullName $remote
    $ok++
    Write-Host ("  ok  {0}  ({1} bytes, FTP {2})" -f $remote, $f.Length, $code)
  } catch {
    $failed.Add($remote)
    Write-Host ("  FAILED  {0}: {1}" -f $remote, $_.Exception.Message) -ForegroundColor Red
    if ($failed.Count -ge 3) { Write-Host 'Stopping after 3 failures (wrong user name or password?).' -ForegroundColor Red; break }
  }
}

# --- 5. show what is on the server now -----------------------------------------------------------------
try {
  $resp = (New-FtpRequest $RemoteRoot ([System.Net.WebRequestMethods+Ftp]::ListDirectory)).GetResponse()
  $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
  $listing = $reader.ReadToEnd()
  $reader.Close(); $resp.Close()
  Write-Host ("Server folder {0} now contains:" -f $RemoteRoot)
  $listing -split "`r?`n" | Where-Object { $_ } | ForEach-Object { Write-Host "  $_" }
} catch {
  Write-Host ("(could not list {0}: {1})" -f $RemoteRoot, $_.Exception.Message)
}

Write-Host ("Done: {0} of {1} files uploaded." -f $ok, $files.Count)
if ($failed.Count -gt 0) { Write-Host ("Not uploaded: {0}" -f ($failed -join ', ')) -ForegroundColor Red; exit 1 }
Write-Host 'Open your site address in a browser and check the three languages.'
