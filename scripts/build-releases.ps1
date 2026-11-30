$ErrorActionPreference = 'Stop'

Write-Host "[1/4] Running unit tests..."
npm test
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[2/4] Building production Web bundle (dist/)..."
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

New-Item -ItemType Directory -Force -Path "releases" | Out-Null

Add-Type -AssemblyName System.IO.Compression.FileSystem

function New-ZipWithRetry([string]$sourceDir, [string]$zipPath) {
  $fullSource = (Resolve-Path $sourceDir).Path
  $fullZip = [System.IO.Path]::GetFullPath($zipPath)
  for ($attempt = 1; $attempt -le 5; $attempt++) {
    try {
      if (Test-Path $fullZip) { Remove-Item -Force $fullZip }
      [System.IO.Compression.ZipFile]::CreateFromDirectory(
        $fullSource,
        $fullZip,
        [System.IO.Compression.CompressionLevel]::Optimal,
        $false
      )
      return
    } catch {
      Write-Host "Transient file lock during zip attempt $attempt/5; retrying..."
      Start-Sleep -Milliseconds 600
    }
  }
  throw "Failed to create zip $zipPath after 5 attempts."
}

# 1. Web Release Package (releases/PRISM14-Web + releases/PRISM14-Web.zip)
Write-Host "[3/4] Packaging Web version (releases/PRISM14-Web.zip)..."
$webDir = "releases\PRISM14-Web"
if (Test-Path $webDir) { Remove-Item -Recurse -Force $webDir }
Copy-Item -Recurse -Force "dist" $webDir
$webZip = "releases\PRISM14-Web.zip"
New-ZipWithRetry $webDir $webZip

# 2. Windows PC Playable Package (releases/PRISM14-PC + releases/PRISM14-PC.zip)
Write-Host "[4/4] Packaging Windows PC Playable version (releases/PRISM14-PC.zip)..."
$pcDir = "releases\PRISM14-PC"
if (Test-Path $pcDir) { Remove-Item -Recurse -Force $pcDir }
New-Item -ItemType Directory -Force -Path $pcDir | Out-Null
Copy-Item -Recurse -Force "dist" "$pcDir\app"
Copy-Item -Force "scripts\pc-launcher\PRISM14.bat" "$pcDir\PRISM14.bat"
Copy-Item -Force "scripts\pc-launcher\server.ps1" "$pcDir\server.ps1"
@"
PRISM 14 : 운명의 공명 — Windows PC 실행 가이드
==============================================
1. 이 폴더의 [PRISM14.bat] 파일을 더블클릭하면 별도 설치(Node.js 등) 없이
   전용 데스크톱 창으로 게임이 바로 실행됩니다!
2. 게임 진행 내역(해금 캐릭터, 오라클 축복, 도감, 자동 저장 런)은
   PC에 자동으로 영구 저장됩니다.
3. 게임 창을 닫으면 로컬 서버도 자동으로 종료됩니다.
"@ | Set-Content -Encoding UTF8 "$pcDir\실행방법.txt"

$pcZip = "releases\PRISM14-PC.zip"
New-ZipWithRetry $pcDir $pcZip

$webInfo = Get-Item $webZip
$pcInfo = Get-Item $pcZip
Write-Host "WEB_BUILT: $($webInfo.FullName) ($([math]::Round($webInfo.Length / 1MB, 2)) MB)"
Write-Host "PC_BUILT:  $($pcInfo.FullName) ($([math]::Round($pcInfo.Length / 1MB, 2)) MB)"
