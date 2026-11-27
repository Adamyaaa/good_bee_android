import { Platform } from 'react-native';

const defaultLocalApi =
  Platform.OS === 'android' ? 'http://10.0.2.2:5000' : 'http://localhost:5000';

export const ENV = {
  API_BASE_URL: (process.env.EXPO_PUBLIC_API_URL || defaultLocalApi).replace(/\/$/, ''),
  WHATSAPP_NUMBER: process.env.EXPO_PUBLIC_WHATSAPP_NUMBER || '+919963075000',
  UPI_VPA: process.env.EXPO_PUBLIC_UPI_VPA || 'goodbee.official@okaxis',
  PAYEE_NAME: process.env.EXPO_PUBLIC_PAYEE_NAME || 'GOOD BEE Skincare Laboratory',
};
