import { type FormEvent, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { SuccessBurst } from "../components/SuccessBurst";
import { useAuth } from "../lib/AuthContext";
import { useI18n } from "../i18n/I18nContext";
import { hapticLight } from "../lib/native";
import { ease } from "../lib/motion";
import { authEmailFor, isEmailLike, normalizePhone } from "../lib/phoneAuth";

type Mode = "login" | "signup";

/** /auth — sign in / sign up: brand panel + form (au-* classes, styles/auth-admin.css). */
export function Auth() {
  const { t } = useI18n();
  const { user, loading, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<Mode>(params.get("mode") === "signup" ? "signup" : "login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  if (loading) {
    return <div className="au-page" aria-busy="true" />;
  }
  if (user) {
    return <Navigate to="/admin" replace />;
  }

  function switchMode(next: Mode) {
    if (next === mode) return;
    setMode(next);
    setError("");
    setInfo("");
    void hapticLight();
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    // Sign-up is by phone number; sign-in takes a phone number or (staff) an email.
    const id = email.trim();
    const authEmail = mode === "signup" ? (normalizePhone(id) ? authEmailFor(id) : "") : authEmailFor(id);
    if (!authEmail) {
      setError(mode === "signup" ? t("au_err_phone") : t("au_err_id"));
      return;
    }
    if (password.length < 6) {
      setError(t("au_err_pass"));
      return;
    }
    setBusy(true);
    void hapticLight();
    const res = mode === "login" ? await signIn(authEmail, password) : await signUp(authEmail, password);
    setBusy(false);
    if (res.error) {
      const phoneAccount = !isEmailLike(id);
      setError(friendlyAuthError(res.error, t, phoneAccount));
      return;
    }
    if (mode === "signup") {
      // With email confirmation off the new account is signed in at once and the
      // page moves on by itself; otherwise ask the user to check their inbox.
      if (!("signedIn" in res && res.signedIn)) setInfo(t("auth_signup_ok"));
    } else {
      navigate("/admin", { replace: true });
    }
  }

  const points = [t("au_point_1"), t("au_point_2"), t("au_point_3")];

  return (
    <div className="au-page">
      <Link to="/" className="au-close" aria-label={t("auth_close")}>
        <svg viewBox="0 0 24 24" aria-hidden>
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </Link>

      <motion.div
        className="au-card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease }}
      >
        <aside className="au-brand">
          <span className="au-brand-glyph" aria-hidden>
            汉
          </span>
          <img className="au-brand-logo" src="/images/logo-white.png" alt={t("brand")} />
          <div className="au-brand-copy">
            <p className="au-brand-title">{t("au_brand_title")}</p>
            <ul>
              {points.map((p) => (
                <li key={p}>
                  <svg viewBox="0 0 24 24" aria-hidden>
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  {p}
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="au-main">
          <AnimatePresence mode="wait" initial={false}>
            {info ? (
              <motion.div
                key="ok"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease }}
              >
                <SuccessBurst
                  title={t("form_success_title")}
                  message={info}
                  doneLabel={t("auth_login")}
                  onDone={() => {
                    setInfo("");
                    setMode("login");
                  }}
                />
              </motion.div>
            ) : (
              <motion.div
                key="form"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18, ease }}
              >
                <p className="au-kicker">{t("au_welcome")}</p>
                <h1 className="au-title">{mode === "login" ? t("auth_login") : t("auth_signup")}</h1>
                <p className="au-lead">{mode === "login" ? t("auth_lead_login") : t("auth_lead_signup")}</p>

                <div className="au-tabs" role="tablist">
                  <span className={`au-tabs-pill${mode === "signup" ? " is-right" : ""}`} aria-hidden />
                  {(["login", "signup"] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      role="tab"
                      aria-selected={mode === m}
                      className={`au-tab${mode === m ? " is-active" : ""}`}
                      onClick={() => switchMode(m)}
                    >
                      {m === "login" ? t("auth_login") : t("auth_signup")}
                    </button>
                  ))}
                </div>

                <form className="au-form" onSubmit={onSubmit} noValidate>
                  <label className="au-field">
                    <span>{mode === "signup" ? t("au_id_signup") : t("au_id_login")}</span>
                    <div className="au-input">
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <rect x="6.5" y="2.5" width="11" height="19" rx="2.5" />
                        <path d="M10.5 18.5h3" />
                      </svg>
                      <input
                        type={mode === "signup" ? "tel" : "text"}
                        autoComplete={mode === "signup" ? "tel-national" : "username"}
                        inputMode={mode === "signup" ? "tel" : "text"}
                        autoCapitalize="none"
                        spellCheck={false}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={mode === "signup" ? t("au_id_ph") : `${t("au_id_ph")} / name@email.com`}
                        maxLength={120}
                        required
                      />
                    </div>
                  </label>

                  <label className="au-field">
                    <span>{t("auth_password")}</span>
                    <div className="au-input">
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
                        <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
                      </svg>
                      <input
                        type={showPass ? "text" : "password"}
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        minLength={6}
                        required
                      />
                      <button
                        type="button"
                        className="au-eye"
                        aria-label={showPass ? t("auth_hide") : t("auth_show")}
                        aria-pressed={showPass}
                        onClick={() => {
                          setShowPass((v) => !v);
                          void hapticLight();
                        }}
                      >
                        {showPass ? (
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 8.5 4.2 9.5 6-.4.8-1.3 2.1-2.6 3.3M6.6 7.6C4.6 8.9 3.1 10.8 2.5 12c1 1.8 4.5 6 9.5 6 1.6 0 3-.4 4.2-1" />
                            <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
                          </svg>
                        ) : (
                          <svg viewBox="0 0 24 24" aria-hidden>
                            <path d="M2.5 12C3.5 10.2 7 6 12 6s8.5 4.2 9.5 6c-1 1.8-4.5 6-9.5 6s-8.5-4.2-9.5-6z" />
                            <circle cx="12" cy="12" r="3" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {mode === "signup" && <small className="au-hint">{t("au_err_pass")}</small>}
                  </label>

                  <AnimatePresence>
                    {error && (
                      <motion.p
                        className="au-error"
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                      >
                        {error}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <button type="submit" className="au-submit" disabled={busy}>
                    <span>{busy ? t("auth_busy") : mode === "login" ? t("auth_login") : t("auth_signup")}</span>
                    {!busy && (
                      <svg viewBox="0 0 24 24" aria-hidden>
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    )}
                  </button>
                </form>

                <p className="au-switch">
                  {mode === "login" ? t("auth_switch_to_signup") : t("auth_switch_to_login")}{" "}
                  <button type="button" onClick={() => switchMode(mode === "login" ? "signup" : "login")}>
                    {mode === "login" ? t("auth_signup") : t("auth_login")}
                  </button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </motion.div>
    </div>
  );
}

/** Supabase error messages in the visitor's language. */
function friendlyAuthError(message: string, t: (key: string) => string, phone = false): string {
  const m = message.toLowerCase();
  if (m.includes("rate limit")) return t("auth_err_rate");
  if (m.includes("already registered") || m.includes("already exists"))
    return phone ? t("au_err_exists_phone") : t("auth_err_exists");
  if (m.includes("invalid login")) return t("auth_err_invalid");
  if (m.includes("email not confirmed")) return t("auth_err_unconfirmed");
  return message;
}
