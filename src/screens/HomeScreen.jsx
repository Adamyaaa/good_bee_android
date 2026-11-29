import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Linking,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MessageCircle, Search, ShoppingBag, Sparkles } from 'lucide-react-native';
import { CATEGORIES, COLORS, CONCERNS, SORT_OPTIONS } from '../config/theme';
import { BRAND_MEDIA } from '../config/mediaAssets';
import { ENV } from '../config/env';
import { GoodBeeMobileApi, buildWhatsAppUrl, resolveImageSource } from '../services/api';
import { useCart } from '../context/CartContext';

export default function HomeScreen({ navigation }) {
  const { addToCart } = useCart();
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedConcern, setSelectedConcern] = useState('All');
  const [sortBy, setSortBy] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [publicConfig, setPublicConfig] = useState(null);

  useEffect(() => {
    GoodBeeMobileApi.getPublicConfig()
      .then((cfg) => setPublicConfig(cfg))
      .catch(() => {});
  }, []);

  const loadProducts = useCallback(
    async (
      category = selectedCategory,
      concern = selectedConcern,
      queryText = search,
      sort = sortBy
    ) => {
      setError('');
      try {
        const data = await GoodBeeMobileApi.getProducts({
          category: category === 'All' ? undefined : category,
          concern: concern === 'All' ? undefined : concern,
          search: queryText.trim() || undefined,
          sort: sort || undefined,
        });
        setProducts(data.products || []);
      } catch (err) {
        setError(err.message || 'Unable to reach Good Bee API.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [selectedCategory, selectedConcern, search, sortBy]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProducts(selectedCategory, selectedConcern, search, sortBy);
    }, 200);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedConcern, search, sortBy, loadProducts]);

  const openWhatsAppConcierge = () => {
    const url =
      publicConfig?.whatsapp?.conciergeUrl ||
      buildWhatsAppUrl(
        'Hello Good Bee Concierge, I would like guidance on pure botanical skincare.',
        publicConfig?.whatsapp?.phoneNumber || ENV.WHATSAPP_NUMBER
      );
    Linking.openURL(url).catch(() => {});
  };

  const renderProduct = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      activeOpacity={0.88}
      onPress={() => navigation.navigate('ProductDetail', { product: item })}
    >
      <Image source={resolveImageSource(item.image)} style={styles.cardImage} />
      <View style={styles.cardBody}>
        {item.badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{item.badge}</Text>
          </View>
        ) : null}
        <Text style={styles.cardCategory}>{item.category}</Text>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.cardVolume}>
          {item.volume}
          {item.stock !== undefined && item.stock <= 5 ? ` • Only ${item.stock} left` : ''}
        </Text>
        <View style={styles.cardFooter}>
          <View>
            <Text style={styles.price}>₹{Number(item.price).toLocaleString('en-IN')}</Text>
            {item.mrp && item.mrp > item.price ? (
              <Text style={styles.mrp}>₹{Number(item.mrp).toLocaleString('en-IN')}</Text>
            ) : null}
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => addToCart(item, 1)}
            activeOpacity={0.8}
          >
            <ShoppingBag size={14} color={COLORS.ivory} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      {publicConfig?.site?.announcement ? (
        <View style={styles.announcementBar}>
          <Text style={styles.announcementText} numberOfLines={1}>
            {publicConfig.site.announcement}
          </Text>
        </View>
      ) : null}

      <View style={styles.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={BRAND_MEDIA.beeMarkGold} style={{ width: 32, height: 32, resizeMode: 'contain' }} />
          <View>
            <Text style={styles.eyebrow}>100% NATURAL BOTANICALS</Text>
            <Text style={styles.brandTitle}>GOOD BEE</Text>
          </View>
        </View>
        <TouchableOpacity style={styles.conciergeBtn} onPress={openWhatsAppConcierge}>
          <MessageCircle size={16} color={COLORS.ivory} />
          <Text style={styles.conciergeText}>Concierge</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Search size={18} color={COLORS.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search oils, soaps, ingredients..."
          placeholderTextColor={COLORS.muted}
          value={search}
          onChangeText={setSearch}
          returnKeyType="search"
        />
      </View>

      {/* Categories */}
      <View style={styles.filterWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.concernsRow}>
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <TouchableOpacity
                key={cat}
                style={[styles.catChip, active && styles.catChipActive]}
                onPress={() => setSelectedCategory(cat)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Concerns */}
      <View style={styles.concernsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.concernsRow}>
          {CONCERNS.map((concern) => {
            const active = selectedConcern === concern;
            return (
              <TouchableOpacity
                key={concern}
                style={[styles.chip, active && styles.chipActive]}
                onPress={() => setSelectedConcern(concern)}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>{concern}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Sort Row */}
      <View style={styles.sortWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.concernsRow}>
          {SORT_OPTIONS.map((opt) => {
            const active = sortBy === opt.id;
            return (
              <TouchableOpacity
                key={opt.label}
                style={[styles.sortPill, active && styles.sortPillActive]}
                onPress={() => setSortBy(opt.id)}
              >
                <Text style={[styles.sortText, active && styles.sortTextActive]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={COLORS.goldDark} />
          <Text style={styles.helperText}>Loading pure formulations...</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Sparkles size={28} color={COLORS.goldDark} />
          <Text style={styles.errorTitle}>Unable to Reach Good Bee Server</Text>
          <Text style={styles.errorText}>{error}</Text>
          <Text style={styles.helperText}>
            The cloud server ({ENV.API_BASE_URL}) may be waking up from sleep. Wait a moment and tap Retry.
          </Text>
          <TouchableOpacity
            style={styles.retryBtn}
            onPress={() => {
              setLoading(true);
              loadProducts();
            }}
          >
            <Text style={styles.retryText}>Retry Connection</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <FlatList
          data={products}
          keyExtractor={(item) => item.id}
          renderItem={renderProduct}
          numColumns={2}
          columnWrapperStyle={styles.row}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadProducts();
              }}
              tintColor={COLORS.goldDark}
            />
          }
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.helperText}>No formulations match your current filters.</Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  announcementBar: {
    backgroundColor: COLORS.charcoal,
    paddingVertical: 5,
    paddingHorizontal: 12,
    alignItems: 'center',
  },
  announcementText: { color: COLORS.goldLight, fontSize: 11, fontWeight: '600' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  eyebrow: { fontSize: 10, letterSpacing: 1.8, color: COLORS.goldDark, fontWeight: '700' },
  brandTitle: { fontSize: 24, fontWeight: '800', color: COLORS.charcoal, letterSpacing: 1 },
  conciergeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.sage,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
  },
  conciergeText: { color: COLORS.ivory, fontSize: 12, fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.cream,
    marginHorizontal: 16,
    paddingHorizontal: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    height: 42,
    gap: 8,
  },
  searchInput: { flex: 1, color: COLORS.charcoal, fontSize: 14 },
  filterWrap: { marginTop: 10 },
  concernsWrap: { marginTop: 6 },
  sortWrap: { marginTop: 6, marginBottom: 4 },
  concernsRow: { paddingHorizontal: 16, gap: 8 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catChipActive: { backgroundColor: COLORS.goldDark, borderColor: COLORS.goldDark },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: COLORS.cream,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.charcoal, borderColor: COLORS.charcoal },
  chipText: { fontSize: 11, color: COLORS.charcoal, fontWeight: '600' },
  chipTextActive: { color: COLORS.ivory },
  sortPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: 'transparent',
  },
  sortPillActive: { backgroundColor: COLORS.sand },
  sortText: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  sortTextActive: { color: COLORS.charcoal, fontWeight: '800' },
  listContent: { padding: 12, paddingBottom: 28 },
  row: { justifyContent: 'space-between', gap: 12 },
  card: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  cardImage: { width: '100%', height: 145, backgroundColor: COLORS.cream },
  cardBody: { padding: 12, flex: 1, justifyContent: 'space-between' },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.goldLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginBottom: 6,
  },
  badgeText: { fontSize: 10, fontWeight: '700', color: COLORS.charcoal },
  cardCategory: { fontSize: 10, color: COLORS.goldDark, fontWeight: '700', textTransform: 'uppercase' },
  cardTitle: { fontSize: 14, fontWeight: '700', color: COLORS.charcoal, marginTop: 3 },
  cardVolume: { fontSize: 11, color: COLORS.muted, marginTop: 4 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  price: { fontSize: 15, fontWeight: '800', color: COLORS.charcoal },
  mrp: { fontSize: 11, color: COLORS.muted, textDecorationLine: 'line-through' },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.charcoal,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addBtnText: { color: COLORS.ivory, fontSize: 12, fontWeight: '700' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 28 },
  errorTitle: { fontSize: 17, fontWeight: '700', color: COLORS.charcoal, marginTop: 10 },
  errorText: { fontSize: 13, color: COLORS.danger, textAlign: 'center', marginTop: 6 },
  helperText: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 8 },
  retryBtn: {
    marginTop: 16,
    backgroundColor: COLORS.charcoal,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  retryText: { color: COLORS.ivory, fontWeight: '700', fontSize: 13 },
});
