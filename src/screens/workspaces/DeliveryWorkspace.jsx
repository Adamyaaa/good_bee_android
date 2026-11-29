import React, { useState } from 'react';
import {
  Alert,
  Linking,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MapPin, MessageCircle } from 'lucide-react-native';
import { COLORS, DELIVERY_FAILURE_REASONS } from '../../config/theme';
import { GoodBeeMobileApi, buildWhatsAppUrl } from '../../services/api';
import { ws } from './workspaceStyles';

const TABS = [
  { id: 'DASHBOARD', label: 'Dashboard' },
  { id: 'DELIVERIES', label: 'Deliveries' },
  { id: 'HISTORY', label: 'History' },
  { id: 'NOTIFICATIONS', label: 'Alerts' },
  { id: 'PROFILE', label: 'Profile' },
];

export default function DeliveryWorkspace({ data, token, onRefresh }) {
  const [tab, setTab] = useState('DASHBOARD');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [failTarget, setFailTarget] = useState(null);
  const [failReason, setFailReason] = useState(DELIVERY_FAILURE_REASONS[0]);
  const [failRemarks, setFailRemarks] = useState('');

  const profile = data.profile || {};
  const [phone, setPhone] = useState(profile.phone || '');
  const [vehicleType, setVehicleType] = useState(profile.vehicleType || '');
  const [vehicleNumber, setVehicleNumber] = useState(profile.vehicleNumber || '');
  const [deliveryZone, setDeliveryZone] = useState(profile.deliveryZone || '');
  const [dutyStatus, setDutyStatus] = useState(profile.dutyStatus || 'ON_DUTY');

  const stats = data.dashboard?.stats || {};
  const deliveries = data.deliveries || [];
  const history = data.history || [];
  const notifications = data.notifications || [];

  const handleAction = async (id, action, body = {}) => {
    try {
      await GoodBeeMobileApi.updateDeliveryAction(id, action, body, token);
      setFailTarget(null);
      setFailRemarks('');
      onRefresh();
    } catch (err) {
      Alert.alert('Delivery Error', err.message);
    }
  };

  const handleMarkRead = async (id) => {
    await GoodBeeMobileApi.markNotificationRead(id, token).catch(() => {});
    onRefresh();
  };

  const handleMarkAllRead = async () => {
    await GoodBeeMobileApi.markAllNotificationsRead(token).catch(() => {});
    onRefresh();
  };

  const handleSaveProfile = async () => {
    try {
      await GoodBeeMobileApi.updateDeliveryProfile(
        { phone, vehicleType, vehicleNumber, deliveryZone, dutyStatus },
        token
      );
      Alert.alert('Saved', 'Delivery partner profile updated.');
      onRefresh();
    } catch (err) {
      Alert.alert('Profile Error', err.message);
    }
  };

  const filteredDeliveries = deliveries.filter((d) => {
    const matchStatus = statusFilter === 'ALL' || d.deliveryStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchQ =
      !q ||
      d.orderId?.toLowerCase().includes(q) ||
      d.customerName?.toLowerCase().includes(q) ||
      d.shippingAddress?.pincode?.includes(q);
    return matchStatus && matchQ;
  });

  const openMaps = (addr) => {
    const full = [addr?.street, addr?.city, addr?.state, addr?.pincode].filter(Boolean).join(', ');
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(full)}`).catch(() => {});
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={ws.tabRow}>
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[ws.tabPill, tab === t.id && ws.tabPillActive]}
            onPress={() => setTab(t.id)}
          >
            <Text style={[ws.tabPillText, tab === t.id && ws.tabPillTextActive]}>
              {t.id === 'NOTIFICATIONS' && stats.unreadNotifsCount ? `${t.label} (${stats.unreadNotifsCount})` : t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={ws.content}>
        {tab === 'DASHBOARD' && (
          <>
            <View style={ws.statGrid}>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Assigned</Text>
                <Text style={ws.statVal}>{stats.totalAssigned || 0}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Ready Pickup</Text>
                <Text style={ws.statVal}>{stats.readyForPickup || 0}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>In Transit</Text>
                <Text style={ws.statVal}>{stats.inTransit || 0}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Delivered</Text>
                <Text style={[ws.statVal, { color: COLORS.success }]}>{stats.delivered || 0}</Text>
              </View>
            </View>
            <View style={ws.card}>
              <Text style={ws.cardTitle}>Recent Activity</Text>
              {(data.dashboard?.recentActivity || []).map((a) => (
                <View key={a.id} style={ws.subCard}>
                  <Text style={ws.subTitle}>{a.newStatus}</Text>
                  <Text style={ws.muted}>{a.remarks}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {tab === 'DELIVERIES' && (
          <>
            <TextInput
              style={ws.input}
              placeholder="Search Order ID, customer, or pincode..."
              placeholderTextColor={COLORS.muted}
              value={search}
              onChangeText={setSearch}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {['ALL', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY'].map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[ws.outlineBtn, statusFilter === st && { backgroundColor: COLORS.charcoal }]}
                    onPress={() => setStatusFilter(st)}
                  >
                    <Text style={[ws.outlineBtnText, statusFilter === st && { color: COLORS.ivory }]}>{st}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            {filteredDeliveries.map((del) => (
              <View key={del.id} style={ws.card}>
                <View style={ws.rowBetween}>
                  <Text style={ws.subTitle}>Order #{del.orderId}</Text>
                  <View style={ws.badge}><Text style={ws.badgeText}>{del.deliveryStatus}</Text></View>
                </View>
                <Text style={ws.muted}>{del.customerName} • {del.customerPhone}</Text>
                <Text style={ws.muted}>
                  {[del.shippingAddress?.street, del.shippingAddress?.city, del.shippingAddress?.pincode].filter(Boolean).join(', ')}
                </Text>
                <View style={ws.actionRow}>
                  <TouchableOpacity style={ws.smallBtn} onPress={() => handleAction(del.id, 'pickup')}>
                    <Text style={ws.smallBtnText}>Pickup</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={ws.smallBtn} onPress={() => handleAction(del.id, 'dispatch')}>
                    <Text style={ws.smallBtnText}>Dispatch</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[ws.smallBtn, { backgroundColor: COLORS.success }]} onPress={() => handleAction(del.id, 'delivered')}>
                    <Text style={ws.smallBtnText}>Delivered</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[ws.smallBtn, { backgroundColor: COLORS.danger }]} onPress={() => setFailTarget(del)}>
                    <Text style={ws.smallBtnText}>Failed</Text>
                  </TouchableOpacity>
                </View>
                <View style={ws.actionRow}>
                  {del.customerPhone ? (
                    <TouchableOpacity
                      style={ws.outlineBtn}
                      onPress={() => Linking.openURL(buildWhatsAppUrl(`Hello ${del.customerName}, I am your Good Bee delivery partner for Order #${del.orderId}.`, del.customerPhone)).catch(() => {})}
                    >
                      <MessageCircle size={12} color={COLORS.sage} />
                      <Text style={ws.outlineBtnText}>WhatsApp</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity style={ws.outlineBtn} onPress={() => openMaps(del.shippingAddress)}>
                    <MapPin size={12} color={COLORS.charcoal} />
                    <Text style={ws.outlineBtnText}>Navigate</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}

        {tab === 'HISTORY' && (
          history.length === 0 ? (
            <View style={ws.card}><Text style={ws.muted}>No completed or failed deliveries yet.</Text></View>
          ) : (
            history.map((h) => (
              <View key={h.id} style={ws.card}>
                <View style={ws.rowBetween}>
                  <Text style={ws.subTitle}>#{h.orderId}</Text>
                  <View style={ws.badge}><Text style={ws.badgeText}>{h.deliveryStatus}</Text></View>
                </View>
                <Text style={ws.muted}>{h.customerName} • ₹{h.totalAmount}</Text>
                {h.failureReason ? <Text style={[ws.muted, { color: COLORS.danger }]}>Reason: {h.failureReason}</Text> : null}
              </View>
            ))
          )
        )}

        {tab === 'NOTIFICATIONS' && (
          <>
            <TouchableOpacity style={ws.outlineBtn} onPress={handleMarkAllRead}>
              <Text style={ws.outlineBtnText}>Mark All Read</Text>
            </TouchableOpacity>
            {notifications.map((n) => (
              <TouchableOpacity key={n.id} style={ws.card} onPress={() => handleMarkRead(n.id)}>
                <View style={ws.rowBetween}>
                  <Text style={ws.subTitle}>{n.title}</Text>
                  {!n.isRead ? <View style={ws.badge}><Text style={ws.badgeText}>NEW</Text></View> : null}
                </View>
                <Text style={ws.muted}>{n.message}</Text>
              </TouchableOpacity>
            ))}
          </>
        )}

        {tab === 'PROFILE' && (
          <View style={ws.card}>
            <Text style={ws.cardTitle}>{profile.name} ({profile.partnerCode})</Text>
            <View style={ws.actionRow}>
              {['ON_DUTY', 'OFF_DUTY'].map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[ws.outlineBtn, dutyStatus === st && { backgroundColor: st === 'ON_DUTY' ? COLORS.success : COLORS.charcoal }]}
                  onPress={() => setDutyStatus(st)}
                >
                  <Text style={[ws.outlineBtnText, dutyStatus === st && { color: COLORS.white }]}>{st}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={ws.label}>Phone</Text>
            <TextInput style={ws.input} value={phone} onChangeText={setPhone} />
            <Text style={ws.label}>Vehicle Type</Text>
            <TextInput style={ws.input} value={vehicleType} onChangeText={setVehicleType} />
            <Text style={ws.label}>Vehicle Number</Text>
            <TextInput style={ws.input} value={vehicleNumber} onChangeText={setVehicleNumber} />
            <Text style={ws.label}>Delivery Zone</Text>
            <TextInput style={ws.input} value={deliveryZone} onChangeText={setDeliveryZone} />
            <TouchableOpacity style={ws.primaryBtn} onPress={handleSaveProfile}>
              <Text style={ws.primaryBtnText}>Save Profile & Duty Status</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      <Modal visible={Boolean(failTarget)} transparent animationType="fade">
        <View style={ws.modalBackdrop}>
          <View style={ws.modalCard}>
            <Text style={ws.cardTitle}>Report Failed Delivery #{failTarget?.orderId}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 }}>
              {DELIVERY_FAILURE_REASONS.map((r) => (
                <TouchableOpacity
                  key={r}
                  style={[ws.outlineBtn, failReason === r && { backgroundColor: COLORS.danger }]}
                  onPress={() => setFailReason(r)}
                >
                  <Text style={[ws.outlineBtnText, failReason === r && { color: COLORS.white }]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={ws.label}>Remarks</Text>
            <TextInput style={[ws.input, { minHeight: 65 }]} multiline placeholder="Details for admin..." value={failRemarks} onChangeText={setFailRemarks} />
            <View style={ws.actionRow}>
              <TouchableOpacity
                style={[ws.primaryBtn, { flex: 1, backgroundColor: COLORS.danger }]}
                onPress={() => handleAction(failTarget.id, 'fail', { failureReason: failReason, failureRemarks: failRemarks })}
              >
                <Text style={ws.primaryBtnText}>Submit Failure</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setFailTarget(null)}>
                <Text style={ws.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
