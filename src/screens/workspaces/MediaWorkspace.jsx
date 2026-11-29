import React, { useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { COLORS } from '../../config/theme';
import { GoodBeeMobileApi } from '../../services/api';
import { ws } from './workspaceStyles';

const TABS = [
  { id: 'STOCK', label: 'Stock & Inventory' },
  { id: 'MEDIA', label: 'Media & Gallery' },
  { id: 'EDITORIAL', label: 'Product Copy' },
  { id: 'CMS', label: 'Storefront CMS' },
];

export default function MediaWorkspace({ data, token, onRefresh }) {
  const [tab, setTab] = useState('STOCK');
  const [stockDrafts, setStockDrafts] = useState({});
  const [mediaTarget, setMediaTarget] = useState(null);
  const [copyTarget, setCopyTarget] = useState(null);
  const [cmsDraft, setCmsDraft] = useState(data.siteContent || {});

  const products = data.products || [];
  const presets = data.presetLibrary || [];

  const handleAdjustStock = async (prod, nextStock, nextThreshold) => {
    try {
      await GoodBeeMobileApi.updateMediaStock(
        prod.id,
        { stock: Math.max(0, Number(nextStock)), ...(nextThreshold !== undefined ? { lowStockThreshold: Number(nextThreshold) } : {}) },
        token
      );
      onRefresh();
    } catch (err) {
      Alert.alert('Stock Error', err.message);
    }
  };

  const handleSaveMedia = async () => {
    if (!mediaTarget) return;
    try {
      await GoodBeeMobileApi.updateMediaPhotos(
        mediaTarget.id,
        {
          image: mediaTarget.image,
          gallery: (mediaTarget.galleryText || '')
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        },
        token
      );
      setMediaTarget(null);
      onRefresh();
    } catch (err) {
      Alert.alert('Media Error', err.message);
    }
  };

  const handleSaveCopy = async () => {
    if (!copyTarget) return;
    try {
      await GoodBeeMobileApi.updateMediaContent(
        copyTarget.id,
        {
          title: copyTarget.title,
          subtitle: copyTarget.subtitle,
          badge: copyTarget.badge,
          shortDescription: copyTarget.shortDescription,
          description: copyTarget.description,
          ritual: copyTarget.ritual,
          ingredients: copyTarget.ingredientsText,
        },
        token
      );
      setCopyTarget(null);
      onRefresh();
    } catch (err) {
      Alert.alert('Copy Error', err.message);
    }
  };

  const handleSaveCms = async () => {
    try {
      await GoodBeeMobileApi.updateSiteContent(cmsDraft, token);
      Alert.alert('Published', 'Storefront CMS updated live.');
      onRefresh();
    } catch (err) {
      Alert.alert('CMS Error', err.message);
    }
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
            <Text style={[ws.tabPillText, tab === t.id && ws.tabPillTextActive]}>{t.label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView contentContainerStyle={ws.content}>
        {tab === 'STOCK' && (
          <>
            <View style={ws.statGrid}>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Total Units</Text>
                <Text style={ws.statVal}>{data.totalStockUnits ?? products.reduce((s, p) => s + (p.stock || 0), 0)}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Low Stock SKUs</Text>
                <Text style={[ws.statVal, { color: COLORS.warning }]}>{data.lowStockCount ?? 0}</Text>
              </View>
            </View>
            {products.map((p) => {
              const draft = stockDrafts[p.id] ?? String(p.stock ?? 0);
              return (
                <View key={p.id} style={ws.card}>
                  <View style={ws.rowBetween}>
                    <Text style={[ws.subTitle, { flex: 1 }]}>{p.title}</Text>
                    {p.isLowStock ? <View style={[ws.badge, { backgroundColor: '#FEE2E2' }]}><Text style={[ws.badgeText, { color: COLORS.danger }]}>LOW</Text></View> : null}
                  </View>
                  <Text style={ws.muted}>SKU: {p.sku} • Threshold: {p.lowStockThreshold || 10}</Text>
                  <View style={[ws.actionRow, { alignItems: 'center' }]}>
                    <TouchableOpacity style={ws.outlineBtn} onPress={() => handleAdjustStock(p, (p.stock || 0) - 5)}>
                      <Text style={ws.outlineBtnText}>-5</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={ws.outlineBtn} onPress={() => handleAdjustStock(p, (p.stock || 0) + 10)}>
                      <Text style={ws.outlineBtnText}>+10</Text>
                    </TouchableOpacity>
                    <TextInput
                      style={[ws.input, { width: 70, paddingVertical: 5 }]}
                      keyboardType="numeric"
                      value={draft}
                      onChangeText={(v) => setStockDrafts((prev) => ({ ...prev, [p.id]: v }))}
                    />
                    <TouchableOpacity style={ws.smallBtn} onPress={() => handleAdjustStock(p, draft)}>
                      <Text style={ws.smallBtnText}>Set</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'MEDIA' && (
          products.map((p) => (
            <View key={p.id} style={ws.card}>
              <Text style={ws.subTitle}>{p.title}</Text>
              <Text style={ws.muted} numberOfLines={1}>Primary: {p.image}</Text>
              <Text style={ws.muted}>Gallery count: {(p.gallery || []).length}</Text>
              <View style={ws.actionRow}>
                <TouchableOpacity
                  style={ws.smallBtn}
                  onPress={() =>
                    setMediaTarget({
                      id: p.id,
                      title: p.title,
                      image: p.image || '',
                      galleryText: (p.gallery || [p.image]).filter(Boolean).join('\n'),
                    })
                  }
                >
                  <Text style={ws.smallBtnText}>Edit Images</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {tab === 'EDITORIAL' && (
          products.map((p) => (
            <View key={p.id} style={ws.card}>
              <Text style={ws.subTitle}>{p.title}</Text>
              <Text style={ws.muted}>{p.badge || 'Standard'} • {p.subtitle}</Text>
              <View style={ws.actionRow}>
                <TouchableOpacity
                  style={ws.smallBtn}
                  onPress={() =>
                    setCopyTarget({
                      ...p,
                      ingredientsText: Array.isArray(p.ingredients) ? p.ingredients.join(', ') : (p.ingredients || ''),
                    })
                  }
                >
                  <Text style={ws.smallBtnText}>Edit Editorial Copy</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {tab === 'CMS' && (
          <View style={ws.card}>
            <Text style={ws.cardTitle}>Storefront CMS Copy</Text>
            <Text style={ws.label}>Announcement Bar</Text>
            <TextInput style={ws.input} value={cmsDraft.announcement || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, announcement: v }))} />
            <Text style={ws.label}>Hero Headline</Text>
            <TextInput style={ws.input} value={cmsDraft.heroHeadline || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, heroHeadline: v }))} />
            <Text style={ws.label}>Hero Description</Text>
            <TextInput style={[ws.input, { minHeight: 65 }]} multiline value={cmsDraft.heroDescription || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, heroDescription: v }))} />
            <Text style={ws.label}>Philosophy Title</Text>
            <TextInput style={ws.input} value={cmsDraft.philosophyTitle || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, philosophyTitle: v }))} />
            <Text style={ws.label}>Sourcing Title</Text>
            <TextInput style={ws.input} value={cmsDraft.sourcingTitle || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, sourcingTitle: v }))} />
            <TouchableOpacity style={ws.primaryBtn} onPress={handleSaveCms}>
              <Text style={ws.primaryBtnText}>Publish Storefront Copy</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Media Editor Modal */}
      <Modal visible={Boolean(mediaTarget)} transparent animationType="slide">
        <View style={ws.modalBackdrop}>
          <ScrollView style={ws.modalCard}>
            <Text style={ws.cardTitle}>Media: {mediaTarget?.title}</Text>
            <Text style={ws.label}>Primary Image URL / Path</Text>
            <TextInput style={ws.input} value={mediaTarget?.image || ''} onChangeText={(v) => setMediaTarget((p) => ({ ...p, image: v }))} />
            {presets.length > 0 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {presets.slice(0, 8).map((pr) => (
                    <TouchableOpacity key={pr.url} style={ws.outlineBtn} onPress={() => setMediaTarget((p) => ({ ...p, image: pr.url }))}>
                      <Text style={ws.outlineBtnText}>{pr.label}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            ) : null}
            <Text style={ws.label}>Gallery URLs (one per line)</Text>
            <TextInput style={[ws.input, { minHeight: 80 }]} multiline value={mediaTarget?.galleryText || ''} onChangeText={(v) => setMediaTarget((p) => ({ ...p, galleryText: v }))} />
            <View style={[ws.actionRow, { marginBottom: 14 }]}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={handleSaveMedia}><Text style={ws.primaryBtnText}>Save Media</Text></TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setMediaTarget(null)}><Text style={ws.outlineBtnText}>Cancel</Text></TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Copy Editor Modal */}
      <Modal visible={Boolean(copyTarget)} transparent animationType="slide">
        <View style={ws.modalBackdrop}>
          <ScrollView style={ws.modalCard}>
            <Text style={ws.cardTitle}>Edit Copy</Text>
            <Text style={ws.label}>Title</Text>
            <TextInput style={ws.input} value={copyTarget?.title || ''} onChangeText={(v) => setCopyTarget((p) => ({ ...p, title: v }))} />
            <Text style={ws.label}>Subtitle</Text>
            <TextInput style={ws.input} value={copyTarget?.subtitle || ''} onChangeText={(v) => setCopyTarget((p) => ({ ...p, subtitle: v }))} />
            <Text style={ws.label}>Badge</Text>
            <TextInput style={ws.input} value={copyTarget?.badge || ''} onChangeText={(v) => setCopyTarget((p) => ({ ...p, badge: v }))} />
            <Text style={ws.label}>Daily Ritual</Text>
            <TextInput style={[ws.input, { minHeight: 60 }]} multiline value={copyTarget?.ritual || ''} onChangeText={(v) => setCopyTarget((p) => ({ ...p, ritual: v }))} />
            <Text style={ws.label}>Ingredients (comma-separated)</Text>
            <TextInput style={ws.input} value={copyTarget?.ingredientsText || ''} onChangeText={(v) => setCopyTarget((p) => ({ ...p, ingredientsText: v }))} />
            <Text style={ws.label}>Description</Text>
            <TextInput style={[ws.input, { minHeight: 70 }]} multiline value={copyTarget?.description || ''} onChangeText={(v) => setCopyTarget((p) => ({ ...p, description: v }))} />
            <View style={[ws.actionRow, { marginBottom: 14 }]}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={handleSaveCopy}><Text style={ws.primaryBtnText}>Save Copy</Text></TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setCopyTarget(null)}><Text style={ws.outlineBtnText}>Cancel</Text></TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
