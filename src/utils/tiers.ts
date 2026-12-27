import type { User } from "@supabase/supabase-js";
import { createElement, type ReactNode, createContext, useContext, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type UserProfile = {
  uid?: string;
  id?: string;
  email?: string | null;
  tier: string;
  subscription_status: string;
  created_at: string;
};

type AuthValue = {
  user: User | null;
  userData: UserProfile | null;
  loading: boolean;
  login: (email: string, password: string) => ReturnType<typeof supabase.auth.signInWithPassword>;
  signup: (email: string, password: string) => ReturnType<typeof supabase.auth.signUp>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  /**
   * 🌊 LOAD USER + PROFILE (TIER SYSTEM)
   */
  useEffect(() => {
    let mounted = true;

    const loadUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const currentUser = session?.user ?? null;

      if (!mounted) return;

      setUser(currentUser);

      if (!currentUser) {
        setUserData(null);
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", currentUser.id)
        .single();

      if (!error && data) {
        setUserData(data);
      } else {
        const newUser = {
          uid: currentUser.id,
          email: currentUser.email,
          tier: "free",
          subscription_status: "inactive",
          created_at: new Date().toISOString(),
        };

        await supabase.from("users").insert(newUser);

        setUserData(newUser);
      }

      setLoading(false);
    };

    loadUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;

      setUser(currentUser);

      if (!currentUser) {
        setUserData(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * 🔑 AUTH
   */
  const login = async (email: string, password: string) => {
    return supabase.auth.signInWithPassword({
      email,
      password,
    });
  };

  const signup = async (email: string, password: string) => {
    return supabase.auth.signUp({
      email,
      password,
    });
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setUserData(null);
  };

  return createElement(AuthContext.Provider, {
    value: { user, userData, loading, login, signup, logout },
    children,
  });
}

export const useAuth = () => useContext(AuthContext);
