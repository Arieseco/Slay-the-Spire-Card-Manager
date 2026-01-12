# Hono + Next.js + Drizzle ORM Project

このプロジェクトは、**Hono**、**Next.js**、**Drizzle ORM**、**TypeScript** を使用した Modern Light Stack なWebアプリケーションです。

## 技術スタック

- **Framework**: Hono, Next.js (App Router)
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Runtime**: Node.js (TypeScript)

## セットアップ

1. 依存関係のインストール
   ```bash
   npm install
   ```

2. 環境変数の設定
   `.env` ファイルを作成し、データベース接続情報を設定してください。
   ```env
   DATABASE_URL="postgres://postgres:password@localhost:5432/mydb"
   ```

3. 開発サーバーの起動
   ```bash
   npm run dev
   ```
   起動後、ブラウザで `http://localhost:3000` にアクセスしてください。

## 機能一覧 (Pages)

### カードバリアント管理 (Card Variants)
- **一覧**: `/card-variants`
- **新規登録**: `/card-variants/new`
- **編集**: `/card-variants/[id]/edit`

## スクリプト

- `npm run dev`: 開発サーバーを起動 (Hot Reload)
- `npm run db:generate`: Drizzleのマイグレーションファイルを生成
- `npm run db:migrate`: マイグレーションをDBに適用