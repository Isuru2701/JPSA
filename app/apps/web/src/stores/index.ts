import { create } from "zustand";
import { api } from "../lib/api";

interface User {
  id: string;
  email: string;
}

interface AuthState {
  user: User | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchMe: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  ready: false,
  login: async (email, password) => {
    const res = await api<{ user: User }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    set({ user: res.user, ready: true });
  },
  register: async (email, password) => {
    const res = await api<{ user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    set({ user: res.user, ready: true });
  },
  logout: async () => {
    await api("/auth/logout", { method: "POST" }).catch(() => {});
    set({ user: null, ready: true });
  },
  fetchMe: async () => {
    try {
      const res = await api<{ user: User }>("/auth/me");
      set({ user: res.user, ready: true });
    } catch {
      set({ user: null, ready: true });
    }
  },
}));
