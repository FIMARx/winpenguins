# Code Signing & Privacy Policy

## Code Signing Policy

Free code signing is provided by [SignPath.io](https://signpath.io/), with certificates issued by the [SignPath Foundation](https://signpath.org/).

### Scope
- Only binaries compiled directly from the public source repository (`https://github.com/FIMARx/winpenguins`) on official GitHub-hosted `windows-latest` runners via [.github/workflows/ci-release.yml](../.github/workflows/ci-release.yml) are submitted for signing.
- Every signed release publishes its corresponding `SHA256SUMS.txt` checksum alongside the binary in GitHub Releases.

### Team Roles
- **Committers, Reviewers, and Approvers:** Maintainer (`FIMARx`), protected by multi-factor authentication (MFA) on both GitHub and SignPath.

---

## Privacy Policy

WinPenguins is **100% offline by default** and does **not** collect, store, or transmit personal data, analytics, usage metrics, crash telemetry, or advertising identifiers.

- **Local settings only:** User preferences (`settings.json`) and custom penguin names/personalities (`colony.json`) are stored locally on the user's device under `%APPDATA%\WinPenguins`.
- **Optional manual update check:** WinPenguins never makes background network requests. Only if a user manually clicks **Check for Updates** in the **About WinPenguins** dialog does the application make a single read-only HTTPS GET request to the public GitHub Releases API (`https://api.github.com/repos/FIMARx/winpenguins/releases/latest`) to compare the latest version tag.
- **Website (`https://fimarx.com/winpenguins/`):** Static GitHub Pages site with no tracking cookies or third-party analytics. Interactive demo preferences are stored only locally in the visitor's browser (`localStorage`).
