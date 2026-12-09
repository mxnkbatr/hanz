import { supabase } from "./supabase";

/** Same edge function as the website (supabase/functions/qpay). */
export type QpayInvoice = {
  amount: number;
  /** Base64 PNG of the QR. */
  qr_image: string;
  short_url: string;
  /** Bank and wallet apps that open the invoice directly on this phone. */
  urls: { name: string; description?: string; logo: string; link: string }[];
};

export async function createInvoice(id: string): Promise<{ invoice: QpayInvoice | null; paid?: boolean; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke("qpay", { body: { action: "create", id, kind: "enroll" } });
    if (error) return { invoice: null, error: error.message };
    if (data?.paid) return { invoice: null, paid: true };
    if (!data?.qr_image) return { invoice: null, error: String(data?.error ?? "no_payment") };
    return { invoice: data as QpayInvoice };
  } catch {
    return { invoice: null, error: "network" };
  }
}

export async function checkPaid(id: string): Promise<boolean> {
  try {
    const { data } = await supabase.functions.invoke("qpay", { body: { action: "check", id, kind: "enroll" } });
    return Boolean(data?.paid);
  } catch {
    return false;
  }
}
