import { Hono } from "hono";
import { desc, eq } from "drizzle-orm";
import { db } from "../db";
import { cards, cardVariants } from "../db/schema";
import { formatText } from "../db/utils";

const app = new Hono();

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
              <tr key={v.id}>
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
  const allCards = await db.select({
    id: cards.id,
    nameJp: cards.nameJp,
    nameEn: cards.nameEn,
  }).from(cards).orderBy(cards.id);
  return c.render(
    <div>
      <section>
        <h4>新規バリアント登録</h4>
        <form action="/card-variants" method="post">
          <div className="grid">
            <div className="field label border s12">
              <select name="cardId" required>
                <option value="">選択してください</option>
                {allCards.map(card => <option key={card.id} value={card.id}>{card.nameJp} ({card.nameEn})</option>)}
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
            <div className="field label border s12">
              <input type="text" name="imageName" />
              <label>画像ファイル名</label>
            </div>
            <div className="field label border textarea s12">
              <textarea name="description" required></textarea>
              <label>効果テキスト</label>
            </div>
          </div>
          <button type="submit" className="margin-top">登録</button>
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
    imageName: (body.imageName as string) || null,
  });
  return c.redirect("/card-variants");
});

// バリアント編集フォーム
app.get("/card-variants/:id/edit", async (c) => {
  const id = parseInt(c.req.param("id"));
  const [variant] = await db.select({
    id: cardVariants.id,
    cardId: cardVariants.cardId,
    isUpgraded: cardVariants.isUpgraded,
    cost: cardVariants.cost,
    description: cardVariants.description,
    damage: cardVariants.damage,
    block: cardVariants.block,
    magicNumber: cardVariants.magicNumber,
    imageName: cardVariants.imageName,
  }).from(cardVariants).where(eq(cardVariants.id, id));
  const allCards = await db.select({
    id: cards.id,
    nameJp: cards.nameJp,
    nameEn: cards.nameEn,
  }).from(cards).orderBy(cards.id);
  if (!variant) return c.text("Not Found", 404);

  return c.render(
    <div>
      <section>
        <h4>バリアント編集 (ID: {variant.id})</h4>
        <form action={`/card-variants/${id}/edit`} method="post">
          <div className="grid">
            <div className="field label border s12">
              <select name="cardId" required>
                {allCards.map(card => <option key={card.id} value={card.id} selected={card.id === variant.cardId}>{card.nameJp} ({card.nameEn})</option>)}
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
            <div className="field label border s12">
              <input type="text" name="imageName" value={variant.imageName || ""} />
              <label>画像ファイル名</label>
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
    imageName: (body.imageName as string) || null,
  }).where(eq(cardVariants.id, id));
  return c.redirect("/card-variants");
});

// バリアント削除処理
app.post("/card-variants/:id/delete", async (c) => {
  const id = parseInt(c.req.param("id"));
  await db.delete(cardVariants).where(eq(cardVariants.id, id));
  return c.redirect("/card-variants");
});

export default app;