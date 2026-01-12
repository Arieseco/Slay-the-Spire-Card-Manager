import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { cards } from "../db/schema";
import { CARD_TYPES, CHARACTER_COLORS, RARITIES } from "../db/constants";

const app = new Hono();

// 管理用トップページ
app.get("/admin", async (c) => {
  const allCards = await db.select({
    id: cards.id,
    cardKey: cards.cardKey,
    nameJp: cards.nameJp,
    nameEn: cards.nameEn,
    characterColor: cards.characterColor,
    rarity: cards.rarity,
    type: cards.type,
  }).from(cards).orderBy(cards.id);
  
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
                {CHARACTER_COLORS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
              <label>キャラクター</label>
            </div>
            <div className="field label border s12 m4">
              <select name="rarity">
                {RARITIES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
              <label>レアリティ</label>
            </div>
            <div className="field label border s12 m4">
              <select name="type">
                {CARD_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
              <label>タイプ</label>
            </div>
          </div>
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
              <tr key={card.id}>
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
  const result = await db.select({
    id: cards.id,
    cardKey: cards.cardKey,
    nameJp: cards.nameJp,
    nameEn: cards.nameEn,
    characterColor: cards.characterColor,
    rarity: cards.rarity,
    type: cards.type,
  }).from(cards).where(eq(cards.id, id));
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
                  <option key={c.value} value={c.value} selected={c.value === card.characterColor}>{c.label}</option>
                ))}
              </select>
              <label>キャラクター</label>
            </div>
            <div className="field label border s12 m4">
              <select name="rarity">
                {RARITIES.map((r) => (
                  <option key={r.value} value={r.value} selected={r.value === card.rarity}>{r.label}</option>
                ))}
              </select>
              <label>レアリティ</label>
            </div>
            <div className="field label border s12 m4">
              <select name="type">
                {CARD_TYPES.map((t) => (
                  <option key={t.value} value={t.value} selected={t.value === card.type}>{t.label}</option>
                ))}
              </select>
              <label>タイプ</label>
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

// カード一覧を取得するAPI (JSON)
app.get("/cards", async (c) => {
  const result = await db.select({
    id: cards.id,
    cardKey: cards.cardKey,
    nameJp: cards.nameJp,
    nameEn: cards.nameEn,
    characterColor: cards.characterColor,
    rarity: cards.rarity,
    type: cards.type,
  }).from(cards);
  return c.json(result);
});

export default app;