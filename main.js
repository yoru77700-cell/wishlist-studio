const { app, BrowserWindow, ipcMain, safeStorage, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");

let win;
const dataFile = () => path.join(app.getPath("userData"), "wishlist.json");
const keyFile = () => path.join(app.getPath("userData"), "provider-key.bin");

async function readItems() {
  try {
    const value = JSON.parse(await fs.readFile(dataFile(), "utf8"));
    return Array.isArray(value) ? value : [];
  } catch (e) { if (e.code === "ENOENT") return []; throw e; }
}
async function writeItems(items) {
  if (!Array.isArray(items) || items.length > 5000) throw new Error("Invalid wishlist data.");
  const safe = items.map(x => ({
    id: String(x.id || "").slice(0, 80),
    name: String(x.name || "").trim().slice(0, 200),
    url: String(x.url || "").slice(0, 2048),
    notes: String(x.notes || "").slice(0, 4000),
    createdAt: Number(x.createdAt) || Date.now()
  })).filter(x => x.id && x.name);
  const target = dataFile(), temp = target + ".tmp";
  await fs.writeFile(temp, JSON.stringify(safe, null, 2), { mode: 0o600 });
  await fs.rename(temp, target);
  return safe;
}
function validateEndpoint(raw) {
  const u = new URL(raw);
  const loopback = ["localhost", "127.0.0.1", "::1"].includes(u.hostname);
  if (!["https:", ...(loopback ? ["http:"] : [])].includes(u.protocol) || u.username || u.password)
    throw new Error("Use HTTPS for remote providers (HTTP is allowed only for localhost).");
  return u;
}
async function saveKey(key) {
  if (!safeStorage.isEncryptionAvailable()) throw new Error("Secure credential storage is unavailable on this device.");
  const value = String(key || "").trim();
  if (value.length > 4096) throw new Error("API key is too long.");
  if (!value) { await fs.rm(keyFile(), { force: true }); return true; }
  await fs.writeFile(keyFile(), safeStorage.encryptString(value), { mode: 0o600 });
  return true;
}
async function getKey() {
  try {
    if (!safeStorage.isEncryptionAvailable()) throw new Error("Secure credential storage is unavailable.");
    return safeStorage.decryptString(await fs.readFile(keyFile()));
  } catch (e) { if (e.code === "ENOENT") return ""; throw e; }
}
function registerIpc() {
  ipcMain.handle("items:read", () => readItems());
  ipcMain.handle("items:write", (_e, items) => writeItems(items));
  ipcMain.handle("key:save", (_e, key) => saveKey(key));
  ipcMain.handle("key:status", async () => Boolean(await getKey()));
  ipcMain.handle("ai:complete", async (_e, request) => {
    const endpoint = validateEndpoint(request.endpoint || "https://api.openai.com/v1/chat/completions");
    const key = await getKey();
    if (!key) throw new Error("Add your provider API key in Settings first.");
    const provider = String(request.provider || "openai");
    const model = String(request.model || "").slice(0, 120);
    const prompt = String(request.prompt || "").slice(0, 12000);
    if (!model || !prompt) throw new Error("A model and prompt are required.");
    const headers = { "Content-Type": "application/json" };
    let url = endpoint.toString();
    let body;
    if (provider === "anthropic") {
      headers["x-api-key"] = key; headers["anthropic-version"] = "2023-06-01";
      body = { model, max_tokens: 1200, messages: [{ role: "user", content: prompt }] };
    } else {
      headers.Authorization = "Bearer " + key;
      body = { model, messages: [{ role: "user", content: prompt }] };
    }
    const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 45000);
    try {
      const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: controller.signal, redirect: "error" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || data.message || "Provider request failed (" + response.status + ").");
      return provider === "anthropic" ? (data.content || []).map(x => x.text || "").join("\n") : data.choices?.[0]?.message?.content || "";
    } finally { clearTimeout(timer); }
  });
}
function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 780, minWidth: 760, minHeight: 560,
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith("https://")) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", e => e.preventDefault());
}
app.whenReady().then(() => { registerIpc(); createWindow(); app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
