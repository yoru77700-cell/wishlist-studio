export type Provider = 'openai' | 'anthropic' | 'openrouter' | 'groq' | 'nvidia' | 'local' | 'custom';
export type Category = 'Tech & gadgets' | 'Home & living' | 'Style & accessories' | 'Experiences';
export type Artwork = 'headphones' | 'camera' | 'keyboard' | 'chair' | 'lamp' | 'watch' | 'speaker' | 'bag';
export interface WishlistItem {
  id: string; name: string; brand: string; price: number; currency: 'USD'; category: Category;
  url: string; notes: string; favorite: boolean; purchased: boolean; artwork: Artwork; createdAt: string;
}
export type ItemInput = Omit<WishlistItem, 'id' | 'createdAt'>;
export interface ProviderSettings { provider: Provider; model: string; baseUrl: string }
export interface KeyStatus { configured: boolean; storage: 'os-secure' | 'none' }
/** Implement and validate these fixed operations in Electron preload/main. Never expose raw IPC. */
export interface WishlistBridge {
  items: { list(): Promise<WishlistItem[]>; create(input: ItemInput): Promise<WishlistItem>; update(id: string, input: ItemInput): Promise<WishlistItem>; remove(id: string): Promise<void> };
  settings: { get(): Promise<ProviderSettings>; save(settings: ProviderSettings): Promise<ProviderSettings>; keyStatus(provider: Provider): Promise<KeyStatus>; saveKey(provider: Provider, key: string): Promise<boolean> };
  ai: { complete(input: { prompt: string; itemIds: string[] }): Promise<{ text: string }> };
  shell: { openExternal(url: string): Promise<void> };
}
declare global { interface Window { wishlist?: WishlistBridge; wishlistPlatform?: "electron" | "web" } }
export const presets: Record<Provider, { label: string; model: string; baseUrl: string }> = {
  openai: { label: 'OpenAI', model: 'gpt-4.1-mini', baseUrl: 'https://api.openai.com/v1' },
  anthropic: { label: 'Anthropic', model: 'claude-sonnet-4-5', baseUrl: 'https://api.anthropic.com' },
  openrouter: { label: 'OpenRouter', model: 'openai/gpt-4.1-mini', baseUrl: 'https://openrouter.ai/api/v1' },
  groq: { label: 'Groq', model: 'llama-3.3-70b-versatile', baseUrl: 'https://api.groq.com/openai/v1' },
  nvidia: { label: 'NVIDIA NIM', model: 'meta/llama-3.3-70b-instruct', baseUrl: 'https://integrate.api.nvidia.com/v1' },
  local: { label: 'Local endpoint', model: 'local-model', baseUrl: 'http://127.0.0.1:1234/v1' },
  custom: { label: 'Custom OpenAI-compatible', model: '', baseUrl: '' },
};
export const defaultSettings: ProviderSettings = { provider: 'openai', model: presets.openai.model, baseUrl: presets.openai.baseUrl };
export const categories: Category[] = ['Tech & gadgets', 'Home & living', 'Style & accessories', 'Experiences'];
export function safeExternalUrl(url: string): boolean { try { return ['https:', 'http:'].includes(new URL(url).protocol); } catch { return false; } }
export function validSettings(settings: ProviderSettings): boolean {
  try { const url = new URL(settings.baseUrl); return Boolean(settings.model.trim()) && (url.protocol === 'https:' || (url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))); } catch { return false; }
}