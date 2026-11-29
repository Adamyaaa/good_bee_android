import { ENV } from '../config/env';
import { BRAND_MEDIA, LOCAL_MEDIA_MAP } from '../config/mediaAssets';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const PINCODE_PREFIX_MAP = {
  '11': { state: 'Delhi', city: 'New Delhi' },
  '40': { state: 'Maharashtra', city: 'Mumbai' },
  '41': { state: 'Maharashtra', city: 'Pune' },
  '56': { state: 'Karnataka', city: 'Bengaluru' },
  '60': { state: 'Tamil Nadu', city: 'Chennai' },
  '50': { state: 'Telangana', city: 'Hyderabad' },
  '38': { state: 'Gujarat', city: 'Ahmedabad' },
  '70': { state: 'West Bengal', city: 'Kolkata' },
  '22': { state: 'Uttar Pradesh', city: 'Lucknow' },
  '20': { state: 'Uttar Pradesh', city: 'Noida' },
  '30': { state: 'Rajasthan', city: 'Jaipur' },
  '68': { state: 'Kerala', city: 'Kochi' },
  '16': { state: 'Punjab', city: 'Chandigarh' },
  '45': { state: 'Madhya Pradesh', city: 'Indore' },
};

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {
    Accept: 'application/json',
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const retryDelays = [1500, 3000, 5000];
  let response = null;
  let lastError = null;

  for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
    try {
      response = await fetch(`${ENV.API_BASE_URL}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined,
      });
      if (![502, 503, 504].includes(response.status) || attempt === retryDelays.length) {
        break;
      }
    } catch (err) {
      lastError = err;
      if (attempt === retryDelays.length) {
        throw new Error(
          `Unable to reach Good Bee server (${ENV.API_BASE_URL}). ${err.message || ''}`.trim()
        );
      }
    }
    await sleep(retryDelays[attempt]);
  }

  if (!response) {
    throw lastError || new Error(`Unable to reach Good Bee server (${ENV.API_BASE_URL})`);
  }

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    const err = new Error(data.error || data.message || `Request failed (${response.status})`);
    err.status = response.status;
    throw err;
  }

  return data;
}

export function resolveImageSource(imagePath) {
  if (!imagePath) {
    return BRAND_MEDIA.fallbackProduct;
  }
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return { uri: imagePath };
  }
  const normalized = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  if (LOCAL_MEDIA_MAP[normalized]) {
    return LOCAL_MEDIA_MAP[normalized];
  }
  return { uri: `${ENV.API_BASE_URL}${normalized}` };
}

export function buildUpiIntentUrl({ orderId, amount, vpa = ENV.UPI_VPA, payeeName = ENV.PAYEE_NAME }) {
  const note = `Good Bee Order ${orderId}`;
  return (
    `upi://pay?pa=${encodeURIComponent(vpa)}` +
    `&pn=${encodeURIComponent(payeeName)}` +
    `&am=${Number(amount).toFixed(2)}` +
    `&cu=INR` +
    `&tn=${encodeURIComponent(note)}` +
    `&tr=${encodeURIComponent(orderId)}`
  );
}

export function buildWhatsAppUrl(message, phone = ENV.WHATSAPP_NUMBER) {
  const digits = String(phone).replace(/[^0-9]/g, '');
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export async function lookupPincode(cleanPin) {
  if (!cleanPin || cleanPin.length !== 6) return null;
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${cleanPin}`);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && data[0]?.Status === 'Success' && data[0]?.PostOffice?.length > 0) {
        const po = data[0].PostOffice[0];
        return { city: po.District, state: po.State, source: 'IndiaPost' };
      }
    }
  } catch {
    // fallback to prefix map
  }
  const entry = PINCODE_PREFIX_MAP[cleanPin.slice(0, 2)];
  return entry ? { ...entry, source: 'Heuristic' } : null;
}

export const GoodBeeMobileApi = {
  // System & Config
  health: () => request('/api/health'),
  getPublicConfig: () => request('/api/v1/config/public'),

  // Auth
  login: (email, password) =>
    request('/api/v1/auth/login', { method: 'POST', body: { email, password } }),
  register: (payload) =>
    request('/api/v1/auth/register', { method: 'POST', body: payload }),
  getMe: (token) => request('/api/v1/auth/me', { token }),

  // Storefront Products & Reviews
  getProducts: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '' && v !== 'All')
    );
    const qs = new URLSearchParams(cleanParams).toString();
    return request(`/api/v1/products${qs ? `?${qs}` : ''}`);
  },
  getProductBySlug: (slug) => request(`/api/v1/products/${encodeURIComponent(slug)}`),
  getProductReviews: (productId) => request(`/api/v1/products/${productId}/reviews`),
  submitProductReview: (productId, payload, token) =>
    request(`/api/v1/products/${productId}/reviews`, { method: 'POST', body: payload, token }),

  // Orders & Stage 1 Checkout
  createOrder: (payload, token) =>
    request('/api/v1/orders', { method: 'POST', body: payload, token }),
  getMyOrders: (token) => request('/api/v1/orders/my', { token }),
  trackOrder: (q) => request(`/api/v1/orders/track?q=${encodeURIComponent(q)}`),
  getOrder: (orderId) => request(`/api/v1/orders/${encodeURIComponent(orderId)}`),
  verifyOrderQr: (orderId, upiRef) =>
    request(`/api/v1/orders/${encodeURIComponent(orderId)}/verify-qr`, {
      method: 'POST',
      body: { upiRef },
    }),

  // Dealer Portal
  getDealerCatalog: (token) => request('/api/v1/dealer/catalog', { token }),
  getDealerOrders: (token) => request('/api/v1/dealer/orders', { token }),
  createDealerOrder: (payload, token) =>
    request('/api/v1/dealer/orders', { method: 'POST', body: payload, token }),

  // Promoter Portal
  getPromoterStats: (token) => request('/api/v1/promoter/stats', { token }),

  // Producer Portal
  getProducerSubmissions: (token) => request('/api/v1/producer/submissions', { token }),
  createProducerSubmission: (payload, token) =>
    request('/api/v1/producer/submissions', { method: 'POST', body: payload, token }),
  updateProducerSubmission: (id, payload, token) =>
    request(`/api/v1/producer/submissions/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
      token,
    }),

  // Delivery Partner Portal
  getDeliveryDashboard: (token) => request('/api/v1/delivery/dashboard', { token }),
  getDeliveries: (token, status = 'ALL', search = '') => {
    const params = {};
    if (status && status !== 'ALL') params.status = status;
    if (search && search.trim()) params.search = search.trim();
    const qs = new URLSearchParams(params).toString();
    return request(`/api/v1/delivery/deliveries${qs ? `?${qs}` : ''}`, { token });
  },
  getDeliveryHistory: (token, status = 'ALL') =>
    request(`/api/v1/delivery/history${status && status !== 'ALL' ? `?status=${status}` : ''}`, { token }),
  getDeliveryNotifications: (token) => request('/api/v1/delivery/notifications', { token }),
  markNotificationRead: (id, token) =>
    request(`/api/v1/delivery/notifications/${encodeURIComponent(id)}/read`, { method: 'PUT', token }),
  markAllNotificationsRead: (token) =>
    request('/api/v1/delivery/notifications/mark-all-read', { method: 'PUT', token }),
  getDeliveryProfile: (token) => request('/api/v1/delivery/profile', { token }),
  updateDeliveryProfile: (payload, token) =>
    request('/api/v1/delivery/profile', { method: 'PUT', body: payload, token }),
  updateDeliveryAction: (id, action, body, token) =>
    request(`/api/v1/delivery/deliveries/${encodeURIComponent(id)}/${action}`, {
      method: 'PUT',
      body,
      token,
    }),

  // Media Manager Portal
  getMediaProducts: (token) => request('/api/v1/media/products', { token }),
  updateMediaStock: (id, payload, token) =>
    request(`/api/v1/media/products/${encodeURIComponent(id)}/stock`, {
      method: 'PUT',
      body: payload,
      token,
    }),
  updateMediaPhotos: (id, payload, token) =>
    request(`/api/v1/media/products/${encodeURIComponent(id)}/media`, {
      method: 'PUT',
      body: payload,
      token,
    }),
  updateMediaContent: (id, payload, token) =>
    request(`/api/v1/media/products/${encodeURIComponent(id)}/content`, {
      method: 'PUT',
      body: payload,
      token,
    }),
  getSiteContent: (token) => request('/api/v1/media/site-content', { token }),
  updateSiteContent: (payload, token) =>
    request('/api/v1/media/site-content', { method: 'PUT', body: payload, token }),
  getMediaPresets: (token) => request('/api/v1/media/presets', { token }),

  // Admin Control Tower
  getAdminAnalytics: (token) => request('/api/v1/admin/analytics', { token }),
  getAdminUsers: (token) => request('/api/v1/admin/users', { token }),
  updateUserRole: (id, payload, token) =>
    request(`/api/v1/admin/users/${encodeURIComponent(id)}/role`, { method: 'PUT', body: payload, token }),
  getAdminOrders: (token) => request('/api/v1/admin/orders', { token }),
  updateOrderStatus: (id, payload, token) =>
    request(`/api/v1/admin/orders/${encodeURIComponent(id)}/status`, { method: 'PUT', body: payload, token }),
  getAdminProducts: (token) => request('/api/v1/admin/products', { token }),
  createAdminProduct: (payload, token) =>
    request('/api/v1/admin/products', { method: 'POST', body: payload, token }),
  updateAdminProduct: (id, payload, token) =>
    request(`/api/v1/admin/products/${encodeURIComponent(id)}`, { method: 'PUT', body: payload, token }),
  deleteAdminProduct: (id, token) =>
    request(`/api/v1/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
  getAdminWholesalers: (token) => request('/api/v1/admin/wholesalers', { token }),
  createAdminWholesaler: (payload, token) =>
    request('/api/v1/admin/wholesalers', { method: 'POST', body: payload, token }),
  updateWholesalerCommission: (id, marginPct, token) =>
    request(`/api/v1/admin/wholesalers/${encodeURIComponent(id)}/commission`, {
      method: 'PUT',
      body: { marginPct },
      token,
    }),
  getAdminSubmissions: (token) => request('/api/v1/admin/submissions', { token }),
  decideSubmission: (id, decision, reason, token) =>
    request(`/api/v1/admin/submissions/${encodeURIComponent(id)}/decide`, {
      method: 'POST',
      body: { decision, reason },
      token,
    }),
  getAdminRules: (token) => request('/api/v1/admin/rules', { token }),
  updateAdminRules: (payload, token) =>
    request('/api/v1/admin/rules', { method: 'PUT', body: payload, token }),
  getAdminSiteContent: (token) => request('/api/v1/admin/site-content', { token }),
  updateAdminSiteContent: (payload, token) =>
    request('/api/v1/admin/site-content', { method: 'PUT', body: payload, token }),
};
