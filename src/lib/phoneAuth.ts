/**
 * Phone-number accounts without SMS: Supabase signs in by email + password, so a
 * Mongolian mobile number becomes an internal address `99112233@phone.khanz.mn`.
 * No mail is ever sent there (email confirmation is off). Staff keep signing in
 * with their real email, so the login field accepts either.
 */
export const PHONE_DOMAIN = "phone.khanz.mn";

/** 8-digit Mongolian number from user input (spaces, dashes, +976 allowed), or "". */
export function normalizePhone(input: string): string {
  let d = input.replace(/\D/g, "");
  if (d.length === 11 && d.startsWith("976")) d = d.slice(3);
  return /^\d{8}$/.test(d) ? d : "";
}

export const isEmailLike = (input: string) => input.includes("@");

/** The address Supabase sees for a phone number or a typed email; "" when neither is valid. */
export function authEmailFor(input: string): string {
  const v = input.trim();
  if (isEmailLike(v)) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? v.toLowerCase() : "";
  const phone = normalizePhone(v);
  return phone ? `${phone}@${PHONE_DOMAIN}` : "";
}

/** "9911 2233" for a phone account, else the email itself. */
export function displayIdentity(email: string | undefined | null): string {
  const e = (email ?? "").toLowerCase();
  if (e.endsWith(`@${PHONE_DOMAIN}`)) {
    const p = e.slice(0, e.indexOf("@"));
    return `${p.slice(0, 4)} ${p.slice(4)}`;
  }
  return email ?? "";
}
