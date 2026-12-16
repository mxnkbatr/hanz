// Runs one SQL file against the production database and checks delete_my_account.
//   node scripts/apply-sql.mjs supabase/delete-account.sql
// Uses SUPABASE_PROJECT_REF and SUPABASE_DB_PASSWORD from .env.local.
import fs from "fs";
import pg from "pg";

const file = process.argv[2];
if (!file) throw new Error("usage: node scripts/apply-sql.mjs <file.sql>");

const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);

const client = new pg.Client({
  connectionString: `postgresql://postgres:${encodeURIComponent(env.SUPABASE_DB_PASSWORD)}@db.${env.SUPABASE_PROJECT_REF}.supabase.co:5432/postgres`,
  ssl: { rejectUnauthorized: false },
});
await client.connect();
await client.query(fs.readFileSync(file, "utf8"));
console.log("applied", file);

const fn = await client.query(
  `select p.proname, p.prosecdef as security_definer,
          has_function_privilege('authenticated', p.oid, 'execute') as authenticated_can,
          has_function_privilege('anon', p.oid, 'execute') as anon_can
   from pg_proc p join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.proname = 'delete_my_account'`,
);
console.log(fn.rows);
await client.end();
