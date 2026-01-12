import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { db } from "../db";
import { keywords } from "../db/schema";

const app = new Hono();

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
              <tr key={kw.id}>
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

export default app;