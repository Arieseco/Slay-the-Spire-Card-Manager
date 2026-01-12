import { Hono } from "hono";
import { db } from "../db";
import { cards, cardVariants } from "../db/schema";
import { CHARACTER_COLORS, RARITIES } from "../db/constants";
import { formatText } from "../db/utils";

const app = new Hono();

// トップページ: 閲覧用カード一覧 (フィルタリング機能付き)
app.get("/", async (c) => {
  const allCards = await db.select({
    id: cards.id,
    nameJp: cards.nameJp,
    nameEn: cards.nameEn,
    characterColor: cards.characterColor,
    rarity: cards.rarity,
    type: cards.type,
    cardKey: cards.cardKey,
  }).from(cards).orderBy(cards.id);
  // 全バリアントを取得 (通常版とUG版の両方)
  const allVariants = await db.select({
    id: cardVariants.id,
    cardId: cardVariants.cardId,
    isUpgraded: cardVariants.isUpgraded,
    cost: cardVariants.cost,
    description: cardVariants.description,
    damage: cardVariants.damage,
    block: cardVariants.block,
    magicNumber: cardVariants.magicNumber,
  }).from(cardVariants);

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
                  <label key={c.value} style={{ marginRight: "10px", display: "inline-block" }}>
                    <input type="checkbox" name="char" value={c.value} onchange="filterCards()" /> <span>{c.label}</span>
                  </label>
                ))}
              </div>
              <div>
                <strong>レアリティ: </strong>
                {RARITIES.map(r => (
                  <label key={r.value} style={{ marginRight: "10px", display: "inline-block" }}>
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
            
            document.querySelectorAll('.card-row').forEach(row => {
              const char = row.dataset.char;
              const rarity = row.dataset.rarity;
              const isUpgradedRow = row.dataset.upgraded === 'true';
              
              const charMatch = chars.length === 0 || chars.includes(char);
              const rarityMatch = rarities.length === 0 || rarities.includes(rarity);
              
              if (isUpgradedRow) {
                row.style.display = charMatch && rarityMatch && showUpgraded ? '' : 'none';
              } else {
                row.style.display = charMatch && rarityMatch ? '' : 'none';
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
            {allCards.flatMap((card) => {
              const normal = allVariants.find(v => v.cardId === card.id && !v.isUpgraded);
              const upgraded = allVariants.find(v => v.cardId === card.id && v.isUpgraded);

              const renderRow = (variant: typeof normal, isUpgraded: boolean) => (
                <tr key={`${card.id}-${isUpgraded ? 'ug' : 'normal'}`} className="card-row" data-char={card.characterColor} data-rarity={card.rarity} data-upgraded={isUpgraded.toString()} style={isUpgraded ? { display: "none" } : {}}>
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

              const rows = [renderRow(normal, false)];
              if (upgraded) {
                rows.push(renderRow(upgraded, true));
              }
              return rows;
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
});

export default app;