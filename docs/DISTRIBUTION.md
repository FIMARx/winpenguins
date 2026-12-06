# Distribution, Microsoft Store MSIX & WinGet Guide

WinPenguins ships as a standalone single-file `win-x64` executable (`WinPenguins.exe`) and a Microsoft Store-ready MSIX package (`WinPenguins-vX.Y.Z-x64.msix`), both compiled automatically from source in [GitHub Actions](../.github/workflows/ci-release.yml).

---

## 1. Microsoft Store (Free Individual Developer — Automatic Microsoft Signing)

Publishing through the Microsoft Store is **free ($0 registration for individual developers)** and completely eliminates Windows Defender SmartScreen warnings because **Microsoft signs your uploaded `.msix` automatically with its own Store certificate** during certification.

### Ready-to-use packaging files in this repository
- Manifest template: [packaging/msix/AppxManifest.template.xml](../packaging/msix/AppxManifest.template.xml) (`packagedClassicApp` + `runFullTrust` + `winpenguins.exe` app execution alias)
- Store & Windows 11 visual assets: `packaging/msix/Assets/` (including `300x300` Store icon `Square150x150Logo.scale-200.png`, wide colony tile `Wide310x150Logo.scale-200.png`, and transparent unplated taskbar icons)
- MSIX packager script: [scripts/build-msix.ps1](../scripts/build-msix.ps1) (runs `makepri.exe` + `makeappx.exe`)
- CI artifact: Every GitHub Actions `Build, Test & Release` run uploads **`WinPenguins-msix-x64`**

### One-time Partner Center setup (5 minutes)

1. **Create a free individual developer account** at [https://storedeveloper.microsoft.com](https://storedeveloper.microsoft.com) (no credit card required for individual developer accounts).
2. **Reserve the app name `WinPenguins`** in Microsoft Partner Center → **Apps and games** → **New product** → **MSIX or PWA app**.
3. Open **Product management → Product Identity** in Partner Center and copy these three exact values:
   - `Package/Identity/Name` (e.g., `12345FIMARx.WinPenguins`)
   - `Package/Identity/Publisher` (e.g., `CN=12345678-ABCD-1234-ABCD-1234567890AB`)
   - `Package/Properties/PublisherDisplayName` (your Partner Center publisher display name)
4. Add those three values in GitHub **Settings → Secrets and variables → Actions → Variables**:
   - `MSSTORE_PACKAGE_IDENTITY_NAME`
   - `MSSTORE_PUBLISHER`
   - `MSSTORE_PUBLISHER_DISPLAY_NAME`
5. Re-run **Actions → Build, Test & Release → Run workflow** (or push a new `vX.Y.Z` tag), download the **`WinPenguins-msix-x64`** artifact, and upload `WinPenguins-vX.Y.Z-x64.msix` directly to your Partner Center submission (**no local code-signing certificate needed** — Partner Center accepts unsigned `.msix` packages and applies Microsoft's Store signature automatically).

> **Store listing media already prepared in this repo:**
> - App logo (`300×300`): `packaging/msix/Assets/Square150x150Logo.scale-200.png`
> - Desktop screenshots: `docs/screenshots/desktop-showcase.png` and `docs/screenshots/options-ui.png`
> - Privacy policy: WinPenguins collects **zero** telemetry and makes **zero** network requests (`https://fimarx.com/winpenguins/`).

### Local MSIX build (requires Windows 10/11 SDK)

```powershell
dotnet publish src/WinPenguins/WinPenguins.csproj -p:PublishProfile=SingleFile -o publish

powershell -NoProfile -ExecutionPolicy Bypass -File scripts/build-msix.ps1 `
    -Version 2.3.1 `
    -PackageName "<PARTNER_CENTER_IDENTITY_NAME>" `
    -Publisher "<PARTNER_CENTER_PUBLISHER_CN>" `
    -PublisherDisplayName "<PARTNER_CENTER_DISPLAY_NAME>"
```

To validate XML rendering and required assets on machines without Windows SDK installed, pass `-StageOnly`.

---

## 2. Windows Package Manager (WinGet)

Every tagged GitHub Release (`vX.Y.Z`) automatically runs [scripts/generate-winget-manifests.ps1](../scripts/generate-winget-manifests.ps1) and attaches **`winget-manifests-vX.Y.Z.zip`** containing WinGet `1.28.0` multi-file portable manifests (`FIMARx.WinPenguins`) matched to that release's exact SHA-256 hash.

### Validate locally

```powershell
# Generate manifests for any release version + SHA-256 hash
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-winget-manifests.ps1 `
    -Version 2.3.1 `
    -Sha256 "<SHA256_FROM_SHA256SUMS_TXT>"

# Validate with the official Windows Package Manager CLI
winget validate --manifest packaging/winget/manifests/f/FIMARx/WinPenguins/2.3.1
```

### Submit updates to `microsoft/winget-pkgs`

1. Install Microsoft's official `wingetcreate` CLI (`winget install Microsoft.WingetCreate`) or push to your `FIMARx/winget-pkgs` fork.
2. Submit the validated manifests:
   ```powershell
   wingetcreate submit --token <YOUR_GITHUB_PAT> packaging/winget/manifests/f/FIMARx/WinPenguins/2.3.1
   ```
3. Once merged into `microsoft/winget-pkgs`, anyone on Windows 10/11 can install and update WinPenguins with:
   ```powershell
   winget install FIMARx.WinPenguins
   ```

---

## 3. Future Standalone `.exe` Signing (SignPath Foundation)

The release workflow in [.github/workflows/ci-release.yml](../.github/workflows/ci-release.yml) also retains an opt-in SignPath Foundation step (`vars.SIGNPATH_ENABLED == 'true'`) for future direct-download `.exe` Authenticode signing once the repository reaches SignPath Foundation's community visibility requirements. See [CODE-SIGNING-POLICY.md](CODE-SIGNING-POLICY.md) for details.
