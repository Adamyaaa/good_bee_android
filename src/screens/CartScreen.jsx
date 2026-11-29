import React from 'react';
import {
  FlatList,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react-native';
import { COLORS } from '../config/theme';
import { useCart } from '../context/CartContext';
import { resolveImageSource } from '../services/api';

export default function CartScreen({ navigation }) {
  const {
    items,
    promoterCode,
    setPromoterCode,
    coupons,
    promoNotice,
    updateQuantity,
    removeFromCart,
    subtotal,
    discount,
    shipping,
    total,
  } = useCart();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Your Ritual Bag</Text>
      </View>

      {items.length === 0 ? (
        <View style={styles.empty}>
          <ShoppingBag size={36} color={COLORS.goldDark} />
          <Text style={styles.emptyTitle}>Your bag is empty</Text>
          <Text style={styles.emptyText}>Explore pure botanical formulations to begin.</Text>
          <TouchableOpacity
            style={styles.browseBtn}
            onPress={() => navigation.navigate('Shop')}
          >
            <Text style={styles.browseBtnText}>Browse Catalog</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <FlatList
            data={items}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.itemCard}>
                <Image source={resolveImageSource(item.image)} style={styles.thumb} />
                <View style={styles.itemInfo}>
                  <Text style={styles.itemTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.itemMeta}>
                    {item.volume} • ₹{item.price.toLocaleString('en-IN')}
                  </Text>
                  <View style={styles.qtyRow}>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => updateQuantity(item.id, -1)}
                    >
                      <Minus size={14} color={COLORS.charcoal} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <TouchableOpacity
                      style={styles.qtyBtn}
                      onPress={() => updateQuantity(item.id, 1)}
                    >
                      <Plus size={14} color={COLORS.charcoal} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.removeBtn}
                      onPress={() => removeFromCart(item.id)}
                    >
                      <Trash2 size={15} color={COLORS.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
            ListFooterComponent={
              <View style={styles.summaryCard}>
                <Text style={styles.summaryLabel}>Coupon or Promoter Code</Text>
                <TextInput
                  style={styles.promoInput}
                  placeholder="e.g. BOTANICAL10, PUREBEE15, ELENA10"
                  placeholderTextColor={COLORS.muted}
                  autoCapitalize="characters"
                  value={promoterCode}
                  onChangeText={setPromoterCode}
                />
                {Array.isArray(coupons) && coupons.filter((c) => c.active).length > 0 ? (
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginBottom: 10 }}>
                    {coupons
                      .filter((c) => c.active)
                      .map((c) => (
                        <TouchableOpacity
                          key={c.code}
                          onPress={() => setPromoterCode(c.code)}
                          style={{
                            paddingHorizontal: 10,
                            paddingVertical: 5,
                            borderRadius: 8,
                            backgroundColor:
                              promoterCode.trim().toUpperCase() === String(c.code).toUpperCase()
                                ? COLORS.charcoal
                                : COLORS.cream,
                            borderWidth: 1,
                            borderColor: COLORS.border,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 11,
                              fontWeight: '700',
                              color:
                                promoterCode.trim().toUpperCase() === String(c.code).toUpperCase()
                                  ? COLORS.ivory
                                  : COLORS.charcoal,
                            }}
                          >
                            {c.code} ({c.discountPct}% off)
                          </Text>
                        </TouchableOpacity>
                      ))}
                  </View>
                ) : null}
                {promoNotice ? (
                  <Text
                    style={{
                      fontSize: 11,
                      fontWeight: '600',
                      color: discount > 0 ? COLORS.success : COLORS.warning,
                      marginBottom: 8,
                    }}
                  >
                    {promoNotice}
                  </Text>
                ) : null}

                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Subtotal</Text>
                  <Text style={styles.rowValue}>₹{subtotal.toLocaleString('en-IN')}</Text>
                </View>
                {discount > 0 ? (
                  <View style={styles.row}>
                    <Text style={styles.rowLabel}>Promoter Discount</Text>
                    <Text style={[styles.rowValue, { color: COLORS.success }]}>
                      -₹{discount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.row}>
                  <Text style={styles.rowLabel}>Shipping</Text>
                  <Text style={styles.rowValue}>
                    {shipping === 0 ? 'Complimentary' : `₹${shipping}`}
                  </Text>
                </View>
                <View style={[styles.row, styles.totalRow]}>
                  <Text style={styles.totalLabel}>Payable Total</Text>
                  <Text style={styles.totalValue}>₹{total.toLocaleString('en-IN')}</Text>
                </View>
              </View>
            }
          />

          <View style={styles.footer}>
            <TouchableOpacity
              style={styles.checkoutBtn}
              onPress={() => navigation.navigate('Checkout')}
            >
              <Text style={styles.checkoutText}>
                Proceed to Checkout — ₹{total.toLocaleString('en-IN')}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.charcoal },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: COLORS.charcoal, marginTop: 12 },
  emptyText: { fontSize: 13, color: COLORS.muted, marginTop: 6 },
  browseBtn: {
    marginTop: 16,
    backgroundColor: COLORS.charcoal,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  browseBtnText: { color: COLORS.ivory, fontWeight: '700' },
  list: { padding: 14, paddingBottom: 90 },
  itemCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 12,
  },
  thumb: { width: 78, height: 78, borderRadius: 12, backgroundColor: COLORS.cream },
  itemInfo: { flex: 1, justifyContent: 'space-between' },
  itemTitle: { fontSize: 14, fontWeight: '700', color: COLORS.charcoal },
  itemMeta: { fontSize: 12, color: COLORS.muted },
  qtyRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 6 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.cream,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyText: { fontSize: 14, fontWeight: '700', color: COLORS.charcoal },
  removeBtn: { marginLeft: 'auto', padding: 4 },
  summaryCard: {
    marginTop: 8,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryLabel: { fontSize: 12, fontWeight: '700', color: COLORS.charcoal, marginBottom: 6 },
  promoInput: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.charcoal,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  rowLabel: { fontSize: 13, color: COLORS.muted },
  rowValue: { fontSize: 13, fontWeight: '700', color: COLORS.charcoal },
  totalRow: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  totalLabel: { fontSize: 15, fontWeight: '800', color: COLORS.charcoal },
  totalValue: { fontSize: 17, fontWeight: '800', color: COLORS.charcoal },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
    backgroundColor: COLORS.ivory,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  checkoutBtn: {
    backgroundColor: COLORS.charcoal,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
  },
  checkoutText: { color: COLORS.ivory, fontSize: 15, fontWeight: '700' },
});
