import { pgTable, serial, text, integer, boolean, pgEnum, primaryKey } from "drizzle-orm/pg-core";

// ENUM定義
export const characterColorEnum = pgEnum("character_color", ["RED", "GREEN", "BLUE", "PURPLE", "COLORLESS", "CURSE"]);
export const rarityEnum = pgEnum("rarity", ["BASIC", "COMMON", "UNCOMMON", "RARE", "SPECIAL"]);
export const cardTypeEnum = pgEnum("card_type", ["ATTACK", "SKILL", "POWER", "STATUS", "CURSE"]);

// 1. cards テーブル (基本データ)
// カードの「アイデンティティ」を管理します。アップグレードに関わらず不変の情報を格納します。
export const cards = pgTable("cards", {
  id: serial("id").primaryKey(), // 内部管理用ID
  cardKey: text("card_key").notNull().unique(), // 英語名ベースのキー (例: iron_wave)
  nameJp: text("name_jp").notNull(), // 日本語表示名 (例: 鉄波)
  nameEn: text("name_en").notNull(), // 英語表示名 (例: Iron Wave)
  characterColor: characterColorEnum("character_color").notNull(), // RED, GREEN, BLUE, PURPLE, COLORLESS, CURSE
  rarity: rarityEnum("rarity").notNull(), // BASIC, COMMON, UNCOMMON, RARE, SPECIAL
  type: cardTypeEnum("type").notNull(), // ATTACK, SKILL, POWER, STATUS, CURSE
});

// 2. card_variants テーブル (性能・UG管理)
// 通常時とアップグレード(UG)時の「性能」を別レコードとして保持します。
export const cardVariants = pgTable("card_variants", {
  id: serial("id").primaryKey(), // バリアント固有ID
  cardId: integer("card_id").references(() => cards.id).notNull(), // どのカードのバリアントか
  isUpgraded: boolean("is_upgraded").notNull().default(false), // false: 通常, true: UG版
  cost: integer("cost").notNull(), // コスト (0~3 / -1:X / -2:使用不能)
  description: text("description").notNull(), // 効果テキスト (変数部分は [D] 等で保持)
  damage: integer("damage"), // ダメージ値
  block: integer("block"), // ブロック値
  magicNumber: integer("magic_number"), // ドロー数、付与スタック数など
  imageName: text("image_name"), // 画像ファイル名 (例: iron_wave.png)
});

// 3. keywords テーブル (用語集)
// 「脆弱」「天賦」「廃棄」などの効果を管理します。
export const keywords = pgTable("keywords", {
  id: serial("id").primaryKey(), // キーワードID
  name: text("name").unique(), // キーワード名
  description: text("description"), // キーワードの詳細説明
});

// 4. card_keyword_relation テーブル (紐付け)
// どのカード（通常/UG問わず）にどのキーワードが含まれているかを管理します。
export const cardKeywordRelation = pgTable("card_keyword_relation", {
  cardId: integer("card_id").references(() => cards.id).notNull(), // カードID
  keywordId: integer("keyword_id").references(() => keywords.id).notNull(), // キーワードID
}, (t) => ({
  pk: primaryKey({ columns: [t.cardId, t.keywordId] }),
}));