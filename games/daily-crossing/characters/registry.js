// 角色註冊中心：game.js 會讀取這裡登記的角色，依登記順序顯示在角色圖鑑與大廳的角色按鈕。
// 新增角色的步驟：
//   1. 複製 _template.js，改名成 characters/<角色id>.js 並填好資料。
//   （選填）加上 category: "animal" | "people" | "food" | "plant" | "vehicle" | "sports" | "fantasy" | "scifi"，決定角色在圖鑑的分類。
//   2. 在 index.html 的 game.js 之前加上 <script src="characters/<角色id>.js" defer></script>。
// 沒有自訂 draw 的角色，遊戲內會用 emoji 當作外觀。
(() => {
  "use strict";

  const list = [];

  // 圖鑑分類：依這裡的順序顯示。角色以 category 欄位指定分類 id；沒填或不在清單內的會歸到「其他」。
  const categories = [
    { id: "animal", name: "動物", icon: "🐾" },
    { id: "people", name: "人物", icon: "🧑" },
    { id: "food", name: "美食", icon: "🍔" },
    { id: "plant", name: "植物", icon: "🌱" },
    { id: "vehicle", name: "載具", icon: "🚗" },
    { id: "sports", name: "運動", icon: "⚽" },
    { id: "fantasy", name: "奇幻", icon: "✨" },
    { id: "scifi", name: "科幻", icon: "🛸" },
    { id: "other", name: "其他", icon: "⭐" }
  ];

  window.DailyCrossingCharacters = {
    list,
    categories,
    register(definition) {
      if (!definition || typeof definition.id !== "string" || typeof definition.name !== "string") {
        return;
      }
      const character = Object.assign({ emoji: "❓", description: "", builtin: false }, definition);
      const index = list.findIndex(item => item.id === character.id);
      if (index >= 0) {
        list[index] = character;
      } else {
        list.push(character);
      }
    }
  };
})();
