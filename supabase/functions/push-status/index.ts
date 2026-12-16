// Supabase Edge Function: push a notification to the student's phone when their
// enrolment status changes (Admin → Хүсэлтүүд).
//
// Called by a Database Webhook on UPDATE of public.enrollments (see
// supabase/PUSH_SETUP.md). Looks up the user's Expo push tokens in
// public.push_tokens and sends through Expo's push service.
//
// Secrets: WEBHOOK_SECRET (same idea as notify-enrollment).
// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected automatically.

import { createClient } from "jsr:@supabase/supabase-js@2";

type Row = { id?: string; user_id?: string | null; status?: string; hsk_level?: string | null };

/** What the student reads for each new status. */
const MESSAGES: Record<string, { title: string; body: string }> = {
  contacted: { title: "Бүртгэл хүлээн авлаа ✅", body: "Манай багийнхан тантай холбогдлоо. Дэлгэрэнгүйг апп дээрээс хараарай." },
  placed: { title: "Анги хуваарилагдлаа 📚", body: "Таны анги, хуваарь бэлэн боллоо." },
  paid: { title: "Төлбөр баталгаажлаа 💳", body: "Төлбөр амжилттай. Таны суудал баталгаажлаа!" },
  enrolled: { title: "Тавтай морил! 🎉", body: "Та Ханз академийн оюутан боллоо. 加油!" },
  declined: { title: "Бүртгэлийн мэдээлэл", body: "Таны бүртгэлийн талаар дэлгэрэнгүйг апп дээрээс хараарай." },
};

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  const secret = Deno.env.get("WEBHOOK_SECRET");
  if (!secret || req.headers.get("x-webhook-secret") !== secret) return new Response("unauthorized", { status: 401 });

  let record: Row;
  let old: Row;
  try {
    const body = await req.json();
    if (body?.type !== "UPDATE" || body?.table !== "enrollments") return new Response("ignored", { status: 200 });
    record = body.record as Row;
    old = (body.old_record ?? {}) as Row;
  } catch {
    return new Response("bad request", { status: 400 });
  }

  if (!record.user_id || !record.status || record.status === old.status) return new Response("no change", { status: 200 });
  const msg = MESSAGES[record.status];
  if (!msg) return new Response("no message for status", { status: 200 });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: tokens } = await db.from("push_tokens").select("token").eq("user_id", record.user_id);
  if (!tokens?.length) return new Response("no tokens", { status: 200 });

  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(
      tokens.map(({ token }) => ({ to: token, sound: "default", title: msg.title, body: msg.body, data: { url: "/profile" } })),
    ),
  });
  if (!res.ok) {
    console.error("expo push failed", res.status, await res.text());
    return new Response("send failed", { status: 502 });
  }
  return new Response("ok", { status: 200 });
});
