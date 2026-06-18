import { create } from "zustand";
import { auth } from "../api/endpoints";

const useAuthStore = create((set, get) => ({
  // State
  user: (() => {
    try {
      const persisted = localStorage.getItem("user");
      return persisted ? JSON.parse(persisted) : null;
    } catch (e) {
      return null;
    }
  })(),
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
      localStorage.setItem("user", JSON.stringify(data.user));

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

  register: async (studentData) => {
    set({ isLoading: true, error: null });
    try {
      await auth.register(studentData);
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      const message = error.response?.data?.message || "Registration failed";
      set({
        error: message,
        isLoading: false,
      });
      return { success: false, error: message };
    }
  },

  loginWithGoogle: async (idToken) => {
    set({ isLoading: true, error: null });
    try {
      const response = await auth.loginWithGoogle(idToken);
      const { data } = response.data;

      localStorage.setItem("accessToken", data.accessToken);
      localStorage.setItem("refreshToken", data.refreshToken);
      localStorage.setItem("user", JSON.stringify(data.user));

      set({
        user: data.user,
        accessToken: data.accessToken,
        refreshToken: data.refreshToken,
        isAuthenticated: true,
        isLoading: false,
      });

      return { success: true, user: data.user };
    } catch (error) {
      const message = error.response?.data?.message || "Google Login failed";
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
      localStorage.removeItem("user");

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

    set({ isLoading: true, error: null });
    try {
      const response = await auth.getCurrentUser();
      const { data } = response.data;

      localStorage.setItem("user", JSON.stringify(data.user));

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
        localStorage.removeItem("user");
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

  requestEmailVerification: async (email) => {
    set({ isLoading: true, error: null });
    try {
      await auth.requestEmailVerification(email);
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message || "Email verification request failed";
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  confirmEmailVerification: async (token) => {
    set({ isLoading: true, error: null });
    try {
      await auth.confirmEmailVerification(token);
      set({ isLoading: false });
      return { success: true };
    } catch (error) {
      const message =
        error.response?.data?.message || "Email verification confirmation failed";
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  clearError: () => set({ error: null }),
}));

export default useAuthStore;
