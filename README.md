# Wishlist Studio

Wishlist Studio is a desktop wishlist application.

## Build the Windows installer

1. Open the repository's **Actions** tab.
2. Select **Build Wishlist Studio Windows Installer**.
3. Select **Run workflow** and choose **x64**.
4. When the run finishes, open it and download the **Wishlist-Studio-Windows-Installer** artifact. It contains the Windows setup executable.

The workflow builds an NSIS installer on a Windows GitHub-hosted runner, runs the project tests, checks production dependencies for high-severity vulnerabilities, verifies that an EXE was produced, and uploads the installer as a 30-day artifact.

## Current repository state

The repository must contain the complete application source before the installer workflow can succeed. At present, the repository contains only this README and the workflow file. The workflow deliberately checks for `package.json` and the `build:windows` script and stops with an explicit error if the source is missing. It does not generate a placeholder installer.

## Security and release checklist

- Never commit API keys, access tokens, credentials, local databases, or user data.
- Store provider credentials using the app's secure local credential storage; never place them in build configuration.
- Review dependency audit results and test the installer on a clean Windows account before publishing.
- Unsigned installers may trigger Windows SmartScreen. Code signing requires a trusted certificate stored in protected GitHub Actions secrets.
