"use client";

import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import axios from "axios";
import Cookies from "js-cookie";

const API_URL = "/api/auth/google";

/* ---------------- AXIOS INSTANCE ---------------- */

export const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = Cookies.get("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/* ---------------- TYPES ---------------- */

interface User {
  id: string;
  name: string;
  email: string;
  provider?: "google" | "pipedrive";
  pipedrive_connected: boolean;
  drive_connected: boolean;
  gmail_connected: boolean;
  calendar_connected: boolean;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  loginWithGoogle: () => void;
  loginWithPipedrive: () => void;
  logout: () => void;
  isAuthenticated: boolean;
  refreshUser: () => Promise<void>;
}

/* ---------------- CONTEXT ---------------- */

const AuthContext = createContext<AuthContextType | null>(null);

/* ---------------- HELPERS ---------------- */

// 🔥 SINGLE SOURCE OF TRUTH
const extractUser = (res: any): User | null => {
  return res?.data?.user || res?.data?.data || null;
};

const COOKIE_OPTIONS = {
  expires: 7,
  secure: true,
  sameSite: "Lax" as const,
};

/* ---------------- PROVIDER ---------------- */

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  /* ---------- INIT AUTH ---------- */
  useEffect(() => {
    const initAuth = async () => {
      try {
        // 1️⃣ Optimistic load from cookie
        const savedUser = Cookies.get("iris-user");
        const token = Cookies.get("token");

        if (savedUser && token) {
          setUser(JSON.parse(savedUser));
        }

        // 2️⃣ Always verify from backend
        const res = await api.get("/me");
        const freshUser = extractUser(res);

        if (freshUser) {
          Cookies.set("iris-user", JSON.stringify(freshUser), COOKIE_OPTIONS);
          setUser(freshUser);
        } else {
          throw new Error("No user returned");
        }
      } catch {
        Cookies.remove("iris-user");
        Cookies.remove("token");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  /* ---------- LOGIN ---------- */

  const loginWithGoogle = () => {
    window.location.href = API_URL;
  };

  const loginWithPipedrive = async () => {
    try {
      const res = await api.get("/me");
      const freshUser = extractUser(res);

      if (!freshUser?.id) return;

      localStorage.setItem("pipedrive_connected_userId", freshUser.id);
      localStorage.setItem("pipedrive_connected_at", new Date().toISOString());

      window.location.href = `/api/pipedrive/oauth?state=${encodeURIComponent(
        freshUser.id
      )}`;
    } catch (err) {
      console.error("Pipedrive login error", err);
    }
  };

  /* ---------- REFRESH ---------- */

  const refreshUser = async () => {
    try {
      const res = await api.get("/me");
      const freshUser = extractUser(res);

      if (freshUser) {
        Cookies.set("iris-user", JSON.stringify(freshUser), COOKIE_OPTIONS);
        setUser(freshUser);
      }
    } catch {
      setUser(null);
    }
  };

  /* ---------- LOGOUT ---------- */

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore
    } finally {
      Cookies.remove("iris-user");
      Cookies.remove("token");
      setUser(null);
      window.location.href = "/login";
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        loginWithGoogle,
        loginWithPipedrive,
        logout,
        isAuthenticated: !!user,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

/* ---------------- HOOK ---------------- */

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
};
