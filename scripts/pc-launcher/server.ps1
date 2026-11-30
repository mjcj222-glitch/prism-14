param(
  [switch]$SelfTest
)

$ErrorActionPreference = 'Stop'
$appRoot = Join-Path $PSScriptRoot 'app'
if (-not (Test-Path (Join-Path $appRoot 'index.html'))) {
  Write-Error "app\index.html not found in $appRoot"
  exit 1
}

# Pick an available free TCP port on loopback
$tcp = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 0)
$tcp.Start()
$port = $tcp.LocalEndpoint.Port
$tcp.Stop()

$prefix = "http://127.0.0.1:$port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$listener.Start()

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.mjs'  = 'application/javascript; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.svg'  = 'image/svg+xml'
  '.ico'  = 'image/x-icon'
  '.woff2'= 'font/woff2'
  '.mp3'  = 'audio/mpeg'
  '.ogg'  = 'audio/ogg'
  '.wav'  = 'audio/wav'
}

function Find-ChromiumBrowser {
  $candidates = @(
    "$env:ProgramFiles(x86)\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "$env:ProgramFiles(x86)\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  )
  foreach ($p in $candidates) {
    if ($p -and (Test-Path $p)) { return $p }
  }
  return $null
}

$browserProc = $null
if (-not $SelfTest) {
  $browserExe = Find-ChromiumBrowser
  if ($browserExe) {
    $profileDir = Join-Path $env:LOCALAPPDATA 'PRISM14\DesktopProfile'
    New-Item -ItemType Directory -Force -Path $profileDir | Out-Null
    $args = @(
      "--app=$prefix",
      "--window-size=1300,770",
      "--user-data-dir=`"$profileDir`"",
      "--no-first-run",
      "--disable-features=TranslateUI"
    )
    $browserProc = Start-Process -FilePath $browserExe -ArgumentList $args -PassThru
  } else {
    Start-Process $prefix
  }
}

# Start async request listener
$pendingTask = $listener.GetContextAsync()

if ($SelfTest) {
  $client = New-Object System.Net.WebClient
  $reqJob = Start-Job -ScriptBlock {
    param($u)
    $wc = New-Object System.Net.WebClient
    $wc.DownloadString($u)
  } -ArgumentList $prefix
}

$startedAt = Get-Date
$idleSince = $null
try {
  while ($listener.IsListening) {
    if ($pendingTask.Wait(200)) {
      $ctx = $pendingTask.Result
      $pendingTask = $listener.GetContextAsync()
      $idleSince = $null

      $relPath = [System.Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
      if ([string]::IsNullOrWhiteSpace($relPath)) { $relPath = 'index.html' }
      $relPath = $relPath -replace '/', '\'
      $fullPath = [System.IO.Path]::GetFullPath((Join-Path $appRoot $relPath))

      if ($fullPath.StartsWith($appRoot, [System.StringComparison]::OrdinalIgnoreCase) -and (Test-Path $fullPath -PathType Leaf)) {
        $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
        $ctx.Response.ContentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $bytes = [System.IO.File]::ReadAllBytes($fullPath)
        $ctx.Response.ContentLength64 = $bytes.Length
        $ctx.Response.StatusCode = 200
        $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
      } else {
        $ctx.Response.StatusCode = 404
      }
      $ctx.Response.OutputStream.Close()

      if ($SelfTest) {
        $html = Receive-Job -Job $reqJob -Wait
        Remove-Job -Job $reqJob
        if ($html -match 'PRISM 14') {
          Write-Host "SELF_TEST_OK: HTTP 200 served index.html ($($html.Length) chars) on $prefix"
          break
        } else {
          throw "SELF_TEST_FAILED: unexpected HTML"
        }
      }
    } elseif ($browserProc -and (((Get-Date) - $startedAt).TotalSeconds -ge 6)) {
      if ($browserProc.HasExited) {
        if (-not $idleSince) { $idleSince = Get-Date }
        if (((Get-Date) - $idleSince).TotalSeconds -ge 3) {
          break
        }
      }
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
