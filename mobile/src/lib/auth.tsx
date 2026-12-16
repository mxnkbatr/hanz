import type { Session } from "@supabase/supabase-js";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { authEmailFor, displayIdentity } from "@/shared";
import { supabase } from "./supabase";

type Result = { error?: string };
type Ctx = {
  session: Session | null;
  ready: boolean;
  /** `identity` is a phone number (accounts made on khanz.mn) or a staff email. */
  signIn: (identity: string, password: string) => Promise<Result>;
  /** `name` is kept on the account (user_metadata.full_name) and shown in the app. */
  signUp: (identity: string, password: string, name?: string) => Promise<Result>;
  signOut: () => Promise<void>;
  /** Removes the account for good (supabase/delete-account.sql), then signs out. */
  deleteAccount: () => Promise<Result>;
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
      async signUp(identity, password, name) {
        const email = authEmailFor(identity);
        if (!email) return { error: "a_need_phone" };
        if (password.length < 6) return { error: "a_pw_short" };
        const { error } = await supabase.auth.signUp({ email, password, options: { data: name ? { full_name: name.trim() } : {} } });
        if (!error) return {};
        return { error: /already|registered|exists/i.test(error.message) ? "au_exists" : error.message };
      },
      async signOut() {
        await supabase.auth.signOut();
      },
      async deleteAccount() {
        const { error } = await supabase.rpc("delete_my_account");
        if (error) return { error: error.message };
        await supabase.auth.signOut({ scope: "local" });
        return {};
      },
    }),
    [session, ready],
  );

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

/** The name the person gave at sign-up, else their phone ("9911 2233") or email. */
export function displayName(session: Session | null): string {
  const meta = session?.user?.user_metadata as { full_name?: string } | undefined;
  if (meta?.full_name) return meta.full_name;
  return session?.user?.email ? displayIdentity(session.user.email) : "";
}

export function useAuth() {
  const ctx = useContext(AuthCtx);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
