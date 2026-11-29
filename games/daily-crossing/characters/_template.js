// 新角色範本（這個檔案不會被載入）。複製後改名為 characters/<角色id>.js，
// 再到 index.html 的 game.js 之前加上對應的 <script> 即可。
window.DailyCrossingCharacters.register({
  id: "my-character",          // 唯一識別碼，會存在玩家的本機存檔裡，上線後不要再改
  name: "角色名稱",
  emoji: "🐾",                  // 圖鑑與大廳按鈕顯示用；沒有 draw 時，遊戲內也用它當外觀
  description: "一句話介紹這個角色。",

  // 選填：自訂遊戲內的外觀。不寫就用 emoji。
  //   ctx：畫布；x、y：角色腳底的畫面座標；s：每 1 個世界單位等於幾個像素；
  //   hop：跳躍高度（0～0.55）；t：目前時間（毫秒）。
  // draw(ctx, { x, y, s, hop, t }) {
  //   ctx.fillStyle = "#e8643c";
  //   ctx.fillRect(x - s * 0.25, y - s * 0.6, s * 0.5, s * 0.6);
  // }
});
