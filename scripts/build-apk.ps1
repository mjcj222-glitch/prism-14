$ErrorActionPreference = 'Stop'
$sdkBase = "$env:LOCALAPPDATA\Android"
$env:JAVA_HOME = "$sdkBase\jdk-21"
$env:ANDROID_HOME = "$sdkBase\Sdk"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"

Write-Host "[1/3] Building web app..."
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[2/3] Syncing Capacitor Android assets..."
npx cap sync android
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "[3/3] Building Android Debug APK..."
Push-Location android
$built = $false
try {
  for ($attempt = 1; $attempt -le 4; $attempt++) {
    Write-Host "Gradle assembleDebug attempt $attempt/4..."
    .\gradlew.bat assembleDebug --no-daemon --max-workers=1
    if ($LASTEXITCODE -eq 0) {
      $built = $true
      break
    }
    Write-Host "Transient Gradle Windows transform lock detected; retrying..."
  }
} finally {
  Pop-Location
}

if (-not $built) {
  throw "Gradle assembleDebug failed after 4 attempts."
}

New-Item -ItemType Directory -Force -Path "releases" | Out-Null
Copy-Item "android\app\build\outputs\apk\debug\app-debug.apk" "PRISM14.apk" -Force
Copy-Item "android\app\build\outputs\apk\debug\app-debug.apk" "releases\PRISM14.apk" -Force
$apkInfo = Get-Item "releases\PRISM14.apk"
Write-Host "APK_BUILT: $($apkInfo.FullName) ($([math]::Round($apkInfo.Length / 1MB, 2)) MB)"
