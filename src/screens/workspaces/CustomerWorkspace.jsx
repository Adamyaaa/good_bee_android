import React, { useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { MessageCircle } from 'lucide-react-native';
import { COLORS } from '../../config/theme';
import { GoodBeeMobileApi, buildWhatsAppUrl } from '../../services/api';
import { ws } from './workspaceStyles';

export default function CustomerWorkspace({ data, user }) {
  const [trackId, setTrackId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState(null);

  const handleTrackOrder = async () => {
    if (!trackId.trim()) return;
    try {
      const res = await GoodBeeMobileApi.trackOrder(trackId.trim());
      setTrackedOrder(res.order);
    } catch (err) {
      Alert.alert('Order Lookup', err.message);
    }
  };

  const orders = data?.orders || [];
  const points = data?.loyaltyPoints ?? user?.loyaltyPoints ?? 0;

  return (
    <ScrollView contentContainerStyle={ws.content}>
      <View style={ws.card}>
        <Text style={ws.cardTitle}>Bee-Coin Balance</Text>
        <Text style={ws.metric}>{points} Points</Text>
        <Text style={ws.muted}>Earn 1 Bee-Coin per ₹20 spent across Web & Mobile orders (worth ₹{points} value).</Text>
      </View>

      <View style={ws.card}>
        <Text style={ws.cardTitle}>Track Any Order</Text>
        <TextInput
          style={ws.input}
          placeholder="Order ID (e.g. GB-ORD-90821) or Mobile"
          placeholderTextColor={COLORS.muted}
          value={trackId}
          onChangeText={setTrackId}
        />
        <TouchableOpacity style={ws.primaryBtn} onPress={handleTrackOrder}>
          <Text style={ws.primaryBtnText}>Check Status</Text>
        </TouchableOpacity>
        {trackedOrder ? (
          <View style={ws.subCard}>
            <Text style={ws.subTitle}>#{trackedOrder.id}</Text>
            <Text style={ws.muted}>
              Status: {trackedOrder.orderStatus} • Payment: {trackedOrder.paymentStatus} • ₹{trackedOrder.total}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={ws.card}>
        <Text style={ws.cardTitle}>My Synced Orders ({orders.length})</Text>
        {orders.length === 0 ? (
          <Text style={ws.muted}>No orders found for your account yet.</Text>
        ) : (
          orders.map((ord) => (
            <View key={ord.id} style={ws.subCard}>
              <View style={ws.rowBetween}>
                <Text style={ws.subTitle}>#{ord.id} • ₹{Number(ord.total || 0).toLocaleString('en-IN')}</Text>
                <TouchableOpacity
                  style={ws.outlineBtn}
                  onPress={() =>
                    Linking.openURL(
                      buildWhatsAppUrl(`Hello Good Bee Support, I would like a dispatch update on order #${ord.id}.`)
                    ).catch(() => {})
                  }
                >
                  <MessageCircle size={12} color={COLORS.sage} />
                  <Text style={ws.outlineBtnText}>Support</Text>
                </TouchableOpacity>
              </View>
              <Text style={ws.muted}>
                Status: {ord.orderStatus || ord.status} • Payment: {ord.paymentStatus}
              </Text>
              <Text style={ws.muted}>
                {(ord.items || []).map((it) => `${it.title} x${it.quantity}`).join(', ')}
              </Text>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}
