"use client";

import { createContext, useContext, useEffect, useState, ReactNode,useCallback } from "react";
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
  image?: string;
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
  refreshUser: () => Promise<User | null>;
}

/* ---------------- CONTEXT ---------------- */

const AuthContext = createContext<AuthContextType | null>(null);

/* ---------------- HELPERS ---------------- */

const extractUser = (res: any): User | null => {
  return res?.data?.user || res?.data?.data || null;
};

// Cookie options for consistency
const COOKIE_OPTIONS = {
  expires: 7,
  secure: true,
  sameSite: "Lax" as const,
  path: "/", // Path define karna zaroori hai
};


/* ---------------- PROVIDER ---------------- */

/* ---------------- PROVIDER ---------------- */

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

const initAuth = async () => {
  setLoading(true);
  try {
    // 1. Pehle local user check karo (for instant UI)
    const savedUser = Cookies.get("iris-user");
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }

    // 2. BACKEND CALL: Hamesha fresh data mangwao 
    // Lekin sirf tab agar user guest hai ya refresh zaroori hai
    const res = await api.get("/me");
    const freshUser = extractUser(res);

    if (freshUser && freshUser.id) {
      // Success: User login hai
      setUser(freshUser);
      Cookies.set("iris-user", JSON.stringify(freshUser), COOKIE_OPTIONS);
    } else {
      // Fail: Backend ke paas session nahi hai
      handleCleanup();
    }
  } catch (err) {
    // Agar 401 error aata hai (Unauthorized), to cleanup karein
    console.error("Auth session expired");
    handleCleanup();
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const isExplicitLogout = params.get("logout") === "true";

  if (isExplicitLogout) {
    // Agar URL mein logout=true hai, to backend call mat karo
    // Isse automatic login loop toot jayega
    setLoading(false);
    return;
  }

  initAuth();
}, []);

  // ... baki functions

  /* ---------- HELPERS ---------- */

  const handleCleanup = () => {
    const options = { path: "/" };
    Cookies.remove("iris-user", options);
    Cookies.remove("token", options);
    localStorage.clear();
    sessionStorage.clear();
    setUser(null);
  };

  /* ---------- LOGIN ---------- */

  const loginWithGoogle = () => {
    // prompt=select_account user ko majboor karega ke wo account dobara select kare
    // Isse automatic login loop khatam ho jayega
    window.location.href = `${API_URL}?prompt=select_account`;
  };

  const loginWithPipedrive = async () => {
    try {
      const res = await api.get("/me"); // API path check karein
      const freshUser = extractUser(res);

      if (!freshUser?.id) return;

      localStorage.setItem("pipedrive_connected_userId", freshUser.id);
      window.location.href = `/api/pipedrive/oauth?state=${encodeURIComponent(freshUser.id)}`;
    } catch (err) {
      console.error("Pipedrive login error", err);
    }
  };

  /* ---------- REFRESH ---------- */
/* refreshUser ko ensure karein ke wo user state update kar raha hai */
const refreshUser = useCallback(async (): Promise<User | null> => {
  try {
    const res = await api.get(`/me?t=${Date.now()}`); // Force fresh data
    const freshUser = extractUser(res);

    if (freshUser && freshUser.id) {
      // 1. Pehle Cookie set karein
      Cookies.set("iris-user", JSON.stringify(freshUser), COOKIE_OPTIONS);
      // 2. State update karein
      setUser(freshUser);
      console.log("Context Refreshed: ", freshUser.pipedrive_connected);
      return freshUser; 
    }
    return null;
  } catch (err) {
    return null;
  }
}, []);

  /* ---------- LOGOUT ---------- */

const logout = async () => {
  try {
    // 1. Backend ko request bhejein session expire karne ke liye
    // Isse server-side par cookies/session delete ho jayenge
    await api.post("/auth/logout");
  } catch (err) {
    console.error("Logout API failed, but proceeding with local cleanup", err);
  } finally {
    // 2. Local Cleanup (Cookies, LocalStorage, State)
    handleCleanup();

    // 3. Redirect with Cache-Busting & Flag
    // window.location.replace use karne se back-button login nahi karega
    // '?logout=true' flag initAuth ko rokne ke liye hai
    window.location.replace(`/login?logout=true&v=${Date.now()}`);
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

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
};