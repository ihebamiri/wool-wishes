import type { CategoryId, OrderStatus, RequestStatus } from './types';

/** Shop-wide settings. Edit these to change names, links and currency. */
export const SHOP = {
  name: 'Wool Wishes',
  tagline: 'crochetology lab',
  instagram: 'wool___wishes',
  instagramUrl: 'https://www.instagram.com/wool___wishes/',
  /** Optional: a WhatsApp / phone number customers can call, e.g. '+216 ...'. Left empty on purpose. */
  phone: '',
  currency: 'DT',
  city: 'Tunisia',
};

export const CATEGORIES: { id: CategoryId; label: string; file: string; blurb: string }[] = [
  { id: 'bags', label: 'Bags', file: 'bags', blurb: 'totes, shoulder bags & granny squares' },
  { id: 'charms', label: 'Charms', file: 'charms', blurb: 'keychains & bag charms' },
  { id: 'plushies', label: 'Plushies', file: 'plushies', blurb: 'squishy little friends' },
  { id: 'accessories', label: 'Accessories', file: 'accessories', blurb: 'clips, bookmarks & cute bits' },
  { id: 'wearables', label: 'Wearables', file: 'wearables', blurb: 'tops, mittens & cozy things' },
  { id: 'home', label: 'Home', file: 'home', blurb: 'coasters, blankets & decor' },
];

export const categoryLabel = (id: string) => CATEGORIES.find((c) => c.id === id)?.label ?? id;

/** Yarn colors offered on products and in the custom order form. */
export const YARN_COLORS: { name: string; hex: string }[] = [
  { name: 'Cream', hex: '#fbf5e6' },
  { name: 'Milk white', hex: '#ffffff' },
  { name: 'Matcha', hex: '#b9d7a5' },
  { name: 'Sage', hex: '#94b38a' },
  { name: 'Frog green', hex: '#6fae5e' },
  { name: 'Baby pink', hex: '#f6c9d2' },
  { name: 'Dusty rose', hex: '#c9737d' },
  { name: 'Cherry red', hex: '#c8272f' },
  { name: 'Butter', hex: '#f7df8f' },
  { name: 'Mustard', hex: '#d9a43a' },
  { name: 'Sky blue', hex: '#a9cfe8' },
  { name: 'Lilac', hex: '#cdb8e6' },
  { name: 'Latte', hex: '#c9a77f' },
  { name: 'Cocoa', hex: '#6b4532' },
  { name: 'Charcoal', hex: '#4a4a4a' },
];

export const colorHex = (name: string) =>
  YARN_COLORS.find((c) => c.name.toLowerCase() === name.toLowerCase())?.hex ?? '#dddddd';

export const ORDER_STATUSES: { id: OrderStatus; label: string; hint: string }[] = [
  { id: 'new', label: 'New', hint: 'Order received' },
  { id: 'confirmed', label: 'Confirmed', hint: 'We talked & confirmed it' },
  { id: 'crocheting', label: 'Crocheting', hint: 'Hooks are busy' },
  { id: 'ready', label: 'Ready', hint: 'Ready for pickup / delivery' },
  { id: 'delivered', label: 'Delivered', hint: 'In its new home' },
  { id: 'cancelled', label: 'Cancelled', hint: 'Order cancelled' },
];

export const orderStatusLabel = (s: OrderStatus) => ORDER_STATUSES.find((x) => x.id === s)?.label ?? s;

export const REQUEST_STATUSES: { id: RequestStatus; label: string }[] = [
  { id: 'new', label: 'New' },
  { id: 'discussing', label: 'Discussing' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'done', label: 'Done' },
  { id: 'declined', label: 'Declined' },
];

export const CUSTOM_KINDS = ['Bag', 'Charm / keychain', 'Plushie', 'Clothing', 'Accessory', 'Home decor', 'Something else'];

export const BUDGETS = ['Under 20 DT', '20 – 50 DT', '50 – 100 DT', '100 DT +', 'Not sure yet'];
