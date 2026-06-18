import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import api from '../services/api';

export const useAuthStore = create((set, get) => ({
  user: null,
  isAuthenticated: false,
  loading: false,
  error: null,

  login: async (email, password) => {
    set({ loading: true, error: null });
    try {
      const response = await api.post('/auth/login', { email, password });
      const data = response.data?.data || response.data;

      const { accessToken, refreshToken, user } = data;

      if (accessToken) {
        await SecureStore.setItemAsync('user_token', accessToken);
      }
      if (refreshToken) {
        await SecureStore.setItemAsync('refresh_token', refreshToken);
      }

      set({ user, isAuthenticated: true, loading: false });
      return true;
    } catch (e) {
      console.error('Login error details:', e);
      const errMsg = e.response?.data?.message || 'Login failed. Invalid credentials.';
      set({ error: errMsg, loading: false });
      return false;
    }
  },

  logout: async () => {
    set({ loading: true });
    try {
      const refreshToken = await SecureStore.getItemAsync('refresh_token');
      if (refreshToken) {
        await api.post('/auth/logout', { refreshToken });
      }
    } catch (e) {
      console.error('Failed to call logout API, clearing local session anyway', e);
    } finally {
      await SecureStore.deleteItemAsync('user_token');
      await SecureStore.deleteItemAsync('refresh_token');
      set({ user: null, isAuthenticated: false, loading: false });
    }
  },

  checkAuth: async () => {
    try {
      const token = await SecureStore.getItemAsync('user_token');
      if (token) {
        const response = await api.get('/auth/me');
        const data = response.data?.data || response.data;
        if (data.user) {
          set({ user: data.user, isAuthenticated: true });
        } else {
          // Fallback if `/auth/me` structure is nested
          set({ user: data, isAuthenticated: true });
        }
      }
    } catch (e) {
      console.error('Failed to auto-login', e);
      await SecureStore.deleteItemAsync('user_token');
      await SecureStore.deleteItemAsync('refresh_token');
      set({ user: null, isAuthenticated: false });
    }
  }
}));
