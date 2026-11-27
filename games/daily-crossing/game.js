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
  const VIEW_IDS = ["home", "modes", "characters", "missions", "ranking", "settings", "game", "result"];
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
    gameCanvas: $("game-canvas")
  };
  const gameContext = elements.gameCanvas ? elements.gameCanvas.getContext("2d") : null;

  // 狀態
  function createDefaultState() {
    return {
      nickname: DEFAULT_NICKNAME,
      selectedMode: "classic",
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
  const game = {
    running: false,
    frame: 0,
    lastFrame: 0,
    lastMove: 0,
    rows: new Map(),
    player: { x: 0, z: 0 },
    cameraZ: 0,
    width: 0,
    height: 0,
    pixelRatio: 1
  };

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

    if (viewName !== "game" && viewName !== "result") {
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
    state.isPaused = false;
    state.sessionScore = 0;
    hub.submitted = false;
    elements.pauseOverlay.hidden = true;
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

  function finishSession() {
    if (!state.activeSession) {
      return;
    }

    state.activeSession = false;
    state.isPaused = false;
    stopGameBoard();
    elements.pauseOverlay.hidden = true;
    saveSessionScore();
    $("result-score").textContent = String(state.sessionScore);
    $("result-title").textContent = "這趟冒險結束了！";
    $("result-subtitle").textContent = "前方車流太快了！再試一次，看看能不能走得更遠！";
    showView("result");
    sound.pause();
  }

  function exitSession() {
    if (state.activeSession) {
      saveSessionScore();
      state.activeSession = false;
      state.isPaused = false;
      stopGameBoard();
    }
    elements.pauseOverlay.hidden = true;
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

  function createGameRow(z) {
    if (game.rows.has(z)) {
      return game.rows.get(z);
    }

    const roll = randomForRow(z + 19);
    const row = {
      z,
      type: z <= 0 || z % 6 === 0 || roll > 0.69 ? "grass" : "road",
      cars: []
    };

    if (row.type === "road") {
      const direction = randomForRow(z + 3) > 0.5 ? 1 : -1;
      row.cars.push({
        x: direction > 0 ? -6.4 : 6.4,
        direction,
        speed: 0.72 + randomForRow(z + 7) * 0.58,
        color: ["#f07861", "#f5c45d", "#73b7d1", "#9c8bd0"][Math.floor(randomForRow(z + 11) * 4)]
      });
      if (randomForRow(z + 15) > 0.48) {
        const secondDirection = -direction;
        row.cars.push({
          x: secondDirection > 0 ? -6.8 : 6.8,
          direction: secondDirection,
          speed: 0.62 + randomForRow(z + 23) * 0.5,
          color: ["#e98b59", "#7ab77b", "#8dadd8"][Math.floor(randomForRow(z + 29) * 3)]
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

  function resetGameBoard() {
    game.rows.clear();
    game.player = { x: 0, z: 0 };
    game.cameraZ = 0;
    game.lastFrame = 0;
    game.lastMove = 0;
    game.running = true;
    for (let z = -3; z <= 15; z += 1) {
      createGameRow(z);
    }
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
      createGameRow(game.player.z + 10);
      state.sessionScore = Math.max(0, game.player.z);
      $("session-score").textContent = String(state.sessionScore);
    }
    game.lastMove = now;
    game.player.hopAt = now;
    sound.click();
  }

  function drawCar(ctx, car, y, rowHeight, unit) {
    const centerX = game.width / 2 + car.x * unit;
    const carWidth = unit * 1.46;
    const carHeight = rowHeight * 0.58;
    const left = centerX - carWidth / 2;
    const top = y + (rowHeight - carHeight) / 2;

    ctx.fillStyle = "rgba(34, 48, 42, .19)";
    ctx.fillRect(left + 3, top + carHeight - 3, carWidth, 7);
    ctx.fillStyle = "#36434a";
    ctx.fillRect(left + carWidth * 0.16, top + carHeight - 3, carWidth * 0.2, 8);
    ctx.fillRect(left + carWidth * 0.66, top + carHeight - 3, carWidth * 0.2, 8);
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(left, top, carWidth, carHeight, 9);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.68)";
    ctx.beginPath();
    ctx.roundRect(left + carWidth * 0.24, top + 5, carWidth * 0.52, carHeight * 0.38, 5);
    ctx.fill();
    ctx.fillStyle = "rgba(38, 54, 52, .2)";
    ctx.fillRect(left + carWidth * 0.1, top + carHeight * 0.72, carWidth * 0.8, 2);
  }

  function drawGameScene(timestamp) {
    if (!gameContext || !game.width || !game.height) {
      return;
    }
    const ctx = gameContext;
    const width = game.width;
    const height = game.height;
    const rowHeight = Math.max(43, Math.min(62, height / 9.5));
    const unit = width / 11;
    const anchorY = height * 0.72;
    const camera = game.cameraZ;

    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#bfe3ef");
    sky.addColorStop(0.44, "#e1f0e2");
    sky.addColorStop(1, "#a8d49a");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(255,255,255,.58)";
    ctx.beginPath();
    ctx.arc(width * 0.82, height * 0.16, Math.min(34, width * 0.035), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.52)";
    for (const cloud of [{ x: 0.18, y: 0.18 }, { x: 0.52, y: 0.11 }]) {
      const cx = width * cloud.x;
      const cy = height * cloud.y;
      ctx.beginPath();
      ctx.arc(cx, cy, 12, 0, Math.PI * 2);
      ctx.arc(cx + 14, cy - 5, 16, 0, Math.PI * 2);
      ctx.arc(cx + 31, cy, 11, 0, Math.PI * 2);
      ctx.fill();
    }

    const firstRow = Math.floor(camera) + 10;
    const lastRow = Math.floor(camera) - 3;
    for (let z = firstRow; z >= lastRow; z -= 1) {
      const row = createGameRow(z);
      const y = anchorY - (z - camera) * rowHeight;
      if (y > height || y + rowHeight < 0) {
        continue;
      }

      if (row.type === "road") {
        ctx.fillStyle = "#5d6b70";
        ctx.fillRect(0, y, width, rowHeight);
        ctx.fillStyle = "#46555a";
        ctx.fillRect(0, y, width, 4);
        ctx.fillRect(0, y + rowHeight - 4, width, 4);
        ctx.fillStyle = "rgba(248,230,177,.9)";
        const dashWidth = Math.max(25, unit * 0.48);
        for (let x = -dashWidth; x < width + dashWidth; x += dashWidth * 2.1) {
          ctx.fillRect(x, y + rowHeight * 0.49, dashWidth, 3);
        }
        row.cars.forEach(car => drawCar(ctx, car, y, rowHeight, unit));
      } else {
        const grass = ctx.createLinearGradient(0, y, 0, y + rowHeight);
        grass.addColorStop(0, z % 2 ? "#91ce83" : "#9bd58c");
        grass.addColorStop(1, "#80c477");
        ctx.fillStyle = grass;
        ctx.fillRect(0, y, width, rowHeight);
        ctx.strokeStyle = "rgba(63,133,68,.12)";
        ctx.lineWidth = 1;
        for (let x = 0; x < width; x += unit) {
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x, y + rowHeight);
          ctx.stroke();
        }
        if (z > 0 && z % 3 === 1) {
          ctx.font = `${Math.round(rowHeight * 0.62)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("🌳", width * 0.08, y + rowHeight * 0.78);
          ctx.fillText("🌳", width * 0.92, y + rowHeight * 0.78);
        } else {
          ctx.fillStyle = "rgba(55,125,62,.22)";
          for (let i = 0; i < 13; i += 1) {
            const x = randomForRow(z * 31 + i) * width;
            const dotY = y + randomForRow(z * 17 + i) * rowHeight;
            ctx.fillRect(x, dotY, 2, 3);
          }
        }
      }
    }

    const hopProgress = game.player.hopAt ? Math.min(1, (timestamp - game.player.hopAt) / 190) : 1;
    const hopOffset = hopProgress < 1 ? Math.sin(hopProgress * Math.PI) * rowHeight * 0.46 : 0;
    const playerX = width / 2 + game.player.x * unit;
    const playerY = anchorY + (camera - game.player.z) * rowHeight + rowHeight * 0.8 - hopOffset;
    const groundY = anchorY + (camera - game.player.z) * rowHeight + rowHeight * 0.9;
    ctx.fillStyle = "rgba(37,67,41,.2)";
    ctx.beginPath();
    ctx.ellipse(playerX, groundY, unit * 0.23, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    const character = getCharacter(state.selectedCharacter);
    if (character.id === "chick") {
      const birdScale = rowHeight / 58;
      ctx.save();
      ctx.translate(playerX, playerY);
      ctx.scale(birdScale, birdScale);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.fillStyle = "#f8bd37";
      ctx.strokeStyle = "#d99a2d";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -19, 15, 17, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#ffd34f";
      ctx.beginPath();
      ctx.arc(-1, -34, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fff0a2";
      ctx.beginPath();
      ctx.ellipse(-12, -19, 7, 9, -0.45, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(9, -19, 6, 8, 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ee775c";
      ctx.beginPath();
      ctx.arc(-7, -45, 4, 0, Math.PI * 2);
      ctx.arc(0, -47, 4.5, 0, Math.PI * 2);
      ctx.arc(6, -44, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#27332d";
      ctx.beginPath();
      ctx.arc(3, -36, 1.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ef9650";
      ctx.beginPath();
      ctx.moveTo(8, -32);
      ctx.lineTo(18, -29);
      ctx.lineTo(8, -26);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#e58a43";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-5, -4);
      ctx.lineTo(-6, 2);
      ctx.moveTo(6, -4);
      ctx.lineTo(7, 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-10, 2);
      ctx.lineTo(-3, 2);
      ctx.moveTo(3, 2);
      ctx.lineTo(10, 2);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.font = `${Math.round(rowHeight * 0.82)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(character.emoji, playerX, playerY);
    }
  }

  function gameLoop(timestamp) {
    if (!game.running) {
      return;
    }
    const delta = game.lastFrame ? Math.min((timestamp - game.lastFrame) / 1000, 0.045) : 0;
    game.lastFrame = timestamp;

    if (state.activeSession && !state.isPaused) {
      for (const row of game.rows.values()) {
        for (const car of row.cars) {
          car.x += car.direction * car.speed * delta;
          if (car.x > 6.9) car.x = -6.9;
          if (car.x < -6.9) car.x = 6.9;
        }
      }
      game.cameraZ += (game.player.z - game.cameraZ) * Math.min(1, delta * 9);
      const currentRow = createGameRow(game.player.z);
      if (currentRow.cars.some(car => Math.abs(car.x - game.player.x) < 0.57)) {
        finishSession();
        return;
      }
      for (const z of game.rows.keys()) {
        if (z < game.player.z - 5) game.rows.delete(z);
      }
    }

    drawGameScene(timestamp);
    if (game.running) {
      game.frame = window.requestAnimationFrame(gameLoop);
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
    window.addEventListener("resize", resizeGameCanvas);
    window.addEventListener("pagehide", handlePageHide);
  }

  initialize();
})();
