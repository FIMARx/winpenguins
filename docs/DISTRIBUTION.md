# Distribution, WinGet & SmartScreen Code Signing Guide

WinPenguins ships as a standalone single-file `win-x64` executable (`WinPenguins.exe`) compiled automatically from source in [GitHub Actions](../.github/workflows/ci-release.yml).

This guide explains two free ways to improve distribution trust and remove or reduce Windows Defender SmartScreen warnings for end users:

---

## 1. Publishing to Windows Package Manager (WinGet)

Every tagged GitHub Release (`vX.Y.Z`) automatically runs [scripts/generate-winget-manifests.ps1](../scripts/generate-winget-manifests.ps1) and attaches **`winget-manifests-vX.Y.Z.zip`** containing validated WinGet `1.6.0` multi-file portable manifests (`FIMARx.WinPenguins`) matched to that release's exact SHA-256 hash.

### Validate locally

```powershell
# Generate manifests for any release version + SHA-256 hash
powershell -NoProfile -ExecutionPolicy Bypass -File scripts/generate-winget-manifests.ps1 `
    -Version 2.3.0 `
    -Sha256 "<SHA256_FROM_SHA256SUMS_TXT>"

# Validate with the official Windows Package Manager CLI
winget validate --manifest packaging/winget/manifests/f/FIMARx/WinPenguins/2.3.0
```

### Submit to `microsoft/winget-pkgs`

1. Install Microsoft's official `wingetcreate` CLI:
   ```powershell
   winget install Microsoft.WingetCreate
   ```
2. Submit the validated manifests (or submit directly from the release URL):
   ```powershell
   wingetcreate submit --token <YOUR_GITHUB_PAT> packaging/winget/manifests/f/FIMARx/WinPenguins/2.3.0
   ```
   Or fork `microsoft/winget-pkgs`, copy the 3 generated YAML files into `manifests/f/FIMARx/WinPenguins/<Version>/`, and open a Pull Request.
3. Once merged, anyone on Windows 10/11 can install and update WinPenguins with:
   ```powershell
   winget install FIMARx.WinPenguins
   ```

---

## 2. Free Open-Source Authenticode Signing via SignPath.io

Windows Defender SmartScreen shows *"Windows protected your PC"* for unsigned executables until either the binary is signed with a trusted Authenticode certificate or enough users run it to build reputation.

[SignPath Foundation](https://signpath.org/) provides **free Authenticode code signing for open-source projects** (GPL-2.0 qualifies). The release workflow in [.github/workflows/ci-release.yml](../.github/workflows/ci-release.yml) already includes an opt-in SignPath step that runs right before SHA-256 hashing and release upload.

### Setup steps

1. Apply for a free open-source account at [https://signpath.org/](https://signpath.org/) linking `https://github.com/FIMARx/winpenguins`.
2. In SignPath, configure:
   - An **Artifact Configuration** targeting `WinPenguins.exe`
   - A **Signing Policy** connected to GitHub Actions provenance verification
3. In your GitHub repository **Settings → Secrets and variables → Actions**:
   - Add **Repository Secrets**:
     - `SIGNPATH_API_TOKEN`
     - `SIGNPATH_ORGANIZATION_ID`
     - `SIGNPATH_PROJECT_SLUG`
     - `SIGNPATH_SIGNING_POLICY_SLUG`
     - `SIGNPATH_ARTIFACT_CONFIGURATION_SLUG`
   - Add **Repository Variable**:
     - `SIGNPATH_ENABLED` = `true`
4. Push your next version tag (e.g., `git tag v2.3.1 && git push origin --tags`). GitHub Actions will automatically submit `WinPenguins.exe` to SignPath, download the signed binary, compute `SHA256SUMS.txt` and WinGet manifests from the signed binary, and publish the signed release.
