import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RefreshCw } from 'lucide-react-native';
import { COLORS, ROLES } from '../config/theme';
import { useAuth } from '../context/AuthContext';
import { GoodBeeMobileApi } from '../services/api';

import AdminWorkspace from './workspaces/AdminWorkspace';
import MediaWorkspace from './workspaces/MediaWorkspace';
import DealerWorkspace from './workspaces/DealerWorkspace';
import DeliveryWorkspace from './workspaces/DeliveryWorkspace';
import ProducerWorkspace from './workspaces/ProducerWorkspace';
import PromoterWorkspace from './workspaces/PromoterWorkspace';
import CustomerWorkspace from './workspaces/CustomerWorkspace';

const WORKSPACE_META = {
  [ROLES.CUSTOMER]: { eyebrow: 'PATRON REWARDS', title: 'Orders & Rewards' },
  [ROLES.DEALER]: { eyebrow: 'WHOLESALE ACCESS', title: 'Dealer Portal' },
  [ROLES.PROMOTER]: { eyebrow: 'AFFILIATE ACCESS', title: 'Promoter Studio' },
  [ROLES.PRODUCER]: { eyebrow: 'PARTNER LAB', title: 'Producer Portal' },
  [ROLES.DELIVERY_PARTNER]: { eyebrow: 'DISPATCH DESK', title: 'Delivery Partner' },
  [ROLES.MEDIA_MANAGER]: { eyebrow: 'CONTENT STUDIO', title: 'Media & Stock' },
  [ROLES.ADMIN]: { eyebrow: 'ADMIN ACCESS', title: 'Control Tower' },
};

export default function WorkspaceScreen() {
  const { user, token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const role = user?.role || ROLES.CUSTOMER;
  const meta = WORKSPACE_META[role] || WORKSPACE_META[ROLES.CUSTOMER];

  const loadWorkspace = useCallback(async () => {
    if (!token || !user) return;
    setLoading(true);
    setError('');
    try {
      if (role === ROLES.ADMIN) {
        const [analytics, orders, products, submissions, users, wholesalers, rules, site] =
          await Promise.all([
            GoodBeeMobileApi.getAdminAnalytics(token),
            GoodBeeMobileApi.getAdminOrders(token),
            GoodBeeMobileApi.getAdminProducts(token),
            GoodBeeMobileApi.getAdminSubmissions(token),
            GoodBeeMobileApi.getAdminUsers(token),
            GoodBeeMobileApi.getAdminWholesalers(token),
            GoodBeeMobileApi.getAdminRules(token),
            GoodBeeMobileApi.getAdminSiteContent(token),
          ]);
        setData({
          analytics,
          orders: orders.orders || [],
          products: products.products || [],
          submissions: submissions.submissions || [],
          users: users.users || [],
          wholesalers: wholesalers.wholesalers || [],
          rules: rules.rules || {},
          siteContent: site.content || {},
        });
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
        const [dashboard, deliveries, history, notifications, profile] = await Promise.all([
          GoodBeeMobileApi.getDeliveryDashboard(token),
          GoodBeeMobileApi.getDeliveries(token, 'ALL'),
          GoodBeeMobileApi.getDeliveryHistory(token, 'ALL'),
          GoodBeeMobileApi.getDeliveryNotifications(token),
          GoodBeeMobileApi.getDeliveryProfile(token),
        ]);
        setData({
          dashboard,
          deliveries: deliveries.deliveries || [],
          history: history.history || [],
          notifications: notifications.notifications || [],
          profile: profile.profile || {},
        });
      } else if (role === ROLES.MEDIA_MANAGER) {
        const [mediaProds, site] = await Promise.all([
          GoodBeeMobileApi.getMediaProducts(token),
          GoodBeeMobileApi.getSiteContent(token),
        ]);
        setData({
          ...mediaProds,
          siteContent: site.siteContent || {},
        });
      } else {
        const myOrdersRes = await GoodBeeMobileApi.getMyOrders(token);
        const orders = myOrdersRes.orders || [];
        const earnedPoints = orders.reduce((sum, ord) => sum + Math.floor((Number(ord.total) || 0) / 20), 0);
        setData({
          orders,
          loyaltyPoints: orders.length > 0 ? earnedPoints : user.loyaltyPoints || 0,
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

      {loading && !data ? (
        <ActivityIndicator size="large" color={COLORS.goldDark} style={{ marginTop: 40 }} />
      ) : error ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : data ? (
        role === ROLES.ADMIN ? (
          <AdminWorkspace data={data} token={token} onRefresh={loadWorkspace} />
        ) : role === ROLES.MEDIA_MANAGER ? (
          <MediaWorkspace data={data} token={token} onRefresh={loadWorkspace} />
        ) : role === ROLES.DEALER ? (
          <DealerWorkspace data={data} user={user} token={token} onRefresh={loadWorkspace} />
        ) : role === ROLES.DELIVERY_PARTNER ? (
          <DeliveryWorkspace data={data} token={token} onRefresh={loadWorkspace} />
        ) : role === ROLES.PRODUCER ? (
          <ProducerWorkspace data={data} token={token} onRefresh={loadWorkspace} />
        ) : role === ROLES.PROMOTER ? (
          <PromoterWorkspace data={data} />
        ) : (
          <CustomerWorkspace data={data} user={user} />
        )
      ) : null}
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
  errorCard: {
    margin: 14,
    padding: 14,
    backgroundColor: COLORS.white,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  errorText: { fontSize: 13, color: COLORS.danger },
});
