# Slay the Spire カードデータベース設計書

## 1. cards テーブル (基本データ)
カードの「アイデンティティ」を管理します。アップグレードに関わらず不変の情報を格納します。

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| **id** | INT | PK, Auto Inc | 内部管理用ID |
| **card_key** | VARCHAR(50) | Unique, Not Null | 英語名ベースのキー (例: `iron_wave`) |
| **name_jp** | VARCHAR(100) | Not Null | 日本語表示名 (例: 鉄波) |
| **name_en** | VARCHAR(100) | Not Null | 英語表示名 (例: Iron Wave) |
| **character_color** | ENUM | Not Null | `RED`, `GREEN`, `BLUE`, `PURPLE`, `COLORLESS`, `CURSE` |
| **rarity** | ENUM | Not Null | `BASIC`, `COMMON`, `UNCOMMON`, `RARE`, `SPECIAL` |
| **type** | ENUM | Not Null | `ATTACK`, `SKILL`, `POWER`, `STATUS`, `CURSE` |
| **image_name** | VARCHAR(100) | - | 画像ファイル名 (例: `iron_wave.png`) |

## 2. card_variants テーブル (性能・UG管理)
通常時とアップグレード(UG)時の「性能」を別レコードとして保持します。

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| **id** | INT | PK, Auto Inc | バリアント固有ID |
| **card_id** | INT | FK (cards.id) | どのカードのバリアントか |
| **is_upgraded** | BOOLEAN | Not Null | `false`: 通常, `true`: UG版 |
| **cost** | INT | Not Null | コスト (0~3 / -1:X / -2:使用不能) |
| **description** | TEXT | Not Null | 効果テキスト (変数部分は `[D]` 等で保持) |
| **damage** | INT | Default NULL | ダメージ値 |
| **block** | INT | Default NULL | ブロック値 |
| **magic_number** | INT | Default NULL | ドロー数、付与スタック数など |

## 3. keywords テーブル (用語集)
「脆弱」「天賦」「廃棄」などの効果を管理します。

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| **id** | INT | PK, Auto Inc | キーワードID |
| **name** | VARCHAR(50) | Unique | キーワード名 |
| **description** | TEXT | - | キーワードの詳細説明 |

## 4. card_keyword_relation テーブル (紐付け)
どのカード（通常/UG問わず）にどのキーワードが含まれているかを管理します。

| カラム名 | 型 | 制約 | 説明 |
| :--- | :--- | :--- | :--- |
| **card_id** | INT | FK (cards.id) | カードID |
| **keyword_id** | INT | FK (keywords.id) | キーワードID |