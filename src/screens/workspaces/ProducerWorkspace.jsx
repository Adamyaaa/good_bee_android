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
  { id: 'FORMULATIONS', label: 'Formulations' },
  { id: 'FACILITIES', label: 'Origin & QC' },
  { id: 'PAYOUTS', label: 'Payouts' },
];

export default function ProducerWorkspace({ data, token, onRefresh }) {
  const [tab, setTab] = useState('FORMULATIONS');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: null,
    title: '',
    category: 'Botanical Raw Actives',
    price: '',
    mrp: '',
    volume: '50 ml',
    stock: '50',
    lotNumber: `LOT-${new Date().getFullYear()}-BIO-101`,
    origin: 'Nilgiri Biosphere Reserve, Tamil Nadu',
    harvestSeason: 'Autumn Harvest',
    activePurity: '98.5% Purity Index',
    ingredients: '',
    description: '',
    farmerStory: '',
  });

  const submissions = data.submissions || [];

  const openNew = () => {
    setForm({
      id: null,
      title: '',
      category: 'Botanical Raw Actives',
      price: '',
      mrp: '',
      volume: '50 ml',
      stock: '50',
      lotNumber: `LOT-${new Date().getFullYear()}-BIO-${Math.floor(100 + Math.random() * 900)}`,
      origin: 'Nilgiri Biosphere Reserve, Tamil Nadu',
      harvestSeason: 'Autumn Harvest',
      activePurity: '98.5% Purity Index',
      ingredients: '',
      description: '',
      farmerStory: '',
    });
    setModalOpen(true);
  };

  const openEdit = (sub) => {
    setForm({
      id: sub.id,
      title: sub.title || '',
      category: sub.category || 'Botanical Raw Actives',
      price: String(sub.price || ''),
      mrp: String(sub.mrp || ''),
      volume: sub.volume || '50 ml',
      stock: String(sub.stock || '50'),
      lotNumber: sub.lotNumber || '',
      origin: sub.origin || '',
      harvestSeason: sub.harvestSeason || '',
      activePurity: sub.activePurity || '',
      ingredients: typeof sub.ingredients === 'string' ? sub.ingredients : (sub.ingredients || []).join(', '),
      description: sub.description || '',
      farmerStory: typeof sub.farmerStory === 'string' ? sub.farmerStory : '',
    });
    setModalOpen(true);
  };

  const handleSave = async (resubmit = false) => {
    if (!form.title.trim() || !form.price.trim()) {
      Alert.alert('Required', 'Title and price are required.');
      return;
    }
    const payload = {
      ...form,
      price: Number(form.price),
      mrp: Number(form.mrp) || Math.round(Number(form.price) * 1.25),
      stock: Number(form.stock) || 50,
      resubmit,
    };
    try {
      if (form.id) {
        await GoodBeeMobileApi.updateProducerSubmission(form.id, payload, token);
      } else {
        await GoodBeeMobileApi.createProducerSubmission(payload, token);
      }
      setModalOpen(false);
      onRefresh();
    } catch (err) {
      Alert.alert('Submission Error', err.message);
    }
  };

  const approvedCount = submissions.filter((s) => s.status === 'APPROVED').length;
  const pendingCount = submissions.filter((s) => s.status === 'PENDING_REVIEW').length;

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
        <View style={ws.statGrid}>
          <View style={ws.statBox}>
            <Text style={ws.statLabel}>Total Submissions</Text>
            <Text style={ws.statVal}>{submissions.length}</Text>
          </View>
          <View style={ws.statBox}>
            <Text style={ws.statLabel}>Approved / Pending</Text>
            <Text style={ws.statVal}>{approvedCount} / {pendingCount}</Text>
          </View>
        </View>

        {tab === 'FORMULATIONS' && (
          <>
            <TouchableOpacity style={ws.primaryBtn} onPress={openNew}>
              <Text style={ws.primaryBtnText}>+ Submit New Formulation</Text>
            </TouchableOpacity>
            {submissions.map((s) => (
              <View key={s.id} style={ws.card}>
                <View style={ws.rowBetween}>
                  <Text style={[ws.subTitle, { flex: 1 }]}>{s.title}</Text>
                  <View style={ws.badge}><Text style={ws.badgeText}>{s.status}</Text></View>
                </View>
                <Text style={ws.muted}>{s.category} • ₹{s.price} • {s.volume} • Stock: {s.stock}</Text>
                {s.adminNotes ? <Text style={[ws.muted, { color: COLORS.warning, marginTop: 4 }]}>Admin: {s.adminNotes}</Text> : null}
                {s.status !== 'APPROVED' ? (
                  <View style={ws.actionRow}>
                    <TouchableOpacity style={ws.smallBtn} onPress={() => openEdit(s)}>
                      <Text style={ws.smallBtnText}>Edit / Resubmit</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            ))}
          </>
        )}

        {tab === 'FACILITIES' && (
          <View style={ws.card}>
            <Text style={ws.cardTitle}>Fields, Extraction Units & COA Registry</Text>
            <Text style={ws.muted}>• ISO 9001 & Ayush GMP Verified Extraction Partner</Text>
            <Text style={ws.muted}>• Cold hydro-distillation & GC-MS assay transparency</Text>
            {submissions.map((s) => (
              <View key={s.id} style={ws.subCard}>
                <Text style={ws.subTitle}>{s.title}</Text>
                <Text style={ws.muted}>Lot: {s.lotNumber || 'Standard'} • Origin: {s.origin || 'South India'}</Text>
              </View>
            ))}
          </View>
        )}

        {tab === 'PAYOUTS' && (
          <View style={ws.card}>
            <Text style={ws.cardTitle}>Partner Settlement Ledger</Text>
            <Text style={ws.metric}>₹{(approvedCount * 42500).toLocaleString('en-IN')}</Text>
            <Text style={ws.muted}>Calculated from approved formulation batches via RTGS settlement.</Text>
          </View>
        )}
      </ScrollView>

      <Modal visible={modalOpen} transparent animationType="slide">
        <View style={ws.modalBackdrop}>
          <ScrollView style={ws.modalCard}>
            <Text style={ws.cardTitle}>{form.id ? 'Edit / Resubmit Formulation' : 'Submit Formulation'}</Text>
            <Text style={ws.label}>Formulation Title</Text>
            <TextInput style={ws.input} value={form.title} onChangeText={(v) => setForm((p) => ({ ...p, title: v }))} />
            <Text style={ws.label}>Category</Text>
            <TextInput style={ws.input} value={form.category} onChangeText={(v) => setForm((p) => ({ ...p, category: v }))} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={ws.label}>Price (₹)</Text>
                <TextInput style={ws.input} keyboardType="numeric" value={form.price} onChangeText={(v) => setForm((p) => ({ ...p, price: v }))} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ws.label}>Stock</Text>
                <TextInput style={ws.input} keyboardType="numeric" value={form.stock} onChangeText={(v) => setForm((p) => ({ ...p, stock: v }))} />
              </View>
            </View>
            <Text style={ws.label}>Lot Number</Text>
            <TextInput style={ws.input} value={form.lotNumber} onChangeText={(v) => setForm((p) => ({ ...p, lotNumber: v }))} />
            <Text style={ws.label}>Botanical Origin</Text>
            <TextInput style={ws.input} value={form.origin} onChangeText={(v) => setForm((p) => ({ ...p, origin: v }))} />
            <Text style={ws.label}>Ingredients</Text>
            <TextInput style={ws.input} value={form.ingredients} onChangeText={(v) => setForm((p) => ({ ...p, ingredients: v }))} />
            <Text style={ws.label}>Description</Text>
            <TextInput style={[ws.input, { minHeight: 60 }]} multiline value={form.description} onChangeText={(v) => setForm((p) => ({ ...p, description: v }))} />
            <View style={[ws.actionRow, { marginBottom: 14 }]}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={() => handleSave(Boolean(form.id))}>
                <Text style={ws.primaryBtnText}>{form.id ? 'Resubmit for Review' : 'Submit'}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setModalOpen(false)}>
                <Text style={ws.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}
