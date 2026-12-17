"use strict";
const { app, BrowserWindow, ipcMain, safeStorage, shell } = require("electron");
const path = require("node:path");
const fs = require("node:fs/promises");
const dns = require("node:dns/promises");
const net = require("node:net");

const PROVIDERS = ["openai", "anthropic", "openrouter", "groq", "nvidia", "local", "custom"];
const DEFAULTS = {
  provider: "openai", model: "gpt-4.1-mini", baseUrl: "https://api.openai.com/v1"
};
let win;
const userFile = name => path.join(app.getPath("userData"), name);
const itemsFile = () => userFile("wishlist.json");
const settingsFile = () => userFile("settings.json");
const keyFile = provider => userFile("provider-" + provider + ".bin");

function assertTrusted(event) {
  if (!win || event.sender !== win.webContents || event.senderFrame !== win.webContents.mainFrame)
    throw new Error("Untrusted IPC sender.");
  const url = new URL(event.senderFrame.url);
  if (url.protocol !== "file:" || !url.pathname.endsWith("/dist/index.html"))
    throw new Error("Unexpected application origin.");
}
function validateEndpoint(raw) {
  if (typeof raw !== "string" || raw.length > 2048) throw new Error("Invalid provider URL.");
  const u = new URL(raw);
  const host = u.hostname.toLowerCase();
  const loopback = ["localhost", "127.0.0.1", "[::1]", "::1"].includes(host);
  if (u.username || u.password || u.search || u.hash ||
      !(u.protocol === "https:" || (u.protocol === "http:" && loopback)))
    throw new Error("Use HTTPS for remote providers; HTTP is allowed only for localhost.");
  return u;
}
function validItem(raw) {
  if (!raw || typeof raw !== "object") throw new Error("Invalid wishlist item.");
  const categories = ["Tech & gadgets", "Home & living", "Style & accessories", "Experiences"];
  const artworks = ["headphones", "camera", "keyboard", "chair", "lamp", "watch", "speaker", "bag"];
  const item = {
    id: String(raw.id || "").slice(0, 80),
    name: String(raw.name || "").trim().slice(0, 120),
    brand: String(raw.brand || "").trim().slice(0, 80),
    price: Number(raw.price),
    currency: "USD",
    category: String(raw.category || ""),
    url: String(raw.url || "").slice(0, 2048),
    notes: String(raw.notes || "").slice(0, 600),
    favorite: Boolean(raw.favorite),
    purchased: Boolean(raw.purchased),
    artwork: String(raw.artwork || "headphones"),
    createdAt: String(raw.createdAt || new Date().toISOString()).slice(0, 40)
  };
  if (!item.id || !item.name || !Number.isFinite(item.price) || item.price < 0 ||
      !categories.includes(item.category) || !artworks.includes(item.artwork))
    throw new Error("Wishlist item failed validation.");
  if (item.url) {
    const u = new URL(item.url);
    if (!["https:", "http:"].includes(u.protocol) || u.username || u.password)
      throw new Error("Product links must be valid HTTP or HTTPS URLs.");
  }
  return item;
}
async function readItems() {
  try {
    const value = JSON.parse(await fs.readFile(itemsFile(), "utf8"));
    if (!Array.isArray(value)) throw new Error("Wishlist file has an invalid format.");
    return value.map(validItem);
  } catch (e) { if (e.code === "ENOENT") return []; throw e; }
}
async function writeItems(items) {
  if (!Array.isArray(items) || items.length > 5000) throw new Error("Invalid wishlist data.");
  const safe = items.map(validItem);
  const target = itemsFile(), temp = target + ".tmp";
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(temp, JSON.stringify(safe, null, 2), { mode: 0o600 });
  await fs.rename(temp, target);
  return safe;
}
async function readSettings() {
  try {
    const s = JSON.parse(await fs.readFile(settingsFile(), "utf8"));
    const value = { provider: String(s.provider || DEFAULTS.provider), model: String(s.model || DEFAULTS.model), baseUrl: String(s.baseUrl || DEFAULTS.baseUrl) };
    if (!PROVIDERS.includes(value.provider)) return DEFAULTS;
    validateEndpoint(value.baseUrl);
    return value;
  } catch (e) { if (e.code === "ENOENT") return DEFAULTS; throw e; }
}
async function saveSettings(raw) {
  const value = { provider: String(raw?.provider || ""), model: String(raw?.model || "").trim().slice(0, 160), baseUrl: String(raw?.baseUrl || "").trim() };
  if (!PROVIDERS.includes(value.provider) || !value.model) throw new Error("Choose a provider and enter a model.");
  validateEndpoint(value.baseUrl);
  const target = settingsFile(), temp = target + ".tmp";
  await fs.writeFile(temp, JSON.stringify(value, null, 2), { mode: 0o600 });
  await fs.rename(temp, target);
  return value;
}
async function saveKey(provider, rawKey) {
  if (!PROVIDERS.includes(provider)) throw new Error("Unknown provider.");
  if (!safeStorage.isEncryptionAvailable()) throw new Error("Windows secure credential storage is unavailable.");
  const value = String(rawKey || "").trim();
  if (value.length > 4096) throw new Error("API key is too long.");
  if (!value) { await fs.rm(keyFile(provider), { force: true }); return true; }
  await fs.writeFile(keyFile(provider), safeStorage.encryptString(value), { mode: 0o600 });
  return true;
}
async function getKey(provider) {
  try {
    if (!safeStorage.isEncryptionAvailable()) throw new Error("Secure credential storage is unavailable.");
    return safeStorage.decryptString(await fs.readFile(keyFile(provider)));
  } catch (e) { if (e.code === "ENOENT") return ""; throw e; }
}
function isPrivateAddress(address) {
  if (net.isIPv4(address)) {
    const p = address.split(".").map(Number);
    return p[0] === 10 || p[0] === 127 || p[0] === 0 || p[0] >= 224 ||
      (p[0] === 169 && p[1] === 254) || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || (p[0] === 100 && p[1] >= 64 && p[1] <= 127);
  }
  const a = address.toLowerCase();
  return a === "::1" || a === "::" || a.startsWith("fc") || a.startsWith("fd") ||
    a.startsWith("fe8") || a.startsWith("fe9") || a.startsWith("fea") || a.startsWith("feb") ||
    a.startsWith("::ffff:127.") || a.startsWith("::ffff:10.") || a.startsWith("::ffff:192.168.");
}
async function assertPublicRemoteHost(url) {
  if (["localhost", "127.0.0.1", "[::1]", "::1"].includes(url.hostname.toLowerCase())) return;
  const addresses = await dns.lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(x => isPrivateAddress(x.address)))
    throw new Error("Provider hostname resolves to a private or reserved network address.");
}
async function completeAI(request) {
  const settings = await readSettings();
  const provider = settings.provider;
  const key = await getKey(provider);
  if (!key) throw new Error("Add your provider API key in Settings first.");
  const prompt = String(request?.prompt || "").trim().slice(0, 12000);
  if (!prompt) throw new Error("Enter a prompt.");
  const ids = Array.isArray(request.itemIds) ? new Set(request.itemIds.slice(0, 500).map(String)) : new Set();
  const selected = (await readItems()).filter(x => ids.has(x.id)).map(x => ({ name:x.name, brand:x.brand, price:x.price, category:x.category, notes:x.notes }));
  const fullPrompt = prompt + (selected.length ? "\n\nWishlist items (user-provided data):\n" + JSON.stringify(selected) : "");
  const base = validateEndpoint(settings.baseUrl);
  await assertPublicRemoteHost(base);
  const headers = { "Content-Type": "application/json" };
  let url, body;
  if (provider === "anthropic") {
    url = new URL("/v1/messages", base).toString();
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
    body = { model: settings.model, max_tokens: 1400, messages: [{ role: "user", content: fullPrompt }] };
  } else {
    url = new URL(base.toString().replace(/\/$/, "") + "/chat/completions").toString();
    headers.Authorization = "Bearer " + key;
    body = { model: settings.model, messages: [{ role: "user", content: fullPrompt }] };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const response = await fetch(url, { method: "POST", headers, body: JSON.stringify(body), signal: controller.signal, redirect: "error" });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(String(data.error?.message || data.message || "Provider request failed (" + response.status + ").").slice(0, 500));
    return provider === "anthropic" ? (data.content || []).map(x => x.text || "").join("\n") : (data.choices?.[0]?.message?.content || "");
  } finally { clearTimeout(timer); }
}
function registerIpc() {
  const handle = (channel, fn) => ipcMain.handle(channel, async (event, ...args) => { assertTrusted(event); return fn(...args); });
  handle("items:list", readItems);
  handle("items:create", async input => { const items = await readItems(); const item = validItem({ ...input, id: require("node:crypto").randomUUID(), createdAt: new Date().toISOString() }); items.unshift(item); await writeItems(items); return item; });
  handle("items:update", async (id, input) => { const items = await readItems(); const index = items.findIndex(x => x.id === id); if (index < 0) throw new Error("Wishlist item not found."); const item = validItem({ ...input, id, createdAt: items[index].createdAt }); items[index] = item; await writeItems(items); return item; });
  handle("items:remove", async id => { const items = await readItems(); await writeItems(items.filter(x => x.id !== id)); });
  handle("settings:get", readSettings);
  handle("settings:save", saveSettings);
  handle("settings:key-status", async provider => ({ configured: Boolean(await getKey(provider)), storage: safeStorage.isEncryptionAvailable() ? "os-secure" : "none" }));
  handle("settings:key-save", saveKey);
  handle("ai:complete", completeAI);
  handle("shell:open", async raw => { const u = new URL(raw); if (!["https:", "http:"].includes(u.protocol) || u.username || u.password) throw new Error("Invalid external link."); await shell.openExternal(u.toString()); });
}
function createWindow() {
  win = new BrowserWindow({
    width: 1320, height: 880, minWidth: 900, minHeight: 650,
    backgroundColor: "#19171f",
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  win.loadFile(path.join(__dirname, "dist", "index.html"));
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.on("will-navigate", event => event.preventDefault());
}
app.whenReady().then(() => { registerIpc(); createWindow(); app.on("activate", () => { if (!BrowserWindow.getAllWindows().length) createWindow(); }); });
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
