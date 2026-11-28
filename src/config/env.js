export const ENV = {
  API_BASE_URL: (process.env.EXPO_PUBLIC_API_URL || 'https://goodbee-api.onrender.com').replace(/\/$/, ''),
  WHATSAPP_NUMBER: process.env.EXPO_PUBLIC_WHATSAPP_NUMBER || '+919963075000',
  UPI_VPA: process.env.EXPO_PUBLIC_UPI_VPA || 'goodbee.official@okaxis',
  PAYEE_NAME: process.env.EXPO_PUBLIC_PAYEE_NAME || 'GOOD BEE Skincare Laboratory',
};
