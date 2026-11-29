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
import { Check, Copy, Plus, Trash2, X } from 'lucide-react-native';
import { COLORS, ORDER_STATUS_LIST, ROLES } from '../../config/theme';
import { GoodBeeMobileApi } from '../../services/api';
import { ws } from './workspaceStyles';

const TABS = [
  { id: 'OVERVIEW', label: 'Overview' },
  { id: 'ORDERS', label: 'Orders' },
  { id: 'CATALOG', label: 'Catalog' },
  { id: 'PROPOSALS', label: 'Proposals' },
  { id: 'ROLES', label: 'Users & Roles' },
  { id: 'WHOLESALERS', label: 'Wholesalers' },
  { id: 'CMS', label: 'Site CMS' },
];

const TARGET_ROLES = [
  ROLES.CUSTOMER,
  ROLES.PRODUCER,
  ROLES.DEALER,
  ROLES.MEDIA_MANAGER,
  ROLES.DELIVERY_PARTNER,
];

export default function AdminWorkspace({ data, token, onRefresh }) {
  const [tab, setTab] = useState('OVERVIEW');
  const [search, setSearch] = useState('');

  // Product modal
  const [prodModal, setProdModal] = useState(false);
  const [prodForm, setProdForm] = useState({
    id: null,
    title: '',
    category: 'Cold Processed Soaps',
    price: '290',
    mrp: '350',
    stock: '50',
    volume: '100 g',
    badge: '100% Natural',
    ingredients: '',
    description: '',
    image: '/images_ref/Clear-skin-300x300.webp',
  });

  // Role modal
  const [roleTarget, setRoleTarget] = useState(null);
  const [nextRole, setNextRole] = useState(ROLES.DEALER);
  const [roleCompany, setRoleCompany] = useState('');
  const [roleTier, setRoleTier] = useState('Gold Tier Partner');

  // Proposal feedback modal
  const [decisionModal, setDecisionModal] = useState(null);
  const [decisionNote, setDecisionNote] = useState('');

  // Wholesaler modal
  const [dealerModal, setDealerModal] = useState(false);
  const [dealerForm, setDealerForm] = useState({ name: '', email: '', city: 'Mumbai', commissionMarginPct: '20' });
  const [marginInputs, setMarginInputs] = useState({});

  // CMS & Rules drafts
  const [cmsDraft, setCmsDraft] = useState(data.siteContent || {});
  const [rulesDraft, setRulesDraft] = useState(data.rules || {});
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPct, setNewCouponPct] = useState('10');

  const analytics = data.analytics || {};
  const metrics = analytics.metrics || {};
  const orders = data.orders || [];
  const products = data.products || [];
  const submissions = data.submissions || [];
  const users = data.users || [];
  const wholesalers = data.wholesalers || [];

  const handleOrderStatus = async (orderId, status) => {
    try {
      await GoodBeeMobileApi.updateOrderStatus(orderId, { status }, token);
      onRefresh();
    } catch (err) {
      Alert.alert('Order Update Error', err.message);
    }
  };

  const openCreateProduct = () => {
    setProdForm({
      id: null,
      title: '',
      category: 'Cold Processed Soaps',
      price: '290',
      mrp: '350',
      stock: '50',
      volume: '100 g',
      badge: '100% Natural',
      ingredients: 'Cold-Pressed Oils, Botanical Extracts',
      description: '',
      image: '/images_ref/Clear-skin-300x300.webp',
    });
    setProdModal(true);
  };

  const openEditProduct = (p) => {
    setProdForm({
      id: p.id,
      title: p.title || '',
      category: p.category || 'Cold Processed Soaps',
      price: String(p.price ?? 290),
      mrp: String(p.mrp ?? 350),
      stock: String(p.stock ?? 30),
      volume: p.volume || '100 g',
      badge: p.badge || '',
      ingredients: Array.isArray(p.ingredients) ? p.ingredients.join(', ') : (p.ingredients || ''),
      description: p.description || p.shortDescription || '',
      image: p.image || '/images_ref/Clear-skin-300x300.webp',
    });
    setProdModal(true);
  };

  const handleSaveProduct = async () => {
    if (!prodForm.title.trim()) {
      Alert.alert('Required', 'Enter a product title.');
      return;
    }
    const payload = {
      title: prodForm.title.trim(),
      category: prodForm.category.trim(),
      price: Number(prodForm.price) || 290,
      mrp: Number(prodForm.mrp) || 350,
      stock: Number(prodForm.stock) || 0,
      volume: prodForm.volume.trim(),
      badge: prodForm.badge.trim(),
      ingredients: prodForm.ingredients,
      description: prodForm.description,
      image: prodForm.image.trim() || '/images_ref/Clear-skin-300x300.webp',
    };
    try {
      if (prodForm.id) {
        await GoodBeeMobileApi.updateAdminProduct(prodForm.id, payload, token);
      } else {
        await GoodBeeMobileApi.createAdminProduct(payload, token);
      }
      setProdModal(false);
      onRefresh();
    } catch (err) {
      Alert.alert('Save Failed', err.message);
    }
  };

  const handleDeleteProduct = (p) => {
    Alert.alert('Delete Product', `Remove "${p.title}" from catalog?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await GoodBeeMobileApi.deleteAdminProduct(p.id, token);
            onRefresh();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        },
      },
    ]);
  };

  const handleCloneProduct = async (p) => {
    try {
      await GoodBeeMobileApi.createAdminProduct(
        { ...p, id: undefined, title: `${p.title} (Clone)`, sku: `GB-${Date.now().toString().slice(-5)}` },
        token
      );
      onRefresh();
    } catch (err) {
      Alert.alert('Clone Error', err.message);
    }
  };

  const handleDecideSubmission = async (id, decision, reason = '') => {
    try {
      await GoodBeeMobileApi.decideSubmission(id, decision, reason, token);
      setDecisionModal(null);
      setDecisionNote('');
      onRefresh();
    } catch (err) {
      Alert.alert('Decision Error', err.message);
    }
  };

  const handleSaveRole = async () => {
    if (!roleTarget) return;
    try {
      await GoodBeeMobileApi.updateUserRole(
        roleTarget.id,
        { role: nextRole, companyName: roleCompany || roleTarget.companyName, tier: nextRole === ROLES.DEALER ? roleTier : undefined },
        token
      );
      setRoleTarget(null);
      onRefresh();
    } catch (err) {
      Alert.alert('Role Update Failed', err.message);
    }
  };

  const handleSaveWholesalerMargin = async (id, val) => {
    try {
      await GoodBeeMobileApi.updateWholesalerCommission(id, Number(val), token);
      Alert.alert('Updated', 'Wholesaler margin updated.');
      onRefresh();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleAddWholesaler = async () => {
    if (!dealerForm.name.trim() || !dealerForm.email.trim()) {
      Alert.alert('Required', 'Name and email are required.');
      return;
    }
    try {
      await GoodBeeMobileApi.createAdminWholesaler(
        { ...dealerForm, commissionMarginPct: Number(dealerForm.commissionMarginPct) || 20 },
        token
      );
      setDealerModal(false);
      setDealerForm({ name: '', email: '', city: 'Mumbai', commissionMarginPct: '20' });
      onRefresh();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const handleSaveCmsAndRules = async () => {
    try {
      await Promise.all([
        GoodBeeMobileApi.updateAdminSiteContent(cmsDraft, token),
        GoodBeeMobileApi.updateAdminRules(
          {
            dealerCommissionPct: Number(rulesDraft.dealerCommissionPct || 18),
            promoterCommissionPct: Number(rulesDraft.promoterCommissionPct || 12),
            lowStockSafetyThreshold: Number(rulesDraft.lowStockSafetyThreshold || 15),
          },
          token
        ),
      ]);
      Alert.alert('Saved', 'Site CMS and platform rules synced live.');
      onRefresh();
    } catch (err) {
      Alert.alert('Save Error', err.message);
    }
  };

  const handleAddCoupon = async () => {
    const code = newCouponCode.trim().toUpperCase();
    if (!code) return;
    const list = [...(cmsDraft.coupons || []).filter((c) => c.code !== code), {
      code,
      discountPct: Number(newCouponPct) || 10,
      minOrder: 500,
      active: true,
      description: `${newCouponPct}% off`,
    }];
    const updated = { ...cmsDraft, coupons: list };
    setCmsDraft(updated);
    setNewCouponCode('');
    try {
      await GoodBeeMobileApi.updateAdminSiteContent(updated, token);
      onRefresh();
    } catch (err) {
      Alert.alert('Coupon Error', err.message);
    }
  };

  const handleToggleCoupon = async (code) => {
    const updated = {
      ...cmsDraft,
      coupons: (cmsDraft.coupons || []).map((c) => (c.code === code ? { ...c, active: !c.active } : c)),
    };
    setCmsDraft(updated);
    await GoodBeeMobileApi.updateAdminSiteContent(updated, token).catch(() => {});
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
        {tab === 'OVERVIEW' && (
          <>
            <View style={ws.statGrid}>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Gross Revenue</Text>
                <Text style={ws.statVal}>₹{Number(metrics.totalRevenue || analytics.revenue || 0).toLocaleString('en-IN')}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Total Orders</Text>
                <Text style={ws.statVal}>{metrics.totalOrders ?? analytics.ordersCount ?? orders.length}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Active Products</Text>
                <Text style={ws.statVal}>{metrics.activeProducts ?? products.length}</Text>
              </View>
              <View style={ws.statBox}>
                <Text style={ws.statLabel}>Low Stock Alerts</Text>
                <Text style={[ws.statVal, { color: COLORS.warning }]}>{metrics.lowStockAlerts ?? analytics.lowStockCount ?? 0}</Text>
              </View>
            </View>
            <View style={ws.card}>
              <Text style={ws.cardTitle}>Recent Orders</Text>
              {(analytics.recentOrders || orders.slice(0, 5)).map((o) => (
                <View key={o.id} style={ws.subCard}>
                  <Text style={ws.subTitle}>#{o.id} • ₹{Number(o.total || 0).toLocaleString('en-IN')}</Text>
                  <Text style={ws.muted}>{o.customerName} • {o.status || o.orderStatus} • {o.paymentStatus}</Text>
                </View>
              ))}
            </View>
          </>
        )}

        {tab === 'ORDERS' && (
          orders.map((o) => (
            <View key={o.id} style={ws.card}>
              <View style={ws.rowBetween}>
                <Text style={ws.subTitle}>#{o.id}</Text>
                <View style={ws.badge}><Text style={ws.badgeText}>{o.status || o.orderStatus}</Text></View>
              </View>
              <Text style={ws.muted}>
                {o.customerName} ({o.customerPhone || o.customerEmail}) • ₹{Number(o.total || 0).toLocaleString('en-IN')} • {o.paymentStatus}
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 8 }}>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {ORDER_STATUS_LIST.map((st) => (
                    <TouchableOpacity
                      key={st}
                      style={[ws.outlineBtn, (o.status || o.orderStatus) === st && { backgroundColor: COLORS.charcoal }]}
                      onPress={() => handleOrderStatus(o.id, st)}
                    >
                      <Text style={[ws.outlineBtnText, (o.status || o.orderStatus) === st && { color: COLORS.ivory }]}>{st}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </ScrollView>
            </View>
          ))
        )}

        {tab === 'CATALOG' && (
          <>
            <TouchableOpacity style={ws.primaryBtn} onPress={openCreateProduct}>
              <Plus size={16} color={COLORS.ivory} />
              <Text style={ws.primaryBtnText}>Add New Formulation</Text>
            </TouchableOpacity>
            <TextInput
              style={ws.input}
              placeholder="Search catalog..."
              placeholderTextColor={COLORS.muted}
              value={search}
              onChangeText={setSearch}
            />
            {products
              .filter((p) => !search.trim() || p.title?.toLowerCase().includes(search.toLowerCase()))
              .map((p) => (
                <View key={p.id} style={ws.card}>
                  <Text style={ws.subTitle}>{p.title}</Text>
                  <Text style={ws.muted}>{p.category} • ₹{p.price} (MRP ₹{p.mrp}) • Stock: {p.stock}</Text>
                  <View style={ws.actionRow}>
                    <TouchableOpacity style={ws.smallBtn} onPress={() => openEditProduct(p)}>
                      <Text style={ws.smallBtnText}>Edit</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={ws.outlineBtn} onPress={() => handleCloneProduct(p)}>
                      <Copy size={12} color={COLORS.charcoal} />
                      <Text style={ws.outlineBtnText}>Clone</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[ws.smallBtn, { backgroundColor: COLORS.danger }]} onPress={() => handleDeleteProduct(p)}>
                      <Trash2 size={12} color={COLORS.white} />
                      <Text style={ws.smallBtnText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
          </>
        )}

        {tab === 'PROPOSALS' && (
          submissions.map((sub) => (
            <View key={sub.id} style={ws.card}>
              <View style={ws.rowBetween}>
                <Text style={ws.subTitle}>{sub.title}</Text>
                <View style={ws.badge}><Text style={ws.badgeText}>{sub.status}</Text></View>
              </View>
              <Text style={ws.muted}>{sub.producerName} • {sub.category} • ₹{sub.price} • Stock: {sub.stock}</Text>
              {sub.adminNotes ? <Text style={[ws.muted, { marginTop: 4 }]}>Notes: {sub.adminNotes}</Text> : null}
              <View style={ws.actionRow}>
                <TouchableOpacity style={[ws.smallBtn, { backgroundColor: COLORS.success }]} onPress={() => handleDecideSubmission(sub.id, 'APPROVE')}>
                  <Check size={12} color={COLORS.white} />
                  <Text style={ws.smallBtnText}>Approve & Publish</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[ws.smallBtn, { backgroundColor: COLORS.warning }]} onPress={() => { setDecisionModal({ id: sub.id, decision: 'REVISION', title: sub.title }); setDecisionNote(''); }}>
                  <Text style={ws.smallBtnText}>Request Revision</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[ws.smallBtn, { backgroundColor: COLORS.danger }]} onPress={() => { setDecisionModal({ id: sub.id, decision: 'REJECT', title: sub.title }); setDecisionNote(''); }}>
                  <X size={12} color={COLORS.white} />
                  <Text style={ws.smallBtnText}>Reject</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        {tab === 'ROLES' && (
          users.map((u) => (
            <View key={u.id} style={ws.card}>
              <View style={ws.rowBetween}>
                <Text style={ws.subTitle}>{u.name}</Text>
                <View style={ws.badge}><Text style={ws.badgeText}>{u.role}</Text></View>
              </View>
              <Text style={ws.muted}>{u.email} • {u.phone || 'No phone'}</Text>
              {u.role !== ROLES.ADMIN ? (
                <View style={ws.actionRow}>
                  <TouchableOpacity
                    style={ws.smallBtn}
                    onPress={() => {
                      setRoleTarget(u);
                      setNextRole(u.role === ROLES.CUSTOMER ? ROLES.DEALER : u.role);
                      setRoleCompany(u.companyName || '');
                    }}
                  >
                    <Text style={ws.smallBtnText}>Change Role</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ))
        )}

        {tab === 'WHOLESALERS' && (
          <>
            <TouchableOpacity style={ws.primaryBtn} onPress={() => setDealerModal(true)}>
              <Plus size={16} color={COLORS.ivory} />
              <Text style={ws.primaryBtnText}>Onboard New Wholesaler</Text>
            </TouchableOpacity>
            {wholesalers.map((w) => {
              const currentMargin = marginInputs[w.id] ?? String(w.commissionMarginPct ?? 20);
              return (
                <View key={w.id} style={ws.card}>
                  <Text style={ws.subTitle}>{w.companyName || w.name}</Text>
                  <Text style={ws.muted}>{w.dealerCode} • {w.city}, {w.state} • {w.tier}</Text>
                  <View style={[ws.rowBetween, { marginTop: 8 }]}>
                    <TextInput
                      style={[ws.input, { flex: 1 }]}
                      keyboardType="numeric"
                      value={currentMargin}
                      onChangeText={(val) => setMarginInputs((prev) => ({ ...prev, [w.id]: val }))}
                    />
                    <TouchableOpacity style={ws.smallBtn} onPress={() => handleSaveWholesalerMargin(w.id, currentMargin)}>
                      <Text style={ws.smallBtnText}>Save %</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </>
        )}

        {tab === 'CMS' && (
          <>
            <View style={ws.card}>
              <Text style={ws.cardTitle}>Storefront CMS & Payments</Text>
              <Text style={ws.label}>Announcement Banner</Text>
              <TextInput style={ws.input} value={cmsDraft.announcement || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, announcement: v }))} />
              <Text style={ws.label}>Hero Headline</Text>
              <TextInput style={ws.input} value={cmsDraft.heroHeadline || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, heroHeadline: v }))} />
              <Text style={ws.label}>WhatsApp Support Number</Text>
              <TextInput style={ws.input} value={cmsDraft.whatsappNumber || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, whatsappNumber: v }))} />
              <Text style={ws.label}>UPI VPA</Text>
              <TextInput style={ws.input} value={cmsDraft.upiVpa || ''} onChangeText={(v) => setCmsDraft((p) => ({ ...p, upiVpa: v }))} />
              <Text style={ws.label}>Default Dealer Margin % / Promoter % / Low Stock Alert</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[ws.input, { flex: 1 }]} keyboardType="numeric" value={String(rulesDraft.dealerCommissionPct ?? 18)} onChangeText={(v) => setRulesDraft((p) => ({ ...p, dealerCommissionPct: v }))} />
                <TextInput style={[ws.input, { flex: 1 }]} keyboardType="numeric" value={String(rulesDraft.promoterCommissionPct ?? 12)} onChangeText={(v) => setRulesDraft((p) => ({ ...p, promoterCommissionPct: v }))} />
                <TextInput style={[ws.input, { flex: 1 }]} keyboardType="numeric" value={String(rulesDraft.lowStockSafetyThreshold ?? 15)} onChangeText={(v) => setRulesDraft((p) => ({ ...p, lowStockSafetyThreshold: v }))} />
              </View>
              <TouchableOpacity style={ws.primaryBtn} onPress={handleSaveCmsAndRules}>
                <Text style={ws.primaryBtnText}>Save CMS & Business Rules</Text>
              </TouchableOpacity>
            </View>

            <View style={ws.card}>
              <Text style={ws.cardTitle}>Promotional Coupons</Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <TextInput style={[ws.input, { flex: 2 }]} placeholder="CODE" autoCapitalize="characters" value={newCouponCode} onChangeText={setNewCouponCode} />
                <TextInput style={[ws.input, { flex: 1 }]} placeholder="%" keyboardType="numeric" value={newCouponPct} onChangeText={setNewCouponPct} />
                <TouchableOpacity style={ws.smallBtn} onPress={handleAddCoupon}><Text style={ws.smallBtnText}>Add</Text></TouchableOpacity>
              </View>
              {(cmsDraft.coupons || []).map((c) => (
                <View key={c.code} style={[ws.subCard, ws.rowBetween]}>
                  <Text style={ws.subTitle}>{c.code} ({c.discountPct}% off)</Text>
                  <TouchableOpacity style={ws.outlineBtn} onPress={() => handleToggleCoupon(c.code)}>
                    <Text style={ws.outlineBtnText}>{c.active ? 'Active' : 'Paused'}</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </>
        )}
      </ScrollView>

      {/* Product Modal */}
      <Modal visible={prodModal} transparent animationType="slide">
        <View style={ws.modalBackdrop}>
          <ScrollView style={ws.modalCard}>
            <Text style={ws.cardTitle}>{prodForm.id ? 'Edit Product' : 'Create Product'}</Text>
            <Text style={ws.label}>Title</Text>
            <TextInput style={ws.input} value={prodForm.title} onChangeText={(v) => setProdForm((p) => ({ ...p, title: v }))} />
            <Text style={ws.label}>Category</Text>
            <TextInput style={ws.input} value={prodForm.category} onChangeText={(v) => setProdForm((p) => ({ ...p, category: v }))} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={ws.label}>Price (₹)</Text>
                <TextInput style={ws.input} keyboardType="numeric" value={prodForm.price} onChangeText={(v) => setProdForm((p) => ({ ...p, price: v }))} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ws.label}>MRP (₹)</Text>
                <TextInput style={ws.input} keyboardType="numeric" value={prodForm.mrp} onChangeText={(v) => setProdForm((p) => ({ ...p, mrp: v }))} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={ws.label}>Stock</Text>
                <TextInput style={ws.input} keyboardType="numeric" value={prodForm.stock} onChangeText={(v) => setProdForm((p) => ({ ...p, stock: v }))} />
              </View>
            </View>
            <Text style={ws.label}>Image URL / Path</Text>
            <TextInput style={ws.input} value={prodForm.image} onChangeText={(v) => setProdForm((p) => ({ ...p, image: v }))} />
            <Text style={ws.label}>Ingredients (comma-separated)</Text>
            <TextInput style={ws.input} value={prodForm.ingredients} onChangeText={(v) => setProdForm((p) => ({ ...p, ingredients: v }))} />
            <Text style={ws.label}>Description</Text>
            <TextInput style={[ws.input, { minHeight: 60 }]} multiline value={prodForm.description} onChangeText={(v) => setProdForm((p) => ({ ...p, description: v }))} />
            <View style={[ws.actionRow, { marginBottom: 16 }]}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={handleSaveProduct}><Text style={ws.primaryBtnText}>Save</Text></TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setProdModal(false)}><Text style={ws.outlineBtnText}>Cancel</Text></TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>

      {/* Role Elevation Modal */}
      <Modal visible={Boolean(roleTarget)} transparent animationType="fade">
        <View style={ws.modalBackdrop}>
          <View style={ws.modalCard}>
            <Text style={ws.cardTitle}>Assign Role: {roleTarget?.name}</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 10 }}>
              {TARGET_ROLES.map((r) => (
                <TouchableOpacity key={r} style={[ws.outlineBtn, nextRole === r && { backgroundColor: COLORS.charcoal }]} onPress={() => setNextRole(r)}>
                  <Text style={[ws.outlineBtnText, nextRole === r && { color: COLORS.ivory }]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <Text style={ws.label}>Company / Lab Name</Text>
            <TextInput style={ws.input} value={roleCompany} onChangeText={setRoleCompany} />
            <View style={ws.actionRow}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={handleSaveRole}><Text style={ws.primaryBtnText}>Update Role</Text></TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setRoleTarget(null)}><Text style={ws.outlineBtnText}>Cancel</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Proposal Decision Feedback Modal */}
      <Modal visible={Boolean(decisionModal)} transparent animationType="fade">
        <View style={ws.modalBackdrop}>
          <View style={ws.modalCard}>
            <Text style={ws.cardTitle}>{decisionModal?.decision}: {decisionModal?.title}</Text>
            <Text style={ws.label}>Admin Feedback Notes</Text>
            <TextInput style={[ws.input, { minHeight: 70 }]} multiline placeholder="Reason or required lab docs..." value={decisionNote} onChangeText={setDecisionNote} />
            <View style={ws.actionRow}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={() => handleDecideSubmission(decisionModal.id, decisionModal.decision, decisionNote)}>
                <Text style={ws.primaryBtnText}>Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setDecisionModal(null)}>
                <Text style={ws.outlineBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add Wholesaler Modal */}
      <Modal visible={dealerModal} transparent animationType="fade">
        <View style={ws.modalBackdrop}>
          <View style={ws.modalCard}>
            <Text style={ws.cardTitle}>Onboard Wholesaler</Text>
            <Text style={ws.label}>Partner Name</Text>
            <TextInput style={ws.input} value={dealerForm.name} onChangeText={(v) => setDealerForm((p) => ({ ...p, name: v }))} />
            <Text style={ws.label}>Email</Text>
            <TextInput style={ws.input} autoCapitalize="none" value={dealerForm.email} onChangeText={(v) => setDealerForm((p) => ({ ...p, email: v }))} />
            <Text style={ws.label}>City</Text>
            <TextInput style={ws.input} value={dealerForm.city} onChangeText={(v) => setDealerForm((p) => ({ ...p, city: v }))} />
            <Text style={ws.label}>Margin %</Text>
            <TextInput style={ws.input} keyboardType="numeric" value={dealerForm.commissionMarginPct} onChangeText={(v) => setDealerForm((p) => ({ ...p, commissionMarginPct: v }))} />
            <View style={ws.actionRow}>
              <TouchableOpacity style={[ws.primaryBtn, { flex: 1 }]} onPress={handleAddWholesaler}><Text style={ws.primaryBtnText}>Create Partner</Text></TouchableOpacity>
              <TouchableOpacity style={[ws.outlineBtn, { marginTop: 12 }]} onPress={() => setDealerModal(false)}><Text style={ws.outlineBtnText}>Cancel</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
