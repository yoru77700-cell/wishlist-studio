# Wishlist Studio

A local-first Windows desktop wishlist manager built with React, Vite and Electron. The renderer is adapted from the Lovable Wishlist Studio project and connected to a narrow Electron preload API.

## Features

- Add, edit, search, sort, favourite and remove wishlist items.
- Mark items as purchased and organise them by category.
- AI Studio panel with OpenAI, Anthropic, OpenRouter, Groq, NVIDIA NIM, local and custom OpenAI-compatible provider presets.
- Wishlist data stored locally in Electron's per-user application data directory.
- Provider API keys encrypted through Electron `safeStorage` (Windows OS-backed credential protection).
- No analytics, telemetry, browser-side AI calls, remote database or account system.

## Build the Windows installer

The installer is built on GitHub Actions. End users do not need Node.js.

1. Open the repository's **Actions** tab.
2. Select **Build Wishlist Studio Windows Installer**.
3. Choose **Run workflow** (x64 is the default).
4. Wait for the run to complete successfully.
5. Download the `Wishlist-Studio-Windows-Installer` artifact. It contains the NSIS `.exe` installer.

A push to `main` also triggers a build automatically. Releases tagged `v*` trigger the same workflow.

### Local development

Requires Node.js 22.12+ and npm on the development machine:

```powershell
npm install
npm run dev
```

To compile the renderer:

```powershell
npm run build:renderer
```

To build the Windows x64 installer locally:

```powershell
npm run build:windows
```

## Data and security notes

- Renderer JavaScript runs with Node integration disabled, context isolation enabled and Electron sandboxing enabled.
- The preload exposes fixed wishlist, settings, AI and external-link operations; it does not expose raw IPC.
- Wishlist writes are validated and saved atomically.
- API keys are stored separately from settings using Electron `safeStorage`; key text is not included in wishlist files or settings JSON.
- AI requests are sent from the Electron main process to the provider selected by the user. The renderer has `connect-src 'none'`.
- Remote provider URLs must use HTTPS. HTTP is permitted only for loopback/local endpoints. Remote hostnames resolving to private/reserved addresses are rejected before requests.
- External product links are opened by the operating system only after URL validation.
- Installer upgrades preserve the user's app data; uninstall does not delete it.

## Current release status

The repository contains the app source and automated Windows installer workflow. GitHub Actions must finish successfully and publish its artifact before an installer can be distributed. Builds are not code-signed yet, and clean-install, upgrade and uninstall testing on physical Windows machines remains a release-validation step. The installer is not represented as security-certified or independently audited.
