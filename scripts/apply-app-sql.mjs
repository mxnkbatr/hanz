// Applies supabase/enrollments-user.sql (mobile app: My enrolments + push tokens) and checks the result.
import fs from "fs";
import { Client } from "pg";

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1)];
    }),
);

const ref = env.SUPABASE_PROJECT_REF;
const pass = env.SUPABASE_DB_PASSWORD;
const urls = [
  `postgresql://postgres:${encodeURIComponent(pass)}@db.${ref}.supabase.co:5432/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(pass)}@aws-0-ap-northeast-1.pooler.supabase.com:6543/postgres`,
  `postgresql://postgres.${ref}:${encodeURIComponent(pass)}@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres`,
];

let client;
for (const connectionString of urls) {
  const c = new Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });
  try {
    await c.connect();
    client = c;
    console.log("CONNECTED");
    break;
  } catch (e) {
    console.log("fail", String(e.message).slice(0, 140));
  }
}

// Mobile app: enrollments.user_id, own-row SELECT policy, push_tokens.
await client.query(fs.readFileSync("supabase/enrollments-user.sql", "utf8"));
console.log("app SQL OK");

const col = await client.query(
  `select column_name, data_type, column_default from information_schema.columns
   where table_schema = 'public' and table_name = 'enrollments' and column_name = 'user_id'`,
);
console.log("enrollments.user_id:", col.rows);
const pol = await client.query(
  `select tablename, policyname, cmd, roles from pg_policies
   where schemaname = 'public' and policyname in ('own_select_enrollments', 'own_push_tokens')`,
);
console.log("policies:", pol.rows);
const tbl = await client.query(
  `select column_name from information_schema.columns
   where table_schema = 'public' and table_name = 'push_tokens' order by ordinal_position`,
);
console.log("push_tokens columns:", tbl.rows.map((r) => r.column_name).join(", "));
const rls = await client.query(`select relname, relrowsecurity from pg_class where relname in ('enrollments','push_tokens')`);
console.log("RLS:", rls.rows);

await client.end();
