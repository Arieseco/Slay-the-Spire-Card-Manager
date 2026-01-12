import "dotenv/config";
import postgres from "postgres";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not defined");
}

const sql = postgres(connectionString);

async function main() {
  console.log("🗑️  Cleaning up database...");

  // テーブルの削除
  await sql`DROP TABLE IF EXISTS "card_keyword_relation" CASCADE`;
  await sql`DROP TABLE IF EXISTS "card_variants" CASCADE`;
  await sql`DROP TABLE IF EXISTS "cards" CASCADE`;
  await sql`DROP TABLE IF EXISTS "keywords" CASCADE`;
  await sql`DROP TABLE IF EXISTS "__drizzle_migrations" CASCADE`;

  // ENUM型の削除
  await sql`DROP TYPE IF EXISTS "card_type" CASCADE`;
  await sql`DROP TYPE IF EXISTS "rarity" CASCADE`;
  await sql`DROP TYPE IF EXISTS "character_color" CASCADE`;

  console.log("✅ Database cleaned successfully");
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});