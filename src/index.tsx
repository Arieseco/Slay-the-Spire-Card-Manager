import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { drizzle } from "drizzle-orm/postgres-js";
import { eq, desc } from "drizzle-orm";
import { jsxRenderer } from "hono/jsx-renderer";
import postgres from "postgres";
import { cards, characterColorEnum, rarityEnum, cardTypeEnum, keywords, cardVariants } from "./db/schema";
import "dotenv/config";

// DB接続設定
const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString);
const db = drizzle(client);

const app = new Hono();

// --- テキスト整形用ユーティリティ (アイコン置換) ---
const ICON_MAP: Record<string, string> = {
  "（エナジー）": "/icons/energy.png",
  "(エナジー)": "/icons/energy.png",
  "[E]": "/icons/energy.png",
};

const formatText = (text: string) => {
  if (!text) return "";
  const pattern = new RegExp(
    `(${Object.keys(ICON_MAP).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`,
    'g'
  );
  const parts = text.split(pattern);
  return parts.map((part) => {
    if (ICON_MAP[part]) {
      return <img src={ICON_MAP[part]} alt={part} style={{ height: "1em", verticalAlign: "middle" }} />;
    }
    return part;
  });
};

// UI表示用とDB保存用の値のマッピング
const CHARACTER_COLORS = [
  { value: 'RED', label: 'アイアンクラッド' },
  { value: 'GREEN', label: 'サイレント' },
  { value: 'BLUE', label: 'ディフェクト' },
  { value: 'PURPLE', label: 'ウォッチャー' },
  { value: 'COLORLESS', label: '共通' },
  { value: 'CURSE', label: '呪い' },
];

const RARITIES = [
  { value: 'COMMON', label: 'コモン' },
  { value: 'UNCOMMON', label: 'アンコモン' },
  { value: 'RARE', label: 'レア' },
  { value: 'BASIC', label: 'スターター' },
  { value: 'SPECIAL', label: 'スペシャル' },
  { value: 'CURSE', label: '呪い' },
];

const CARD_TYPES = [
  { value: 'ATTACK', label: 'アタック' },
  { value: 'SKILL', label: 'スキル' },
  { value: 'POWER', label: 'パワー' },
  { value: 'STATUS', label: '状態異常' },
  { value: 'CURSE', label: '呪い' },
];

// HTMLレンダリング用の設定 (全体のレイアウト)
app.use(
  "*",
  jsxRenderer(({ children }) => {
    return (
      <html lang="ja">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Slay the Spire Card Manager</title>
          {/* Material 3 (BeerCSS) */}
          <link href="https://cdn.jsdelivr.net/npm/beercss@3.7.10/dist/cdn/beer.min.css" rel="stylesheet" />
          <script type="module" src="https://cdn.jsdelivr.net/npm/beercss@3.7.10/dist/cdn/beer.min.js"></script>
          <script type="module" src="https://cdn.jsdelivr.net/npm/material-dynamic-colors@1.1.2/dist/cdn/material-dynamic-colors.min.js"></script>
        </head>
        <body className="light">
          <header>
            <nav>
              <h5 className="max">Slay the Spire Card Manager</h5>
            </nav>
          </header>
          <main className="responsive">{children}</main>
        </body>
      </html>
    );
  })
);

