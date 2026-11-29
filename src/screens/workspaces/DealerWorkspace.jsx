import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Minus, Plus, Trash2 } from 'lucide-react-native';
import { CATEGORIES, COLORS } from '../../config/theme';
import { GoodBeeMobileApi } from '../../services/api';
import { ws } from './workspaceStyles';

const TABS = [
  { id: 'CATALOG', label: 'Wholesale Catalog' },
  { id: 'PO_DRAFT', label: 'PO Draft' },
  { id: 'ORDERS', label: 'Past Orders' },
];

function getWholesaleRate(product, qty) {
  const baseMrp = Number(product.mrp || Math.round(Number(product.price || 0) * 1.25));
  let discountPct = 0.25;
  if (qty >= 50) discountPct = 0.35;
  else if (qty >= 25) discountPct = 0.3;
  const unitPrice = Math.round(baseMrp * (1 - discountPct));
  return { unitPrice, baseMrp, discountPct: Math.round(discountPct * 100) };
}

export default function DealerWorkspace({ data, user, token, onRefresh }) {
  const [tab, setTab] = useState('CATALOG');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [quantities, setQuantities] = useState({});
  const [poCart, setPoCart] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const catalog = data.catalog || [];
  const orders = data.orders || [];

  const getQty = (id) => quantities[id] ?? 10;
  const adjustQty = (id, delta) => {
    setQuantities((prev) => ({ ...prev, [id]: Math.max(5, (prev[id] ?? 10) + delta) }));
  };

  const handleAddToPo = (product) => {
    const qty = getQty(product.id);
    const rateInfo = getWholesaleRate(product, qty);
    setPoCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx > -1) {
        const next = [...prev];
        next[idx] = { product, qty, rateInfo };
        return next;
      }
      return [...prev, { product, qty, rateInfo }];
    });
    Alert.alert('Added to PO', `${qty} units of ${product.title} added to PO Draft.`);
  };

  const totalUnits = poCart.reduce((s, i) => s + i.qty, 0);
  const subtotal = poCart.reduce((s, i) => s + i.qty * i.rateInfo.unitPrice, 0);
  const gst = Math.round(subtotal * 0.18);
  const grandTotal = subtotal + gst;

  const handleSubmitPo = async () => {
    if (poCart.length === 0) return;
    setSubmitting(true);
    const newPoId = `GB-PO-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    try {
      await GoodBeeMobileApi.createDealerOrder(
        {
          id: newPoId,
          dealerCode: user?.dealerCode || 'DLR-MUM-01',
          totalUnits,
          subtotal,
          gst,
          totalAmount: grandTotal,
          status: 'PROCESSING',
          paymentTerms: 'Net-30 Invoice Dispatched',
          items: poCart.map((it) => ({
            title: it.product.title,
            qty: it.qty,
            wholesalePrice: it.rateInfo.unitPrice,
          })),
        },
        token
      );
      setPoCart([]);
      setTab('ORDERS');
      Alert.alert('PO Submitted', `Purchase Order ${newPoId} submitted with Net-30 terms.`);
      onRefresh();
    } catch (err) {
      Alert.alert('PO Error', err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = catalog.filter((p) => {
    const matchCat = category === 'All' || p.category === category;
    const q = search.trim().toLowerCase();
    const matchQ = !q || p.title?.toLowerCase().includes(q) || p.sku?.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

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
              {t.id === 'PO_DRAFT' ? `${t.label} (${poCart.length})` : t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={ws.content}>
        <View style={ws.card}>
          <Text style={ws.cardTitle}>{data.dealerCompany || data.dealerName}</Text>
          <Text style={ws.metric}>{data.discountPct}% Partner Margin</Text>
          <Text style={ws.muted}>{data.dealerTier} • Tier Pricing: 5-24 (25% off), 25-49 (30% off), 50+ (35% off MRP)</Text>
        </View>

        {tab === 'CATALOG' && (
          <>
            <TextInput
              style={ws.input}
              placeholder="Search SKU or formulation..."
              placeholderTextColor={COLORS.muted}
              value={search}
              onChangeText={setSearch}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {CATEGORIES.map((c) => (
                  <TouchableOpacity
                    key={c}
                    style={[ws.outlineBtn, category === c && { backgroundColor: COLORS.charcoal }]}
                    onPress={() => setCategory(c)}
                  >
                    <Text style={[ws.outlineBtnText, category === c && { color: COLORS.ivory }]}>{c}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
            {filtered.map((item) => {
              const qty = getQty(item.id);
              const rate = getWholesaleRate(item, qty);
              return (
                <View key={item.id} style={ws.card}>
                  <Text style={ws.subTitle}>{item.title}</Text>
                  <Text style={ws.muted}>
                    MRP ₹{rate.baseMrp} → Unit ₹{rate.unitPrice} ({rate.discountPct}% off) • Line: ₹{(qty * rate.unitPrice).toLocaleString('en-IN')}
                  </Text>
                  <View style={[ws.actionRow, { alignItems: 'center' }]}>
                    <TouchableOpacity style={ws.outlineBtn} onPress={() => adjustQty(item.id, -5)}>
                      <Minus size={12} color={COLORS.charcoal} />
                    </TouchableOpacity>
                    <Text style={[ws.subTitle, { minWidth: 36, textAlign: 'center' }]}>{qty}</Text>
                    <TouchableOpacity style={ws.outlineBtn} onPress={() => adjustQty(item.id, 5)}>
                      <Plus size={12} color={COLORS.charcoal} />
                    </TouchableOpacity>
                    <TouchableOpacity style={[ws.smallBtn, { marginLeft: 'auto' }]} onPress={() => handleAddToPo(item)}>
                      <Text style={ws.smallBtnText}>Add to PO</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'PO_DRAFT' && (
          poCart.length === 0 ? (
            <View style={ws.card}>
              <Text style={ws.muted}>Your B2B PO Draft is empty. Add products from Wholesale Catalog.</Text>
            </View>
          ) : (
            <>
              {poCart.map((it) => (
                <View key={it.product.id} style={ws.card}>
                  <View style={ws.rowBetween}>
                    <Text style={[ws.subTitle, { flex: 1 }]}>{it.product.title}</Text>
                    <TouchableOpacity onPress={() => setPoCart((prev) => prev.filter((x) => x.product.id !== it.product.id))}>
                      <Trash2 size={16} color={COLORS.danger} />
                    </TouchableOpacity>
                  </View>
                  <Text style={ws.muted}>
                    {it.qty} units × ₹{it.rateInfo.unitPrice} = ₹{(it.qty * it.rateInfo.unitPrice).toLocaleString('en-IN')}
                  </Text>
                </View>
              ))}
              <View style={ws.card}>
                <Text style={ws.cardTitle}>Net-30 PO Summary</Text>
                <Text style={ws.muted}>Total Units: {totalUnits}</Text>
                <Text style={ws.muted}>Subtotal: ₹{subtotal.toLocaleString('en-IN')}</Text>
                <Text style={ws.muted}>GST (18%): ₹{gst.toLocaleString('en-IN')}</Text>
                <Text style={ws.metric}>Total: ₹{grandTotal.toLocaleString('en-IN')}</Text>
                <TouchableOpacity style={ws.primaryBtn} onPress={handleSubmitPo} disabled={submitting}>
                  <Text style={ws.primaryBtnText}>{submitting ? 'Submitting...' : 'Submit Official Purchase Order'}</Text>
                </TouchableOpacity>
              </View>
            </>
          )
        )}

        {tab === 'ORDERS' && (
          orders.length === 0 ? (
            <View style={ws.card}><Text style={ws.muted}>No B2B purchase orders placed yet.</Text></View>
          ) : (
            orders.map((ord) => (
              <View key={ord.id} style={ws.card}>
                <View style={ws.rowBetween}>
                  <Text style={ws.subTitle}>{ord.id}</Text>
                  <View style={ws.badge}><Text style={ws.badgeText}>{ord.status}</Text></View>
                </View>
                <Text style={ws.muted}>
                  {ord.date} • {ord.totalUnits} units • ₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}
                </Text>
                <Text style={ws.muted}>
                  {ord.courier} ({ord.trackingNo}) • {ord.paymentTerms}
                </Text>
              </View>
            ))
          )
        )}
      </ScrollView>
    </View>
  );
}
