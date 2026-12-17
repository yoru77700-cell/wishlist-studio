import type { WishlistItem } from './bridge';
export const sampleItems: WishlistItem[] = [
  { id: '1', name: 'WH-1000XM5', brand: 'Sony', price: 349.99, category: 'Tech & gadgets', artwork: 'headphones', favorite: true, url: 'https://electronics.sony.com', notes: 'For a little more focus and a lot less noise.', purchased: false, currency: 'USD', createdAt: '2026-12-12' },
  { id: '2', name: 'X100VI', brand: 'Fujifilm', price: 1599, category: 'Tech & gadgets', artwork: 'camera', favorite: true, url: 'https://www.fujifilm.com', notes: 'A camera for the everyday moments.', purchased: false, currency: 'USD', createdAt: '2026-12-11' },
  { id: '3', name: 'Type75 Desk Lamp', brand: 'Anglepoise', price: 295, category: 'Home & living', artwork: 'lamp', favorite: false, url: 'https://www.anglepoise.com', notes: 'The finishing touch for my desk.', purchased: false, currency: 'USD', createdAt: '2026-12-10' },
  { id: '4', name: 'Q1 Pro Mechanical Keyboard', brand: 'Keychron', price: 199, category: 'Tech & gadgets', artwork: 'keyboard', favorite: true, url: 'https://www.keychron.com', notes: 'A better feel for every keystroke.', purchased: false, currency: 'USD', createdAt: '2026-12-09' },
  { id: '5', name: 'Aeron Chair', brand: 'Herman Miller', price: 1395, category: 'Home & living', artwork: 'chair', favorite: false, url: 'https://www.hermanmiller.com', notes: 'Comfort for the long creative days.', purchased: false, currency: 'USD', createdAt: '2026-12-08' },
  { id: '6', name: 'Weekender', brand: 'Bellroy', price: 269, category: 'Style & accessories', artwork: 'bag', favorite: false, url: 'https://bellroy.com', notes: 'Ready for the next spontaneous escape.', purchased: false, currency: 'USD', createdAt: '2026-12-07' },
  { id: '7', name: 'Era 100', brand: 'Sonos', price: 249, category: 'Tech & gadgets', artwork: 'speaker', favorite: false, url: 'https://www.sonos.com', notes: 'Good music, in every corner.', purchased: true, currency: 'USD', createdAt: '2026-12-06' },
  { id: '8', name: 'Series 10', brand: 'Apple', price: 399, category: 'Style & accessories', artwork: 'watch', favorite: false, url: 'https://www.apple.com', notes: 'A little motivation on my wrist.', purchased: false, currency: 'USD', createdAt: '2026-12-05' },
];
export type Collection = 'all' | 'favorites' | 'purchased' | WishlistItem['category'];
export function filterItems(items: WishlistItem[], collection: Collection, query: string, sort: string) {
  const q = query.trim().toLowerCase();
  return items.filter(item => (collection === 'all' || (collection === 'favorites' ? item.favorite : collection === 'purchased' ? item.purchased : item.category === collection)) && `${item.name} ${item.brand} ${item.notes}`.toLowerCase().includes(q)).sort((a,b) => sort === 'price-low' ? a.price-b.price : sort === 'price-high' ? b.price-a.price : sort === 'name' ? a.name.localeCompare(b.name) : b.createdAt.localeCompare(a.createdAt));
}
export const money = (price: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: price % 1 ? 2 : 0 }).format(price);