// トップページ: 閲覧用カード一覧 (フィルタリング機能付き)
app.get("/", async (c) => {
  const allCards = await db.select().from(cards).orderBy(cards.id);
  // 全バリアントを取得 (通常版とUG版の両方)
  const allVariants = await db.select().from(cardVariants);

  return c.render(
    <div>
      <section>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <h4>カード一覧</h4>
          <a href="/admin" className="button">管理画面へ</a>
        </div>

        {/* フィルタリング UI */}
        <div className="card padding margin-bottom">
          <details open>
            <summary style={{ cursor: "pointer" }}><strong>フィルタ設定</strong></summary>
            <div style={{ marginTop: "0.5rem" }}>
              <div style={{ marginBottom: "0.5rem" }}>
                <strong>キャラクター: </strong>
                {CHARACTER_COLORS.map(c => (
                  <label style={{ marginRight: "10px", display: "inline-block" }}>
                    <input type="checkbox" name="char" value={c.value} onchange="filterCards()" /> <span>{c.label}</span>
                  </label>
                ))}
              </div>
              <div>
                <strong>レアリティ: </strong>
                {RARITIES.map(r => (
                  <label style={{ marginRight: "10px", display: "inline-block" }}>
                    <input type="checkbox" name="rarity" value={r.value} onchange="filterCards()" /> <span>{r.label}</span>
                  </label>
                ))}
              </div>
              <div style={{ marginTop: "0.5rem", borderTop: "1px solid #eee", paddingTop: "0.5rem" }}>
                <label style={{ cursor: "pointer" }}>
                  <input type="checkbox" id="showUpgraded" onchange="filterCards()" /> <span>アップグレード版を表示</span>
                </label>
              </div>
            </div>
          </details>
        </div>

        <script dangerouslySetInnerHTML={{ __html: `
          function filterCards() {
            const chars = Array.from(document.querySelectorAll('input[name="char"]:checked')).map(e => e.value);
            const rarities = Array.from(document.querySelectorAll('input[name="rarity"]:checked')).map(e => e.value);
            const showUpgraded = document.getElementById('showUpgraded').checked;
            
            const rows = document.querySelectorAll('.card-row');
            rows.forEach(row => {
              const char = row.dataset.char;
              const rarity = row.dataset.rarity;
              const isUpgradedRow = row.dataset.upgraded === 'true';
              
              const charMatch = chars.length === 0 || chars.includes(char);
              const rarityMatch = rarities.length === 0 || rarities.includes(rarity);
              const upgradeMatch = showUpgraded ? isUpgradedRow : !isUpgradedRow;
              
              if (charMatch && rarityMatch && upgradeMatch) {
                row.style.display = '';
              } else {
                row.style.display = 'none';
              }
            });
          }
        ` }} />

        <table className="stripes">
          <thead>
            <tr>
              <th>カード名</th>
              <th>コスト</th>
              <th>レアリティ</th>
              <th>テキスト</th>
            </tr>
          </thead>
          <tbody>
            {allCards.map((card) => {
              const normal = allVariants.find(v => v.cardId === card.id && !v.isUpgraded);
              const upgraded = allVariants.find(v => v.cardId === card.id && v.isUpgraded);

              const renderRow = (variant: typeof normal, isUpgraded: boolean) => (
                <tr className="card-row" data-char={card.characterColor} data-rarity={card.rarity} data-upgraded={isUpgraded.toString()} style={isUpgraded ? { display: "none" } : {}}>
                  <td>
                    <div style={{ fontWeight: "bold", color: isUpgraded ? "#2e7d32" : "inherit" }}>
                      {card.nameJp}{isUpgraded ? "+" : ""}
                    </div>
                    <div style={{ fontSize: "0.8em", color: "#666" }}>
                      {card.nameEn}{isUpgraded ? "+" : ""}
                    </div>
                  </td>
                  <td>{variant?.cost !== undefined ? variant.cost : '-'}</td>
                  <td>{RARITIES.find(r => r.value === card.rarity)?.label ?? card.rarity}</td>
                  <td>{formatText(variant?.description || "")}</td>
                </tr>
              );

              return (
                <>
                  {renderRow(normal, false)}
                  {upgraded && renderRow(upgraded, true)}
                </>
              );
            })}
          </tbody>
...
        </table>
      </section>
    </div>
  );
});

