import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Check, RefreshCw, X } from 'lucide-react-native';
import { COLORS, ROLES } from '../config/theme';
import { useAuth } from '../context/AuthContext';
import { GoodBeeMobileApi } from '../services/api';

const PORTAL_TABS = [
  ROLES.CUSTOMER,
  ROLES.DEALER,
  ROLES.PROMOTER,
  ROLES.PRODUCER,
  ROLES.DELIVERY_PARTNER,
  ROLES.MEDIA_MANAGER,
  ROLES.ADMIN,
];

export default function PortalsScreen({ navigation }) {
  const { user, token } = useAuth();
  const [activePortal, setActivePortal] = useState(user?.role || ROLES.CUSTOMER);
  const [loading, setLoading] = useState(false);
  const [portalData, setPortalData] = useState(null);
  const [error, setError] = useState('');

  // Customer order lookup
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  // Producer quick submission
  const [subTitle, setSubTitle] = useState('');
  const [subCategory, setSubCategory] = useState('Pure Essential Oils');
  const [subPrice, setSubPrice] = useState('');

  useEffect(() => {
    if (user?.role) setActivePortal(user.role);
  }, [user?.role]);

  const loadPortalData = useCallback(async () => {
    if (!token || !user) return;
    setLoading(true);
    setError('');
    try {
      if (activePortal === ROLES.ADMIN) {
        const [analytics, submissions, rules] = await Promise.all([
          GoodBeeMobileApi.getAdminAnalytics(token),
          GoodBeeMobileApi.getAdminSubmissions(token),
          GoodBeeMobileApi.getAdminRules(token),
        ]);
        setPortalData({ analytics, submissions: submissions.submissions || [], rules: rules.rules });
      } else if (activePortal === ROLES.DEALER) {
        const [catalog, orders] = await Promise.all([
          GoodBeeMobileApi.getDealerCatalog(token),
          GoodBeeMobileApi.getDealerOrders(token),
        ]);
        setPortalData({ ...catalog, orders: orders.orders || [] });
      } else if (activePortal === ROLES.PROMOTER) {
        const stats = await GoodBeeMobileApi.getPromoterStats(token);
        setPortalData(stats);
      } else if (activePortal === ROLES.PRODUCER) {
        const res = await GoodBeeMobileApi.getProducerSubmissions(token);
        setPortalData({ submissions: res.submissions || [] });
      } else if (activePortal === ROLES.DELIVERY_PARTNER) {
        const [dashboard, deliveries] = await Promise.all([
          GoodBeeMobileApi.getDeliveryDashboard(token),
          GoodBeeMobileApi.getDeliveries(token, 'ALL'),
        ]);
        setPortalData({ dashboard, deliveries: deliveries.deliveries || [] });
      } else if (activePortal === ROLES.MEDIA_MANAGER) {
        const res = await GoodBeeMobileApi.getMediaProducts(token);
        setPortalData({ products: res.products || [] });
      } else {
        setPortalData({ loyaltyPoints: user.loyaltyPoints || 0 });
      }
    } catch (err) {
      setError(err.message || 'Could not load portal data.');
      setPortalData(null);
    } finally {
      setLoading(false);
    }
  }, [activePortal, token, user]);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  if (!user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <View style={styles.center}>
          <Text style={styles.title}>Multi-Role Portals</Text>
          <Text style={styles.muted}>
            Sign in to access Customer, Dealer, Promoter, Producer, Delivery, Media, or Admin
            dashboards.
          </Text>
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate('Account')}
          >
            <Text style={styles.primaryBtnText}>Go to Sign In</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const visibleTabs = user.role === ROLES.ADMIN ? PORTAL_TABS : [user.role];

  const handleTrackOrder = async () => {
    if (!trackId.trim()) return;
    try {
      const res = await GoodBeeMobileApi.getOrder(trackId.trim());
      setTrackedOrder(res.order);
    } catch (err) {
      Alert.alert('Order Lookup', err.message);
    }
  };

  const handleCreateSubmission = async () => {
    if (!subTitle.trim() || !subPrice.trim()) {
      Alert.alert('Required', 'Enter formulation title and price.');
      return;
    }
    try {
      await GoodBeeMobileApi.createProducerSubmission(
        { title: subTitle.trim(), category: subCategory, price: Number(subPrice) },
        token
      );
      setSubTitle('');
      setSubPrice('');
      loadPortalData();
      Alert.alert('Submitted', 'Formulation queued for Admin review.');
    } catch (err) {
      Alert.alert('Submission Failed', err.message);
    }
  };

  const handleAdminDecision = async (id, decision) => {
    try {
      await GoodBeeMobileApi.decideSubmission(id, decision, '', token);
      loadPortalData();
    } catch (err) {
      Alert.alert('Decision Error', err.message);
    }
  };

  const handleDeliveryAction = async (id, action) => {
    try {
      await GoodBeeMobileApi.updateDeliveryAction(id, action, {}, token);
      loadPortalData();
    } catch (err) {
      Alert.alert('Delivery Update Error', err.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>{user.role} WORKSPACE</Text>
          <Text style={styles.title}>{activePortal.replace('_', ' ')}</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={loadPortalData}>
          <RefreshCw size={16} color={COLORS.charcoal} />
        </TouchableOpacity>
      </View>

      {visibleTabs.length > 1 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabStrip}>
          {visibleTabs.map((roleKey) => {
            const active = activePortal === roleKey;
            return (
              <TouchableOpacity
                key={roleKey}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setActivePortal(roleKey)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{roleKey}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      ) : null}

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.goldDark} style={{ marginTop: 30 }} />
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : activePortal === ROLES.CUSTOMER ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Bee-Coin Rewards</Text>
              <Text style={styles.metric}>{user.loyaltyPoints || 0} Points</Text>
              <Text style={styles.muted}>Earn 1 Bee-Coin per ₹20 spent on Good Bee orders.</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Track Order</Text>
              <TextInput
                style={styles.input}
                placeholder="Order ID (e.g. GB-ORD-123456)"
                value={trackId}
                onChangeText={setTrackId}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleTrackOrder}>
                <Text style={styles.primaryBtnText}>Check Status</Text>
              </TouchableOpacity>
              {trackedOrder ? (
                <View style={styles.subCard}>
                  <Text style={styles.subTitle}>#{trackedOrder.id}</Text>
                  <Text style={styles.muted}>
                    Status: {trackedOrder.orderStatus} • Payment: {trackedOrder.paymentStatus} • ₹
                    {trackedOrder.total}
                  </Text>
                </View>
              ) : null}
            </View>
          </>
        ) : activePortal === ROLES.DEALER && portalData ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{portalData.dealerCompany || portalData.dealerName}</Text>
              <Text style={styles.metric}>{portalData.discountPct}% Wholesale Margin</Text>
              <Text style={styles.muted}>{portalData.dealerTier}</Text>
            </View>
            {(portalData.catalog || []).map((item) => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.subTitle}>{item.title}</Text>
                <Text style={styles.muted}>
                  Retail ₹{item.retailPrice} → Wholesale ₹{item.wholesalePrice} (MOQ{' '}
                  {item.minOrderQuantity})
                </Text>
              </View>
            ))}
          </>
        ) : activePortal === ROLES.PROMOTER && portalData ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Affiliate Studio</Text>
            <Text style={styles.metric}>Code: {portalData.referralCode}</Text>
            <Text style={styles.muted}>
              Commission: {portalData.commissionPct}% • Conversions: {portalData.convertedOrdersCount}{' '}
              • Earned: ₹{portalData.earnedCommission}
            </Text>
          </View>
        ) : activePortal === ROLES.PRODUCER && portalData ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Submit New Formulation</Text>
              <TextInput
                style={styles.input}
                placeholder="Formulation Title"
                value={subTitle}
                onChangeText={setSubTitle}
              />
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                placeholder="Category"
                value={subCategory}
                onChangeText={setSubCategory}
              />
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                placeholder="Price (INR)"
                keyboardType="numeric"
                value={subPrice}
                onChangeText={setSubPrice}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateSubmission}>
                <Text style={styles.primaryBtnText}>Submit for Admin Review</Text>
              </TouchableOpacity>
            </View>
            {(portalData.submissions || []).map((s) => (
              <View key={s.id} style={styles.card}>
                <Text style={styles.subTitle}>{s.title}</Text>
                <Text style={styles.muted}>
                  Status: {s.status} • ₹{s.price}
                </Text>
              </View>
            ))}
          </>
        ) : activePortal === ROLES.DELIVERY_PARTNER && portalData ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dispatch Summary</Text>
              <Text style={styles.muted}>
                Assigned: {portalData.dashboard?.stats?.totalAssigned || 0} • In Transit:{' '}
                {portalData.dashboard?.stats?.inTransit || 0} • Delivered:{' '}
                {portalData.dashboard?.stats?.delivered || 0}
              </Text>
            </View>
            {(portalData.deliveries || []).map((del) => (
              <View key={del.id} style={styles.card}>
                <Text style={styles.subTitle}>
                  Order #{del.orderId} ({del.deliveryStatus})
                </Text>
                <Text style={styles.muted}>{del.customerName || del.destinationAddress}</Text>
                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={styles.smallBtn}
                    onPress={() => handleDeliveryAction(del.id, 'pickup')}
                  >
                    <Text style={styles.smallBtnText}>Pickup</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.smallBtn}
                    onPress={() => handleDeliveryAction(del.id, 'dispatch')}
                  >
                    <Text style={styles.smallBtnText}>Dispatch</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.smallBtn, { backgroundColor: COLORS.success }]}
                    onPress={() => handleDeliveryAction(del.id, 'delivered')}
                  >
                    <Text style={styles.smallBtnText}>Delivered</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        ) : activePortal === ROLES.MEDIA_MANAGER && portalData ? (
          (portalData.products || []).map((p) => (
            <View key={p.id} style={styles.card}>
              <Text style={styles.subTitle}>{p.title}</Text>
              <Text style={styles.muted}>
                SKU: {p.sku} • Stock: {p.stock} • Status: {p.status}
              </Text>
            </View>
          ))
        ) : activePortal === ROLES.ADMIN && portalData ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Control Tower Metrics</Text>
              <Text style={styles.metric}>
                ₹{Number(portalData.analytics?.revenue || 0).toLocaleString('en-IN')} Revenue
              </Text>
              <Text style={styles.muted}>
                Orders: {portalData.analytics?.ordersCount || 0} • Pending Approvals:{' '}
                {portalData.analytics?.pendingApprovalsCount || 0} • Low Stock:{' '}
                {portalData.analytics?.lowStockCount || 0}
              </Text>
            </View>
            {(portalData.submissions || []).map((sub) => (
              <View key={sub.id} style={styles.card}>
                <Text style={styles.subTitle}>{sub.title}</Text>
                <Text style={styles.muted}>
                  {sub.producerName} • {sub.status} • ₹{sub.price}
                </Text>
                {sub.status === 'PENDING_REVIEW' ? (
                  <View style={styles.actionRow}>
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: COLORS.success }]}
                      onPress={() => handleAdminDecision(sub.id, 'APPROVE')}
                    >
                      <Check size={13} color={COLORS.white} />
                      <Text style={styles.smallBtnText}>Approve</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.smallBtn, { backgroundColor: COLORS.danger }]}
                      onPress={() => handleAdminDecision(sub.id, 'REJECT')}
                    >
                      <X size={13} color={COLORS.white} />
                      <Text style={styles.smallBtnText}>Reject</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  eyebrow: { fontSize: 10, fontWeight: '700', color: COLORS.goldDark, letterSpacing: 1.4 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.charcoal },
  refreshBtn: { padding: 9, borderRadius: 12, backgroundColor: COLORS.cream },
  tabStrip: { maxHeight: 50, paddingHorizontal: 14, paddingVertical: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  chipActive: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  chipText: { fontSize: 11, fontWeight: '700', color: COLORS.charcoal },
  chipTextActive: { color: COLORS.ivory },
  content: { padding: 14, gap: 12, paddingBottom: 30 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28, gap: 12 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  subCard: {
    marginTop: 10,
    backgroundColor: COLORS.cream,
    padding: 10,
    borderRadius: 10,
  },
  cardTitle: { fontSize: 15, fontWeight: '800', color: COLORS.charcoal, marginBottom: 4 },
  subTitle: { fontSize: 14, fontWeight: '700', color: COLORS.charcoal },
  metric: { fontSize: 22, fontWeight: '800', color: COLORS.goldDark, marginVertical: 4 },
  muted: { fontSize: 12, color: COLORS.muted, lineHeight: 18 },
  errorText: { fontSize: 13, color: COLORS.danger },
  input: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.charcoal,
  },
  primaryBtn: {
    marginTop: 10,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: COLORS.ivory, fontWeight: '700', fontSize: 13 },
  actionRow: { flexDirection: 'row', gap: 8, marginTop: 10 },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.charcoal,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  smallBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
});
