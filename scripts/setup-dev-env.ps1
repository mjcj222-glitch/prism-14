$ErrorActionPreference = 'Stop'

Write-Host "=================================================="
Write-Host "  PRISM 14 : Neon Oracle — Dev Environment Setup"
Write-Host "=================================================="

# 1. Verify Node.js & npm
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw "Node.js (v20+ LTS) is required. Install from https://nodejs.org/ and re-run this script."
}
Write-Host "[1/4] Node $(node -v) / npm $(npm -v) detected. Installing npm packages..."
npm ci
if ($LASTEXITCODE -ne 0) { npm install }

# 2. Portable Temurin JDK 21 + Android CLI Tools + SDK 36
$sdkBase = "$env:LOCALAPPDATA\Android"
$jdkDir = "$sdkBase\jdk-21"
$sdkDir = "$sdkBase\Sdk"
$dlDir = "$sdkBase\downloads"
New-Item -ItemType Directory -Force -Path $dlDir, "$sdkDir\cmdline-tools" | Out-Null

if (-not (Test-Path "$jdkDir\bin\java.exe")) {
  Write-Host "[2/4] Downloading portable Eclipse Temurin JDK 21..."
  New-Item -ItemType Directory -Force -Path $jdkDir | Out-Null
  curl.exe -fSL "https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jdk/hotspot/normal/eclipse" -o "$dlDir\jdk21.zip"
  tar -xf "$dlDir\jdk21.zip" -C $jdkDir --strip-components=1
} else {
  Write-Host "[2/4] Portable JDK 21 already installed."
}

$androidCli = "$sdkDir\cmdline-tools\latest\bin\android.exe"
if (-not (Test-Path $androidCli)) {
  Write-Host "[3/4] Downloading latest Android Command-line Tools..."
  $xml = curl.exe -sL "https://dl.google.com/android/repository/repository2-3.xml"
  $best = [regex]::Matches($xml, 'commandlinetools-win-([0-9]+)_latest\.zip') |
    Sort-Object { [long]$_.Groups[1].Value } -Descending |
    Select-Object -First 1
  $zipName = if ($best) { $best.Value } else { 'commandlinetools-win-16111833_latest.zip' }
  curl.exe -fSL "https://dl.google.com/android/repository/$zipName" -o "$dlDir\cmdline-tools-latest.zip"
  Remove-Item -Recurse -Force "$sdkDir\cmdline-tools\*" -ErrorAction SilentlyContinue
  tar -xf "$dlDir\cmdline-tools-latest.zip" -C "$sdkDir\cmdline-tools"
  New-Item -ItemType Directory -Force -Path "$sdkDir\cmdline-tools\latest" | Out-Null
  Copy-Item -Recurse -Force "$sdkDir\cmdline-tools\cmdline-tools\*" "$sdkDir\cmdline-tools\latest\"
}

$env:JAVA_HOME = $jdkDir
$env:ANDROID_HOME = $sdkDir
$env:PATH = "$jdkDir\bin;$env:PATH"

if (-not (Test-Path "$sdkDir\platforms\android-36") -or -not (Test-Path "$sdkDir\build-tools\36.0.0")) {
  Write-Host "[3/4] Installing Android SDK 36 platform, build-tools, and platform-tools..."
  & $androidCli sdk install --sdk="$sdkDir" "platform-tools" "platforms;android-36" "build-tools;36.0.0"
} else {
  Write-Host "[3/4] Android SDK 36 already installed."
}

# Generate machine-specific android/local.properties
$escapedSdk = $sdkDir.Replace('\', '\\')
Set-Content -Path "android\local.properties" -Value "sdk.dir=$escapedSdk" -Encoding ASCII

# 4. Run tests to verify everything works cleanly
Write-Host "[4/4] Running Vitest engine tests & TypeScript check..."
npm test
npm run build

Write-Host ""
Write-Host "Setup complete! Available commands:"
Write-Host "  npm run dev                                        # Start web dev server (http://localhost:5173)"
Write-Host "  npm test                                           # Run Vitest unit tests"
Write-Host "  powershell -ExecutionPolicy Bypass -File scripts\build-apk.ps1  # Build PRISM14.apk"
