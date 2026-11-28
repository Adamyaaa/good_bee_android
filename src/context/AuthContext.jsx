import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoodBeeMobileApi } from '../services/api';

const TOKEN_KEY = '@goodbee_token';
const USER_KEY = '@goodbee_user';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedToken, savedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (!mounted) return;
        if (savedToken && savedUser) {
          setToken(savedToken);
          setUser(JSON.parse(savedUser));
          try {
            const me = await GoodBeeMobileApi.getMe(savedToken);
            if (mounted && me?.user) {
              setUser(me.user);
              await AsyncStorage.setItem(USER_KEY, JSON.stringify(me.user));
            }
          } catch (err) {
            if (mounted && err?.status === 401) {
              setToken(null);
              setUser(null);
              await Promise.all([
                AsyncStorage.removeItem(TOKEN_KEY),
                AsyncStorage.removeItem(USER_KEY),
              ]);
            }
          }
        }
      } catch {
        // Ignore corrupt local auth state
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const persistSession = async (nextToken, nextUser) => {
    setToken(nextToken);
    setUser(nextUser);
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, nextToken),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(nextUser)),
    ]);
  };

  const login = async (email, password) => {
    const data = await GoodBeeMobileApi.login(email, password);
    await persistSession(data.token, data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await GoodBeeMobileApi.register(payload);
    await persistSession(data.token, data.user);
    return data.user;
  };

  const logout = async () => {
    setToken(null);
    setUser(null);
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(USER_KEY),
    ]);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
