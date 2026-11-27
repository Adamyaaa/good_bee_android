import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LogOut, Shield, UserCheck } from 'lucide-react-native';
import { COLORS, ROLES } from '../config/theme';
import { useAuth } from '../context/AuthContext';

const ROLE_LABELS = {
  [ROLES.CUSTOMER]: 'Patron Account',
  [ROLES.ADMIN]: 'Administrator',
  [ROLES.PRODUCER]: 'Producer & Lab',
  [ROLES.DEALER]: 'Wholesale Dealer',
  [ROLES.PROMOTER]: 'Brand Promoter',
  [ROLES.DELIVERY_PARTNER]: 'Delivery Partner',
  [ROLES.MEDIA_MANAGER]: 'Media Manager',
};

export default function AuthScreen({ navigation }) {
  const { user, login, register, logout } = useAuth();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Missing Fields', 'Please enter your email and password.');
      return;
    }
    if (mode === 'register' && !name.trim()) {
      Alert.alert('Missing Name', 'Please enter your full name.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
        });
      }
      navigation.navigate('Shop');
    } catch (err) {
      Alert.alert('Sign In Failed', err.message || 'Check your credentials and try again.');
    } finally {
      setBusy(false);
    }
  };

  if (user) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.profileCard}>
            <UserCheck size={32} color={COLORS.goldDark} />
            <Text style={styles.profileName}>{user.name}</Text>
            <Text style={styles.profileEmail}>{user.email}</Text>
            {user.phone ? <Text style={styles.profilePhone}>{user.phone}</Text> : null}
            {user.role !== ROLES.CUSTOMER ? (
              <View style={styles.rolePill}>
                <Shield size={13} color={COLORS.ivory} />
                <Text style={styles.rolePillText}>{ROLE_LABELS[user.role] || user.role}</Text>
              </View>
            ) : null}
            {user.role === ROLES.CUSTOMER ? (
              <Text style={styles.points}>Bee-Coins: {user.loyaltyPoints || 0} pts</Text>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={() => navigation.navigate('Workspace')}
          >
            <Text style={styles.primaryBtnText}>
              {user.role === ROLES.CUSTOMER ? 'View My Orders & Rewards' : `Open ${ROLE_LABELS[user.role] || 'Workspace'}`}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <LogOut size={16} color={COLORS.danger} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.eyebrow}>GOOD BEE ACCOUNT</Text>
        <Text style={styles.title}>{mode === 'login' ? 'Sign In' : 'Create Account'}</Text>
        <Text style={styles.subtitle}>
          Sign in with your Good Bee ID to access your orders, rewards, and account permissions.
        </Text>

        <View style={styles.switchRow}>
          <TouchableOpacity
            style={[styles.tab, mode === 'login' && styles.tabActive]}
            onPress={() => setMode('login')}
          >
            <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, mode === 'register' && styles.tabActive]}
            onPress={() => setMode('register')}
          >
            <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>
              Register
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.card}>
          {mode === 'register' ? (
            <>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Aarav Sharma"
                placeholderTextColor={COLORS.muted}
              />
              <Text style={styles.label}>Phone</Text>
              <TextInput
                style={styles.input}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholder="+91 9876543210"
                placeholderTextColor={COLORS.muted}
              />
            </>
          ) : null}

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            placeholder="you@example.com"
            placeholderTextColor={COLORS.muted}
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            placeholder="••••••••"
            placeholderTextColor={COLORS.muted}
          />

          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmit} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={COLORS.ivory} />
            ) : (
              <Text style={styles.primaryBtnText}>
                {mode === 'login' ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.ivory },
  content: { padding: 16, paddingBottom: 32, gap: 14 },
  eyebrow: { fontSize: 10, fontWeight: '700', letterSpacing: 1.5, color: COLORS.goldDark },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.charcoal },
  subtitle: { fontSize: 13, color: COLORS.muted, lineHeight: 19 },
  switchRow: { flexDirection: 'row', backgroundColor: COLORS.cream, borderRadius: 12, padding: 4 },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  tabActive: { backgroundColor: COLORS.charcoal },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.charcoal },
  tabTextActive: { color: COLORS.ivory },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  label: { fontSize: 11, fontWeight: '700', color: COLORS.muted, marginTop: 10, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
    color: COLORS.charcoal,
  },
  primaryBtn: {
    marginTop: 16,
    backgroundColor: COLORS.charcoal,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: COLORS.ivory, fontWeight: '800', fontSize: 14 },
  profileCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  profileName: { fontSize: 20, fontWeight: '800', color: COLORS.charcoal, marginTop: 10 },
  profileEmail: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
  profilePhone: { fontSize: 12, color: COLORS.muted, marginTop: 2 },
  rolePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.charcoal,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 10,
  },
  rolePillText: { color: COLORS.ivory, fontSize: 11, fontWeight: '700' },
  points: { marginTop: 10, fontSize: 13, fontWeight: '700', color: COLORS.goldDark },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.danger,
  },
  logoutText: { color: COLORS.danger, fontWeight: '700' },
});
