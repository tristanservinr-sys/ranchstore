import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, clearToken, saveToken, getToken } from "@/src/api/client";

export type User = {
  id: string;
  email: string;
  name: string;
  role: "buyer" | "seller" | "admin";
  status: "pending" | "active" | "rejected";
  phone?: string;
  rfc?: string;
  company?: string;
  rating?: number;
};

type AuthCtx = {
  user: User | null;
  loading: boolean;
  cart: { product_id: string; quantity: number; name: string; price: number; image?: string }[];
  addToCart: (item: { product_id: string; quantity: number; name: string; price: number; image?: string }) => void;
  removeFromCart: (pid: string) => void;
  clearCart: () => void;
  setCartQty: (pid: string, qty: number) => void;
  login: (email: string, password: string) => Promise<User>;
  register: (data: any) => Promise<{ user: User; pending: boolean }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthCtx>({} as any);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [cart, setCart] = useState<AuthCtx["cart"]>([]);

  const refresh = useCallback(async () => {
    const t = await getToken();
    if (!t) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const r = await api.get("/auth/me");
      setUser(r.data);
    } catch {
      await clearToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = async (email: string, password: string) => {
    const r = await api.post("/auth/login", { email, password });
    await saveToken(r.data.token);
    setUser(r.data.user);
    return r.data.user as User;
  };

  const register = async (data: any) => {
    const r = await api.post("/auth/register", data);
    if (r.data.token) {
      await saveToken(r.data.token);
      setUser(r.data.user);
    }
    return { user: r.data.user, pending: r.data.pending_approval };
  };

  const logout = async () => {
    await clearToken();
    setUser(null);
    setCart([]);
  };

  const addToCart = (it: any) => {
    setCart((prev) => {
      const ex = prev.find((p) => p.product_id === it.product_id);
      if (ex) return prev.map((p) => (p.product_id === it.product_id ? { ...p, quantity: p.quantity + it.quantity } : p));
      return [...prev, it];
    });
  };
  const removeFromCart = (pid: string) => setCart((prev) => prev.filter((p) => p.product_id !== pid));
  const setCartQty = (pid: string, qty: number) =>
    setCart((prev) => prev.map((p) => (p.product_id === pid ? { ...p, quantity: Math.max(1, qty) } : p)));
  const clearCart = () => setCart([]);

  return (
    <AuthContext.Provider value={{ user, loading, cart, addToCart, removeFromCart, clearCart, setCartQty, login, register, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
