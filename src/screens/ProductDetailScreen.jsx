import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft, Award, Leaf, MessageCircle, ShieldCheck, ShoppingBag } from 'lucide-react-native';
import { COLORS } from '../config/theme';
import { GoodBeeMobileApi, buildWhatsAppUrl, resolveImageSource } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function ProductDetailScreen({ route, navigation }) {
  const { product } = route.params;
  const { token, user } = useAuth();
  const { addToCart } = useCart();

  const gallery =
    Array.isArray(product.gallery) && product.gallery.length > 0
      ? product.gallery
      : [product.image].filter(Boolean);

  const [selectedImage, setSelectedImage] = useState(gallery[0] || product.image);
  const [reviews, setReviews] = useState([]);
  const [canReview, setCanReview] = useState(false);
  const [showReviewBox, setShowReviewBox] = useState(false);
  const [rating, setRating] = useState(5);
  const [headline, setHeadline] = useState('');
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    setSelectedImage(gallery[0] || product.image);
    GoodBeeMobileApi.getProductReviews(product.id)
      .then((res) => setReviews(res.reviews || []))
      .catch(() => {});
  }, [product.id]);

  useEffect(() => {
    if (!token || !product?.id) {
      setCanReview(false);
      return;
    }
    GoodBeeMobileApi.getMyOrders(token)
      .then((res) => {
        const bought = (res.orders || []).some(
          (o) =>
            Array.isArray(o.items) &&
            o.items.some(
              (it) =>
                it.productId === product.id ||
                it.id === product.id ||
                it.title?.toLowerCase() === product.title?.toLowerCase()
            )
        );
        setCanReview(bought);
      })
      .catch(() => setCanReview(false));
  }, [token, product?.id, product?.title]);

  const handleAskActive = () => {
    const url = buildWhatsAppUrl(
      `Hello Good Bee Concierge, I have a question about ${product.title} (${product.sku || product.id}).`
    );
    Linking.openURL(url).catch(() => {});
  };

  const handleSubmitReview = async () => {
    if (!headline.trim() || !comment.trim()) {
      Alert.alert('Review Required', 'Please enter a headline and your feedback.');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await GoodBeeMobileApi.submitProductReview(
        product.id,
        {
          rating,
          headline: headline.trim(),
          comment: comment.trim(),
          authorCity: user?.city || 'Verified Buyer',
        },
        token
      );
      if (res.review) {
        setReviews((prev) => [res.review, ...prev]);
      }
      setHeadline('');
      setComment('');
      setShowReviewBox(false);
      Alert.alert('Thank you!', 'Your verified review has been published.');
    } catch (err) {
      Alert.alert('Review Not Published', err.message || 'Unable to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.topBar}>
        <TouchableOpacity style={styles.iconBtn} onPress={() => navigation.goBack()}>
          <ArrowLeft size={20} color={COLORS.charcoal} />
        </TouchableOpacity>
        <Text style={styles.topTitle} numberOfLines={1}>
          Formulation Details
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Image source={resolveImageSource(selectedImage)} style={styles.heroImage} />

        {gallery.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.galleryRow}
          >
            {gallery.map((imgUrl, idx) => (
              <TouchableOpacity
                key={`${imgUrl}-${idx}`}
                onPress={() => setSelectedImage(imgUrl)}
                style={[styles.thumbWrap, selectedImage === imgUrl && styles.thumbWrapActive]}
              >
                <Image source={resolveImageSource(imgUrl)} style={styles.thumbImg} />
              </TouchableOpacity>
            ))}
          </ScrollView>
        ) : null}

        <View style={styles.section}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.category}>{product.category}</Text>
            {product.stock !== undefined ? (
              <Text style={styles.stockText}>
                {product.stock > 0 ? `In Stock (${product.stock})` : 'Out of Stock'}
              </Text>
            ) : null}
          </View>
          <Text style={styles.title}>{product.title}</Text>
          {product.subtitle ? <Text style={styles.subtitle}>{product.subtitle}</Text> : null}

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{Number(product.price).toLocaleString('en-IN')}</Text>
            {product.mrp && product.mrp > product.price ? (
              <Text style={styles.mrp}>₹{Number(product.mrp).toLocaleString('en-IN')}</Text>
            ) : null}
            <Text style={styles.volume}>{product.volume}</Text>
          </View>

          {product.concerns?.length ? (
            <View style={styles.tagWrap}>
              {product.concerns.map((c) => (
                <View key={c} style={styles.tag}>
                  <Text style={styles.tagText}>{c}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <Text style={styles.bodyText}>{product.description || product.shortDescription}</Text>

          {product.ingredients?.length ? (
            <View style={styles.box}>
              <Text style={styles.boxTitle}>Botanical Actives</Text>
              {(Array.isArray(product.ingredients) ? product.ingredients : [product.ingredients]).map(
                (ing, idx) => (
                  <Text key={idx} style={styles.boxItem}>
                    • {ing}
                  </Text>
                )
              )}
            </View>
          ) : null}

          {product.ritual ? (
            <View style={styles.box}>
              <Text style={styles.boxTitle}>Daily Ritual</Text>
              <Text style={styles.boxItem}>{product.ritual}</Text>
            </View>
          ) : null}

          {product.researchNotes ? (
            <View style={styles.verifyRow}>
              <ShieldCheck size={16} color={COLORS.sage} />
              <Text style={styles.verifyText}>{product.researchNotes}</Text>
            </View>
          ) : null}

          {product.farmerStory ? (
            <View style={styles.box}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Leaf size={15} color={COLORS.sage} />
                <Text style={[styles.boxTitle, { marginBottom: 0 }]}>Traceable Botanical Origin</Text>
              </View>
              <Text style={styles.boxItem}>
                {product.farmerStory.farmerName} • {product.farmerStory.farmLocation}
              </Text>
              <Text style={styles.mutedText}>{product.farmerStory.cultivationMethod}</Text>
              {product.farmerStory.farmerQuote ? (
                <Text style={[styles.boxItem, { fontStyle: 'italic', marginTop: 6 }]}>
                  "{product.farmerStory.farmerQuote}"
                </Text>
              ) : null}
            </View>
          ) : null}

          {Array.isArray(product.accreditations) && product.accreditations.length > 0 ? (
            <View style={styles.box}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                <Award size={15} color={COLORS.goldDark} />
                <Text style={[styles.boxTitle, { marginBottom: 0 }]}>Lab Accreditations</Text>
              </View>
              {product.accreditations.map((acc, i) => (
                <Text key={i} style={styles.boxItem}>
                  • {acc.name} ({acc.certNumber}) — {acc.issuer}
                </Text>
              ))}
            </View>
          ) : null}

          <TouchableOpacity style={styles.whatsappBtn} onPress={handleAskActive}>
            <MessageCircle size={16} color={COLORS.sage} />
            <Text style={styles.whatsappBtnText}>Ask Formulation Specialist on WhatsApp</Text>
          </TouchableOpacity>

          <View style={styles.reviewsSection}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={styles.boxTitle}>Patron Reviews ({reviews.length})</Text>
              {canReview ? (
                <TouchableOpacity onPress={() => setShowReviewBox((v) => !v)}>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.goldDark }}>
                    {showReviewBox ? 'Cancel' : '+ Write Review'}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
            {showReviewBox ? (
              <View style={styles.reviewCard}>
                <Text style={styles.reviewAuthor}>Rating: {rating}★</Text>
                <View style={{ flexDirection: 'row', gap: 6, marginVertical: 6 }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <TouchableOpacity
                      key={star}
                      onPress={() => setRating(star)}
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 4,
                        borderRadius: 8,
                        backgroundColor: rating >= star ? COLORS.charcoal : COLORS.cream,
                      }}
                    >
                      <Text style={{ color: rating >= star ? COLORS.ivory : COLORS.charcoal, fontWeight: '700' }}>
                        {star}★
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <TextInput
                  style={styles.reviewInput}
                  placeholder="Headline"
                  placeholderTextColor={COLORS.muted}
                  value={headline}
                  onChangeText={setHeadline}
                />
                <TextInput
                  style={[styles.reviewInput, { minHeight: 68, textAlignVertical: 'top' }]}
                  placeholder="Share your experience..."
                  placeholderTextColor={COLORS.muted}
                  multiline
                  value={comment}
                  onChangeText={setComment}
                />
                <TouchableOpacity
                  style={styles.submitReviewBtn}
                  onPress={handleSubmitReview}
                  disabled={submittingReview}
                >
                  <Text style={styles.submitReviewText}>
                    {submittingReview ? 'Submitting...' : 'Publish Verified Review'}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
            {reviews.length === 0 ? (
              <Text style={styles.mutedText}>No reviews submitted for this batch yet.</Text>
            ) : (
              reviews.map((rev, idx) => (
                <View key={rev.id || idx} style={styles.reviewCard}>
                  <Text style={styles.reviewAuthor}>
                    {rev.authorName || rev.userName || 'Verified Patron'} • {rev.rating || 5}★
                  </Text>
                  {rev.headline ? <Text style={styles.reviewHeadline}>{rev.headline}</Text> : null}
                  <Text style={styles.reviewBody}>{rev.comment || rev.text}</Text>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.addCartBtn}
          onPress={() => {
            addToCart(product, 1);
            navigation.navigate('MainTabs', { screen: 'Bag' });
          }}
        >
          <ShoppingBag size={18} color={COLORS.ivory} />
          <Text style={styles.addCartText}>
            Add to Bag — ₹{Number(product.price).toLocaleString('en-IN')}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  iconBtn: { padding: 8, backgroundColor: COLORS.cream, borderRadius: 12 },
  topTitle: { fontSize: 15, fontWeight: '700', color: COLORS.charcoal },
  content: { paddingBottom: 100 },
  heroImage: { width: '100%', height: 300, backgroundColor: COLORS.cream },
  galleryRow: { paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  thumbWrap: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  thumbWrapActive: { borderColor: COLORS.goldDark },
  thumbImg: { width: 56, height: 56, backgroundColor: COLORS.cream },
  section: { padding: 16 },
  category: { fontSize: 11, fontWeight: '700', color: COLORS.goldDark, textTransform: 'uppercase' },
  stockText: { fontSize: 11, fontWeight: '700', color: COLORS.sage },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.charcoal, marginTop: 4 },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', gap: 10, marginTop: 12 },
  price: { fontSize: 22, fontWeight: '800', color: COLORS.charcoal },
  mrp: { fontSize: 14, color: COLORS.muted, textDecorationLine: 'line-through' },
  volume: { fontSize: 12, color: COLORS.goldDark, fontWeight: '600', marginLeft: 'auto' },
  tagWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  tag: {
    backgroundColor: COLORS.cream,
    borderColor: COLORS.border,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  tagText: { fontSize: 11, color: COLORS.charcoal, fontWeight: '600' },
  bodyText: { fontSize: 14, lineHeight: 21, color: COLORS.charcoalSoft, marginTop: 14 },
  box: {
    marginTop: 16,
    backgroundColor: COLORS.white,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  boxTitle: { fontSize: 13, fontWeight: '800', color: COLORS.charcoal, marginBottom: 6 },
  boxItem: { fontSize: 13, color: COLORS.charcoalSoft, lineHeight: 19, marginTop: 2 },
  verifyRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    backgroundColor: COLORS.cream,
    padding: 12,
    borderRadius: 14,
  },
  verifyText: { flex: 1, fontSize: 12, color: COLORS.sage, lineHeight: 18 },
  whatsappBtn: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: COLORS.sage,
    paddingVertical: 12,
    borderRadius: 14,
  },
  whatsappBtnText: { color: COLORS.sage, fontWeight: '700', fontSize: 13 },
  reviewsSection: { marginTop: 20 },
  mutedText: { fontSize: 12, color: COLORS.muted },
  reviewCard: {
    backgroundColor: COLORS.white,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 8,
  },
  reviewAuthor: { fontSize: 12, fontWeight: '700', color: COLORS.charcoal },
  reviewHeadline: { fontSize: 12, fontWeight: '700', color: COLORS.goldDark, marginTop: 3 },
  reviewBody: { fontSize: 12, color: COLORS.charcoalSoft, marginTop: 4 },
  reviewInput: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.charcoal,
    marginTop: 8,
    fontSize: 13,
  },
  submitReviewBtn: {
    marginTop: 10,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  submitReviewText: { color: COLORS.ivory, fontSize: 12, fontWeight: '700' },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    padding: 14,
    backgroundColor: COLORS.ivory,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  addCartBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 14,
    borderRadius: 14,
  },
  addCartText: { color: COLORS.ivory, fontSize: 15, fontWeight: '700' },
});
