import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { authMe, authSignin, authSignup, authSignout } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const { user } = await authMe();
      setUser(user);
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    let off = false;
    authMe()
      .then(({ user }) => { if (!off) setUser(user); })
      .catch(() => { if (!off) setUser(null); })
      .finally(() => { if (!off) setLoading(false); });
    return () => { off = true; };
  }, []);

  const signIn = useCallback(async (email, password) => {
    const { user } = await authSignin(email, password);
    setUser(user);
    return user;
  }, []);

  const signUp = useCallback(async (email, password, name) => {
    const { user } = await authSignup(email, password, name);
    setUser(user);
    return user;
  }, []);

  const signOut = useCallback(async () => {
    try { await authSignout(); } finally { setUser(null); }
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signOut, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
