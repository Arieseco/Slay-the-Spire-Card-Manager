import "dotenv/config";
import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./src/db/schema.ts", // スキーマ定義ファイルのパス
  out: "./drizzle", // マイグレーションファイルの出力先ディレクトリ
  dialect: "postgresql", // 使用するデータベースの種類
  dbCredentials: {
    url: process.env.DATABASE_URL!, // データベース接続URL (環境変数から取得)
  },
});
