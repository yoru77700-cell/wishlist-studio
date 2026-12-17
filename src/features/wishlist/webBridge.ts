import type { ItemInput, Provider, ProviderSettings, WishlistBridge, WishlistItem } from "./bridge";
import { defaultSettings } from "./bridge";

const ITEMS_KEY = "wishlist-studio.web.items.v1";
const SETTINGS_KEY = "wishlist-studio.web.settings.v1";

function readItems(): WishlistItem[] {
  try {
    const value = JSON.parse(localStorage.getItem(ITEMS_KEY) || "[]");
    return Array.isArray(value) ? value : [];
  } catch { return []; }
}
function writeItems(items: WishlistItem[]) {
  localStorage.setItem(ITEMS_KEY, JSON.stringify(items));
}
function makeItem(input: ItemInput, id = crypto.randomUUID(), createdAt = new Date().toISOString()): WishlistItem {
  if (!input.name.trim() || !Number.isFinite(input.price) || input.price < 0) throw new Error("Please enter a valid name and price.");
  return { ...input, id, createdAt, currency: "USD" };
}

export const webBridge: WishlistBridge = {
  items: {
    async list() { return readItems(); },
    async create(input) {
      const item = makeItem(input);
      writeItems([item, ...readItems()]);
      return item;
    },
    async update(id, input) {
      const items = readItems();
      const index = items.findIndex(item => item.id === id);
      if (index < 0) throw new Error("Wishlist item not found.");
      const updated = makeItem(input, id, items[index].createdAt);
      items[index] = updated;
      writeItems(items);
      return updated;
    },
    async remove(id) { writeItems(readItems().filter(item => item.id !== id)); }
  },
  settings: {
    async get() {
      try { return { ...defaultSettings, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") } as ProviderSettings; }
      catch { return defaultSettings; }
    },
    async save(value) {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(value));
      return value;
    },
    async keyStatus(_provider: Provider) { return { configured: false, storage: "none" as const }; },
    async saveKey() { throw new Error("API keys are not stored by the public web version. Use the Windows app for AI provider connections."); }
  },
  ai: { async complete() { throw new Error("AI provider connections are available in the Windows desktop app, not the public web version."); } },
  shell: {
    async openExternal(url) {
      const parsed = new URL(url);
      if (!["https:", "http:"].includes(parsed.protocol)) throw new Error("Unsupported link.");
      window.open(parsed.toString(), "_blank", "noopener,noreferrer");
    }
  }
};
