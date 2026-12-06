param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^\d+\.\d+\.\d+(\.\d+)?$')]
    [string]$Version,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[A-Fa-f0-9]{64}$')]
    [string]$Sha256,

    [string]$InstallerUrl = "https://github.com/FIMARx/winpenguins/releases/download/v$Version/WinPenguins.exe",

    [string]$ReleaseDate = "",

    [string]$OutputDir = ""
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

$repoRoot = Split-Path -Parent $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($OutputDir)) {
    $OutputDir = Join-Path $repoRoot "packaging\winget\manifests\f\FIMARx\WinPenguins\$Version"
}

if ([string]::IsNullOrWhiteSpace($ReleaseDate)) {
    $ReleaseDate = (Get-Date).ToUniversalTime().ToString('yyyy-MM-dd')
}

New-Item -ItemType Directory -Path $OutputDir -Force | Out-Null

$shaUpper = $Sha256.ToUpperInvariant()
$releaseNotesUrl = "https://github.com/FIMARx/winpenguins/releases/tag/v$Version"

$versionManifest = @"
# Created using WinPenguins release pipeline
# yaml-language-server: `$schema=https://aka.ms/winget-manifest.version.1.28.0.schema.json

PackageIdentifier: FIMARx.WinPenguins
PackageVersion: $Version
DefaultLocale: en-US
ManifestType: version
ManifestVersion: 1.28.0
"@

$installerManifest = @"
# Created using WinPenguins release pipeline
# yaml-language-server: `$schema=https://aka.ms/winget-manifest.installer.1.28.0.schema.json

PackageIdentifier: FIMARx.WinPenguins
PackageVersion: $Version
InstallerLocale: en-US
Platform:
- Windows.Desktop
MinimumOSVersion: 10.0.19041.0
InstallerType: portable
Commands:
- winpenguins
ReleaseDate: $ReleaseDate
Installers:
- Architecture: x64
  InstallerUrl: $InstallerUrl
  InstallerSha256: $shaUpper
ManifestType: installer
ManifestVersion: 1.28.0
"@

$localeManifest = @"
# Created using WinPenguins release pipeline
# yaml-language-server: `$schema=https://aka.ms/winget-manifest.defaultLocale.1.28.0.schema.json

PackageIdentifier: FIMARx.WinPenguins
PackageVersion: $Version
PackageLocale: en-US
Publisher: FIMARx
PublisherUrl: https://github.com/FIMARx/winpenguins
PublisherSupportUrl: https://github.com/FIMARx/winpenguins/issues
Author: Michael Vines, WinPenguins Contributors
PackageName: WinPenguins
PackageUrl: https://fimarx.com/winpenguins/
License: GPL-2.0-only
LicenseUrl: https://github.com/FIMARx/winpenguins/blob/master/COPYING.txt
Copyright: Copyright (c) Michael Vines and WinPenguins Contributors
ShortDescription: Modern Windows 10/11 Direct2D desktop penguins companion overlay with unique personalities, crew roles, and interactive toys.
Description: |-
  WinPenguins (Modern Windows 11 Edition) is a hardware-accelerated .NET 10 Direct2D + DirectComposition rebuild of classic XPenguins/WinPenguins.
  Animated penguins walk across open windows and taskbars, climb edges, parachute down, react with 100 unique names and personalities, play with Fish Snacks, Trampolines, and Twin Portals, dance to Windows music, and stay click-through everywhere else.
Moniker: winpenguins
Tags:
- desktop-pet
- direct2d
- overlay
- penguins
- toys
- windows-11
- xpenguins
ReleaseNotesUrl: $releaseNotesUrl
Documentations:
- DocumentLabel: Website
  DocumentUrl: https://fimarx.com/winpenguins/
- DocumentLabel: Source Repository
  DocumentUrl: https://github.com/FIMARx/winpenguins
ManifestType: defaultLocale
ManifestVersion: 1.28.0
"@

$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Join-Path $OutputDir 'FIMARx.WinPenguins.yaml'), $versionManifest.Replace("`r`n", "`n") + "`n", $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $OutputDir 'FIMARx.WinPenguins.installer.yaml'), $installerManifest.Replace("`r`n", "`n") + "`n", $utf8NoBom)
[System.IO.File]::WriteAllText((Join-Path $OutputDir 'FIMARx.WinPenguins.locale.en-US.yaml'), $localeManifest.Replace("`r`n", "`n") + "`n", $utf8NoBom)

Write-Host "Generated WinGet 1.28.0 manifests for FIMARx.WinPenguins v$Version in $OutputDir" -ForegroundColor Green
