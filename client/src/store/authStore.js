import { create } from "zustand";
import { auth } from "../api/endpoints";

const useAuthStore = create((set, get) => ({
  // State
  user: null,
  accessToken: localStorage.getItem("accessToken"),
  refreshToken: localStorage.getItem("refreshToken"),
  isAuthenticated: !!localStorage.getItem("accessToken"),
  isLoading: false,
  error: null,

  // Actions
  login: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const response = await auth.login({ email, password });
      const { data } = response.data;

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);

      set({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });

      return { success: true, user: data.user };
    } catch (error) {
      const message = error.response?.data?.message || "Login failed";
      set({
        error: message,
        isLoading: false,
      });
      return { success: false, error: message };
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      const refreshToken = get().refreshToken;
      if (refreshToken) {
        await auth.logout({ refreshToken });
      }
    } catch (error) {
      console.error("Logout API call failed:", error);
    } finally {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("refreshToken");

      set({
        user: null,
        accessToken: null,
        refreshToken: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  getCurrentUser: async () => {
    if (!get().isAuthenticated) return null;

    // If user is already loaded, return immediately without another fetch
    const existingUser = get().user;
    if (existingUser) return existingUser;

    set({ isLoading: true, error: null });
    try {
      const response = await auth.getCurrentUser();
      const { data } = response.data;

      set({
        user: data.user,
        isLoading: false,
      });

      return data.user;
    } catch (error) {
      // 401 means token is invalid/expired — clear auth state entirely
      if (error.response?.status === 401) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
          error: "Session expired. Please log in again.",
        });
      } else {
        set({
          error: error.response?.data?.message || "Failed to load user",
          isLoading: false,
        });
      }
      return null;
    }
  },

  requestPasswordReset: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await auth.requestPasswordReset(email);
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message || "Password reset request failed";
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  confirmPasswordReset: async (token, password) => {
    set({ isLoading: true, error: null });
    try {
      await auth.confirmPasswordReset(token, password);
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message || "Password reset confirmation failed";
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
