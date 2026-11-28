(() => {
  "use strict";

  // 設定常數
  const GAME_ID = "daily-crossing";
  const STORAGE_KEY = "dailyCrossing.v1";
  const DEFAULT_NICKNAME = "旅人";
  const MODES = {
    classic: {
      name: "經典漫遊",
      description: "自在探索，熟悉每一條路線。"
    },
    time: {
      name: "限時衝刺",
      description: "在時間壓力下，挑戰更快節奏。"
    },
    night: {
      name: "夜行挑戰",
      description: "在夜色之中，留意每個方向。"
    }
  };
  const THEMES = {
    random: { name: "全部隨機" },
    classic: { name: "經典（含河川）" },
    ocean: { name: "大海" },
    desert: { name: "沙漠" }
  };
  const RANDOM_THEME_IDS = ["classic", "ocean", "desert"];
  // 遊戲結束後，先停留這麼久（毫秒）讓玩家看清楚結果，再跳出結算視窗。
  const GAME_OVER_DELAY = 750;
  const END_REASONS = {
    car: {
      icon: "🚗",
      label: "被車撞到",
      subtitle: "前方車流太快了！看準車子之間的空檔再往前跳。"
    },
    water: {
      icon: "🌊",
      label: "掉進水裡",
      subtitle: "河裡一定要踩在漂流木上，跳之前先看清楚木頭的位置。"
    },
    drift: {
      icon: "🪵",
      label: "被漂流木帶出邊界",
      subtitle: "漂流木會一直移動，記得趕在被帶出畫面前往前跳。"
    },
    slow: {
      icon: "⏱️",
      label: "停太久被畫面追上",
      subtitle: "畫面會不停往前，記得持續往前跳，不要停太久！"
    }
  };
  const CHARACTERS = [
    {
      id: "chick",
      name: "小雞",
      emoji: "🐥",
      description: "勇敢又好奇的新手夥伴。"
    },
    {
      id: "turtle",
      name: "慢慢龜",
      emoji: "🐢",
      description: "步調穩定，悠閒派代表。"
    },
    {
      id: "fox",
      name: "森林狐",
      emoji: "🦊",
      description: "機靈敏捷的森林旅伴。"
    },
    {
      id: "robot",
      name: "方塊機器人",
      emoji: "🤖",
      description: "來自遠方的機械小夥伴。"
    }
  ];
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
  const IS_EMBEDDED = window.parent !== window;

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
    resultOverlay: $("result-overlay"),
    pauseButton: $("pause-button")
  };
  const mainContext = elements.gameCanvas ? elements.gameCanvas.getContext("2d") : null;
  const lobbyContext = elements.lobbyCanvas ? elements.lobbyCanvas.getContext("2d") : null;
  // 大廳示範與正式遊戲共用同一套 3D 繪製程式；繪製時暫時切換 game / gameContext。
  let gameContext = mainContext;

  // 狀態
  function createDefaultState() {
    return {
      nickname: DEFAULT_NICKNAME,
      selectedMode: "classic",
      selectedTheme: "random",
      selectedCharacter: "chick",
      bestScore: 0,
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
    bestScore: 0,
    submitted: false,
    unsubscribe: null,
    preferences: {
      mute: false,
      sfx: true,
      music: false
    }
  };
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
    width: 0,
    height: 0,
    pixelRatio: 1
  });
  const mainGame = createGameObject();
  // 大廳示範：電腦自動遊玩目前選擇的冒險主題，畫面與正式遊戲相同。
  const demoGame = Object.assign(createGameObject(), { themeId: "random", scrollLead: 0.6, viewShift: 0.5, nextThink: 0 });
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

      if (typeof saved.nickname === "string" && saved.nickname.trim()) {
        state.nickname = saved.nickname.trim().slice(0, 12);
      }
      if (Object.prototype.hasOwnProperty.call(MODES, saved.selectedMode)) {
        state.selectedMode = saved.selectedMode;
      }
      if (Object.prototype.hasOwnProperty.call(THEMES, saved.selectedTheme)) {
        state.selectedTheme = saved.selectedTheme;
      }
      if (CHARACTERS.some(character => character.id === saved.selectedCharacter)) {
        state.selectedCharacter = saved.selectedCharacter;
      }
      if (Number.isFinite(saved.bestScore)) {
        state.bestScore = Math.max(0, Math.floor(saved.bestScore));
      }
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
        bestScore: state.bestScore,
        completedMissions: state.completedMissions,
        viewedCharacters: state.viewedCharacters,
        settings: state.settings
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch {
      showToast("無法儲存本機資料，仍可繼續使用大廳。");
    }
  }

  function resetSavedState() {
    Object.assign(state, createDefaultState());
    saveState();
    renderAll();
    showView("home");
    showToast("本機資料已重設。");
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
    if (!IS_EMBEDDED) {
      return;
    }

    try {
      if (typeof window.parent.MiniHubPrefs === "function") {
        const preferences = window.parent.MiniHubPrefs();
        if (preferences && typeof preferences === "object") {
          hub.preferences = {
            mute: preferences.mute === true,
            sfx: preferences.sfx !== false,
            music: preferences.music !== false
          };
        }
      }
    } catch {
      hub.preferences = { mute: false, sfx: true, music: false };
    }
  }

  function applyAudioPreferences() {
    const enabled = state.settings.sfx && !hub.preferences.mute && hub.preferences.sfx;
    sound.setEnabled(enabled);
    renderAudioControls(enabled);
  }

  function initMiniHub() {
    if (!IS_EMBEDDED) {
      return;
    }

    hub.enabled = true;
    readHubPreferences();
    applyAudioPreferences();

    try {
      const scores = window.parent.MiniHubAuth && window.parent.MiniHubAuth.scores;
      if (!scores || typeof scores.watchBest !== "function") {
        return;
      }

      const stopWatching = scores.watchBest(GAME_ID, value => {
        const score = typeof value === "number"
          ? value
          : Number(value && (value.score ?? value.bestScore ?? value.value));
        if (Number.isFinite(score)) {
          hub.bestScore = Math.max(0, Math.floor(score));
          renderHUD();
        }
      });
      if (typeof stopWatching === "function") {
        hub.unsubscribe = stopWatching;
      }
    } catch {
      // MiniHub 未提供分數服務時，保留本機模式。
    }
  }

  function submitScore(score) {
    if (!hub.enabled || !Number.isFinite(score) || score <= hub.bestScore || hub.submitted) {
      return;
    }

    try {
      const scores = window.parent.MiniHubAuth && window.parent.MiniHubAuth.scores;
      if (!scores || typeof scores.saveScore !== "function") {
        return;
      }

      hub.submitted = true;
      const result = scores.saveScore(GAME_ID, score, {
        rank: 0,
        name: state.nickname
      });
      if (result && typeof result.catch === "function") {
        result.catch(() => {
          hub.submitted = false;
        });
      }
      hub.bestScore = score;
    } catch {
      hub.submitted = false;
    }
  }

  function pause() {
    if (!state.activeSession || state.isPaused) {
      return;
    }

    state.isPaused = true;
    elements.pauseOverlay.hidden = false;
    sound.pause();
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
    return Math.max(state.bestScore, hub.bestScore);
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
      ? "MiniHub 目前為靜音狀態，音效會依照大廳設定停用。"
      : "音效會遵守 MiniHub 的靜音與音效偏好設定。";
  }

  function renderHUD() {
    const characterCount = CHARACTERS.length;
    const bestScore = getBestScore();
    $("ranking-best").innerHTML = `${bestScore} <em>分</em>`;
    $("ranking-player-name").textContent = state.nickname;
    $("ranking-row-name").textContent = state.nickname;
    $("ranking-row-score").textContent = String(bestScore);
    $("today-label").textContent = getDateKey().replaceAll("-", "/");
    $("settings-characters").textContent = String(characterCount);
    $("settings-best").textContent = String(bestScore);
    $("nickname-input").value = state.nickname;
    $("session-mode-name").textContent = MODES[state.selectedMode].name;
    $("session-theme-name").textContent = `主題：${THEMES[state.selectedTheme].name}`;
    $("session-score").textContent = String(state.sessionScore);
    $("result-mode").textContent = MODES[state.selectedMode].name;
    $("result-character").textContent = getCharacter(state.selectedCharacter).name;
    $("cloud-ranking-note").textContent = hub.enabled
      ? "已連接 MiniHub 分數服務時，這裡會顯示雲端最高分。"
      : "目前為獨立開啟模式，排行榜顯示本機紀錄。";
    $("mission-complete-count").textContent = `${getCompletedMissionCount()} / ${MISSIONS.length}`;
  }

  // 遊戲流程
  function showView(viewName) {
    if (!VIEW_IDS.includes(viewName)) {
      return;
    }

    document.body.classList.toggle("is-home", viewName === "home");
    document.body.classList.toggle("is-playing", viewName === "game");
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
    renderAll();
    window.scrollTo(0, 0);
  }

  function chooseMode(modeId) {
    if (!Object.prototype.hasOwnProperty.call(MODES, modeId)) {
      return;
    }

    state.selectedMode = modeId;
    saveState();
    renderModes();
    renderHUD();
    sound.click();
    showToast(`已選擇「${MODES[modeId].name}」。`);
  }

  function chooseTheme(themeId) {
    if (!Object.prototype.hasOwnProperty.call(THEMES, themeId)) {
      return;
    }

    state.selectedTheme = themeId;
    saveState();
    renderModes();
    renderHUD();
    sound.click();
    showToast(`已選擇「${THEMES[themeId].name}」主題。`);
  }

  function chooseCharacter(characterId) {
    const character = getCharacter(characterId);
    state.selectedCharacter = character.id;
    saveState();
    renderAll();
    sound.click();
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

  function startSession() {
    state.activeSession = true;
    state.sessionTheme = state.selectedTheme;
    state.isPaused = false;
    state.sessionScore = 0;
    hub.submitted = false;
    game.over = false;
    elements.pauseOverlay.hidden = true;
    elements.resultOverlay.hidden = true;
    elements.pauseButton.disabled = false;
    showView("game");
    resetGameBoard();
    sound.start();
  }

  function resumeSession() {
    if (!state.activeSession) {
      return;
    }
    state.isPaused = false;
    game.lastFrame = 0;
    elements.pauseOverlay.hidden = true;
    sound.click();
  }

  function saveSessionScore() {
    state.bestScore = Math.max(state.bestScore, state.sessionScore);
    saveState();
    submitScore(state.sessionScore);
  }

  // 結束遊戲：先凍結畫面並播放結束效果，稍後再跳出結算視窗（遊戲畫面會保留在背景）。
  function beginGameOver(timestamp, reason) {
    if (!state.activeSession) {
      return;
    }

    state.activeSession = false;
    state.isPaused = false;
    game.endReason = reason;
    game.over = true;
    game.overAt = timestamp;
    elements.pauseOverlay.hidden = true;
    elements.pauseButton.disabled = true;
    saveSessionScore();

    const info = END_REASONS[reason] || END_REASONS.car;
    $("result-score").textContent = String(state.sessionScore);
    $("result-best").textContent = String(getBestScore());
    $("result-reason-icon").textContent = info.icon;
    $("result-reason").textContent = info.label;
    $("result-subtitle").textContent = info.subtitle;
    sound.fail(reason);
  }

  function showResultDialog() {
    stopGameBoard();
    elements.resultOverlay.hidden = false;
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
    const confirmed = window.confirm("確定要重設角色選擇、設定與紀錄嗎？此動作無法復原。");
    if (confirmed) {
      resetSavedState();
    }
  }

  // 繪製
  function renderModes() {
    elements.modeGrid.querySelectorAll("[data-mode]").forEach(card => {
      const selected = card.dataset.mode === state.selectedMode;
      card.classList.toggle("is-selected", selected);
      card.querySelector(".mode-select-label").textContent = selected ? "目前選擇 ✓" : "選擇模式";
    });
    $("selected-mode-name").textContent = MODES[state.selectedMode].name;
    $("selected-theme-name").textContent = THEMES[state.selectedTheme].name;
    elements.themeGrid.querySelectorAll("[data-theme]").forEach(card => {
      const selected = card.dataset.theme === state.selectedTheme;
      card.classList.toggle("is-selected", selected);
      card.querySelector(".theme-select-label").textContent = selected ? "目前選擇 ✓" : "選擇主題";
    });
  }

  function renderCharacters() {
    elements.characterGrid.innerHTML = CHARACTERS.map(character => {
      const selected = state.selectedCharacter === character.id;
      const label = selected ? "使用中 ✓" : "選擇角色";
      const buttonClass = selected ? "button button-soft" : "button button-dark";
      const status = selected ? "目前使用中" : "可直接選用";

      return `
        <article class="character-card character-${character.id}${selected ? " is-current" : ""}">
          <div class="character-art" aria-hidden="true">${character.emoji}</div>
          <strong class="character-name">${character.name}</strong>
          <small class="character-desc">${character.description}</small>
          <span class="character-status-label">${status}</span>
          <div class="character-status">
            <button class="${buttonClass}" type="button" data-character="${character.id}" ${selected ? "disabled" : ""}>${label}</button>
          </div>
        </article>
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
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  function getRowTheme(z) {
    const selectedTheme = game.themeId || state.sessionTheme || state.selectedTheme || "random";
    if (selectedTheme !== "random") {
      return selectedTheme;
    }
    // 隨機主題以數個地面區段為單位切換，讓風景自然連續。
    const region = Math.floor(z / 3);
    return RANDOM_THEME_IDS[Math.floor(randomForRow(region + 731 + game.themeSeed) * RANDOM_THEME_IDS.length)];
  }

  // 車種依速度分三種：慢速貨車、一般轎車、快速跑車，速度差距明顯。
  function makeCar(z, key, direction, x) {
    const roll = randomForRow(z + key + 40);
    const r2 = randomForRow(z + key + 41);
    const colors = ["#f07861", "#f5c45d", "#73b7d1", "#9c8bd0", "#e98b59", "#7ab77b", "#8dadd8"];
    const color = colors[Math.floor(randomForRow(z + key + 42) * colors.length)];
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
    const roll = randomForRow(z + 19);
    let type = "road";

    if (theme === "classic") {
      type = z <= 0 ? "grass" : roll < 0.15 ? "river" : (z % 6 === 0 || roll > 0.62 ? "grass" : "road");
    } else if (theme === "ocean") {
      type = z <= 0 ? "sand" : roll < 0.3 ? "water" : roll < 0.55 ? "sand" : "road";
    } else {
      type = z <= 0 || z % 5 === 0 || roll < 0.62 ? "sand" : "road";
    }

    const row = { z, theme, type, cars: [], platforms: [] };

    if (type === "road") {
      const direction = randomForRow(z + 3) > 0.5 ? 1 : -1;
      row.cars.push(makeCar(z, 7, direction, direction > 0 ? -9 : 9));
      if (randomForRow(z + 15) > 0.48) {
        row.cars.push(makeCar(z, 23, -direction, -direction > 0 ? -9.4 : 9.4));
      }
    }

    if (type === "river" || type === "water") {
      const direction = randomForRow(z + 39) > 0.5 ? 1 : -1;
      const count = 4;
      for (let i = 0; i < count; i += 1) {
        row.platforms.push({
          id: `${z}-${i}`,
          x: (i - (count - 1) / 2) * 5.3 + (randomForRow(z + i + 45) - 0.5) * 0.5,
          width: 1.7 + randomForRow(z + i + 51) * 1.25,
          direction,
          speed: 0.34 + randomForRow(z + i + 57) * 0.28
        });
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
    elements.gameCanvas.width = Math.round(game.width * game.pixelRatio);
    elements.gameCanvas.height = Math.round(game.height * game.pixelRatio);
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
    game.hitCar = null;
    game.themeSeed = Math.floor(Math.random() * 100000);
    game.lastFrame = 0;
    game.lastMove = 0;
    for (let z = -5; z <= FAR_ROWS + 2; z += 1) {
      createGameRow(z);
    }
  }

  function resetGameBoard() {
    initBoardState();
    game.running = true;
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

  function movePlayer(dx = 0, forward = true) {
    if (!game.running || !state.activeSession || state.isPaused) {
      return;
    }
    const now = performance.now();
    if (now - game.lastMove < 115) {
      return;
    }

    const nextX = Math.max(-4, Math.min(4, game.player.x + dx));
    if (nextX === game.player.x && !forward) {
      return;
    }
    game.player.x = nextX;
    if (forward) {
      game.player.z += 1;
      game.player.ridingPlatform = null;
      createGameRow(game.player.z + FAR_ROWS);
      state.sessionScore = Math.max(0, game.player.z);
      $("session-score").textContent = String(state.sessionScore);
    }
    game.lastMove = now;
    game.player.hopAt = now;
    sound.click();
  }

  // ===== 3D 透視繪製：以斜俯視鏡頭投影方塊世界，鏡頭左右跟隨角色讓角色維持在畫面中央 =====
  const TAU = Math.PI * 2;
  const CAM = { height: 6.5, back: 4.2, pitch: (48 * Math.PI) / 180, playerY: 0.66 };
  const FAR_ROWS = 24;
  // 畫面自動前進的速度（排/秒）。停下來約 2.5 秒內就會被追上，之後隨距離加快。
  const SCROLL_BASE_SPEED = 0.55;
  const SCROLL_EXTRA_MAX = 0.5;
  const SLOW_LIMIT = 0.5;
  const CAR_WRAP = 10.5;
  const LOG_WRAP = 9.5;
  const ROW_TOP = { grass: 0.2, sand: 0.2, road: 0.04, river: -0.1, water: -0.1 };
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
    const pitch = portrait ? (62 * Math.PI) / 180 : CAM.pitch;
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
    const low = car.kind === "sport";
    drawBox(ctx, x0, x1, top + 0.1, top + (low ? 0.38 : 0.46), z - 0.3, z + 0.3, car.color);
    drawBox(ctx, car.x - car.len * 0.27, car.x + car.len * 0.27, top + (low ? 0.38 : 0.46), top + (low ? 0.6 : 0.76), z - 0.22, z + 0.22, "#f1f4ee", {
      front: "#bfe3f0",
      top: low ? car.color : "#ffffff",
      side: "#c9d3d0"
    });
  }

  function drawLog(ctx, platform, row, top) {
    const z = row.z;
    const x0 = platform.x - platform.width / 2;
    const x1 = platform.x + platform.width / 2;
    flat(ctx, x0 + 0.06, x1 + 0.06, top + 0.004, z - 0.26, z + 0.38, "rgba(10,45,50,.28)");
    drawBox(ctx, x0, x1, top - 0.04, top + 0.28, z - 0.3, z + 0.3, "#9b7044", { top: "#b88a58", side: "#6f4d2d" });
    flat(ctx, x0 + 0.12, x1 - 0.12, top + 0.284, z - 0.1, z - 0.04, "rgba(255,225,172,.38)");
  }

  // 裝飾物件：依亂數挑選款式與大小，讓每一排的風景都不太一樣。
  function drawDecor(ctx, row, item, top) {
    const x = item.x;
    const z = row.z;
    const k = item.s;
    const r = item.r;
    const bx = (dx0, dx1, dy0, dy1, dz0, dz1, color, o) =>
      drawBox(ctx, x + dx0 * k, x + dx1 * k, top + dy0 * k, top + dy1 * k, z + dz0 * k, z + dz1 * k, color, o);
    flat(ctx, x - 0.3 * k, x + 0.6 * k, top + 0.004, z - 0.25 * k, z + 0.45 * k, "rgba(24,40,28,.17)");

    if (row.type === "grass") {
      if (r < 0.2) { // 橡樹
        bx(-0.12, 0.12, 0, 0.55, -0.12, 0.12, "#8a5d3b");
        bx(-0.4, 0.4, 0.42, 0.9, -0.4, 0.4, "#4f9d52");
        bx(-0.27, 0.27, 0.9, 1.3, -0.27, 0.27, "#5fb061");
      } else if (r < 0.36) { // 松樹
        bx(-0.1, 0.1, 0, 0.4, -0.1, 0.1, "#7a5232");
        bx(-0.44, 0.44, 0.3, 0.7, -0.44, 0.44, "#2f7d4a");
        bx(-0.32, 0.32, 0.7, 1.1, -0.32, 0.32, "#378c52");
        bx(-0.2, 0.2, 1.1, 1.5, -0.2, 0.2, "#409a5a");
        bx(-0.08, 0.08, 1.5, 1.7, -0.08, 0.08, "#4aa863");
      } else if (r < 0.5) { // 高大樹
        bx(-0.12, 0.12, 0, 1.0, -0.12, 0.12, "#8a5d3b");
        bx(-0.5, 0.5, 0.95, 1.45, -0.5, 0.5, "#6bb85a");
        bx(-0.3, 0.3, 1.45, 1.8, -0.3, 0.3, "#7ac764");
      } else if (r < 0.62) { // 秋天的樹
        bx(-0.12, 0.12, 0, 0.5, -0.12, 0.12, "#7e5636");
        bx(-0.42, 0.42, 0.4, 0.88, -0.42, 0.42, "#e8913a");
        bx(-0.28, 0.28, 0.88, 1.25, -0.28, 0.28, "#f2b84b");
      } else if (r < 0.72) { // 櫻花樹
        bx(-0.1, 0.1, 0, 0.5, -0.1, 0.1, "#8b5a46");
        bx(-0.46, 0.46, 0.45, 0.85, -0.46, 0.46, "#f4a6bf");
        bx(-0.3, 0.3, 0.85, 1.2, -0.3, 0.3, "#f8c4d6");
      } else if (r < 0.84) { // 灌木與小花
        bx(-0.36, 0.36, 0, 0.3, -0.3, 0.3, "#4f9d52");
        bx(-0.22, 0.22, 0.3, 0.46, -0.2, 0.2, "#63b266");
        bx(0.1, 0.2, 0.46, 0.54, -0.05, 0.05, "#ff8fa3");
      } else if (r < 0.93) { // 石頭
        bx(-0.34, 0.34, 0, 0.3, -0.28, 0.28, "#9aa3a6");
        bx(-0.2, 0.18, 0.3, 0.46, -0.14, 0.14, "#b4bcbe");
      } else { // 花叢
        bx(-0.3, 0.3, 0, 0.14, -0.25, 0.25, "#6fb86b");
        bx(-0.2, -0.1, 0.14, 0.3, -0.1, 0, "#ffd54a");
        bx(0.05, 0.15, 0.14, 0.34, 0.05, 0.15, "#ff7fa0");
        bx(0.2, 0.28, 0.14, 0.26, -0.12, -0.04, "#ffffff");
      }
    } else if (row.theme === "ocean") {
      if (r < 0.3) { // 高棕櫚
        bx(-0.1, 0.1, 0, 1.0, -0.1, 0.1, "#b98a55");
        bx(-0.58, 0.58, 1.0, 1.12, -0.12, 0.12, "#4caf6a");
        bx(-0.12, 0.12, 1.0, 1.12, -0.58, 0.58, "#4caf6a");
        bx(-0.14, 0.14, 1.12, 1.3, -0.14, 0.14, "#3f9b5a");
      } else if (r < 0.5) { // 矮棕櫚
        bx(-0.09, 0.09, 0, 0.6, -0.09, 0.09, "#c49a62");
        bx(-0.45, 0.45, 0.6, 0.7, -0.1, 0.1, "#4caf6a");
        bx(-0.1, 0.1, 0.6, 0.7, -0.45, 0.45, "#4caf6a");
      } else if (r < 0.68) { // 海灘傘
        bx(-0.04, 0.04, 0, 0.9, -0.04, 0.04, "#e8e0d0");
        bx(-0.5, 0.5, 0.9, 1.0, -0.5, 0.5, "#ff7a7a");
        bx(-0.3, 0.3, 1.0, 1.08, -0.3, 0.3, "#ffffff");
      } else if (r < 0.84) { // 礁石
        bx(-0.38, 0.38, 0, 0.34, -0.3, 0.3, "#8d98a0");
        bx(-0.22, 0.2, 0.34, 0.52, -0.15, 0.15, "#a8b3ba");
      } else { // 漂流木與貝殼
        bx(-0.5, 0.5, 0, 0.1, -0.08, 0.08, "#a67b4f");
        bx(0.2, 0.4, 0, 0.12, 0.15, 0.35, "#f2a7b5");
      }
    } else {
      if (r < 0.3) { // 高仙人掌
        bx(-0.14, 0.14, 0, 0.85, -0.14, 0.14, "#5f9e5a");
        bx(-0.38, -0.14, 0.35, 0.47, -0.07, 0.07, "#6aab63");
        bx(-0.38, -0.26, 0.47, 0.7, -0.07, 0.07, "#6aab63");
        bx(0.14, 0.36, 0.5, 0.62, -0.07, 0.07, "#6aab63");
        bx(0.26, 0.36, 0.62, 0.8, -0.07, 0.07, "#6aab63");
      } else if (r < 0.5) { // 圓球仙人掌
        bx(-0.25, 0.25, 0, 0.38, -0.25, 0.25, "#6aab63");
        bx(-0.06, 0.06, 0.38, 0.46, -0.06, 0.06, "#ff7fa0");
      } else if (r < 0.65) { // 小仙人掌叢
        bx(-0.3, -0.12, 0, 0.5, -0.1, 0.1, "#5f9e5a");
        bx(0.02, 0.22, 0, 0.7, -0.12, 0.08, "#6aab63");
        bx(-0.06, 0.06, 0, 0.3, 0.12, 0.26, "#5f9e5a");
      } else if (r < 0.82) { // 沙漠岩石
        bx(-0.42, 0.42, 0, 0.4, -0.3, 0.3, "#b98a5b");
        bx(-0.28, 0.26, 0.4, 0.7, -0.2, 0.2, "#c99b6a");
      } else { // 枯木叢
        bx(-0.05, 0.05, 0, 0.6, -0.05, 0.05, "#8a6a45");
        bx(-0.3, 0.0, 0.35, 0.42, -0.04, 0.04, "#8a6a45");
        bx(0.0, 0.28, 0.45, 0.52, -0.04, 0.04, "#8a6a45");
      }
    }
  }

  function drawRow(ctx, row, t) {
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
      topC = row.theme === "desert" ? "#71665b" : row.theme === "ocean" ? "#536b70" : "#5d6b70";
      frontC = shade(topC, 0.68);
    } else if (row.type === "river" || sea) {
      topC = sea ? (alt ? "#3fa7c4" : "#45a9c3") : (alt ? "#4a9ab2" : "#4c9bb1");
      frontC = shade(topC, 0.62);
    } else if (row.type === "sand") {
      topC = row.theme === "ocean" ? (alt ? "#f4d99a" : "#efd392") : (alt ? "#ebc078" : "#e5b96d");
      frontC = shade(topC, 0.8);
    } else {
      topC = alt ? "#9bd58c" : "#91ce83";
      frontC = "#6fae65";
    }

    poly(ctx, [project(L, top, z0), project(R, top, z0), project(R, BASE_Y, z0), project(L, BASE_Y, z0)], frontC);
    poly(ctx, [project(L, top, z0), project(R, top, z0), project(R, top, z1), project(L, top, z1)], topC);

    if (row.type === "road") {
      flat(ctx, L, R, top + 0.003, z0, z0 + 0.07, "rgba(35,48,48,.34)");
      flat(ctx, L, R, top + 0.003, z1 - 0.07, z1, "rgba(35,48,48,.34)");
      const dash = row.theme === "desert" ? "rgba(255,226,160,.92)" : "rgba(248,230,177,.9)";
      for (let x = Math.floor(L / 1.7) * 1.7; x < R; x += 1.7) {
        flat(ctx, x, x + 0.8, top + 0.004, z - 0.03, z + 0.03, dash);
      }
      row.cars
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(car => drawCar(ctx, car, row, top));
      return;
    }

    if (row.type === "river" || sea) {
      ctx.strokeStyle = sea ? "rgba(220,250,255,.42)" : "rgba(218,246,248,.42)";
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
      row.platforms
        .slice()
        .sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX))
        .forEach(platform => drawLog(ctx, platform, row, top));
      return;
    }

    if (row.type === "sand") {
      for (let i = 0; i < 7; i += 1) {
        const x = L + randomForRow(z * 29 + i) * (R - L);
        const dz = z0 + 0.08 + randomForRow(z * 13 + i) * 0.8;
        flat(ctx, x, x + 0.14, top + 0.004, dz, dz + 0.1, "rgba(255,249,210,.32)");
      }
    } else {
      ctx.fillStyle = "rgba(55,125,62,.24)";
      for (let i = 0; i < 9; i += 1) {
        const x = L + randomForRow(z * 31 + i) * (R - L);
        const dz = z0 + 0.1 + randomForRow(z * 17 + i) * 0.75;
        flat(ctx, x, x + 0.08, top + 0.004, dz, dz + 0.14, "rgba(55,125,62,.26)");
      }
    }

    // 場景裝飾只放在可玩範圍之外，不影響路線判斷。
    const decor = [];
    const chance = row.type === "sand" && row.theme !== "ocean" ? 0.5 : 0.35;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < 4; i += 1) {
        if (randomForRow(z * 13.7 + i * 3.1 + side * 5.3 + 101) < chance) {
          continue;
        }
        decor.push({
          x: side * (4.9 + i * 2 + randomForRow(z * 7.3 + i + side * 9.1) * 0.6),
          r: randomForRow(z * 3.9 + i * 7.7 + side * 2.3 + 55),
          s: 0.85 + randomForRow(z * 2.1 + i * 5.3 + side * 4.1 + 17) * 0.45
        });
      }
    }
    decor.sort((a, b) => Math.abs(b.x - view.camX) - Math.abs(a.x - view.camX));
    decor.forEach(item => drawDecor(ctx, row, item, top));
    if (row.type === "sand" && row.theme === "ocean" && z > 0 && randomForRow(z * 5.9 + 3) > 0.7) {
      const sx = (randomForRow(z * 3.3 + 8) - 0.5) * 7;
      drawBox(ctx, sx - 0.12, sx + 0.12, top, top + 0.12, z - 0.1, z + 0.1, "#f2a7b5");
    }
  }

  function getStandHeight(row) {
    if (!row) {
      return ROW_TOP.grass;
    }
    return row.type === "river" || row.type === "water" ? ROW_TOP.river + 0.28 : ROW_TOP[row.type];
  }

  function drawPlayer(ctx, t) {
    const vx = game.vis.x;
    const vz = game.vis.z;
    const hopProgress = game.player.hopAt ? Math.min(1, (t - game.player.hopAt) / 190) : 1;
    const hop = hopProgress < 1 ? Math.sin(hopProgress * Math.PI) * 0.55 : 0;
    const base = game.vis.y + hop;
    const ground = project(vx, game.vis.y + 0.005, vz);
    const squash = 1 - hop * 0.45;

    ctx.fillStyle = "rgba(37,67,41,.3)";
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y, 0.32 * ground.s * squash, 0.26 * ground.s * squash, 0, 0, TAU);
    ctx.fill();

    const character = getCharacter(state.selectedCharacter);
    if (character.id !== "chick") {
      const p = project(vx, base, vz);
      ctx.font = `${Math.round(p.s * 0.95)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillStyle = "#000";
      ctx.fillText(character.emoji, p.x, p.y);
      return;
    }

    const y0 = base + 0.08;
    // 小雞面向前方（遠離鏡頭），所以畫面中看到的是牠的背面。
    drawBox(ctx, vx - 0.17, vx - 0.07, base, y0 + 0.02, vz - 0.08, vz + 0.04, "#e99a44");
    drawBox(ctx, vx + 0.07, vx + 0.17, base, y0 + 0.02, vz - 0.08, vz + 0.04, "#e99a44");
    // 嘴在前方，只會從身體上方探出一點點
    drawBox(ctx, vx - 0.08, vx + 0.08, y0 + 0.3, y0 + 0.4, vz + 0.27, vz + 0.37, "#f39a43");
    drawBox(ctx, vx - 0.3, vx + 0.3, y0, y0 + 0.6, vz - 0.27, vz + 0.27, "#ffda74", {
      top: "#ffe9a6",
      side: "#e3b858"
    });
    drawBox(ctx, vx - 0.37, vx - 0.3, y0 + 0.14, y0 + 0.42, vz - 0.12, vz + 0.12, "#ffe7a3", { side: "#d9ad55" });
    drawBox(ctx, vx + 0.3, vx + 0.37, y0 + 0.14, y0 + 0.42, vz - 0.12, vz + 0.12, "#ffe7a3", { side: "#d9ad55" });
    // 尾巴
    drawBox(ctx, vx - 0.1, vx + 0.1, y0 + 0.26, y0 + 0.52, vz - 0.37, vz - 0.27, "#f0c35a", { top: "#ffe08a" });
    drawBox(ctx, vx - 0.21, vx + 0.21, y0 + 0.6, y0 + 0.74, vz - 0.17, vz + 0.17, "#fff0c1", { side: "#e0c98f" });
    drawBox(ctx, vx - 0.1, vx - 0.01, y0 + 0.74, y0 + 0.86, vz - 0.05, vz + 0.05, "#ee795e");
    drawBox(ctx, vx + 0.02, vx + 0.11, y0 + 0.74, y0 + 0.82, vz - 0.05, vz + 0.05, "#ee795e");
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

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#a7d7ea");
    sky.addColorStop(1, "#dff1ec");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255,255,255,.6)";
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.12, Math.min(34, width * 0.035), 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.55)";
    for (const cloud of [{ x: 0.18, y: 0.1 }, { x: 0.52, y: 0.06 }]) {
      const cx = width * cloud.x;
      const cy = height * cloud.y;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, TAU);
      ctx.arc(cx + 14, cy - 5, 16, 0, TAU);
      ctx.arc(cx + 31, cy, 11, 0, TAU);
      ctx.fill();
    }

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

    const danger = Math.max(0, Math.min(1, (game.scroll - game.player.z + 0.2) / 0.7));
    if (danger > 0) {
      const warn = ctx.createLinearGradient(0, height * 0.72, 0, height);
      warn.addColorStop(0, "rgba(230,60,60,0)");
      warn.addColorStop(1, `rgba(230,60,60,${0.45 * danger})`);
      ctx.fillStyle = warn;
      ctx.fillRect(0, height * 0.72, width, height * 0.28);
    }

    // 遠方霧氣：讓遠處的路面自然淡入天空，加強景深。
    const yFar = project(view.camX, 0, view.camZ + FAR_ROWS + 0.5).y;
    const fogStart = Math.max(yFar, 0);
    const fogEnd = fogStart + height * 0.3;
    const fog = ctx.createLinearGradient(0, fogStart, 0, fogEnd);
    fog.addColorStop(0, "rgba(217,238,240,.92)");
    fog.addColorStop(1, "rgba(217,238,240,0)");
    ctx.fillStyle = fog;
    ctx.fillRect(0, fogStart, width, fogEnd - fogStart);
    if (fogStart > 0) {
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, fogStart);
    }
    drawGameOverEffect(ctx, timestamp, width, height);
  }

  // 結束瞬間的提示：標出撞到的車、濺起的水花，或畫面追上的紅光，讓玩家看得出怎麼結束的。
  function drawGameOverEffect(ctx, t, width, height) {
    if (!game.over) {
      return;
    }
    const p = Math.max(0, Math.min(1, (t - game.overAt) / GAME_OVER_DELAY));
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

    if (reason === "car" || reason === "water" || reason === "drift") {
      const c = project(px, game.vis.y + 0.45, pz);
      const size = Math.round(c.s * (0.5 + 0.6 * e));
      ctx.globalAlpha = Math.min(1, e * 1.6);
      ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#000";
      ctx.fillText(reason === "car" ? "💥" : "💦", c.x, c.y - c.s * 0.25 * e);
      ctx.globalAlpha = 1;
    }

    if (reason === "water" || reason === "drift") {
      const g = project(px, game.vis.y + 0.02, pz);
      for (let i = 0; i < 3; i += 1) {
        const k = Math.max(0, Math.min(1, e * 1.2 - i * 0.18));
        ctx.strokeStyle = `rgba(255,255,255,${0.75 * (1 - k)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(g.x, g.y, (0.3 + 0.9 * k) * g.s, (0.22 + 0.6 * k) * g.s * 0.7, 0, 0, TAU);
        ctx.stroke();
      }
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
  function stepWorld(delta, scrollSpeed) {
    for (const row of game.rows.values()) {
      for (const car of row.cars) {
        car.x += car.direction * car.speed * delta;
        if (car.x > CAR_WRAP) car.x = -CAR_WRAP;
        if (car.x < -CAR_WRAP) car.x = CAR_WRAP;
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
    game.camX += (game.player.x * 0.5 - game.camX) * Math.min(1, delta * 6);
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
        game.player.x += platform.direction * platform.speed * delta;
        if (game.player.x < -4.45 || game.player.x > 4.45) {
          waterFall = true;
          drifted = true;
        }
      }
    } else {
      game.player.ridingPlatform = null;
    }
    return { hitCar, carHit: Boolean(hitCar), waterFall, drifted };
  }

  function gameLoop(timestamp) {
    if (!game.running) {
      return;
    }
    const delta = game.lastFrame ? Math.min((timestamp - game.lastFrame) / 1000, 0.045) : 0;
    game.lastFrame = timestamp;

    // 結束後世界凍結，只播放結束效果，時間到才跳出結算視窗。
    if (game.over) {
      drawGameScene(timestamp);
      if (timestamp - game.overAt >= GAME_OVER_DELAY) {
        showResultDialog();
      } else {
        game.frame = window.requestAnimationFrame(gameLoop);
      }
      return;
    }

    if (state.activeSession && !state.isPaused) {
      const { hitCar, carHit, waterFall, drifted } = stepWorld(delta, SCROLL_BASE_SPEED + Math.min(SCROLL_EXTRA_MAX, game.player.z * 0.01));
      const tooSlow = game.scroll - game.player.z > SLOW_LIMIT;
      if (carHit || waterFall || tooSlow) {
        game.hitCar = hitCar;
        beginGameOver(timestamp, carHit ? "car" : waterFall ? (drifted ? "drift" : "water") : "slow");
      } else {
        for (const z of game.rows.keys()) {
          if (z < game.player.z - 5) game.rows.delete(z);
        }
      }
    }

    drawGameScene(timestamp);
    if (game.running) {
      game.frame = window.requestAnimationFrame(gameLoop);
    }
  }

  // ===== 大廳示範：電腦自動玩目前選擇的冒險主題（沙漠就是沙漠、大海就是大海，畫面與正式遊戲相同） =====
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

  function demoWrap(x) {
    if (x > CAR_WRAP) return x - CAR_WRAP * 2;
    if (x < -CAR_WRAP) return x + CAR_WRAP * 2;
    return x;
  }

  // 這排馬路在接下來 [from, to] 秒內，x 位置附近是否都沒有車經過。
  function demoRoadClear(row, x, from, to, margin) {
    for (const car of row.cars) {
      for (let t = from; t <= to; t += 0.08) {
        const cx = demoWrap(car.x + car.direction * car.speed * t);
        if (Math.abs(cx - x) < car.len * 0.39 + margin) {
          return false;
        }
      }
    }
    return true;
  }

  function demoHop(ts, dx, forward) {
    const p = demoGame.player;
    p.x = Math.max(-4, Math.min(4, p.x + dx));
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

    if (row.type === "road" && !demoRoadClear(row, p.x, 0, 0.4, 0.4)) {
      // 車子快到了：能往前就往前，不行就側移閃開。
      if (next.type !== "road" || demoRoadClear(next, p.x, 0.05, 0.6, 0.35)) {
        demoHop(ts, 0, true);
      } else {
        const side = [-1, 1].find(d => Math.abs(p.x + d) <= 4 && demoRoadClear(row, p.x + d, 0, 0.6, 0.4));
        demoHop(ts, side || 0, !side);
      }
      pace(140, 80);
      return;
    }

    if (next.type === "road") {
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
      return;
    }
    for (const z of demoGame.rows.keys()) {
      if (z < demoGame.player.z - 5) demoGame.rows.delete(z);
    }
    if (ts >= demoGame.nextThink) {
      demoThink(ts);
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
      stopLobbyDemo();
    } else if (onHome && !state.activeSession) {
      startLobbyDemo();
    }
  }

  // 輸入
  function handleClick(event) {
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
        startSession();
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
        startSession();
      }
    }
  }

  function handlePageHide() {
    stopGameBoard();
    stopLobbyDemo();
    submitScore(state.sessionScore);
    if (typeof hub.unsubscribe === "function") {
      try {
        hub.unsubscribe();
      } catch {
        // 離開頁面時忽略取消監聽的錯誤。
      }
    }
  }

  // 啟動
  function initialize() {
    loadSavedState();
    readHubPreferences();
    applyAudioPreferences();
    initMiniHub();
    renderAll();
    showView("home");

    document.addEventListener("click", handleClick);
    document.addEventListener("keydown", handleKeydown);
    if (elements.gameCanvas) {
      elements.gameCanvas.addEventListener("pointerdown", event => {
        event.preventDefault();
        movePlayer(0, true);
      });
    }
    window.addEventListener("resize", () => {
      resizeGameCanvas();
      if (resizeLobbyCanvas() && !lobby.running && lobby.reduced) {
        withDemo(() => drawGameScene(performance.now()));
      }
    });
    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("pagehide", handlePageHide);
  }

  initialize();
})();
