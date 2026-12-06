# Build Transparency, Code Signing & Privacy Policy

## Build & Signing Policy

- Every official WinPenguins binary is compiled publicly from source in `https://github.com/FIMARx/winpenguins` on GitHub-hosted `windows-latest` runners via [.github/workflows/ci-release.yml](../.github/workflows/ci-release.yml).
- Every GitHub Release publishes a matching `SHA256SUMS.txt` checksum alongside `WinPenguins.exe` so users can independently verify binary integrity before running.
- **Maintainer & Release Governance:** Repository maintainer (`FIMARx`), secured with multi-factor authentication (MFA). The CI pipeline includes an opt-in Authenticode signing stage ready for future certificate activation.

---

## Privacy Policy

WinPenguins is **100% offline by default** and does **not** collect, store, or transmit personal data, analytics, usage metrics, crash telemetry, or advertising identifiers.

- **Local settings only:** User preferences (`settings.json`) and custom penguin names/personalities (`colony.json`) are stored locally on the user's device under `%APPDATA%\WinPenguins`.
- **Optional manual update check:** WinPenguins never makes background network requests. Only if a user manually clicks **Check for Updates** in the **About WinPenguins** dialog does the application make a single read-only HTTPS GET request to the public GitHub Releases API (`https://api.github.com/repos/FIMARx/winpenguins/releases/latest`) to compare the latest version tag.
- **Website (`https://fimarx.com/winpenguins/`):** Static GitHub Pages site with no tracking cookies or third-party analytics. Interactive demo preferences are stored only locally in the visitor's browser (`localStorage`).
