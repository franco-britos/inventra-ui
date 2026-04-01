import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { User } from "@/types/api";

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  companyId: string | null;
  employeeRole: string | null;
  rememberMe: boolean;
  loginAt: number | null;
  lastActivityAt: number | null;

  // Actions
  setAuth: (
    user: User,
    accessToken: string,
    refreshToken: string,
    rememberMe?: boolean
  ) => void;
  setAccessToken: (token: string) => void;
  touchActivity: () => void;
  setCompany: (companyId: string, role: string) => void;
  clearCompany: () => void;
  logout: () => void;
}

const STORAGE_KEY = "inventra-auth";
const SESSION_MAX_AGE_MS = 12 * 60 * 60 * 1000; // 12 hours
const IDLE_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes

let memoryStorageValue: string | null = null;

const multiStorage: StateStorage = {
  getItem: (name) => {
    if (typeof window === "undefined") return memoryStorageValue;
    return localStorage.getItem(name) ?? sessionStorage.getItem(name);
  },
  setItem: (name, value) => {
    if (typeof window === "undefined") {
      memoryStorageValue = value;
      return;
    }

    try {
      const parsed = JSON.parse(value) as { state?: { rememberMe?: boolean } };
      const remember = parsed.state?.rememberMe ?? true;
      if (remember) {
        localStorage.setItem(name, value);
        sessionStorage.removeItem(name);
      } else {
        sessionStorage.setItem(name, value);
        localStorage.removeItem(name);
      }
    } catch {
      localStorage.setItem(name, value);
    }
  },
  removeItem: (name) => {
    if (typeof window === "undefined") {
      memoryStorageValue = null;
      return;
    }
    localStorage.removeItem(name);
    sessionStorage.removeItem(name);
  },
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      companyId: null,
      employeeRole: null,
      rememberMe: true,
      loginAt: null,
      lastActivityAt: null,

      setAuth: (user, accessToken, refreshToken, rememberMe = true) => {
        const now = Date.now();
        set({
          user,
          accessToken,
          refreshToken,
          rememberMe,
          loginAt: now,
          lastActivityAt: now,
        });
      },

      setAccessToken: (accessToken) => set({ accessToken }),

      touchActivity: () => set({ lastActivityAt: Date.now() }),

      setCompany: (companyId, role) =>
        set({ companyId, employeeRole: role }),

      clearCompany: () => set({ companyId: null, employeeRole: null }),

      logout: () =>
        set({
          user: null,
          accessToken: null,
          refreshToken: null,
          companyId: null,
          employeeRole: null,
          loginAt: null,
          lastActivityAt: null,
        }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => multiStorage),
      // Only persist tokens and user, not transient state
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        companyId: state.companyId,
        employeeRole: state.employeeRole,
        rememberMe: state.rememberMe,
        loginAt: state.loginAt,
        lastActivityAt: state.lastActivityAt,
      }),
    }
  )
);

export function isSessionExpired(loginAt: number | null, lastActivityAt: number | null): boolean {
  const now = Date.now();
  if (!loginAt || !lastActivityAt) return false;
  return now - loginAt > SESSION_MAX_AGE_MS || now - lastActivityAt > IDLE_TIMEOUT_MS;
}
