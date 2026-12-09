import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('fitzone_user');
    try {
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const refreshProfile = useCallback(async () => {
    const token = localStorage.getItem('fitzone_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const me = await api.auth.me();
      setUser(me);
      localStorage.setItem('fitzone_user', JSON.stringify(me));
    } catch {
      localStorage.removeItem('fitzone_token');
      localStorage.removeItem('fitzone_user');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (email, password) => {
    const data = await api.auth.login({ email, password });
    localStorage.setItem('fitzone_token', data.token);
    localStorage.setItem('fitzone_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    const data = await api.auth.register(payload);
    localStorage.setItem('fitzone_token', data.token);
    localStorage.setItem('fitzone_user', JSON.stringify(data.user));
    setUser(data.user);
    return data.user;
  };

  const logout = () => {
    localStorage.removeItem('fitzone_token');
    localStorage.removeItem('fitzone_user');
    setUser(null);
  };

  const updateSession = (updatedUser, newToken) => {
    if (newToken) localStorage.setItem('fitzone_token', newToken);
    if (updatedUser) {
      localStorage.setItem('fitzone_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshProfile, updateSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
