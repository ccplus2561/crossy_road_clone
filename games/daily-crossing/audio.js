(() => {
  "use strict";

  let audioContext = null;
  let enabled = true;

  function getAudioContext() {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        return null;
      }
      audioContext = new AudioContextClass();
    }

    if (audioContext.state === "suspended") {
      audioContext.resume().catch(() => {});
    }

    return audioContext;
  }

  function playTone(frequency, duration, type, volume, delay = 0) {
    if (!enabled) {
      return;
    }

    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }

      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const startAt = context.currentTime + delay;
      const stopAt = startAt + duration;

      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, startAt);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.exponentialRampToValueAtTime(Math.max(volume, 0.0002), startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, stopAt);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(startAt);
      oscillator.stop(stopAt + 0.015);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    } catch {
      // 音訊失敗時不影響大廳操作。
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
  }

  function click() {
    playTone(540, 0.055, "sine", 0.035);
  }

  function reward() {
    playTone(660, 0.11, "sine", 0.045);
    playTone(880, 0.14, "sine", 0.035, 0.09);
  }

  function unlock() {
    playTone(440, 0.1, "triangle", 0.04);
    playTone(587, 0.11, "triangle", 0.04, 0.09);
    playTone(784, 0.17, "triangle", 0.04, 0.18);
  }

  function start() {
    playTone(392, 0.07, "square", 0.025);
    playTone(587, 0.1, "square", 0.025, 0.08);
  }

  function pause() {
    playTone(440, 0.08, "sine", 0.03);
    playTone(330, 0.1, "sine", 0.025, 0.08);
  }

  function success() {
    playTone(523, 0.1, "triangle", 0.04);
    playTone(659, 0.1, "triangle", 0.04, 0.1);
    playTone(784, 0.18, "triangle", 0.04, 0.2);
  }

  // ===== 合成音效工具（全部用 Web Audio 即時合成，不需要任何音檔） =====
  let noiseBuffer = null;

  function getNoise(context) {
    if (!noiseBuffer || noiseBuffer.sampleRate !== context.sampleRate) {
      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return noiseBuffer;
  }

  // 一個音：f0 → f1 的音高滑動、可選濾波與顫音。
  function voice(dest, o) {
    const context = audioContext;
    const t0 = context.currentTime + (o.delay || 0);
    const t1 = t0 + o.dur;
    const osc = context.createOscillator();
    const gain = context.createGain();
    const nodes = [osc, gain];
    osc.type = o.type || "sine";
    osc.frequency.setValueAtTime(o.f0, t0);
    if (o.f1 && o.f1 !== o.f0) {
      osc.frequency.exponentialRampToValueAtTime(o.f1, t1);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(o.vol, 0.0002), t0 + (o.attack || 0.015));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    if (o.filter) {
      const filter = context.createBiquadFilter();
      filter.type = o.filter.type;
      filter.frequency.value = o.filter.freq;
      filter.Q.value = o.filter.q || 1;
      osc.connect(filter);
      filter.connect(gain);
      nodes.push(filter);
    } else {
      osc.connect(gain);
    }
    gain.connect(dest);
    if (o.vib) {
      const lfo = context.createOscillator();
      const lfoGain = context.createGain();
      lfo.frequency.value = o.vib.rate;
      lfoGain.gain.value = o.vib.depth;
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start(t0);
      lfo.stop(t1 + 0.03);
      nodes.push(lfo, lfoGain);
    }
    osc.start(t0);
    osc.stop(t1 + 0.03);
    osc.onended = () => nodes.forEach(node => {
      try { node.disconnect(); } catch { /* 已斷開 */ }
    });
  }

  // 一段噪音（風、嘶聲、爆裂聲）：濾波頻率可從 f0 掃到 f1。
  function hiss(dest, o) {
    const context = audioContext;
    const t0 = context.currentTime + (o.delay || 0);
    const t1 = t0 + o.dur;
    const src = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    src.buffer = getNoise(context);
    src.loop = true;
    filter.type = o.type || "bandpass";
    filter.frequency.setValueAtTime(o.f0, t0);
    if (o.f1 && o.f1 !== o.f0) {
      filter.frequency.exponentialRampToValueAtTime(o.f1, t1);
    }
    filter.Q.value = o.q || 1;
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(Math.max(o.vol, 0.0002), t0 + (o.attack || 0.02));
    gain.gain.exponentialRampToValueAtTime(0.0001, t1);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(t0);
    src.stop(t1 + 0.03);
    src.onended = () => {
      [src, filter, gain].forEach(node => {
        try { node.disconnect(); } catch { /* 已斷開 */ }
      });
    };
  }

  // ===== 靠近物件時才會出現的環境音效 =====
  // 每個音效都是一個函式 (dest)；dest 是這一次播放專用的音量節點。
  const LP = (freq, q = 0.7) => ({ type: "lowpass", freq, q });
  const BP = (freq, q = 2) => ({ type: "bandpass", freq, q });
  const AMBIENT = {
    penguin: d => {
      voice(d, { f0: 560, f1: 430, dur: 0.17, type: "sawtooth", vol: 0.5, filter: BP(1100, 1.5) });
      voice(d, { f0: 520, f1: 400, dur: 0.2, type: "sawtooth", vol: 0.45, delay: 0.22, filter: BP(1000, 1.5) });
      voice(d, { f0: 600, f1: 450, dur: 0.14, type: "sawtooth", vol: 0.35, delay: 0.5, filter: BP(1100, 1.5) });
    },
    seal: d => {
      voice(d, { f0: 190, f1: 120, dur: 0.2, type: "sawtooth", vol: 0.6, filter: LP(650) });
      voice(d, { f0: 175, f1: 110, dur: 0.24, type: "sawtooth", vol: 0.55, delay: 0.27, filter: LP(600) });
    },
    bear: d => {
      voice(d, { f0: 95, f1: 55, dur: 0.85, type: "sawtooth", vol: 0.7, filter: LP(320), vib: { rate: 24, depth: 9 } });
      hiss(d, { f0: 300, f1: 160, dur: 0.8, type: "lowpass", vol: 0.25 });
    },
    fox: d => {
      voice(d, { f0: 900, f1: 1500, dur: 0.1, type: "triangle", vol: 0.45 });
      voice(d, { f0: 1000, f1: 1700, dur: 0.12, type: "triangle", vol: 0.4, delay: 0.16 });
    },
    camel: d => {
      voice(d, { f0: 170, f1: 105, dur: 0.7, type: "sawtooth", vol: 0.55, filter: LP(520), vib: { rate: 9, depth: 14 } });
    },
    volcano: d => {
      hiss(d, { f0: 220, f1: 60, dur: 1.4, type: "lowpass", vol: 0.9, attack: 0.08 });
      voice(d, { f0: 75, f1: 32, dur: 1.1, type: "sine", vol: 0.9, attack: 0.05 });
      hiss(d, { f0: 3500, f1: 1800, dur: 0.12, type: "highpass", vol: 0.2, delay: 0.15 });
      hiss(d, { f0: 3000, f1: 1500, dur: 0.1, type: "highpass", vol: 0.16, delay: 0.38 });
      hiss(d, { f0: 3200, f1: 1600, dur: 0.1, type: "highpass", vol: 0.12, delay: 0.62 });
    },
    lava: d => {
      [0, 0.2, 0.46].forEach((delay, i) => {
        voice(d, { f0: 170 + i * 40, f1: 380 + i * 60, dur: 0.1, type: "sine", vol: 0.5, delay });
      });
    },
    ghost: d => {
      voice(d, { f0: 480, f1: 330, dur: 1.1, type: "sine", vol: 0.45, attack: 0.25, vib: { rate: 5, depth: 14 } });
      voice(d, { f0: 722, f1: 495, dur: 1.1, type: "sine", vol: 0.18, attack: 0.3, vib: { rate: 5.5, depth: 12 } });
    },
    bat: d => {
      [0, 0.09, 0.2].forEach(delay => {
        voice(d, { f0: 3200, f1: 4600, dur: 0.05, type: "sine", vol: 0.28, delay });
      });
    },
    cat: d => {
      voice(d, { f0: 620, f1: 900, dur: 0.16, type: "triangle", vol: 0.45, filter: BP(1400, 1.2) });
      voice(d, { f0: 900, f1: 520, dur: 0.3, type: "triangle", vol: 0.45, delay: 0.15, filter: BP(1200, 1.2) });
    },
    crab: d => {
      [0, 0.09, 0.2, 0.28].forEach(delay => {
        hiss(d, { f0: 3800, dur: 0.02, type: "highpass", vol: 0.35, delay, attack: 0.004 });
      });
    },
    hippo: d => {
      voice(d, { f0: 95, f1: 68, dur: 0.5, type: "sawtooth", vol: 0.65, filter: LP(260), vib: { rate: 14, depth: 6 } });
      voice(d, { f0: 90, f1: 66, dur: 0.4, type: "sawtooth", vol: 0.55, delay: 0.55, filter: LP(240) });
    },
    croc: d => {
      hiss(d, { f0: 2800, f1: 1800, dur: 0.55, type: "highpass", vol: 0.4, attack: 0.08 });
      voice(d, { f0: 70, f1: 50, dur: 0.3, type: "sine", vol: 0.6, delay: 0.5 });
    },
    monkey: d => {
      [0, 0.12, 0.3, 0.42].forEach((delay, i) => {
        voice(d, { f0: i < 2 ? 520 : 700, f1: i < 2 ? 640 : 560, dur: 0.1, type: "triangle", vol: 0.45, delay, filter: BP(900, 1) });
      });
    },
    bells: d => {
      [0, 0.07, 0.15, 0.24, 0.31].forEach((delay, i) => {
        voice(d, { f0: 2600 + (i % 3) * 420, dur: 0.16, type: "triangle", vol: 0.3, delay, attack: 0.004 });
      });
    },
    chirp: d => {
      voice(d, { f0: 1200, f1: 1850, dur: 0.08, type: "sine", vol: 0.45 });
      voice(d, { f0: 1100, f1: 1700, dur: 0.1, type: "sine", vol: 0.4, delay: 0.14 });
    },
    ptero: d => {
      voice(d, { f0: 1700, f1: 2700, dur: 0.38, type: "sawtooth", vol: 0.4, filter: BP(2300, 2), vib: { rate: 18, depth: 90 } });
    },
    roar: d => {
      voice(d, { f0: 170, f1: 62, dur: 1.0, type: "sawtooth", vol: 0.75, filter: LP(720), vib: { rate: 28, depth: 14 } });
      hiss(d, { f0: 600, f1: 250, dur: 0.95, type: "bandpass", q: 0.8, vol: 0.4 });
    },
    grunt: d => {
      voice(d, { f0: 120, f1: 80, dur: 0.45, type: "sawtooth", vol: 0.6, filter: LP(300), vib: { rate: 12, depth: 6 } });
    },
    dog: d => {
      voice(d, { f0: 320, f1: 190, dur: 0.11, type: "square", vol: 0.4, filter: LP(950) });
      voice(d, { f0: 300, f1: 180, dur: 0.12, type: "square", vol: 0.4, delay: 0.2, filter: LP(900) });
    },
    horn: d => {
      voice(d, { f0: 440, dur: 0.24, type: "square", vol: 0.28, filter: LP(1700), attack: 0.01 });
      voice(d, { f0: 554, dur: 0.24, type: "square", vol: 0.24, filter: LP(1700), attack: 0.01 });
    },
    truckhorn: d => {
      voice(d, { f0: 175, dur: 0.7, type: "sawtooth", vol: 0.38, filter: LP(900), attack: 0.03 });
      voice(d, { f0: 220, dur: 0.7, type: "sawtooth", vol: 0.32, filter: LP(900), attack: 0.03 });
    },
    bushorn: d => {
      voice(d, { f0: 262, dur: 0.45, type: "sawtooth", vol: 0.34, filter: LP(1100), attack: 0.02 });
      voice(d, { f0: 330, dur: 0.45, type: "sawtooth", vol: 0.28, filter: LP(1100), attack: 0.02 });
    },
    train: d => {
      [311, 370, 466].forEach(freq => {
        voice(d, { f0: freq, dur: 1.1, type: "sawtooth", vol: 0.3, filter: LP(1300), attack: 0.05 });
      });
      hiss(d, { f0: 180, f1: 120, dur: 1.2, type: "lowpass", vol: 0.5, attack: 0.15 });
    },
    bell: d => {
      voice(d, { f0: 1900, dur: 0.22, type: "triangle", vol: 0.4, attack: 0.004 });
      voice(d, { f0: 1900, dur: 0.22, type: "triangle", vol: 0.4, delay: 0.17, attack: 0.004 });
    },
    whoosh: d => {
      hiss(d, { f0: 400, f1: 1500, dur: 0.35, type: "bandpass", q: 0.9, vol: 0.5, attack: 0.1 });
    }
  };

  // volume 0~1：越靠近越大聲。整體音量刻意壓低，只是氣氛點綴。
  function ambient(kind, volume = 1) {
    if (!enabled || !AMBIENT[kind]) {
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      const bus = context.createGain();
      bus.gain.value = Math.max(0.05, Math.min(1, volume)) * 0.2;
      bus.connect(context.destination);
      AMBIENT[kind](bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, 2600);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
  }

  // ===== 背景音樂（即時合成的輕鬆循環，依「天氣」換風格；不再依主題） =====
  // calm：旋律出現機率倍率（越小越稀疏）；bed：持續的環境底噪（雨聲／風聲）；drip：雨滴般的高音點綴。
  const MOODS = {
    day: { bpm: 118, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, -3, 5, 7], lead: "triangle", kick: true, hat: true },
    night: { bpm: 76, root: 57, scale: [0, 3, 5, 7, 10], prog: [0, -4, -2, -5], lead: "sine", sparkle: true, calm: 0.6 },
    rain: { bpm: 84, root: 62, scale: [0, 2, 4, 7, 9], prog: [0, -3, -5, -2], lead: "sine", bed: "rain", drip: true, calm: 0.7 },
    snow: { bpm: 96, root: 64, scale: [0, 2, 4, 7, 9], prog: [0, -3, 5, 7], lead: "sine", sparkle: true, calm: 0.85 },
    wind: { bpm: 100, root: 60, scale: [0, 2, 4, 6, 9], prog: [0, 2, -3, -5], lead: "triangle", bed: "wind", calm: 0.85 },
    nightRain: { bpm: 70, root: 57, scale: [0, 3, 5, 7, 10], prog: [0, -4, -2, -5], lead: "sine", bed: "rain", drip: true, calm: 0.5 },
    nightSnow: { bpm: 72, root: 60, scale: [0, 2, 4, 7, 9], prog: [0, -3, -5, -2], lead: "sine", sparkle: true, calm: 0.55 },
    nightWind: { bpm: 78, root: 55, scale: [0, 3, 5, 7, 10], prog: [0, -2, -4, -5], lead: "triangle", bed: "wind", calm: 0.55 }
  };
  const music = { on: false, timer: 0, gain: null, mood: MOODS.day, key: "day", step: 0, next: 0, idx: 2 };
  const midi = note => 440 * Math.pow(2, (note - 69) / 12);

  function scheduleStep(context, t, step) {
    const m = music.mood;
    const stepDur = 30 / m.bpm;
    const bar = Math.floor(step / 8);
    const pos = step % 8;
    const chord = m.prog[bar % m.prog.length];
    const dest = music.gain;
    if (pos === 0 || pos === 4) {
      voice(dest, { f0: midi(m.root + chord - 24), dur: stepDur * 3.4, type: "triangle", vol: 0.17, delay: t - context.currentTime, attack: 0.03 });
      if (m.kick) {
        voice(dest, { f0: 130, f1: 45, dur: 0.16, type: "sine", vol: 0.2, delay: t - context.currentTime, attack: 0.004 });
      }
    }
    if (m.hat && pos % 2 === 1) {
      hiss(dest, { f0: 7500, dur: 0.03, type: "highpass", vol: 0.035, delay: t - context.currentTime, attack: 0.004 });
    }
    const calm = m.calm || 1;
    const delay = t - context.currentTime;
    if (m.bed === "wind" && pos === 0) {
      hiss(dest, { f0: 350, f1: 1100, dur: stepDur * 7, type: "bandpass", q: 0.8, vol: 0.05, delay, attack: stepDur * 3 });
    }
    if (m.bed === "rain" && pos % 2 === 0) {
      hiss(dest, { f0: 5200, dur: stepDur * 2.4, type: "highpass", vol: 0.03, delay, attack: 0.03 });
    }
    if (m.drip && pos % 2 === 1 && Math.random() < 0.45) {
      voice(dest, { f0: 1700 + Math.random() * 900, f1: 1300, dur: 0.09, type: "sine", vol: 0.035, delay, attack: 0.004 });
    }
    const chance = (pos === 0 ? 1 : pos % 2 === 0 ? 0.72 : 0.32) * (pos === 0 ? Math.max(calm, 0.8) : calm);
    if (Math.random() < chance) {
      const len = m.scale.length;
      music.idx = Math.max(0, Math.min(len * 2 - 1, music.idx + Math.floor(Math.random() * 5) - 2));
      const note = m.root + 12 + m.scale[music.idx % len] + 12 * Math.floor(music.idx / len);
      voice(dest, { f0: midi(note), dur: stepDur * 1.9, type: m.lead, vol: 0.085, delay: t - context.currentTime, filter: LP(2600), attack: 0.012 });
    }
    if (m.sparkle && pos === 3 && Math.random() < 0.3) {
      voice(dest, { f0: midi(m.root + 24 + m.scale[Math.floor(Math.random() * m.scale.length)]), dur: 0.3, type: "sine", vol: 0.04, delay: t - context.currentTime, attack: 0.005 });
    }
  }

  function musicTick() {
    const context = audioContext;
    if (!music.on || !context) {
      return;
    }
    const stepDur = 30 / music.mood.bpm;
    while (music.next < context.currentTime + 0.3) {
      scheduleStep(context, Math.max(music.next, context.currentTime), music.step);
      music.next += stepDur;
      music.step += 1;
    }
  }

  // 依天氣切換音樂風格；切換時音量先壓低再慢慢拉回，聽起來像漸變而不是突然換歌。
  function musicTheme(weatherKey) {
    const key = MOODS[weatherKey] ? weatherKey : "day";
    if (music.key === key) {
      return;
    }
    music.key = key;
    music.mood = MOODS[key];
    if (music.on && music.gain && audioContext) {
      try {
        const g = music.gain.gain;
        const now = audioContext.currentTime;
        g.cancelScheduledValues(now);
        g.setValueAtTime(Math.max(g.value, 0.0001), now);
        g.linearRampToValueAtTime(0.2, now + 0.25);
        g.linearRampToValueAtTime(0.55, now + 1.6);
      } catch {
        // 忽略漸變失敗。
      }
    }
  }

  function musicStart(weatherKey) {
    if (music.on) {
      musicTheme(weatherKey);
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      musicTheme(weatherKey);
      music.gain = context.createGain();
      music.gain.gain.setValueAtTime(0.0001, context.currentTime);
      music.gain.gain.linearRampToValueAtTime(0.55, context.currentTime + 0.9);
      music.gain.connect(context.destination);
      music.on = true;
      music.step = 0;
      music.idx = 2;
      music.next = context.currentTime + 0.05;
      musicTick();
      music.timer = window.setInterval(musicTick, 100);
    } catch {
      music.on = false;
    }
  }

  function musicStop() {
    if (!music.on) {
      return;
    }
    music.on = false;
    window.clearInterval(music.timer);
    const gain = music.gain;
    music.gain = null;
    try {
      gain.gain.cancelScheduledValues(audioContext.currentTime);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), audioContext.currentTime);
      gain.gain.linearRampToValueAtTime(0.0001, audioContext.currentTime + 0.35);
    } catch {
      // 忽略淡出失敗。
    }
    window.setTimeout(() => {
      try { gain.disconnect(); } catch { /* 已斷開 */ }
    }, 600);
  }

  // ===== 冒險結束音效：依結束原因播放（撞車、掉水、岩漿、被追上……） =====
  function fx(build, level = 0.3, ttl = 3200) {
    if (!enabled) {
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      const bus = context.createGain();
      bus.gain.value = level;
      bus.connect(context.destination);
      build(bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, ttl);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
  }

  // 撞擊：低頻悶響 + 金屬撞擊 + 玻璃碎片，delay 為開始時間。
  function crash(d, delay = 0, heavy = 1) {
    hiss(d, { f0: 1100, f1: 120, dur: 0.45 * heavy, type: "lowpass", vol: 1, delay, attack: 0.004 });
    voice(d, { f0: 150, f1: 38, dur: 0.42 * heavy, type: "sine", vol: 1, delay, attack: 0.004 });
    voice(d, { f0: 320, f1: 170, dur: 0.14, type: "square", vol: 0.45, delay, filter: BP(700, 1.2), attack: 0.003 });
    voice(d, { f0: 210, f1: 120, dur: 0.18, type: "square", vol: 0.35, delay: delay + 0.07, filter: BP(500, 1.2), attack: 0.003 });
    hiss(d, { f0: 5200, f1: 3000, dur: 0.22, type: "highpass", vol: 0.3, delay: delay + 0.03, attack: 0.004 });
  }

  function splash(d, delay = 0) {
    hiss(d, { f0: 2600, f1: 500, dur: 0.5, type: "bandpass", q: 0.8, vol: 0.95, delay, attack: 0.01 });
    voice(d, { f0: 520, f1: 190, dur: 0.28, type: "sine", vol: 0.5, delay, attack: 0.005 });
    [0.3, 0.46, 0.62, 0.74].forEach((t, i) => {
      voice(d, { f0: 230 + i * 25, f1: 520 + i * 40, dur: 0.09, type: "sine", vol: 0.45, delay: delay + t });
    });
  }

  // 結尾的「失敗」下滑小曲，讓玩家清楚知道這一局結束了。
  function failJingle(d, delay) {
    [392, 330, 262].forEach((freq, i) => {
      voice(d, { f0: freq, dur: i === 2 ? 0.4 : 0.16, type: "triangle", vol: 0.5, delay: delay + i * 0.17, attack: 0.01 });
    });
  }

  const FAIL = {
    car: d => {
      hiss(d, { f0: 2400, f1: 1300, dur: 0.3, type: "bandpass", q: 3, vol: 0.5, attack: 0.03 });
      voice(d, { f0: 950, f1: 620, dur: 0.28, type: "sawtooth", vol: 0.3, filter: BP(1500, 3), attack: 0.03 });
      crash(d, 0.22);
      failJingle(d, 0.85);
    },
    horn: d => {
      [440, 554].forEach(freq => voice(d, { f0: freq, dur: 0.28, type: "square", vol: 0.3, filter: LP(1700), attack: 0.01 }));
      crash(d, 0.26);
      failJingle(d, 0.9);
    },
    train: d => {
      [311, 370, 466].forEach(freq => voice(d, { f0: freq, dur: 0.6, type: "sawtooth", vol: 0.3, filter: LP(1300), attack: 0.04 }));
      crash(d, 0.4, 1.4);
      failJingle(d, 1.05);
    },
    dino: d => {
      AMBIENT.roar(d);
      crash(d, 0.55, 0.8);
      failJingle(d, 1.15);
    },
    bike: d => {
      AMBIENT.bell(d);
      crash(d, 0.3, 0.6);
      failJingle(d, 0.9);
    },
    water: d => {
      splash(d, 0);
      failJingle(d, 0.9);
    },
    lava: d => {
      hiss(d, { f0: 1800, f1: 200, dur: 0.9, type: "lowpass", vol: 0.9, attack: 0.02 });
      hiss(d, { f0: 6000, f1: 4000, dur: 0.7, type: "highpass", vol: 0.28, delay: 0.05, attack: 0.02 });
      voice(d, { f0: 95, f1: 45, dur: 0.7, type: "sine", vol: 0.9, attack: 0.01 });
      [0.35, 0.5, 0.68].forEach((t, i) => voice(d, { f0: 180 + i * 30, f1: 420 + i * 50, dur: 0.1, type: "sine", vol: 0.45, delay: t }));
      failJingle(d, 0.95);
    },
    slow: d => {
      hiss(d, { f0: 300, f1: 1400, dur: 0.45, type: "bandpass", q: 0.9, vol: 0.55, attack: 0.15 });
      voice(d, { f0: 392, f1: 196, dur: 0.55, type: "sawtooth", vol: 0.4, filter: LP(1200), vib: { rate: 6, depth: 8 } });
      voice(d, { f0: 330, f1: 165, dur: 0.7, type: "sawtooth", vol: 0.36, filter: LP(1100), delay: 0.3, vib: { rate: 6, depth: 8 } });
      failJingle(d, 1.0);
    }
  };

  // kind：結束原因（car / water / drift / slow）；detail.car：撞到的車種；detail.lava：掉進的是岩漿。
  function fail(kind, detail = {}) {
    let name = "car";
    if (kind === "slow") {
      name = "slow";
    } else if (kind === "water" || kind === "drift") {
      name = detail.lava ? "lava" : "water";
    } else {
      const car = detail.car;
      if (car === "train") name = "train";
      else if (car === "raptor" || car === "trex" || car === "trike") name = "dino";
      else if (car === "bike") name = "bike";
      else if (car === "bus" || car === "truck" || car === "car" || car === "taxi") name = "horn";
    }
    fx(FAIL[name], 0.3, 4000);
  }

  // ===== 跳上荷葉、木頭、石頭等踏腳處的落地音效 =====
  const LAND = {
    wood: d => {
      voice(d, { f0: 190, f1: 85, dur: 0.16, type: "sine", vol: 0.9, attack: 0.004 });
      hiss(d, { f0: 900, f1: 500, dur: 0.07, type: "bandpass", q: 1.5, vol: 0.55, attack: 0.003 });
      voice(d, { f0: 420, f1: 300, dur: 0.07, type: "triangle", vol: 0.3, delay: 0.03, filter: BP(600, 2) });
    },
    hollow: d => {
      voice(d, { f0: 150, f1: 70, dur: 0.24, type: "sine", vol: 0.9, attack: 0.004 });
      voice(d, { f0: 300, f1: 200, dur: 0.12, type: "triangle", vol: 0.35, filter: BP(450, 3) });
      hiss(d, { f0: 700, f1: 350, dur: 0.08, type: "bandpass", q: 1.2, vol: 0.4, attack: 0.003 });
    },
    lily: d => {
      voice(d, { f0: 320, f1: 140, dur: 0.14, type: "sine", vol: 0.7, attack: 0.006 });
      hiss(d, { f0: 1800, f1: 700, dur: 0.2, type: "bandpass", q: 0.8, vol: 0.35, delay: 0.02, attack: 0.01 });
      voice(d, { f0: 260, f1: 480, dur: 0.08, type: "sine", vol: 0.3, delay: 0.14 });
    },
    rock: d => {
      hiss(d, { f0: 2200, f1: 900, dur: 0.06, type: "bandpass", q: 1.2, vol: 0.7, attack: 0.002 });
      voice(d, { f0: 260, f1: 110, dur: 0.1, type: "sine", vol: 0.8, attack: 0.003 });
      voice(d, { f0: 1100, f1: 800, dur: 0.05, type: "square", vol: 0.12, filter: BP(1400, 2) });
    },
    fossil: d => {
      voice(d, { f0: 520, f1: 260, dur: 0.07, type: "triangle", vol: 0.7, attack: 0.002 });
      hiss(d, { f0: 3000, f1: 1500, dur: 0.05, type: "bandpass", q: 1.5, vol: 0.45, attack: 0.002 });
      voice(d, { f0: 330, f1: 200, dur: 0.09, type: "sine", vol: 0.4, delay: 0.03 });
    },
    ice: d => {
      voice(d, { f0: 1500, f1: 900, dur: 0.1, type: "triangle", vol: 0.5, attack: 0.002 });
      hiss(d, { f0: 5500, f1: 3500, dur: 0.12, type: "highpass", vol: 0.35, attack: 0.002 });
      voice(d, { f0: 210, f1: 100, dur: 0.12, type: "sine", vol: 0.55, attack: 0.004 });
    },
    glass: d => {
      voice(d, { f0: 980, f1: 620, dur: 0.14, type: "triangle", vol: 0.5, attack: 0.002 });
      voice(d, { f0: 1480, f1: 930, dur: 0.1, type: "sine", vol: 0.25, attack: 0.002 });
      voice(d, { f0: 200, f1: 90, dur: 0.1, type: "sine", vol: 0.6, attack: 0.003 });
      hiss(d, { f0: 2200, f1: 700, dur: 0.18, type: "lowpass", vol: 0.25, delay: 0.04 });
    },
    squish: d => {
      voice(d, { f0: 380, f1: 130, dur: 0.15, type: "sine", vol: 0.75, attack: 0.005, vib: { rate: 22, depth: 25 } });
      hiss(d, { f0: 1200, f1: 500, dur: 0.1, type: "bandpass", q: 1, vol: 0.3, attack: 0.005 });
    },
    sleigh: d => {
      LAND.wood(d);
      [0.02, 0.08, 0.15, 0.22].forEach((delay, i) => {
        voice(d, { f0: 2700 + (i % 2) * 500, dur: 0.14, type: "triangle", vol: 0.22, delay, attack: 0.003 });
      });
    }
  };

  function land(kind) {
    fx(LAND[kind] || LAND.wood, 0.24, 1500);
  }

  window.GameAudio = Object.freeze({
    setEnabled,
    click,
    reward,
    unlock,
    start,
    pause,
    success,
    fail,
    ambient,
    land,
    musicStart,
    musicStop,
    musicTheme
  });
})();
