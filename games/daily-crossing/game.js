(() => {
  "use strict";

  // 設定常數
  const GAME_ID = "daily-crossing";
  const STORAGE_KEY = "dailyCrossing.v1";
  const DEFAULT_NICKNAME = "旅人";
  const MODES = {
    random: { name: "隨機天氣", icon: "🎲", description: "日夜晴雨隨時間自然變化。" },
    day: { name: "日間", icon: "☀️", description: "明亮的白天，看清每一條路。" },
    night: { name: "深夜", icon: "🌙", description: "在夜色之中，靠燈光辨認方向。" },
    rain: { name: "下雨", icon: "🌧️", description: "雨絲落下，路面濕漉漉的。" },
    snow: { name: "下雪", icon: "❄️", description: "雪花紛飛，一片靜謐。" },
    wind: { name: "起風", icon: "🍃", description: "風吹葉落，景物隨風搖擺。" }
  };
  const THEMES = {
    random: { name: "全部隨機" },
    classic: { name: "經典" },
    polar: { name: "南北極" },
    desert: { name: "沙漠" },
    city: { name: "都市" },
    island: { name: "海島" },
    japan: { name: "和風" },
    jungle: { name: "叢林" },
    volcano: { name: "火山" },
    jurassic: { name: "侏羅紀" },
    halloween: { name: "萬聖夜" },
    xmas: { name: "聖誕" }
  };
  const THEME_ICONS = { random: "🎲", classic: "🌳", polar: "🐧", desert: "🏜️", city: "🏙️", island: "🏝️", japan: "⛩️", jungle: "🦛", jurassic: "🦖", volcano: "🌋", halloween: "🎃", xmas: "🎄" };
  const RANDOM_THEME_IDS = ["classic", "polar", "desert", "city", "island", "japan", "jungle", "volcano", "jurassic", "halloween", "xmas"];
  // 新主題共用的設定：地面／道路／水面顏色、漂流物、散步的動物、天空顏色。
  const NEW_THEMES = { jungle: 1, volcano: 1, jurassic: 1, halloween: 1, xmas: 1 };
  const GROUND_TOP = {
    jungle: ["#4f9d4a", "#489444", "#2f6b33"],
    volcano: ["#4a4244", "#443c3e", "#2a2325"],
    jurassic: ["#5f9a3c", "#58903a", "#36612b"],
    halloween: ["#5d5080", "#564a78", "#372e52"],
    xmas: ["#fbfdff", "#f0f6fb", "#c4d3e0"]
  };
  const ROAD_TOP = { jungle: "#86694a", volcano: "#3a3436", jurassic: "#8c6b46", halloween: "#3d3750", xmas: "#7d8998" };
  const ROAD_DASH = { jungle: "rgba(240,224,170,.8)", volcano: "rgba(255,150,70,.85)", jurassic: "rgba(236,208,150,.5)", halloween: "rgba(255,170,60,.85)" };
  const WATER_TOP = {
    jungle: ["#3f8f6c", "#43956f"],
    volcano: ["#e8541c", "#f26a22"],
    jurassic: ["#2f7f86", "#34878e"],
    halloween: ["#4d3b66", "#55426f"],
    xmas: ["#6cb4d8", "#74bbdc"]
  };
  const THEME_PLATFORMS = {
    jungle: [["trunk", 2.4], ["lily", 1.6], ["trunk", 2.8], ["lily", 1.9]],
    volcano: [["obsidian", 1.8], ["obsidian", 2.2]],
    jurassic: [["trunk", 2.6], ["lily", 2.0], ["trunk", 3.0], ["lily", 1.8]],
    halloween: [["coffin", 2.2], ["pumpkin", 1.8], ["coffin", 2.5]],
    xmas: [["sleigh", 2.4], ["ice", 1.8], ["sleigh", 2.8]]
  };
  // 固定踏腳石每排的數量上限（石頭、荷葉、浮冰等）。
  const STILL_PER_ROW = 2;
  // 固定不動的踏腳石：水面、岩漿上不會漂移的荷葉與石頭（整排固定，格與格之間留有小縫隙）。
  const STILL_PLATFORMS = {
    classic: [["lily", 1.6], ["rock", 1.5]],
    polar: [["ice", 1.8], ["rock", 1.5]],
    island: [["rock", 1.5], ["rock", 1.8]],
    japan: [["rock", 1.6], ["lily", 1.6]],
    jungle: [["lily", 1.7], ["rock", 1.5]],
    volcano: [["obsidian", 1.6], ["obsidian", 1.9]],
    jurassic: [["lily", 1.8], ["rock", 1.6], ["fossil", 1.7]],
    halloween: [["rock", 1.5], ["pumpkin", 1.5]],
    xmas: [["ice", 1.8], ["rock", 1.5]]
  };
  const THEME_WALKERS = {
    jungle: ["hippo", "croc", "monkey", "monkey", "croc"],
    jurassic: ["compy", "compy", "ptero", "compy"],
    halloween: ["ghost", "bat", "ghost", "bat"],
    xmas: ["reindeer", "reindeer"]
  };
  const SKY_COLORS = {
    base: ["#a7d7ea", "#dff1ec"],
    jungle: ["#86cfae", "#dff2cf"],
    volcano: ["#4a2a30", "#e58b4b"],
    jurassic: ["#8ccbb0", "#f6e2a6"],
    halloween: ["#241d4a", "#7b4b84"],
    xmas: ["#a9c9ea", "#f3f7fb"]
  };
  const LAVA_END = {
    water: {
      icon: "🌋",
      label: "掉進岩漿",
      subtitle: "岩漿河上只能踩黑曜石，跳之前先看清楚位置。"
    },
    drift: {
      icon: "🌋",
      label: "被黑曜石帶出邊界",
      subtitle: "黑曜石會一直漂移，記得趕在被帶出畫面前往前跳。"
    }
  };
  // 依主題顯示落水／被帶出邊界的結束內容（火山是岩漿、南北極是冰海、叢林是沼澤……）。
  const THEME_WATER_END = {
    classic: {
      water: { icon: "🌊", label: "掉進河裡", subtitle: "河面上要踩在漂流木或荷葉上，跳之前先看清楚位置。" },
      drift: { icon: "🪵", label: "被漂流木帶出邊界", subtitle: "漂流木會一直漂，記得趕在被帶出畫面前往前跳。" }
    },
    polar: {
      water: { icon: "🧊", label: "掉進冰冷的海裡", subtitle: "海面只能踩浮冰和船隻，掉下去可是冰冷刺骨！" },
      drift: { icon: "🧊", label: "被浮冰帶出邊界", subtitle: "浮冰和船會一直漂移，記得趕在被帶出畫面前往前跳。" }
    },
    desert: {
      water: { icon: "🏜️", label: "掉進綠洲水池", subtitle: "綠洲的水面要踩在木頭或石頭上，跳之前先看清楚。" },
      drift: { icon: "🪵", label: "被漂流物帶出邊界", subtitle: "水面上的東西會一直移動，記得趕在被帶出畫面前往前跳。" }
    },
    city: {
      water: { icon: "🌉", label: "掉進運河裡", subtitle: "運河上要踩在船隻或浮板上，跳之前先看清楚位置。" },
      drift: { icon: "🚤", label: "被船帶出邊界", subtitle: "船會一直往前開，記得趕在被帶出畫面前往前跳。" }
    },
    island: {
      water: { icon: "🏝️", label: "掉進海裡", subtitle: "海面上要踩獨木舟、香蕉船或石頭，跳之前先看清楚。" },
      drift: { icon: "🛶", label: "被獨木舟帶出邊界", subtitle: "海上的船會一直漂，記得趕在被帶出畫面前往前跳。" }
    },
    japan: {
      water: { icon: "⛩️", label: "掉進池塘裡", subtitle: "池塘上要踩屋形船、荷葉或石頭，跳之前先看清楚位置。" },
      drift: { icon: "⛵", label: "被屋形船帶出邊界", subtitle: "屋形船會慢慢漂走，記得趕在被帶出畫面前往前跳。" }
    },
    jungle: {
      water: { icon: "🐊", label: "掉進叢林沼澤", subtitle: "沼澤裡有鱷魚和河馬！只能踩睡蓮葉和石頭。" },
      drift: { icon: "🍃", label: "被漂流物帶出邊界", subtitle: "河面上的東西會一直漂，記得趕在被帶出畫面前往前跳。" }
    },
    jurassic: {
      water: { icon: "🦕", label: "掉進史前沼澤", subtitle: "沼澤裡只能踩荷葉、石頭和化石，跳之前先看清楚。" },
      drift: { icon: "🦴", label: "被漂流物帶出邊界", subtitle: "沼澤上的東西會一直漂，記得趕在被帶出畫面前往前跳。" }
    },
    volcano: {
      water: { icon: "🌋", label: "掉進岩漿", subtitle: "岩漿河上只能踩黑曜石，跳之前先看清楚位置。" },
      drift: { icon: "🌋", label: "被黑曜石帶出邊界", subtitle: "黑曜石會一直漂移，記得趕在被帶出畫面前往前跳。" }
    },
    halloween: {
      water: { icon: "👻", label: "掉進詭異的沼澤", subtitle: "紫色的水裡不知道藏著什麼，只能踩棺材和南瓜！" },
      drift: { icon: "⚰️", label: "被棺材帶出邊界", subtitle: "棺材會一直漂走，記得趕在被帶出畫面前往前跳。" }
    },
    xmas: {
      water: { icon: "❄️", label: "掉進冰冷的河裡", subtitle: "冰河上要踩雪橇、浮冰或石頭，掉下去會凍僵的！" },
      drift: { icon: "🛷", label: "被雪橇帶出邊界", subtitle: "雪橇和浮冰會一直滑動，記得趕在被帶出畫面前往前跳。" }
    }
  };
  let fxT = 0; // 場景動畫用的時間（毫秒），每次繪製時更新。
  let fxWind = 0.3; // 目前風力（0.3 微風 ～ 1 大風），由天氣系統更新。

  // 夜間燈光：畫場景時先登記光源，等夜色濾鏡畫完後再用「加亮」混合疊上去，
  // 這樣路燈、車燈、船燈在深夜裡才會真的發亮。
  const nightLights = [];
  function lightsOn() {
    return !!(game.weather && game.weather.night > 0.04);
  }
  // 圓形光暈；pool 為 true 時壓扁成貼地的光圈（照在路面、水面上）。
  function addLight(wx, wy, wz, radius, rgb, alpha, opt) {
    if (!lightsOn()) {
      return;
    }
    const p = project(wx, wy, wz);
    const r = radius * p.s;
    if (p.x < -r || p.x > game.width + r || p.y < -r || p.y > game.height + r) {
      return;
    }
    const o = opt || {};
    const flick = o.flick ? 0.88 + 0.12 * Math.sin(fxT * 0.009 + o.flick * 12.9) : 1;
    nightLights.push({ t: 0, x: p.x, y: p.y, r, c: rgb, a: alpha * flick, pool: !!o.pool });
  }
  // 亮起來的窗戶、招牌：直接貼在牆面上的發光矩形。
  function addRectLight(wx0, wx1, wy0, wy1, wz, rgb, alpha) {
    if (!lightsOn()) {
      return;
    }
    const a = project(wx0, wy1, wz);
    const b = project(wx1, wy0, wz);
    if (b.x < 0 || a.x > game.width || b.y < 0 || a.y > game.height) {
      return;
    }
    nightLights.push({ t: 2, x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y, c: rgb, a: alpha });
  }
  // 車頭燈的光束：從車頭沿行進方向照在地面上，越遠越寬越淡。
  function addBeam(x, y, z, dir, len, w0, w1, rgb, alpha) {
    if (!lightsOn()) {
      return;
    }
    const x2 = x + dir * len;
    const pts = [project(x, y, z - w0), project(x2, y, z - w1), project(x2, y, z + w1), project(x, y, z + w0)];
    const minX = Math.min(pts[0].x, pts[1].x);
    const maxX = Math.max(pts[0].x, pts[1].x);
    if (maxX < 0 || minX > game.width) {
      return;
    }
    nightLights.push({ t: 1, pts, c: rgb, a: alpha });
  }
  function addVehicleLights(car, row, top) {
    if (!lightsOn()) {
      return;
    }
    const z = row.z;
    const d = car.direction;
    let front;
    let back = null;
    let y = top + 0.24;
    let len = 2.4;
    let wide = 0.55;
    let glow = 0.55;
    if (car.kind === "train") {
      const h = car.len * 0.33;
      front = d > 0 ? car.x + h + 0.55 : car.x - h - 0.55;
      y = top + 0.4;
      len = 5.5;
      wide = 0.9;
      glow = 0.9;
    } else if (car.kind === "bike") {
      front = car.x + d * 0.46;
      back = car.x - d * 0.46;
      y = top + 0.4;
      len = 1.5;
      wide = 0.35;
      glow = 0.35;
    } else if (car.kind === "raptor" || car.kind === "trex" || car.kind === "trike") {
      return;
    } else {
      front = car.x + d * (car.len / 2);
      back = car.x - d * (car.len / 2);
      len = car.kind === "sport" ? 3 : 2.4;
    }
    addBeam(front, top + 0.012, z, d, len, 0.16, wide, "255,236,170", 0.55);
    addLight(front, y, z - 0.22, glow, "255,240,190", 0.9);
    if (back !== null) {
      addLight(back, y, z - 0.22, 0.34, "255,60,50", 0.75);
    }
  }
  // 河上漂流物的燈：船隻掛提燈，屋形船點紅燈籠，其他漂流物只有淡淡的微光，夜裡才看得清楚。
  function drawPlatformLight(ctx, platform, row, top) {
    const z = row.z;
    const d = platform.direction;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const kind = platform.kind;
    const lantern = (lx, base) => {
      drawBox(ctx, lx - 0.02, lx + 0.02, top + base, top + base + 0.34, z - 0.02, z + 0.02, "#3d4650");
      drawBox(ctx, lx - 0.08, lx + 0.08, top + base + 0.34, top + base + 0.5, z - 0.08, z + 0.08, "#ffe9a0", { top: "#fff8d0", side: "#e8c870" });
      addLight(lx, top + base + 0.42, z - 0.05, 0.8, "255,214,120", 0.6);
    };
    if (kind === "boat") {
      lantern(d > 0 ? x1 - 0.1 : x0 + 0.1, 0.28);
    } else if (kind === "canoe") {
      lantern(d > 0 ? x1 - 0.35 : x0 + 0.35, 0.3);
    } else if (kind === "banana") {
      lantern(d > 0 ? x1 - 0.1 : x0 + 0.1, 0.38);
    }
  }
  function drawNightLights(ctx) {
    const n = game.weather ? game.weather.night : 0;
    if (n < 0.04 || !nightLights.length) {
      nightLights.length = 0;
      return;
    }
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const L of nightLights) {
      const a = Math.min(1, L.a * n);
      if (L.t === 1) {
        const p = L.pts;
        const g = ctx.createLinearGradient((p[0].x + p[3].x) / 2, (p[0].y + p[3].y) / 2, (p[1].x + p[2].x) / 2, (p[1].y + p[2].y) / 2);
        g.addColorStop(0, `rgba(${L.c},${a})`);
        g.addColorStop(1, `rgba(${L.c},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < 4; i += 1) {
          ctx.lineTo(p[i].x, p[i].y);
        }
        ctx.closePath();
        ctx.fill();
      } else if (L.t === 2) {
        ctx.fillStyle = `rgba(${L.c},${a})`;
        ctx.fillRect(L.x, L.y, L.w, L.h);
      } else {
        ctx.save();
        ctx.translate(L.x, L.y);
        if (L.pool) {
          ctx.scale(1, 0.5);
        }
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, L.r);
        g.addColorStop(0, `rgba(${L.c},${a})`);
        g.addColorStop(0.35, `rgba(${L.c},${a * 0.35})`);
        g.addColorStop(1, `rgba(${L.c},0)`);
        ctx.fillStyle = g;
        ctx.fillRect(-L.r, -L.r, L.r * 2, L.r * 2);
        ctx.restore();
      }
    }
    ctx.restore();
    nightLights.length = 0;
  }

  // 風的搖晃：回傳「高度 h 處」往下風處偏移的量。越高晃得越多，
  // 相位會隨高度與位置錯開，看起來像風從樹梢一層層吹過去。
  function windSway(phaseX, h) {
    if (h <= 0) {
      return 0;
    }
    const w = fxWind;
    const gust = 0.75 + 0.25 * Math.sin(fxT * 0.0007 + phaseX * 0.3);
    const wave = Math.sin(fxT * 0.0024 + phaseX * 0.9 - h * 1.1) + 0.4 * Math.sin(fxT * 0.0061 + phaseX * 1.7 - h * 2);
    return (0.5 * w * gust + 0.35 * w * wave) * 0.16 * Math.pow(h, 1.15);
  }
  const isPolar = theme => theme === "polar";
  // 遊戲結束後，先停留這麼久（毫秒）讓玩家看清楚結果，再跳出結算視窗。
  const GAME_OVER_DELAY = 750;
  // 掉進水裡時，多留一點時間讓水花播完才跳出結算視窗。
  function overDelay() {
    return game.endReason === "water" || game.endReason === "drift" ? 1000 : GAME_OVER_DELAY;
  }
  function isDrowning() {
    return game.over && (game.endReason === "water" || game.endReason === "drift");
  }
  const END_REASONS = {
    car: {
      icon: "🚗",
      label: "被車撞到",
      subtitle: "前方車流太快了！看準車子之間的空檔再往前跳。"
    },
    water: {
      icon: "🌊",
      label: "掉進水裡",
      subtitle: "水面上一定要踩在漂流木、浮冰或船隻上，跳之前先看清楚位置。"
    },
    drift: {
      icon: "🪵",
      label: "被漂流物帶出邊界",
      subtitle: "漂流木、浮冰和船都會一直移動，記得趕在被帶出畫面前往前跳。"
    },
    slow: {
      icon: "⏱️",
      label: "停太久被畫面追上",
      subtitle: "畫面會不停往前，記得持續往前跳，不要停太久！"
    }
  };
  // 撞到的不是一般車子時，結束原因依對象顯示（恐龍、火車、公車……）。
  const CAR_END = {
    raptor: { icon: "🦖", label: "被迅猛龍撞到", subtitle: "迅猛龍跑得又快又突然，看準牠經過之後再往前跳。" },
    trex: { icon: "🦖", label: "被暴龍撞到", subtitle: "暴龍的步伐很大，離牠遠一點再過馬路。" },
    trike: { icon: "🦕", label: "被三角龍撞到", subtitle: "三角龍雖然慢，但體型很大，別擋在牠前面。" },
    train: { icon: "🚆", label: "被火車撞到", subtitle: "聽到鳴笛聲就要小心，等火車通過再穿越鐵軌。" },
    bike: { icon: "🚲", label: "被腳踏車撞到", subtitle: "腳踏車又小又快，跳之前多看一眼兩側。" },
    bus: { icon: "🚌", label: "被公車撞到", subtitle: "公車又長又大，記得等整輛車通過再往前跳。" },
    truck: { icon: "🚚", label: "被卡車撞到", subtitle: "卡車車身很長，等整輛車通過再往前跳。" }
  };
  // 角色資料放在 characters/ 資料夾，由各檔案登記到 window.DailyCrossingCharacters；
  // 萬一資料夾沒載入，至少保留預設的小雞，遊戲才不會壞掉。
  const CHARACTERS = window.DailyCrossingCharacters && window.DailyCrossingCharacters.list.length
    ? window.DailyCrossingCharacters.list
    : [{ id: "chick", name: "小雞", emoji: "🐥", description: "勇敢又好奇的新手夥伴。", builtin: true }];
  const MISSIONS = [
    {
      id: "welcome",
      title: "每日簽到",
      description: "來到大廳，準備開始今天的冒險。",
      icon: "☀️",
      progressKey: "welcome"
    },
    {
      id: "catalog",
      title: "認識新夥伴",
      description: "前往角色圖鑑看看有哪些可愛夥伴。",
      icon: "🐾",
      progressKey: "catalog"
    },
    {
      id: "nickname",
      title: "建立冒險者名片",
      description: "設定一個專屬於你的玩家暱稱。",
      icon: "🪪",
      progressKey: "nickname"
    }
  ];
  const MISSION_PROGRESSORS = {
    welcome: () => ({ current: 1, total: 1 }),
    catalog: () => ({ current: state.viewedCharacters ? 1 : 0, total: 1 }),
    nickname: () => ({ current: state.nickname !== DEFAULT_NICKNAME ? 1 : 0, total: 1 })
  };
  const VIEW_IDS = ["home", "modes", "characters", "missions", "ranking", "settings", "game"];
  // MiniHub SDK 由 index.html 在本檔之前載入；獨立執行時允許 SDK 不存在。

  // DOM
  const $ = id => document.getElementById(id);
  const elements = {
    views: VIEW_IDS.map(id => $("view-" + id)),
    navItems: Array.from(document.querySelectorAll(".nav-item")),
    characterGrid: $("character-grid"),
    missionList: $("mission-list"),
    modeGrid: $("mode-grid"),
    pauseOverlay: $("pause-overlay"),
    toast: $("toast"),
    soundButton: $("sound-button"),
    soundIcon: $("sound-icon"),
    sfxToggle: $("sfx-toggle"),
    nicknameInput: $("nickname-input"),
    gameCanvas: $("game-canvas"),
    gameChickSprite: $("game-chick-sprite"),
    themeGrid: $("theme-grid"),
    lobbyCanvas: $("lobby-canvas"),
    edgeLeft: $("edge-left"),
    edgeRight: $("edge-right"),
    resultOverlay: $("result-overlay"),
    pauseButton: $("pause-button")
  };
  const mainContext = elements.gameCanvas ? elements.gameCanvas.getContext("2d") : null;
  const lobbyContext = elements.lobbyCanvas ? elements.lobbyCanvas.getContext("2d") : null;
  // 大廳示範與正式遊戲共用同一套 3D 繪製程式；繪製時暫時切換 game / gameContext。
  let gameContext = mainContext;

  // 角色解鎖：除了預設的小雞，其他角色都要花 1 M 點兌換。
  // M 點目前只存在這台裝置（localStorage），尚未與 MiniHub 帳號橋接；合併時只需替換下方 wallet 的實作。
  const DEFAULT_CHARACTER = "chick";
  const CHARACTER_PRICE = 1;
  // 主題與天氣同樣上鎖：只有「隨機」與預設的「經典」主題、「日間」天氣免費，其他各要 1 M 點。
  // 選「隨機」時，只會從已解鎖的主題／天氣裡抽。
  const FREE_THEMES = ["random", "classic"];
  const FREE_MODES = ["random", "day"];
  const ITEM_PRICE = 1;
  // 複合天氣（夜裡下雨等）要同時解鎖它包含的每一種天氣。
  const WEATHER_PARTS = { day: ["day"], night: ["night"], rain: ["rain"], snow: ["snow"], wind: ["wind"], nightRain: ["night", "rain"], nightSnow: ["night", "snow"], nightWind: ["night", "wind"] };
  const DAILY_M_POINTS = 1; // 對應 MiniHub 每日簽到 +1 M；每天第一次開啟遊戲自動領取

  // 狀態
  function createDefaultState() {
    return {
      nickname: DEFAULT_NICKNAME,
      selectedMode: "random",
      selectedTheme: "random",
      selectedCharacter: DEFAULT_CHARACTER,
      unlockedCharacters: [DEFAULT_CHARACTER],
      unlockedThemes: [],
      unlockedModes: [],
      mPoints: 0,
      lastDailyKey: "",
      completedMissions: [],
      viewedCharacters: false,
      settings: {
        sfx: true
      },
      activeSession: false,
      isPaused: false,
      sessionScore: 0,
      lastView: "home"
    };
  }

  const state = createDefaultState();
  const hub = {
    enabled: false,
    sdkAvailable: false,
    board: null,
    boardState: {
      supported: false, logged: false, rankOn: false, myName: "", uid: "",
      mode: "", order: "desc", unit: "步", best: 0, top: [], myRank: 0
    },
    unsubscribe: null,
    preferences: {
      mute: false,
      sfx: true,
      music: true
    }
  };
  let startRequestPending = false;
  let toastTimer = null;
  const createGameObject = () => ({
    running: false,
    frame: 0,
    lastFrame: 0,
    lastMove: 0,
    rows: new Map(),
    player: { x: 0, z: 0 },
    vis: { x: 0, y: 0.2, z: 0 },
    camX: 0,
    cameraZ: 0,
    scroll: 0,
    endReason: "",
    over: false,
    overAt: 0,
    hitCar: null,
    themeSeed: 0,
    mapSalt: 0,
    plan: null,
    width: 0,
    height: 0,
    pixelRatio: 1,
    snowA: 0,
    fx: [],
    shake: 0,
    fxLast: 0,
    knockDir: 1
  });
  const mainGame = createGameObject();
  // 大廳示範：電腦自動遊玩目前選擇的冒險主題，畫面與正式遊戲相同。
  const demoGame = Object.assign(createGameObject(), { demoView: true, themeId: "random", scrollLead: 0.6, viewShift: 0.5, nextThink: 0 });
  let game = mainGame;

  // 本機儲存
  function getDateKey() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function loadSavedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }

      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== "object") {
        return;
      }

      // 升級時順便清除舊版存在 localStorage 的最高分，後續只保留玩家偏好設定。
      if (Object.prototype.hasOwnProperty.call(saved, "bestScore")) {
        delete saved.bestScore;
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(saved)); } catch { /* 清理失敗不影響遊戲 */ }
      }

      if (typeof saved.nickname === "string" && saved.nickname.trim()) {
        state.nickname = saved.nickname.trim().slice(0, 12);
      }
      const cleanIds = (list, table, free) => Array.isArray(list)
        ? Array.from(new Set(list.filter(id => Object.prototype.hasOwnProperty.call(table, id) && !free.includes(id))))
        : [];
      state.unlockedThemes = cleanIds(saved.unlockedThemes, THEMES, FREE_THEMES);
      state.unlockedModes = cleanIds(saved.unlockedModes, MODES, FREE_MODES);
      if (Object.prototype.hasOwnProperty.call(MODES, saved.selectedMode) && (FREE_MODES.includes(saved.selectedMode) || state.unlockedModes.includes(saved.selectedMode))) {
        state.selectedMode = saved.selectedMode;
      }
      if (saved.selectedTheme === "antarctic" || saved.selectedTheme === "arctic") {
        saved.selectedTheme = "polar"; // 舊版的南極／北極已合併為「南北極」
      }
      if (Object.prototype.hasOwnProperty.call(THEMES, saved.selectedTheme) && (FREE_THEMES.includes(saved.selectedTheme) || state.unlockedThemes.includes(saved.selectedTheme))) {
        state.selectedTheme = saved.selectedTheme;
      }
      if (Array.isArray(saved.unlockedCharacters)) {
        state.unlockedCharacters = [DEFAULT_CHARACTER, ...saved.unlockedCharacters.filter(id =>
          id !== DEFAULT_CHARACTER && CHARACTERS.some(character => character.id === id)
        )];
        state.unlockedCharacters = Array.from(new Set(state.unlockedCharacters));
      }
      const savedPoints = Number(saved.mPoints);
      if (Number.isFinite(savedPoints) && savedPoints > 0) {
        state.mPoints = Math.round(savedPoints * 10) / 10;
      }
      if (typeof saved.lastDailyKey === "string") {
        state.lastDailyKey = saved.lastDailyKey;
      }
      if (CHARACTERS.some(character => character.id === saved.selectedCharacter) && state.unlockedCharacters.includes(saved.selectedCharacter)) {
        state.selectedCharacter = saved.selectedCharacter;
      }
      // 舊版 bestScore 不再讀取；最高步數只由 MiniHub 雲端排行榜提供。
      const savedMissions = Array.isArray(saved.completedMissions)
        ? saved.completedMissions
        : saved.claimedMissions;
      if (Array.isArray(savedMissions)) {
        state.completedMissions = savedMissions.filter(id =>
          MISSIONS.some(mission => mission.id === id)
        );
      }
      state.viewedCharacters = saved.viewedCharacters === true;
      if (saved.settings && typeof saved.settings === "object") {
        state.settings.sfx = saved.settings.sfx !== false;
      }
    } catch {
      // 瀏覽器封鎖或損壞的本機資料不應中斷大廳。
    }
  }

  function saveState() {
    try {
      const saved = {
        nickname: state.nickname,
        selectedMode: state.selectedMode,
        selectedTheme: state.selectedTheme,
        selectedCharacter: state.selectedCharacter,
        unlockedCharacters: state.unlockedCharacters,
        unlockedThemes: state.unlockedThemes,
        unlockedModes: state.unlockedModes,
        mPoints: state.mPoints,
        lastDailyKey: state.lastDailyKey,
        completedMissions: state.completedMissions,
        viewedCharacters: state.viewedCharacters,
        settings: state.settings
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      showToast("無法儲存本機資料，仍可繼續使用大廳。");
    }
  }

  // 本機 M 點錢包（合併 MiniHub 時，把這幾個函式改接 MiniHub.mPoints 即可）。
  const wallet = {
    balance: () => state.mPoints,
    spend(amount) {
      if (state.mPoints + 1e-9 < amount) {
        return false;
      }
      state.mPoints = Math.max(0, Math.round((state.mPoints - amount) * 10) / 10);
      return true;
    },
    add(amount) {
      state.mPoints = Math.round((state.mPoints + amount) * 10) / 10;
    }
  };

  function formatPoints(value) {
    return Number.isInteger(value) ? String(value) : value.toFixed(1);
  }

  function isThemeUnlocked(id) {
    return FREE_THEMES.includes(id) || state.unlockedThemes.includes(id);
  }

  function isModeUnlocked(id) {
    return FREE_MODES.includes(id) || state.unlockedModes.includes(id);
  }

  function isWeatherUnlocked(key) {
    return (WEATHER_PARTS[key] || [key]).every(part => isModeUnlocked(part));
  }

  function isCharacterUnlocked(characterId) {
    return characterId === DEFAULT_CHARACTER || state.unlockedCharacters.includes(characterId);
  }

  function claimDailyPoints() {
    const today = getDateKey();
    if (state.lastDailyKey === today) {
      return;
    }
    state.lastDailyKey = today;
    wallet.add(DAILY_M_POINTS);
    saveState();
    showToast(`每日登入 +${DAILY_M_POINTS} M 點`);
  }

  function resetSavedState() {
    // 已兌換的角色與 M 點是玩家的資產，重設偏好時要保留。
    const { unlockedCharacters, unlockedThemes, unlockedModes, mPoints, lastDailyKey } = state;
    Object.assign(state, createDefaultState(), { unlockedCharacters, unlockedThemes, unlockedModes, mPoints, lastDailyKey });
    saveState();
    renderAll();
    showView("home");
    showToast("本機偏好設定已重設；MiniHub 雲端成績不受影響。");
  }

  // 大廳整合
  const sound = new Proxy({}, {
    get(_target, method) {
      return (...args) => {
        try {
          const audio = window.GameAudio;
          if (audio && typeof audio[method] === "function") {
            return audio[method](...args);
          }
        } catch {
          // 音效呼叫失敗時不影響遊戲流程。
        }
        return undefined;
      };
    }
  });

  function readHubPreferences() {
    const api = window.MiniHub;
    if (!api || typeof api.prefs !== "function") {
      hub.preferences = { mute: false, sfx: true, music: true };
      return;
    }

    try {
      const preferences = api.prefs() || {};
      hub.preferences = {
        mute: preferences.mute === true,
        sfx: preferences.sfx !== false,
        music: preferences.music !== false
      };
    } catch {
      hub.preferences = { mute: false, sfx: true, music: true };
    }
  }

  function applyAudioPreferences() {
    const enabled = state.settings.sfx && !hub.preferences.mute && hub.preferences.sfx;
    sound.setEnabled(enabled);
    renderAudioControls(enabled);
    syncMusic();
  }

  function initMiniHub() {
    const api = window.MiniHub;
    if (!api) {
      renderAudioControls();
      renderRanking();
      return;
    }

    hub.sdkAvailable = true;
    hub.enabled = api.embedded === true;
    readHubPreferences();

    if (typeof api.board === "function") {
      try {
        hub.board = api.board(GAME_ID, {
          top: 5,
          onUpdate(boardState) {
            hub.boardState = boardState || hub.boardState;
            renderHUD();
          }
        });
        if (hub.board && hub.board.state) {
          hub.boardState = hub.board.state;
        }
      } catch {
        hub.board = null;
      }
    }

    if (typeof api.onPause === "function") {
      api.onPause(pause);
    } else {
      window.MiniHubPause = pause;
    }
    window.MiniHubPause = pause; // 相容既有 MiniHub 大廳的暫停呼叫點。

    if (typeof api.onChange === "function") {
      hub.unsubscribe = api.onChange(() => {
        readHubPreferences();
        applyAudioPreferences();
        renderHUD();
      });
    }

    if (typeof api.onRestart === "function") {
      api.onRestart(requestStartSession);
    }
  }

  function submitScore(score) {
    const value = Math.floor(Number(score));
    if (!hub.board || !hub.boardState.logged || !Number.isFinite(value) || value <= 0) {
      return;
    }
    // MiniHub.board 會檢查個人最佳，只把較佳成績寫入雲端；本遊戲不另存本機分數。
    hub.board.submit(value);
  }

  function pause() {
    if (!state.activeSession || state.isPaused) {
      return;
    }

    state.isPaused = true;
    elements.pauseOverlay.hidden = false;
    sound.pause();
    syncMusic();
  }

  window.MiniHubPause = pause;

  // HUD
  function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      elements.toast.classList.remove("is-visible");
    }, 2400);
  }

  function getBestScore() {
    return hub.boardState.logged ? Math.max(0, Math.floor(Number(hub.boardState.best) || 0)) : 0;
  }

  function renderRanking() {
    const boardState = hub.boardState;
    const bestScore = getBestScore();
    const bestEl = $("ranking-best");
    const playerEl = $("ranking-player-name");
    const body = $("ranking-table-body");
    if (bestEl) bestEl.innerHTML = `${bestScore} <em>步</em>`;
    if (playerEl) playerEl.textContent = boardState.logged
      ? (boardState.myName || "MiniHub 玩家")
      : "登入 MiniHub 後即可記錄雲端成績";
    if (!body) return;

    body.replaceChildren();
    const addRow = (rank, name, score, note, isMe) => {
      const row = document.createElement("div");
      row.className = "ranking-table-row" + (isMe ? " is-me" : "");
      const rankEl = document.createElement("span");
      rankEl.className = "rank-number";
      rankEl.textContent = String(rank);
      const player = document.createElement("span");
      player.className = "rank-player";
      const avatar = document.createElement("span");
      avatar.className = "mini-avatar";
      avatar.textContent = isMe ? "🐥" : "🎮";
      const playerName = document.createElement("span");
      playerName.textContent = name || "MiniHub 玩家";
      const sub = document.createElement("small");
      sub.textContent = note || "MiniHub 雲端紀錄";
      player.append(avatar, playerName, sub);
      const scoreEl = document.createElement("strong");
      scoreEl.textContent = score > 0 ? String(score) : "—";
      row.append(rankEl, player, scoreEl);
      body.appendChild(row);
    };

    if (!boardState.supported) {
      addRow("—", "尚未連接 MiniHub 排行榜", 0, "合併時需在 js/games.js 登記 daily-crossing", false);
    } else if (!boardState.logged) {
      addRow("—", "登入 MiniHub 後即可參與", 0, "訪客成績不會儲存在本機", false);
    } else if (!boardState.rankOn) {
      addRow("—", "目前未加入公開排行榜", 0, "個人最佳仍會同步至雲端", false);
    } else if (boardState.top && boardState.top.length) {
      boardState.top.forEach((entry, index) => {
        addRow(`#${index + 1}`, entry.name || "MiniHub 玩家", entry.score, "MiniHub 雲端排行榜", entry.uid === boardState.uid);
      });
      const ownEntry = boardState.top.some(entry => entry.uid === boardState.uid);
      if (!ownEntry && bestScore > 0) {
        const gap = document.createElement("div");
        gap.className = "ranking-table-row ranking-table-gap";
        gap.textContent = "⋯";
        body.appendChild(gap);
        addRow(boardState.myRank ? `#${boardState.myRank}` : "#?", boardState.myName || "我", bestScore, "我的雲端最佳紀錄", true);
      }
    } else {
      addRow("—", "目前還沒有排行榜紀錄", 0, "完成一局後就能挑戰排行", false);
    }

    const note = $("cloud-ranking-note");
    if (!note) return;
    if (!boardState.supported) {
      note.textContent = "此遊戲已預留 MiniHub SDK 介面；合併時需在 MiniHub/js/games.js 登記 daily-crossing 排行榜規格。";
    } else if (!boardState.logged) {
      note.textContent = "登入 MiniHub 後，個人最高步數與排行榜才會同步雲端；訪客分數不會寫入本機。";
    } else if (!boardState.rankOn) {
      note.textContent = "個人最佳已連接 MiniHub 雲端；目前依照帳戶隱私設定，不公開加入排行榜。";
    } else {
      note.textContent = "個人最佳與排行榜皆由 MiniHub 雲端管理；本遊戲不會在本機保存分數。";
    }
  }

  function getCharacter(characterId) {
    return CHARACTERS.find(character => character.id === characterId) || CHARACTERS[0];
  }

  function renderAudioControls(effectiveEnabled = state.settings.sfx && !hub.preferences.mute && hub.preferences.sfx) {
    elements.soundButton.classList.toggle("is-muted", !effectiveEnabled);
    elements.soundButton.setAttribute("aria-pressed", String(effectiveEnabled));
    elements.soundIcon.textContent = effectiveEnabled ? "♫" : "♪̸";
    elements.sfxToggle.classList.toggle("is-on", effectiveEnabled);
    elements.sfxToggle.setAttribute("aria-checked", String(effectiveEnabled));
    elements.sfxToggle.setAttribute("aria-label", effectiveEnabled ? "關閉介面音效" : "開啟介面音效");
    $("hub-audio-note").textContent = hub.preferences.mute
      ? "MiniHub 目前為靜音狀態，遊戲音效會依照大廳設定停用。"
      : "在 MiniHub 內會同步大廳音效開關與音量；獨立開啟時使用本頁設定。";
  }

  function renderHUD() {
    const characterCount = CHARACTERS.length;
    const bestScore = getBestScore();
    $("today-label").textContent = getDateKey().replaceAll("-", "/");
    $("settings-characters").textContent = String(characterCount);
    const walletEl = $("wallet-points");
    if (walletEl) {
      walletEl.textContent = formatPoints(wallet.balance());
    }
    $("settings-best").textContent = String(bestScore);
    $("nickname-input").value = state.nickname;
    $("session-mode-name").textContent = MODES[state.selectedMode].name;
    $("session-theme-name").textContent = `主題：${THEMES[state.selectedTheme].name}`;
    $("session-score").textContent = String(state.sessionScore);
    $("result-mode").textContent = MODES[state.selectedMode].name;
    $("result-character").textContent = getCharacter(state.selectedCharacter).name;
    $("mission-complete-count").textContent = `${getCompletedMissionCount()} / ${MISSIONS.length}`;
    renderRanking();
    renderDock();
  }

  // 大廳的「角色／主題／天氣」快速切換：角色會進入角色頁，主題與天氣的選單顯示在資訊卡右側（上方畫面的空白處）。
  let dockOpen = null;

  function dockOptions(kind) {
    if (kind === "theme") {
      return { title: "選擇冒險主題", attr: "data-theme", items: Object.keys(THEMES).map(id => ({ id, icon: THEME_ICONS[id] || "🎲", name: THEMES[id].name, selected: state.selectedTheme === id, locked: !isThemeUnlocked(id) })) };
    }
    return { title: "選擇天氣", attr: "data-mode", items: Object.keys(MODES).map(id => ({ id, icon: MODES[id].icon, name: MODES[id].name, selected: state.selectedMode === id, locked: !isModeUnlocked(id) })) };
  }

  function renderDock() {
    const label = (id, icon, name) => {
      const iconEl = $("dock-" + id + "-icon");
      const nameEl = $("dock-" + id + "-name");
      if (iconEl) {
        iconEl.textContent = icon;
      }
      if (nameEl) {
        nameEl.textContent = name;
      }
    };
    label("theme", THEME_ICONS[state.selectedTheme] || "🎲", THEMES[state.selectedTheme].name);
    const character = getCharacter(state.selectedCharacter);
    const nameEl = $("dock-character-name");
    if (nameEl) {
      nameEl.textContent = character.name;
    }
    const dockCanvas = $("dock-character-canvas");
    if (dockCanvas && window.DailyCrossingViewer) {
      window.DailyCrossingViewer.drawStatic(dockCanvas, character.id);
    }
    label("weather", MODES[state.selectedMode].icon, MODES[state.selectedMode].name);

    const pop = $("dock-pop");
    if (!pop) {
      return;
    }
    document.querySelectorAll("[data-dock]").forEach(button => {
      const kind = button.dataset.dock === "weather" ? "weather" : button.dataset.dock;
      button.setAttribute("aria-expanded", String(dockOpen === kind));
    });
    if (!dockOpen) {
      pop.hidden = true;
      return;
    }
    const opt = dockOptions(dockOpen);
    pop.dataset.kind = dockOpen;
    pop.innerHTML = `<h3>${opt.title}</h3><div class="dock-grid">${opt.items.map(item => `<button class="dock-option${item.selected ? " is-selected" : ""}${item.locked ? " is-locked" : ""}" type="button" ${opt.attr}="${item.id}"><span aria-hidden="true">${item.icon}</span><strong>${item.name}</strong>${item.locked ? `<em class="dock-lock">🔒 ${ITEM_PRICE} M</em>` : ""}</button>`).join("")}</div>`;
    pop.hidden = false;
    positionDockPop();
  }

  // 選單固定顯示在資訊卡右側；右側放不下（手機）時改顯示在資訊卡上方。
  function positionDockPop() {
    const pop = $("dock-pop");
    const card = document.querySelector("#view-home .hero-copy");
    if (!pop || pop.hidden || !card) {
      return;
    }
    const rect = card.getBoundingClientRect();
    const gap = 14;
    const sideRoom = window.innerWidth - rect.right - gap - 16;
    if (sideRoom >= 300) {
      pop.classList.remove("is-above");
      pop.style.left = `${Math.round(rect.right + gap)}px`;
      pop.style.right = "auto";
      pop.style.width = `${Math.min(520, Math.round(sideRoom))}px`;
      pop.style.bottom = `${Math.round(window.innerHeight - rect.bottom)}px`;
      pop.style.maxHeight = `${Math.round(Math.max(rect.height, 300))}px`;
    } else {
      pop.classList.add("is-above");
      pop.style.left = `${Math.round(rect.left)}px`;
      pop.style.right = `${Math.round(window.innerWidth - rect.right)}px`;
      pop.style.width = "auto";
      pop.style.bottom = `${Math.round(window.innerHeight - rect.top + 10)}px`;
      pop.style.maxHeight = `${Math.max(180, Math.round(rect.top - 90))}px`;
    }
  }

  function toggleDock(kind) {
    dockOpen = dockOpen === kind ? null : kind;
    renderDock();
  }

  function closeDock() {
    if (!dockOpen) {
      return;
    }
    dockOpen = null;
    renderDock();
  }

  // 遊戲流程
  function showView(viewName) {
    if (!VIEW_IDS.includes(viewName)) {
      return;
    }

    document.body.classList.toggle("is-home", viewName === "home");
    document.body.classList.toggle("is-playing", viewName === "game");
    // 遊戲中把操作列（離開、模式、步數、暫停）放進頂端列，不遮住遊戲畫面。
    const toolbar = document.querySelector(".session-toolbar");
    const topbar = document.querySelector(".topbar");
    const gameView = $("view-game");
    if (toolbar && topbar && gameView) {
      if (viewName === "game" && toolbar.parentNode !== topbar) {
        topbar.insertBefore(toolbar, topbar.querySelector(".topbar-actions"));
      } else if (viewName !== "game" && toolbar.parentNode !== gameView) {
        gameView.insertBefore(toolbar, gameView.firstChild);
      }
    }
    document.body.classList.toggle("is-characters", viewName === "characters");
    if (viewName !== "game" && elements.resultOverlay) {
      elements.resultOverlay.hidden = true;
    }
    if (elements.gameChickSprite && viewName !== "game") {
      elements.gameChickSprite.style.display = "none";
    }

    elements.views.forEach(view => {
      if (view) {
        const isActive = view.id === `view-${viewName}`;
        view.hidden = !isActive;
        view.classList.toggle("is-active", isActive);
      }
    });

    elements.navItems.forEach(item => {
      item.classList.toggle("is-active", item.dataset.view === viewName);
    });

    if (viewName === "home") {
      startLobbyDemo();
    } else {
      stopLobbyDemo();
    }
    if (viewName !== "game") {
      state.lastView = viewName;
    }
    if (viewName === "characters") {
      state.viewedCharacters = true;
      saveState();
    }
    if (window.DailyCrossingViewer) {
      if (viewName === "characters") {
        window.DailyCrossingViewer.start();
      } else {
        window.DailyCrossingViewer.stop();
      }
    }
    renderAll();
    closeDock();
    window.scrollTo(0, 0);
  }

  function chooseMode(modeId) {
    if (!Object.prototype.hasOwnProperty.call(MODES, modeId)) {
      return;
    }

    if (!isModeUnlocked(modeId)) {
      if (!purchase(MODES[modeId].name, ITEM_PRICE)) {
        return;
      }
      state.unlockedModes.push(modeId);
    }
    state.selectedMode = modeId;
    saveState();
    closeDock();
    refreshLobbyDemo();
    renderModes();
    renderHUD();
    sound.click();
    showToast(`已選擇「${MODES[modeId].name}」。`);
  }

  function chooseTheme(themeId) {
    if (!Object.prototype.hasOwnProperty.call(THEMES, themeId)) {
      return;
    }

    if (!isThemeUnlocked(themeId)) {
      if (!purchase(THEMES[themeId].name, ITEM_PRICE)) {
        return;
      }
      state.unlockedThemes.push(themeId);
    }
    state.selectedTheme = themeId;
    saveState();
    closeDock();
    refreshLobbyDemo();
    renderModes();
    renderHUD();
    sound.click();
    showToast(`已選擇「${THEMES[themeId].name}」主題。`);
  }

  // 兌換流程共用：確認 → 扣點。成功回傳 true，呼叫端再把項目加入已解鎖清單。
  function purchase(name, price) {
    if (wallet.balance() + 1e-9 < price) {
      sound.click();
      showToast(`M 點不足：兌換「${name}」需要 ${price} M 點，目前只有 ${formatPoints(wallet.balance())} M 點。`);
      return false;
    }
    if (!window.confirm(`要用 ${price} M 點兌換「${name}」嗎？\n目前餘額：${formatPoints(wallet.balance())} M 點`)) {
      return false;
    }
    if (!wallet.spend(price)) {
      return false;
    }
    showToast(`已兌換「${name}」！剩餘 ${formatPoints(wallet.balance())} M 點。`);
    return true;
  }

  function unlockCharacter(character) {
    if (!purchase(character.name, CHARACTER_PRICE)) {
      return false;
    }
    state.unlockedCharacters.push(character.id);
    saveState();
    return true;
  }

  function chooseCharacter(characterId) {
    const character = getCharacter(characterId);
    if (!isCharacterUnlocked(character.id) && !unlockCharacter(character)) {
      return;
    }
    state.selectedCharacter = character.id;
    saveState();
    closeDock();
    renderAll();
    if (window.DailyCrossingViewer) {
      window.DailyCrossingViewer.hop(character.id);
    }
    sound.click();
    window.setTimeout(() => sound.critter(character.id, 1), 140);
    showToast(`已選擇「${character.name}」作為夥伴。`);
  }

  function getMissionProgress(mission) {
    const getProgress = MISSION_PROGRESSORS[mission.progressKey];
    return getProgress ? getProgress() : { current: 0, total: 1 };
  }

  function isMissionComplete(mission) {
    const progress = getMissionProgress(mission);
    return progress.current >= progress.total;
  }

  function getCompletedMissionCount() {
    return MISSIONS.filter(mission => isMissionComplete(mission)).length;
  }

  function completeMission(missionId) {
    const mission = MISSIONS.find(item => item.id === missionId);
    if (!mission || state.completedMissions.includes(missionId)) {
      return;
    }
    if (!isMissionComplete(mission)) {
      showToast("先完成任務條件，再標記完成。");
      return;
    }

    state.completedMissions.push(missionId);
    saveState();
    renderAll();
    sound.success();
    showToast("任務完成！冒險進度已更新。");
  }

  async function requestStartSession() {
    if (startRequestPending || state.activeSession) return;
    startRequestPending = true;
    let allowed = true;
    try {
      const api = window.MiniHub;
      if (api && typeof api.requestNext === "function") {
        allowed = await api.requestNext();
      }
    } catch {
      // SDK 暫時不可用時仍可開始遊戲；成績依 board 狀態決定是否送出。
      allowed = true;
    } finally {
      startRequestPending = false;
    }
    if (allowed) startSession();
  }

  function startSession() {
    state.activeSession = true;
    state.sessionTheme = state.selectedTheme;
    state.isPaused = false;
    state.sessionScore = 0;
    game.over = false;
    elements.pauseOverlay.hidden = true;
    elements.resultOverlay.hidden = true;
    elements.pauseButton.disabled = false;
    showView("game");
    resetGameBoard();
    sound.start();
    window.setTimeout(() => {
      if (state.activeSession && !state.isPaused) sound.critter(state.selectedCharacter, 0.8);
    }, 260);
    syncMusic();
  }

  function resumeSession() {
    if (!state.activeSession) {
      return;
    }
    state.isPaused = false;
    game.lastFrame = 0;
    elements.pauseOverlay.hidden = true;
    sound.click();
    syncMusic();
  }

  function saveSessionScore() {
    submitScore(state.sessionScore);
  }

  // 結束遊戲：先凍結畫面並播放結束效果，稍後再跳出結算視窗（遊戲畫面會保留在背景）。
  function beginGameOver(timestamp, reason) {
    if (!state.activeSession) {
      return;
    }

    state.activeSession = false;
    state.isPaused = false;
    syncMusic();
    game.endReason = reason;
    game.over = true;
    game.overAt = timestamp;
    fxGameOver(reason);
    elements.pauseOverlay.hidden = true;
    elements.pauseButton.disabled = true;
    const previousBest = getBestScore();
    const canRecordCloudBest = hub.boardState.logged;
    saveSessionScore();

    let info = END_REASONS[reason] || END_REASONS.car;
    if (reason === "car" && game.hitCar && CAR_END[game.hitCar.kind]) {
      info = CAR_END[game.hitCar.kind];
    }
    const deathRow = game.rows.get(Math.round(game.player.z));
    if (deathRow && deathRow.theme === "volcano" && LAVA_END[reason]) {
      info = LAVA_END[reason];
    } else if (deathRow && THEME_WATER_END[deathRow.theme] && THEME_WATER_END[deathRow.theme][reason]) {
      info = THEME_WATER_END[deathRow.theme][reason];
    }
    game.splash = reason === "water" || reason === "drift"
      ? { x: game.vis.x, z: game.vis.z, lava: info === LAVA_END[reason], seed: Math.random() * 100 }
      : null;
    $("result-score").textContent = String(state.sessionScore);
    const newBestEl = $("result-newbest");
    if (newBestEl) newBestEl.hidden = !(canRecordCloudBest && state.sessionScore > previousBest && state.sessionScore > 0);
    $("result-best").textContent = String(getBestScore());
    $("result-reason-icon").textContent = info.icon;
    $("result-reason").textContent = info.label;
    $("result-subtitle").textContent = info.subtitle;
    // 先讓角色叫一聲，稍後再接上死亡音效。
    sound.critter(state.selectedCharacter, 1);
    const failDetail = { car: game.hitCar ? game.hitCar.kind : "", lava: info === LAVA_END[reason] };
    window.setTimeout(() => sound.fail(reason, failDetail), 450);
    if (canRecordCloudBest && state.sessionScore > previousBest) {
      window.setTimeout(() => sound.record(), 1500);
    }
  }

  // 結算分數由 0 快速數到最終步數。
  function countUpResult(target) {
    const el = $("result-score");
    if (!el || target <= 0 || FX_REDUCED) return;
    const start = performance.now();
    const dur = Math.min(900, 250 + target * 18);
    const tick = now => {
      const k = Math.min(1, (now - start) / dur);
      el.textContent = String(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1 && !elements.resultOverlay.hidden) window.requestAnimationFrame(tick);
      else el.textContent = String(target);
    };
    el.textContent = "0";
    window.requestAnimationFrame(tick);
  }

  function showResultDialog() {
    stopGameBoard();
    elements.resultOverlay.hidden = false;
    countUpResult(state.sessionScore);
    const restart = elements.resultOverlay.querySelector('[data-action="restart-session"]');
    if (restart) {
      restart.focus({ preventScroll: true });
    }
  }

  function exitSession() {
    if (state.activeSession) {
      saveSessionScore();
      state.activeSession = false;
      state.isPaused = false;
    }
    stopGameBoard();
    game.over = false;
    elements.pauseOverlay.hidden = true;
    elements.resultOverlay.hidden = true;
    syncMusic();
    showView("home");
    showToast("已返回大廳。");
  }

  function returnHome() {
    showView("home");
    sound.click();
  }

  function toggleSound() {
    state.settings.sfx = !state.settings.sfx;
    saveState();
    applyAudioPreferences();
    if (state.settings.sfx) {
      sound.click();
    }
  }

  function saveNickname() {
    const nickname = elements.nicknameInput.value.trim().slice(0, 12);
    if (!nickname) {
      showToast("請輸入 1 至 12 個字的暱稱。");
      elements.nicknameInput.focus();
      return;
    }

    state.nickname = nickname;
    elements.nicknameInput.value = nickname;
    saveState();
    renderAll();
    sound.success();
    showToast("玩家暱稱已儲存！");
  }

  function handleResetData() {
    const confirmed = window.confirm("確定要重設角色選擇與本機偏好設定嗎？MiniHub 雲端成績不會刪除。");
    if (confirmed) {
      resetSavedState();
    }
  }

  // 繪製
  function renderModes() {
    elements.modeGrid.querySelectorAll("[data-mode]").forEach(card => {
      const selected = card.dataset.mode === state.selectedMode;
      const locked = !isModeUnlocked(card.dataset.mode);
      card.classList.toggle("is-selected", selected);
      card.classList.toggle("is-locked", locked);
      card.querySelector(".mode-select-label").textContent = selected ? "目前選擇 ✓" : locked ? `🔒 ${ITEM_PRICE} M 點兌換` : "選擇模式";
    });
    elements.themeGrid.querySelectorAll("[data-theme]").forEach(card => {
      const selected = card.dataset.theme === state.selectedTheme;
      const locked = !isThemeUnlocked(card.dataset.theme);
      card.classList.toggle("is-selected", selected);
      card.classList.toggle("is-locked", locked);
      card.querySelector(".theme-select-label").textContent = selected ? "目前選擇 ✓" : locked ? `🔒 ${ITEM_PRICE} M 點兌換` : "選擇主題";
    });
  }

  function renderCharacters() {
    const categories = (window.DailyCrossingCharacters && window.DailyCrossingCharacters.categories) || [{ id: "other", name: "其他", icon: "⭐" }];
    const known = new Set(categories.map(item => item.id));
    const fallbackId = known.has("other") ? "other" : categories[0].id;
    const renderCard = character => {
      const selected = state.selectedCharacter === character.id;
      const locked = !isCharacterUnlocked(character.id);
      return `
        <button class="character-card character-${character.id}${selected ? " is-current" : ""}${locked ? " is-locked" : ""}" type="button" data-character="${character.id}" aria-pressed="${selected}" aria-label="${locked ? `兌換${character.name}，需要 ${CHARACTER_PRICE} M 點` : `選擇${character.name}`}">
          <span class="character-art" aria-hidden="true"><canvas class="character-3d" data-model3d="${character.id}"></canvas></span>
          <strong class="character-name">${character.name}</strong>
          ${locked ? `<span class="character-lock" aria-hidden="true">🔒 ${CHARACTER_PRICE} M 點</span>` : ""}
          <span class="character-check" aria-hidden="true">✓</span>
        </button>
      `;
    };
    elements.characterGrid.innerHTML = categories.map(category => {
      const members = CHARACTERS.filter(character => (known.has(character.category) ? character.category : fallbackId) === category.id);
      if (!members.length) {
        return "";
      }
      return `
        <section class="character-category" data-category="${category.id}">
          <div class="character-category-head">
            <h2><span aria-hidden="true">${category.icon}</span> ${category.name}<small>${members.length}</small></h2>
            <div class="character-scroll-buttons">
              <button type="button" class="character-scroll-btn" data-scroll-row="-1" aria-label="${category.name}向左捲動">‹</button>
              <button type="button" class="character-scroll-btn" data-scroll-row="1" aria-label="${category.name}向右捲動">›</button>
            </div>
          </div>
          <div class="character-row">${members.map(renderCard).join("")}</div>
        </section>
      `;
    }).join("");
  }

  function renderMissions() {
    elements.missionList.innerHTML = MISSIONS.map(mission => {
      const progress = getMissionProgress(mission);
      const claimed = state.completedMissions.includes(mission.id);
      const complete = progress.current >= progress.total;
      const progressPercent = Math.min(100, (progress.current / progress.total) * 100);
      const buttonLabel = claimed ? "已完成" : complete ? "標記完成" : "前往完成";
      const buttonAction = claimed ? "" : `data-mission="${mission.id}"`;

      return `
        <article class="mission-card">
          <span class="mission-icon" aria-hidden="true">${mission.icon}</span>
          <div class="mission-info">
            <strong>${mission.title}</strong>
            <p>${mission.description}　${progress.current}/${progress.total}</p>
            <div class="mission-progress"><i class="mission-progress-fill${progressPercent >= 100 ? " is-complete" : ""}"></i></div>
          </div>
          <button class="button ${claimed ? "button-soft" : complete ? "button-primary" : "button-outline"}" type="button" ${buttonAction} ${claimed ? "disabled" : ""}>${buttonLabel}</button>
        </article>
      `;
    }).join("");
  }

  function renderAll() {
    renderHUD();
    renderModes();
    renderCharacters();
    renderMissions();
    applyAudioPreferences();
  }

  // 小雞過馬路：畫布繪製、車輛移動與鏡頭跟隨。
  function randomForRow(seed) {
    // mapSalt 每局開局重新抽一次，讓同一排 z 在不同局長得不一樣。
    const value = Math.sin((seed + game.mapSalt) * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  // 地圖版面：每個主題有自己的地形個性（陸地／水面／馬路／鐵道的比例與連續排數），
  // 而且每局用新的亂數重新抽，不再只是換皮膚。
  // w = 抽中機率權重，run = 連續排數範圍 [最少, 最多]，maxDanger = 連續危險排數上限（之後一定給一排陸地）。
  const THEME_LAYOUT = {
    classic:   { types: { land: "grass", water: "river", road: "road" }, w: { land: 3, water: 1.2, road: 4 }, run: { land: [1, 2], water: [1, 2], road: [1, 3] }, maxDanger: 6 },
    polar:     { types: { land: "snow", water: "water", road: "road" }, w: { land: 3, water: 3.5, road: 2 }, run: { land: [1, 2], water: [2, 4], road: [1, 2] }, maxDanger: 5 },
    desert:    { types: { land: "sand", road: "road" }, w: { land: 2, road: 5 }, run: { land: [1, 2], road: [2, 5] }, maxDanger: 6 },
    city:      { types: { land: "pave", road: "road" }, w: { land: 2.5, road: 5 }, run: { land: [1, 1], road: [2, 4] }, maxDanger: 5 },
    island:    { types: { land: "sand", water: "water", road: "road" }, w: { land: 3.5, water: 3, road: 1.5 }, run: { land: [1, 3], water: [2, 3], road: [1, 2] }, maxDanger: 5 },
    japan:     { types: { land: "garden", water: "river", road: "road", rail: "rail" }, w: { land: 3, water: 1.5, road: 2.5, rail: 1.5 }, run: { land: [1, 3], water: [1, 2], road: [1, 2], rail: [1, 1] }, maxDanger: 5 },
    jungle:    { types: { land: "grass", water: "river", road: "road" }, w: { land: 3, water: 4, road: 1 }, run: { land: [1, 2], water: [2, 4], road: [1, 1] }, maxDanger: 5 },
    volcano:   { types: { land: "sand", water: "water", road: "road" }, w: { land: 2, water: 4, road: 2 }, run: { land: [1, 1], water: [2, 3], road: [1, 2] }, maxDanger: 4 },
    jurassic:  { types: { land: "grass", water: "river", road: "road" }, w: { land: 3, water: 2, road: 3 }, run: { land: [1, 3], water: [1, 3], road: [1, 3] }, maxDanger: 5 },
    halloween: { types: { land: "grass", water: "river", road: "road" }, w: { land: 4.5, water: 1.5, road: 3 }, run: { land: [1, 3], water: [1, 1], road: [1, 2] }, maxDanger: 6 },
    xmas:      { types: { land: "snow", water: "river", road: "road" }, w: { land: 4, water: 1.5, road: 3 }, run: { land: [2, 3], water: [1, 2], road: [1, 2] }, maxDanger: 5 }
  };

  // 小型亂數產生器（每局用新的種子，產生的地圖才會每局不同）。
  function makeRng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 依序規劃第 z 排是「陸地／水面／馬路／鐵道」；結果存在這局的 plan 裡，所以同一局內固定不變。
  function planKind(z) {
    const plan = game.plan;
    while (plan.kinds.length <= z) {
      const zz = plan.kinds.length;
      const lay = THEME_LAYOUT[getRowTheme(zz)] || THEME_LAYOUT.classic;
      if (plan.runLeft <= 0) {
        let pick;
        if (zz <= 0) {
          pick = "land";
        } else if (plan.danger >= lay.maxDanger) {
          pick = "land";
        } else {
          // 不連續抽到同一種地形，抽籤權重依主題而不同。
          let total = 0;
          for (const k of Object.keys(lay.w)) if (k !== plan.runKind) total += lay.w[k];
          let r = plan.rng() * total;
          pick = "land";
          for (const k of Object.keys(lay.w)) {
            if (k === plan.runKind) continue;
            r -= lay.w[k];
            if (r <= 0) { pick = k; break; }
          }
        }
        const range = lay.run[pick] || [1, 1];
        plan.runKind = pick;
        plan.runLeft = range[0] + Math.floor(plan.rng() * (range[1] - range[0] + 1));
      }
      // 規劃中途主題換了：這個主題沒有的地形改成馬路／陸地。
      let kind = plan.runKind;
      if (!lay.types[kind]) kind = lay.types.road ? "road" : "land";
      plan.kinds.push(kind);
      plan.runLeft -= 1;
      plan.danger = kind === "land" ? 0 : plan.danger + 1;
    }
    return plan.kinds[z];
  }

  function getRowTheme(z) {
    const selectedTheme = game.themeId || state.sessionTheme || state.selectedTheme || "random";
    if (selectedTheme !== "random") {
      return selectedTheme;
    }
    // 隨機主題以數個地面區段為單位切換，讓風景自然連續。
    // 每個主題連續維持約 14 排，且不會連續出現同一個主題。
    const pool = RANDOM_THEME_IDS.filter(isThemeUnlocked); // 隨機只會抽到已解鎖的主題
    const region = Math.floor((z + 4) / 14);
    const n = pool.length;
    const pick = r => Math.floor(randomForRow(r + 731 + game.themeSeed) * n);
    let idx = pick(region);
    if (idx === pick(region - 1)) {
      idx = (idx + 1 + Math.floor(randomForRow(region + 977 + game.themeSeed) * (n - 1))) % n;
    }
    return pool[idx];
  }

  // 車種依速度分三種：慢速貨車、一般轎車、快速跑車，速度差距明顯。
  function makeCar(z, key, direction, x, theme) {
    const roll = randomForRow(z + key + 40);
    const r2 = randomForRow(z + key + 41);
    const colors = ["#f07861", "#f5c45d", "#73b7d1", "#9c8bd0", "#e98b59", "#7ab77b", "#8dadd8"];
    const color = colors[Math.floor(randomForRow(z + key + 42) * colors.length)];
    if (theme === "city") {
      // 都市：腳踏車（小又快）、公車（長又慢）、計程車與一般車輛。
      if (roll < 0.3) {
        const bikeColors = ["#e24b4b", "#2f7fd9", "#2fa36b", "#f08a3c", "#8a5bd0"];
        return { x, direction, speed: 0.85 + r2 * 0.55, color: bikeColors[Math.floor(randomForRow(z + key + 43) * bikeColors.length)], kind: "bike", len: 0.95 };
      }
      if (roll < 0.45) {
        return { x, direction, speed: 0.5 + r2 * 0.25, color: r2 > 0.5 ? "#2f8f6f" : "#d9473f", kind: "bus", len: 2.7 };
      }
      if (roll < 0.82) {
        const taxi = r2 > 0.55;
        return { x, direction, speed: 1.0 + r2 * 0.6, color: taxi ? "#f5c518" : color, kind: "car", len: 1.46, taxi };
      }
      return { x, direction, speed: 2.0 + r2 * 0.8, color: r2 > 0.5 ? "#e24b4b" : "#3f7fd9", kind: "sport", len: 1.3 };
    }
    if (theme === "jurassic") {
      // 侏羅紀：活生生的恐龍在路上奔跑——迅猛龍（小又快）、暴龍（中速）、三角龍（長又慢）。
      const pal = (list, k) => list[Math.floor(randomForRow(z + key + k) * list.length)];
      if (roll < 0.4) {
        return { x, direction, speed: 2.0 + r2 * 0.9, color: pal(["#e0803a", "#c8553a", "#3f9f6a"], 43), kind: "raptor", len: 1.3 };
      }
      if (roll < 0.75) {
        return { x, direction, speed: 1.0 + r2 * 0.5, color: pal(["#6a9a3a", "#8a7a3a", "#5a8a6a"], 43), kind: "trex", len: 2.1 };
      }
      return { x, direction, speed: 0.55 + r2 * 0.3, color: pal(["#6f9fb3", "#9a8ac4", "#c28a5a"], 43), kind: "trike", len: 2.0 };
    }
    if (roll < 0.3) {
      return { x, direction, speed: 0.55 + r2 * 0.3, color, kind: "truck", len: 2.1 };
    }
    if (roll < 0.75) {
      return { x, direction, speed: 1.0 + r2 * 0.6, color, kind: "car", len: 1.46 };
    }
    return { x, direction, speed: 2.0 + r2 * 0.8, color: r2 > 0.5 ? "#e24b4b" : "#3f7fd9", kind: "sport", len: 1.3 };
  }

  function createGameRow(z) {
    if (game.rows.has(z)) {
      return game.rows.get(z);
    }

    const theme = getRowTheme(z);
    const layout = THEME_LAYOUT[theme] || THEME_LAYOUT.classic;
    const kind = z <= 0 ? "land" : planKind(z);
    const type = layout.types[kind] || layout.types.land;

    const row = { z, theme, type, cars: [], platforms: [], walkers: [] };

    if (type === "road") {
      const direction = randomForRow(z + 3) > 0.5 ? 1 : -1;
      row.cars.push(makeCar(z, 7, direction, direction > 0 ? -15 : 15, theme));
      row.cars.push(makeCar(z, 11, direction, direction > 0 ? 1 : -1, theme));
      if (randomForRow(z + 15) > 0.48) {
        row.cars.push(makeCar(z, 23, -direction, -direction > 0 ? -15.4 : 15.4, theme));
        row.cars.push(makeCar(z, 29, -direction, -direction > 0 ? 0.6 : -0.6, theme));
      }
    }

    if (type === "rail") {
      // 新幹線：速度非常快。先停在畫面外，平交道警示聲響起、鐵道閃紅光後才開進來，開過去後等一陣子再來下一班。
      const direction = randomForRow(z + 131) > 0.5 ? 1 : -1;
      row.cars.push({
        x: -direction * TRAIN_PARK,
        direction,
        speed: 4.6 + randomForRow(z + 139) * 0.8,
        color: "#f4f7fa",
        kind: "train",
        len: 6,
        wrap: 36,
        state: "wait",
        timer: 1.5 + randomForRow(z + 137) * 6
      });
    }

    if (type === "sand" && theme === "island") {
      // 沙灘上慢慢爬行的螃蟹與海龜：只是風景，不會傷害玩家。
      const count = Math.floor(randomForRow(z + 111) * 4.2);
      for (let i = 0; i < count; i += 1) {
        const crab = randomForRow(z + i * 7 + 113) < 0.65;
        row.walkers.push({
          x: (randomForRow(z + i * 7 + 117) - 0.5) * 20,
          dz: (randomForRow(z + i * 5 + 119) - 0.5) * 0.3,
          direction: randomForRow(z + i * 3 + 121) > 0.5 ? 1 : -1,
          speed: crab ? 0.45 + randomForRow(z + i * 11 + 123) * 0.4 : 0.12 + randomForRow(z + i * 11 + 123) * 0.12,
          kind: crab ? "crab" : "turtle",
          tone: 0,
          phase: randomForRow(z + i * 19 + 127) * TAU
        });
      }
    }

    const themeWalkers = THEME_WALKERS[theme];
    if (themeWalkers && (type === "grass" || type === "snow" || type === "sand")) {
      // 叢林的河馬、鱷魚、猴子，萬聖夜的幽靈與蝙蝠，聖誕的馴鹿：只是風景，不會傷害玩家。
      const count = Math.floor(randomForRow(z + 211) * 3.2);
      for (let i = 0; i < count; i += 1) {
        const kind = themeWalkers[Math.floor(randomForRow(z + i * 13 + 213) * themeWalkers.length)];
        row.walkers.push({
          x: (randomForRow(z + i * 7 + 217) - 0.5) * 20,
          dz: (randomForRow(z + i * 5 + 219) - 0.5) * 0.3,
          direction: randomForRow(z + i * 3 + 221) > 0.5 ? 1 : -1,
          speed: kind === "bat" ? 0.8 + randomForRow(z + i * 11 + 223) * 0.5
            : kind === "ghost" ? 0.2 + randomForRow(z + i * 11 + 223) * 0.2
            : kind === "monkey" ? 0.45 + randomForRow(z + i * 11 + 223) * 0.3
            : 0.18 + randomForRow(z + i * 11 + 223) * 0.2,
          kind,
          tone: 0,
          phase: randomForRow(z + i * 19 + 227) * TAU
        });
      }
    }

    if (type === "pave" || type === "garden") {
      // 人行道／庭園裡散步的人與小狗：只是風景，不會傷害玩家。
      const kinds = type === "garden" ? ["adult", "umbrella", "kid", "umbrella", "adult"] : ["adult", "adult", "kid", "umbrella", "dog", "adult"];
      const count = Math.floor(randomForRow(z + 71) * (type === "garden" ? 3 : 6));
      for (let i = 0; i < count; i += 1) {
        row.walkers.push({
          x: (randomForRow(z + i * 7 + 73) - 0.5) * 20,
          dz: (randomForRow(z + i * 5 + 79) - 0.5) * 0.36,
          direction: randomForRow(z + i * 3 + 83) > 0.5 ? 1 : -1,
          speed: 0.22 + randomForRow(z + i * 11 + 89) * 0.32,
          kind: kinds[Math.floor(randomForRow(z + i * 13 + 97) * kinds.length)],
          tone: Math.floor(randomForRow(z + i * 17 + 101) * 6),
          phase: randomForRow(z + i * 19 + 103) * TAU
        });
      }
    }

    if (type === "river" || type === "water") {
      const direction = randomForRow(z + 39) > 0.5 ? 1 : -1;
      // 偶爾整排改成固定的荷葉／石頭踏腳石；這種排不放船、木筏、南瓜等會移動的物件。
      const stillRow = k => k > 0 && randomForRow(k + 301) < 0.22;
      // 固定踏腳石每排最多 2 個，所以只放在「上一排不是水面」的地方（玩家可以先在陸地上對準位置再跳）。
      const prevRow = z > 1 ? createGameRow(z - 1) : null;
      const prevIsWater = prevRow && (prevRow.type === "river" || prevRow.type === "water");
      if (stillRow(z) && !stillRow(z - 1) && !prevIsWater) {
        const pool = STILL_PLATFORMS[theme] || STILL_PLATFORMS.classic;
        for (let i = 0; i < STILL_PER_ROW; i += 1) {
          const sp = pool[Math.floor(randomForRow(z + i + 311) * pool.length)];
          row.platforms.push({
            id: `${z}-s${i}`,
            // 兩個踏腳石分別落在左半與右半，彼此至少隔開 2 格。
            x: (i === 0 ? -1 : 1) * (1.0 + randomForRow(z + i + 321) * 2.9),
            width: 1.0 + randomForRow(z + i + 327) * 0.12,
            direction: 1,
            speed: 0,
            kind: sp[0],
            color: ["#d9473f", "#2f6fb3", "#e8943a", "#2f8f83"][Math.floor(randomForRow(z + i + 69) * 4)]
          });
        }
      } else {
        // 會移動的船隻／木筏／南瓜：長度隨機 1～3 格，3 格的很少（約 12%）。
        let cursor = -16;
        for (let i = 0; cursor < 16; i += 1) {
          const lr = randomForRow(z * 3.3 + i * 7.7 + 601);
          const cells = lr < 0.38 ? 1 : lr < 0.88 ? 2 : 3;
          const width = cells + randomForRow(z + i + 51) * 0.2;
          // 南北極的海面上，浮冰之外也會有船隻可以搭。
          const boat = theme === "polar" && randomForRow(z + i + 63) < 0.45;
          const banana = theme === "island" && randomForRow(z + i + 63) < 0.45;
          const themed = THEME_PLATFORMS[theme];
          const sp = themed ? themed[Math.floor(randomForRow(z + i + 63) * themed.length)] : null;
          row.platforms.push({
            id: `${z}-${i}`,
            x: cursor + width / 2,
            width,
            direction,
            speed: 0.34 + randomForRow(z + i + 57) * 0.28,
            kind: sp ? sp[0] : theme === "japan" ? "yakata" : theme === "island" ? (banana ? "banana" : "canoe") : boat ? "boat" : "ice",
            color: ["#d9473f", "#2f6fb3", "#e8943a", "#2f8f83"][Math.floor(randomForRow(z + i + 69) * 4)]
          });
          cursor += width + 1.4 + randomForRow(z * 2.1 + i * 5.3 + 611) * 1.8;
        }
      }
    }

    game.rows.set(z, row);
    return row;
  }

  function resizeGameCanvas() {
    if (!elements.gameCanvas || !gameContext) {
      return;
    }

    const rect = elements.gameCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return;
    }
    game.width = rect.width;
    game.height = rect.height;
    game.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(game.width * game.pixelRatio);
    const ch = Math.round(game.height * game.pixelRatio);
    if (elements.gameCanvas.width !== cw || elements.gameCanvas.height !== ch) {
      elements.gameCanvas.width = cw;
      elements.gameCanvas.height = ch;
    }
    gameContext.setTransform(game.pixelRatio, 0, 0, game.pixelRatio, 0, 0);
    drawGameScene(performance.now());
  }

  function initBoardState() {
    game.rows.clear();
    game.player = { x: 0, z: 0, ridingPlatform: null };
    game.vis = { x: 0, y: ROW_TOP.grass, z: 0 };
    game.camX = 0;
    game.cameraZ = 0;
    game.scroll = -1;
    game.endReason = "";
    game.over = false;
    game.overAt = 0;
    game.splash = null;
    game.hitCar = null;
    game.fx = [];
    game.shake = 0;
    game.fxLast = 0;
    game.themeSeed = Math.floor(Math.random() * 100000);
    // 每局開局重新產生地圖：新的鹽值 + 新的地形規劃。
    game.mapSalt = Math.random() * 1000 + 0.137;
    game.plan = { kinds: [], rng: makeRng(Math.floor(Math.random() * 4294967296)), runKind: "", runLeft: 0, danger: 0 };
    game.weather = null;
    game.px = null;
    game.windX = 0;
    game.lastFrame = 0;
    game.lastMove = 0;
    game.lastCritter = performance.now();
    for (let z = -5; z <= FAR_ROWS + 2; z += 1) {
      createGameRow(z);
    }
  }

  function resetGameBoard() {
    initBoardState();
    game.running = true;
    ambReset();
    resizeGameCanvas();
    game.frame = window.requestAnimationFrame(gameLoop);
    $("session-score").textContent = "0";
  }

  function stopGameBoard() {
    game.running = false;
    if (game.frame) {
      window.cancelAnimationFrame(game.frame);
      game.frame = 0;
    }
  }

  // 腳下的地面材質：決定跳躍時的腳步聲（草地、沙地、雪地、柏油、鐵軌、火山碎石……）。
  function stepSurface(row) {
    if (!row) return "grass";
    if (row.type === "rail") return "rail";
    if (row.type === "road") return "road";
    if (row.type === "pave") return "pave";
    if (row.type === "snow") return "snow";
    if (row.type === "sand") return "sand";
    if (row.type === "garden") return "garden";
    if (row.theme === "volcano") return "gravel";
    if (row.theme === "jungle" || row.theme === "jurassic") return "leaves";
    if (row.theme === "halloween") return "mud";
    return "grass";
  }

  function movePlayer(dx = 0, forward = true) {
    if (!game.running || !state.activeSession || state.isPaused) {
      return;
    }
    const now = performance.now();
    if (now - game.lastMove < 115) {
      return;
    }

    const nextX = Math.max(-X_LIMIT, Math.min(X_LIMIT, game.player.x + dx));
    if (nextX === game.player.x && !forward) {
      return;
    }
    game.player.x = nextX;
    // 左右移動時角色轉向側面，往前跳時轉回面向前方。
    game.player.facing = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    if (forward) {
      game.player.z += 1;
      game.player.ridingPlatform = null;
      createGameRow(game.player.z + FAR_ROWS);
      state.sessionScore = Math.max(0, game.player.z);
      $("session-score").textContent = String(state.sessionScore);
      bumpScore(state.sessionScore);
    }
    game.lastMove = now;
    game.player.hopAt = now;
    sound.hop(stepSurface(game.rows.get(game.player.z)));
    if (forward && state.sessionScore > 0) sound.milestone(state.sessionScore);
    // 遊戲中偶爾（至少間隔 6 秒、約三成機率）發出角色自己的叫聲，不會一直吵。
    if (now - game.lastCritter > 6000 && Math.random() < 0.3) {
      game.lastCritter = now;
      sound.critter(state.selectedCharacter, 0.65);
    }
  }

  // ===== 3D 透視繪製：以斜俯視鏡頭投影方塊世界，鏡頭左右跟隨角色讓角色維持在畫面中央 =====
  const TAU = Math.PI * 2;
  // 左右可移動的範圍（±X_LIMIT 格）。
  const X_LIMIT = 10;
  const DEMO_LIMIT = 4;
  const CAM = { height: 8.4, back: 5, pitch: (52 * Math.PI) / 180, playerY: 0.66 };
  const FAR_ROWS = 28;
  // 畫面自動前進的速度（排/秒）。比原本再慢一些，之後隨距離慢慢加快。
  const SCROLL_BASE_SPEED = 0.26;
  const SCROLL_EXTRA_MAX = 0.22;
  const SLOW_LIMIT = 0.5;
  const CAR_WRAP = 16.5;
  const TRAIN_PARK = 30; // 火車停在畫面外的位置（離中心的格數）
  const TRAIN_WARN = 1.3; // 警示聲響多久火車才出現（秒）
  const LOG_WRAP = 16;
  const ROW_TOP = { grass: 0.2, sand: 0.2, snow: 0.2, pave: 0.2, garden: 0.2, rail: 0.04, road: 0.04, river: -0.1, water: -0.1 };
  const BASE_Y = -0.6;
  const view = { cx: 0, cy: 0, focal: 1, camX: 0, camZ: 0, sinP: Math.sin(CAM.pitch), cosP: Math.cos(CAM.pitch) };
  const shadeCache = new Map();

  function shade(hex, factor) {
    const key = `${hex}|${factor}`;
    const cached = shadeCache.get(key);
    if (cached) {
      return cached;
    }
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255;
    let g = (n >> 8) & 255;
    let b = n & 255;
    if (factor < 1) {
      r *= factor; g *= factor; b *= factor;
    } else {
      const k = factor - 1;
      r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k;
    }
    const out = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
    shadeCache.set(key, out);
    return out;
  }

  function setupView() {
    const w = game.width;
    const h = game.height;
    const portrait = h > w * 1.1;
    // 直式手機畫面改用更俯視的角度，避免天空佔太多空間。
    const pitch = portrait ? (66 * Math.PI) / 180 : CAM.pitch;
    view.sinP = Math.sin(pitch);
    view.cosP = Math.cos(pitch);
    view.focal = portrait ? w * 0.95 : Math.min(w * 0.7, h * 1.15);
    const depth = CAM.height * view.sinP + CAM.back * view.cosP;
    const vy = -CAM.height * view.cosP + CAM.back * view.sinP;
    view.cx = w * (game.viewShift || 0.5);
    // 讓角色腳下固定落在畫面 playerY 的高度，水平方向由鏡頭跟隨置中。
    view.cy = h * (game.viewY || (portrait ? 0.68 : CAM.playerY)) + (vy / depth) * view.focal;
  }

  function project(wx, wy, wz) {
    const rx = wx - view.camX;
    const ry = wy - CAM.height;
    const rz = wz - (view.camZ - CAM.back);
    const depth = Math.max(0.3, -ry * view.sinP + rz * view.cosP);
    const vy = ry * view.cosP + rz * view.sinP;
    const s = view.focal / depth;
    return { x: view.cx + rx * s, y: view.cy - vy * s, s };
  }

  function poly(ctx, pts, fill) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.closePath();
    ctx.fill();
  }

  // 貼在地面（固定 y）的平面矩形：車道線、陰影、波紋等。
  function flat(ctx, x0, x1, y, z0, z1, fill) {
    poly(ctx, [project(x0, y, z0), project(x1, y, z0), project(x1, y, z1), project(x0, y, z1)], fill);
  }

  function drawBox(ctx, x0, x1, y0, y1, z0, z1, color, o = {}) {
    const topC = o.top || shade(color, 1.2);
    const frontC = o.front || color;
    const sideC = o.side || shade(color, 0.7);
    if (view.camX < x0) {
      poly(ctx, [project(x0, y1, z0), project(x0, y1, z1), project(x0, y0, z1), project(x0, y0, z0)], sideC);
    } else if (view.camX > x1) {
      poly(ctx, [project(x1, y1, z0), project(x1, y1, z1), project(x1, y0, z1), project(x1, y0, z0)], sideC);
    }
    poly(ctx, [project(x0, y1, z0), project(x1, y1, z0), project(x1, y0, z0), project(x0, y0, z0)], frontC);
    poly(ctx, [project(x0, y1, z0), project(x1, y1, z0), project(x1, y1, z1), project(x0, y1, z1)], topC);
  }

  function drawCar(ctx, car, row, top) {
    const z = row.z;
    const half = car.len / 2;
    const x0 = car.x - half;
    const x1 = car.x + half;
    flat(ctx, x0 + 0.1, x1 + 0.1, top + 0.004, z - 0.28, z + 0.36, "rgba(24,32,34,.24)");
    addVehicleLights(car, row, top);
    if (car.kind === "train") {
      drawTrain(ctx, car, row, top);
      return;
    }
    if (car.kind === "bike") {
      drawBike(ctx, car, row, top);
      return;
    }
    if (car.kind === "raptor" || car.kind === "trex" || car.kind === "trike") {
      drawDino(ctx, car, row, top);
      return;
    }
    drawBox(ctx, x0 + 0.14, x0 + 0.42, top, top + 0.2, z - 0.31, z + 0.31, "#2d383d");
    drawBox(ctx, x1 - 0.42, x1 - 0.14, top, top + 0.2, z - 0.31, z + 0.31, "#2d383d");
    if (car.kind === "truck") {
      // 貨車：車頭在行進方向，後面是高大的貨箱。
      const cabW = 0.62;
      const cabX0 = car.direction > 0 ? x1 - cabW : x0;
      const cabX1 = car.direction > 0 ? x1 : x0 + cabW;
      const boxX0 = car.direction > 0 ? x0 : x0 + cabW;
      const boxX1 = car.direction > 0 ? x1 - cabW : x1;
      drawBox(ctx, boxX0, boxX1, top + 0.1, top + 0.9, z - 0.32, z + 0.32, "#f2f0e8", { side: "#c9c6bb" });
      drawBox(ctx, cabX0, cabX1, top + 0.1, top + 0.62, z - 0.3, z + 0.3, car.color);
      drawBox(ctx, cabX0 + 0.04, cabX1 - 0.04, top + 0.62, top + 0.72, z - 0.26, z + 0.26, "#bfe3f0", { top: "#dff3fa" });
      return;
    }
    if (car.kind === "bus") {
      // 公車：長長的車身、整排車窗與車頭燈。
      drawBox(ctx, x0, x1, top + 0.1, top + 0.82, z - 0.32, z + 0.32, car.color, { top: shade(car.color, 1.25) });
      drawBox(ctx, x0 + 0.08, x1 - 0.08, top + 0.5, top + 0.74, z - 0.335, z - 0.32, "#bfe3f0");
      drawBox(ctx, x0, x1, top + 0.3, top + 0.37, z - 0.335, z - 0.32, "#f4f1e8");
      const headX0 = car.direction > 0 ? x1 - 0.05 : x0;
      drawBox(ctx, headX0, headX0 + 0.05, top + 0.18, top + 0.28, z - 0.26, z + 0.26, "#fff3b0");
      drawBox(ctx, car.x - 0.2, car.x + 0.2, top + 0.82, top + 0.9, z - 0.18, z + 0.18, "#e8e6dc");
      return;
    }
    const low = car.kind === "sport";
    drawBox(ctx, x0, x1, top + 0.1, top + (low ? 0.38 : 0.46), z - 0.3, z + 0.3, car.color);
    drawBox(ctx, car.x - car.len * 0.27, car.x + car.len * 0.27, top + (low ? 0.38 : 0.46), top + (low ? 0.6 : 0.76), z - 0.22, z + 0.22, "#f1f4ee", {
      front: "#bfe3f0",
      top: low ? car.color : "#ffffff",
      side: "#c9d3d0"
    });
    if (car.taxi) {
      drawBox(ctx, car.x - 0.12, car.x + 0.12, top + 0.76, top + 0.85, z - 0.08, z + 0.08, "#fff6a8");
    }
  }


  // 侏羅紀的恐龍：迅猛龍（快）、暴龍（中）、三角龍（慢），跑動時腿會前後擺動、尾巴左右甩。
  function drawDino(ctx, car, row, top) {
    const z = row.z;
    const d = car.direction;
    const x = car.x;
    const c = car.color;
    const dark = shade(c, 0.68);
    const light = shade(c, 1.22);
    const belly = "#f0e0b2";
    const ph = fxT * 0.012 * (0.7 + car.speed) + car.x * 2.2;
    const lg = Math.sin(ph) * 0.1;
    const bob = Math.abs(Math.sin(ph)) * 0.03;
    const dd = (a, b, y0, y1, z0, z1, color, o) =>
      drawBox(ctx, x + Math.min(a * d, b * d), x + Math.max(a * d, b * d), top + y0 + bob, top + y1 + bob, z + z0, z + z1, color, o);
    const leg = (a0, a1, h, s, w, swing, off = 0.04) => {
      const z0 = s < 0 ? -(off + w) : off;
      const z1 = s < 0 ? -off : off + w;
      const p0 = (a0 + swing) * d;
      const p1 = (a1 + swing) * d;
      drawBox(ctx, x + Math.min(p0, p1), x + Math.max(p0, p1), top, top + h, z + z0, z + z1, dark);
    };
    const tail = Math.sin(ph * 0.9) * 0.05;
    if (car.kind === "raptor") {
      for (const s of [-1, 1]) {
        leg(-0.1, 0.03, 0.3, s, 0.07, lg * s, 0.06);
        drawBox(ctx, x + Math.min((0.0 + lg * s) * d, (0.17 + lg * s) * d), x + Math.max((0.0 + lg * s) * d, (0.17 + lg * s) * d), top, top + 0.05, z + (s < 0 ? -0.15 : 0.05), z + (s < 0 ? -0.05 : 0.15), "#2d2a26");
      }
      dd(-0.3, 0.25, 0.28, 0.6, -0.17, 0.17, c, { top: light, side: dark });
      dd(-0.26, 0.22, 0.28, 0.34, -0.175, -0.17, belly);
      dd(-0.2, -0.12, 0.42, 0.56, -0.175, -0.17, dark);
      dd(-0.02, 0.06, 0.42, 0.56, -0.175, -0.17, dark);
      dd(-0.65, -0.3, 0.42, 0.54, -0.1 + tail, 0.1 + tail, c, { top: light, side: dark });
      dd(-0.65, -0.5, 0.46, 0.51, -0.05 + tail * 2, 0.05 + tail * 2, dark);
      dd(0.15, 0.3, 0.56, 0.86, -0.09, 0.09, c, { top: light, side: dark });
      dd(0.22, 0.6, 0.74, 0.94, -0.11, 0.11, c, { top: light, side: dark });
      dd(0.3, 0.6, 0.72, 0.77, -0.115, -0.11, belly);
      dd(0.34, 0.4, 0.84, 0.9, -0.115, -0.11, "#ffe34a");
      dd(0.2, 0.3, 0.94, 1.02, -0.04, 0.04, "#e8453c");
      dd(0.15, 0.3, 0.4, 0.46, -0.2, -0.16, dark);
      return;
    }
    if (car.kind === "trex") {
      for (const s of [-1, 1]) {
        leg(-0.25, 0.1, 0.55, s, 0.12, lg * s * 1.2, 0.1);
        drawBox(ctx, x + Math.min((-0.2 + lg * s) * d, (0.3 + lg * s) * d), x + Math.max((-0.2 + lg * s) * d, (0.3 + lg * s) * d), top, top + 0.07, z + (s < 0 ? -0.3 : 0.08), z + (s < 0 ? -0.08 : 0.3), "#2d2a26");
      }
      dd(-0.5, 0.4, 0.5, 1.0, -0.28, 0.28, c, { top: light, side: dark });
      dd(-0.45, 0.35, 0.5, 0.62, -0.285, -0.28, belly);
      for (let i = 0; i < 5; i += 1) dd(-0.4 + i * 0.18, -0.32 + i * 0.18, 1.0, 1.08, -0.06, 0.06, dark);
      dd(-1.05, -0.5, 0.62, 0.92, -0.16 + tail, 0.16 + tail, c, { top: light, side: dark });
      dd(-1.05, -0.8, 0.7, 0.84, -0.09 + tail * 2, 0.09 + tail * 2, dark);
      dd(0.3, 0.55, 0.9, 1.25, -0.18, 0.18, c, { top: light, side: dark });
      dd(0.4, 1.02, 1.1, 1.5, -0.22, 0.22, c, { top: light, side: dark });
      dd(0.55, 1.02, 1.02, 1.1, -0.2, 0.2, belly);
      for (let i = 0; i < 4; i += 1) dd(0.64 + i * 0.1, 0.68 + i * 0.1, 1.08, 1.13, -0.215, -0.21, "#ffffff");
      dd(0.55, 0.63, 1.36, 1.43, -0.225, -0.22, "#ffd34a");
      dd(0.98, 1.03, 1.38, 1.42, -0.1, -0.06, "#2d2a26");
      dd(0.3, 0.42, 0.68, 0.74, -0.32, -0.28, dark);
      return;
    }
    // 三角龍
    for (const s of [-1, 1]) {
      leg(0.45, 0.72, 0.3, s, 0.1, lg * s * 0.7, 0.14);
      leg(-0.72, -0.45, 0.3, s, 0.1, -lg * s * 0.7, 0.14);
    }
    dd(-0.8, 0.55, 0.28, 0.85, -0.3, 0.3, c, { top: light, side: dark });
    dd(-0.75, 0.5, 0.28, 0.4, -0.305, -0.3, belly);
    dd(-1.0, -0.8, 0.4, 0.6, -0.1 + tail, 0.1 + tail, c, { top: light, side: dark });
    dd(0.45, 0.56, 0.55, 1.2, -0.42, 0.42, "#c4605a", { top: "#e08a7e", side: "#8e3f3c" });
    dd(0.46, 0.55, 0.9, 1.0, -0.425, -0.42, "#f0d9a0");
    dd(0.55, 1.0, 0.35, 0.8, -0.22, 0.22, c, { top: light, side: dark });
    dd(0.95, 1.05, 0.4, 0.6, -0.1, 0.1, "#e8d9a8");
    dd(0.78, 0.96, 0.78, 1.0, -0.18, -0.13, "#f3e8c8");
    dd(0.78, 0.96, 0.78, 1.0, 0.13, 0.18, "#f3e8c8");
    dd(0.96, 1.03, 0.58, 0.7, -0.03, 0.03, "#f3e8c8");
    dd(0.7, 0.76, 0.66, 0.72, -0.225, -0.22, "#222");
  }

  // 新幹線：白色車廂配藍色飾帶，車頭是流線形。
  function drawTrain(ctx, car, row, top) {
    const z = row.z;
    const d = car.direction;
    const half = car.len * 0.33;
    const x0 = car.x - half;
    const x1 = car.x + half;
    const seg = (x1 - x0) / 3;
    flat(ctx, x0 - 0.3, x1 + 0.5, top + 0.004, z - 0.3, z + 0.42, "rgba(24,32,34,.26)");
    for (let i = 0; i < 3; i += 1) {
      const a = x0 + i * seg + 0.03;
      const b = x0 + (i + 1) * seg - 0.03;
      drawBox(ctx, a + 0.15, a + 0.45, top, top + 0.12, z - 0.3, z + 0.3, "#2d383d");
      drawBox(ctx, b - 0.45, b - 0.15, top, top + 0.12, z - 0.3, z + 0.3, "#2d383d");
      drawBox(ctx, a, b, top + 0.1, top + 0.78, z - 0.34, z + 0.34, "#f4f7fa", { top: "#ffffff", side: "#cfd8de" });
      drawBox(ctx, a, b, top + 0.78, top + 0.84, z - 0.2, z + 0.2, "#dfe6ec");
      drawBox(ctx, a, b, top + 0.28, top + 0.38, z - 0.345, z - 0.34, "#2f6fb3");
      drawBox(ctx, a + 0.1, b - 0.1, top + 0.5, top + 0.68, z - 0.345, z - 0.34, "#2b3a4d");
    }
    const e = d > 0 ? x1 : x0;
    const n1a = d > 0 ? e : e - 0.3;
    const n1b = d > 0 ? e + 0.3 : e;
    const n2a = d > 0 ? e + 0.3 : e - 0.55;
    const n2b = d > 0 ? e + 0.55 : e - 0.3;
    drawBox(ctx, n1a, n1b, top + 0.1, top + 0.7, z - 0.3, z + 0.3, "#f4f7fa", { top: "#ffffff", side: "#cfd8de" });
    drawBox(ctx, n1a, n1b, top + 0.5, top + 0.66, z - 0.305, z - 0.3, "#2b3a4d");
    drawBox(ctx, n2a, n2b, top + 0.1, top + 0.5, z - 0.2, z + 0.2, "#2f6fb3", { top: "#4f8fd3", side: "#245485" });
  }

  // 屋形船：和風的河上小船，船艙點著紅燈籠。
  function drawYakata(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,45,50,.28)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.24, z - 0.3, z + 0.3, "#6b4a30", { top: "#8a6a42", side: "#4f3620" });
    drawBox(ctx, x0, x1, top + 0.14, top + 0.18, z - 0.305, z - 0.3, "#d8b04a");
    drawBox(ctx, x0 + 0.35, x1 - 0.35, top + 0.24, top + 0.5, z - 0.22, z + 0.22, "#f6efdc", { top: "#ffffff", side: "#d8cfb4" });
    drawBox(ctx, x0 + 0.42, x1 - 0.42, top + 0.28, top + 0.46, z - 0.225, z - 0.22, "#ffe8a8");
    drawBox(ctx, x0 + 0.25, x1 - 0.25, top + 0.5, top + 0.57, z - 0.3, z + 0.3, "#4a4f57", { top: "#656b75" });
    drawBox(ctx, x0 + 0.45, x1 - 0.45, top + 0.57, top + 0.64, z - 0.2, z + 0.2, "#656b75", { top: "#7a808a" });
    drawBox(ctx, x0 + 0.1, x0 + 0.24, top + 0.24, top + 0.5, z - 0.08, z + 0.08, "#e0382d", { top: "#f06050" });
    drawBox(ctx, x1 - 0.24, x1 - 0.1, top + 0.24, top + 0.5, z - 0.08, z + 0.08, "#e0382d", { top: "#f06050" });
  }

  // 腳踏車：兩個輪子加上低矮車架，騎士戴著安全帽。
  function drawBike(ctx, car, row, top) {
    const z = row.z;
    const d = car.direction;
    const x = car.x;
    flat(ctx, x - 0.42, x + 0.5, top + 0.004, z - 0.12, z + 0.2, "rgba(24,32,34,.24)");
    drawBox(ctx, x - 0.44, x - 0.2, top, top + 0.26, z - 0.05, z + 0.05, "#2d383d");
    drawBox(ctx, x + 0.2, x + 0.44, top, top + 0.26, z - 0.05, z + 0.05, "#2d383d");
    drawBox(ctx, x - 0.4, x - 0.24, top + 0.06, top + 0.2, z - 0.056, z - 0.05, "#b8c2c8");
    drawBox(ctx, x + 0.24, x + 0.4, top + 0.06, top + 0.2, z - 0.056, z - 0.05, "#b8c2c8");
    drawBox(ctx, x - 0.3, x + 0.3, top + 0.2, top + 0.27, z - 0.04, z + 0.04, car.color);
    drawBox(ctx, x + d * 0.3 - 0.03, x + d * 0.3 + 0.03, top + 0.27, top + 0.5, z - 0.04, z + 0.04, "#444f58");
    drawBox(ctx, x + d * 0.3 - 0.1, x + d * 0.3 + 0.1, top + 0.48, top + 0.52, z - 0.1, z + 0.1, "#444f58");
    // 騎士
    const rx = x - d * 0.08;
    drawBox(ctx, rx - 0.07, rx + 0.07, top + 0.26, top + 0.5, z - 0.07, z + 0.07, "#4b5a68");
    drawBox(ctx, rx - 0.09, rx + 0.09, top + 0.5, top + 0.82, z - 0.1, z + 0.1, car.color === "#e24b4b" ? "#2f7fd9" : "#e24b4b");
    drawBox(ctx, rx - 0.07, rx + 0.07, top + 0.82, top + 0.98, z - 0.07, z + 0.07, "#f3c9a0", { top: "#f3c9a0" });
    drawBox(ctx, rx - 0.085, rx + 0.085, top + 0.94, top + 1.02, z - 0.085, z + 0.085, "#f5c518", { top: "#ffd84a" });
  }

  // 人行道上散步的行人、小朋友、撐傘的人與小狗。
  // 新主題的散步動物與幽靈：以面向的方向（a、b 為前後位置）組成的方塊小動物。
  function drawThemeWalker(ctx, w, x, z, top, t, phase, sw) {
    const d = w.direction;
    const sc = w.kind === "hippo" ? 1.25 : w.kind === "croc" ? 1.15 : w.kind === "reindeer" ? 1.1 : 1;
    let off = Math.abs(sw) * 0.02;
    if (w.kind === "monkey") off = Math.abs(Math.sin(phase * 1.6)) * 0.14;
    if (w.kind === "ghost") off = 0.2 + Math.sin(t * 0.003 + w.phase) * 0.06;
    if (w.kind === "bat") off = 0.6 + Math.sin(t * 0.005 + w.phase) * 0.08;
    if (w.kind === "ptero") off = 0.75 + Math.sin(t * 0.003 + w.phase) * 0.07;
    const bd = (a, b, y0, y1, z0, z1, color, o) =>
      drawBox(ctx, x + Math.min(a * d, b * d) * sc, x + Math.max(a * d, b * d) * sc, top + y0 * sc + off, top + y1 * sc + off, z + z0 * sc, z + z1 * sc, color, o);
    const lg = sw * 0.03;
    if (w.kind === "hippo") {
      const body = "#8e7f9c";
      const dark = "#6f6280";
      for (const s of [-1, 1]) {
        const z0 = s < 0 ? -0.17 : 0.07;
        const z1 = s < 0 ? -0.07 : 0.17;
        bd(-0.3 + lg * s, -0.17 + lg * s, 0, 0.12, z0, z1, dark);
        bd(0.17 - lg * s, 0.3 - lg * s, 0, 0.12, z0, z1, dark);
      }
      bd(-0.38, 0.3, 0.1, 0.44, -0.2, 0.2, body, { top: "#a597b3", side: dark });
      bd(0.26, 0.56, 0.14, 0.44, -0.17, 0.17, "#9a8aa9", { top: "#b0a2be" });
      bd(0.5, 0.64, 0.12, 0.32, -0.19, 0.19, "#c99fae", { top: "#dbb4c1" });
      bd(0.62, 0.65, 0.24, 0.29, -0.11, -0.06, "#4a3a4a");
      bd(0.62, 0.65, 0.24, 0.29, 0.06, 0.11, "#4a3a4a");
      bd(0.4, 0.45, 0.44, 0.5, -0.14, -0.09, "#222");
      bd(0.4, 0.45, 0.44, 0.5, 0.09, 0.14, "#222");
      bd(0.3, 0.36, 0.44, 0.53, -0.16, -0.11, body);
      bd(0.3, 0.36, 0.44, 0.53, 0.11, 0.16, body);
      bd(-0.44, -0.38, 0.3, 0.36, -0.02, 0.02, dark);
      return;
    }
    if (w.kind === "croc") {
      const g = "#4f8f3f";
      const gl = "#6bb356";
      const gd = "#3b6f30";
      const ts = sw * 0.04;
      for (const s of [-1, 1]) {
        const z0 = s < 0 ? -0.15 : 0.09;
        const z1 = s < 0 ? -0.09 : 0.15;
        bd(-0.3 + lg * s, -0.2 + lg * s, 0, 0.08, z0, z1, gd);
        bd(0.2 - lg * s, 0.3 - lg * s, 0, 0.08, z0, z1, gd);
      }
      bd(-0.5, 0.42, 0.06, 0.2, -0.12, 0.12, g, { top: gl, side: gd });
      bd(-0.85, -0.5, 0.06, 0.14, -0.08 + ts, 0.08 + ts, g, { top: gl, side: gd });
      bd(-1.05, -0.85, 0.06, 0.1, -0.04 + ts * 1.6, 0.04 + ts * 1.6, g, { top: gl, side: gd });
      bd(0.4, 0.82, 0.07, 0.17, -0.09, 0.09, "#5ea34a", { top: "#7bc462", side: gd });
      bd(0.4, 0.8, 0.04, 0.07, -0.085, 0.085, "#e8e0c8");
      bd(0.42, 0.5, 0.17, 0.25, -0.09, -0.04, "#e8d84a");
      bd(0.42, 0.5, 0.17, 0.25, 0.04, 0.09, "#e8d84a");
      for (let i = 0; i < 4; i += 1) {
        bd(-0.4 + i * 0.25, -0.32 + i * 0.25, 0.2, 0.26, -0.03, 0.03, gd);
      }
      return;
    }
    if (w.kind === "monkey") {
      const fur = "#8a5a36";
      const furD = "#6e4527";
      const face = "#e8c9a0";
      bd(-0.05, 0.05, 0, 0.2, -0.08, -0.02, furD);
      bd(-0.05, 0.05, 0, 0.2, 0.02, 0.08, furD);
      bd(-0.1, 0.1, 0.2, 0.5, -0.09, 0.09, fur, { top: "#a06c42" });
      bd(-0.04, 0.04, 0.22, 0.46, -0.14, -0.09, furD);
      bd(-0.04, 0.04, 0.22, 0.46, 0.09, 0.14, furD);
      bd(0.0, 0.2, 0.46, 0.7, -0.1, 0.1, fur, { top: "#a06c42" });
      bd(0.18, 0.21, 0.5, 0.62, -0.07, 0.07, face);
      bd(0.2, 0.215, 0.58, 0.62, -0.05, -0.03, "#222");
      bd(0.2, 0.215, 0.58, 0.62, 0.03, 0.05, "#222");
      bd(0.04, 0.12, 0.56, 0.64, -0.14, -0.1, face);
      bd(0.04, 0.12, 0.56, 0.64, 0.1, 0.14, face);
      bd(-0.2, -0.1, 0.3, 0.36, -0.02, 0.02, furD);
      bd(-0.26, -0.2, 0.3, 0.62, -0.02, 0.02, furD);
      return;
    }
    if (w.kind === "ghost") {
      const wv = Math.sin(t * 0.008 + w.phase) * 0.03;
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawBox(ctx, x - 0.15, x + 0.15, top + off + 0.12, top + off + 0.62, z - 0.13, z + 0.13, "#f4f1ff", { top: "#ffffff", side: "#cfc8ea" });
      drawBox(ctx, x - 0.15, x - 0.05, top + off + 0.02 + wv, top + off + 0.12, z - 0.13, z + 0.13, "#f4f1ff", { top: "#ffffff", side: "#cfc8ea" });
      drawBox(ctx, x + 0.05, x + 0.15, top + off + 0.02 - wv, top + off + 0.12, z - 0.13, z + 0.13, "#f4f1ff", { top: "#ffffff", side: "#cfc8ea" });
      drawBox(ctx, x - 0.09, x - 0.04, top + off + 0.36, top + off + 0.46, z - 0.14, z - 0.13, "#2b2438");
      drawBox(ctx, x + 0.04, x + 0.09, top + off + 0.36, top + off + 0.46, z - 0.14, z - 0.13, "#2b2438");
      drawBox(ctx, x - 0.04, x + 0.04, top + off + 0.24, top + off + 0.3, z - 0.14, z - 0.13, "#2b2438");
      drawBox(ctx, x - 0.23, x - 0.15, top + off + 0.3, top + off + 0.4, z - 0.05, z + 0.05, "#f4f1ff", { top: "#ffffff" });
      drawBox(ctx, x + 0.15, x + 0.23, top + off + 0.3, top + off + 0.4, z - 0.05, z + 0.05, "#f4f1ff", { top: "#ffffff" });
      ctx.restore();
      return;
    }
    if (w.kind === "bat") {
      const f = Math.sin(t * 0.03 + w.phase) * 0.1;
      drawBox(ctx, x - 0.06, x + 0.06, top + off, top + off + 0.1, z - 0.05, z + 0.05, "#2b2438", { top: "#3d3354" });
      drawBox(ctx, x - 0.06, x - 0.02, top + off + 0.1, top + off + 0.16, z - 0.04, z - 0.01, "#2b2438");
      drawBox(ctx, x + 0.02, x + 0.06, top + off + 0.1, top + off + 0.16, z - 0.04, z - 0.01, "#2b2438");
      drawBox(ctx, x - 0.3, x - 0.06, top + off + f, top + off + 0.04 + f, z - 0.05, z + 0.05, "#3d3354", { top: "#52456f" });
      drawBox(ctx, x + 0.06, x + 0.3, top + off + f, top + off + 0.04 + f, z - 0.05, z + 0.05, "#3d3354", { top: "#52456f" });
      drawBox(ctx, x - 0.04, x - 0.01, top + off + 0.05, top + off + 0.08, z - 0.055, z - 0.05, "#ff4d4d");
      drawBox(ctx, x + 0.01, x + 0.04, top + off + 0.05, top + off + 0.08, z - 0.055, z - 0.05, "#ff4d4d");
      return;
    }
    if (w.kind === "compy") {
      // 小型的細顎龍：兩條細腿快步走。
      const g = "#7fbf5a";
      const gd = "#4f8f3a";
      for (const s of [-1, 1]) {
        bd(-0.1 + lg * s, 0.02 + lg * s, 0, 0.16, s < 0 ? -0.07 : 0.03, s < 0 ? -0.03 : 0.07, gd);
      }
      bd(-0.22, 0.14, 0.14, 0.3, -0.07, 0.07, g, { top: "#a4dc80", side: gd });
      bd(-0.46, -0.22, 0.2, 0.27, -0.04, 0.04, g);
      bd(0.08, 0.17, 0.28, 0.46, -0.04, 0.04, g);
      bd(0.12, 0.32, 0.4, 0.5, -0.06, 0.06, g, { top: "#a4dc80", side: gd });
      bd(0.2, 0.26, 0.44, 0.48, -0.065, -0.06, "#222");
      bd(-0.18, 0.1, 0.2, 0.24, -0.075, -0.07, "#e8d86a");
      return;
    }
    if (w.kind === "ptero") {
      // 翼龍：在空中拍動翅膀慢慢飛過。
      const f = Math.sin(t * 0.012 + w.phase) * 0.12;
      const pc = "#a9703f";
      bd(-0.14, 0.16, 0, 0.09, -0.06, 0.06, pc, { top: "#c98d57", side: "#7a4c28" });
      bd(0.14, 0.5, 0.02, 0.1, -0.04, 0.04, pc, { top: "#c98d57" });
      bd(-0.22, -0.02, 0.06, 0.16, -0.025, 0.025, "#d9473f");
      bd(-0.12, 0.12, f, f + 0.03, -0.55, -0.06, "#c98d57", { top: "#e3a76e" });
      bd(-0.12, 0.12, f, f + 0.03, 0.06, 0.55, "#c98d57", { top: "#e3a76e" });
      bd(0.3, 0.34, 0.06, 0.1, -0.045, -0.04, "#222");
      return;
    }
    // 馴鹿
    const br = "#a56b3f";
    for (const s of [-1, 1]) {
      const z0 = s < 0 ? -0.09 : 0.05;
      const z1 = s < 0 ? -0.05 : 0.09;
      bd(-0.28 + lg * s, -0.2 + lg * s, 0, 0.24, z0, z1, "#7d4e2a");
      bd(0.14 - lg * s, 0.22 - lg * s, 0, 0.24, z0, z1, "#7d4e2a");
    }
    bd(-0.32, 0.24, 0.22, 0.5, -0.1, 0.1, br, { top: "#bd8250" });
    bd(0.18, 0.32, 0.4, 0.66, -0.06, 0.06, br);
    bd(0.28, 0.46, 0.56, 0.72, -0.07, 0.07, "#b57a47", { top: "#cf9460" });
    bd(0.46, 0.5, 0.6, 0.66, -0.04, 0.04, "#e53935");
    bd(0.3, 0.34, 0.72, 0.92, -0.06, -0.04, "#e6d2a8");
    bd(0.3, 0.34, 0.72, 0.92, 0.04, 0.06, "#e6d2a8");
    bd(0.26, 0.38, 0.84, 0.87, -0.06, -0.04, "#e6d2a8");
    bd(0.26, 0.38, 0.84, 0.87, 0.04, 0.06, "#e6d2a8");
    bd(0.4, 0.43, 0.66, 0.7, -0.075, -0.07, "#222");
    bd(0.4, 0.43, 0.66, 0.7, 0.07, 0.075, "#222");
    bd(-0.36, -0.32, 0.4, 0.46, -0.03, 0.03, "#ffffff");
  }

  function drawWalker(ctx, row, w, top, t) {
    const x = w.x;
    const z = row.z + w.dz;
    const shirts = ["#e24b4b", "#2f7fd9", "#2fa36b", "#f08a3c", "#8a5bd0", "#e8c53a"];
    const pants = ["#3b4a63", "#4a4f57", "#5d4a3a", "#2f3f55", "#6b5a4a", "#394b48"];
    const hairs = ["#3a2a20", "#222", "#6b4a2e", "#c9a45a", "#4a3a4f", "#2b2b30"];
    const phase = t * 0.011 * (0.6 + w.speed * 2) + w.phase;
    const sw = Math.sin(phase);
    const bob = Math.abs(sw) * 0.02;
    flat(ctx, x - 0.2, x + 0.22, top + 0.004, z - 0.1, z + 0.16, "rgba(24,32,34,.2)");
    if (w.kind === "hippo" || w.kind === "croc" || w.kind === "monkey" || w.kind === "ghost" || w.kind === "bat" || w.kind === "reindeer" || w.kind === "compy" || w.kind === "ptero") {
      drawThemeWalker(ctx, w, x, z, top, t, phase, sw);
      return;
    }
    if (w.kind === "crab") {
      const c = "#e2503a";
      const l = sw * 0.03;
      const cb = (dx0, dx1, dy0, dy1, dz0, dz1, color, o) =>
        drawBox(ctx, x + dx0 * 1.3, x + dx1 * 1.3, top + dy0 * 1.3 + bob, top + dy1 * 1.3 + bob, z + dz0 * 1.3, z + dz1 * 1.3, color, o);
      for (let n = 0; n < 3; n += 1) {
        cb(-0.27 + l, -0.16, 0, 0.07, -0.09 + n * 0.07, -0.05 + n * 0.07, shade(c, 0.75));
        cb(0.16, 0.27 - l, 0, 0.07, -0.09 + n * 0.07, -0.05 + n * 0.07, shade(c, 0.75));
      }
      cb(-0.17, 0.17, 0.05, 0.17, -0.1, 0.1, c, { top: shade(c, 1.25) });
      cb(-0.1, -0.06, 0.17, 0.25, -0.08, -0.04, c);
      cb(0.06, 0.1, 0.17, 0.25, -0.08, -0.04, c);
      cb(-0.1, -0.06, 0.22, 0.27, -0.085, -0.075, "#222");
      cb(0.06, 0.1, 0.22, 0.27, -0.085, -0.075, "#222");
      cb(-0.3, -0.2, 0.1, 0.2, -0.17, -0.04, c, { top: shade(c, 1.2) });
      cb(0.2, 0.3, 0.1, 0.2, -0.17, -0.04, c, { top: shade(c, 1.2) });
      return;
    }
    if (w.kind === "turtle") {
      const d = w.direction;
      const g = "#4f8f4a";
      const tb = (dx0, dx1, dy0, dy1, dz0, dz1, color, o) =>
        drawBox(ctx, x + dx0 * 1.4, x + dx1 * 1.4, top + dy0 * 1.4, top + dy1 * 1.4, z + dz0 * 1.4, z + dz1 * 1.4, color, o);
      const fl = sw * 0.04;
      tb(-0.16 + fl, -0.06 + fl, 0, 0.07, -0.2, -0.12, "#86a85a");
      tb(0.06 - fl, 0.16 - fl, 0, 0.07, -0.2, -0.12, "#86a85a");
      tb(-0.16 - fl, -0.06 - fl, 0, 0.07, 0.1, 0.18, "#86a85a");
      tb(0.06 + fl, 0.16 + fl, 0, 0.07, 0.1, 0.18, "#86a85a");
      tb(-0.2, 0.2, 0.06, 0.2, -0.15, 0.15, g, { top: "#6bae5f", side: "#3a6f38" });
      tb(-0.12, 0.12, 0.2, 0.26, -0.09, 0.09, "#8fc46d");
      tb(d * 0.2 - 0.06 + (d > 0 ? 0.06 : 0), d * 0.2 + 0.06 + (d > 0 ? 0.06 : 0), 0.08, 0.2, -0.06, 0.06, "#9bb36b");
      return;
    }
    if (w.kind === "dog") {
      const dogC = ["#b98a52", "#8a6a45", "#e8e0cf"][w.tone % 3];
      const d = w.direction;
      drawBox(ctx, x - 0.12 + sw * 0.03, x - 0.07 + sw * 0.03, top, top + 0.12, z - 0.05, z + 0.0, shade(dogC, 0.8));
      drawBox(ctx, x + 0.07 - sw * 0.03, x + 0.12 - sw * 0.03, top, top + 0.12, z - 0.05, z + 0.0, shade(dogC, 0.8));
      drawBox(ctx, x - 0.15, x + 0.15, top + 0.1 + bob, top + 0.24 + bob, z - 0.07, z + 0.07, dogC);
      drawBox(ctx, x + d * 0.12, x + d * 0.24, top + 0.16 + bob, top + 0.3 + bob, z - 0.06, z + 0.06, shade(dogC, 1.1));
      drawBox(ctx, x - d * 0.18, x - d * 0.15, top + 0.2 + bob, top + 0.3 + bob, z - 0.02, z + 0.02, dogC);
      return;
    }
    const s = w.kind === "kid" ? 0.72 : 1;
    const pb = (dx0, dx1, dy0, dy1, dz0, dz1, color, o) =>
      drawBox(ctx, x + dx0 * s, x + dx1 * s, top + dy0 * s + bob, top + dy1 * s + bob, z + dz0 * s, z + dz1 * s, color, o);
    const lc = pants[w.tone];
    pb(-0.07 + sw * 0.05, -0.01 + sw * 0.05, 0, 0.28, -0.04, 0.04, lc);
    pb(0.01 - sw * 0.05, 0.07 - sw * 0.05, 0, 0.28, -0.04, 0.04, lc);
    pb(-0.1, 0.1, 0.28, 0.6, -0.06, 0.06, shirts[w.tone], { top: shade(shirts[w.tone], 1.2) });
    pb(-0.15, -0.1, 0.3, 0.56, -0.04, 0.04, shirts[w.tone]);
    pb(0.1, 0.15, 0.3, 0.56, -0.04, 0.04, shirts[w.tone]);
    pb(-0.075, 0.075, 0.6, 0.76, -0.075, 0.075, "#f3c9a0", { top: "#f3c9a0" });
    pb(-0.085, 0.085, 0.72, 0.8, -0.085, 0.085, hairs[w.tone]);
    if (w.kind === "umbrella") {
      pb(-0.01, 0.01, 0.6, 0.96, -0.01, 0.01, "#4a4f57");
      pb(-0.34, 0.34, 0.94, 1.02, -0.26, 0.26, shirts[(w.tone + 2) % 6], { top: shade(shirts[(w.tone + 2) % 6], 1.25) });
      pb(-0.2, 0.2, 1.02, 1.08, -0.15, 0.15, shirts[(w.tone + 2) % 6]);
    }
  }

  // 海島的獨木舟：木頭船身、兩端翹起，船上有座板和船槳。
  function drawCanoe(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(8,60,70,.3)");
    drawBox(ctx, x0 + 0.2, x1 - 0.2, top - 0.04, top + 0.28, z - 0.3, z + 0.3, "#b5793f", { top: "#7a4f2a", side: "#8a5a2e" });
    drawBox(ctx, x0, x0 + 0.2, top - 0.02, top + 0.24, z - 0.2, z + 0.2, "#b5793f", { top: "#7a4f2a", side: "#8a5a2e" });
    drawBox(ctx, x1 - 0.2, x1, top - 0.02, top + 0.24, z - 0.2, z + 0.2, "#b5793f", { top: "#7a4f2a", side: "#8a5a2e" });
    drawBox(ctx, x0 - 0.04, x0 + 0.1, top + 0.24, top + 0.4, z - 0.08, z + 0.08, "#d9a066");
    drawBox(ctx, x1 - 0.1, x1 + 0.04, top + 0.24, top + 0.4, z - 0.08, z + 0.08, "#d9a066");
    drawBox(ctx, x0 + 0.2, x1 - 0.2, top + 0.15, top + 0.2, z - 0.305, z - 0.3, "#f2e8d0");
    for (const t of [0.3, 0.7]) {
      const bx0 = x0 + platform.width * t;
      drawBox(ctx, bx0 - 0.05, bx0 + 0.05, top + 0.26, top + 0.31, z - 0.3, z + 0.3, "#d9a066");
    }
    const px = platform.x + (platform.direction > 0 ? -0.3 : 0.3);
    drawBox(ctx, px - 0.5, px + 0.35, top + 0.3, top + 0.33, z + 0.06, z + 0.12, "#9b7044");
    drawBox(ctx, px + 0.35, px + 0.55, top + 0.3, top + 0.34, z + 0.03, z + 0.15, "#e24b4b");
  }

  // 海島的香蕉船：黃色長條氣墊、紅色把手。
  function drawBanana(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const d = platform.direction;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(8,60,70,.3)");
    drawBox(ctx, x0 + 0.15, x1 - 0.15, top - 0.04, top + 0.3, z - 0.28, z + 0.28, "#f5c518", { top: "#ffe066", side: "#c9a014" });
    drawBox(ctx, x0, x0 + 0.15, top, top + 0.24, z - 0.2, z + 0.2, "#f5c518", { top: "#ffe066", side: "#c9a014" });
    drawBox(ctx, x1 - 0.15, x1, top, top + 0.24, z - 0.2, z + 0.2, "#f5c518", { top: "#ffe066", side: "#c9a014" });
    const bow = d > 0 ? x1 - 0.2 : x0;
    drawBox(ctx, bow, bow + 0.2, top + 0.24, top + 0.4, z - 0.15, z + 0.15, "#ffd84a", { top: "#fff0a0" });
    drawBox(ctx, x0 + 0.15, x1 - 0.15, top + 0.1, top + 0.16, z - 0.285, z - 0.28, "#ffffff");
    for (const n of [-1, 0, 1]) {
      const cx = platform.x + n * (platform.width / 3.2);
      drawBox(ctx, cx - 0.07, cx + 0.07, top + 0.3, top + 0.38, z - 0.2, z + 0.2, "#e24b4b");
    }
  }

  // 南北極的船：紅色（或藍、橘、綠）船身，船尾有小駕駛室與煙囪。
  function drawBoat(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const d = platform.direction;
    const hull = platform.color || "#d9473f";
    const bow = d > 0 ? x1 : x0;
    const stern = d > 0 ? x0 : x1;
    flat(ctx, x0 + 0.06, x1 + 0.3, top + 0.004, z - 0.26, z + 0.4, "rgba(8,40,60,.3)");
    // 船首尖角
    const bowTip0 = d > 0 ? bow : bow - 0.32;
    const bowTip1 = d > 0 ? bow + 0.32 : bow;
    drawBox(ctx, bowTip0, bowTip1, top - 0.04, top + 0.26, z - 0.18, z + 0.18, hull, { top: "#c9a77a" });
    drawBox(ctx, x0, x1, top - 0.04, top + 0.28, z - 0.32, z + 0.32, hull, { top: "#c9a77a", side: shade(hull, 0.7) });
    drawBox(ctx, x0, x1, top + 0.17, top + 0.22, z - 0.325, z - 0.32, "#f6f8fa");
    // 駕駛室與煙囪
    const c0 = d > 0 ? stern + 0.12 : stern - 0.72;
    drawBox(ctx, c0, c0 + 0.6, top + 0.28, top + 0.62, z - 0.22, z + 0.22, "#f6f8fa", { top: "#ffffff", side: "#cfd8de" });
    drawBox(ctx, c0 + 0.08, c0 + 0.52, top + 0.4, top + 0.54, z - 0.225, z - 0.22, "#3d5a73");
    drawBox(ctx, c0 - 0.03, c0 + 0.63, top + 0.62, top + 0.68, z - 0.26, z + 0.26, hull);
    drawBox(ctx, c0 + 0.22, c0 + 0.38, top + 0.68, top + 0.9, z - 0.07, z + 0.07, "#e8643c", { top: "#2d383d" });
    drawBox(ctx, c0 + 0.22, c0 + 0.38, top + 0.84, top + 0.9, z - 0.075, z + 0.075, "#2d383d");
  }

  // 叢林的漂流樹幹：粗糙的樹皮、斷面年輪，上面長著青苔和小嫩葉。
  function drawTrunk(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,45,30,.3)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.3, z - 0.3, z + 0.3, "#7a5333", { top: "#98693f", side: "#573a22" });
    drawBox(ctx, x0 - 0.03, x0, top - 0.02, top + 0.28, z - 0.24, z + 0.24, "#c9a06a", { top: "#dfba86", side: "#a07c4c" });
    drawBox(ctx, x1, x1 + 0.03, top - 0.02, top + 0.28, z - 0.24, z + 0.24, "#c9a06a", { top: "#dfba86", side: "#a07c4c" });
    flat(ctx, x0 + 0.1, x1 - 0.1, top + 0.304, z - 0.14, z - 0.1, "rgba(60,36,20,.5)");
    flat(ctx, x0 + 0.1, x1 - 0.1, top + 0.304, z + 0.06, z + 0.1, "rgba(60,36,20,.5)");
    drawBox(ctx, x0 + 0.3, x0 + 0.75, top + 0.3, top + 0.34, z - 0.18, z + 0.1, "#4a9b45", { top: "#65b85c", side: "#357a35" });
    drawBox(ctx, x1 - 0.55, x1 - 0.3, top + 0.3, top + 0.4, z - 0.05, z + 0.05, "#3f9b4a", { top: "#5cc062" });
    drawBox(ctx, x1 - 0.5, x1 - 0.4, top + 0.4, top + 0.5, z - 0.03, z + 0.03, "#5cc062");
  }

  // 睡蓮葉：圓圓的綠葉有缺口，有的葉子上開著粉紅色的蓮花。
  function drawLily(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const cx = platform.x;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,45,30,.28)");
    drawBox(ctx, x0 + 0.12, x1 - 0.12, top - 0.02, top + 0.1, z - 0.34, z + 0.34, "#3f9b4a", { top: "#5cc062", side: "#2c7a38" });
    drawBox(ctx, x0, x1, top - 0.02, top + 0.1, z - 0.26, z + 0.26, "#3f9b4a", { top: "#5cc062", side: "#2c7a38" });
    flat(ctx, x0 + 0.2, x1 - 0.2, top + 0.104, z - 0.02, z + 0.02, "rgba(30,100,50,.45)");
    flat(ctx, cx - 0.02, cx + 0.02, top + 0.104, z - 0.25, z + 0.25, "rgba(30,100,50,.45)");
    flat(ctx, cx, x1 - 0.03, top + 0.108, z + 0.02, z + 0.1, "#43956f");
    if (platform.color === "#d9473f" || platform.color === "#2f8f83") {
      const fx = x0 + platform.width * 0.3;
      drawBox(ctx, fx - 0.13, fx + 0.13, top + 0.1, top + 0.17, z - 0.11, z + 0.11, "#f7a3c4", { top: "#ffc2da", side: "#d9769d" });
      drawBox(ctx, fx - 0.08, fx + 0.08, top + 0.17, top + 0.25, z - 0.07, z + 0.07, "#ffd1e2", { top: "#ffe8f0" });
      drawBox(ctx, fx - 0.03, fx + 0.03, top + 0.25, top + 0.29, z - 0.03, z + 0.03, "#ffd54a");
    }
  }

  // 火山的黑曜石：黑色的玻璃岩塊，底下透出岩漿的紅光，頂上有尖尖的結晶。
  function drawObsidian(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const cx = platform.x;
    flat(ctx, x0 - 0.08, x1 + 0.08, top + 0.004, z - 0.36, z + 0.42, "rgba(255,120,40,.38)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.3, z - 0.3, z + 0.3, "#2a2433", { top: "#4b4260", side: "#171320" });
    drawBox(ctx, x0 + 0.12, x1 - 0.12, top + 0.3, top + 0.38, z - 0.2, z + 0.2, "#38304a", { top: "#6d5f90", side: "#211b2e" });
    flat(ctx, x0 + 0.18, x1 - 0.5, top + 0.384, z - 0.1, z - 0.05, "rgba(200,180,255,.5)");
    drawBox(ctx, cx - 0.08, cx + 0.08, top + 0.38, top + 0.66, z - 0.08, z + 0.08, "#2a2433", { top: "#6d5f90", side: "#171320" });
    drawBox(ctx, cx + 0.2, cx + 0.3, top + 0.38, top + 0.52, z - 0.05, z + 0.05, "#38304a", { top: "#8b7bb5" });
    flat(ctx, x0 + 0.05, x1 - 0.05, top + 0.304, z - 0.3, z - 0.28, "rgba(255,140,60,.5)");
  }

  // 萬聖夜的棺材：深色木頭、兩頭窄中間寬，蓋子上有金色十字。
  function drawCoffin(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const cx = platform.x;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(20,10,40,.34)");
    drawBox(ctx, x0 + 0.22, x1 - 0.22, top - 0.04, top + 0.26, z - 0.3, z + 0.3, "#5a3b2a", { top: "#7a5238", side: "#3d261b" });
    drawBox(ctx, x0, x0 + 0.22, top - 0.04, top + 0.24, z - 0.2, z + 0.2, "#5a3b2a", { top: "#7a5238", side: "#3d261b" });
    drawBox(ctx, x1 - 0.22, x1, top - 0.04, top + 0.24, z - 0.2, z + 0.2, "#5a3b2a", { top: "#7a5238", side: "#3d261b" });
    drawBox(ctx, cx - 0.04, cx + 0.04, top + 0.26, top + 0.29, z - 0.18, z + 0.18, "#d9b44a");
    drawBox(ctx, cx - 0.14, cx + 0.14, top + 0.26, top + 0.29, z - 0.04, z + 0.0, "#d9b44a");
    flat(ctx, x0 + 0.1, x1 - 0.1, top + 0.262, z - 0.26, z - 0.23, "rgba(20,10,10,.4)");
  }

  // 萬聖夜的大南瓜：橘色圓滾滾，正面有發光的鬼臉。
  function drawPumpkinFloat(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const cx = platform.x;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(20,10,40,.34)");
    drawBox(ctx, x0 + 0.1, x1 - 0.1, top - 0.04, top + 0.36, z - 0.3, z + 0.3, "#f08a24", { top: "#ffa94a", side: "#c4691a" });
    drawBox(ctx, x0, x1, top, top + 0.3, z - 0.24, z + 0.24, "#f08a24", { top: "#ffa94a", side: "#c4691a" });
    for (const n of [-1, 0, 1]) {
      const rx = cx + n * (platform.width / 3.2);
      drawBox(ctx, rx - 0.015, rx + 0.015, top - 0.02, top + 0.36, z - 0.305, z - 0.3, "#c4691a");
    }
    drawBox(ctx, cx - 0.06, cx + 0.06, top + 0.36, top + 0.5, z - 0.06, z + 0.06, "#3f7f3a", { top: "#5aa04f" });
    drawBox(ctx, cx - 0.3, cx - 0.14, top + 0.2, top + 0.3, z - 0.31, z - 0.3, "#ffd34a");
    drawBox(ctx, cx + 0.14, cx + 0.3, top + 0.2, top + 0.3, z - 0.31, z - 0.3, "#ffd34a");
    drawBox(ctx, cx - 0.2, cx + 0.2, top + 0.06, top + 0.12, z - 0.31, z - 0.3, "#ffd34a");
    drawBox(ctx, cx - 0.12, cx - 0.06, top + 0.12, top + 0.16, z - 0.31, z - 0.3, "#ffd34a");
    drawBox(ctx, cx + 0.06, cx + 0.12, top + 0.12, top + 0.16, z - 0.31, z - 0.3, "#ffd34a");
  }

  // 聖誕的雪橇：紅色車身、金色滑板，載著一堆禮物。
  function drawSleigh(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const d = platform.direction;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(8,40,70,.3)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.05, z - 0.3, z - 0.24, "#e0b83a", { top: "#ffe27a", side: "#a88620" });
    drawBox(ctx, x0, x1, top - 0.04, top + 0.05, z + 0.24, z + 0.3, "#e0b83a", { top: "#ffe27a", side: "#a88620" });
    const bow = d > 0 ? x1 - 0.18 : x0;
    drawBox(ctx, bow, bow + 0.18, top + 0.05, top + 0.28, z - 0.3, z - 0.24, "#e0b83a", { top: "#ffe27a" });
    drawBox(ctx, bow, bow + 0.18, top + 0.05, top + 0.28, z + 0.24, z + 0.3, "#e0b83a", { top: "#ffe27a" });
    drawBox(ctx, x0 + 0.1, x1 - 0.1, top + 0.05, top + 0.3, z - 0.27, z + 0.27, "#d9372f", { top: "#ef5a4e", side: "#a82620" });
    drawBox(ctx, x0 + 0.1, x1 - 0.1, top + 0.3, top + 0.34, z - 0.28, z + 0.28, "#f6f8fa", { top: "#ffffff", side: "#cfdde8" });
    const cx = platform.x;
    const gap = platform.width / 3.4;
    const gifts = [["#2fa36b", "#ffd54a"], ["#3a7bd9", "#ffffff"], ["#f08a3c", "#d9372f"]];
    for (let n = -1; n <= 1; n += 1) {
      if (platform.width < 2.6 && n === 1) {
        continue;
      }
      const gx = cx + n * gap;
      const hh = n === 0 ? 0.34 : 0.26;
      const g = gifts[n + 1];
      drawBox(ctx, gx - 0.17, gx + 0.17, top + 0.34, top + 0.34 + hh, z - 0.17, z + 0.17, g[0]);
      drawBox(ctx, gx - 0.03, gx + 0.03, top + 0.34, top + 0.34 + hh + 0.01, z - 0.175, z + 0.175, g[1]);
      drawBox(ctx, gx - 0.17, gx + 0.17, top + 0.34 + hh * 0.5, top + 0.34 + hh * 0.5 + 0.03, z - 0.175, z - 0.17, g[1]);
    }
  }


  // 固定的石頭：灰色岩塊，多數長著青苔；南北極與聖誕的石頭頂上蓋著白雪。
  function drawRock(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const cx = platform.x;
    const snowy = row.theme === "polar" || row.theme === "xmas";
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,40,50,.3)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.26, z - 0.3, z + 0.3, "#8d9498", { top: "#a8b0b4", side: "#656c70" });
    drawBox(ctx, x0 + 0.18, x1 - 0.18, top + 0.26, top + 0.38, z - 0.2, z + 0.2, "#9ba2a6", { top: "#b6bec2", side: "#70777b" });
    if (snowy) {
      drawBox(ctx, x0 + 0.1, x1 - 0.1, top + 0.26, top + 0.32, z - 0.26, z + 0.26, "#ffffff", { top: "#ffffff", side: "#d6e6f0" });
      drawBox(ctx, x0 + 0.24, x1 - 0.24, top + 0.38, top + 0.43, z - 0.16, z + 0.16, "#ffffff", { top: "#ffffff", side: "#d6e6f0" });
    } else {
      drawBox(ctx, x0 + 0.08, x0 + 0.5, top + 0.26, top + 0.3, z - 0.22, z + 0.1, "#5aa04f", { top: "#72bb64", side: "#3f7f3a" });
      drawBox(ctx, cx + 0.1, x1 - 0.1, top + 0.38, top + 0.41, z - 0.12, z + 0.12, "#5aa04f", { top: "#72bb64" });
    }
    flat(ctx, x0 + 0.1, x0 + 0.5, top + 0.264, z - 0.3, z - 0.28, "rgba(40,50,56,.4)");
  }

  // 侏羅紀的化石石頭：土色岩塊上露出一小段恐龍肋骨與頭骨，呼應火山的化石。
  function drawFossilStone(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const BONE = "#efe6d2";
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,40,50,.3)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.26, z - 0.3, z + 0.3, "#9a8260", { top: "#b79d76", side: "#6f5c42" });
    drawBox(ctx, x0 + 0.12, x1 - 0.12, top + 0.26, top + 0.3, z - 0.22, z + 0.22, "#a68c68", { top: "#c2a77f" });
    const narrow = platform.width < 1.4;
    const ribs = narrow ? 2 : 4;
    for (let i = 0; i < ribs; i += 1) {
      const rx = x0 + (narrow ? 0.16 : 0.28) + i * (narrow ? 0.16 : 0.2);
      drawBox(ctx, rx, rx + 0.05, top + 0.3, top + 0.44 - Math.abs(i - (ribs - 1) / 2) * 0.04, z - 0.14, z - 0.09, BONE, { top: "#fff8e6" });
    }
    const sk0 = narrow ? x1 - 0.4 : x1 - 0.5;
    drawBox(ctx, x0 + 0.12, sk0, top + 0.3, top + 0.35, z - 0.04, z + 0.04, BONE);
    drawBox(ctx, sk0, x1 - (narrow ? 0.1 : 0.16), top + 0.3, top + 0.44, z - 0.12, z + 0.12, BONE, { top: "#fff8e6" });
    drawBox(ctx, x1 - (narrow ? 0.26 : 0.36), x1 - (narrow ? 0.2 : 0.3), top + 0.37, top + 0.42, z - 0.125, z - 0.12, "#3a3033");
  }

  // 踏上荷葉、木頭等漂浮物時會「下沉一點再浮回來」：各種踏腳處下沉的深度（石頭類不會沉）。
  const DIP_DEPTH = {
    lily: 0.12, trunk: 0.09, boat: 0.06, canoe: 0.07, yakata: 0.05, banana: 0.08,
    pumpkin: 0.08, coffin: 0.06, sleigh: 0.05, ice: 0.06,
    rock: 0, fossil: 0, obsidian: 0
  };
  const DIP_MS = 460;
  const DIP_DOWN_MS = 100;

  // 目前這個踏腳處下沉了多少（0 = 原位）：先快速下沉，再帶一點彈性浮回原位。
  function platformDip(platform) {
    if (!platform || !platform.dipAt) {
      return 0;
    }
    const age = performance.now() - platform.dipAt;
    if (age <= 0 || age >= DIP_MS) {
      return 0;
    }
    const depth = platform.dipDepth || 0;
    if (age < DIP_DOWN_MS) {
      return depth * Math.sin((age / DIP_DOWN_MS) * Math.PI / 2);
    }
    const u = (age - DIP_DOWN_MS) / (DIP_MS - DIP_DOWN_MS);
    return depth * Math.pow(1 - u, 2) * Math.cos(u * Math.PI * 1.5);
  }

  function startPlatformDip(platform) {
    const depth = DIP_DEPTH[platform.kind];
    platform.dipDepth = depth === undefined ? 0.08 : depth;
    // 稍微延後，等角色跳到落地的瞬間才開始下沉。
    platform.dipAt = platform.dipDepth > 0 ? performance.now() + 110 : 0;
  }

  function drawLog(ctx, platform, row, top) {
    const sunk = top - platformDip(platform);
    drawLogBody(ctx, platform, row, sunk);
    drawPlatformLight(ctx, platform, row, sunk);
  }

  function drawLogBody(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    const themed = { trunk: drawTrunk, lily: drawLily, obsidian: drawObsidian, coffin: drawCoffin, pumpkin: drawPumpkinFloat, sleigh: drawSleigh, rock: drawRock, fossil: drawFossilStone };
    if (themed[platform.kind]) {
      themed[platform.kind](ctx, platform, row, top);
      return;
    }
    if (platform.kind === "yakata") {
      drawYakata(ctx, platform, row, top);
      return;
    }
    if (platform.kind === "canoe") {
      drawCanoe(ctx, platform, row, top);
      return;
    }
    if (platform.kind === "banana") {
      drawBanana(ctx, platform, row, top);
      return;
    }
    if (isPolar(row.theme) || row.theme === "xmas") {
      if (platform.kind === "boat") {
        drawBoat(ctx, platform, row, top);
        return;
      }
      // 極地：浮冰塊取代漂流木。
      flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(8,40,60,.3)");
      drawBox(ctx, x0, x1, top - 0.04, top + 0.22, z - 0.32, z + 0.32, "#cfe6f2", { top: "#eaf7fd", side: "#9fc3d6" });
      drawBox(ctx, x0 + 0.1, x1 - 0.1, top + 0.22, top + 0.28, z - 0.22, z + 0.22, "#ffffff", { top: "#ffffff", side: "#dcebf4" });
      flat(ctx, x0 + 0.2, x1 - 0.3, top + 0.284, z - 0.08, z - 0.04, "rgba(150,195,220,.55)");
      return;
    }
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,45,50,.28)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.28, z - 0.3, z + 0.3, "#9b7044", { top: "#b88a58", side: "#6f4d2d" });
    flat(ctx, x0 + 0.12, x1 - 0.12, top + 0.284, z - 0.1, z - 0.04, "rgba(255,225,172,.38)");
  }

  // 裝飾物件：依亂數挑選款式與大小，讓每一排的風景都不太一樣。
  function drawDecor(ctx, row, item, top) {
    const x = item.x;
    const z = row.z + (item.zo || 0);
    const k = item.s;
    const r = item.r;
    const ping = (kind, vol) => ambDecor(kind, x, z, vol);
    // swayOn 為 true 的樹木、花草會隨風搖晃（以方塊底部高度決定晃動量，樹幹底部不動、樹冠晃最多）。
    let swayOn = false;
    const bx = (dx0, dx1, dy0, dy1, dz0, dz1, color, o) => {
      const sw = swayOn ? windSway(x + z * 0.7, dy0 + (dy1 - dy0) * 0.35) : 0;
      drawBox(ctx, x + (dx0 + sw) * k, x + (dx1 + sw) * k, top + dy0 * k, top + dy1 * k, z + dz0 * k, z + dz1 * k, color, o);
    };
    // bs：以 ox 為中心、sc 倍縮放的方塊（用來畫成群的小物件）。
    const bs = (ox, sc, dx0, dx1, dy0, dy1, dz0, dz1, color, o) =>
      bx(ox + dx0 * sc, ox + dx1 * sc, dy0 * sc, dy1 * sc, dz0 * sc, dz1 * sc, color, o);
    // 夜間燈光：lt 圓形光暈、lp 貼地光圈、lr 發亮的窗戶／招牌（座標都跟著物件的位置與縮放）。
    const lt = (dx, dy, dz, rad, col, a, fl) => addLight(x + dx * k, top + dy * k, z + dz * k, rad * k, col, a, { flick: fl });
    const lp = (dx, rad, col, a) => addLight(x + dx * k, top + 0.01, z, rad * k, col, a, { pool: true });
    const lr = (dx0, dx1, dy0, dy1, dz, col, a) => addRectLight(x + dx0 * k, x + dx1 * k, top + dy0 * k, top + dy1 * k, z + dz * k, col, a);
    const penguin = (ox, sc) => {
      ping("penguin", 1);
      bs(ox, sc, -0.12, -0.02, 0, 0.05, -0.2, -0.04, "#f39a43");
      bs(ox, sc, 0.02, 0.12, 0, 0.05, -0.2, -0.04, "#f39a43");
      bs(ox, sc, -0.17, 0.17, 0.05, 0.62, -0.13, 0.13, "#2b3a4d", { top: "#3a4c62", side: "#1f2b3a" });
      bs(ox, sc, -0.1, 0.1, 0.1, 0.52, -0.16, -0.13, "#f6f8fa");
      bs(ox, sc, -0.23, -0.17, 0.25, 0.55, -0.06, 0.08, "#243242");
      bs(ox, sc, 0.17, 0.23, 0.25, 0.55, -0.06, 0.08, "#243242");
      bs(ox, sc, -0.13, 0.13, 0.62, 0.86, -0.12, 0.12, "#243242", { top: "#33465c" });
      bs(ox, sc, -0.12, 0.12, 0.64, 0.7, -0.14, -0.12, "#f4c84a");
      bs(ox, sc, -0.04, 0.04, 0.7, 0.76, -0.2, -0.12, "#f39a43");
      bs(ox, sc, -0.09, -0.05, 0.77, 0.81, -0.14, -0.12, "#ffffff");
      bs(ox, sc, 0.05, 0.09, 0.77, 0.81, -0.14, -0.12, "#ffffff");
    };
    flat(ctx, x - 0.3 * k, x + 0.6 * k, top + 0.004, z - 0.25 * k, z + 0.45 * k, "rgba(24,40,28,.17)");

    if (row.theme === "jungle") {
      const VINE = "#3f9a45";
      const list = [
        () => { ping("parrot", 0.8); swayOn = true; // 巨木與垂下的藤蔓
          bx(-0.6, -0.25, 0, 0.6, -0.3, 0.3, "#5e3f27");
          bx(0.25, 0.6, 0, 0.6, -0.3, 0.3, "#5e3f27");
          bx(-0.3, 0.3, 0, 2.4, -0.3, 0.3, "#6b4a2e", { top: "#85603c", side: "#4a3220" });
          bx(-1.0, 1.0, 2.4, 2.85, -1.0, 1.0, "#2c8443", { top: "#3f9c58", side: "#1f6232" });
          bx(-0.7, 0.7, 2.85, 3.3, -0.7, 0.7, "#349650", { top: "#4cb06a", side: "#256f38" });
          bx(-0.8, -0.74, 1.3, 2.4, -1.03, -0.97, VINE);
          bx(0.0, 0.06, 0.9, 2.4, -1.03, -0.97, "#2f8a3a");
          bx(0.7, 0.76, 1.5, 2.4, -1.03, -0.97, VINE);
          bx(-0.84, -0.7, 1.2, 1.3, -1.04, -0.96, "#5cc06a");
          bx(-0.04, 0.1, 0.8, 0.9, -1.04, -0.96, "#5cc06a");
        },
        () => { ping("monkey", 0.9); swayOn = true; // 樹上的猴子
          bx(-0.12, 0.12, 0, 1.0, -0.12, 0.12, "#7a5233");
          bx(-0.6, 0.6, 1.0, 1.45, -0.6, 0.6, "#3f9d4d", { top: "#58b768", side: "#2c7a38" });
          bx(-0.36, 0.36, 1.45, 1.8, -0.36, 0.36, "#4aad5a", { top: "#68c678" });
          const b = Math.abs(Math.sin(fxT * 0.004 + r * 9)) * 0.08;
          bx(0.05, 0.3, 1.8 + b, 2.1 + b, -0.12, 0.12, "#8a5a36", { top: "#a06c42" });
          bx(0.08, 0.26, 2.1 + b, 2.3 + b, -0.1, 0.1, "#8a5a36", { top: "#a06c42" });
          bx(0.12, 0.22, 2.13 + b, 2.23 + b, -0.11, -0.1, "#e8c9a0");
          bx(0.3, 0.38, 1.85 + b, 2.25 + b, -0.03, 0.03, "#6e4527");
        },
        () => { swayOn = true; // 長滿藤蔓的樹
          bx(-0.1, 0.1, 0, 1.6, -0.1, 0.1, "#7a5233");
          bx(-0.7, 0.7, 1.6, 2.0, -0.7, 0.7, "#348f48", { top: "#4ba85f", side: "#25703a" });
          for (const dx of [-0.6, -0.3, 0, 0.3, 0.6]) {
            bx(dx - 0.03, dx + 0.03, 0.1 + Math.abs(dx) * 0.3, 1.6, -0.74, -0.68, "#3f9a45");
          }
        },
        () => { swayOn = true; // 大葉植物
          bx(-0.04, 0.04, 0, 0.9, -0.04, 0.04, "#4f8f3a");
          bx(-0.7, 0.7, 0.9, 0.96, -0.1, 0.1, "#4fb35c", { top: "#6ccb78" });
          bx(-0.1, 0.1, 0.9, 0.96, -0.7, 0.7, "#4fb35c", { top: "#6ccb78" });
          bx(0.45, 0.8, 0.7, 0.9, -0.1, 0.1, "#3f9d4d");
          bx(-0.8, -0.45, 0.7, 0.9, -0.1, 0.1, "#3f9d4d");
        },
        () => { ping("buzz", 0.6); swayOn = true; // 蕨叢與花
          bx(-0.4, 0.4, 0, 0.3, -0.3, 0.3, "#3f9a45", { top: "#58b765" });
          bx(-0.25, 0.25, 0.3, 0.5, -0.2, 0.2, "#58b765");
          bx(0.1, 0.2, 0.5, 0.6, -0.05, 0.05, "#ff6f91");
          bx(-0.2, -0.1, 0.5, 0.58, 0, 0.1, "#ffd24a");
        },
        () => { // 長滿青苔的石頭
          bx(-0.45, 0.45, 0, 0.4, -0.35, 0.35, "#7a8478", { top: "#8fb078" });
          bx(-0.3, 0.2, 0.4, 0.62, -0.22, 0.22, "#8a9488", { top: "#9ac27e" });
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "volcano") {
      const BONE = "#efe6d2";
      const list = [
        () => { ping("volcano", 1); // 會噴發的火山
          bx(-0.95, 0.95, 0, 0.5, -0.95, 0.95, "#4a3f42", { top: "#5a4e52", side: "#2f2729" });
          bx(-0.68, 0.68, 0.5, 1.0, -0.68, 0.68, "#554a4e", { top: "#665a5e", side: "#352d30" });
          bx(-0.44, 0.44, 1.0, 1.4, -0.44, 0.44, "#625659", { top: "#756a6e", side: "#3d3436" });
          bx(-0.3, 0.3, 1.4, 1.46, -0.3, 0.3, "#ff6a2a", { top: "#ffb347", side: "#d9501a" });
          bx(-0.08, 0.08, 0.7, 1.4, -0.69, -0.67, "#ff7a30");
          bx(0.2, 0.3, 0.5, 1.0, -0.7, -0.68, "#ff7a30");
          for (let n = 0; n < 6; n += 1) {
            const p = (fxT * 0.0007 + n * 0.2 + r * 3) % 1;
            const ex = Math.sin(n * 2.1 + r * 5) * p * 0.6;
            bx(ex - 0.05, ex + 0.05, 1.46 + p * 1.4, 1.58 + p * 1.4, -0.05, 0.05, p < 0.5 ? "#ffb347" : "#ff6a2a");
          }
          for (let n = 0; n < 3; n += 1) {
            const p = (fxT * 0.0004 + n * 0.33 + r) % 1;
            const sm = 0.18 + p * 0.3;
            bx(-sm + (n - 1) * 0.1, sm + (n - 1) * 0.1, 1.9 + p * 1.2, 1.9 + p * 1.2 + sm * 1.2, -sm, sm, "#6f676a", { top: "#8a8286", side: "#58504f" });
          }
        },
        () => { // 恐龍化石
          bx(-0.85, 0.85, 0, 0.1, -0.3, 0.3, "#5a4e50", { top: "#6a5e60" });
          bx(-0.7, 0.5, 0.1, 0.18, -0.04, 0.04, BONE);
          for (let i = 0; i < 6; i += 1) {
            const rx = -0.55 + i * 0.2;
            bx(rx, rx + 0.05, 0.1, 0.5 - Math.abs(i - 2.5) * 0.06, -0.13, -0.09, BONE);
          }
          bx(0.5, 0.98, 0.1, 0.34, -0.14, 0.14, BONE, { top: "#fff8e6" });
          bx(0.72, 0.8, 0.22, 0.3, -0.145, -0.14, "#3a3033");
          bx(0.9, 0.98, 0.1, 0.14, -0.145, 0.145, "#ffffff");
          bx(-1.2, -0.7, 0.1, 0.16, -0.03, 0.03, BONE);
          bx(-1.5, -1.2, 0.1, 0.13, -0.02, 0.02, BONE);
        },
        () => { ping("crystal", 0.7); // 黑曜石結晶
          bx(-0.35, 0.35, 0, 0.3, -0.3, 0.3, "#2a2433", { top: "#4b4260", side: "#171320" });
          bx(-0.2, 0.0, 0.3, 1.0, -0.12, 0.12, "#2a2433", { top: "#6d5f90", side: "#171320" });
          bx(0.05, 0.25, 0.3, 0.7, -0.1, 0.1, "#38304a", { top: "#8b7bb5", side: "#211b2e" });
        },
        () => { ping("crackle", 0.8); // 有岩漿裂縫的岩堆
          bx(-0.5, 0.5, 0, 0.45, -0.38, 0.38, "#4a3f42", { top: "#5a4e52", side: "#2f2729" });
          bx(-0.3, 0.3, 0.45, 0.7, -0.24, 0.24, "#554a4e", { top: "#665a5e" });
          bx(-0.2, 0.2, 0.1, 0.45, -0.385, -0.38, "#ff6a2a");
          bx(0.0, 0.08, 0.3, 0.7, -0.245, -0.24, "#ff7a30");
        },
        () => { swayOn = true; // 燒焦的枯樹
          bx(-0.1, 0.1, 0, 1.3, -0.1, 0.1, "#2b2426");
          bx(-0.55, -0.1, 0.9, 0.98, -0.05, 0.05, "#2b2426");
          bx(0.1, 0.6, 1.05, 1.13, -0.05, 0.05, "#2b2426");
          bx(-0.55, -0.47, 0.98, 1.4, -0.04, 0.04, "#2b2426");
          bx(0.52, 0.6, 1.13, 1.5, -0.04, 0.04, "#2b2426");
        },
        () => { ping("lava", 0.9); // 小岩漿池
          flat(ctx, x - 0.5 * k, x + 0.5 * k, top + 0.01, z - 0.32 * k, z + 0.32 * k, "#ff6a2a");
          flat(ctx, x - 0.3 * k, x + 0.3 * k, top + 0.012, z - 0.18 * k, z + 0.18 * k, "#ffb347");
          bx(-0.55, 0.55, 0, 0.08, -0.38, -0.32, "#4a3f42");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "jurassic") {
      const BONE = "#efe6d2";
      const FERN = "#3f9a45";
      const sway = Math.sin(fxT * 0.002 + r * 9) * 0.06;
      const list = [
        () => { ping("ptero", 0.6); swayOn = true; // 巨大的樹蕨
          bx(-0.12, 0.12, 0, 1.5, -0.12, 0.12, "#6b4a2e", { top: "#85603c", side: "#4a3220" });
          bx(-0.9, 0.9, 1.5, 1.58, -0.12, 0.12, FERN, { top: "#5cc062" });
          bx(-0.12, 0.12, 1.5, 1.58, -0.9, 0.9, FERN, { top: "#5cc062" });
          bx(0.8 + sway, 1.2 + sway, 1.28, 1.5, -0.1, 0.1, "#34853d");
          bx(-1.2 - sway, -0.8 - sway, 1.28, 1.5, -0.1, 0.1, "#34853d");
          bx(-0.1, 0.1, 1.28, 1.5, -1.2 - sway, -0.8 - sway, "#34853d");
          bx(-0.1, 0.1, 1.5, 1.7, -0.1, 0.1, "#5cc062");
        },
        () => { swayOn = true; // 蘇鐵（像棕櫚的古老植物）
          bx(-0.2, 0.2, 0, 0.8, -0.2, 0.2, "#7a5a3a", { top: "#946f48", side: "#573f28" });
          bx(-0.21, 0.21, 0.2, 0.26, -0.21, 0.21, "#5e4429");
          bx(-0.21, 0.21, 0.45, 0.51, -0.21, 0.21, "#5e4429");
          bx(-0.75, 0.75, 0.8, 0.9, -0.1, 0.1, "#3f9a45", { top: "#5cc062" });
          bx(-0.1, 0.1, 0.8, 0.9, -0.75, 0.75, "#3f9a45", { top: "#5cc062" });
          bx(-0.5, 0.5, 0.9, 1.05, -0.5, 0.5, "#4aa650", { top: "#68c872" });
        },
        () => { swayOn = true; // 蕨叢
          bx(-0.5, 0.5, 0, 0.25, -0.35, 0.35, "#3f9a45", { top: "#5cc062", side: "#2c7a38" });
          for (let i = 0; i < 5; i += 1) {
            const fx = -0.4 + i * 0.2;
            bx(fx - 0.03, fx + 0.03, 0.25, 0.55 + (i % 2) * 0.15, -0.03 + sway * (i - 2) * 0.3, 0.03, "#4fb35c");
          }
        },
        () => { // 恐龍化石（呼應火山）
          bx(-0.85, 0.85, 0, 0.1, -0.3, 0.3, "#8a7556", { top: "#a38c68" });
          bx(-0.7, 0.5, 0.1, 0.18, -0.04, 0.04, BONE);
          for (let i = 0; i < 6; i += 1) {
            const rx = -0.55 + i * 0.2;
            bx(rx, rx + 0.05, 0.1, 0.5 - Math.abs(i - 2.5) * 0.06, -0.13, -0.09, BONE);
          }
          bx(0.5, 0.98, 0.1, 0.34, -0.14, 0.14, BONE, { top: "#fff8e6" });
          bx(0.72, 0.8, 0.22, 0.3, -0.145, -0.14, "#3a3033");
          bx(-1.2, -0.7, 0.1, 0.16, -0.03, 0.03, BONE);
        },
        () => { ping("volcano", 0.6); // 遠方冒煙的小火山
          bx(-0.8, 0.8, 0, 0.45, -0.8, 0.8, "#5a4a44", { top: "#6a5a54", side: "#3a2e2a" });
          bx(-0.55, 0.55, 0.45, 0.9, -0.55, 0.55, "#65544d", { top: "#776660", side: "#40332f" });
          bx(-0.28, 0.28, 0.9, 0.96, -0.28, 0.28, "#ff6a2a", { top: "#ffb347", side: "#d9501a" });
          for (let n = 0; n < 3; n += 1) {
            const p = (fxT * 0.0004 + n * 0.33 + r) % 1;
            const sm = 0.16 + p * 0.3;
            bx(-sm + (n - 1) * 0.1, sm + (n - 1) * 0.1, 1.1 + p * 1.2, 1.1 + p * 1.2 + sm * 1.2, -sm, sm, "#8d8480", { top: "#aaa29e", side: "#6e6662" });
          }
        },
        () => { ping("chirp", 0.8); // 恐龍蛋巢
          bx(-0.5, 0.5, 0, 0.12, -0.34, 0.34, "#8a6a3a", { top: "#a8854c", side: "#5e4726" });
          const egg = (ex, ez, h) => {
            bx(ex - 0.13, ex + 0.13, 0.1, 0.1 + h, ez - 0.13, ez + 0.13, "#f3ecd2", { top: "#ffffff", side: "#cfc6a4" });
            bx(ex - 0.04, ex + 0.04, 0.1 + h * 0.5, 0.1 + h * 0.5 + 0.05, ez - 0.135, ez - 0.13, "#8fb06a");
          };
          egg(-0.25, 0, 0.3);
          egg(0.15, -0.08, 0.34);
          egg(0.05, 0.14, 0.28);
        },
        () => { // 菊石化石
          bx(-0.45, 0.45, 0, 0.14, -0.32, 0.32, "#8f8570", { top: "#aaa088", side: "#665e4e" });
          bx(-0.3, 0.3, 0.14, 0.22, -0.2, 0.2, "#a79c82", { top: "#c2b79c" });
          bx(-0.18, 0.18, 0.22, 0.26, -0.1, 0.1, "#8f8570");
          bx(-0.06, 0.06, 0.26, 0.29, -0.03, 0.03, "#efe6d2");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "halloween") {
      const STONE = "#9aa0ad";
      const bat = (ox, oy) => {
      ping("bat", 0.9);
        const f = Math.sin(fxT * 0.02 + ox * 9 + r * 7) * 0.07;
        bx(ox - 0.05, ox + 0.05, oy, oy + 0.07, -0.04, 0.04, "#2b2438");
        bx(ox - 0.22, ox - 0.05, oy + f, oy + 0.05 + f, -0.03, 0.03, "#3d3354");
        bx(ox + 0.05, ox + 0.22, oy + f, oy + 0.05 + f, -0.03, 0.03, "#3d3354");
      };
      const pumpkin = (ox, sc) => {
        bs(ox, sc, -0.22, 0.22, 0, 0.3, -0.2, 0.2, "#f08a24", { top: "#ffa94a", side: "#c4691a" });
        bs(ox, sc, -0.03, 0.03, 0.3, 0.4, -0.03, 0.03, "#3f7f3a");
        bs(ox, sc, -0.14, -0.06, 0.16, 0.24, -0.205, -0.2, "#ffd34a");
        bs(ox, sc, 0.06, 0.14, 0.16, 0.24, -0.205, -0.2, "#ffd34a");
        bs(ox, sc, -0.1, 0.1, 0.06, 0.1, -0.205, -0.2, "#ffd34a");
      };
      const list = [
        () => { ping("crow", 0.8); swayOn = true; // 枯樹與蝙蝠
          bx(-0.12, 0.12, 0, 1.4, -0.12, 0.12, "#3a2e2c");
          bx(-0.65, -0.1, 1.0, 1.08, -0.05, 0.05, "#3a2e2c");
          bx(0.1, 0.7, 1.2, 1.28, -0.05, 0.05, "#3a2e2c");
          bx(-0.65, -0.55, 1.08, 1.6, -0.04, 0.04, "#3a2e2c");
          bx(0.6, 0.7, 1.28, 1.8, -0.04, 0.04, "#3a2e2c");
          bat(0.5, 2.0);
          bat(-0.4, 1.8);
        },
        () => { ping("moan", 0.8); // 墓園：墓碑與十字架
          bx(-0.75, -0.4, 0, 0.55, -0.06, 0.06, STONE, { top: "#b8bdc9", side: "#6e7482" });
          bx(-0.72, -0.43, 0.55, 0.65, -0.06, 0.06, STONE, { top: "#b8bdc9", side: "#6e7482" });
          bx(-0.64, -0.5, 0.25, 0.4, -0.065, -0.06, "#6e7482");
          bx(0.0, 0.12, 0, 0.8, -0.06, 0.06, STONE, { top: "#b8bdc9", side: "#6e7482" });
          bx(-0.14, 0.26, 0.5, 0.62, -0.06, 0.06, STONE, { top: "#b8bdc9", side: "#6e7482" });
          bx(0.4, 0.75, 0, 0.4, -0.06, 0.06, STONE, { top: "#b8bdc9", side: "#6e7482" });
          bx(0.43, 0.72, 0.4, 0.48, -0.06, 0.06, STONE, { top: "#b8bdc9", side: "#6e7482" });
          for (let i = 0; i < 6; i += 1) {
            bx(-0.9 + i * 0.34, -0.87 + i * 0.34, 0, 0.5, 0.3, 0.33, "#2b2b36");
          }
          bx(-0.9, 0.9, 0.32, 0.36, 0.3, 0.33, "#2b2b36");
        },
        () => { ping("cackle", 0.8); // 南瓜田
          pumpkin(-0.4, 1);
          pumpkin(0.35, 0.8);
          pumpkin(0, 0.6);
        },
        () => { ping("lamp", 0.7); // 發亮的路燈
          const glow = 0.85 + 0.15 * Math.sin(fxT * 0.006 + r * 20);
          bx(-0.04, 0.04, 0, 1.2, -0.04, 0.04, "#2b2b36");
          bx(-0.14, 0.14, 1.2, 1.5, -0.14, 0.14, glow > 0.95 ? "#ffd88a" : "#ffb13a", { top: "#ffe3ab", side: "#d9892a" });
          bx(-0.18, 0.18, 1.5, 1.58, -0.18, 0.18, "#2b2b36");
          bx(-0.08, 0.08, 0.15, 0.3, -0.07, 0.07, "#2b2b36");
          lt(0, 1.35, 0, 0.9, "255,170,60", 0.6);
        },
        () => { ping("creak", 0.8); // 小墓室
          bx(-0.6, 0.6, 0, 0.8, -0.4, 0.4, "#7d8190", { top: "#9aa0ad", side: "#5a5e6c" });
          bx(-0.72, 0.72, 0.8, 0.95, -0.5, 0.5, "#4a4458", { top: "#5f5873", side: "#2f2a3c" });
          bx(-0.45, 0.45, 0.95, 1.1, -0.35, 0.35, "#4a4458", { top: "#5f5873", side: "#2f2a3c" });
          bx(-0.18, 0.18, 0, 0.5, -0.405, -0.4, "#2a2433");
          bx(-0.4, -0.3, 0.5, 0.64, -0.405, -0.4, "#ffb13a");
          bx(0.3, 0.4, 0.5, 0.64, -0.405, -0.4, "#ffb13a");
        },
        () => { ping("ghost", 1); // 飄浮的幽靈
          const oy = 0.4 + Math.sin(fxT * 0.003 + r * 10) * 0.1;
          bx(-0.25, 0.25, oy, oy + 0.7, -0.2, 0.2, "#f4f1ff", { top: "#ffffff", side: "#cfc8ea" });
          bx(-0.25, -0.1, oy - 0.12, oy, -0.2, 0.2, "#f4f1ff", { side: "#cfc8ea" });
          bx(0.1, 0.25, oy - 0.12, oy, -0.2, 0.2, "#f4f1ff", { side: "#cfc8ea" });
          bx(-0.15, -0.07, oy + 0.4, oy + 0.52, -0.205, -0.2, "#2b2438");
          bx(0.07, 0.15, oy + 0.4, oy + 0.52, -0.205, -0.2, "#2b2438");
          bx(-0.07, 0.07, oy + 0.22, oy + 0.3, -0.205, -0.2, "#2b2438");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "xmas") {
      const lightColors = ["#ff4d4d", "#ffd54a", "#4dc4ff", "#ff8fd0"];
      const light = (j, lx, ly, lz) => {
        const on = (Math.floor(fxT / 400) + j) % 2 === 0;
        bx(lx, lx + 0.07, ly, ly + 0.07, lz, lz + 0.01, on ? lightColors[j % 4] : shade(lightColors[j % 4], 0.5));
      };
      const list = [
        () => { ping("twinkle", 0.8); swayOn = true; // 聖誕樹
          bx(-0.1, 0.1, 0, 0.3, -0.1, 0.1, "#6b4a2e");
          bx(-0.6, 0.6, 0.3, 0.7, -0.6, 0.6, "#2f7d4a", { top: "#3f9a5f", side: "#215a35" });
          bx(-0.45, 0.45, 0.7, 1.1, -0.45, 0.45, "#378c52", { top: "#4aa76a", side: "#256d3f" });
          bx(-0.3, 0.3, 1.1, 1.5, -0.3, 0.3, "#409a5a", { top: "#55b774", side: "#2c7a45" });
          bx(-0.15, 0.15, 1.5, 1.8, -0.15, 0.15, "#4aa863", { top: "#63c47f" });
          bx(-0.08, 0.08, 1.8, 1.96, -0.03, 0.03, "#ffd54a");
          light(0, -0.4, 0.5, -0.61);
          light(1, 0.1, 0.5, -0.61);
          light(2, 0.42, 0.45, -0.61);
          light(3, -0.25, 0.9, -0.46);
          light(0, 0.25, 0.9, -0.46);
          light(1, -0.04, 1.3, -0.31);
        },
        () => { ping("snowcrunch", 0.8); // 雪人
          bx(-0.3, 0.3, 0, 0.5, -0.3, 0.3, "#ffffff", { side: "#d6e6f0" });
          bx(-0.22, 0.22, 0.5, 0.9, -0.22, 0.22, "#ffffff", { side: "#d6e6f0" });
          bx(-0.16, 0.16, 0.9, 1.2, -0.16, 0.16, "#ffffff", { side: "#d6e6f0" });
          bx(-0.18, 0.18, 1.2, 1.24, -0.18, 0.18, "#222222");
          bx(-0.11, 0.11, 1.24, 1.46, -0.11, 0.11, "#222222");
          bx(-0.11, 0.11, 1.26, 1.3, -0.115, 0.115, "#d9372f");
          bx(-0.03, 0.03, 1.02, 1.06, -0.24, -0.16, "#f08a3c");
          bx(-0.09, -0.05, 1.08, 1.12, -0.165, -0.16, "#222222");
          bx(0.05, 0.09, 1.08, 1.12, -0.165, -0.16, "#222222");
          bx(-0.18, 0.18, 0.86, 0.94, -0.24, 0.24, "#d9372f");
          bx(-0.04, 0.04, 0.62, 0.68, -0.225, -0.22, "#222222");
          bx(-0.04, 0.04, 0.72, 0.78, -0.225, -0.22, "#222222");
          bx(-0.5, -0.22, 0.66, 0.7, -0.03, 0.03, "#6b4a2e");
          bx(0.22, 0.5, 0.66, 0.7, -0.03, 0.03, "#6b4a2e");
        },
        () => { ping("bells", 0.7); // 禮物堆
          bx(-0.4, 0.1, 0, 0.4, -0.25, 0.25, "#d9372f");
          bx(-0.17, -0.09, 0, 0.4, -0.255, -0.25, "#ffd54a");
          bx(-0.17, -0.09, 0.4, 0.42, -0.25, 0.25, "#ffd54a");
          bx(0.15, 0.6, 0, 0.3, -0.2, 0.2, "#3a7bd9");
          bx(0.34, 0.4, 0, 0.3, -0.205, -0.2, "#ffffff");
          bx(-0.3, 0.0, 0.42, 0.66, -0.18, 0.18, "#2fa36b");
          bx(-0.17, -0.13, 0.42, 0.66, -0.185, -0.18, "#d9372f");
        },
        () => { ping("twinkle", 0.7); // 拐杖糖燈柱
          for (let i = 0; i < 8; i += 1) {
            bx(-0.05, 0.05, i * 0.2, (i + 1) * 0.2, -0.05, 0.05, i % 2 ? "#ffffff" : "#d9372f");
          }
          bx(-0.05, 0.3, 1.6, 1.7, -0.05, 0.05, "#d9372f");
          bx(0.2, 0.3, 1.4, 1.7, -0.05, 0.05, "#ffffff");
        },
        () => { swayOn = true; // 積雪的松樹
          bx(-0.08, 0.08, 0, 0.4, -0.08, 0.08, "#6b4a2e");
          bx(-0.5, 0.5, 0.3, 0.7, -0.5, 0.5, "#2f7d4a", { top: "#ffffff", side: "#215a35" });
          bx(-0.36, 0.36, 0.7, 1.1, -0.36, 0.36, "#378c52", { top: "#ffffff", side: "#256d3f" });
          bx(-0.22, 0.22, 1.1, 1.5, -0.22, 0.22, "#409a5a", { top: "#ffffff", side: "#2c7a45" });
          bx(-0.08, 0.08, 1.5, 1.7, -0.08, 0.08, "#ffffff");
        },
        () => { ping("crackle", 0.8); // 小木屋
          bx(-0.55, 0.55, 0, 0.7, -0.4, 0.4, "#8a5a3a", { top: "#a06c46", side: "#5e3d27" });
          bx(-0.66, 0.66, 0.7, 0.82, -0.5, 0.5, "#f4f9fc", { top: "#ffffff", side: "#cfdde8" });
          bx(-0.46, 0.46, 0.82, 0.98, -0.34, 0.34, "#f4f9fc", { top: "#ffffff", side: "#cfdde8" });
          bx(0.25, 0.4, 0.82, 1.15, -0.1, 0.05, "#7a5a4a");
          bx(-0.4, -0.15, 0.3, 0.55, -0.405, -0.4, "#ffd76a");
          bx(0.1, 0.3, 0, 0.5, -0.405, -0.4, "#5e3d27");
          const sp = (fxT * 0.0004 + r) % 1;
          bx(0.26, 0.36, 1.15 + sp * 0.6, 1.25 + sp * 0.6, -0.08, 0.04, "#e6ecf1");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.type === "grass") {
      if (r < 0.2) { swayOn = true; // 橡樹
        bx(-0.12, 0.12, 0, 0.55, -0.12, 0.12, "#8a5d3b");
        bx(-0.4, 0.4, 0.42, 0.9, -0.4, 0.4, "#4f9d52");
        bx(-0.27, 0.27, 0.9, 1.3, -0.27, 0.27, "#5fb061");
      } else if (r < 0.36) { swayOn = true; // 松樹
        bx(-0.1, 0.1, 0, 0.4, -0.1, 0.1, "#7a5232");
        bx(-0.44, 0.44, 0.3, 0.7, -0.44, 0.44, "#2f7d4a");
        bx(-0.32, 0.32, 0.7, 1.1, -0.32, 0.32, "#378c52");
        bx(-0.2, 0.2, 1.1, 1.5, -0.2, 0.2, "#409a5a");
        bx(-0.08, 0.08, 1.5, 1.7, -0.08, 0.08, "#4aa863");
      } else if (r < 0.5) { swayOn = true; // 高大樹
        bx(-0.12, 0.12, 0, 1.0, -0.12, 0.12, "#8a5d3b");
        bx(-0.5, 0.5, 0.95, 1.45, -0.5, 0.5, "#6bb85a");
        bx(-0.3, 0.3, 1.45, 1.8, -0.3, 0.3, "#7ac764");
      } else if (r < 0.62) { swayOn = true; // 秋天的樹
        bx(-0.12, 0.12, 0, 0.5, -0.12, 0.12, "#7e5636");
        bx(-0.42, 0.42, 0.4, 0.88, -0.42, 0.42, "#e8913a");
        bx(-0.28, 0.28, 0.88, 1.25, -0.28, 0.28, "#f2b84b");
      } else if (r < 0.72) { swayOn = true; // 櫻花樹
        bx(-0.1, 0.1, 0, 0.5, -0.1, 0.1, "#8b5a46");
        bx(-0.46, 0.46, 0.45, 0.85, -0.46, 0.46, "#f4a6bf");
        bx(-0.3, 0.3, 0.85, 1.2, -0.3, 0.3, "#f8c4d6");
      } else if (r < 0.84) { swayOn = true; // 灌木與小花
        bx(-0.36, 0.36, 0, 0.3, -0.3, 0.3, "#4f9d52");
        bx(-0.22, 0.22, 0.3, 0.46, -0.2, 0.2, "#63b266");
        bx(0.1, 0.2, 0.46, 0.54, -0.05, 0.05, "#ff8fa3");
      } else if (r < 0.93) { // 石頭
        bx(-0.34, 0.34, 0, 0.3, -0.28, 0.28, "#9aa3a6");
        bx(-0.2, 0.18, 0.3, 0.46, -0.14, 0.14, "#b4bcbe");
      } else { swayOn = true; // 花叢
        bx(-0.3, 0.3, 0, 0.14, -0.25, 0.25, "#6fb86b");
        bx(-0.2, -0.1, 0.14, 0.3, -0.1, 0, "#ffd54a");
        bx(0.05, 0.15, 0.14, 0.34, 0.05, 0.15, "#ff7fa0");
        bx(0.2, 0.28, 0.14, 0.26, -0.12, -0.04, "#ffffff");
      }
    } else if (row.theme === "polar") {
      const listA = [
        () => penguin(0, 1),
        () => { penguin(-0.3, 1); penguin(0.32, 0.7); },
        () => { ping("icecreak", 0.9); // 冰山
          bx(-0.5, 0.5, 0, 0.35, -0.35, 0.35, "#bfe0ee", { top: "#e9f8ff", side: "#8fbdd2" });
          bx(-0.34, 0.3, 0.35, 0.85, -0.25, 0.25, "#cdeaf6", { top: "#f2fcff", side: "#9cc7da" });
          bx(-0.18, 0.12, 0.85, 1.3, -0.14, 0.14, "#d9f1fa", { top: "#ffffff", side: "#a9d0e2" });
          bx(0.2, 0.45, 0.35, 0.62, -0.2, 0.2, "#b4d9e8", { top: "#e2f6fe" });
        },
        () => { ping("seal", 1); // 海豹
          bx(-0.2, 0.2, 0, 0.26, -0.45, 0.35, "#8d9aa6", { top: "#a6b3bd", side: "#6b7783" });
          bx(-0.14, 0.14, 0.08, 0.36, -0.62, -0.42, "#98a5b0", { top: "#b3bfc8" });
          bx(-0.05, 0.05, 0.2, 0.27, -0.66, -0.62, "#1f2a33");
          bx(-0.1, -0.06, 0.28, 0.33, -0.64, -0.62, "#1f2a33");
          bx(0.06, 0.1, 0.28, 0.33, -0.64, -0.62, "#1f2a33");
          bx(-0.34, -0.2, 0, 0.08, -0.5, -0.2, "#7a8793");
          bx(0.2, 0.34, 0, 0.08, -0.5, -0.2, "#7a8793");
          bx(-0.18, 0.18, 0.04, 0.12, 0.35, 0.6, "#7a8793");
        },
        () => { // 雪丘
          bx(-0.55, 0.55, 0, 0.3, -0.4, 0.4, "#eef7fc", { top: "#ffffff", side: "#cadfec" });
          bx(-0.35, 0.35, 0.3, 0.55, -0.28, 0.28, "#f5fbff", { top: "#ffffff", side: "#d6e8f2" });
          bx(0.3, 0.5, 0.3, 0.42, 0, 0.2, "#b8dff0", { top: "#e2f6fe" });
        },
        () => { ping("radio", 0.8); // 科考站小屋
          bx(-0.4, 0.4, 0, 0.45, -0.3, 0.3, "#e8643c", { top: "#f4825c", side: "#b8482a" });
          bx(-0.44, 0.44, 0.45, 0.55, -0.34, 0.34, "#ffffff", { top: "#ffffff", side: "#dbe8f0" });
          bx(-0.1, 0.1, 0, 0.28, -0.32, -0.3, "#3b4a57");
          bx(0.15, 0.3, 0.2, 0.34, -0.32, -0.3, "#bfe3f0");
          bx(0.25, 0.28, 0.55, 1.1, 0, 0.03, "#444f58");
        },
        () => { ping("flap", 0.7); // 旗桿
          bx(-0.2, 0.2, 0, 0.12, -0.2, 0.2, "#ffffff", { side: "#d6e6ef" });
          bx(-0.03, 0.03, 0.12, 1.2, -0.03, 0.03, "#6a7782");
          bx(0.03, 0.45, 0.9, 1.15, -0.02, 0.02, "#e24b4b");
        },
        () => { ping("crystal", 0.7); // 冰晶
          bx(-0.2, -0.06, 0, 0.7, -0.1, 0.1, "#a9dcf0", { top: "#e6f9ff", side: "#7fbad4" });
          bx(0.0, 0.14, 0, 1.0, -0.1, 0.1, "#bfe8f7", { top: "#f2fdff", side: "#8cc6dd" });
          bx(0.18, 0.3, 0, 0.5, -0.08, 0.08, "#9fd3ea", { top: "#e0f6fe" });
          bx(-0.05, 0.07, 0, 0.45, 0.12, 0.24, "#aedcf0", { top: "#e6f9ff" });
        },
        () => { // 覆雪岩石
          bx(-0.38, 0.38, 0, 0.34, -0.3, 0.3, "#7f8b95", { top: "#ffffff", side: "#5f6a74" });
          bx(-0.22, 0.2, 0.34, 0.5, -0.16, 0.16, "#ffffff", { side: "#dbe8f0" });
        }
      ];
      const spruce = (ox, sc) => {
        bs(ox, sc, -0.09, 0.09, 0, 0.35, -0.09, 0.09, "#6b4a30");
        bs(ox, sc, -0.46, 0.46, 0.3, 0.6, -0.46, 0.46, "#2f6b55", { top: "#f4fbff", side: "#245443" });
        bs(ox, sc, -0.34, 0.34, 0.6, 0.9, -0.34, 0.34, "#33745b", { top: "#f4fbff", side: "#285c49" });
        bs(ox, sc, -0.22, 0.22, 0.9, 1.2, -0.22, 0.22, "#3a7f62", { top: "#f8fcff", side: "#2d6652" });
        bs(ox, sc, -0.1, 0.1, 1.2, 1.45, -0.1, 0.1, "#44896a", { top: "#ffffff" });
      };
      const listB = [
        () => spruce(0, 1),
        () => { spruce(-0.3, 0.85); spruce(0.35, 0.6); },
        () => { ping("bear", 1); // 北極熊
          bx(-0.3, 0.3, 0.2, 0.65, -0.35, 0.45, "#f6f8fa", { top: "#ffffff", side: "#d5dde4" });
          bx(-0.2, 0.2, 0.32, 0.72, -0.65, -0.35, "#f9fbfc", { top: "#ffffff", side: "#d9e1e7" });
          bx(-0.1, 0.1, 0.34, 0.5, -0.78, -0.65, "#eef3f6", { top: "#ffffff" });
          bx(-0.04, 0.04, 0.44, 0.5, -0.8, -0.78, "#1d2730");
          bx(-0.14, -0.09, 0.56, 0.61, -0.67, -0.65, "#1d2730");
          bx(0.09, 0.14, 0.56, 0.61, -0.67, -0.65, "#1d2730");
          bx(-0.2, -0.1, 0.72, 0.82, -0.55, -0.45, "#e8eef2");
          bx(0.1, 0.2, 0.72, 0.82, -0.55, -0.45, "#e8eef2");
          bx(-0.26, -0.08, 0, 0.2, -0.3, -0.1, "#eef3f6");
          bx(0.08, 0.26, 0, 0.2, -0.3, -0.1, "#eef3f6");
          bx(-0.26, -0.08, 0, 0.2, 0.2, 0.4, "#eef3f6");
          bx(0.08, 0.26, 0, 0.2, 0.2, 0.4, "#eef3f6");
        },
        () => { // 冰屋
          bx(-0.5, 0.5, 0, 0.3, -0.45, 0.45, "#eaf4fa", { top: "#ffffff", side: "#c3d8e6" });
          bx(-0.38, 0.38, 0.3, 0.55, -0.33, 0.33, "#f2f9fd", { top: "#ffffff", side: "#cfe1ec" });
          bx(-0.22, 0.22, 0.55, 0.72, -0.2, 0.2, "#f8fcff", { top: "#ffffff", side: "#d8e8f1" });
          bx(-0.14, 0.14, 0, 0.2, -0.5, -0.45, "#3d5a73");
        },
        () => { // 雪人
          bx(-0.28, 0.28, 0, 0.34, -0.28, 0.28, "#f4faff", { top: "#ffffff", side: "#cfe1ec" });
          bx(-0.2, 0.2, 0.34, 0.62, -0.2, 0.2, "#f8fcff", { top: "#ffffff", side: "#d6e6f0" });
          bx(-0.15, 0.15, 0.62, 0.86, -0.15, 0.15, "#ffffff", { side: "#dbe8f0" });
          bx(-0.2, 0.2, 0.6, 0.67, -0.22, -0.18, "#e24b4b");
          bx(-0.02, 0.02, 0.72, 0.76, -0.22, -0.15, "#f08a3c");
          bx(-0.09, -0.05, 0.78, 0.82, -0.16, -0.14, "#222");
          bx(0.05, 0.09, 0.78, 0.82, -0.16, -0.14, "#222");
        },
        () => { // 冰塊
          bx(-0.4, 0.2, 0, 0.4, -0.3, 0.25, "#bfe0ee", { top: "#eaf8ff", side: "#90bdd2" });
          bx(0.1, 0.45, 0, 0.26, -0.15, 0.3, "#cfe9f5", { top: "#f2fcff", side: "#9cc7da" });
          bx(-0.28, 0.06, 0.4, 0.6, -0.16, 0.12, "#d6eef8", { top: "#ffffff" });
        },
        () => { ping("fox", 0.9); // 北極狐
          bx(-0.14, 0.14, 0.1, 0.32, -0.25, 0.2, "#f3f8fb", { top: "#ffffff", side: "#d3dee5" });
          bx(-0.1, 0.1, 0.18, 0.4, -0.4, -0.25, "#f7fbfd", { top: "#ffffff" });
          bx(-0.1, -0.04, 0.4, 0.5, -0.36, -0.3, "#e3edf3");
          bx(0.04, 0.1, 0.4, 0.5, -0.36, -0.3, "#e3edf3");
          bx(-0.03, 0.03, 0.24, 0.28, -0.43, -0.4, "#222");
          bx(-0.07, -0.04, 0.3, 0.34, -0.41, -0.4, "#222");
          bx(0.04, 0.07, 0.3, 0.34, -0.41, -0.4, "#222");
          bx(-0.12, -0.05, 0, 0.1, -0.2, -0.1, "#eef3f6");
          bx(0.05, 0.12, 0, 0.1, -0.2, -0.1, "#eef3f6");
          bx(-0.07, 0.07, 0.15, 0.35, 0.2, 0.5, "#ffffff", { side: "#dfe9ef" });
        },
        () => { // 覆雪岩石
          bx(-0.4, 0.4, 0, 0.34, -0.3, 0.3, "#7f8b95", { top: "#ffffff", side: "#5f6a74" });
          bx(-0.24, 0.22, 0.34, 0.5, -0.16, 0.16, "#ffffff", { side: "#dbe8f0" });
        },
        () => { ping("plop", 0.8); // 冰釣小洞
          flat(ctx, x - 0.5 * k, x + 0.5 * k, top + 0.006, z - 0.35 * k, z + 0.35 * k, "#dcecf5");
          flat(ctx, x - 0.4 * k, x + 0.4 * k, top + 0.008, z - 0.27 * k, z + 0.27 * k, "#3f8fb0");
          bx(0.55, 0.75, 0, 0.18, -0.1, 0.1, "#9b7044", { top: "#b88a58" });
          bx(-0.65, -0.6, 0, 0.7, 0.2, 0.25, "#6b4a30");
          bx(-0.65, -0.05, 0.66, 0.7, 0.2, 0.25, "#6b4a30");
        }
      ];
      const listC = [
        () => { ping("shiphorn", 0.9); // 擱淺的破冰船
          bx(-0.95, 0.95, 0, 0.34, -0.3, 0.3, "#d9473f", { top: "#c9a77a", side: "#a0322c" });
          bx(0.95, 1.2, 0, 0.3, -0.18, 0.18, "#d9473f", { top: "#c9a77a" });
          bx(-0.95, 0.95, 0.2, 0.25, -0.31, -0.3, "#ffffff");
          bx(-0.75, -0.15, 0.34, 0.78, -0.22, 0.22, "#f6f8fa", { top: "#ffffff", side: "#cfd8de" });
          bx(-0.68, -0.22, 0.5, 0.66, -0.23, -0.22, "#3d5a73");
          bx(-0.55, -0.35, 0.78, 1.1, -0.08, 0.08, "#e8643c", { top: "#2d383d" });
          bx(-0.5, 0.0, 0.0, 0.14, -0.42, -0.3, "#eef7fc", { top: "#ffffff" });
        },
        () => { // 小漁船與雪橇
          bx(-0.6, 0.6, 0, 0.22, -0.22, 0.22, "#2f6fb3", { top: "#c9a77a", side: "#245485" });
          bx(0.6, 0.8, 0, 0.2, -0.12, 0.12, "#2f6fb3");
          bx(-0.4, -0.05, 0.22, 0.5, -0.16, 0.16, "#f6f8fa", { top: "#ffffff" });
          bx(-0.3, -0.15, 0.34, 0.44, -0.17, -0.16, "#3d5a73");
          bx(-0.7, 0.7, 0, 0.1, 0.3, 0.45, "#eef7fc", { top: "#ffffff" });
        }
      ];
      const list = listA.concat(listB, listC);
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "city") {
      const frac = v => v - Math.floor(v);
      const walls = ["#e8c4a0", "#f1d9a8", "#c9d8e8", "#e9b8b0", "#cfe0c4", "#d8cfe6"];
      const wall = walls[Math.floor(frac(r * 53) * walls.length)];
      const roofs = ["#c0503a", "#7a6a5a", "#4a6fa5", "#8a4a3a"];
      const roof = roofs[Math.floor(frac(r * 71) * roofs.length)];
      // 在建築正面（朝向鏡頭的那一面）貼上一格一格的窗戶。
      const windows = (hw, hd, y0, y1, cols, rows, lit) => {
        const cw = (hw * 2) / cols;
        const rh = (y1 - y0) / rows;
        for (let c = 0; c < cols; c += 1) {
          for (let rr = 0; rr < rows; rr += 1) {
            const on = randomForRow(z * 5.1 + item.x * 1.3 + c * 3.7 + rr * 7.9) < lit;
            bx(-hw + c * cw + cw * 0.22, -hw + (c + 1) * cw - cw * 0.22, y0 + rr * rh + rh * 0.2, y0 + (rr + 1) * rh - rh * 0.25, -hd - 0.025, -hd, on ? "#ffe9a0" : "#9cc3d8");
          }
        }
      };
      const person = (ox, sc, shirt) => {
        bs(ox, sc, -0.07, -0.01, 0, 0.28, -0.04, 0.04, "#3b4a63");
        bs(ox, sc, 0.01, 0.07, 0, 0.28, -0.04, 0.04, "#3b4a63");
        bs(ox, sc, -0.1, 0.1, 0.28, 0.6, -0.06, 0.06, shirt);
        bs(ox, sc, -0.15, -0.1, 0.3, 0.56, -0.04, 0.04, shirt);
        bs(ox, sc, 0.1, 0.15, 0.3, 0.56, -0.04, 0.04, shirt);
        bs(ox, sc, -0.075, 0.075, 0.6, 0.76, -0.075, 0.075, "#f3c9a0");
        bs(ox, sc, -0.085, 0.085, 0.72, 0.8, -0.085, 0.085, "#3a2a20");
      };
      const lamp = () => {
        bx(-0.03, 0.03, 0, 1.45, -0.03, 0.03, "#3d4650");
        bx(0, 0.34, 1.42, 1.48, -0.025, 0.025, "#3d4650");
        bx(0.26, 0.42, 1.36, 1.44, -0.06, 0.06, "#fff3b0", { top: "#ffffff" });
        bx(-0.09, 0.09, 0, 0.1, -0.09, 0.09, "#4a525b");
        lt(0.34, 1.4, 0, 0.8, "255,226,150", 0.6);
      };
      const trafficLight = () => {
        bx(-0.03, 0.03, 0, 1.1, -0.03, 0.03, "#3d4650");
        bx(-0.09, 0.09, 0.95, 1.4, -0.08, 0.08, "#2b3138", { top: "#3d4650" });
        bx(-0.05, 0.05, 1.26, 1.34, -0.09, -0.08, "#e24b4b");
        bx(-0.05, 0.05, 1.14, 1.22, -0.09, -0.08, "#f5c518");
        bx(-0.05, 0.05, 1.02, 1.1, -0.09, -0.08, "#4cc46a");
      };
      const roadSign = () => {
        bx(-0.025, 0.025, 0, 1.05, -0.025, 0.025, "#8a949c");
        bx(-0.2, 0.2, 0.85, 1.25, -0.03, 0.03, frac(r * 31) > 0.5 ? "#2f6fb3" : "#e24b4b", { top: "#ffffff" });
        bx(-0.14, 0.14, 0.97, 1.13, -0.036, -0.03, "#ffffff");
      };
      const roadList = [lamp, trafficLight, roadSign];
      const fullList = [
        () => { ping("dog", 0.6); // 小房子
          bx(-0.45, 0.45, 0, 0.6, -0.38, 0.38, wall, { top: shade(wall, 1.15), side: shade(wall, 0.75) });
          bx(-0.52, 0.52, 0.6, 0.72, -0.44, 0.44, roof, { top: shade(roof, 1.2), side: shade(roof, 0.7) });
          bx(-0.38, 0.38, 0.72, 0.86, -0.3, 0.3, roof, { top: shade(roof, 1.25), side: shade(roof, 0.7) });
          bx(-0.22, 0.22, 0.86, 0.98, -0.18, 0.18, roof, { top: shade(roof, 1.3) });
          bx(0.18, 0.3, 0.8, 1.15, 0.04, 0.16, "#8a5a44");
          bx(-0.34, -0.08, 0, 0.36, -0.4, -0.38, "#7a5232");
          bx(0.1, 0.34, 0.22, 0.46, -0.4, -0.38, "#bfe3f0");
        },
        () => { // 兩層透天厝
          bx(-0.4, 0.4, 0, 0.95, -0.35, 0.35, wall, { top: shade(wall, 1.15), side: shade(wall, 0.75) });
          bx(-0.46, 0.46, 0.95, 1.05, -0.4, 0.4, "#6a7a8a", { top: "#8a9aaa" });
          bx(-0.12, 0.12, 0, 0.34, -0.37, -0.35, "#7a5232");
          windows(0.4, 0.35, 0.45, 0.9, 3, 1, 0.5);
          bx(-0.34, 0.34, 0.5, 0.56, -0.42, -0.35, "#c9533e");
        },
        () => { // 高樓
          const hh = 2.0 + frac(r * 97) * 1.0;
          bx(-0.5, 0.5, 0, hh, -0.42, 0.42, "#7d8fa3", { top: "#9fb0c2", side: "#5f7083" });
          bx(-0.53, 0.53, hh - 0.08, hh + 0.06, -0.45, 0.45, "#5f7083", { top: "#8ea0b3" });
          bx(-0.06, 0.06, hh + 0.06, hh + 0.5, -0.04, 0.04, "#c9d2da");
          bx(-0.18, 0.18, 0, 0.22, -0.45, -0.42, "#2b3a46");
          windows(0.5, 0.42, 0.3, hh - 0.15, 4, Math.round(hh * 4), 0.35);
        },
        () => { // 玻璃大樓
          const hh = 2.4 + frac(r * 89) * 0.7;
          bx(-0.46, 0.46, 0, hh, -0.4, 0.4, "#4f7fa8", { top: "#8fc0e0", side: "#3a5f80" });
          bx(-0.3, 0.3, hh, hh + 0.3, -0.26, 0.26, "#5f8fb8", { top: "#a0d0ee", side: "#3f6a8a" });
          bx(-0.02, 0.02, hh + 0.3, hh + 0.75, -0.02, 0.02, "#e24b4b");
          bx(-0.46, 0.46, 0, 0.2, -0.43, -0.4, "#2b3a46");
          windows(0.46, 0.4, 0.28, hh - 0.1, 5, Math.round(hh * 4), 0.15);
        },
        () => { // 公寓
          const hh = 1.4 + frac(r * 61) * 0.5;
          bx(-0.48, 0.48, 0, hh, -0.4, 0.4, wall, { top: shade(wall, 1.15), side: shade(wall, 0.75) });
          bx(-0.5, 0.5, hh, hh + 0.08, -0.42, 0.42, "#7a6a5a", { top: "#9a8a7a" });
          bx(-0.14, 0.14, 0, 0.3, -0.42, -0.4, "#3b4a57");
          windows(0.48, 0.4, 0.35, hh - 0.1, 3, 3, 0.45);
          for (let n = 0; n < 3; n += 1) {
            bx(-0.4 + n * 0.3, -0.2 + n * 0.3, 0.66, 0.72, -0.5, -0.4, "#6a7a8a");
          }
        },
        () => { ping("dingdong", 0.7); // 商店
          bx(-0.5, 0.5, 0, 0.8, -0.38, 0.38, wall, { top: shade(wall, 1.15), side: shade(wall, 0.75) });
          bx(-0.55, 0.55, 0.8, 0.88, -0.42, 0.42, "#6a7a8a", { top: "#8a9aaa" });
          bx(-0.52, 0.52, 0.42, 0.5, -0.5, -0.38, frac(r * 43) > 0.5 ? "#e24b4b" : "#2f8f6f");
          bx(-0.4, -0.05, 0.08, 0.4, -0.385, -0.38, "#bfe3f0");
          bx(0.1, 0.4, 0.08, 0.4, -0.385, -0.38, "#bfe3f0");
          bx(-0.3, 0.3, 0.58, 0.74, -0.395, -0.38, "#fff3b0");
        },
        lamp,
        () => { ping("dingdong", 0.8); // 公車亭
          bx(-0.5, 0.5, 0.7, 0.78, -0.25, 0.25, "#4a6fa5", { top: "#6a8fc5" });
          bx(-0.46, -0.42, 0, 0.7, -0.2, -0.16, "#8a949c");
          bx(0.42, 0.46, 0, 0.7, -0.2, -0.16, "#8a949c");
          bx(-0.4, 0.4, 0.1, 0.62, 0.2, 0.23, "#bfe3f0");
          bx(-0.3, 0.3, 0, 0.16, -0.1, 0.1, "#9b7044", { top: "#b88a58" });
        },
        () => { ping("chirp", 0.6); swayOn = true; // 行道樹
          bx(-0.3, 0.3, 0, 0.16, -0.3, 0.3, "#8a949c", { top: "#6b5a3a" });
          bx(-0.06, 0.06, 0.16, 0.8, -0.06, 0.06, "#7a5232");
          bx(-0.38, 0.38, 0.7, 1.15, -0.38, 0.38, "#4f9d52");
          bx(-0.24, 0.24, 1.15, 1.45, -0.24, 0.24, "#63b266");
        },
        () => { person(-0.25, 1, "#e24b4b"); person(0.3, 0.75, "#2f7fd9"); },
        () => { ping("bell", 0.6); // 停放的腳踏車
          bx(-0.5, 0.5, 0, 0.1, -0.1, 0.1, "#8a949c");
          bx(-0.4, -0.16, 0.1, 0.34, -0.04, 0.04, "#2d383d");
          bx(0.16, 0.4, 0.1, 0.34, -0.04, 0.04, "#2d383d");
          bx(-0.28, 0.28, 0.3, 0.36, -0.03, 0.03, "#2fa36b");
          bx(0.26, 0.32, 0.36, 0.58, -0.03, 0.03, "#444f58");
          bx(-0.32, -0.2, 0.36, 0.42, -0.04, 0.04, "#444f58");
        },
        () => { // 郵筒與消防栓
          bx(-0.35, -0.05, 0, 0.55, -0.15, 0.15, "#d9473f", { top: "#e86a60", side: "#a8332d" });
          bx(-0.37, -0.03, 0.55, 0.62, -0.17, 0.17, "#a8332d");
          bx(0.15, 0.3, 0, 0.32, -0.08, 0.08, "#e24b4b", { top: "#ff7a6a" });
          bx(0.12, 0.33, 0.28, 0.34, -0.1, 0.1, "#e24b4b");
        },
        trafficLight,
        () => { ping("chatter", 0.8); // 咖啡座
          bx(-0.02, 0.02, 0, 0.9, -0.02, 0.02, "#6a7782");
          bx(-0.48, 0.48, 0.86, 0.94, -0.4, 0.4, "#f08a3c", { top: "#ffb066" });
          bx(-0.28, 0.28, 0.94, 1.02, -0.22, 0.22, "#f08a3c");
          bx(-0.3, 0.3, 0.4, 0.45, -0.28, 0.28, "#f4f1e8");
          bx(-0.32, -0.26, 0, 0.4, -0.04, 0.04, "#6a7782");
          person(0.1, 0.8, "#8a5bd0");
        }
      ];
      const list = row.type === "road" ? roadList : fullList;
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "japan") {
      const frac = v => v - Math.floor(v);
      const RED = "#d9372b";
      const petals = (n, spread) => {
        for (let i = 0; i < n; i += 1) {
          const px = x + (frac(r * 13.7 + i * 0.37) - 0.5) * spread * k;
          const pz = z + (frac(r * 7.3 + i * 0.53) - 0.5) * 0.8 * k;
          flat(ctx, px, px + 0.08, top + 0.006, pz, pz + 0.06, "rgba(255,170,196,.95)");
        }
      };
      const stoneLantern = (ox, sc) => {
        bs(ox, sc, -0.18, 0.18, 0, 0.08, -0.18, 0.18, "#9a9ea6", { top: "#b5b9c0" });
        bs(ox, sc, -0.07, 0.07, 0.08, 0.4, -0.07, 0.07, "#a9adb5");
        bs(ox, sc, -0.2, 0.2, 0.4, 0.48, -0.2, 0.2, "#9a9ea6", { top: "#b5b9c0" });
        bs(ox, sc, -0.14, 0.14, 0.48, 0.74, -0.14, 0.14, "#9a9ea6");
        bs(ox, sc, -0.07, 0.07, 0.52, 0.7, -0.145, -0.14, "#ffd36b");
        bs(ox, sc, -0.26, 0.26, 0.74, 0.82, -0.26, 0.26, "#8a8e96", { top: "#a8acb4" });
        bs(ox, sc, -0.16, 0.16, 0.82, 0.9, -0.16, 0.16, "#8a8e96", { top: "#a8acb4" });
        bs(ox, sc, -0.05, 0.05, 0.9, 1.0, -0.05, 0.05, "#9a9ea6");
      };
      const bamboo = (ox, h) => {
        bx(ox - 0.05, ox + 0.05, 0, h, -0.05, 0.05, "#6fae4a", { top: "#8fcb68", side: "#4f8a32" });
        bx(ox - 0.06, ox + 0.06, h * 0.33, h * 0.33 + 0.03, -0.06, 0.06, "#4f8a32");
        bx(ox - 0.06, ox + 0.06, h * 0.66, h * 0.66 + 0.03, -0.06, 0.06, "#4f8a32");
        bx(ox - 0.22, ox + 0.22, h, h + 0.06, -0.1, 0.1, "#4caf4a");
      };
      const list = [
        () => { swayOn = true; // 櫻花樹
          bx(-0.12, 0.12, 0, 0.6, -0.12, 0.12, "#6b4a3a");
          bx(-0.55, 0.55, 0.5, 0.95, -0.5, 0.5, "#f4a6bf", { top: "#f8c4d6", side: "#d98aa6" });
          bx(-0.4, 0.4, 0.95, 1.3, -0.38, 0.38, "#f8c4d6", { top: "#ffe0ea", side: "#e8a0b8" });
          bx(-0.22, 0.22, 1.3, 1.5, -0.22, 0.22, "#fbd3e0", { top: "#fff0f5" });
          petals(6, 1.4);
        },
        () => { swayOn = true; // 滿開的大櫻花
          bx(-0.14, 0.14, 0, 0.8, -0.14, 0.14, "#5f4030");
          bx(-0.7, 0.7, 0.7, 1.15, -0.6, 0.6, "#f8b4c8", { top: "#fcd0de", side: "#dc90ab" });
          bx(-0.5, 0.5, 1.15, 1.55, -0.45, 0.45, "#fcd0de", { top: "#ffe6ee", side: "#eca8bf" });
          bx(-0.28, 0.28, 1.55, 1.8, -0.26, 0.26, "#ffe0ea", { top: "#fff5f8" });
          petals(8, 2.0);
        },
        () => { swayOn = true; // 垂櫻
          bx(-0.1, 0.1, 0, 0.7, -0.1, 0.1, "#6b4a3a");
          bx(-0.5, 0.5, 0.7, 0.95, -0.4, 0.4, "#f4a6bf", { top: "#f8c4d6" });
          bx(-0.6, -0.48, 0.2, 0.7, -0.3, 0.3, "#f8c4d6");
          bx(0.48, 0.6, 0.2, 0.7, -0.3, 0.3, "#f8c4d6");
          bx(-0.2, -0.1, 0.3, 0.7, -0.42, -0.38, "#fbd3e0");
          bx(0.1, 0.2, 0.3, 0.7, -0.42, -0.38, "#fbd3e0");
          petals(5, 1.4);
        },
        () => { ping("furin", 0.9); // 鳥居
          bx(-0.7, -0.5, 0, 1.25, -0.1, 0.1, RED, { top: "#ee5a4a", side: "#a3251c" });
          bx(0.5, 0.7, 0, 1.25, -0.1, 0.1, RED, { top: "#ee5a4a", side: "#a3251c" });
          bx(-0.76, -0.44, 0, 0.08, -0.14, 0.14, "#2b2b30");
          bx(0.44, 0.76, 0, 0.08, -0.14, 0.14, "#2b2b30");
          bx(-0.62, 0.62, 0.85, 0.97, -0.07, 0.07, RED, { side: "#a3251c" });
          bx(-0.08, 0.08, 0.97, 1.25, -0.12, -0.1, "#2b2b30");
          bx(-0.85, 0.85, 1.25, 1.36, -0.13, 0.13, RED, { top: "#ee5a4a", side: "#a3251c" });
          bx(-1.0, 1.0, 1.36, 1.46, -0.16, 0.16, "#2b2b30", { top: "#454550" });
        },
        () => { ping("templebell", 0.9); // 神社
          bx(-0.6, 0.6, 0, 0.12, -0.45, 0.45, "#9a9ea6", { top: "#b5b9c0" });
          bx(-0.2, 0.2, 0, 0.06, -0.55, -0.45, "#b5b9c0");
          bx(-0.45, 0.45, 0.12, 0.6, -0.32, 0.32, "#f2ead8", { top: "#fff8e6", side: "#cfc5ac" });
          bx(-0.46, -0.4, 0.12, 0.6, -0.36, -0.3, RED);
          bx(0.4, 0.46, 0.12, 0.6, -0.36, -0.3, RED);
          bx(-0.03, 0.03, 0.12, 0.6, -0.36, -0.3, RED);
          bx(-0.2, 0.2, 0.12, 0.45, -0.325, -0.32, "#5a3a2a");
          bx(-0.2, 0.2, 0.5, 0.54, -0.37, -0.36, "#f2f2f2");
          bx(-0.64, 0.64, 0.6, 0.7, -0.5, 0.48, "#4a4f57", { top: "#656b75", side: "#33373d" });
          bx(-0.5, 0.5, 0.7, 0.82, -0.38, 0.38, "#4a4f57", { top: "#656b75", side: "#33373d" });
          bx(-0.3, 0.3, 0.82, 0.92, -0.22, 0.22, "#4a4f57", { top: "#656b75" });
          bx(-0.34, 0.34, 0.92, 0.98, -0.06, 0.06, "#d8b04a");
        },
        () => stoneLantern(0, 1),
        () => { // 提燈串
          bx(-0.72, -0.66, 0, 1.3, -0.03, 0.03, "#6b4a30");
          bx(0.66, 0.72, 0, 1.3, -0.03, 0.03, "#6b4a30");
          bx(-0.72, 0.72, 1.22, 1.27, -0.02, 0.02, "#6b4a30");
          for (const n of [-0.4, 0, 0.4]) {
            bx(n - 0.1, n + 0.1, 0.9, 1.2, -0.09, 0.09, "#e0382d", { top: "#f06050", side: "#b02a20" });
            bx(n - 0.07, n + 0.07, 1.2, 1.22, -0.06, 0.06, "#d8b04a");
            bx(n - 0.07, n + 0.07, 0.88, 0.9, -0.06, 0.06, "#d8b04a");
            bx(n - 0.1, n + 0.1, 1.0, 1.04, -0.095, -0.09, "#2b2b30");
            bx(n - 0.1, n + 0.1, 1.08, 1.12, -0.095, -0.09, "#2b2b30");
          }
        },
        () => { swayOn = true; bamboo(-0.3, 1.8); bamboo(-0.1, 2.2); bamboo(0.12, 1.6); bamboo(0.32, 2.0); },
        () => { swayOn = true; // 日本松
          bx(-0.1, 0.1, 0, 0.9, -0.1, 0.1, "#6b4a30");
          bx(-0.6, 0.4, 0.55, 0.72, -0.35, 0.35, "#2f6b45", { top: "#3d8a5a", side: "#234f33" });
          bx(-0.3, 0.62, 0.85, 1.0, -0.3, 0.3, "#2f6b45", { top: "#3d8a5a", side: "#234f33" });
          bx(-0.42, 0.3, 1.1, 1.25, -0.25, 0.25, "#347550", { top: "#45985f" });
          bx(-0.16, 0.22, 1.3, 1.42, -0.15, 0.15, "#3d8a5a", { top: "#52a86c" });
        },
        () => { ping("plop", 0.8); // 錦鯉池
          flat(ctx, x - 0.95 * k, x + 0.95 * k, top + 0.006, z - 0.6 * k, z + 0.6 * k, "#9a9ea6");
          flat(ctx, x - 0.82 * k, x + 0.82 * k, top + 0.008, z - 0.47 * k, z + 0.47 * k, "#4f9fc0");
          flat(ctx, x - 0.5 * k, x - 0.2 * k, top + 0.01, z - 0.1 * k, z + 0.05 * k, "#f08a3c");
          flat(ctx, x + 0.2 * k, x + 0.5 * k, top + 0.01, z + 0.12 * k, z + 0.26 * k, "#ffffff");
          flat(ctx, x + 0.05 * k, x + 0.2 * k, top + 0.01, z - 0.3 * k, z - 0.2 * k, "#e24b4b");
          flat(ctx, x - 0.7 * k, x - 0.5 * k, top + 0.01, z + 0.2 * k, z + 0.38 * k, "#5fae5a");
          bx(0.9, 1.1, 0, 0.22, -0.2, 0.0, "#8a8e96", { top: "#a8acb4" });
          bx(-1.1, -0.9, 0, 0.16, 0.0, 0.2, "#8a8e96", { top: "#a8acb4" });
        },
        () => { ping("fox", 0.8); // 稻荷狐狸像
          bx(-0.2, 0.2, 0, 0.2, -0.2, 0.2, "#9a9ea6", { top: "#b5b9c0" });
          bx(-0.14, 0.14, 0.2, 0.5, -0.12, 0.14, "#c9ccd2", { top: "#e0e3e8", side: "#9fa3aa" });
          bx(-0.1, 0.1, 0.5, 0.7, -0.12, 0.08, "#d4d7dc", { top: "#eceff3" });
          bx(-0.1, -0.04, 0.7, 0.82, -0.08, 0.0, "#c9ccd2");
          bx(0.04, 0.1, 0.7, 0.82, -0.08, 0.0, "#c9ccd2");
          bx(-0.12, 0.12, 0.4, 0.5, -0.135, -0.12, RED);
          bx(-0.06, 0.06, 0.2, 0.34, 0.14, 0.3, "#c9ccd2");
        },
        () => { ping("water", 0.6); // 茶屋
          bx(-0.5, 0.5, 0, 0.55, -0.35, 0.35, "#9b7044", { top: "#b88a58", side: "#6f4d2d" });
          bx(-0.42, -0.02, 0.28, 0.5, -0.36, -0.35, "#2f4f8f");
          bx(0.02, 0.42, 0.28, 0.5, -0.36, -0.35, "#2f4f8f");
          bx(-0.6, 0.6, 0.55, 0.66, -0.45, 0.45, "#4a4f57", { top: "#656b75", side: "#33373d" });
          bx(-0.42, 0.42, 0.66, 0.78, -0.3, 0.3, "#4a4f57", { top: "#656b75" });
          bx(-0.66, -0.54, 0.2, 0.4, -0.4, -0.3, "#e0382d", { top: "#f06050" });
          bx(0.62, 0.65, 0, 0.7, -0.3, -0.27, "#6b4a30");
          bx(0.4, 0.88, 0.68, 0.74, -0.5, -0.06, RED, { top: "#ee5a4a" });
        },
        () => { ping("templebell", 0.8); // 五重塔
          bx(-0.6, 0.6, 0, 0.1, -0.6, 0.6, "#9a9ea6", { top: "#b5b9c0" });
          for (let i = 0; i < 4; i += 1) {
            const y = 0.1 + i * 0.38;
            const w = 0.5 - i * 0.08;
            bx(-w + 0.1, w - 0.1, y, y + 0.22, -w + 0.1, w - 0.1, "#b8472f", { top: "#d0603f", side: "#8a3322" });
            bx(-w - 0.12, w + 0.12, y + 0.22, y + 0.32, -w - 0.12, w + 0.12, "#4a4f57", { top: "#656b75", side: "#33373d" });
          }
          bx(-0.02, 0.02, 1.56, 2.0, -0.02, 0.02, "#d8b04a");
        },
        () => { swayOn = true; // 楓樹
          bx(-0.12, 0.12, 0, 0.5, -0.12, 0.12, "#6b4a3a");
          bx(-0.45, 0.45, 0.4, 0.85, -0.42, 0.42, "#d9462f", { top: "#e8692f", side: "#a83422" });
          bx(-0.3, 0.3, 0.85, 1.2, -0.28, 0.28, "#e8692f", { top: "#f28a3a", side: "#b8501f" });
          bx(-0.14, 0.14, 1.2, 1.4, -0.14, 0.14, "#f28a3a", { top: "#ffa850" });
        },
        () => { ping("cat", 0.9); // 招財貓
          bx(-0.3, 0.3, 0, 0.12, -0.25, 0.25, "#8a5a2e", { top: "#b88a58" });
          bx(-0.18, 0.18, 0.12, 0.5, -0.14, 0.14, "#f6f4ee", { top: "#ffffff", side: "#d8d4c8" });
          bx(-0.2, 0.2, 0.5, 0.76, -0.15, 0.15, "#f6f4ee", { top: "#ffffff", side: "#d8d4c8" });
          bx(-0.2, -0.1, 0.76, 0.86, -0.08, 0.06, "#f6f4ee");
          bx(0.1, 0.2, 0.76, 0.86, -0.08, 0.06, "#f6f4ee");
          bx(0.18, 0.3, 0.5, 0.78, -0.06, 0.06, "#f6f4ee");
          bx(-0.18, 0.18, 0.48, 0.54, -0.155, 0.155, RED);
          bx(-0.07, 0.07, 0.2, 0.36, -0.145, -0.14, "#f5c518");
          bx(-0.1, -0.06, 0.62, 0.66, -0.155, -0.15, "#222");
          bx(0.06, 0.1, 0.62, 0.66, -0.155, -0.15, "#222");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else if (row.theme === "island") {
      const frac = v => v - Math.floor(v);
      const palm = (ox, sc, lean) => {
        const l = lean * 0.08;
        bs(ox, sc, -0.09, 0.09, 0, 0.5, -0.09, 0.09, "#a97d49", { side: "#86602f" });
        bs(ox, sc, -0.08 + l, 0.08 + l, 0.5, 1.0, -0.08, 0.08, "#b98a55", { side: "#86602f" });
        bs(ox, sc, -0.08 + l * 2, 0.08 + l * 2, 1.0, 1.5, -0.08, 0.08, "#a97d49", { side: "#86602f" });
        bs(ox, sc, -0.07 + l * 3, 0.07 + l * 3, 1.5, 1.9, -0.07, 0.07, "#b98a55", { side: "#86602f" });
        const c = l * 3;
        bs(ox, sc, c - 0.8, c + 0.8, 1.9, 2.0, -0.12, 0.12, "#3f9b5a", { top: "#58b873" });
        bs(ox, sc, c - 0.12, c + 0.12, 1.9, 2.0, -0.8, 0.8, "#3f9b5a", { top: "#58b873" });
        bs(ox, sc, c + 0.6, c + 0.9, 1.72, 1.9, -0.1, 0.1, "#348a4e");
        bs(ox, sc, c - 0.9, c - 0.6, 1.72, 1.9, -0.1, 0.1, "#348a4e");
        bs(ox, sc, c - 0.1, c + 0.1, 1.72, 1.9, 0.6, 0.9, "#348a4e");
        bs(ox, sc, c - 0.1, c + 0.1, 1.72, 1.9, -0.9, -0.6, "#348a4e");
        bs(ox, sc, c - 0.2, c + 0.2, 2.0, 2.12, -0.2, 0.2, "#4caf6a", { top: "#6cc888" });
        bs(ox, sc, c - 0.14, c - 0.02, 1.76, 1.88, -0.12, 0.0, "#6b4a30");
        bs(ox, sc, c + 0.02, c + 0.14, 1.74, 1.86, -0.04, 0.08, "#7b5a3c");
      };
      const boardColors = ["#ff7aa2", "#4cc9f0", "#ffd23f", "#7bd88f"];
      const bc = boardColors[Math.floor(frac(r * 37) * 4)];
      const bc2 = boardColors[(Math.floor(frac(r * 37) * 4) + 2) % 4];
      const list = [
        () => palm(0, 1, 1),
        () => palm(0, 1, -1),
        () => { palm(-0.35, 0.9, 1); palm(0.4, 0.7, -1); },
        () => { ping("wave", 0.9); // 衝浪板
          bx(-0.3, 0.6, 0, 0.1, -0.2, 0.2, "#e6cf9a", { top: "#f2dfb0", side: "#c9b078" });
          bx(-0.2, 0.16, 0.08, 1.15, -0.03, 0.03, bc, { top: "#ffffff" });
          bx(-0.04, 0.04, 0.08, 1.15, -0.04, -0.03, "#ffffff");
          bx(0.2, 0.52, 0.08, 0.95, -0.03, 0.05, bc2, { top: "#ffffff" });
          bx(0.32, 0.4, 0.08, 0.95, -0.04, -0.03, "#ffffff");
        },
        () => { // 海龜
          bx(-0.3, 0.3, 0.1, 0.34, -0.4, 0.35, "#4f8f4a", { top: "#6bae5f", side: "#3a6f38" });
          bx(-0.2, 0.2, 0.34, 0.4, -0.25, 0.2, "#8fc46d", { top: "#a8d884" });
          bx(-0.1, 0.1, 0.12, 0.3, -0.58, -0.4, "#9bb36b", { top: "#b3c97f" });
          bx(-0.07, -0.03, 0.24, 0.28, -0.59, -0.58, "#222");
          bx(0.03, 0.07, 0.24, 0.28, -0.59, -0.58, "#222");
          bx(-0.5, -0.3, 0.05, 0.14, -0.32, -0.08, "#86a85a");
          bx(0.3, 0.5, 0.05, 0.14, -0.32, -0.08, "#86a85a");
          bx(-0.42, -0.3, 0.05, 0.14, 0.15, 0.32, "#86a85a");
          bx(0.3, 0.42, 0.05, 0.14, 0.15, 0.32, "#86a85a");
          bx(-0.04, 0.04, 0.12, 0.2, 0.35, 0.5, "#86a85a");
        },
        () => { ping("crab", 0.7); // 螃蟹
          const c = "#e2503a";
          for (let n = 0; n < 3; n += 1) {
            bx(-0.5, -0.3, 0, 0.1, -0.12 + n * 0.12, -0.06 + n * 0.12, shade(c, 0.75));
            bx(0.3, 0.5, 0, 0.1, -0.12 + n * 0.12, -0.06 + n * 0.12, shade(c, 0.75));
          }
          bx(-0.3, 0.3, 0.08, 0.3, -0.18, 0.18, c, { top: shade(c, 1.25) });
          bx(-0.18, -0.1, 0.3, 0.44, -0.14, -0.08, c);
          bx(0.1, 0.18, 0.3, 0.44, -0.14, -0.08, c);
          bx(-0.18, -0.1, 0.4, 0.48, -0.15, -0.13, "#222");
          bx(0.1, 0.18, 0.4, 0.48, -0.15, -0.13, "#222");
          bx(-0.56, -0.34, 0.15, 0.36, -0.34, -0.06, c, { top: shade(c, 1.2) });
          bx(0.34, 0.56, 0.15, 0.36, -0.34, -0.06, c, { top: shade(c, 1.2) });
          bx(-0.5, -0.4, 0.15, 0.3, -0.4, -0.34, c);
          bx(0.4, 0.5, 0.15, 0.3, -0.4, -0.34, c);
        },
        () => { ping("gull", 0.8); // 沙灘傘與躺椅
          const col = frac(r * 29) > 0.5 ? "#e24b4b" : "#2f9fd9";
          bx(-0.02, 0.02, 0, 1.15, -0.02, 0.02, "#e8e0cf");
          bx(-0.62, 0.62, 1.05, 1.12, -0.46, 0.46, col, { top: shade(col, 1.2) });
          bx(-0.44, 0.44, 1.12, 1.2, -0.33, 0.33, "#ffffff", { top: "#ffffff" });
          bx(-0.2, 0.2, 1.2, 1.28, -0.15, 0.15, col);
          bx(0.4, 0.95, 0.1, 0.16, -0.2, 0.2, "#4cc9f0", { top: "#8fe0f8" });
          bx(0.85, 0.95, 0.16, 0.45, -0.2, 0.2, "#4cc9f0", { top: "#8fe0f8" });
          bx(0.42, 0.48, 0, 0.1, -0.18, 0.18, "#8a949c");
        },
        () => { // 沙堡
          bx(-0.5, 0.5, 0, 0.2, -0.4, 0.4, "#e6cf9a", { top: "#f2dfb0", side: "#c9b078" });
          bx(-0.3, 0.3, 0.2, 0.45, -0.25, 0.25, "#ecd6a2", { top: "#f6e5bc", side: "#cfb67e" });
          bx(-0.5, -0.3, 0.2, 0.55, -0.4, -0.2, "#e6cf9a", { top: "#f2dfb0" });
          bx(0.3, 0.5, 0.2, 0.55, -0.4, -0.2, "#e6cf9a", { top: "#f2dfb0" });
          bx(-0.01, 0.01, 0.45, 0.85, -0.01, 0.01, "#6b4a30");
          bx(0.01, 0.22, 0.7, 0.83, -0.01, 0.01, "#e24b4b");
        },
        () => { ping("clink", 0.8); // 茅草小吧台
          bx(-0.46, -0.4, 0, 0.55, -0.36, -0.3, "#8a5a2e");
          bx(0.4, 0.46, 0, 0.55, -0.36, -0.3, "#8a5a2e");
          bx(-0.4, 0.4, 0, 0.32, -0.3, 0.0, "#8a5a2e", { top: "#b88a58", side: "#6b4520" });
          bx(-0.55, 0.55, 0.55, 0.7, -0.45, 0.4, "#c9a14a", { top: "#d9b860", side: "#9a7a30" });
          bx(-0.4, 0.4, 0.7, 0.88, -0.32, 0.3, "#c9a14a", { top: "#e0c070", side: "#9a7a30" });
          bx(-0.22, 0.22, 0.88, 1.04, -0.18, 0.18, "#d9b860", { top: "#ecd080" });
          bx(-0.2, 0.2, 0.38, 0.5, -0.305, -0.3, "#ff7aa2");
        },
        () => { ping("plop", 0.7); // 岸上的獨木舟
          bx(-0.6, 0.6, 0, 0.2, -0.2, 0.2, "#b5793f", { top: "#7a4f2a", side: "#8a5a2e" });
          bx(-0.72, -0.58, 0.1, 0.3, -0.08, 0.08, "#d9a066");
          bx(0.58, 0.72, 0.1, 0.3, -0.08, 0.08, "#d9a066");
          bx(0.78, 0.82, 0, 0.95, 0.1, 0.14, "#9b7044");
          bx(0.74, 0.86, 0.75, 1.0, 0.1, 0.14, "#e24b4b");
        },
        () => { ping("shiphorn", 0.7); // 燈塔
          bx(-0.3, 0.3, 0, 0.3, -0.3, 0.3, "#8a949c", { top: "#a4aeb6" });
          bx(-0.22, 0.22, 0.3, 1.2, -0.22, 0.22, "#f6f8fa", { top: "#ffffff", side: "#cfd8de" });
          bx(-0.235, 0.235, 0.55, 0.8, -0.235, 0.235, "#e24b4b", { side: "#b8332d" });
          bx(-0.3, 0.3, 1.2, 1.28, -0.3, 0.3, "#3d4650");
          bx(-0.14, 0.14, 1.28, 1.5, -0.14, 0.14, "#fff3b0", { top: "#fff8d0" });
          bx(-0.2, 0.2, 1.5, 1.6, -0.2, 0.2, "#e24b4b");
        },
        () => { ping("wave", 0.6); // 貝殼與海星
          bx(-0.28, 0.2, 0, 0.05, -0.08, 0.08, "#f08a3c");
          bx(-0.06, 0.06, 0, 0.05, -0.3, 0.3, "#f08a3c");
          bx(-0.04, 0.04, 0.05, 0.08, -0.04, 0.04, "#ffb066");
          bx(0.3, 0.46, 0, 0.12, 0.1, 0.26, "#f5d6e0", { top: "#ffffff" });
          bx(-0.5, -0.36, 0, 0.1, -0.2, -0.06, "#ffffff", { top: "#ffffff" });
        },
        () => { swayOn = true; // 扶桑花叢
          bx(-0.36, 0.36, 0, 0.3, -0.3, 0.3, "#3f9b5a");
          bx(-0.22, 0.22, 0.3, 0.46, -0.2, 0.2, "#4caf6a");
          bx(0.1, 0.2, 0.46, 0.54, -0.05, 0.05, "#ff5c8a");
          bx(-0.2, -0.1, 0.38, 0.46, 0.1, 0.2, "#ffd54a");
          bx(0.2, 0.3, 0.3, 0.38, 0.12, 0.2, "#ff5c8a");
          bx(-0.3, -0.2, 0.3, 0.38, -0.32, -0.3, "#ff5c8a");
        },
        () => { ping("boing", 0.8); // 海灘巾與海灘球
          flat(ctx, x - 0.55 * k, x + 0.45 * k, top + 0.006, z - 0.3 * k, z + 0.3 * k, frac(r * 19) > 0.5 ? "#ff7aa2" : "#4cc9f0");
          for (let n = -2; n <= 2; n += 1) {
            flat(ctx, x + (n * 0.2 - 0.04) * k, x + (n * 0.2 + 0.04) * k, top + 0.008, z - 0.3 * k, z + 0.3 * k, "rgba(255,255,255,.8)");
          }
          bx(0.55, 0.8, 0, 0.25, -0.12, 0.13, "#ffffff", { top: "#ffffff" });
          bx(0.55, 0.8, 0.1, 0.18, -0.125, 0.135, "#e24b4b");
          bx(0.55, 0.8, 0.18, 0.25, -0.125, 0.135, "#2f9fd9");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    } else {
      const list = [
        () => { ping("wind", 0.7); // 高仙人掌
          bx(-0.14, 0.14, 0, 0.85, -0.14, 0.14, "#5f9e5a");
          bx(-0.38, -0.14, 0.35, 0.47, -0.07, 0.07, "#6aab63");
          bx(-0.38, -0.26, 0.47, 0.7, -0.07, 0.07, "#6aab63");
          bx(0.14, 0.36, 0.5, 0.62, -0.07, 0.07, "#6aab63");
          bx(0.26, 0.36, 0.62, 0.8, -0.07, 0.07, "#6aab63");
        },
        () => { // 圓球仙人掌
          bx(-0.25, 0.25, 0, 0.38, -0.25, 0.25, "#6aab63");
          bx(-0.06, 0.06, 0.38, 0.46, -0.06, 0.06, "#ff7fa0");
        },
        () => { // 小仙人掌叢
          bx(-0.3, -0.12, 0, 0.5, -0.1, 0.1, "#5f9e5a");
          bx(0.02, 0.22, 0, 0.7, -0.12, 0.08, "#6aab63");
          bx(-0.06, 0.06, 0, 0.3, 0.12, 0.26, "#5f9e5a");
        },
        () => { // 紅砂岩柱
          bx(-0.5, 0.5, 0, 0.3, -0.4, 0.4, "#c0764a", { top: "#d28a5a", side: "#8f5230" });
          bx(-0.42, 0.42, 0.3, 0.55, -0.33, 0.33, "#d28a5a", { top: "#e0a070", side: "#a86239" });
          bx(-0.32, 0.34, 0.55, 0.9, -0.26, 0.26, "#b86a40", { top: "#cf8656", side: "#8a4f2e" });
          bx(-0.22, 0.24, 0.9, 1.15, -0.18, 0.18, "#d6955f", { top: "#e6ad7c", side: "#a8693c" });
        },
        () => { // 沙漠岩石
          bx(-0.42, 0.42, 0, 0.4, -0.3, 0.3, "#b98a5b");
          bx(-0.28, 0.26, 0.4, 0.7, -0.2, 0.2, "#c99b6a");
        },
        () => { ping("wind", 0.7); // 枯木
          bx(-0.05, 0.05, 0, 0.6, -0.05, 0.05, "#8a6a45");
          bx(-0.3, 0.0, 0.35, 0.42, -0.04, 0.04, "#8a6a45");
          bx(0.0, 0.28, 0.45, 0.52, -0.04, 0.04, "#8a6a45");
          bx(-0.3, -0.24, 0.42, 0.62, -0.04, 0.04, "#8a6a45");
          bx(0.22, 0.28, 0.52, 0.72, -0.04, 0.04, "#8a6a45");
        },
        () => { ping("camel", 1); // 駱駝
          bx(-0.2, -0.1, 0, 0.45, -0.34, -0.24, "#b98a52");
          bx(0.1, 0.2, 0, 0.45, -0.34, -0.24, "#b98a52");
          bx(-0.2, -0.1, 0, 0.45, 0.3, 0.4, "#b98a52");
          bx(0.1, 0.2, 0, 0.45, 0.3, 0.4, "#b98a52");
          bx(-0.25, 0.25, 0.45, 0.85, -0.4, 0.45, "#d1a063", { top: "#e0b57b", side: "#a87c45" });
          bx(-0.27, 0.27, 0.8, 0.88, -0.12, 0.16, "#c9533e", { top: "#dc6a52", side: "#9e3d2c" });
          bx(-0.17, 0.17, 0.88, 1.12, -0.05, 0.3, "#c99658", { top: "#dcae72", side: "#a87c45" });
          bx(-0.1, 0.1, 0.7, 1.2, -0.52, -0.36, "#d1a063", { top: "#e0b57b" });
          bx(-0.13, 0.13, 1.05, 1.3, -0.72, -0.5, "#d8aa6d", { top: "#e6bd85" });
          bx(-0.09, 0.09, 1.07, 1.2, -0.8, -0.72, "#c99658");
          bx(-0.1, -0.06, 1.2, 1.25, -0.74, -0.72, "#2b2018");
          bx(0.06, 0.1, 1.2, 1.25, -0.74, -0.72, "#2b2018");
          bx(-0.03, 0.03, 0.5, 0.78, 0.45, 0.5, "#a87c45");
        },
        () => { swayOn = true; // 棕櫚樹
          bx(-0.1, 0.1, 0, 0.6, -0.1, 0.1, "#b98a55");
          bx(-0.06, 0.14, 0.6, 1.1, -0.08, 0.12, "#a97d49");
          bx(-0.6, 0.7, 1.1, 1.2, -0.1, 0.14, "#4caf6a");
          bx(-0.1, 0.14, 1.1, 1.2, -0.6, 0.62, "#4caf6a");
          bx(-0.16, 0.2, 1.2, 1.32, -0.16, 0.2, "#3f9b5a");
          bx(0.0, 0.1, 0.98, 1.1, -0.14, -0.06, "#6b4a30");
          bx(-0.1, 0.0, 0.98, 1.08, -0.12, -0.04, "#6b4a30");
        },
        () => { ping("water", 0.9); // 綠洲
          flat(ctx, x - 1.0 * k, x + 0.9 * k, top + 0.006, z - 0.7 * k, z + 0.6 * k, "#9bc86f");
          flat(ctx, x - 0.85 * k, x + 0.75 * k, top + 0.008, z - 0.55 * k, z + 0.45 * k, "#48b6c8");
          flat(ctx, x - 0.6 * k, x + 0.2 * k, top + 0.01, z - 0.4 * k, z - 0.28 * k, "#8edbe6");
          bx(-0.95, -0.85, 0, 0.32, 0.2, 0.3, "#5fa95a");
          bx(0.8, 0.9, 0, 0.26, -0.3, -0.2, "#5fa95a");
          bx(0.8, 1.0, 0, 0.6, 0.35, 0.55, "#b98a55");
          bx(0.6, 1.2, 0.6, 0.68, 0.38, 0.52, "#4caf6a");
          bx(0.74, 0.86, 0.6, 0.68, 0.2, 0.7, "#4caf6a");
        },
        () => { ping("mystic", 0.9); // 金字塔
          bx(-0.75, 0.75, 0, 0.25, -0.6, 0.6, "#e2b565", { top: "#f2cf8d", side: "#b68a45" });
          bx(-0.58, 0.58, 0.25, 0.5, -0.45, 0.45, "#e8bf72", { top: "#f6d89c", side: "#bc9250" });
          bx(-0.4, 0.4, 0.5, 0.75, -0.3, 0.3, "#edc67f", { top: "#f9e1a8", side: "#c29a58" });
          bx(-0.22, 0.22, 0.75, 1.0, -0.16, 0.16, "#f2cf8d", { top: "#fdeab5", side: "#c8a15f" });
          bx(-0.08, 0.08, 1.0, 1.12, -0.06, 0.06, "#f6d36b", { top: "#fff0a8" });
        },
        () => { ping("flap", 0.7); // 帳篷
          bx(-0.5, 0.5, 0, 0.3, -0.4, 0.4, "#e9d9b8", { top: "#f6ebd2", side: "#c4b38e" });
          bx(-0.4, 0.4, 0.3, 0.5, -0.3, 0.3, "#c9533e", { top: "#dc6a52", side: "#9e3d2c" });
          bx(-0.22, 0.22, 0.5, 0.66, -0.16, 0.16, "#e9d9b8", { top: "#f6ebd2" });
          bx(-0.12, 0.12, 0, 0.25, -0.42, -0.4, "#5a3e2a");
          bx(-0.02, 0.02, 0.66, 1.0, -0.02, 0.02, "#6b4a30");
          bx(0.02, 0.3, 0.84, 1.0, -0.01, 0.01, "#e8a23a");
        },
        () => { // 牛頭骨
          bx(-0.2, 0.2, 0, 0.16, -0.2, 0.18, "#efe6d2", { top: "#faf3e2", side: "#cfc3a8" });
          bx(-0.42, -0.2, 0.08, 0.16, -0.05, 0.05, "#e0d5bb");
          bx(0.2, 0.42, 0.08, 0.16, -0.05, 0.05, "#e0d5bb");
          bx(-0.13, -0.05, 0.06, 0.12, -0.21, -0.2, "#3b2f26");
          bx(0.05, 0.13, 0.06, 0.12, -0.21, -0.2, "#3b2f26");
        },
        () => { // 沙丘
          bx(-0.7, 0.7, 0, 0.22, -0.5, 0.5, "#e8bd72", { top: "#f5d595", side: "#c79a52" });
          bx(-0.45, 0.4, 0.22, 0.4, -0.32, 0.3, "#edc57d", { top: "#f8dca2", side: "#cda058" });
        },
        () => { ping("wind", 0.8); // 風滾草
          bx(-0.2, 0.2, 0.05, 0.4, -0.2, 0.2, "#b08a52", { top: "#c9a66a", side: "#8a6a3a" });
          bx(-0.28, 0.28, 0.12, 0.3, -0.1, 0.1, "#c9a66a");
          bx(-0.1, 0.1, 0.12, 0.3, -0.28, 0.28, "#c9a66a");
        },
        () => { ping("wind", 0.8); // 砂岩拱門
          bx(-0.5, -0.25, 0, 0.8, -0.2, 0.2, "#c8794c", { top: "#dc9163", side: "#93532f" });
          bx(0.25, 0.5, 0, 0.8, -0.2, 0.2, "#c8794c", { top: "#dc9163", side: "#93532f" });
          bx(-0.5, 0.5, 0.8, 1.0, -0.2, 0.2, "#d98d5b", { top: "#e9a577", side: "#a05f36" });
        },
        () => { ping("rattle", 0.8); // 蠍子
          bx(-0.12, 0.12, 0.04, 0.14, -0.18, 0.1, "#3d2f28", { top: "#54413a" });
          bx(-0.28, -0.12, 0.04, 0.12, -0.28, -0.14, "#4a3a30");
          bx(0.12, 0.28, 0.04, 0.12, -0.28, -0.14, "#4a3a30");
          bx(-0.04, 0.04, 0.1, 0.22, 0.1, 0.18, "#3d2f28");
          bx(-0.04, 0.04, 0.2, 0.34, 0.14, 0.22, "#3d2f28");
          bx(-0.03, 0.03, 0.3, 0.4, 0.06, 0.14, "#c2452d");
        }
      ];
      list[Math.min(list.length - 1, Math.floor(r * list.length))]();
    }
  }

  // 可玩範圍內的低矮小景物（不超過小雞的高度，不影響判斷路線）。
  function drawGroundDetails(ctx, row, top) {
    const z = row.z;
    const desert = row.theme === "desert";
    const city = row.theme === "city";
    const island = row.theme === "island";
    const japan = row.theme === "japan";
    const jungle = row.theme === "jungle";
    const volcano = row.theme === "volcano";
    const jurassic = row.theme === "jurassic";
    const halloween = row.theme === "halloween";
    const xmas = row.theme === "xmas";
    for (let i = 0; i < 8; i += 1) {
      if (randomForRow(z * 17.3 + i * 5.9 + 201) < 0.42) {
        continue;
      }
      const x = (randomForRow(z * 9.1 + i * 3.7 + 77) - 0.5) * 20;
      const dz = z - 0.32 + randomForRow(z * 4.3 + i * 2.9 + 31) * 0.6;
      const pick = randomForRow(z * 6.7 + i * 8.3 + 9);
      if (jungle) {
        if (pick < 0.3) { // 蕨葉
          drawBox(ctx, x, x + 0.04, top, top + 0.2, dz, dz + 0.04, "#3f8f3f");
          drawBox(ctx, x + 0.06, x + 0.1, top, top + 0.26, dz + 0.02, dz + 0.06, "#4fa04a");
          drawBox(ctx, x + 0.12, x + 0.16, top, top + 0.18, dz, dz + 0.04, "#3f8f3f");
        } else if (pick < 0.5) { // 蘑菇
          drawBox(ctx, x + 0.03, x + 0.07, top, top + 0.1, dz + 0.03, dz + 0.07, "#f4efe2");
          drawBox(ctx, x, x + 0.1, top + 0.1, top + 0.17, dz, dz + 0.1, "#d9473f", { top: "#ef6a5e" });
          drawBox(ctx, x + 0.03, x + 0.05, top + 0.17, top + 0.18, dz + 0.03, dz + 0.05, "#ffffff");
        } else if (pick < 0.7) { // 長苔的小石頭
          drawBox(ctx, x, x + 0.16, top, top + 0.09, dz, dz + 0.12, "#7a8478", { top: "#8fb078" });
        } else if (pick < 0.86) { // 野花
          drawBox(ctx, x, x + 0.03, top, top + 0.14, dz, dz + 0.03, "#3f8f3f");
          drawBox(ctx, x - 0.03, x + 0.06, top + 0.14, top + 0.2, dz - 0.02, dz + 0.06, pick < 0.78 ? "#ffd24a" : "#ff6f91");
        } else { // 落葉
          flat(ctx, x, x + 0.16, top + 0.005, dz, dz + 0.1, "rgba(90,160,70,.7)");
        }
      } else if (volcano) {
        if (pick < 0.3) { // 小黑石
          drawBox(ctx, x, x + 0.14, top, top + 0.09, dz, dz + 0.1, "#2f2729", { top: "#4a3f42" });
        } else if (pick < 0.5) { // 餘燼
          drawBox(ctx, x, x + 0.08, top, top + 0.05, dz, dz + 0.08, "#ff7a30", { top: "#ffb347" });
        } else if (pick < 0.7) { // 化石碎骨
          drawBox(ctx, x, x + 0.3, top, top + 0.04, dz, dz + 0.05, "#efe6d2");
          drawBox(ctx, x - 0.04, x + 0.02, top, top + 0.06, dz - 0.02, dz + 0.07, "#efe6d2");
          drawBox(ctx, x + 0.28, x + 0.34, top, top + 0.06, dz - 0.02, dz + 0.07, "#efe6d2");
        } else if (pick < 0.85) { // 黑曜石碎片
          drawBox(ctx, x, x + 0.07, top, top + 0.16, dz, dz + 0.07, "#2a2433", { top: "#6d5f90" });
        } else { // 小裂縫
          flat(ctx, x, x + 0.4, top + 0.005, dz, dz + 0.04, "rgba(255,110,40,.7)");
        }
      } else if (jurassic) {
        if (pick < 0.28) { // 蕨葉
          drawBox(ctx, x, x + 0.04, top, top + 0.22, dz, dz + 0.04, "#3f8f3f");
          drawBox(ctx, x + 0.06, x + 0.1, top, top + 0.3, dz + 0.02, dz + 0.06, "#4fa04a");
          drawBox(ctx, x + 0.12, x + 0.16, top, top + 0.2, dz, dz + 0.04, "#3f8f3f");
          drawBox(ctx, x - 0.04, x + 0.2, top + 0.2, top + 0.23, dz - 0.01, dz + 0.05, "#5cc062");
        } else if (pick < 0.46) { // 化石碎骨（呼應火山）
          drawBox(ctx, x, x + 0.3, top, top + 0.04, dz, dz + 0.05, "#efe6d2");
          drawBox(ctx, x - 0.04, x + 0.02, top, top + 0.06, dz - 0.02, dz + 0.07, "#efe6d2");
          drawBox(ctx, x + 0.28, x + 0.34, top, top + 0.06, dz - 0.02, dz + 0.07, "#efe6d2");
        } else if (pick < 0.62) { // 恐龍腳印
          for (let n = 0; n < 3; n += 1) {
            flat(ctx, x + n * 0.05, x + n * 0.05 + 0.04, top + 0.005, dz + n * 0.05, dz + n * 0.05 + 0.1, "rgba(50,70,30,.5)");
          }
          flat(ctx, x + 0.02, x + 0.12, top + 0.005, dz + 0.1, dz + 0.17, "rgba(50,70,30,.5)");
        } else if (pick < 0.78) { // 小石子
          drawBox(ctx, x, x + 0.14, top, top + 0.08, dz, dz + 0.1, "#8d9498", { top: "#a8b0b4" });
        } else if (pick < 0.9) { // 木賊
          for (let n = 0; n < 3; n += 1) {
            drawBox(ctx, x + n * 0.05, x + n * 0.05 + 0.025, top, top + 0.22 + n * 0.04, dz, dz + 0.025, "#6fae5a");
          }
        } else { // 落葉
          flat(ctx, x, x + 0.16, top + 0.005, dz, dz + 0.1, "rgba(110,160,60,.7)");
        }
      } else if (halloween) {
        if (pick < 0.28) { // 小墓碑
          drawBox(ctx, x, x + 0.16, top, top + 0.26, dz, dz + 0.06, "#9aa0ad", { top: "#b8bdc9", side: "#6e7482" });
          drawBox(ctx, x + 0.05, x + 0.11, top + 0.14, top + 0.2, dz - 0.005, dz, "#6e7482");
        } else if (pick < 0.5) { // 小南瓜
          drawBox(ctx, x, x + 0.18, top, top + 0.15, dz, dz + 0.16, "#f08a24", { top: "#ffa94a", side: "#c4691a" });
          drawBox(ctx, x + 0.08, x + 0.1, top + 0.15, top + 0.21, dz + 0.07, dz + 0.09, "#3f7f3a");
        } else if (pick < 0.68) { // 糖果
          drawBox(ctx, x, x + 0.08, top, top + 0.04, dz, dz + 0.05, "#8a5bd0");
          drawBox(ctx, x + 0.12, x + 0.2, top, top + 0.04, dz + 0.03, dz + 0.08, "#f08a3c");
        } else if (pick < 0.84) { // 骷髏頭
          drawBox(ctx, x, x + 0.14, top, top + 0.13, dz, dz + 0.12, "#efe6d2", { top: "#fff8e6" });
          drawBox(ctx, x + 0.02, x + 0.06, top + 0.06, top + 0.1, dz - 0.005, dz, "#2b2438");
          drawBox(ctx, x + 0.08, x + 0.12, top + 0.06, top + 0.1, dz - 0.005, dz, "#2b2438");
        } else { // 蜘蛛網
          flat(ctx, x, x + 0.4, top + 0.005, dz, dz + 0.02, "rgba(255,255,255,.35)");
          flat(ctx, x + 0.18, x + 0.22, top + 0.005, dz - 0.18, dz + 0.2, "rgba(255,255,255,.35)");
        }
      } else if (xmas) {
        if (pick < 0.3) { // 小禮物
          const gc = [["#d9372f", "#ffd54a"], ["#2fa36b", "#ffffff"], ["#3a7bd9", "#ffd54a"]][Math.floor(pick * 10) % 3];
          drawBox(ctx, x, x + 0.16, top, top + 0.14, dz, dz + 0.14, gc[0]);
          drawBox(ctx, x + 0.06, x + 0.1, top, top + 0.145, dz - 0.005, dz + 0.145, gc[1]);
        } else if (pick < 0.5) { // 拐杖糖
          drawBox(ctx, x, x + 0.04, top, top + 0.1, dz, dz + 0.04, "#ffffff");
          drawBox(ctx, x, x + 0.04, top + 0.1, top + 0.2, dz, dz + 0.04, "#d9372f");
          drawBox(ctx, x, x + 0.12, top + 0.2, top + 0.24, dz, dz + 0.04, "#d9372f");
        } else if (pick < 0.7) { // 雪堆
          drawBox(ctx, x, x + 0.3, top, top + 0.1, dz, dz + 0.16, "#ffffff", { side: "#d6e6f0" });
        } else if (pick < 0.86) { // 冬青
          drawBox(ctx, x, x + 0.1, top, top + 0.06, dz, dz + 0.08, "#2f7d4a");
          drawBox(ctx, x + 0.04, x + 0.07, top + 0.06, top + 0.1, dz + 0.02, dz + 0.05, "#d9372f");
        } else { // 彩球
          drawBox(ctx, x, x + 0.1, top, top + 0.1, dz, dz + 0.1, pick < 0.93 ? "#d9372f" : "#e0b83a", { top: "#ffffff" });
        }
      } else if (desert) {
        if (pick < 0.28) { // 小石頭
          drawBox(ctx, x, x + 0.13, top, top + 0.08, dz, dz + 0.1, "#b58a58");
          drawBox(ctx, x + 0.17, x + 0.27, top, top + 0.05, dz + 0.03, dz + 0.11, "#c79a68");
        } else if (pick < 0.5) { // 乾草
          drawBox(ctx, x, x + 0.03, top, top + 0.2, dz, dz + 0.03, "#b59a4e");
          drawBox(ctx, x + 0.07, x + 0.1, top, top + 0.14, dz + 0.02, dz + 0.05, "#c4a95a");
          drawBox(ctx, x + 0.14, x + 0.17, top, top + 0.18, dz, dz + 0.03, "#b59a4e");
        } else if (pick < 0.68) { // 小仙人掌苗
          drawBox(ctx, x, x + 0.1, top, top + 0.2, dz, dz + 0.1, "#6aab63");
          drawBox(ctx, x + 0.02, x + 0.08, top + 0.2, top + 0.24, dz + 0.02, dz + 0.08, "#ff7fa0");
        } else if (pick < 0.84) { // 骨頭
          drawBox(ctx, x, x + 0.3, top, top + 0.04, dz, dz + 0.05, "#efe6d2");
          drawBox(ctx, x - 0.04, x + 0.02, top, top + 0.06, dz - 0.02, dz + 0.07, "#efe6d2");
          drawBox(ctx, x + 0.28, x + 0.34, top, top + 0.06, dz - 0.02, dz + 0.07, "#efe6d2");
        } else { // 腳印
          flat(ctx, x, x + 0.12, top + 0.005, dz, dz + 0.16, "rgba(150,105,50,.3)");
          flat(ctx, x + 0.22, x + 0.34, top + 0.005, dz + 0.2, dz + 0.36, "rgba(150,105,50,.3)");
        }
      } else if (japan) {
        if (pick < 0.32) { // 櫻花花瓣
          for (let n = 0; n < 4; n += 1) {
            flat(ctx, x + n * 0.09, x + n * 0.09 + 0.06, top + 0.005, dz + (n % 2) * 0.08, dz + (n % 2) * 0.08 + 0.05, "rgba(255,170,196,.95)");
          }
        } else if (pick < 0.52) { // 青苔
          drawBox(ctx, x, x + 0.26, top, top + 0.05, dz, dz + 0.16, "#5f9a4a", { top: "#78b35e" });
        } else if (pick < 0.74) { // 踏石
          drawBox(ctx, x, x + 0.3, top, top + 0.04, dz, dz + 0.22, "#9a9ea6", { top: "#b5b9c0" });
        } else if (pick < 0.88) { // 小石子
          drawBox(ctx, x, x + 0.12, top, top + 0.08, dz, dz + 0.1, "#8d98a0", { top: "#b0bac0" });
        } else { // 竹筍
          drawBox(ctx, x, x + 0.07, top, top + 0.16, dz, dz + 0.07, "#8fb85a", { top: "#b0d374" });
        }
      } else if (island) {
        if (pick < 0.25) { // 貝殼
          drawBox(ctx, x, x + 0.12, top, top + 0.07, dz, dz + 0.1, "#f5d6e0", { top: "#ffffff" });
          drawBox(ctx, x + 0.04, x + 0.09, top + 0.07, top + 0.1, dz + 0.02, dz + 0.07, "#fff");
        } else if (pick < 0.45) { // 海星
          drawBox(ctx, x, x + 0.22, top, top + 0.03, dz + 0.07, dz + 0.13, "#f08a3c");
          drawBox(ctx, x + 0.08, x + 0.14, top, top + 0.03, dz, dz + 0.2, "#f08a3c");
        } else if (pick < 0.7) { // 腳印
          flat(ctx, x, x + 0.1, top + 0.005, dz, dz + 0.15, "rgba(176,140,80,.32)");
          flat(ctx, x + 0.2, x + 0.3, top + 0.005, dz + 0.18, dz + 0.33, "rgba(176,140,80,.32)");
        } else if (pick < 0.86) { // 海草
          drawBox(ctx, x, x + 0.04, top, top + 0.14, dz, dz + 0.04, "#4f8f4a");
          drawBox(ctx, x + 0.07, x + 0.11, top, top + 0.2, dz + 0.02, dz + 0.06, "#3f7f3f");
        } else { // 小浮木
          drawBox(ctx, x, x + 0.34, top, top + 0.06, dz, dz + 0.07, "#b08a5a");
        }
      } else if (city) {
        if (pick < 0.3) { // 人孔蓋
          drawBox(ctx, x, x + 0.22, top, top + 0.02, dz, dz + 0.16, "#6e757c", { top: "#838b93" });
        } else if (pick < 0.52) { // 水漬
          flat(ctx, x, x + 0.4, top + 0.005, dz, dz + 0.2, "rgba(120,170,200,.35)");
        } else if (pick < 0.76) { // 落葉
          drawBox(ctx, x, x + 0.08, top, top + 0.02, dz, dz + 0.06, "#d98b3a");
          drawBox(ctx, x + 0.14, x + 0.21, top, top + 0.02, dz + 0.05, dz + 0.1, "#c4552f");
        } else { // 紙杯
          drawBox(ctx, x, x + 0.07, top, top + 0.1, dz, dz + 0.07, "#f2efe6");
        }
      } else if (pick < 0.3) { // 雪堆
        drawBox(ctx, x, x + 0.3, top, top + 0.1, dz, dz + 0.16, "#ffffff", { side: "#d6e6f0" });
      } else if (pick < 0.55) { // 腳印
        for (let n = 0; n < 4; n += 1) {
          flat(ctx, x + n * 0.14, x + n * 0.14 + 0.07, top + 0.005, dz + (n % 2) * 0.12, dz + (n % 2) * 0.12 + 0.09, "rgba(100,145,185,.4)");
        }
      } else if (pick < 0.8) { // 小冰晶
        drawBox(ctx, x, x + 0.08, top, top + 0.2, dz, dz + 0.08, "#a9dcf0", { top: "#e6f9ff", side: "#7fbad4" });
        drawBox(ctx, x + 0.1, x + 0.17, top, top + 0.12, dz + 0.03, dz + 0.1, "#bfe8f7", { top: "#f2fdff" });
      } else { // 石子
        drawBox(ctx, x, x + 0.13, top, top + 0.08, dz, dz + 0.1, "#8d98a0", { top: "#ffffff" });
      }
    }
  }

  // 場景裝飾（只放在可玩範圍之外）。
  function drawRowDecor(ctx, row, top) {
    const z = row.z;
    const decor = [];
    // 可玩範圍變寬了，裝飾放在範圍外；大廳示範的活動範圍較窄，裝飾維持靠近中間。
    const decorStart = game.demoView ? 4.9 : X_LIMIT + 0.9;
    const chance = row.theme === "city" ? (row.type === "road" ? 0.5 : 0.2)
      : row.type === "sand" ? 0.38 : row.type === "snow" ? 0.4 : 0.35;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i += 1) {
        if (randomForRow(z * 13.7 + i * 3.1 + side * 5.3 + 101) < chance) {
          continue;
        }
        decor.push({
          zo: row.theme === "city" && row.type === "road" ? 0.34 : 0,
          x: side * (decorStart + i * 2 + randomForRow(z * 7.3 + i + side * 9.1) * 0.6),
          r: randomForRow(z * 3.9 + i * 7.7 + side * 2.3 + 55),
          s: 0.85 + randomForRow(z * 2.1 + i * 5.3 + side * 4.1 + 17) * 0.45
        });
      }
    }
    decor.sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX));
    decor.forEach(item => drawDecor(ctx, row, item, top));
  }

  const isGravel = z => randomForRow(Math.floor(z / 3) + 17) < 0.4;

  // 新主題的地面質感、小火山噴發、動物與裝飾。
  function drawMiniVolcano(ctx, x, z, top, t, seed) {
    drawBox(ctx, x - 0.3, x + 0.3, top, top + 0.12, z - 0.22, z + 0.22, "#4a3f42", { top: "#5a4e52", side: "#2f2729" });
    drawBox(ctx, x - 0.2, x + 0.2, top + 0.12, top + 0.24, z - 0.14, z + 0.14, "#554a4e", { top: "#665a5e", side: "#352d30" });
    drawBox(ctx, x - 0.11, x + 0.11, top + 0.24, top + 0.27, z - 0.08, z + 0.08, "#ff6a2a", { top: "#ffb347", side: "#d9501a" });
    const cyc = (t / 3000 + seed * 3) % 1;
    if (cyc < 0.4) {
      ambDecor("volcano", x, z, 0.9);
      const p = cyc / 0.4;
      for (let n = 0; n < 5; n += 1) {
        const ang = n * 1.9 + seed * 7;
        const h = Math.sin(p * Math.PI) * (0.7 + 0.2 * (n % 3));
        const dx = Math.cos(ang) * p * 0.5;
        const dz = Math.sin(ang) * p * 0.15;
        const y = top + 0.27 + h;
        drawBox(ctx, x + dx - 0.04, x + dx + 0.04, y, y + 0.08, z + dz - 0.04, z + dz + 0.04, n % 2 ? "#ffb347" : "#ff6a2a");
      }
      drawBox(ctx, x - 0.03, x + 0.03, top + 0.12, top + 0.27, z - 0.145, z - 0.14, "#ffb347");
    }
  }

  function drawThemeGround(ctx, row, top, t) {
    const z = row.z;
    const z0 = z - 0.5;
    const L = view.camX - 20;
    const R = view.camX + 20;
    const th = row.theme;
    const rnd = (a, b) => randomForRow(z * a + b);
    if (th === "jungle") {
      for (let i = 0; i < 10; i += 1) {
        const gx = L + rnd(31, i) * (R - L);
        const dz = z0 + 0.08 + rnd(17, i) * 0.78;
        flat(ctx, gx, gx + 0.07, top + 0.004, dz, dz + 0.15, "rgba(30,100,45,.32)");
      }
      for (let i = 0; i < 3; i += 1) {
        const gx = L + rnd(19, i + 5) * (R - L);
        const dz = z0 + 0.12 + rnd(7, i + 2) * 0.7;
        flat(ctx, gx, gx + 0.6 + rnd(3, i) * 0.8, top + 0.004, dz, dz + 0.18, "rgba(120,84,48,.28)");
      }
    } else if (th === "jurassic") {
      for (let i = 0; i < 10; i += 1) {
        const gx = L + rnd(31, i) * (R - L);
        const dz = z0 + 0.08 + rnd(17, i) * 0.78;
        flat(ctx, gx, gx + 0.07, top + 0.004, dz, dz + 0.16, "rgba(25,90,40,.34)");
      }
      for (let i = 0; i < 3; i += 1) {
        const gx = L + rnd(19, i + 5) * (R - L);
        const dz = z0 + 0.12 + rnd(7, i + 2) * 0.7;
        flat(ctx, gx, gx + 0.6 + rnd(3, i) * 0.9, top + 0.004, dz, dz + 0.18, "rgba(130,92,50,.3)");
      }
    } else if (th === "volcano") {
      for (let i = 0; i < 5; i += 1) {
        const gx = L + rnd(29, i) * (R - L);
        const dz = z0 + 0.1 + rnd(13, i) * 0.78;
        const len = 0.4 + rnd(5, i + 3) * 1.1;
        const a = 0.45 + 0.3 * Math.sin(t * 0.003 + i + z);
        flat(ctx, gx, gx + len, top + 0.005, dz, dz + 0.05, `rgba(255,110,40,${a})`);
        flat(ctx, gx + 0.05, gx + len - 0.05, top + 0.006, dz + 0.012, dz + 0.035, `rgba(255,214,110,${a * 0.8})`);
      }
      for (let i = 0; i < 5; i += 1) {
        const gx = L + rnd(23, i + 11) * (R - L);
        const dz = z0 + 0.1 + rnd(9, i + 4) * 0.75;
        flat(ctx, gx, gx + 0.5 + rnd(2, i) * 0.7, top + 0.004, dz, dz + 0.14, "rgba(120,110,110,.3)");
      }
      if (rnd(5.1, 3) < 0.3) {
        const mx = (rnd(3.3, 9) - 0.5) * 16;
        drawMiniVolcano(ctx, mx, z, top, t, rnd(1.3, 7));
      }
    } else if (th === "halloween") {
      for (let i = 0; i < 9; i += 1) {
        const gx = L + rnd(31, i) * (R - L);
        const dz = z0 + 0.1 + rnd(17, i) * 0.75;
        flat(ctx, gx, gx + 0.08, top + 0.004, dz, dz + 0.14, "rgba(30,20,60,.3)");
      }
      for (let i = 0; i < 2; i += 1) {
        const gx = L + rnd(21, i + 3) * (R - L);
        const dz = z0 + 0.1 + rnd(11, i + 6) * 0.7;
        flat(ctx, gx, gx + 1.2 + rnd(3, i) * 1.6, top + 0.004, dz, dz + 0.2, "rgba(225,215,255,.13)");
      }
    } else {
      for (let i = 0; i < 9; i += 1) {
        const gx = L + rnd(29, i) * (R - L);
        const dz = z0 + 0.08 + rnd(13, i) * 0.8;
        flat(ctx, gx, gx + 0.06, top + 0.004, dz, dz + 0.06, "rgba(190,225,255,.9)");
      }
      for (let i = 0; i < 4; i += 1) {
        const gx = L + rnd(19, i + 2) * (R - L);
        const dz = z0 + 0.12 + rnd(7, i + 8) * 0.7;
        flat(ctx, gx, gx + 0.9 + rnd(5, i) * 1.2, top + 0.004, dz, dz + 0.04, "rgba(140,180,214,.3)");
      }
    }
    drawGroundDetails(ctx, row, top);
    row.walkers
      .slice()
      .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
      .forEach(walker => drawWalker(ctx, row, walker, top, t));
  }

  function drawRow(ctx, row, t) {
    fxT = t;
    const z = row.z;
    const z0 = z - 0.5;
    const z1 = z + 0.5;
    const top = ROW_TOP[row.type];
    const L = view.camX - 20;
    const R = view.camX + 20;
    const alt = z % 2 === 0;
    const sea = row.type === "water";
    let topC;
    let frontC;

    if (row.type === "road") {
      topC = ROAD_TOP[row.theme] || (row.theme === "desert" ? "#71665b" : row.theme === "polar" ? "#667682" : row.theme === "city" ? "#4a5057" : row.theme === "island" ? "#6e7478" : "#5d6b70");
      frontC = shade(topC, 0.68);
    } else if (row.type === "river" || sea) {
      topC = WATER_TOP[row.theme] ? (alt ? WATER_TOP[row.theme][0] : WATER_TOP[row.theme][1])
        : !sea ? (alt ? "#4a9ab2" : "#4c9bb1")
        : row.theme === "island" ? (alt ? "#25b8c4" : "#2bbfca")
        : row.theme === "polar" ? (alt ? "#3487ae" : "#3a8cb3")
        : (alt ? "#2f93bd" : "#3598c1");
      frontC = shade(topC, 0.62);
    } else if (row.type === "sand") {
      topC = row.theme === "island" ? (alt ? "#f6e6b8" : "#f0dcab") : alt ? "#ebc078" : "#e5b96d";
      frontC = shade(topC, 0.8);
    } else if (row.type === "snow") {
      // 南北極：依區段交替偏藍（南極冰原）與偏白（北極雪地）的雪色。
      const bluish = randomForRow(Math.floor(z / 4) + 9) < 0.5;
      topC = bluish ? (alt ? "#e1f0f9" : "#d8eaf6") : (alt ? "#fbfdff" : "#f1f7fc");
      frontC = bluish ? "#a9c9dc" : "#c4d3e0";
    } else if (row.type === "rail") {
      topC = "#8f8a82";
      frontC = shade(topC, 0.7);
    } else if (row.type === "garden") {
      if (isGravel(z)) {
        topC = alt ? "#ece6d4" : "#e5dfcc";
        frontC = "#bdb7a0";
      } else {
        topC = alt ? "#93bd6c" : "#8bb565";
        frontC = "#648d49";
      }
    } else if (row.type === "pave") {
      topC = alt ? "#cfd2d6" : "#c6c9ce";
      frontC = "#9a9ea6";
    } else {
      topC = alt ? "#9bd58c" : "#91ce83";
      frontC = "#6fae65";
    }

    const groundTone = GROUND_TOP[row.theme];
    if (groundTone && (row.type === "grass" || row.type === "sand" || row.type === "snow")) {
      topC = alt ? groundTone[0] : groundTone[1];
      frontC = groundTone[2];
    }
    poly(ctx, [project(L, top, z0), project(R, top, z0), project(R, BASE_Y, z0), project(L, BASE_Y, z0)], frontC);
    poly(ctx, [project(L, top, z0), project(R, top, z0), project(R, top, z1), project(L, top, z1)], topC);
    if (row.type === "river" || sea) {
      drawWaterFx(ctx, row, top, t);
    }

    if (row.type === "rail") {
      for (let x = Math.floor(L / 0.7) * 0.7; x < R; x += 0.7) {
        flat(ctx, x, x + 0.22, top + 0.004, z - 0.38, z + 0.38, "#5a4a3a");
      }
      flat(ctx, L, R, top + 0.01, z - 0.27, z - 0.21, "#c4cad0");
      flat(ctx, L, R, top + 0.01, z + 0.21, z + 0.27, "#c4cad0");
      // 列車快來了：整條鐵道閃紅光。
      const warn = row.cars.some(c => c.state === "warn" || (c.state === "go" && c.x * c.direction < 10 + c.len * 0.5));
      if (warn) {
        const on = Math.sin(t / 110) > 0;
        flat(ctx, L, R, top + 0.012, z0, z1, on ? "rgba(255,70,60,.42)" : "rgba(255,200,60,.2)");
      }
      row.cars
        .filter(car => car.state === "go")
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(car => drawCar(ctx, car, row, top));
      return;
    }

    if (row.type === "road") {
      flat(ctx, L, R, top + 0.003, z0, z0 + 0.07, "rgba(35,48,48,.34)");
      flat(ctx, L, R, top + 0.003, z1 - 0.07, z1, "rgba(35,48,48,.34)");
      const polar = isPolar(row.theme) || row.theme === "xmas";
      const dash = ROAD_DASH[row.theme] || (row.theme === "desert" ? "rgba(255,226,160,.92)" : polar ? "rgba(240,248,255,.92)" : "rgba(248,230,177,.9)");
      for (let x = Math.floor(L / 1.7) * 1.7; x < R; x += 1.7) {
        flat(ctx, x, x + 0.8, top + 0.004, z - 0.03, z + 0.03, dash);
      }
      if (polar || row.theme === "desert") {
        // 極地路面的積雪、沙漠路面被風吹來的沙。
        const drift = polar ? "rgba(255,255,255,.62)" : "rgba(236,200,134,.5)";
        for (let i = 0; i < 5; i += 1) {
          const dx = L + randomForRow(z * 23 + i * 3.3 + 7) * (R - L);
          const dz = z0 + 0.06 + randomForRow(z * 11 + i * 5.1 + 3) * 0.6;
          flat(ctx, dx, dx + 0.5 + randomForRow(z + i) * 0.8, top + 0.005, dz, dz + 0.12 + randomForRow(z * 3 + i) * 0.14, drift);
        }
      }
      if (row.theme === "jurassic") {
        // 土路上留下大大小小的恐龍腳印。
        for (let i = 0; i < 5; i += 1) {
          const fx = L + randomForRow(z * 17 + i * 4.1 + 5) * (R - L);
          const fz = z0 + 0.14 + randomForRow(z * 9 + i * 2.3 + 1) * 0.55;
          flat(ctx, fx, fx + 0.12, top + 0.005, fz, fz + 0.14, "rgba(70,48,28,.32)");
          flat(ctx, fx - 0.05, fx - 0.01, top + 0.005, fz + 0.1, fz + 0.2, "rgba(70,48,28,.32)");
          flat(ctx, fx + 0.13, fx + 0.17, top + 0.005, fz + 0.1, fz + 0.2, "rgba(70,48,28,.32)");
        }
      }
      if (row.theme === "city") {
        if (randomForRow(z * 3.3 + 88) < 0.4) {
          // 斑馬線
          const cx = (randomForRow(z * 1.7 + 14) - 0.5) * 6;
          for (let n = -3; n <= 3; n += 1) {
            flat(ctx, cx + n * 0.3, cx + n * 0.3 + 0.17, top + 0.005, z0 + 0.1, z1 - 0.1, "rgba(245,245,240,.85)");
          }
        }
        drawRowDecor(ctx, row, top);
      }
      row.cars
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(car => drawCar(ctx, car, row, top));
      return;
    }

    if (row.type === "river" || sea) {
      ctx.strokeStyle = row.theme === "volcano" ? "rgba(255,214,110,.6)" : row.theme === "halloween" ? "rgba(200,170,255,.35)" : sea ? "rgba(220,250,255,.42)" : "rgba(218,246,248,.42)";
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i += 1) {
        const wx = ((i * 4.3 + z * 2.9 + t * 0.0006 * (1 + (i % 3) * 0.3)) % 32) - 16 + view.camX;
        const wz = z - 0.3 + (i % 3) * 0.3;
        const a = project(wx, top + 0.004, wz);
        const b = project(wx + 0.5, top + 0.004, wz + 0.06);
        const c = project(wx + 1.0, top + 0.004, wz);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.quadraticCurveTo(b.x, b.y, c.x, c.y);
        ctx.stroke();
      }
      if (row.theme === "volcano") {
        // 岩漿：整面微微發亮，並冒出一顆顆岩漿泡泡。
        flat(ctx, L, R, top + 0.003, z0, z1, `rgba(255,200,80,${0.1 + 0.07 * Math.sin(t * 0.003 + z)})`);
        for (let i = 0; i < 7; i += 1) {
          const pulse = Math.sin(t * 0.004 + i * 2 + z);
          if (pulse > 0.55) {
            const bxp = L + randomForRow(z * 13 + i) * (R - L);
            const bzp = z0 + 0.15 + randomForRow(z * 7 + i) * 0.7;
            flat(ctx, bxp, bxp + 0.12 * pulse, top + 0.008, bzp, bzp + 0.1 * pulse, "#ffd35a");
          }
        }
      }
      if (row.theme === "japan") {
        for (let i = 0; i < 12; i += 1) {
          const wx = ((i * 3.1 + z * 1.7 + t * 0.0004 * (1 + (i % 3) * 0.4)) % 34) - 17 + view.camX;
          const wz = z - 0.4 + randomForRow(z * 7 + i) * 0.8;
          flat(ctx, wx, wx + 0.12, top + 0.006, wz, wz + 0.09, "rgba(255,182,203,.9)");
        }
      }
      row.platforms
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(platform => drawLog(ctx, platform, row, top));
      return;
    }

    if (NEW_THEMES[row.theme] && (row.type === "grass" || row.type === "sand" || row.type === "snow")) {
      drawThemeGround(ctx, row, top, t);
      drawRowDecor(ctx, row, top);
      return;
    }

    if (row.type === "sand") {
      for (let i = 0; i < 7; i += 1) {
        const x = L + randomForRow(z * 29 + i) * (R - L);
        const dz = z0 + 0.08 + randomForRow(z * 13 + i) * 0.8;
        flat(ctx, x, x + 0.14, top + 0.004, dz, dz + 0.1, "rgba(255,249,210,.32)");
      }
      // 沙丘波紋
      for (let i = 0; i < 5; i += 1) {
        const x = L + randomForRow(z * 19 + i * 2.7 + 5) * (R - L);
        const dz = z0 + 0.12 + randomForRow(z * 7 + i * 4.1 + 2) * 0.7;
        flat(ctx, x, x + 1.2 + randomForRow(z + i * 9) * 1.4, top + 0.004, dz, dz + 0.035, "rgba(190,138,64,.32)");
      }
      drawGroundDetails(ctx, row, top);
      row.walkers
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(walker => drawWalker(ctx, row, walker, top, t));
    } else if (row.type === "snow") {
      for (let i = 0; i < 8; i += 1) {
        const x = L + randomForRow(z * 29 + i) * (R - L);
        const dz = z0 + 0.08 + randomForRow(z * 13 + i) * 0.8;
        flat(ctx, x, x + 0.22, top + 0.004, dz, dz + 0.1, "rgba(255,255,255,.85)");
      }
      for (let i = 0; i < 5; i += 1) {
        const x = L + randomForRow(z * 19 + i * 2.7 + 5) * (R - L);
        const dz = z0 + 0.12 + randomForRow(z * 7 + i * 4.1 + 2) * 0.7;
        flat(ctx, x, x + 0.9 + randomForRow(z + i * 9) * 1.2, top + 0.004, dz, dz + 0.04, "rgba(140,180,214,.3)");
      }
      drawGroundDetails(ctx, row, top);
    } else if (row.type === "garden") {
      if (isGravel(z)) {
        // 枯山水：耙過的白沙紋路
        for (let i = 0; i < 4; i += 1) {
          flat(ctx, L, R, top + 0.004, z0 + 0.1 + i * 0.22, z0 + 0.13 + i * 0.22, "rgba(150,140,118,.4)");
        }
      } else {
        for (let i = 0; i < 9; i += 1) {
          const x = L + randomForRow(z * 31 + i) * (R - L);
          const dz = z0 + 0.1 + randomForRow(z * 17 + i) * 0.75;
          flat(ctx, x, x + 0.1, top + 0.004, dz, dz + 0.12, "rgba(60,110,50,.26)");
        }
      }
      drawGroundDetails(ctx, row, top);
      row.walkers
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(walker => drawWalker(ctx, row, walker, top, t));
    } else if (row.type === "pave") {
      // 人行道磚縫
      for (let x = Math.floor(L / 2) * 2; x < R; x += 2) {
        flat(ctx, x, x + 0.03, top + 0.004, z0, z1, "rgba(110,116,124,.3)");
      }
      flat(ctx, L, R, top + 0.004, z - 0.02, z + 0.02, "rgba(110,116,124,.18)");
      drawGroundDetails(ctx, row, top);
      row.walkers
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(walker => drawWalker(ctx, row, walker, top, t));
    } else {
      ctx.fillStyle = "rgba(55,125,62,.24)";
      for (let i = 0; i < 9; i += 1) {
        const x = L + randomForRow(z * 31 + i) * (R - L);
        const dz = z0 + 0.1 + randomForRow(z * 17 + i) * 0.75;
        flat(ctx, x, x + 0.08, top + 0.004, dz, dz + 0.14, "rgba(55,125,62,.26)");
      }
    }

    drawRowDecor(ctx, row, top);
  }

  function getStandHeight(row) {
    if (!row) {
      return ROW_TOP.grass;
    }
    return row.type === "river" || row.type === "water" ? ROW_TOP.river + 0.28 : ROW_TOP[row.type];
  }

  // 角色模型：依「由遠到近」排序（鏡頭在後方上方），並縮放到適合一格的大小。
  const playerModelCache = new Map();
  // facing：0 面向前方（看到背影）、1 面向右（看到右側面）、-1 面向左。
  // 方塊模型以 +z 為正面；轉向 = 以 y 軸旋轉 90 度（x、z 對調並取負號），方塊仍然是方塊。
  function turnBox(b, facing) {
    if (!facing) {
      return b;
    }
    const [x0, y0, z0, x1, y1, z1, color, opts] = b;
    if (facing > 0) {
      return [Math.min(z0, z1), y0, Math.min(-x0, -x1), Math.max(z0, z1), y1, Math.max(-x0, -x1), color, opts];
    }
    return [Math.min(-z0, -z1), y0, Math.min(x0, x1), Math.max(-z0, -z1), y1, Math.max(x0, x1), color, opts];
  }

  // 內建小雞：以方塊組成（面向 +z），這樣左右移動時也能像其他角色一樣轉向側面。
  const CHICK_BODY = { id: "__chick", fixedScale: 1, model: [
    [-0.17, 0, -0.08, -0.07, 0.1, 0.04, "#e99a44"],
    [0.07, 0, -0.08, 0.17, 0.1, 0.04, "#e99a44"],
    [-0.08, 0.38, 0.27, 0.08, 0.48, 0.37, "#f39a43"],
    [-0.3, 0.08, -0.27, 0.3, 0.68, 0.27, "#ffda74", { top: "#ffe9a6", side: "#e3b858" }],
    [-0.37, 0.22, -0.12, -0.3, 0.5, 0.12, "#ffe7a3", { side: "#d9ad55" }],
    [0.3, 0.22, -0.12, 0.37, 0.5, 0.12, "#ffe7a3", { side: "#d9ad55" }],
    [-0.1, 0.34, -0.37, 0.1, 0.6, -0.27, "#f0c35a", { top: "#ffe08a" }],
    [-0.21, 0.68, -0.17, 0.21, 0.82, 0.17, "#fff0c1", { side: "#e0c98f" }],
    [-0.1, 0.82, -0.05, -0.01, 0.94, 0.05, "#ee795e"],
    [0.02, 0.82, -0.05, 0.11, 0.9, 0.05, "#ee795e"],
    [-0.22, 0.71, 0.05, -0.21, 0.78, 0.11, "#2b2b2b"],
    [0.21, 0.71, 0.05, 0.22, 0.78, 0.11, "#2b2b2b"]
  ] };

  function getPlayerModel(character, facing = 0) {
    const key = `${character.id}|${facing}`;
    if (playerModelCache.has(key)) {
      return playerModelCache.get(key);
    }
    const height = Math.max(0.5, ...character.model.map(b => b[4]));
    const scale = character.fixedScale || Math.min(1.15, 1.1 / height);
    const depth = b => -0.79 * (b[1] + b[4]) / 2 + 0.62 * (b[2] + b[5]) / 2;
    const boxes = character.model.map(b => turnBox(b, facing)).sort((a, b) => (depth(b) - depth(a)) || (Math.abs(b[0] + b[3]) - Math.abs(a[0] + a[3])));
    const result = { boxes, scale };
    playerModelCache.set(key, result);
    return result;
  }

  // 掉進水裡：角色往下沉並漸漸消失在水面下。
  function drawPlayer(ctx, t) {
    if (!isDrowning()) {
      drawPlayerBody(ctx, t, 0);
      return;
    }
    const k = Math.max(0, Math.min(1, (t - game.overAt) / 450));
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - k * k * 1.05);
    drawPlayerBody(ctx, t, k * k * 0.6);
    ctx.restore();
  }

  function drawPlayerBody(ctx, t, drown) {
    let vx = game.vis.x;
    const vz = game.vis.z;
    const hopProgress = game.player.hopAt ? Math.min(1, (t - game.player.hopAt) / 190) : 1;
    const hop = hopProgress < 1 ? Math.sin(hopProgress * Math.PI) * 0.55 : 0;
    const sink = (game.player.ridingPlatform ? platformDip(game.player.dipRef) : 0) + drown;
    let base = game.vis.y + hop - sink;
    // 擠壓與拉伸：空中拉長、落地壓扁再彈回，站著不動時輕輕呼吸；被車撞到會飛出去再壓扁。
    let sx = 1;
    let sy = 1;
    if (game.over && game.endReason === "car") {
      const a = Math.max(0, (t - game.overAt) / 1000);
      vx += (game.knockDir || 1) * Math.min(a, 0.6) * 3.2;
      base += Math.max(0, 4.2 * a - 7 * a * a);
      if (a > 0.6) {
        sx = 1.35;
        sy = 0.35;
      }
    } else if (!drown) {
      const since = game.player.hopAt ? t - game.player.hopAt : 1e9;
      if (hopProgress < 1) {
        const k = Math.sin(hopProgress * Math.PI);
        sy = 1 + 0.2 * k;
        sx = 1 - 0.1 * k;
      } else if (since < 390) {
        const k = (since - 190) / 200;
        const q = Math.sin(k * TAU) * (1 - k) * 0.22;
        sy = 1 - q;
        sx = 1 + q * 0.6;
      } else if (!game.over) {
        sy = 1 + 0.02 * Math.sin(t / 320);
        sx = 1 - 0.01 * Math.sin(t / 320);
      }
    }
    const squash = 1 - hop * 0.45;
    const ground = project(vx, game.vis.y + 0.005 - sink, vz);

    if (!drown) {
      ctx.fillStyle = "rgba(37,67,41,.3)";
      ctx.beginPath();
      ctx.ellipse(ground.x, ground.y, 0.32 * ground.s * squash * sx, 0.26 * ground.s * squash * sx, 0, 0, TAU);
      ctx.fill();
    }

    const character = getCharacter(state.selectedCharacter);
    if (!character.builtin) {
      // 有立體模型的角色：用方塊畫出來。角色面向前方（遠離鏡頭），所以畫面中只會看到背影。
      if (character.model && character.model.length && typeof character.draw !== "function") {
        const m = getPlayerModel(character, game.player.facing || 0);
        m.boxes.forEach(b => {
          drawBox(ctx, vx + b[0] * m.scale * sx, vx + b[3] * m.scale * sx, base + b[1] * m.scale * sy, base + b[4] * m.scale * sy, vz + b[2] * m.scale * sx, vz + b[5] * m.scale * sx, b[6], b[7]);
        });
        return;
      }
      const p = project(vx, base, vz);
      if (typeof character.draw === "function") {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(sx, sy);
        ctx.translate(-p.x, -p.y);
        character.draw(ctx, { x: p.x, y: p.y, s: p.s, hop, t });
        ctx.restore();
        return;
      }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(sx, sy);
      ctx.font = `${Math.round(p.s * 0.95)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#000";
      ctx.fillText(character.emoji, 0, 0);
      ctx.restore();
      return;
    }

    const chick = getPlayerModel(CHICK_BODY, game.player.facing || 0);
    chick.boxes.forEach(b => {
      drawBox(ctx, vx + b[0] * sx, vx + b[3] * sx, base + b[1] * sy, base + b[4] * sy, vz + b[2] * sx, vz + b[5] * sx, b[6], b[7]);
    });
  }

  // 天空顏色：跟著角色目前所在的主題慢慢變化（叢林翠綠、火山橘紅、萬聖夜紫、聖誕淡藍）。
  // 天氣：白天、夜晚、下雨、下雪會隨時間自動切換，進入新天氣時會跳出提示。
  // 天氣按鈕選了日間、深夜、下雨、下雪、起風就固定在那種天氣；隨機天氣才會自動輪替。
  const WEATHER_LOCK = { day: "day", night: "night", rain: "rain", snow: "snow", wind: "wind" };
  const WEATHER_STATES = {
    day: { night: 0, rain: 0, snow: 0, wind: 0.3, msg: "☀️ 天亮了，晴朗的白天" },
    night: { night: 1, rain: 0, snow: 0, wind: 0.3, msg: "🌙 夜晚來臨，天色變暗了" },
    rain: { night: 0, rain: 1, snow: 0, wind: 0.55, msg: "🌧️ 下雨了" },
    snow: { night: 0, rain: 0, snow: 1, wind: 0.45, msg: "❄️ 下雪了" },
    wind: { night: 0, rain: 0, snow: 0, wind: 1, msg: "🍃 起風了，樹葉沙沙作響" },
    nightRain: { night: 1, rain: 1, snow: 0, wind: 0.55, msg: "🌧️ 夜裡下起雨來" },
    nightSnow: { night: 1, rain: 0, snow: 1, wind: 0.45, msg: "🌨️ 夜裡下起雪來" },
    nightWind: { night: 1, rain: 0, snow: 0, wind: 1, msg: "🌬️ 夜裡颳起大風" }
  };

  // 依主題改變「下雨／下雪／起風」的內容與提示：火山下岩漿雨、沙漠起沙塵暴、極地暴風雪……
  const THEME_WEATHER_MSG = {
    volcano: { rain: "🌋 下起岩漿雨了，快閃開！", snow: "🌋 火山灰像雪一樣飄落", wind: "🔥 熱風夾著火星吹來" },
    desert: { rain: "🏜️ 沙塵暴來襲", snow: "🏜️ 沙塵暴來襲", wind: "🏜️ 熱風捲起黃沙" },
    polar: { rain: "🌨️ 暴風雪來了", wind: "🌬️ 寒風呼嘯" },
    xmas: { rain: "🌨️ 暴風雪來了", snow: "🎄 下起聖誕雪" },
    jungle: { rain: "🌴 熱帶午後大雷雨", snow: "🌫️ 叢林起霧了" },
    island: { rain: "🌴 熱帶陣雨來了", snow: "🌴 熱帶陣雨來了", wind: "🌴 海風吹得椰子樹沙沙響" },
    jurassic: { rain: "🌧️ 史前的傾盆大雨", snow: "🌋 火山灰飄落下來" },
    halloween: { rain: "🌧️ 詭異的紫色雨落下", snow: "🕸️ 灰燼般的碎屑飄落", wind: "👻 陰風陣陣" },
    japan: { rain: "🌧️ 下起梅雨", wind: "🌸 風吹起櫻花雨" }
  };

  // 降水樣式：kind 決定畫法（streak 雨絲、flake 飄落物、dust 橫吹沙塵、mist 薄霧），
  // sky／cloud 是這種天氣的天空灰度與雲色，tint 是整個畫面的色調。
  const PRECIP = {
    rain: { kind: "streak", n: 120, spd: 0.7, len: [10, 22], lw: 1.4, col: "205,225,255", al: 0.55, tint: "60,75,95", tintA: 0.12, flash: "255,255,255", sky: [[128, 140, 152], [190, 199, 205]], cloud: [105, 116, 130] },
    tropical: { kind: "streak", n: 190, spd: 0.95, len: [12, 26], lw: 1.6, col: "190,235,230", al: 0.6, tint: "30,70,70", tintA: 0.16, flash: "255,255,255", sky: [[96, 128, 128], [160, 196, 190]], cloud: [78, 104, 104] },
    lava: { kind: "streak", n: 110, spd: 0.62, len: [12, 26], lw: 2.2, col: "255,138,48", head: "255,226,150", glow: true, al: 0.85, tint: "110,28,10", tintA: 0.2, flash: "255,140,60", sky: [[96, 44, 36], [168, 86, 52]], cloud: [70, 36, 32] },
    spooky: { kind: "streak", n: 120, spd: 0.7, len: [10, 22], lw: 1.4, col: "196,160,255", al: 0.55, tint: "40,20,70", tintA: 0.16, flash: "190,255,170", sky: [[70, 56, 98], [128, 108, 160]], cloud: [58, 46, 84] },
    snow: { kind: "flake", n: 70, spd: 0.05, size: [1.2, 3.4], col: "255,255,255", al: 1, windMul: 1, sky: [[128, 140, 152], [190, 199, 205]], cloud: [105, 116, 130] },
    blizzard: { kind: "flake", n: 150, spd: 0.11, size: [1.2, 3.2], col: "255,255,255", al: 1, windMul: 5, tint: "220,232,245", tintA: 0.18, sky: [[170, 182, 196], [214, 222, 230]], cloud: [150, 162, 176] },
    ash: { kind: "flake", n: 90, spd: 0.035, size: [1, 3], col: "84,76,80", col2: "255,150,60", every: 6, al: 1, windMul: 2, tint: "40,30,30", tintA: 0.1, sky: [[92, 80, 84], [150, 134, 132]], cloud: [72, 64, 66] },
    sand: { kind: "dust", n: 180, col: "255,240,204", al: 0.8, tint: "205,160,95", tintA: 0.3, sky: [[176, 140, 92], [222, 188, 136]], cloud: [190, 156, 108] },
    mist: { kind: "mist", n: 16, col: "235,248,236", al: 0.22, tint: "225,240,228", tintA: 0.16, sky: [[150, 170, 160], [205, 220, 212]], cloud: [176, 194, 186] }
  };
  // 每個主題「下雨」「下雪」時實際出現的東西。
  const PRECIP_MAP = {
    classic: { rain: "rain", snow: "snow" },
    city: { rain: "rain", snow: "snow" },
    japan: { rain: "rain", snow: "snow" },
    polar: { rain: "blizzard", snow: "snow" },
    xmas: { rain: "blizzard", snow: "snow" },
    desert: { rain: "sand", snow: "sand" },
    island: { rain: "tropical", snow: "tropical" },
    jungle: { rain: "tropical", snow: "mist" },
    jurassic: { rain: "tropical", snow: "ash" },
    volcano: { rain: "lava", snow: "ash" },
    halloween: { rain: "spooky", snow: "ash" }
  };
  // 隨風飄的小東西：樹葉、櫻花瓣、火星、枯葉、沙粒。
  const LEAF_KIND = { classic: "leaf", city: "leaf", island: "leaf", jungle: "leaf", jurassic: "leaf", japan: "petal", volcano: "ember", halloween: "deadleaf", desert: "grain" };
  const LEAF_STYLE = {
    leaf: { cols: ["#6bb85a", "#4f9d52", "#e8913a", "#8cc66a"], size: [3.2, 5.5], fall: 0.014 },
    petal: { cols: ["#f8b4c8", "#fcd0de", "#f4a6bf"], size: [2.6, 4.2], fall: 0.012 },
    ember: { cols: ["#ff8a3a", "#ffb347", "#ff6a2a"], size: [1.6, 3], fall: 0.03, rise: true },
    deadleaf: { cols: ["#c26a2a", "#8a5a3a", "#7a5a8a"], size: [3.2, 5.2], fall: 0.014 },
    grain: { cols: ["#d9b676", "#c9a66a"], size: [14, 30], fall: 0.004, streak: true }
  };

  function weatherMessage(key, theme) {
    const kind = /rain/i.test(key) ? "rain" : /snow/i.test(key) ? "snow" : /wind/i.test(key) ? "wind" : "";
    const custom = kind && THEME_WEATHER_MSG[theme] ? THEME_WEATHER_MSG[theme][kind] : "";
    return custom || WEATHER_STATES[key].msg;
  }

  function updateWeather(t) {
    fxT = t;
    const fixedKey = WEATHER_LOCK[state.selectedMode] || null;
    if (!game.weather) {
      const all = Object.keys(WEATHER_STATES).filter(isWeatherUnlocked); // 隨機只會抽到已解鎖的天氣
      const key = fixedKey || (game.demoView ? "day" : all[Math.floor(Math.random() * all.length)]);
      game.weather = Object.assign({ key, last: t, nextAt: t + 25000 }, { night: WEATHER_STATES[key].night, rain: WEATHER_STATES[key].rain, snow: WEATHER_STATES[key].snow, wind: WEATHER_STATES[key].wind });
    }
    const w = game.weather;
    const dt = Math.max(0, Math.min(100, t - w.last));
    w.last = t;
    if (game.demoView && game.modeSeen !== state.selectedMode) {
      // 大廳換了天氣選項：選「隨機天氣」就立刻抽一個新天氣。
      if (game.modeSeen !== undefined && !fixedKey) {
        w.nextAt = 0;
      }
      game.modeSeen = state.selectedMode;
    }
    if (fixedKey) {
      // 固定天氣：直接朝目標天氣漸變；之後改回隨機時，過幾秒才會開始輪替。
      w.key = fixedKey;
      w.nextAt = t + 8000;
    } else if (t >= w.nextAt) {
      const keys = Object.keys(WEATHER_STATES).filter(k => k !== w.key && isWeatherUnlocked(k));
      if (keys.length) {
        w.key = keys[Math.floor(Math.random() * keys.length)];
      }
      w.nextAt = t + 30000 + Math.random() * 15000;
      if (!game.demoView && state.activeSession && !game.over) {
        const here = game.rows.get(Math.round(game.vis.z));
        showToast(weatherMessage(w.key, here ? here.theme : "classic"));
      }
    }
    const goal = WEATHER_STATES[w.key];
    const k = Math.min(1, dt * (game.demoView ? 0.002 : 0.0008));
    for (const name of ["night", "rain", "snow", "wind"]) {
      w[name] += (goal[name] - w[name]) * k;
    }
    fxWind = w.wind;
    // 風的「時鐘」：風越大走得越快，讓飄落物的橫向速度能平順變化。
    game.windX = (game.windX || 0) + dt * (0.4 + 1.6 * w.wind);
    updatePrecip(dt);
  }

  // 依角色目前所在的主題，決定「雨」「雪」「飄落葉」各自要畫哪一種，換主題時先淡出再換成新的。
  function updatePrecip(dt) {
    const wx = game.weather;
    if (!game.px) {
      game.px = { rain: { type: null, a: 0 }, snow: { type: null, a: 0 }, leaf: { type: null, a: 0 }, gray: [PRECIP.rain.sky[0].slice(), PRECIP.rain.sky[1].slice(), PRECIP.rain.cloud.slice()] };
    }
    const px = game.px;
    const row = game.rows.get(Math.round(game.vis.z));
    const theme = row ? row.theme : "classic";
    const map = PRECIP_MAP[theme] || PRECIP_MAP.classic;
    const baseSnow = theme === "polar" || theme === "xmas" ? 1 : 0;
    const k = Math.min(1, dt * 0.0025);
    const step = (ch, type, level) => {
      if (ch.type !== type) {
        ch.a += (0 - ch.a) * k * 1.6;
        if (ch.a < 0.03) {
          ch.type = type;
          ch.a = 0;
        }
      } else {
        ch.a += (level - ch.a) * k;
      }
    };
    step(px.rain, map.rain, wx.rain);
    step(px.snow, map.snow, Math.max(baseSnow, wx.snow));
    const leafType = LEAF_KIND[theme] || null;
    step(px.leaf, leafType, leafType ? 1 : 0);
    // 天空灰度與雲色：跟著目前最明顯的降水類型慢慢變（岩漿雨是暗紅、沙塵暴是黃褐）。
    const dom = px.rain.a >= px.snow.a ? px.rain : px.snow;
    const cfg = PRECIP[dom.type] || PRECIP.rain;
    for (let c = 0; c < 3; c += 1) {
      px.gray[0][c] += (cfg.sky[0][c] - px.gray[0][c]) * 0.05;
      px.gray[1][c] += (cfg.sky[1][c] - px.gray[1][c]) * 0.05;
      px.gray[2][c] += (cfg.cloud[c] - px.gray[2][c]) * 0.05;
    }
  }

  // 夜色、星星與月亮。
  function drawNightSky(ctx, t, width, height) {
    const w = game.weather;
    const cover = Math.max(w.rain, w.snow) * 0.6;
    const r = Math.min(34, width * 0.035);
    const sunA = (1 - w.night) * (1 - cover);
    if (sunA > 0.02) {
      ctx.globalAlpha = sunA;
      ctx.fillStyle = "rgba(255,255,255,.6)";
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.12, r, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (w.night > 0.03) {
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < 46; i += 1) {
        const tw = 0.5 + 0.5 * Math.sin(t * 0.002 * (0.6 + randomForRow(i * 4.1)) + i * 3);
        ctx.globalAlpha = w.night * (1 - cover) * (0.35 + 0.6 * tw);
        const sx = randomForRow(i * 7.7 + 3) * width;
        const sy = randomForRow(i * 5.3 + 9) * height * 0.3;
        const ss = 1 + randomForRow(i * 2.9) * 1.4;
        ctx.fillRect(sx, sy, ss, ss);
      }
      ctx.globalAlpha = w.night * (1 - cover * 0.8);
      ctx.fillStyle = "#fff4c2";
      ctx.beginPath();
      ctx.arc(width * 0.82, height * 0.12, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "rgba(220,205,150,.55)";
      ctx.beginPath();
      ctx.arc(width * 0.82 - r * 0.3, height * 0.12 - r * 0.2, r * 0.22, 0, TAU);
      ctx.arc(width * 0.82 + r * 0.35, height * 0.12 + r * 0.3, r * 0.15, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    // 下雨下雪時天上多一層灰雲。
    if (cover > 0.03) {
      const cg = game.px ? game.px.gray[2] : [105, 116, 130];
      ctx.fillStyle = `rgba(${cg.map(Math.round).join(",")},${0.75 * cover})`;
      for (const c of [0.05, 0.3, 0.62, 0.9]) {
        const cx = width * c;
        const cy = height * 0.07 + (c * 37 % 1) * 14;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, TAU);
        ctx.arc(cx + 26, cy - 8, 28, 0, TAU);
        ctx.arc(cx + 56, cy, 20, 0, TAU);
        ctx.fill();
      }
    }
  }

  // 夜晚的暗色濾鏡。
  function drawNightTint(ctx, width, height) {
    const n = game.weather.night;
    if (n < 0.02) {
      return;
    }
    ctx.fillStyle = `rgba(8,12,44,${0.5 * n})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 雨、雪、岩漿雨、火山灰、沙塵暴、霧：依 PRECIP 設定畫出來。
  function drawPrecip(ctx, t, width, height) {
    const px = game.px;
    if (!px) {
      return;
    }
    for (const name of ["snow", "rain"]) {
      const ch = px[name];
      if (ch.type && ch.a > 0.02) {
        drawPrecipType(ctx, t, width, height, PRECIP[ch.type], ch.a, name === "rain");
      }
    }
  }

  function drawPrecipType(ctx, t, width, height, cfg, a, canFlash) {
    if (cfg.tint) {
      ctx.fillStyle = `rgba(${cfg.tint},${cfg.tintA * a})`;
      ctx.fillRect(0, 0, width, height);
    }
    const lean = 0.08 + 0.3 * fxWind; // 雨絲被風吹斜的程度
    const wClock = game.windX || 0;
    const span = width + 80;
    if (cfg.kind === "streak") {
      ctx.strokeStyle = `rgba(${cfg.col},${cfg.al * a})`;
      ctx.lineWidth = cfg.lw;
      if (cfg.glow) {
        ctx.globalCompositeOperation = "lighter";
      }
      const heads = [];
      ctx.beginPath();
      for (let i = 0; i < cfg.n; i += 1) {
        const sp = 0.8 + randomForRow(i * 3.7) * 0.6;
        const len = cfg.len[0] + randomForRow(i * 5.1) * (cfg.len[1] - cfg.len[0]);
        const y = ((randomForRow(i * 11.1) * height + t * cfg.spd * sp) % (height + 30)) - 15;
        const x = ((((randomForRow(i * 7.3) * span + y * lean) % span) + span) % span) - 40;
        ctx.moveTo(x, y);
        ctx.lineTo(x + len * lean, y + len);
        if (cfg.head) {
          heads.push(x + len * lean, y + len);
        }
      }
      ctx.stroke();
      if (cfg.head) {
        ctx.fillStyle = `rgba(${cfg.head},${cfg.al * a})`;
        ctx.beginPath();
        for (let i = 0; i < heads.length; i += 2) {
          ctx.moveTo(heads[i] + 2.4, heads[i + 1]);
          ctx.arc(heads[i], heads[i + 1], 2.4, 0, TAU);
        }
        ctx.fill();
      }
      ctx.globalCompositeOperation = "source-over";
      // 偶爾的閃電（岩漿雨是橘紅色的火山閃電）。
      if (cfg.flash && canFlash) {
        const ph = ((t / 1000) + (game.themeSeed % 7)) % 11;
        if (a > 0.8 && ph < 0.18) {
          // 閃電亮起的同時安排雷聲：光先到，雷聲隔一下才傳來。
          const cycle = Math.floor(((t / 1000) + (game.themeSeed % 7)) / 11);
          if (game.thunderCycle !== cycle) {
            game.thunderCycle = cycle;
            if (state.activeSession && !game.demoView && !game.over) {
              sound.thunder(0.5 + Math.random() * 1.2, a);
            }
          }
          const flicker = ph < 0.06 || ph > 0.1 ? 1 : 0.3;
          ctx.fillStyle = `rgba(${cfg.flash},${0.32 * flicker * (1 - ph / 0.18)})`;
          ctx.fillRect(0, 0, width, height);
        }
      }
    } else if (cfg.kind === "flake") {
      const c1 = `rgb(${cfg.col})`;
      const c2 = cfg.col2 ? `rgb(${cfg.col2})` : c1;
      const wm = cfg.windMul || 1;
      for (let i = 0; i < cfg.n; i += 1) {
        const sp = 0.4 + randomForRow(i * 3.1) * 0.9;
        const size = cfg.size[0] + randomForRow(i * 5.3) * (cfg.size[1] - cfg.size[0]);
        const x = ((randomForRow(i * 7.7) * width + Math.sin(t * 0.0007 * sp + i) * 18 + wClock * 0.012 * sp * wm) % (width + 20)) - 10;
        const y = ((randomForRow(i * 11.9) * height + t * cfg.spd * sp) % (height + 20)) - 10;
        const ember = cfg.col2 && i % cfg.every === 0;
        ctx.globalAlpha = (0.4 + 0.4 * randomForRow(i * 13.3)) * cfg.al * a;
        ctx.fillStyle = ember ? c2 : c1;
        ctx.beginPath();
        ctx.arc(x, y, ember ? size * 1.1 : size, 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (cfg.kind === "dust") {
      ctx.strokeStyle = `rgba(${cfg.col},${cfg.al * a})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < cfg.n; i += 1) {
        const sp = 0.6 + randomForRow(i * 3.3) * 0.9;
        const len = 16 + randomForRow(i * 5.9) * 34;
        const x = ((((randomForRow(i * 7.1) * span + wClock * 0.3 * sp) % span) + span) % span) - 40;
        const y = randomForRow(i * 11.3) * height + Math.sin(t * 0.002 * sp + i * 1.7) * 8;
        ctx.moveTo(x - len, y - len * 0.1);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (cfg.kind === "mist") {
      ctx.fillStyle = `rgba(${cfg.col},${cfg.al * a})`;
      ctx.beginPath();
      for (let i = 0; i < cfg.n; i += 1) {
        const sp = 0.5 + randomForRow(i * 3.9) * 0.8;
        const r = 36 + randomForRow(i * 5.5) * 50;
        const x = (((randomForRow(i * 7.9) * (width + 200) + wClock * 0.01 * sp) % (width + 200)) - 100);
        const y = height * (0.25 + 0.7 * randomForRow(i * 11.7)) + Math.sin(t * 0.0008 * sp + i) * 10;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, TAU);
      }
      ctx.fill();
    }
  }

  // 隨風飄動的樹葉、櫻花瓣、火星、枯葉、沙粒；風越大數量越多，大風時還會多出幾道風線。
  function drawWindLeaves(ctx, t, width, height) {
    const px = game.px;
    if (!px) {
      return;
    }
    const span = width + 80;
    const wClock = game.windX || 0;
    if (fxWind > 0.55) {
      const s = Math.min(1, (fxWind - 0.55) / 0.45);
      ctx.strokeStyle = `rgba(255,255,255,${0.28 * s})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      for (let i = 0; i < 7; i += 1) {
        const sp = 0.7 + randomForRow(i * 2.7 + 5) * 0.6;
        const len = 50 + randomForRow(i * 6.1) * 70;
        const x = (((randomForRow(i * 3.3) * span + wClock * 0.22 * sp) % span) - 60);
        const y = height * (0.12 + 0.7 * randomForRow(i * 4.4));
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + len * 0.5, y - 6, x + len, y);
      }
      ctx.stroke();
    }
    const ch = px.leaf;
    if (!ch.type || ch.a < 0.03) {
      return;
    }
    const st = LEAF_STYLE[ch.type];
    const count = Math.round(8 + 30 * fxWind);
    const vis = 0.45 + 0.55 * Math.min(1, Math.max(0, (fxWind - 0.3) / 0.7));
    for (let i = 0; i < count; i += 1) {
      const sp = 0.6 + randomForRow(i * 9.3 + 1) * 0.8;
      const size = st.size[0] + randomForRow(i * 4.3) * (st.size[1] - st.size[0]);
      const col = st.cols[i % st.cols.length];
      const x = ((((randomForRow(i * 3.1) * span + wClock * 0.05 * sp) % span) + span) % span) - 40;
      const cycle = (randomForRow(i * 5.7) * (height + 40) + t * st.fall * sp) % (height + 40);
      const y = (st.rise ? height + 20 - cycle : cycle - 20) + Math.sin(t * 0.003 * sp + i * 2) * 14;
      ctx.globalAlpha = ch.a * vis * (0.55 + 0.4 * randomForRow(i * 2.3));
      if (st.streak) {
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x - size, y);
        ctx.lineTo(x, y);
        ctx.stroke();
        continue;
      }
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(t * 0.004 * sp + i);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * 0.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function updateSky() {
    const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const row = game.rows.get(Math.round(game.vis.z));
    const key = row && SKY_COLORS[row.theme] ? row.theme : "base";
    const target = SKY_COLORS[key].map(hexRgb);
    // 天氣讓天空變灰（雨雪）或變暗（夜晚）。
    const wx = game.weather;
    const gray = game.px ? game.px.gray : [[128, 140, 152], [190, 199, 205]];
    const dark = [[11, 16, 48], [40, 52, 104]];
    const gm = Math.max(wx.rain, wx.snow) * 0.6;
    for (let i = 0; i < 2; i += 1) {
      for (let c = 0; c < 3; c += 1) {
        target[i][c] = target[i][c] * (1 - gm) + gray[i][c] * gm;
        target[i][c] = target[i][c] * (1 - wx.night * 0.9) + dark[i][c] * wx.night * 0.9;
      }
    }
    if (!game.skyCur) {
      game.skyCur = [target[0].slice(), target[1].slice()];
    }
    for (let i = 0; i < 2; i += 1) {
      for (let c = 0; c < 3; c += 1) {
        game.skyCur[i][c] += (target[i][c] - game.skyCur[i][c]) * 0.06;
      }
    }
    return game.skyCur.map(c => `rgb(${c.map(Math.round).join(",")})`);
  }

  // ===== 動畫特效系統：落地塵土、水花漣漪、撞擊碎片、彩帶、車尾煙、雲朵飛鳥螢火蟲、畫面震動 =====
  const FX_MAX = 280;
  const FX_REDUCED = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const FX_SURFACE = { grass: "#bfeaa8", road: "#cfd2d6", rail: "#bdb7ad", pave: "#d9dce0", snow: "#ffffff", sand: "#f5dca2", garden: "#b9dc92", gravel: "#9a8f86", leaves: "#d8a23f", mud: "#8a6c52" };
  const FX_CONFETTI = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#c77dff", "#ff9f43"];
  const EXHAUST_KINDS = { car: 1, sport: 1, truck: 1, bus: 1 };
  const fxRand = (a, b) => a + Math.random() * (b - a);

  function fxAdd(q) {
    const list = game.fx || (game.fx = []);
    if (FX_REDUCED && q.k !== "text") return;
    if (list.length >= FX_MAX) list.shift();
    q.age = -(q.delay || 0);
    list.push(q);
  }

  function fxPuff(x, y, z, color, n, spread = 1) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * TAU;
      const sp = fxRand(0.4, 1.2) * spread;
      fxAdd({ k: "puff", x, y, z, vx: Math.cos(a) * sp, vy: fxRand(0.3, 1), vz: Math.sin(a) * sp * 0.8, g: 1.4, life: fxRand(0.35, 0.6), size: fxRand(0.05, 0.1), grow: 1.5, color, a: 0.85 });
    }
  }

  function fxBits(x, y, z, color, n, power = 1, floor = y) {
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * TAU;
      const sp = fxRand(0.5, 1.6) * power;
      fxAdd({ k: "bit", x, y, z, vx: Math.cos(a) * sp, vy: fxRand(1.8, 3.6) * power, vz: Math.sin(a) * sp * 0.8, g: 11, life: fxRand(0.45, 0.8), size: fxRand(0.03, 0.06), color, floor, rot: fxRand(-9, 9) });
    }
  }

  function fxRing(x, y, z, rgb, r1, delay = 0, life = 0.6) {
    fxAdd({ k: "ring", x, y, z, r0: 0.12, r1, life, color: rgb, delay });
  }

  function fxStars(x, y, z, n) {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + Math.random() * 0.4;
      fxAdd({ k: "star", x, y, z, vx: Math.cos(a) * fxRand(1.4, 2.6), vy: fxRand(1.6, 3.4), vz: Math.sin(a) * fxRand(0.8, 1.6), g: 7, life: fxRand(0.55, 0.85), size: fxRand(0.07, 0.12), color: i % 2 ? "#ffd93d" : "#fff3b0", rot: fxRand(-8, 8) });
    }
  }

  function fxUpdate(dt) {
    const list = game.fx;
    if (!list || !dt) return;
    for (let i = list.length - 1; i >= 0; i -= 1) {
      const q = list[i];
      q.age += dt;
      if (q.age >= q.life) { list.splice(i, 1); continue; }
      if (q.age < 0 || q.vy === undefined) continue;
      q.vy -= (q.g || 0) * dt;
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.z += q.vz * dt;
      if (q.floor !== undefined && q.y < q.floor) {
        q.y = q.floor;
        q.vy = 0;
        q.vx *= 0.5;
        q.vz *= 0.5;
        q.g = 0;
      }
    }
  }

  function drawFx(ctx) {
    const list = game.fx;
    if (!list || !list.length) return;
    ctx.save();
    for (const q of list) {
      if (q.age < 0) continue;
      const k = q.age / q.life;
      const fade = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      const pt = project(q.x, q.y, q.z);
      if (q.k === "puff") {
        ctx.globalAlpha = Math.max(0, (1 - k) * (q.a || 1));
        ctx.fillStyle = q.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, q.size * (1 + q.grow * k) * pt.s, 0, TAU);
        ctx.fill();
      } else if (q.k === "bit") {
        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = q.color;
        const s = q.size * pt.s;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(q.age * (q.rot || 0));
        ctx.fillRect(-s, -s, s * 2, s * 2);
        ctx.restore();
      } else if (q.k === "confetti") {
        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = q.color;
        const s = q.size * pt.s;
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(q.age * q.rot);
        ctx.scale(1, Math.abs(Math.cos(q.age * q.rot * 1.3)) * 0.8 + 0.2);
        ctx.fillRect(-s, -s * 0.55, s * 2, s * 1.1);
        ctx.restore();
      } else if (q.k === "star") {
        ctx.globalAlpha = Math.max(0, fade);
        ctx.fillStyle = q.color;
        const s = q.size * pt.s * (1 + 0.3 * Math.sin(q.age * 20));
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(q.age * q.rot);
        ctx.beginPath();
        for (let j = 0; j < 8; j += 1) {
          const r = j % 2 ? s * 0.4 : s * 1.3;
          const a = (j / 8) * TAU;
          if (j === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else if (q.k === "ring") {
        const r = q.r0 + (q.r1 - q.r0) * (1 - Math.pow(1 - k, 2));
        ctx.strokeStyle = `rgba(${q.color},${0.8 * (1 - k)})`;
        ctx.lineWidth = Math.max(1, 3 * (1 - k));
        ctx.beginPath();
        for (let j = 0; j <= 20; j += 1) {
          const a = (j / 20) * TAU;
          const p2 = project(q.x + Math.cos(a) * r, q.y, q.z + Math.sin(a) * r * 0.75);
          if (j === 0) ctx.moveTo(p2.x, p2.y);
          else ctx.lineTo(p2.x, p2.y);
        }
        ctx.stroke();
      } else if (q.k === "text") {
        const pop = k < 0.15 ? k / 0.15 : 1;
        ctx.globalAlpha = Math.max(0, fade);
        ctx.font = `900 ${Math.round(pt.s * 0.55 * (0.6 + 0.5 * pop))}px "Noto Sans TC", "Microsoft JhengHei", system-ui, sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineWidth = Math.max(3, pt.s * 0.1);
        ctx.strokeStyle = "rgba(60,40,10,.85)";
        ctx.strokeText(q.text, pt.x, pt.y);
        ctx.fillStyle = "#ffd93d";
        ctx.fillText(q.text, pt.x, pt.y);
      }
    }
    ctx.restore();
  }

  // 起跳與落地：起跳揚起一點灰塵，落地時依腳下材質濺起塵土、碎屑，落在水上則是漣漪與水珠。
  function fxHopEvents(t) {
    const p = game.player;
    if (!p || !p.hopAt) return;
    if (p.fxHop !== p.hopAt) {
      p.fxHop = p.hopAt;
      p.fxLanded = false;
      const row = game.rows.get(Math.round(game.vis.z));
      const type = row && row.type;
      if (type !== "river" && type !== "water") {
        fxPuff(game.vis.x, (ROW_TOP[type] || 0.2) + 0.03, game.vis.z, FX_SURFACE[stepSurface(row)] || "#cfe9c0", 3, 0.6);
      }
    }
    if (!p.fxLanded && t - p.hopAt >= 190) {
      p.fxLanded = true;
      if (game.over) return;
      const row = game.rows.get(p.z);
      const type = row && row.type;
      const x = p.x;
      const z = p.z;
      if (type === "river" || type === "water") {
        const rgb = row.theme === "volcano" ? "255,190,90" : "255,255,255";
        fxRing(x, ROW_TOP.river + 0.02, z, rgb, 0.8);
        fxRing(x, ROW_TOP.river + 0.02, z, rgb, 1.15, 0.12, 0.7);
        fxBits(x, game.vis.y, z, row.theme === "volcano" ? "#ffc15a" : "#d6f1ff", 6, 0.8, ROW_TOP.river);
      } else {
        const y = ROW_TOP[type] || 0.2;
        const col = FX_SURFACE[stepSurface(row)] || "#cfe9c0";
        fxPuff(x, y + 0.03, z, col, 6, 1);
        fxBits(x, y + 0.03, z, col, 4, 0.7, y);
      }
    }
  }

  // 結束瞬間：撞車時星星、碎片、煙塵與畫面震動；落水只輕微晃動。
  function fxGameOver(reason) {
    const x = game.vis.x;
    const z = game.vis.z;
    const y = game.vis.y;
    if (reason === "car") {
      game.shake = 1;
      game.knockDir = game.hitCar ? game.hitCar.direction : 1;
      fxStars(x, y + 0.5, z, 8);
      fxBits(x, y + 0.4, z, game.hitCar ? game.hitCar.color : "#f07861", 10, 1.3, y);
      fxPuff(x, y + 0.2, z, "#8d949b", 7, 1.3);
    } else if (reason === "water" || reason === "drift") {
      game.shake = 0.3;
    } else {
      game.shake = 0.5;
    }
  }

  // 每走 10 步：彩帶噴發加上大大的步數數字。
  function fxMilestone(score) {
    const p = game.player;
    const row = game.rows.get(p.z);
    const y = (ROW_TOP[row && row.type] || 0.2) + 0.7;
    const n = score % 50 === 0 ? 60 : 28;
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * TAU;
      const sp = fxRand(0.6, 2.4);
      fxAdd({ k: "confetti", x: p.x, y, z: p.z, vx: Math.cos(a) * sp, vy: fxRand(2.2, 5), vz: Math.sin(a) * sp * 0.7, g: 6.5, life: fxRand(0.9, 1.5), size: fxRand(0.04, 0.07), color: FX_CONFETTI[i % FX_CONFETTI.length], rot: fxRand(5, 14) });
    }
    fxAdd({ k: "text", text: String(score), x: p.x, y: y + 0.5, z: p.z, vx: 0, vy: 0.9, vz: 0, g: 0, life: 1.1 });
  }

  function bumpScore(score) {
    const el = $("session-score");
    if (!el) return;
    const milestone = score > 0 && score % 10 === 0;
    el.classList.remove("is-bump", "is-milestone");
    void el.offsetWidth;
    el.classList.add(milestone ? "is-milestone" : "is-bump");
    if (milestone) fxMilestone(score);
  }

  // 附近車輛的排氣煙。
  function fxExhaust(dt) {
    if (!dt || game.over || FX_REDUCED) return;
    const pz = game.player.z;
    for (let z = pz - 2; z <= pz + 9; z += 1) {
      const row = game.rows.get(z);
      if (!row || row.type !== "road") continue;
      for (const car of row.cars) {
        if (!EXHAUST_KINDS[car.kind] || Math.abs(car.x - view.camX) > 10) continue;
        car._ex = (car._ex || 0) + dt * (0.6 + car.speed * 0.5);
        if (car._ex > 0.32) {
          car._ex = 0;
          fxAdd({ k: "puff", x: car.x - car.direction * car.len * 0.52, y: ROW_TOP.road + 0.16, z: row.z + fxRand(-0.1, 0.1), vx: -car.direction * 0.3, vy: 0.5, vz: 0, g: -0.3, life: 0.55, size: 0.045, grow: 1.8, color: "#aab0b6", a: 0.4 });
        }
      }
    }
  }

  // 水面閃光與漂流木、荷葉周圍的水波。
  function drawWaterFx(ctx, row, top, t) {
    const z = row.z;
    const lava = row.theme === "volcano";
    const glint = lava ? "255,224,150" : "255,255,255";
    for (let i = 0; i < 5; i += 1) {
      const r = randomForRow(z * 13 + i * 3.7);
      const span = 26;
      const gx = view.camX - span / 2 + ((((r * span + t * 0.0004 * (i % 2 ? 1 : -1) * (1 + r)) % span) + span) % span);
      const a = 0.5 + 0.5 * Math.sin(t * 0.004 + i * 2 + z);
      if (a < 0.25) continue;
      flat(ctx, gx, gx + 0.3 + r * 0.35, top + 0.006, z - 0.12 + r * 0.2, z - 0.09 + r * 0.2, `rgba(${glint},${0.55 * a})`);
    }
    ctx.lineWidth = 1.4;
    for (const platform of row.platforms) {
      if (Math.abs(platform.x - view.camX) > 14) continue;
      for (let j = 0; j < 2; j += 1) {
        const k = (t * 0.0008 + j * 0.5 + z * 0.37) % 1;
        const rx = platform.width / 2 + 0.1 + k * 0.45;
        const rz = 0.36 + k * 0.28;
        ctx.strokeStyle = `rgba(${glint},${0.5 * (1 - k)})`;
        ctx.beginPath();
        for (let s = 0; s <= 16; s += 1) {
          const a = (s / 16) * TAU;
          const p = project(platform.x + Math.cos(a) * rx, top + 0.008, z + Math.sin(a) * rz);
          if (s === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        }
        ctx.stroke();
      }
    }
  }

  // 天空的生命：緩緩飄動的雲、飛過的小鳥（萬聖夜是蝙蝠）、夜晚的螢火蟲。
  const SKY_CLOUDS = [
    { y: 0.06, s: 1, v: 6, o: 0.1 }, { y: 0.12, s: 0.75, v: 9, o: 0.45 }, { y: 0.04, s: 1.25, v: 4, o: 0.7 },
    { y: 0.17, s: 0.65, v: 11, o: 0.25 }, { y: 0.09, s: 0.9, v: 7, o: 0.9 }
  ];
  function drawSkyLife(ctx, t, width, height) {
    const w = game.weather;
    const cover = Math.max(w.rain, w.snow) * 0.6;
    const cloudA = 0.55 * (1 - w.night * 0.75) * (1 - cover);
    if (cloudA > 0.02) {
      ctx.fillStyle = `rgba(255,255,255,${cloudA})`;
      const span = width + 200;
      for (const c of SKY_CLOUDS) {
        const cx = ((((c.o * span + (t / 1000) * c.v * (1 + fxWind) - game.camX * 4) % span) + span) % span) - 100;
        const cy = height * c.y;
        const u = c.s;
        ctx.beginPath();
        ctx.arc(cx, cy, 12 * u, 0, TAU);
        ctx.arc(cx + 14 * u, cy - 5 * u, 16 * u, 0, TAU);
        ctx.arc(cx + 31 * u, cy, 11 * u, 0, TAU);
        ctx.fill();
      }
    }
    const row = game.rows.get(Math.round(game.vis.z));
    const spooky = row && row.theme === "halloween";
    const birdA = (spooky ? 1 : 1 - w.night) * (1 - cover) * (w.rain > 0.2 ? 0 : 1);
    if (birdA > 0.05 && !FX_REDUCED) {
      ctx.save();
      ctx.globalAlpha = birdA * 0.8;
      ctx.strokeStyle = spooky ? "#2a1f3f" : "#55616c";
      ctx.lineWidth = spooky ? 2.4 : 1.7;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = 0; i < 3; i += 1) {
        const u = (((t * 0.000018 * (1 + i * 0.35) + i * 0.37) % 1.3) + 1.3) % 1.3;
        const bx = (u - 0.15) * width;
        const by = height * (0.14 + i * 0.045) + Math.sin(t * 0.0007 + i * 2) * 8;
        const f = Math.sin(t * (spooky ? 0.016 : 0.011) + i * 2.1);
        const sz = (spooky ? 9 : 7) * (1 - i * 0.12);
        ctx.beginPath();
        ctx.moveTo(bx - sz, by - sz * 0.55 * f);
        ctx.quadraticCurveTo(bx - sz * 0.4, by - sz * 0.5 * f - 2, bx, by);
        ctx.quadraticCurveTo(bx + sz * 0.4, by - sz * 0.5 * f - 2, bx + sz, by - sz * 0.55 * f);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (w.night > 0.25 && cover < 0.3 && !FX_REDUCED) {
      ctx.save();
      for (let i = 0; i < 16; i += 1) {
        const fx = width * (randomForRow(i * 3.3 + 1) + 0.04 * Math.sin(t * 0.0006 + i * 1.7));
        const fy = height * (0.5 + 0.45 * randomForRow(i * 5.1 + 2)) + Math.sin(t * 0.0009 + i * 2.3) * 10;
        const a = w.night * (1 - cover) * Math.pow(0.5 + 0.5 * Math.sin(t * 0.003 + i * 5), 2);
        ctx.fillStyle = `rgba(255,240,150,${0.22 * a})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 5.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = `rgba(255,250,200,${0.9 * a})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 1.8, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawGameScene(timestamp) {
    if (!gameContext || !game.width || !game.height) {
      return;
    }
    const ctx = gameContext;
    const width = game.width;
    const height = game.height;
    setupView();
    view.camX = game.camX;
    view.camZ = game.cameraZ;

    updateWeather(timestamp);
    const skyCss = updateSky();
    const skyKey = skyCss[0] + "|" + skyCss[1] + "|" + height;
    if (ctx.__skyKey !== skyKey) {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, skyCss[0]);
      g.addColorStop(1, skyCss[1]);
      ctx.__skyKey = skyKey;
      ctx.__sky = g;
    }
    ctx.fillStyle = ctx.__sky;
    ctx.fillRect(0, 0, width, height);

    drawNightSky(ctx, timestamp, width, height);
    drawSkyLife(ctx, timestamp, width, height);

    const fxDt = game.fxLast ? Math.min(0.05, Math.max(0, (timestamp - game.fxLast) / 1000)) : 0;
    game.fxLast = timestamp;
    fxHopEvents(timestamp);
    fxExhaust(fxDt);
    fxUpdate(fxDt);
    game.shake = Math.max(0, (game.shake || 0) - fxDt * 2.6);
    ctx.save();
    if (game.shake > 0 && !FX_REDUCED) {
      const amp = 9 * game.shake * game.shake;
      ctx.translate(Math.sin(timestamp * 0.11) * amp, Math.cos(timestamp * 0.137) * amp * 0.7);
    }

    nightLights.length = 0;
    const firstRow = Math.floor(view.camZ) + FAR_ROWS;
    const lastRow = Math.ceil(view.camZ) - 4;
    const playerRow = Math.round(game.vis.z);
    let playerDrawn = false;
    for (let z = firstRow; z >= lastRow; z -= 1) {
      drawRow(ctx, createGameRow(z), timestamp);
      if (z === playerRow) {
        drawPlayer(ctx, timestamp);
        playerDrawn = true;
      }
    }
    if (!playerDrawn) {
      drawPlayer(ctx, timestamp);
    }

    drawFx(ctx);
    drawNightTint(ctx, width, height);
    drawNightLights(ctx);
    drawPrecip(ctx, timestamp, width, height);
    drawWindLeaves(ctx, timestamp, width, height);
    ctx.restore();

    const danger = Math.max(0, Math.min(1, (game.scroll - game.player.z + 0.2) / 0.7));
    if (danger > 0) {
      const warn = ctx.createLinearGradient(0, height * 0.72, 0, height);
      warn.addColorStop(0, "rgba(230,60,60,0)");
      warn.addColorStop(1, `rgba(230,60,60,${0.45 * danger * (0.8 + 0.2 * Math.sin(timestamp / 90))})`);
      ctx.fillStyle = warn;
      ctx.fillRect(0, height * 0.72, width, height * 0.28);
    }

    // 遠方霧氣：讓遠處的路面自然淡入天空，加強景深。
    const yFar = project(view.camX, 0, view.camZ + FAR_ROWS + 0.5).y;
    const fogStart = Math.max(yFar, 0);
    const fogEnd = fogStart + height * 0.3;
    const fog = ctx.createLinearGradient(0, fogStart, 0, fogEnd);
    const fogRgb = game.skyCur[1].map(Math.round).join(",");
    fog.addColorStop(0, `rgba(${fogRgb},.92)`);
    fog.addColorStop(1, `rgba(${fogRgb},0)`);
    ctx.fillStyle = fog;
    ctx.fillRect(0, fogStart, width, fogEnd - fogStart);
    if (fogStart > 0) {
      ctx.fillStyle = ctx.__sky;
      ctx.fillRect(0, 0, width, fogStart);
    }
    drawGameOverEffect(ctx, timestamp, width, height);
  }

  // 落水的水花：水柱衝起、水滴四濺落回、水面一圈圈擴散的波紋（岩漿則是橘紅色的火花與漣漪）。
  function drawSplash(ctx, t) {
    const sp = game.splash;
    if (!sp) {
      return;
    }
    const age = (t - game.overAt) / 1000;
    if (age < 0) {
      return;
    }
    const y0 = ROW_TOP.river;
    const c1 = sp.lava ? "255,168,58" : "255,255,255";
    const c2 = sp.lava ? "255,222,140" : "176,220,250";
    ctx.save();

    // 水面波紋：由內往外擴散的橢圓，一圈接一圈。
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const k = (age - i * 0.13) / 0.85;
      if (k <= 0 || k >= 1) continue;
      const r = 0.22 + 1.15 * k;
      ctx.strokeStyle = `rgba(${c1},${0.8 * (1 - k)})`;
      ctx.beginPath();
      for (let j = 0; j <= 28; j += 1) {
        const a = (j / 28) * TAU;
        const pt = project(sp.x + Math.cos(a) * r, y0 + 0.01, sp.z + Math.sin(a) * r * 0.75);
        if (j === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }

    // 水柱：剛掉進去時中間衝起一根上窄下寬的水柱，很快落下。
    if (age < 0.4) {
      const k = age / 0.4;
      const h = 0.95 * Math.sin(Math.min(1, k) * Math.PI) * (1 - k * 0.2);
      const base = project(sp.x, y0, sp.z);
      const top = project(sp.x, y0 + h, sp.z);
      const wBase = 0.26 * base.s * (1 + 0.5 * k);
      const wTop = 0.1 * base.s * (1 + 0.8 * k);
      const g = ctx.createLinearGradient(0, base.y, 0, top.y);
      g.addColorStop(0, `rgba(${c2},0.85)`);
      g.addColorStop(1, `rgba(${c1},0.9)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(base.x - wBase, base.y);
      ctx.quadraticCurveTo(top.x - wTop * 1.2, (base.y + top.y) / 2, top.x - wTop, top.y);
      ctx.quadraticCurveTo(top.x, top.y - wTop * 0.9, top.x + wTop, top.y);
      ctx.quadraticCurveTo(top.x + wTop * 1.2, (base.y + top.y) / 2, base.x + wBase, base.y);
      ctx.closePath();
      ctx.fill();
    }

    // 水滴：像丟出去的東西一樣向外飛、再落回水面。
    const G = 9;
    for (let i = 0; i < 22; i += 1) {
      const rnd = n => randomForRow(sp.seed + i * 7.31 + n * 3.17);
      const ang = rnd(1) * TAU;
      const sh = 0.4 + rnd(2) * 1.2;
      const vy = 2.2 + rnd(3) * 2.4;
      const a = age - 0.02;
      if (a <= 0) continue;
      const y = y0 + vy * a - 0.5 * G * a * a;
      if (y < y0 - 0.02) continue;
      const pt = project(sp.x + Math.cos(ang) * sh * a, y, sp.z + Math.sin(ang) * sh * a * 0.8);
      const size = (0.035 + rnd(4) * 0.045) * pt.s;
      ctx.fillStyle = `rgba(${i % 3 === 0 ? c2 : c1},${0.9})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, size, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  // 結束瞬間的提示：標出撞到的車、濺起的水花，或畫面追上的紅光，讓玩家看得出怎麼結束的。
  function drawGameOverEffect(ctx, t, width, height) {
    if (!game.over) {
      return;
    }
    const p = Math.max(0, Math.min(1, (t - game.overAt) / overDelay()));
    const e = 1 - Math.pow(1 - p, 3);
    const reason = game.endReason;
    const px = game.vis.x;
    const pz = game.vis.z;

    ctx.save();
    ctx.fillStyle = `rgba(24,34,28,${0.16 * e})`;
    ctx.fillRect(0, 0, width, height);

    if (reason === "car" && game.hitCar) {
      const row = game.rows.get(Math.round(game.player.z));
      const top = row ? ROW_TOP[row.type] : ROW_TOP.road;
      const c = project(game.hitCar.x, top + 0.3, pz);
      const pulse = 0.5 + 0.5 * Math.sin(t / 110);
      ctx.strokeStyle = `rgba(255,70,70,${0.65 + 0.35 * pulse})`;
      ctx.lineWidth = 4;
      ctx.setLineDash([9, 6]);
      ctx.beginPath();
      ctx.ellipse(c.x, c.y, game.hitCar.len * 0.62 * c.s, 0.6 * c.s, 0, 0, TAU);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    if (reason === "car") {
      const c = project(px, game.vis.y + 0.45, pz);
      const size = Math.round(c.s * (0.5 + 0.6 * e));
      ctx.globalAlpha = Math.min(1, e * 1.6);
      ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#000";
      ctx.fillText("💥", c.x, c.y - c.s * 0.25 * e);
      ctx.globalAlpha = 1;
    }

    if (reason === "water" || reason === "drift") {
      drawSplash(ctx, t);
    }

    if (reason === "slow") {
      const warn = ctx.createLinearGradient(0, height * 0.45, 0, height);
      warn.addColorStop(0, "rgba(230,60,60,0)");
      warn.addColorStop(1, `rgba(230,60,60,${0.6 * e})`);
      ctx.fillStyle = warn;
      ctx.fillRect(0, height * 0.45, width, height * 0.55);
    }
    ctx.restore();
  }

  // 推進世界一格：車輛、漂流木移動、畫面捲動、鏡頭跟隨與碰撞判定（正式遊戲與大廳示範共用）。
  // 踏腳處種類 → 落地音效種類。
  const PLATFORM_SOUND = {
    lily: "lily", rock: "rock", fossil: "fossil", obsidian: "glass", trunk: "wood",
    boat: "hollow", canoe: "hollow", yakata: "hollow", coffin: "hollow",
    banana: "squish", pumpkin: "squish", sleigh: "sleigh"
  };
  function platformSound(platform, theme) {
    if (platform.kind === "ice") {
      return theme === "polar" || theme === "xmas" ? "ice" : "wood";
    }
    return PLATFORM_SOUND[platform.kind] || "wood";
  }

  // 火車：等待 → 警示（平交道聲、紅燈閃爍）→ 開過去 → 再等待。
  function stepTrain(car, delta) {
    if (car.state === "wait") {
      car.timer -= delta;
      if (car.timer <= 0) {
        car.state = "warn";
        car.timer = TRAIN_WARN;
      }
    } else if (car.state === "warn") {
      car.timer -= delta;
      if (car.timer <= 0) car.state = "go";
    } else {
      car.x += car.direction * car.speed * delta;
      if (car.x * car.direction > TRAIN_PARK) {
        car.state = "wait";
        car.timer = 3 + Math.random() * 5;
        car.x = -car.direction * TRAIN_PARK;
      }
    }
  }

  function stepWorld(delta, scrollSpeed) {
    for (const row of game.rows.values()) {
      for (const car of row.cars) {
        if (car.kind === "train") {
          stepTrain(car, delta);
          continue;
        }
        car.x += car.direction * car.speed * delta;
        const wrap = car.wrap || CAR_WRAP;
        if (car.x > wrap) car.x = -wrap;
        if (car.x < -wrap) car.x = wrap;
      }
      for (const walker of row.walkers) {
        walker.x += walker.direction * walker.speed * delta;
        if (walker.x > X_LIMIT + 0.2) { walker.x = X_LIMIT + 0.2; walker.direction = -1; }
        if (walker.x < -X_LIMIT - 0.2) { walker.x = -X_LIMIT - 0.2; walker.direction = 1; }
      }
      for (const platform of row.platforms) {
        platform.x += platform.direction * platform.speed * delta;
        if (platform.x > LOG_WRAP) platform.x = -LOG_WRAP - platform.width;
        if (platform.x < -LOG_WRAP - platform.width) platform.x = LOG_WRAP;
      }
    }
    // 畫面會持續自動往前、越走越快；就算角色停下來，畫面也不會停，被追到畫面底部就結束。
    game.scroll += scrollSpeed * delta;
    game.scroll = Math.max(game.scroll, game.player.z - 1);
    if (game.scrollLead !== undefined) {
      game.scroll = Math.min(game.scroll, game.player.z - game.scrollLead);
    }
    game.cameraZ += (game.scroll + 1 - game.cameraZ) * Math.min(1, delta * 9);
    game.camX += (game.player.x * 0.8 - game.camX) * Math.min(1, delta * 6);
    game.vis.x += (game.player.x - game.vis.x) * Math.min(1, delta * 22);
    game.vis.z += (game.player.z - game.vis.z) * Math.min(1, delta * 20);
    game.vis.y += (getStandHeight(game.rows.get(game.player.z)) - game.vis.y) * Math.min(1, delta * 16);
    const currentRow = createGameRow(game.player.z);
    const hitCar = currentRow.cars.find(car => Math.abs(car.x - game.player.x) < car.len * 0.39) || null;
    let waterFall = false;
    let drifted = false;
    if (currentRow.type === "river" || currentRow.type === "water") {
      let platform = currentRow.platforms.find(item => item.id === game.player.ridingPlatform);
      if (!platform || Math.abs(platform.x - game.player.x) > platform.width / 2 + 0.32) {
        platform = currentRow.platforms.find(item => Math.abs(item.x - game.player.x) <= item.width / 2 + 0.32);
        game.player.ridingPlatform = platform ? platform.id : null;
      }
      if (!platform) {
        waterFall = true;
      } else {
        // 跳上新的踏腳處（荷葉、木頭、石頭……）時發出落地聲。
        if (game.player.landedOn !== platform.id) {
          game.player.landedOn = platform.id;
          startPlatformDip(platform);
          if (state.activeSession && !game.demoView && !game.over) {
            sound.land(platformSound(platform, currentRow.theme));
          }
        }
        game.player.dipRef = platform;
        game.player.x += platform.direction * platform.speed * delta;
        // 左右兩側不會結束遊戲：被帶到邊緣時停在邊界（琥珀色提示會亮起），木頭漂走後才會落水。
        game.player.x = Math.max(-X_LIMIT, Math.min(X_LIMIT, game.player.x));
      }
    } else {
      game.player.ridingPlatform = null;
      game.player.landedOn = null;
      game.player.dipRef = null;
    }
    return { hitCar, carHit: Boolean(hitCar), waterFall, drifted };
  }

  function gameLoop(timestamp) {
    if (!game.running) {
      return;
    }
    // 高更新率螢幕（90/120Hz）限制在約 60fps，省電且減少發燙；暫停時不重繪。
    if (game.lastFrame && !game.over && (state.isPaused || timestamp - game.lastFrame < 15)) {
      if (state.isPaused) game.lastFrame = timestamp;
      game.frame = window.requestAnimationFrame(gameLoop);
      return;
    }
    const delta = game.lastFrame ? Math.min((timestamp - game.lastFrame) / 1000, 0.045) : 0;
    game.lastFrame = timestamp;

    // 結束後世界凍結，只播放結束效果，時間到才跳出結算視窗。
    if (game.over) {
      drawGameScene(timestamp);
      if (timestamp - game.overAt >= overDelay()) {
        showResultDialog();
      } else {
        game.frame = window.requestAnimationFrame(gameLoop);
      }
      return;
    }

    if (state.activeSession && !state.isPaused) {
      const { hitCar, carHit, waterFall, drifted } = stepWorld(delta, SCROLL_BASE_SPEED + Math.min(SCROLL_EXTRA_MAX, game.player.z * 0.0045));
      const tooSlow = game.scroll - game.player.z > SLOW_LIMIT;
      if (carHit || waterFall || tooSlow) {
        game.hitCar = hitCar;
        beginGameOver(timestamp, carHit ? "car" : waterFall ? (drifted ? "drift" : "water") : "slow");
      } else {
        if (game.cleanZ !== game.player.z) {
          game.cleanZ = game.player.z;
          for (const z of game.rows.keys()) {
            if (z < game.player.z - 5) game.rows.delete(z);
          }
        }
      }
    }

    updateEdgeWarning();
    updateAmbient();
    if (state.activeSession && !state.isPaused && game.weather) sound.ambienceSet(game.weather);
    if (state.activeSession && !state.isPaused) sound.ambienceTheme(currentThemeId());
    updateCarWarning();
    updateCrossingBell();
    drawGameScene(timestamp);
    if (game.running) {
      game.frame = window.requestAnimationFrame(gameLoop);
    }
  }

  // ===== 靠近才會出現的環境音效（動物叫聲、火山噴發、汽車喇叭、火車鳴笛……） =====
  // 規則：只有玩家靠近、而且每個物件一段時間只響一次；全場最短間隔 1.5 秒，所以不會一直吵。
  const amb = { seen: new Map(), lastAt: 0 };
  const AMB_GAP = 1000;
  const AMB_COOL = 14000;
  const WALKER_SOUND = {
    hippo: "hippo", croc: "croc", monkey: "monkey", ghost: "ghost", bat: "bat",
    reindeer: "bells", compy: "chirp", ptero: "ptero", crab: "crab", dog: "dog",
    turtle: "turtle", kid: "kid", adult: "adult", umbrella: "umbrella"
  };

  function ambCanPlay() {
    return Boolean(state.activeSession && !state.isPaused && game.running && !game.over && !game.demoView && game.vis);
  }

  function ambReset() {
    amb.seen.clear();
    amb.lastAt = performance.now() + 1200;
  }

  function ambTrigger(kind, key, volume) {
    const now = performance.now();
    if (now - amb.lastAt < AMB_GAP) {
      return;
    }
    const last = amb.seen.get(key);
    if (last !== undefined && now - last < AMB_COOL) {
      return;
    }
    amb.lastAt = now;
    amb.seen.set(key, now);
    if (amb.seen.size > 300) {
      for (const [k, t] of amb.seen) {
        if (now - t > AMB_COOL) amb.seen.delete(k);
      }
    }
    sound.ambient(kind, volume);
  }

  // 場景裝飾（企鵝、火山、駱駝……）在可玩範圍外側：走到同一排附近就會聽到，越遠越小聲。
  function ambDecor(kind, x, z, volume = 1) {
    if (!ambCanPlay()) {
      return;
    }
    const dz = Math.abs(z - game.vis.z);
    const dx = Math.abs(x - game.vis.x);
    if (dz > 2.6 || dx > 13) {
      return;
    }
    ambTrigger(kind, kind + ":" + z.toFixed(1) + ":" + x.toFixed(1), volume * (1 - dz / 3.2) * (1 - dx / 26));
  }

  function carSound(car, theme) {
    if (car.kind === "train") return "train";
    if (car.kind === "bike") return "bell";
    if (car.kind === "raptor" || car.kind === "trex") return "roar";
    if (car.kind === "trike") return "grunt";
    if (car._snd === undefined) car._snd = Math.random();
    if (car.kind === "truck") return car._snd < 0.5 ? "truckhorn" : null;
    if (car.kind === "bus") return car._snd < 0.6 ? "bushorn" : null;
    if (car.kind === "sport") return car._snd < 0.5 ? "whoosh" : null;
    return theme === "city" && car._snd < 0.45 ? "horn" : null;
  }

  // 即將撞上的警告音：同一排有車朝玩家衝來、再不閃就撞到時，汽車按喇叭、腳踏車按鈴、恐龍吼叫、火車鳴笛。
  const WARN_SOUND = {
    car: "carhorn", taxi: "taxihorn", bus: "bushorn", truck: "truckhorn", sport: "sporthorn", bike: "bikebell",
    raptor: "raptor", trex: "roar", trike: "trikegrunt", train: "train"
  };
  const warnState = { lastAt: 0, seen: new Map() };

  function updateCarWarning() {
    if (!ambCanPlay()) {
      return;
    }
    const row = game.rows.get(Math.round(game.player.z));
    if (!row || !row.cars || !row.cars.length || Math.abs(row.z - game.vis.z) > 0.6) {
      return;
    }
    const now = performance.now();
    if (now - warnState.lastAt < 550) {
      return;
    }
    const px = game.vis.x;
    let pick = null;
    let pickGap = Infinity;
    for (const car of row.cars) {
      const off = car.x - px;
      if (off * car.direction > 0) continue; // 已經開過去了、或正在遠離
      const gap = Math.abs(off) - car.len * 0.39; // 離撞上還有多遠
      // 再 0.6 秒內就會撞上（至少 1.3 格內），就按喇叭。
      const near = Math.max(1.3, car.speed * 0.6 + (car.kind === "train" ? 1.5 : 0));
      if (gap > near || gap < -car.len * 0.5) continue;
      if (gap < pickGap) {
        pick = car;
        pickGap = gap;
      }
    }
    if (!pick) {
      return;
    }
    const last = warnState.seen.get(pick);
    if (last !== undefined && now - last < 3500) {
      return;
    }
    const kind = pick.kind === "car" && pick.taxi ? "taxi" : pick.kind;
    const sfx = WARN_SOUND[kind];
    if (!sfx) {
      return;
    }
    warnState.lastAt = now;
    warnState.seen.set(pick, now);
    amb.lastAt = now; // 避免同時又響一次一般環境音
    if (warnState.seen.size > 80) {
      for (const [car, at] of warnState.seen) {
        if (now - at > 3500) warnState.seen.delete(car);
      }
    }
    sound.warn(sfx, 1 - Math.max(0, pickGap) / 1.6);
  }

  // 平交道警示聲：火車要來（警示中）到開過去之前，附近的鐵道會一直「叮叮叮」響。
  function updateCrossingBell() {
    if (!ambCanPlay()) {
      return;
    }
    const now = performance.now();
    const base = Math.round(game.player.z);
    for (let dz = -5; dz <= 7; dz += 1) {
      const row = game.rows.get(base + dz);
      if (!row || row.type !== "rail") continue;
      const near = 1 - Math.abs(row.z - game.vis.z) / 9;
      if (near < 0.1) continue;
      for (const car of row.cars) {
        if (car.kind !== "train") continue;
        const ringing = car.state === "warn" || (car.state === "go" && car.x * car.direction < 8 + car.len * 0.5);
        if (!ringing || now - (car._bell || 0) < 950) continue;
        car._bell = now;
        sound.crossing(near);
      }
    }
  }

  // 會動的物件（動物、車輛）：真的靠近玩家才響。
  function updateAmbient() {
    if (!ambCanPlay()) {
      return;
    }
    const px = game.vis.x;
    const pz = game.vis.z;
    const base = Math.round(game.player.z);
    for (let dz = -2; dz <= 3; dz += 1) {
      const row = game.rows.get(base + dz);
      if (!row) {
        continue;
      }
      for (const w of row.walkers) {
        const kind = WALKER_SOUND[w.kind];
        if (!kind) continue;
        const dx = Math.abs(w.x - px);
        const dzw = Math.abs(row.z + w.dz - pz);
        if (dx < 5 && dzw < 2.4) {
          ambTrigger(kind, w, 0.95 * (1 - Math.hypot(dx, dzw) / 6.5));
        }
      }
      if (Math.abs(row.z - pz) > 1.1) {
        continue;
      }
      // 隔壁車道的車子從身邊呼嘯而過（只有「剛好經過玩家左右」的那一瞬間才響一次）。
      const lane = Math.abs(row.z - pz);
      if (lane > 0.5 && lane < 1.7) {
        for (const car of row.cars) {
          const o = car.x - px;
          const tNow = performance.now();
          const crossed = car._po !== undefined && tNow - car._pt < 250 && car._po * o <= 0 && Math.abs(o) < 1.6;
          car._po = o;
          car._pt = tNow;
          if (crossed) {
            if (!car._pk) car._pk = {};
            const pk = car.kind === "train" ? "trainpass" : car.kind === "truck" || car.kind === "bus" || car.kind === "trex" || car.kind === "trike" ? "passlow" : "passby";
            ambTrigger(pk, car._pk, car.kind === "train" ? 1 : 0.8);
          }
        }
      }
      for (const car of row.cars) {
        const off = car.x - px;
        const reach = car.kind === "train" ? 7 : 3.4;
        if (Math.abs(off) > reach || off * car.direction > 0) continue; // 太遠，或已經開過去了
        const kind = carSound(car, row.theme);
        if (kind) ambTrigger(kind, car, 0.9 * (1 - Math.abs(off) / (reach + 1.5)));
      }
    }
  }

  // ===== 天氣環境音：只在遊戲進行中播放，暫停／結束／切到背景就停 =====
  function musicAllowed() {
    const api = window.MiniHub;
    const allowedByHub = api && typeof api.musicOn === "function"
      ? api.musicOn()
      : (!hub.enabled || hub.preferences.music);
    return state.settings.sfx && !hub.preferences.mute && allowedByHub;
  }

  function currentThemeId() {
    const row = game.rows && game.rows.get(Math.round(game.player ? game.player.z : 0));
    return row ? row.theme : state.sessionTheme;
  }

  function syncMusic() {
    const playing = state.activeSession && !state.isPaused && !document.hidden && musicAllowed();
    if (playing) {
      sound.ambienceStart(game.weather);
    } else {
      sound.ambienceStop();
    }
  }

  // 角色太靠近左右兩側時，該側畫面邊緣漸漸亮起琥珀色提示。
  const EDGE_WARN_START = 6.5;
  function updateEdgeWarning() {
    const left = elements.edgeLeft;
    const right = elements.edgeRight;
    if (!left || !right) {
      return;
    }
    const x = game.vis ? game.vis.x : 0;
    const level = side => Math.max(0, Math.min(1, (side * x - EDGE_WARN_START) / (X_LIMIT - EDGE_WARN_START)));
    const l = level(-1).toFixed(2);
    const r = level(1).toFixed(2);
    if (l !== updateEdgeWarning.l) {
      updateEdgeWarning.l = l;
      left.style.opacity = l;
    }
    if (r !== updateEdgeWarning.r) {
      updateEdgeWarning.r = r;
      right.style.opacity = r;
    }
  }

  // ===== 大廳示範：電腦自動玩目前選擇的冒險主題（沙漠就是沙漠、南極就是南極，畫面與正式遊戲相同） =====
  const lobby = { running: false, raf: 0, reduced: false };
  const DEMO_RESTART_DELAY = 1500;

  function withDemo(fn) {
    const prevGame = game;
    const prevContext = gameContext;
    game = demoGame;
    gameContext = lobbyContext;
    try {
      return fn();
    } finally {
      game = prevGame;
      gameContext = prevContext;
    }
  }

  function resizeLobbyCanvas() {
    if (!elements.lobbyCanvas || !lobbyContext) {
      return false;
    }
    const rect = elements.lobbyCanvas.getBoundingClientRect();
    if (!rect.width || !rect.height) {
      return false;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(rect.width * ratio);
    const h = Math.round(rect.height * ratio);
    if (elements.lobbyCanvas.width !== w || elements.lobbyCanvas.height !== h || demoGame.width !== rect.width) {
      elements.lobbyCanvas.width = w;
      elements.lobbyCanvas.height = h;
    }
    demoGame.width = rect.width;
    demoGame.height = rect.height;
    demoGame.pixelRatio = ratio;
    // 電腦版左側有文字面板，小雞往右偏一點，避免被遮住。
    demoGame.viewShift = rect.width > 900 && rect.width > rect.height ? 0.64 : 0.5;
    // 手機直式：底部有文字面板，小雞往上移到畫面上半部。
    demoGame.viewY = rect.height > rect.width * 1.1 ? 0.36 : 0;
    lobbyContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    return true;
  }

  function resetDemoBoard() {
    withDemo(() => {
      demoGame.themeId = state.selectedTheme;
      initBoardState();
      demoGame.running = true;
      demoGame.nextThink = 0;
    });
  }

  function demoWrap(x, w = CAR_WRAP) {
    if (x > w) return x - w * 2;
    if (x < -w) return x + w * 2;
    return x;
  }

  const isLane = row => row.type === "road" || row.type === "rail";

  // 這排馬路在接下來 [from, to] 秒內，x 位置附近是否都沒有車經過。
  function demoRoadClear(row, x, from, to, margin) {
    for (const car of row.cars) {
      for (let t = from; t <= to; t += 0.08) {
        let cx;
        if (car.kind === "train") {
          const wait = car.state === "wait" ? car.timer + TRAIN_WARN : car.state === "warn" ? car.timer : 0;
          cx = t < wait ? car.x : car.x + car.direction * car.speed * (t - wait);
        } else {
          cx = demoWrap(car.x + car.direction * car.speed * t, car.wrap || CAR_WRAP);
        }
        if (Math.abs(cx - x) < car.len * 0.39 + margin) {
          return false;
        }
      }
    }
    return true;
  }

  function demoHop(ts, dx, forward) {
    const p = demoGame.player;
    p.x = Math.max(-DEMO_LIMIT, Math.min(DEMO_LIMIT, p.x + dx));
    p.facing = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    if (forward) {
      p.z += 1;
      p.ridingPlatform = null;
      createGameRow(p.z + FAR_ROWS);
    }
    p.hopAt = ts;
  }

  // 簡單的自動玩家：看車流空檔再往前跳、河上找漂流木踩，偶爾失手，失手後自動重來。
  function demoThink(ts) {
    const p = demoGame.player;
    const row = createGameRow(p.z);
    const next = createGameRow(p.z + 1);
    const onWater = row.type === "river" || row.type === "water";
    const pace = (min, range) => { demoGame.nextThink = ts + min + Math.random() * range; };

    if (isLane(row) && !demoRoadClear(row, p.x, 0, 0.4, 0.4)) {
      // 車子快到了：能往前就往前，不行就側移閃開。
      if (!isLane(next) || demoRoadClear(next, p.x, 0.05, 0.6, 0.35)) {
        demoHop(ts, 0, true);
      } else {
        const side = [-1, 1].find(d => Math.abs(p.x + d) <= DEMO_LIMIT && demoRoadClear(row, p.x + d, 0, 0.6, 0.4));
        demoHop(ts, side || 0, !side);
      }
      pace(140, 80);
      return;
    }

    if (isLane(next)) {
      // 偶爾沒看清楚就衝，讓示範有真人玩的感覺。
      if (demoRoadClear(next, p.x, 0.05, 0.9, 0.4) || Math.random() < 0.02) {
        demoHop(ts, 0, true);
        pace(240, 200);
      } else {
        pace(90, 90);
      }
      return;
    }

    if (next.type === "river" || next.type === "water") {
      let best = null;
      let bestD = 0;
      for (const pl of next.platforms) {
        const px = pl.x + pl.direction * pl.speed * 0.1;
        if (Math.abs(px) > 4.2) continue;
        const d = px - p.x;
        if (!best || Math.abs(d) < Math.abs(bestD)) {
          best = pl;
          bestD = d;
        }
      }
      if (best && Math.abs(bestD) <= best.width / 2 - 0.22) {
        demoHop(ts, 0, true);
        pace(210, 120);
        return;
      }
      if (best && Math.abs(bestD) > 0.9) {
        const dx = Math.sign(bestD);
        let canSide = !onWater;
        if (onWater) {
          const cur = row.platforms.find(item => item.id === p.ridingPlatform);
          canSide = Boolean(cur) && Math.abs(cur.x - (p.x + dx)) <= cur.width / 2 - 0.2;
        }
        if (canSide) {
          demoHop(ts, dx, false);
        }
      }
      pace(90, 80);
      return;
    }

    // 草地、沙地沒有危險：往前走，偶爾往中間或旁邊挪一下。
    const roll = Math.random();
    if (onWater && Math.abs(p.x) > 3.6) {
      demoHop(ts, 0, true);
    } else if (!onWater && roll < 0.16 && Math.abs(p.x) < 3) {
      demoHop(ts, roll < 0.08 ? -1 : 1, false);
    } else if (!onWater && Math.abs(p.x) > 2.6 && roll < 0.5) {
      demoHop(ts, -Math.sign(p.x), false);
    } else {
      demoHop(ts, 0, true);
    }
    pace(150, 170);
  }

  function demoUpdate(ts, delta) {
    if (demoGame.over) {
      if (ts - demoGame.overAt > GAME_OVER_DELAY + DEMO_RESTART_DELAY) {
        resetDemoBoard();
      }
      return;
    }
    const result = stepWorld(delta, 0.35);
    if (result.carHit || result.waterFall) {
      demoGame.hitCar = result.hitCar;
      demoGame.endReason = result.carHit ? "car" : result.drifted ? "drift" : "water";
      demoGame.over = true;
      demoGame.overAt = ts;
      fxGameOver(demoGame.endReason);
      const deathRow = demoGame.rows.get(Math.round(demoGame.player.z));
      demoGame.splash = result.carHit ? null : { x: demoGame.vis.x, z: demoGame.vis.z, lava: Boolean(deathRow && deathRow.theme === "volcano"), seed: Math.random() * 100 };
      return;
    }
    for (const z of demoGame.rows.keys()) {
      if (z < demoGame.player.z - 5) demoGame.rows.delete(z);
    }
    if (ts >= demoGame.nextThink) {
      demoThink(ts);
    }
  }

  // 在大廳換了主題：背景動畫立刻換成新主題的世界；改天氣則由 updateWeather 接手漸變。
  function refreshLobbyDemo() {
    if (!lobbyContext || state.activeSession) {
      return;
    }
    if (demoGame.themeId !== state.selectedTheme) {
      resetDemoBoard();
    }
    if (lobby.reduced && demoGame.width) {
      withDemo(() => drawGameScene(performance.now()));
    }
  }

  function lobbyLoop(ts) {
    if (!lobby.running) {
      return;
    }
    lobby.raf = window.requestAnimationFrame(lobbyLoop);
    if (!demoGame.width && !resizeLobbyCanvas()) {
      return;
    }
    if (demoGame.themeId !== state.selectedTheme) {
      resetDemoBoard();
    }
    const delta = demoGame.lastFrame ? Math.min((ts - demoGame.lastFrame) / 1000, 0.045) : 0;
    demoGame.lastFrame = ts;
    withDemo(() => {
      demoUpdate(ts, delta);
      drawGameScene(ts);
    });
  }

  function stopLobbyDemo() {
    lobby.running = false;
    if (lobby.raf) {
      window.cancelAnimationFrame(lobby.raf);
      lobby.raf = 0;
    }
  }

  function startLobbyDemo() {
    if (!lobbyContext) {
      return;
    }
    stopLobbyDemo();
    resizeLobbyCanvas();
    if (!demoGame.rows.size || demoGame.themeId !== state.selectedTheme || demoGame.over) {
      resetDemoBoard();
    }
    demoGame.lastFrame = 0;
    lobby.reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (lobby.reduced) {
      // 偏好減少動態：只顯示一張靜態畫面。
      if (demoGame.width) {
        withDemo(() => drawGameScene(performance.now()));
      }
      return;
    }
    lobby.running = true;
    lobby.raf = window.requestAnimationFrame(lobbyLoop);
  }

  function handleVisibilityChange() {
    const homeView = $("view-home");
    const onHome = homeView && !homeView.hidden;
    if (document.hidden) {
      pause();
      stopLobbyDemo();
    } else if (onHome && !state.activeSession) {
      startLobbyDemo();
    }
  }

  // 輸入
  function handleClick(event) {
    const dockButton = event.target.closest("[data-dock]");
    if (dockButton) {
      if (dockButton.dataset.dock === "character") {
        closeDock();
        showView("characters");
      } else {
        toggleDock(dockButton.dataset.dock);
      }
      sound.click();
      return;
    }
    if (dockOpen && !event.target.closest(".lobby-dock, .dock-pop")) {
      closeDock();
    }

    const viewButton = event.target.closest("[data-view]");
    if (viewButton) {
      event.preventDefault();
      showView(viewButton.dataset.view);
      sound.click();
      return;
    }

    const modeButton = event.target.closest("[data-mode]");
    if (modeButton) {
      chooseMode(modeButton.dataset.mode);
      return;
    }
    const themeButton = event.target.closest("[data-theme]");
    if (themeButton) {
      chooseTheme(themeButton.dataset.theme);
      return;
    }

    const scrollButton = event.target.closest("[data-scroll-row]");
    if (scrollButton) {
      const row = scrollButton.closest(".character-category").querySelector(".character-row");
      row.scrollBy({ left: Number(scrollButton.dataset.scrollRow) * row.clientWidth * 0.8, behavior: "smooth" });
      return;
    }

    const characterButton = event.target.closest("[data-character]");
    if (characterButton) {
      chooseCharacter(characterButton.dataset.character);
      return;
    }

    const missionButton = event.target.closest("[data-mission]");
    if (missionButton) {
      completeMission(missionButton.dataset.mission);
      return;
    }

    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) {
      return;
    }

    switch (actionButton.dataset.action) {
      case "start-game":
      case "restart-session":
        requestStartSession();
        break;
      case "toggle-sfx":
        toggleSound();
        break;
      case "save-name":
        saveNickname();
        break;
      case "reset-data":
        handleResetData();
        break;
      case "pause-session":
        pause();
        break;
      case "resume-session":
        resumeSession();
        break;
      case "exit-session":
        exitSession();
        break;
      case "return-home":
        returnHome();
        break;
      default:
        break;
    }
  }

  function handleKeydown(event) {
    const targetTag = event.target && event.target.tagName;
    const typing = targetTag === "INPUT" || targetTag === "TEXTAREA";
    if (typing) {
      return;
    }

    if (event.key === "Escape") {
      if (dockOpen) {
        closeDock();
        return;
      }
      if (state.isPaused) {
        resumeSession();
      } else if (state.activeSession) {
        pause();
      } else {
        showView("home");
      }
      return;
    }

    if ((event.key === "p" || event.key === "P") && state.activeSession) {
      if (state.isPaused) resumeSession();
      else pause();
      return;
    }

    if (state.activeSession && !state.isPaused && !event.repeat) {
      if (["ArrowUp", " "].includes(event.key) || event.code === "Space") {
        event.preventDefault();
        movePlayer(0, true);
      } else if (event.key === "ArrowLeft" || event.key.toLowerCase() === "a") {
        event.preventDefault();
        movePlayer(-1, false);
      } else if (event.key === "ArrowRight" || event.key.toLowerCase() === "d") {
        event.preventDefault();
        movePlayer(1, false);
      }
    } else if (event.code === "Space" && !state.activeSession && !event.repeat) {
      const homeView = $("view-home");
      if (homeView && !homeView.hidden) {
        event.preventDefault();
        requestStartSession();
      }
    }
  }

  function handlePageHide() {
    sound.ambienceStop();
    stopGameBoard();
    stopLobbyDemo();
    if (state.activeSession) submitScore(state.sessionScore);
    if (typeof hub.unsubscribe === "function") {
      try { hub.unsubscribe(); } catch { /* 離開頁面時忽略取消監聽的錯誤。 */ }
    }
    if (hub.board && typeof hub.board.destroy === "function") {
      try { hub.board.destroy(); } catch { /* 離開頁面時忽略清理錯誤。 */ }
    }
  }

  // 啟動
  function initialize() {
    loadSavedState();
    initMiniHub();
    readHubPreferences();
    applyAudioPreferences();
    renderAll();
    showView("home");
    claimDailyPoints();
    renderHUD();

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeydown);
    if (elements.gameCanvas) {
      // 滑鼠：按下就前進。手機／觸控：點一下前進，左右滑動（或按 ◀ ▶）左右移動。
      const SWIPE_STEP = 34;
      let touch = null;
      elements.gameCanvas.addEventListener("pointerdown", event => {
        event.preventDefault();
        if (event.pointerType === "mouse") {
          movePlayer(0, true);
          return;
        }
        touch = { id: event.pointerId, startX: event.clientX, startY: event.clientY, lastX: event.clientX, swiped: false };
      });
      elements.gameCanvas.addEventListener("pointermove", event => {
        if (!touch || touch.id !== event.pointerId) {
          return;
        }
        const dx = event.clientX - touch.lastX;
        if (Math.abs(dx) >= SWIPE_STEP) {
          movePlayer(dx > 0 ? 1 : -1, false);
          touch.lastX = event.clientX;
          touch.swiped = true;
        }
      });
      const endTouch = event => {
        if (!touch || touch.id !== event.pointerId) {
          return;
        }
        const moved = Math.hypot(event.clientX - touch.startX, event.clientY - touch.startY);
        if (event.type === "pointerup" && !touch.swiped && moved < 14) {
          movePlayer(0, true);
        }
        touch = null;
      };
      elements.gameCanvas.addEventListener("pointerup", endTouch);
      elements.gameCanvas.addEventListener("pointercancel", endTouch);
      document.querySelectorAll("[data-move]").forEach(button => {
        button.addEventListener("pointerdown", event => {
          event.preventDefault();
          movePlayer(Number(button.dataset.move), false);
        });
      });
    }
    let resizeQueued = false;
    window.addEventListener("resize", () => {
      if (resizeQueued) return;
      resizeQueued = true;
      window.requestAnimationFrame(() => {
        resizeQueued = false;
        positionDockPop();
        resizeGameCanvas();
        if (resizeLobbyCanvas() && !lobby.running && lobby.reduced) {
          withDemo(() => drawGameScene(performance.now()));
        }
      });
    });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
  }

  initialize();
})();
