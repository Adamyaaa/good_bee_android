import React from 'react';
import { ScrollView, Share, Text, TouchableOpacity, View } from 'react-native';
import { Share2 } from 'lucide-react-native';
import { COLORS } from '../../config/theme';
import { ws } from './workspaceStyles';

export default function PromoterWorkspace({ data }) {
  const code = data.referralCode || 'ELENA10';
  const referralUrl = `https://good-bee.vercel.app/?ref=${code}`;

  const handleShare = (text) => {
    Share.share({ message: text }).catch(() => {});
  };

  return (
    <ScrollView contentContainerStyle={ws.content}>
      <View style={ws.card}>
        <Text style={ws.cardTitle}>Unique Attribution Assets</Text>
        <Text style={ws.metric}>Code: {code}</Text>
        <Text style={ws.muted} selectable>{referralUrl}</Text>
        <View style={ws.actionRow}>
          <TouchableOpacity style={ws.smallBtn} onPress={() => handleShare(`Use my Good Bee code ${code} for 10% off: ${referralUrl}`)}>
            <Share2 size={12} color={COLORS.white} />
            <Text style={ws.smallBtnText}>Share Code & Link</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={ws.statGrid}>
        <View style={ws.statBox}>
          <Text style={ws.statLabel}>Attributed Sales</Text>
          <Text style={ws.statVal}>₹{Number(data.totalSalesVolume || 0).toLocaleString('en-IN')}</Text>
        </View>
        <View style={ws.statBox}>
          <Text style={ws.statLabel}>Earned ({data.commissionPct || 12}%)</Text>
          <Text style={[ws.statVal, { color: COLORS.success }]}>₹{Number(data.earnedCommission || 0).toLocaleString('en-IN')}</Text>
        </View>
        <View style={ws.statBox}>
          <Text style={ws.statLabel}>Conversions</Text>
          <Text style={ws.statVal}>{data.convertedOrdersCount || 0}</Text>
        </View>
        <View style={ws.statBox}>
          <Text style={ws.statLabel}>Referral Clicks</Text>
          <Text style={ws.statVal}>{data.totalReferralsCount || 0}</Text>
        </View>
      </View>

      <View style={ws.card}>
        <Text style={ws.cardTitle}>Settlement & Payout Ledger</Text>
        {(data.payoutHistory || []).map((pay) => (
          <View key={pay.id} style={[ws.subCard, ws.rowBetween]}>
            <View>
              <Text style={ws.subTitle}>{pay.id}</Text>
              <Text style={ws.muted}>{pay.date}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={ws.subTitle}>₹{Number(pay.amount || 0).toLocaleString('en-IN')}</Text>
              <View style={ws.badge}><Text style={ws.badgeText}>{pay.status}</Text></View>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}
