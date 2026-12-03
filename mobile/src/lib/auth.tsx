import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { authEmailFor } from "@/shared";
import { supabase } from "./supabase";

type Result = { error?: string };
type Ctx = {
  session: Session | null;
  ready: boolean;
  /** `identity` is a phone number (accounts made on khanz.mn) or a staff email. */
  signIn: (identity: string, password: string) => Promise<Result>;
  signUp: (identity: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
};

const AuthCtx = createContext<Ctx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setReady(true);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  const value = useMemo<Ctx>(
    () => ({
      session,
      ready,
      async signIn(identity, password) {
        const email = authEmailFor(identity);
        if (!email) return { error: "a_need_phone" };
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        return error ? { error: "a_bad_login" } : {};
      },
      async signUp(identity, password) {
        const email = authEmailFor(identity);
        if (!email) return { error: "a_need_phone" };
        if (password.length < 6) return { error: "a_pw_short" };
        const { error } = await supabase.auth.signUp({ email, password });
        return error ? { error: error.message } : {};
      },
      async signOut() {
        await supabase.auth.signOut();
      },
    }),
    [session, ready],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
