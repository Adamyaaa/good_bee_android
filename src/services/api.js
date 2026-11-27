import { ENV } from '../config/env';
import { BRAND_MEDIA, LOCAL_MEDIA_MAP } from '../config/mediaAssets';

async function request(path, { method = 'GET', body, token } = {}) {
  const headers = {
    Accept: 'application/json',
    ...(body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const response = await fetch(`${ENV.API_BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || `Request failed (${response.status})`);
  }

  return data;
}

export function resolveImageSource(imagePath) {
  if (!imagePath) {
    return BRAND_MEDIA.fallbackProduct;
  }
  const normalized = imagePath.startsWith('/') ? imagePath : `/${imagePath}`;
  if (LOCAL_MEDIA_MAP[normalized]) {
    return LOCAL_MEDIA_MAP[normalized];
  }
  if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
    return { uri: imagePath };
  }
  if (normalized.startsWith('/images_ref/') || normalized.startsWith('/assets/')) {
    return BRAND_MEDIA.fallbackProduct;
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

  // Orders & Stage 1 No-Gateway Checkout (UPI Intent / COD / WhatsApp)
  createOrder: (payload, token) =>
    request('/api/v1/orders', { method: 'POST', body: payload, token }),
  getOrder: (orderId) => request(`/api/v1/orders/${encodeURIComponent(orderId)}`),
  verifyOrderQr: (orderId, upiRef) =>
    request(`/api/v1/orders/${encodeURIComponent(orderId)}/verify-qr`, {
      method: 'POST',
      body: { upiRef },
    }),

  // Dealer Portal
  getDealerCatalog: (token) => request('/api/v1/dealer/catalog', { token }),
  getDealerOrders: (token) => request('/api/v1/dealer/orders', { token }),

  // Promoter Portal
  getPromoterStats: (token) => request('/api/v1/promoter/stats', { token }),

  // Producer Portal
  getProducerSubmissions: (token) => request('/api/v1/producer/submissions', { token }),
  createProducerSubmission: (payload, token) =>
    request('/api/v1/producer/submissions', { method: 'POST', body: payload, token }),

  // Delivery Partner Portal
  getDeliveryDashboard: (token) => request('/api/v1/delivery/dashboard', { token }),
  getDeliveries: (token, status = 'ALL') =>
    request(`/api/v1/delivery/deliveries${status && status !== 'ALL' ? `?status=${status}` : ''}`, { token }),
  updateDeliveryAction: (id, action, body, token) =>
    request(`/api/v1/delivery/deliveries/${id}/${action}`, { method: 'PUT', body, token }),

  // Media Manager Portal
  getMediaProducts: (token) => request('/api/v1/media/products', { token }),
  getSiteContent: (token) => request('/api/v1/media/site-content', { token }),

  // Admin Control Tower
  getAdminAnalytics: (token) => request('/api/v1/admin/analytics', { token }),
  getAdminSubmissions: (token) => request('/api/v1/admin/submissions', { token }),
  decideSubmission: (id, decision, reason, token) =>
    request(`/api/v1/admin/submissions/${id}/decide`, {
      method: 'POST',
      body: { decision, reason },
      token,
    }),
  getAdminRules: (token) => request('/api/v1/admin/rules', { token }),
  getAdminUsers: (token) => request('/api/v1/admin/users', { token }),
};
