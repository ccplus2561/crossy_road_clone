(() => {
  "use strict";

  // 設定常數
  const GAME_ID = "daily-crossing";
  const STORAGE_KEY = "dailyCrossing.v1";
  const DEFAULT_NICKNAME = "旅人";
  const DAILY_REWARD = 80;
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
      description: "勇敢又好奇的新手夥伴。",
      price: 0
    },
    {
      id: "turtle",
      name: "慢慢龜",
      emoji: "🐢",
      description: "步調穩定，悠閒派代表。",
      price: 200
    },
    {
      id: "fox",
      name: "森林狐",
      emoji: "🦊",
      description: "機靈敏捷的森林旅伴。",
      price: 400
    },
    {
      id: "robot",
      name: "方塊機器人",
      emoji: "🤖",
      description: "來自遠方的機械小夥伴。",
      price: 650
    }
  ];
  const MISSIONS = [
    {
      id: "welcome",
      title: "每日簽到",
      description: "來到大廳，準備開始今天的冒險。",
      reward: 30,
      icon: "☀️",
      progressKey: "welcome"
    },
    {
      id: "catalog",
      title: "認識新夥伴",
      description: "前往角色圖鑑看看有哪些可愛夥伴。",
      reward: 25,
      icon: "🐾",
      progressKey: "catalog"
    },
    {
      id: "nickname",
      title: "建立冒險者名片",
      description: "設定一個專屬於你的玩家暱稱。",
      reward: 35,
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
    nicknameInput: $("nickname-input")
  };

  // 狀態
  function createDefaultState() {
    return {
      coins: 320,
      nickname: DEFAULT_NICKNAME,
      selectedMode: "classic",
      selectedCharacter: "chick",
      unlockedCharacters: ["chick"],
      bestScore: 0,
      dailyClaimDate: "",
      claimedMissions: [],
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

      if (Number.isFinite(saved.coins)) {
        state.coins = Math.max(0, Math.floor(saved.coins));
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
      if (Array.isArray(saved.unlockedCharacters)) {
        state.unlockedCharacters = saved.unlockedCharacters.filter(id =>
          CHARACTERS.some(character => character.id === id)
        );
      }
      if (!state.unlockedCharacters.includes("chick")) {
        state.unlockedCharacters.unshift("chick");
      }
      if (!state.unlockedCharacters.includes(state.selectedCharacter)) {
        state.selectedCharacter = "chick";
      }
      if (Number.isFinite(saved.bestScore)) {
        state.bestScore = Math.max(0, Math.floor(saved.bestScore));
      }
      if (typeof saved.dailyClaimDate === "string") {
        state.dailyClaimDate = saved.dailyClaimDate;
      }
      if (Array.isArray(saved.claimedMissions)) {
        state.claimedMissions = saved.claimedMissions.filter(id =>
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
        coins: state.coins,
        nickname: state.nickname,
        selectedMode: state.selectedMode,
        selectedCharacter: state.selectedCharacter,
        unlockedCharacters: state.unlockedCharacters,
        bestScore: state.bestScore,
        dailyClaimDate: state.dailyClaimDate,
        claimedMissions: state.claimedMissions,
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
    const characterCount = state.unlockedCharacters.length;
    const bestScore = getBestScore();
    const todayClaimed = state.dailyClaimDate === getDateKey();
    $("coin-count").textContent = String(state.coins);
    $("coin-count-characters").textContent = String(state.coins);
    $("player-name-top").textContent = state.nickname;
    $("best-score-home").innerHTML = `${state.bestScore} <em>分</em>`;
    $("best-score-card").textContent = String(bestScore);
    $("owned-count-home").innerHTML = `${characterCount} <em>位</em>`;
    $("record-hint").textContent = bestScore > 0 ? "繼續挑戰，看看能不能再刷新紀錄！" : "開始你的第一場挑戰，留下紀錄吧！";
    $("daily-button-label").textContent = todayClaimed ? "今日已領取" : "領取每日獎勵";
    $("daily-button").disabled = todayClaimed;
    $("daily-button").classList.toggle("is-claimed", todayClaimed);
    $("collection-count").textContent = String(characterCount);
    $("collection-total").textContent = String(CHARACTERS.length);
    $("collection-progress-bar").className = `progress-${characterCount}`;
    $("ranking-best").innerHTML = `${bestScore} <em>分</em>`;
    $("ranking-player-name").textContent = state.nickname;
    $("ranking-row-name").textContent = state.nickname;
    $("ranking-row-score").textContent = String(bestScore);
    $("today-label").textContent = getDateKey().replaceAll("-", "/");
    $("settings-coins").textContent = String(state.coins);
    $("settings-characters").textContent = String(characterCount);
    $("settings-best").textContent = String(bestScore);
    $("nickname-input").value = state.nickname;
    $("session-mode-name").textContent = MODES[state.selectedMode].name;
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
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    const isUnlocked = state.unlockedCharacters.includes(character.id);

    if (!isUnlocked) {
      if (state.coins < character.price) {
        showToast("金幣不足，再完成任務或領取每日獎勵吧！");
        sound.click();
        return;
      }

      state.coins -= character.price;
      state.unlockedCharacters.push(character.id);
      sound.unlock();
      showToast(`成功解鎖「${character.name}」！`);
    } else {
      sound.click();
      showToast(`已選擇「${character.name}」作為夥伴。`);
    }

    state.selectedCharacter = character.id;
    saveState();
    renderAll();
  }

  function claimDailyReward() {
    if (state.dailyClaimDate === getDateKey()) {
      showToast("今天的每日獎勵已經領取囉！");
      return;
    }

    state.dailyClaimDate = getDateKey();
    state.coins += DAILY_REWARD;
    saveState();
    renderAll();
    sound.reward();
    showToast(`領取成功！獲得 ${DAILY_REWARD} 枚金幣。`);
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

  function claimMission(missionId) {
    const mission = MISSIONS.find(item => item.id === missionId);
    if (!mission || state.claimedMissions.includes(missionId)) {
      return;
    }
    if (!isMissionComplete(mission)) {
      showToast("完成任務條件後就能領取獎勵！");
      return;
    }

    state.claimedMissions.push(missionId);
    state.coins += mission.reward;
    saveState();
    renderAll();
    sound.reward();
    showToast(`任務完成！獲得 ${mission.reward} 枚金幣。`);
  }

  function startSession() {
    state.activeSession = true;
    state.isPaused = false;
    state.sessionScore = 0;
    hub.submitted = false;
    elements.pauseOverlay.hidden = true;
    showView("game");
    sound.start();
  }

  function resumeSession() {
    if (!state.activeSession) {
      return;
    }
    state.isPaused = false;
    elements.pauseOverlay.hidden = true;
    sound.click();
  }

  function finishSession() {
    if (!state.activeSession) {
      return;
    }

    state.activeSession = false;
    state.isPaused = false;
    elements.pauseOverlay.hidden = true;
    submitScore(state.sessionScore);
    $("result-score").textContent = String(state.sessionScore);
    showView("result");
    sound.success();
  }

  function exitSession() {
    if (state.activeSession) {
      submitScore(state.sessionScore);
      state.activeSession = false;
      state.isPaused = false;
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
    const confirmed = window.confirm("確定要重設本機金幣、角色與紀錄嗎？此動作無法復原。");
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
      const unlocked = state.unlockedCharacters.includes(character.id);
      const selected = state.selectedCharacter === character.id;
      const label = selected
        ? "使用中 ✓"
        : unlocked
          ? "選擇角色"
          : `解鎖　✦ ${character.price}`;
      const buttonClass = selected ? "button button-soft" : unlocked ? "button button-dark" : "button button-outline";
      const status = unlocked ? (selected ? "目前使用中" : "已收藏") : "尚未解鎖";

      return `
        <article class="character-card character-${character.id}${selected ? " is-current" : ""}">
          <div class="character-art" aria-hidden="true">${character.emoji}</div>
          <strong class="character-name">${character.name}</strong>
          <small class="character-desc">${character.description}</small>
          <span class="character-price">${status}</span>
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
      const claimed = state.claimedMissions.includes(mission.id);
      const complete = progress.current >= progress.total;
      const progressPercent = Math.min(100, (progress.current / progress.total) * 100);
      const buttonLabel = claimed ? "已領取" : complete ? "領取獎勵" : "前往完成";
      const buttonAction = claimed ? "" : `data-mission="${mission.id}"`;

      return `
        <article class="mission-card">
          <span class="mission-icon" aria-hidden="true">${mission.icon}</span>
          <div class="mission-info">
            <strong>${mission.title}</strong>
            <p>${mission.description}　${progress.current}/${progress.total}</p>
            <div class="mission-progress"><i class="mission-progress-fill${progressPercent >= 100 ? " is-complete" : ""}"></i></div>
          </div>
          <span class="mission-reward">✦ ${mission.reward}</span>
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
      claimMission(missionButton.dataset.mission);
      return;
    }

    const actionButton = event.target.closest("[data-action]");
    if (!actionButton) {
      return;
    }

    switch (actionButton.dataset.action) {
      case "start-game":
        startSession();
        break;
      case "claim-daily":
        claimDailyReward();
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
      case "finish-session":
        finishSession();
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
    }

    if ((event.key === "p" || event.key === "P") && state.activeSession) {
      if (state.isPaused) {
        resumeSession();
      } else {
        pause();
      }
    }

    if (event.code === "Space" && !state.activeSession && !event.repeat) {
      const homeView = $("view-home");
      if (homeView && !homeView.hidden) {
        event.preventDefault();
        startSession();
      }
    }
  }

  function handlePageHide() {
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
    window.addEventListener("pagehide", handlePageHide);
  }

  initialize();
})();
