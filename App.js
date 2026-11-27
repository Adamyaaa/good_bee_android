import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Briefcase,
  FlaskConical,
  Image as ImageIcon,
  Megaphone,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  User,
} from 'lucide-react-native';

import { COLORS, ROLES } from './src/config/theme';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { CartProvider, useCart } from './src/context/CartContext';

import HomeScreen from './src/screens/HomeScreen';
import ProductDetailScreen from './src/screens/ProductDetailScreen';
import CartScreen from './src/screens/CartScreen';
import CheckoutScreen from './src/screens/CheckoutScreen';
import AuthScreen from './src/screens/AuthScreen';
import WorkspaceScreen from './src/screens/WorkspaceScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const RBAC_TAB_CONFIG = {
  [ROLES.CUSTOMER]: { label: 'Orders', Icon: Package },
  [ROLES.DEALER]: { label: 'Wholesale', Icon: Briefcase },
  [ROLES.PROMOTER]: { label: 'Affiliate', Icon: Megaphone },
  [ROLES.PRODUCER]: { label: 'Lab', Icon: FlaskConical },
  [ROLES.DELIVERY_PARTNER]: { label: 'Deliveries', Icon: Truck },
  [ROLES.MEDIA_MANAGER]: { label: 'Catalog', Icon: ImageIcon },
  [ROLES.ADMIN]: { label: 'Admin', Icon: ShieldCheck },
};

function MainTabs() {
  const { user } = useAuth();
  const { itemCount } = useCart();
  const rbacTab = user ? RBAC_TAB_CONFIG[user.role] || RBAC_TAB_CONFIG[ROLES.CUSTOMER] : null;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.charcoal,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.ivory,
          borderTopColor: COLORS.border,
          height: 62,
          paddingBottom: 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
      }}
    >
      <Tab.Screen
        name="Shop"
        component={HomeScreen}
        options={{
          tabBarIcon: ({ color, size }) => <Store size={size} color={color} />,
        }}
      />
      {rbacTab ? (
        <Tab.Screen
          name="Workspace"
          component={WorkspaceScreen}
          options={{
            tabBarLabel: rbacTab.label,
            tabBarIcon: ({ color, size }) => {
              const IconComp = rbacTab.Icon;
              return <IconComp size={size} color={color} />;
            },
          }}
        />
      ) : null}
      <Tab.Screen
        name="Bag"
        component={CartScreen}
        options={{
          tabBarBadge: itemCount > 0 ? itemCount : undefined,
          tabBarBadgeStyle: { backgroundColor: COLORS.goldDark, color: COLORS.white },
          tabBarIcon: ({ color, size }) => <ShoppingBag size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Account"
        component={AuthScreen}
        options={{
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <NavigationContainer>
            <StatusBar style="dark" />
            <Stack.Navigator screenOptions={{ headerShown: false }}>
              <Stack.Screen name="MainTabs" component={MainTabs} />
              <Stack.Screen name="ProductDetail" component={ProductDetailScreen} />
              <Stack.Screen name="Checkout" component={CheckoutScreen} />
            </Stack.Navigator>
          </NavigationContainer>
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