// 管理用トップページ (旧 / )
app.get("/admin", async (c) => {
  // cardsテーブルのデータを取得
  const allCards = await db.select().from(cards);
  
  return c.render(
    <div>
      <section>
        <h4>管理メニュー</h4>
        <nav className="margin-bottom">
          <a href="/" className="button border">← 閲覧ページに戻る</a>
          <a href="/keywords" className="button border">キーワード管理</a>
          <a href="/card-variants" className="button border">カード性能(Variants)管理</a>
        </nav>
        
        <h5>新規カード登録</h5>
        <form action="/register" method="post">
          <div className="grid">
            <div className="field label border s12 m4">
              <input type="text" name="cardKey" required />
              <label>Card Key (ID)</label>
            </div>
            <div className="field label border s12 m4">
              <input type="text" name="nameJp" required />
              <label>日本語名</label>
            </div>
            <div className="field label border s12 m4">
              <input type="text" name="nameEn" required />
              <label>英語名</label>
            </div>
            <div className="field label border s12 m4">
              <select name="characterColor">
                {CHARACTER_COLORS.map((c) => <option value={c.value}>{c.label}</option>)}
              </select>
              <label>キャラクター</label>
            </div>
            <div className="field label border s12 m4">
              <select name="rarity">
                {RARITIES.map((r) => <option value={r.value}>{r.label}</option>)}
              </select>
              <label>レアリティ</label>
            </div>
            <div className="field label border s12 m4">
              <select name="type">
...
                {CARD_TYPES.map((t) => <option value={t.value}>{t.label}</option>)}
              </select>
              <label>タイプ</label>
            </div>
            <div className="field label border s12">
              <input type="text" name="imageName" />
              <label>画像ファイル名</label>
            </div>
          </div>
          <button type="submit">登録</button>
          <button type="submit" className="margin-top">登録</button>
        </form>
      </section>

      <section>
        <h3>登録済みカード一覧</h3>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>日本語名</th>
              <th>英語名</th>
              <th>タイプ</th>
              <th>レアリティ</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {allCards.map((card) => (
              <tr>
                <td>{card.id}</td>
                <td>{card.nameJp}</td>
                <td>{card.nameEn}</td>
                <td>{CARD_TYPES.find(t => t.value === card.type)?.label ?? card.type}</td>
                <td>{RARITIES.find(r => r.value === card.rarity)?.label ?? card.rarity}</td>
                <td>
                  <a href={`/cards/${card.id}/edit`} className="button small border">編集</a>
                  <form action={`/cards/${card.id}/delete`} method="post" style={{ display: "inline", marginLeft: "10px" }}>
                    <button type="submit" className="error small">削除</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
});

// カード登録処理
app.post("/register", async (c) => {
  const body = await c.req.parseBody();

  try {
    await db.insert(cards).values({
      cardKey: body.cardKey as string,
      nameJp: body.nameJp as string,
      nameEn: body.nameEn as string,
      characterColor: body.characterColor as any,
      rarity: body.rarity as any,
      type: body.type as any,
      imageName: (body.imageName as string) || null,
    });
  } catch (e) {
    console.error(e);
    return c.text(`登録エラー: ${e}`);
  }

  return c.redirect("/admin");
});

// カード編集画面
app.get("/cards/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const result = await db.select().from(cards).where(eq(cards.id, id));
  if (result.length === 0) return c.text("Not Found", 404);
  const card = result[0];

  return c.render(
    <div>
      <section>
        <h4>カード編集 (ID: {card.id})</h4>
        <form action={`/cards/${id}/edit`} method="post">
          <div className="grid">
            <div className="field label border s12 m4">
              <input type="text" name="cardKey" value={card.cardKey} required />
              <label>Card Key (ID)</label>
            </div>
            <div className="field label border s12 m4">
              <input type="text" name="nameJp" value={card.nameJp} required />
              <label>日本語名</label>
            </div>
            <div className="field label border s12 m4">
              <input type="text" name="nameEn" value={card.nameEn} required />
              <label>英語名</label>
            </div>
            <div className="field label border s12 m4">
              <select name="characterColor">
                {CHARACTER_COLORS.map((c) => (
                  <option value={c.value} selected={c.value === card.characterColor}>{c.label}</option>
                ))}
              </select>
              <label>キャラクター</label>
            </div>
            <div className="field label border s12 m4">
              <select name="rarity">
                {RARITIES.map((r) => (
                  <option value={r.value} selected={r.value === card.rarity}>{r.label}</option>
                ))}
              </select>
              <label>レアリティ</label>
            </div>
            <div className="field label border s12 m4">
              <select name="type">
                {CARD_TYPES.map((t) => (
                  <option value={t.value} selected={t.value === card.type}>{t.label}</option>
                ))}
              </select>
              <label>タイプ</label>
            </div>
            <div className="field label border s12">
              <input type="text" name="imageName" value={card.imageName || ""} />
              <label>画像ファイル名</label>
            </div>
          </div>
          <button type="submit">更新</button>
          <a href="/admin" className="button border" style={{ marginLeft: "10px" }}>キャンセル</a>
        </form>
      </section>
    </div>
  );
});

// カード更新処理
app.post("/cards/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = await c.req.parseBody();

  try {
    await db.update(cards).set({
      cardKey: body.cardKey as string,
      nameJp: body.nameJp as string,
      nameEn: body.nameEn as string,
      characterColor: body.characterColor as any,
      rarity: body.rarity as any,
      type: body.type as any,
      imageName: (body.imageName as string) || null,
    }).where(eq(cards.id, id));
  } catch (e) {
    console.error(e);
    return c.text(`更新エラー: ${e}`);
  }

  return c.redirect("/admin");
});

// カード削除処理
app.post("/cards/:id/delete", async (c) => {
  const id = parseInt(c.req.param("id"));
  try {
    await db.delete(cards).where(eq(cards.id, id));
  } catch (e) {
    return c.text(`削除エラー: ${e}`);
  }
  return c.redirect("/admin");
});

// --- キーワード管理機能 ---

// キーワード一覧表示 & 登録フォーム
app.get("/keywords", async (c) => {
  const allKeywords = await db.select().from(keywords).orderBy(keywords.id);

  return c.render(
    <div>
      <section>
        <h4>キーワード管理</h4>
        <p><a href="/admin" className="button border">← 管理メニューに戻る</a></p>

        <h5>新規キーワード登録</h5>
        <form action="/keywords" method="post">
          <div className="field label border">
            <input type="text" name="name" required />
            <label>名前</label>
          </div>
          <div className="field label border textarea">
            <textarea name="description"></textarea>
            <label>説明</label>
          </div>
          <button type="submit">登録</button>
        </form>
      </section>

      <section>
        <h3>登録済みキーワード一覧</h3>
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>名前</th>
              <th>説明</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {allKeywords.map((kw) => (
              <tr>
                <td>{kw.id}</td>
                <td>{kw.name}</td>
                <td>{kw.description}</td>
                <td>
                  <a href={`/keywords/${kw.id}/edit`} className="button small border">編集</a>
                  <form action={`/keywords/${kw.id}/delete`} method="post" style={{ display: "inline", marginLeft: "10px" }}>
                    <button type="submit" className="error small">削除</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
});

// キーワード登録処理
app.post("/keywords", async (c) => {
  const body = await c.req.parseBody();
  try {
    await db.insert(keywords).values({
      name: body.name as string,
      description: body.description as string,
    });
  } catch (e) {
    return c.text(`登録エラー: ${e}`);
  }
  return c.redirect("/keywords");
});

// キーワード編集画面
app.get("/keywords/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const result = await db.select().from(keywords).where(eq(keywords.id, id));
  if (result.length === 0) return c.text("Not Found", 404);
  const kw = result[0];

  return c.render(
    <div>
      <section>
        <h4>キーワード編集</h4>
        <form action={`/keywords/${id}/edit`} method="post">
          <div className="field label border">
            <input type="text" name="name" value={kw.name || ""} required />
            <label>名前</label>
          </div>
          <div className="field label border textarea">
            <textarea name="description">{kw.description}</textarea>
            <label>説明</label>
          </div>
          <button type="submit">更新</button>
          <a href="/keywords" className="button border" style={{ marginLeft: "10px" }}>キャンセル</a>
        </form>
      </section>
    </div>
  );
});

// キーワード更新処理
app.post("/keywords/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = await c.req.parseBody();
  try {
    await db.update(keywords)
      .set({
        name: body.name as string,
        description: body.description as string,
      })
      .where(eq(keywords.id, id));
  } catch (e) {
    return c.text(`更新エラー: ${e}`);
  }
  return c.redirect("/keywords");
});

// キーワード削除処理
app.post("/keywords/:id/delete", async (c) => {
  const id = parseInt(c.req.param("id"));
  try {
    await db.delete(keywords).where(eq(keywords.id, id));
  } catch (e) {
    return c.text(`削除エラー: ${e}`);
  }
  return c.redirect("/keywords");
});

// --- カードバリアント (Card Variants) 管理機能 ---

// バリアント一覧
app.get("/card-variants", async (c) => {
  const variants = await db
    .select({
      id: cardVariants.id,
      cardNameJp: cards.nameJp,
      cardNameEn: cards.nameEn,
      isUpgraded: cardVariants.isUpgraded,
      cost: cardVariants.cost,
      description: cardVariants.description,
      damage: cardVariants.damage,
      block: cardVariants.block,
      magicNumber: cardVariants.magicNumber,
    })
    .from(cardVariants)
    .leftJoin(cards, eq(cardVariants.cardId, cards.id))
    .orderBy(desc(cardVariants.id));

  return c.render(
    <div>
      <section>
        <h4>カード性能 (Variants) 一覧</h4>
        <p><a href="/admin" className="button border">← 管理メニューに戻る</a></p>
        <p><a href="/card-variants/new" className="button">新規バリアント登録</a></p>
        
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>カード名</th>
              <th>状態</th>
              <th>コスト</th>
              <th>数値 (D/B/M)</th>
              <th>テキスト</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {variants.map((v) => (
              <tr>
                <td>{v.id}</td>
                <td>{v.cardNameJp} <small>({v.cardNameEn})</small></td>
                <td>{v.isUpgraded ? "UG済" : "通常"}</td>
                <td>{v.cost}</td>
                <td>{v.damage ?? '-'} / {v.block ?? '-'} / {v.magicNumber ?? '-'}</td>
                <td>{formatText(v.description)}</td>
                <td>
                  <a href={`/card-variants/${v.id}/edit`} className="button small border">編集</a>
                  <form action={`/card-variants/${v.id}/delete`} method="post" style={{ display: "inline", marginLeft: "10px" }}>
                    <button type="submit" className="error small">削除</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
});

// バリアント新規登録フォーム
app.get("/card-variants/new", async (c) => {
  const allCards = await db.select().from(cards).orderBy(cards.id);
  return c.render(
    <div>
      <section>
        <h4>新規バリアント登録</h4>
        <form action="/card-variants" method="post">
          <div className="grid">
            <div className="field label border s12">
              <select name="cardId" required>
                <option value="">選択してください</option>
                {allCards.map(card => <option value={card.id}>{card.nameJp} ({card.nameEn})</option>)}
              </select>
              <label>対象カード</label>
            </div>
            <div className="field middle s12">
              <label className="checkbox">
                <input type="checkbox" name="isUpgraded" />
                <span>アップグレード済み (UG)</span>
              </label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="cost" value="1" required />
              <label>コスト</label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="damage" />
              <label>ダメージ</label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="block" />
              <label>ブロック</label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="magicNumber" />
              <label>マジックナンバー</label>
            </div>
            <div className="field label border textarea s12">
              <textarea name="description" required></textarea>
              <label>効果テキスト</label>
            </div>
          </div>
          <button type="submit">登録</button>
        </form>
      </section>
    </div>
  );
});

// バリアント登録処理
app.post("/card-variants", async (c) => {
  const body = await c.req.parseBody();
  await db.insert(cardVariants).values({
    cardId: parseInt(body.cardId as string),
    isUpgraded: body.isUpgraded === 'on',
    cost: parseInt(body.cost as string),
    description: body.description as string,
    damage: body.damage ? parseInt(body.damage as string) : null,
    block: body.block ? parseInt(body.block as string) : null,
    magicNumber: body.magicNumber ? parseInt(body.magicNumber as string) : null,
  });
  return c.redirect("/card-variants");
});

// バリアント編集フォーム
app.get("/card-variants/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const [variant] = await db.select().from(cardVariants).where(eq(cardVariants.id, id));
  const allCards = await db.select().from(cards).orderBy(cards.id);
  if (!variant) return c.text("Not Found", 404);

  return c.render(
    <div>
      <section>
        <h4>バリアント編集 (ID: {variant.id})</h4>
        <form action={`/card-variants/${id}/edit`} method="post">
          <div className="grid">
            <div className="field label border s12">
              <select name="cardId" required>
                {allCards.map(card => <option value={card.id} selected={card.id === variant.cardId}>{card.nameJp} ({card.nameEn})</option>)}
              </select>
              <label>対象カード</label>
            </div>
            <div className="field middle s12">
              <label className="checkbox">
                <input type="checkbox" name="isUpgraded" checked={variant.isUpgraded} />
                <span>アップグレード済み (UG)</span>
              </label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="cost" value={variant.cost} required />
              <label>コスト</label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="damage" value={variant.damage || ""} />
              <label>ダメージ</label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="block" value={variant.block || ""} />
              <label>ブロック</label>
            </div>
            <div className="field label border s12 m3">
              <input type="number" name="magicNumber" value={variant.magicNumber || ""} />
              <label>マジックナンバー</label>
            </div>
            <div className="field label border textarea s12">
              <textarea name="description" required>{variant.description}</textarea>
              <label>効果テキスト</label>
            </div>
          </div>
          <button type="submit">更新</button>
          <a href="/card-variants" className="button border" style={{ marginLeft: "10px" }}>キャンセル</a>
        </form>
      </section>
    </div>
  );
});

// バリアント更新処理
app.post("/card-variants/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const body = await c.req.parseBody();
  await db.update(cardVariants).set({
    cardId: parseInt(body.cardId as string),
    isUpgraded: body.isUpgraded === 'on',
    cost: parseInt(body.cost as string),
    description: body.description as string,
    damage: body.damage ? parseInt(body.damage as string) : null,
    block: body.block ? parseInt(body.block as string) : null,
    magicNumber: body.magicNumber ? parseInt(body.magicNumber as string) : null,
  }).where(eq(cardVariants.id, id));
  return c.redirect("/card-variants");
});

// バリアント削除処理
app.post("/card-variants/:id/delete", async (c) => {
  const id = parseInt(c.req.param("id"));
  await db.delete(cardVariants).where(eq(cardVariants.id, id));
  return c.redirect("/card-variants");
});

// --- 以下、外部連携用のJSON API (残しておく) ---

// カード一覧を取得するAPI (JSON)
app.get("/cards", async (c) => {
  const result = await db.select().from(cards);
  return c.json(result);
});

const port = 3000;
console.log(`Server is running on port ${port}`);

serve({
  fetch: app.fetch,
  port,
});