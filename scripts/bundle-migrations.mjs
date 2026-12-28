// Prints migrations as one transaction, for networks that block the database ports.
// Usage: node scripts/bundle-migrations.mjs <version>... > pending.sql
//        npx supabase db query --remote --file pending.sql
// List only versions that are missing from supabase_migrations.schema_migrations.
import { readdirSync, readFileSync } from "node:fs";

const folder = new URL("../supabase/migrations/", import.meta.url);
const wanted = process.argv.slice(2);
const files = readdirSync(folder)
  .filter((file) => wanted.includes(file.split("_")[0]))
  .sort();
if (wanted.length === 0 || files.length !== wanted.length) {
  console.error("Give the versions to apply, for example 20261228000001");
  process.exit(1);
}

const quote = (text) => `'${text.replaceAll("'", "''")}'`;
const parts = files.map((file) => {
  const sql = readFileSync(new URL(file, folder), "utf8");
  const [, version, name] = file.match(/^(\d+)_(.+)\.sql$/);
  // The primary key makes a second run fail, which rolls everything back.
  return `${sql}
insert into supabase_migrations.schema_migrations (version, name, statements)
values (${quote(version)}, ${quote(name)}, array[${quote(sql)}]);`;
});

console.log(`begin;
create schema if not exists supabase_migrations;
create table if not exists supabase_migrations.schema_migrations (version text primary key);
alter table supabase_migrations.schema_migrations add column if not exists statements text[];
alter table supabase_migrations.schema_migrations add column if not exists name text;
${parts.join("\n")}
commit;`);
