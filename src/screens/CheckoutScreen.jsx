import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, CheckCircle2, MessageCircle, Smartphone, Truck } from 'lucide-react-native';
import { COLORS } from '../config/theme';
import { ENV } from '../config/env';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { GoodBeeMobileApi, buildUpiIntentUrl, buildWhatsAppUrl, lookupPincode } from '../services/api';

const PAYMENT_MODES = [
  { id: 'DYNAMIC_UPI_QR', label: 'UPI App Intent (GPay / PhonePe / Paytm)' },
  { id: 'CASH_ON_DELIVERY', label: 'Cash / UPI on Delivery (COD)' },
  { id: 'WHATSAPP_ORDER', label: 'Confirm Order on WhatsApp' },
];

export default function CheckoutScreen({ navigation }) {
  const { user, token } = useAuth();
  const { items, promoterCode, subtotal, discount, shipping, total, clearCart } = useCart();

  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [street, setStreet] = useState('402, High Street');
  const [city, setCity] = useState('Mumbai');
  const [stateName, setStateName] = useState('Maharashtra');
  const [pincode, setPincode] = useState('400001');
  const [paymentMethod, setPaymentMethod] = useState('DYNAMIC_UPI_QR');

  const [submitting, setSubmitting] = useState(false);
  const [createdOrder, setCreatedOrder] = useState(null);
  const [upiRef, setUpiRef] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [publicConfig, setPublicConfig] = useState(null);
  const [pincodeNotice, setPincodeNotice] = useState('');

  useEffect(() => {
    GoodBeeMobileApi.getPublicConfig()
      .then((cfg) => setPublicConfig(cfg))
      .catch(() => {});
  }, []);

  const handlePincodeChange = async (val) => {
    const cleanPin = val.replace(/[^0-9]/g, '').slice(0, 6);
    setPincode(cleanPin);
    if (cleanPin.length === 6) {
      setPincodeNotice('Detecting city & state...');
      const res = await lookupPincode(cleanPin);
      if (res) {
        setCity(res.city);
        setStateName(res.state);
        setPincodeNotice(`Auto-filled: ${res.city}, ${res.state}`);
      } else {
        setPincodeNotice('Pincode verified for Priority Courier.');
      }
    } else {
      setPincodeNotice('');
    }
  };

  const handlePlaceOrder = async () => {
    if (!name.trim() || !phone.trim() || !street.trim() || !pincode.trim()) {
      Alert.alert('Missing Details', 'Please fill in your name, phone, street address, and pincode.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        items: items.map((i) => ({
          productId: i.id,
          title: i.title,
          price: i.price,
          quantity: i.quantity,
          image: i.image,
        })),
        customerName: name.trim(),
        customerEmail: email.trim(),
        customerPhone: phone.trim(),
        shippingAddress: {
          street: street.trim(),
          city: city.trim(),
          state: stateName.trim(),
          pincode: pincode.trim(),
        },
        promoterCode: promoterCode.trim() || undefined,
        paymentMethod,
      };

      const data = await GoodBeeMobileApi.createOrder(payload, token);
      setCreatedOrder(data);
      clearCart();

      if (paymentMethod === 'WHATSAPP_ORDER') {
        const msg = `Hello Good Bee! I placed order ${data.order.id} for ₹${data.order.total}. Name: ${name}, Phone: ${phone}, Address: ${street}, ${city} ${pincode}.`;
        const waPhone = publicConfig?.whatsapp?.phoneNumber || ENV.WHATSAPP_NUMBER;
        Linking.openURL(buildWhatsAppUrl(msg, waPhone)).catch(() => {});
      }
    } catch (err) {
      Alert.alert('Order Failed', err.message || 'Could not create order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenUpiApp = () => {
    if (!createdOrder?.order) return;
    const upiUrl =
      createdOrder.dynamicQr?.upiIntentString ||
      buildUpiIntentUrl({
        orderId: createdOrder.order.id,
        amount: createdOrder.order.total,
        vpa: publicConfig?.payment?.upiVpa || ENV.UPI_VPA,
        payeeName: publicConfig?.payment?.payeeName || ENV.PAYEE_NAME,
      });

    Linking.openURL(upiUrl).catch(() => {
      Alert.alert(
        'No UPI App Detected',
        'No UPI app could be opened on this device/emulator. You can confirm via UTR or WhatsApp.'
      );
    });
  };

  const handleConfirmUtr = async () => {
    if (!createdOrder?.order) return;
    if (!upiRef.trim()) {
      Alert.alert('UTR Required', 'Please enter your 12-digit UPI transaction reference ID.');
      return;
    }
    setVerifying(true);
    try {
      const res = await GoodBeeMobileApi.verifyOrderQr(createdOrder.order.id, upiRef.trim());
      setCreatedOrder((prev) => ({ ...prev, order: res.order }));
      Alert.alert('Reference Submitted', 'Your UPI reference has been logged for this order.');
    } catch (err) {
      Alert.alert('Verification Error', err.message || 'Could not record UTR.');
    } finally {
      setVerifying(false);
    }
  };

  if (createdOrder?.order) {
    const order = createdOrder.order;
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => navigation.navigate('MainTabs', { screen: 'Shop' })}>
            <ArrowLeft size={20} color={COLORS.charcoal} />
          </TouchableOpacity>
          <Text style={styles.topTitle}>Order Confirmation</Text>
          <View style={{ width: 20 }} />
        </View>

        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.successCard}>
            <CheckCircle2 size={36} color={COLORS.success} />
            <Text style={styles.successTitle}>Order #{order.id}</Text>
            <Text style={styles.successSub}>
              Status: {order.orderStatus} • Total: ₹{Number(order.total).toLocaleString('en-IN')}
            </Text>
          </View>

          {order.paymentMethod === 'DYNAMIC_UPI_QR' && order.paymentStatus !== 'PAID' ? (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Pay via UPI App (No Gateway Needed)</Text>
              <Text style={styles.muted}>
                Tap below to open GPay, PhonePe, Paytm, or BHIM with the exact invoice amount.
              </Text>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleOpenUpiApp}>
                <Smartphone size={16} color={COLORS.ivory} />
                <Text style={styles.primaryBtnText}>Open UPI App</Text>
              </TouchableOpacity>

              <Text style={[styles.label, { marginTop: 14 }]}>Enter 12-digit UPI UTR / Reference</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. 432198765432"
                placeholderTextColor={COLORS.muted}
                value={upiRef}
                onChangeText={setUpiRef}
              />
              <TouchableOpacity
                style={styles.secondaryBtn}
                onPress={handleConfirmUtr}
                disabled={verifying}
              >
                <Text style={styles.secondaryBtnText}>
                  {verifying ? 'Submitting...' : 'Submit UTR Reference'}
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <TouchableOpacity
            style={styles.whatsappBtn}
            onPress={() => {
              const url =
                createdOrder.whatsappSupportUrl ||
                buildWhatsAppUrl(`Order ${order.id} (₹${order.total}) - please confirm dispatch.`);
              Linking.openURL(url).catch(() => {});
            }}
          >
            <MessageCircle size={16} color={COLORS.sage} />
            <Text style={styles.whatsappText}>Share Order Confirmation on WhatsApp</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.doneBtn}
            onPress={() => navigation.navigate('MainTabs', { screen: 'Shop' })}
          >
            <Text style={styles.doneBtnText}>Back to Storefront</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <ArrowLeft size={20} color={COLORS.charcoal} />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Checkout</Text>
        <View style={{ width: 20 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Delivery Details</Text>
          <Text style={styles.label}>Full Name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Your name" />
          <Text style={styles.label}>Phone Number</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
            placeholder="+91..."
          />
          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            placeholder="you@example.com"
          />
          <Text style={styles.label}>Street Address</Text>
          <TextInput style={styles.input} value={street} onChangeText={setStreet} />
          <View style={styles.row2}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>City</Text>
              <TextInput style={styles.input} value={city} onChangeText={setCity} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Pincode</Text>
              <TextInput
                style={styles.input}
                value={pincode}
                onChangeText={handlePincodeChange}
                keyboardType="numeric"
                maxLength={6}
              />
            </View>
          </View>
          {pincodeNotice ? (
            <Text style={{ fontSize: 11, color: COLORS.sage, marginTop: 4, fontWeight: '600' }}>
              {pincodeNotice}
            </Text>
          ) : null}
          <Text style={styles.label}>State</Text>
          <TextInput style={styles.input} value={stateName} onChangeText={setStateName} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Stage 1 Payment / Order Mode</Text>
          {PAYMENT_MODES.map((mode) => {
            const active = paymentMethod === mode.id;
            return (
              <TouchableOpacity
                key={mode.id}
                style={[styles.modeOption, active && styles.modeOptionActive]}
                onPress={() => setPaymentMethod(mode.id)}
              >
                <Truck size={16} color={active ? COLORS.ivory : COLORS.charcoal} />
                <Text style={[styles.modeText, active && styles.modeTextActive]}>{mode.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Summary</Text>
          <Text style={styles.muted}>
            {items.length} item(s) • Subtotal ₹{subtotal} • Discount ₹{discount} • Shipping ₹{shipping}
          </Text>
          <Text style={styles.totalText}>Total Payable: ₹{total.toLocaleString('en-IN')}</Text>
        </View>

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={handlePlaceOrder}
          disabled={submitting || items.length === 0}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.ivory} />
          ) : (
            <Text style={styles.primaryBtnText}>Place Order</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  topTitle: { fontSize: 16, fontWeight: '800', color: COLORS.charcoal },
  content: { padding: 14, paddingBottom: 40, gap: 12 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.charcoal, marginBottom: 8 },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginTop: 8, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.charcoal,
  },
  row2: { flexDirection: 'row', gap: 10 },
  modeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  modeOptionActive: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  modeText: { fontSize: 13, fontWeight: '700', color: COLORS.charcoal, flex: 1 },
  modeTextActive: { color: COLORS.ivory },
  muted: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  totalText: { fontSize: 18, fontWeight: '800', color: COLORS.charcoal, marginTop: 8 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 6,
  },
  primaryBtnText: { color: COLORS.ivory, fontWeight: '800', fontSize: 14 },
  secondaryBtn: {
    marginTop: 10,
    backgroundColor: COLORS.goldDark,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  secondaryBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  successCard: {
    alignItems: 'center',
    backgroundColor: COLORS.white,
    padding: 20,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  successTitle: { fontSize: 20, fontWeight: '800', color: COLORS.charcoal, marginTop: 8 },
  successSub: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  whatsappBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.sage,
    paddingVertical: 13,
    borderRadius: 14,
  },
  whatsappText: { color: COLORS.sage, fontWeight: '700', fontSize: 13 },
  doneBtn: {
    backgroundColor: COLORS.cream,
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  doneBtnText: { color: COLORS.charcoal, fontWeight: '700' },
});
