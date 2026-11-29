export const COLORS = {
  ivory: '#FAF7F2',
  cream: '#F4ECE1',
  sand: '#E8DDCF',
  gold: '#C5A880',
  goldLight: '#EADBC8',
  goldDark: '#9F8055',
  goldRich: '#B59363',
  charcoal: '#1A1918',
  charcoalSoft: '#2D2B29',
  muted: '#635F59',
  sage: '#586959',
  border: 'rgba(197, 168, 128, 0.28)',
  white: '#FFFFFF',
  success: '#1F7A4C',
  warning: '#B45309',
  danger: '#B91C1C',
};

export const ROLES = {
  CUSTOMER: 'CUSTOMER',
  PRODUCER: 'PRODUCER',
  DEALER: 'DEALER',
  PROMOTER: 'PROMOTER',
  MEDIA_MANAGER: 'MEDIA_MANAGER',
  DELIVERY_PARTNER: 'DELIVERY_PARTNER',
  ADMIN: 'ADMIN',
};

export const CONCERNS = [
  'All',
  'Youth & Radiance',
  'Barrier Repair',
  'Pigmentation & Tone',
  'Acne & Blemishes',
  'Dryness & Moisture Deficit',
  'Under-Eye & Fatigue',
  'Hair Fall & Scalp',
];

export const CATEGORIES = [
  'All',
  'Pure Essential Oils',
  'Cold Processed Soaps',
  'Lip & Facial Care',
  'Botanical Mists',
  'Hair & Wellness',
];

export const SORT_OPTIONS = [
  { id: '', label: 'Featured' },
  { id: 'price_asc', label: 'Price: Low-High' },
  { id: 'price_desc', label: 'Price: High-Low' },
  { id: 'rating', label: 'Top Rated' },
];

export const ORDER_STATUS_LIST = [
  'PENDING_PAYMENT',
  'PAYMENT_VERIFIED',
  'PROCESSING',
  'SHIPPED',
  'DISPATCHED',
  'DELIVERED',
  'CANCELLED',
];

export const DELIVERY_FAILURE_REASONS = [
  'Customer Unavailable',
  'Incorrect / Incomplete Address',
  'Customer Refused Package',
  'Phone Unreachable',
  'Building Entry Restricted',
];
