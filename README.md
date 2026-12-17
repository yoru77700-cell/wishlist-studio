# Wishlist Studio

Wishlist Studio is a local-first wishlist manager with a Windows desktop edition and an installable mobile-friendly web edition.

## Mobile web app

The web edition is designed for phones, including iPhone. It is published automatically through GitHub Pages whenever changes are pushed to `main`.

Once the Pages deployment has completed, open:

**https://yoru77700-cell.github.io/wishlist-studio/**

### Install on iPhone (no Apple Developer account required)

1. Open the web app in **Safari** on your iPhone.
2. Tap the **Share** button.
3. Choose **Add to Home Screen**.
4. Keep **Open as Web App** enabled, then tap **Add**.
5. Launch Wishlist Studio from the new Home Screen icon.

The app can also be opened in a normal mobile browser. Its responsive layout includes touch-friendly controls, compact product cards, safe-area spacing and bottom navigation.

### Web edition data and privacy

- Wishlist items and provider preferences are saved in that browser's local storage on that device.
- The web edition does not create an account, use analytics, or send wishlist data to a server.
- Browser data is not automatically synced to the Windows app or to other phones. Clearing browser website data can remove the local wishlist, so export/backup functionality should be added before storing irreplaceable data.
- For safety, the public web edition does not accept or store AI provider API keys and does not make AI provider requests. Use the Windows desktop app for AI integrations and OS-encrypted key storage.
- The service worker caches the app shell for repeat visits and basic offline access. Browser storage and offline behaviour remain subject to the browser's own storage policies.

## Windows desktop edition

The Electron desktop edition supports:
- Add, edit, search, sort, favourite and remove wishlist items.
- Mark items as purchased and organise them by category.
- AI Studio with OpenAI, Anthropic, OpenRouter, Groq, NVIDIA NIM, local and custom OpenAI-compatible providers.
- Wishlist data stored in the user's local application data directory.
- Provider API keys encrypted through Electron `safeStorage`.

The Windows installer is built by the **Build Wishlist Studio Windows Installer** GitHub Actions workflow. Its release validation and dependency audit are still in progress; do not treat it as a released installer until the workflow succeeds and its artifact is available.

## Build and develop locally

Requires Node.js 22.12+ and npm:

```powershell
npm install
npm run dev
```

Build the renderer:

```powershell
npm test
```

Build the Windows x64 installer:

```powershell
npm run build:windows
```

## Security notes

- Electron renderer uses context isolation, disabled Node integration and sandboxing.
- Electron exposes a narrow preload API rather than raw IPC.
- Desktop API keys are stored using OS-backed encryption.
- The public web edition does not store API keys or proxy AI requests.
- The web edition's data is local to the browser and is not a cloud backup or cross-device sync service.
- Desktop and web builds are not code-signed or independently security-certified.
