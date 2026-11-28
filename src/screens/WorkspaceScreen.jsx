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

const WORKSPACE_META = {
  [ROLES.CUSTOMER]: { eyebrow: 'PATRON REWARDS', title: 'Orders & Rewards' },
  [ROLES.DEALER]: { eyebrow: 'WHOLESALE ACCESS', title: 'Wholesale Catalog' },
  [ROLES.PROMOTER]: { eyebrow: 'AFFILIATE ACCESS', title: 'Affiliate Earnings' },
  [ROLES.PRODUCER]: { eyebrow: 'PARTNER LAB', title: 'My Formulations' },
  [ROLES.DELIVERY_PARTNER]: { eyebrow: 'DISPATCH DESK', title: 'Assigned Deliveries' },
  [ROLES.MEDIA_MANAGER]: { eyebrow: 'CONTENT STUDIO', title: 'Product Media & Stock' },
  [ROLES.ADMIN]: { eyebrow: 'ADMIN ACCESS', title: 'Control Tower' },
};

export default function WorkspaceScreen() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  // Customer order lookup
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  // Producer submission
  const [subTitle, setSubTitle] = useState('');
  const [subCategory, setSubCategory] = useState('Pure Essential Oils');
  const [subPrice, setSubPrice] = useState('');

  const role = user?.role || ROLES.CUSTOMER;
  const meta = WORKSPACE_META[role] || WORKSPACE_META[ROLES.CUSTOMER];

  const loadWorkspace = useCallback(async () => {
    if (!token || !user) return;
    setLoading(true);
    setError('');
    try {
      if (role === ROLES.ADMIN) {
        const [analytics, submissions, rules] = await Promise.all([
          GoodBeeMobileApi.getAdminAnalytics(token),
          GoodBeeMobileApi.getAdminSubmissions(token),
          GoodBeeMobileApi.getAdminRules(token),
        ]);
        setData({ analytics, submissions: submissions.submissions || [], rules: rules.rules });
      } else if (role === ROLES.DEALER) {
        const [catalog, orders] = await Promise.all([
          GoodBeeMobileApi.getDealerCatalog(token),
          GoodBeeMobileApi.getDealerOrders(token),
        ]);
        setData({ ...catalog, orders: orders.orders || [] });
      } else if (role === ROLES.PROMOTER) {
        const stats = await GoodBeeMobileApi.getPromoterStats(token);
        setData(stats);
      } else if (role === ROLES.PRODUCER) {
        const res = await GoodBeeMobileApi.getProducerSubmissions(token);
        setData({ submissions: res.submissions || [] });
      } else if (role === ROLES.DELIVERY_PARTNER) {
        const [dashboard, deliveries] = await Promise.all([
          GoodBeeMobileApi.getDeliveryDashboard(token),
          GoodBeeMobileApi.getDeliveries(token, 'ALL'),
        ]);
        setData({ dashboard, deliveries: deliveries.deliveries || [] });
      } else if (role === ROLES.MEDIA_MANAGER) {
        const res = await GoodBeeMobileApi.getMediaProducts(token);
        setData({ products: res.products || [] });
      } else {
        const myOrdersRes = await GoodBeeMobileApi.getMyOrders(token);
        const orders = myOrdersRes.orders || [];
        const earnedPoints = orders.reduce((sum, ord) => sum + Math.floor((Number(ord.total) || 0) / 20), 0);
        setData({
          orders,
          loyaltyPoints: orders.length > 0 ? earnedPoints : (user.loyaltyPoints || 0),
        });
      }
    } catch (err) {
      setError(err.message || 'Unable to load workspace data.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [role, token, user]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleTrackOrder = async () => {
    if (!trackId.trim()) return;
    try {
      const res = await GoodBeeMobileApi.trackOrder(trackId.trim());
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
      loadWorkspace();
      Alert.alert('Submitted', 'Formulation queued for Admin review.');
    } catch (err) {
      Alert.alert('Submission Failed', err.message);
    }
  };

  const handleAdminDecision = async (id, decision) => {
    try {
      await GoodBeeMobileApi.decideSubmission(id, decision, '', token);
      loadWorkspace();
    } catch (err) {
      Alert.alert('Decision Error', err.message);
    }
  };

  const handleDeliveryAction = async (id, action) => {
    try {
      await GoodBeeMobileApi.updateDeliveryAction(id, action, {}, token);
      loadWorkspace();
    } catch (err) {
      Alert.alert('Delivery Update Error', err.message);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.eyebrow}>{meta.eyebrow}</Text>
          <Text style={styles.title}>{meta.title}</Text>
        </View>
        <TouchableOpacity style={styles.refreshBtn} onPress={loadWorkspace}>
          <RefreshCw size={16} color={COLORS.charcoal} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading ? (
          <ActivityIndicator size="large" color={COLORS.goldDark} style={{ marginTop: 30 }} />
        ) : error ? (
          <View style={styles.card}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : role === ROLES.CUSTOMER ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Bee-Coin Balance</Text>
              <Text style={styles.metric}>{data?.loyaltyPoints ?? user?.loyaltyPoints ?? 0} Points</Text>
              <Text style={styles.muted}>Earn 1 Bee-Coin per ₹20 spent across Web & Mobile orders.</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Track Any Order</Text>
              <TextInput
                style={styles.input}
                placeholder="Order ID (e.g. GB-ORD-90821) or Mobile"
                placeholderTextColor={COLORS.muted}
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
            <View style={styles.card}>
              <Text style={styles.cardTitle}>My Synced Orders ({data?.orders?.length || 0})</Text>
              {!data?.orders?.length ? (
                <Text style={styles.muted}>No orders found for your account yet.</Text>
              ) : (
                data.orders.map((ord) => (
                  <View key={ord.id} style={styles.subCard}>
                    <Text style={styles.subTitle}>
                      #{ord.id} • ₹{Number(ord.total || 0).toLocaleString('en-IN')}
                    </Text>
                    <Text style={styles.muted}>
                      Status: {ord.orderStatus || ord.status} • Payment: {ord.paymentStatus}
                    </Text>
                    <Text style={styles.muted}>
                      {(ord.items || []).map((it) => `${it.title} x${it.quantity}`).join(', ')}
                    </Text>
                  </View>
                ))
              )}
            </View>
          </>
        ) : role === ROLES.DEALER && data ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{data.dealerCompany || data.dealerName}</Text>
              <Text style={styles.metric}>{data.discountPct}% Wholesale Margin</Text>
              <Text style={styles.muted}>{data.dealerTier}</Text>
            </View>
            {(data.catalog || []).map((item) => (
              <View key={item.id} style={styles.card}>
                <Text style={styles.subTitle}>{item.title}</Text>
                <Text style={styles.muted}>
                  Retail ₹{item.retailPrice} → Wholesale ₹{item.wholesalePrice} (MOQ{' '}
                  {item.minOrderQuantity})
                </Text>
              </View>
            ))}
          </>
        ) : role === ROLES.PROMOTER && data ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Referral Overview</Text>
            <Text style={styles.metric}>Code: {data.referralCode}</Text>
            <Text style={styles.muted}>
              Commission: {data.commissionPct}% • Conversions: {data.convertedOrdersCount} • Earned:
              ₹{data.earnedCommission}
            </Text>
          </View>
        ) : role === ROLES.PRODUCER && data ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Submit New Formulation</Text>
              <TextInput
                style={styles.input}
                placeholder="Formulation Title"
                placeholderTextColor={COLORS.muted}
                value={subTitle}
                onChangeText={setSubTitle}
              />
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                placeholder="Category"
                placeholderTextColor={COLORS.muted}
                value={subCategory}
                onChangeText={setSubCategory}
              />
              <TextInput
                style={[styles.input, { marginTop: 8 }]}
                placeholder="Price (INR)"
                placeholderTextColor={COLORS.muted}
                keyboardType="numeric"
                value={subPrice}
                onChangeText={setSubPrice}
              />
              <TouchableOpacity style={styles.primaryBtn} onPress={handleCreateSubmission}>
                <Text style={styles.primaryBtnText}>Submit for Review</Text>
              </TouchableOpacity>
            </View>
            {(data.submissions || []).map((s) => (
              <View key={s.id} style={styles.card}>
                <Text style={styles.subTitle}>{s.title}</Text>
                <Text style={styles.muted}>
                  Status: {s.status} • ₹{s.price}
                </Text>
              </View>
            ))}
          </>
        ) : role === ROLES.DELIVERY_PARTNER && data ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Dispatch Summary</Text>
              <Text style={styles.muted}>
                Assigned: {data.dashboard?.stats?.totalAssigned || 0} • In Transit:{' '}
                {data.dashboard?.stats?.inTransit || 0} • Delivered:{' '}
                {data.dashboard?.stats?.delivered || 0}
              </Text>
            </View>
            {(data.deliveries || []).map((del) => (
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
        ) : role === ROLES.MEDIA_MANAGER && data ? (
          (data.products || []).map((p) => (
            <View key={p.id} style={styles.card}>
              <Text style={styles.subTitle}>{p.title}</Text>
              <Text style={styles.muted}>
                SKU: {p.sku} • Stock: {p.stock} • Status: {p.status}
              </Text>
            </View>
          ))
        ) : role === ROLES.ADMIN && data ? (
          <>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Storefront Metrics</Text>
              <Text style={styles.metric}>
                ₹{Number(data.analytics?.revenue || 0).toLocaleString('en-IN')} Revenue
              </Text>
              <Text style={styles.muted}>
                Orders: {data.analytics?.ordersCount || 0} • Pending Approvals:{' '}
                {data.analytics?.pendingApprovalsCount || 0} • Low Stock:{' '}
                {data.analytics?.lowStockCount || 0}
              </Text>
            </View>
            {(data.submissions || []).map((sub) => (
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
  content: { padding: 14, gap: 12, paddingBottom: 30 },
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
