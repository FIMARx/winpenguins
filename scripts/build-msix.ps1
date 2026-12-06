param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^\d+\.\d+\.\d+(\.\d+)?$')]
    [string]$Version,

    [string]$ExecutablePath = "",

    [string]$OutputPath = "",

    [string]$PackageName = "FIMARx.WinPenguins",

    [string]$Publisher = "CN=FIMARx",

    [string]$PublisherDisplayName = "FIMARx",

    [switch]$StageOnly
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
$msixSourceDir = Join-Path $repoRoot 'packaging\msix'
$templatePath = Join-Path $msixSourceDir 'AppxManifest.template.xml'
$assetsDir = Join-Path $msixSourceDir 'Assets'

if ([string]::IsNullOrWhiteSpace($ExecutablePath)) {
    $ExecutablePath = Join-Path $repoRoot 'publish\WinPenguins.exe'
}

if ([string]::IsNullOrWhiteSpace($OutputPath)) {
    $OutputPath = Join-Path $repoRoot "publish\WinPenguins-v$Version-x64.msix"
}

if (-not (Test-Path $templatePath)) {
    throw "MSIX manifest template not found: $templatePath"
}

if (-not (Test-Path $assetsDir)) {
    throw "MSIX assets directory not found: $assetsDir"
}

if (-not $StageOnly -and -not (Test-Path $ExecutablePath)) {
    throw "Executable not found: $ExecutablePath. Run dotnet publish first or pass -ExecutablePath."
}

# MSIX requires a 4-part version (Major.Minor.Build.Revision)
$parts = $Version.Split('.')
if ($parts.Count -eq 3) {
    $msixVersion = "$Version.0"
}
else {
    $msixVersion = $Version
}

$workDir = Join-Path ([System.IO.Path]::GetTempPath()) ("winpenguins-msix-" + [Guid]::NewGuid().ToString('N'))
$stageDir = Join-Path $workDir 'stage'
$stageAssetsDir = Join-Path $stageDir 'Assets'

try {
    New-Item -ItemType Directory -Path $stageAssetsDir -Force | Out-Null

    # Copy visual assets (skip SplashScreen.png which is optional and unused by desktop-bridge manifest)
    Get-ChildItem -Path $assetsDir -Filter '*.png' | Where-Object { $_.Name -ne 'SplashScreen.png' } | ForEach-Object {
        Copy-Item -Path $_.FullName -Destination (Join-Path $stageAssetsDir $_.Name) -Force
    }

    $requiredAssets = @(
        'StoreLogo.png',
        'Square44x44Logo.png',
        'Square150x150Logo.png',
        'Wide310x150Logo.png'
    )
    foreach ($asset in $requiredAssets) {
        if (-not (Test-Path (Join-Path $stageAssetsDir $asset))) {
            throw "Required MSIX visual asset missing: Assets\$asset"
        }
    }

    if (Test-Path $ExecutablePath) {
        Copy-Item -Path $ExecutablePath -Destination (Join-Path $stageDir 'WinPenguins.exe') -Force
    }

    # Render AppxManifest.xml with XML-escaped Partner Center identity values
    $manifestText = [System.IO.File]::ReadAllText($templatePath)
    $manifestText = $manifestText.Replace('{{PACKAGE_NAME}}', [System.Security.SecurityElement]::Escape($PackageName))
    $manifestText = $manifestText.Replace('{{PUBLISHER}}', [System.Security.SecurityElement]::Escape($Publisher))
    $manifestText = $manifestText.Replace('{{PUBLISHER_DISPLAY_NAME}}', [System.Security.SecurityElement]::Escape($PublisherDisplayName))
    $manifestText = $manifestText.Replace('{{VERSION}}', [System.Security.SecurityElement]::Escape($msixVersion))

    $manifestPath = Join-Path $stageDir 'AppxManifest.xml'
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    [System.IO.File]::WriteAllText($manifestPath, $manifestText, $utf8NoBom)

    # Validate XML well-formedness before invoking SDK tools
    [xml]$parsedManifest = Get-Content -Path $manifestPath -Raw
    if ($parsedManifest.Package.Identity.Version -ne $msixVersion) {
        throw "Rendered AppxManifest.xml version mismatch."
    }

    Write-Host "Staged MSIX package layout:" -ForegroundColor Cyan
    Write-Host "  PackageName:          $PackageName"
    Write-Host "  Publisher:            $Publisher"
    Write-Host "  PublisherDisplayName: $PublisherDisplayName"
    Write-Host "  MSIX Version:         $msixVersion"

    if ($StageOnly) {
        Write-Host "StageOnly succeeded (XML valid, all required assets verified)." -ForegroundColor Green
        return
    }

    # Locate Windows 10/11 SDK tools (makepri.exe + makeappx.exe)
    $kitsRoot = Join-Path ${env:ProgramFiles(x86)} 'Windows Kits\10\bin'
    if (-not (Test-Path $kitsRoot)) {
        throw "Windows 10/11 SDK not found under '$kitsRoot'. Install the Windows SDK or run on GitHub Actions windows-latest."
    }

    $sdkBinDirs = Get-ChildItem -Path $kitsRoot -Directory |
        Where-Object { $_.Name -match '^\d+\.\d+\.\d+\.\d+$' } |
        Sort-Object { [Version]$_.Name } -Descending

    $makeAppx = $null
    $makePri = $null
    foreach ($dir in $sdkBinDirs) {
        $candidateAppx = Join-Path $dir.FullName 'x64\makeappx.exe'
        $candidatePri = Join-Path $dir.FullName 'x64\makepri.exe'
        if ((Test-Path $candidateAppx) -and (Test-Path $candidatePri)) {
            $makeAppx = $candidateAppx
            $makePri = $candidatePri
            break
        }
    }

    if (-not $makeAppx -or -not $makePri) {
        throw "Could not find x64 makeappx.exe and makepri.exe under '$kitsRoot'."
    }

    Write-Host "Using Windows SDK tools:" -ForegroundColor Cyan
    Write-Host "  MakePRI:  $makePri"
    Write-Host "  MakeAppx: $makeAppx"

    # Keep priconfig.xml outside stageDir so it is not bundled into the .msix
    $priConfigPath = Join-Path $workDir 'priconfig.xml'
    $priOutputPath = Join-Path $stageDir 'resources.pri'

    & $makePri createconfig /cf $priConfigPath /dq en-US /o
    if ($LASTEXITCODE -ne 0) {
        throw "makepri.exe createconfig failed with exit code $LASTEXITCODE"
    }

    & $makePri new /pr $stageDir /cf $priConfigPath /mn $manifestPath /of $priOutputPath /o
    if ($LASTEXITCODE -ne 0) {
        throw "makepri.exe new failed with exit code $LASTEXITCODE"
    }

    $outputParent = Split-Path -Parent $OutputPath
    if (-not [string]::IsNullOrWhiteSpace($outputParent)) {
        New-Item -ItemType Directory -Path $outputParent -Force | Out-Null
    }

    & $makeAppx pack /v /o /d $stageDir /p $OutputPath
    if ($LASTEXITCODE -ne 0) {
        throw "makeappx.exe pack failed with exit code $LASTEXITCODE"
    }

    if (-not (Test-Path $OutputPath)) {
        throw "Expected MSIX output was not created: $OutputPath"
    }

    $sizeMb = [Math]::Round((Get-Item $OutputPath).Length / 1MB, 2)
    Write-Host "Built MSIX package: $OutputPath ($sizeMb MB)" -ForegroundColor Green
}
finally {
    if (Test-Path $workDir) {
        Remove-Item -Path $workDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}
