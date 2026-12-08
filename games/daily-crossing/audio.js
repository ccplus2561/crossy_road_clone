(() => {
  "use strict";

  let audioContext = null;
  let enabled = true;

  // MiniHub 會依大廳的音效／音樂音量即時調整 gain；獨立執行時直接輸出到裝置。
  function audioOutput(context, kind) {
    try {
      const api = window.MiniHub;
      if (api && typeof api.volume === "function") {
        return api.volume(context, kind);
      }
    } catch {
      // SDK 音量節點不可用時，回退到一般音訊輸出。
    }
    return context.destination;
  }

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
      gain.connect(audioOutput(context, "sfx"));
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
    if (o.hold !== undefined) {
      // 持續音（喇叭）：音量維持到快結束才收掉，不會像撥弦一樣一直衰減。
      gain.gain.setValueAtTime(Math.max(o.vol, 0.0002), Math.max(t0 + (o.attack || 0.015), t1 - o.hold));
    }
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
  // 汽車喇叭：兩個音同時響（約差大三度），每個音用鋸齒波加一點失諧的方波，音量持續到結尾才收，
  // 才會有真喇叭「叭——」的厚實感；不像之前會一路衰減而聽起來怪怪的。
  function honk(d, notes, dur, o = {}) {
    const vol = o.vol || 0.3;
    const delay = o.delay || 0;
    notes.forEach(freq => {
      voice(d, { f0: freq, dur, type: "sawtooth", vol, delay, filter: LP(o.lp || 1900, 0.8), attack: o.attack || 0.012, hold: o.rel || 0.05 });
      voice(d, { f0: freq * 1.008, dur, type: "square", vol: vol * 0.3, delay, filter: LP(o.lp || 1900, 0.8), attack: o.attack || 0.012, hold: o.rel || 0.05 });
    });
  }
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
      honk(d, [420, 525], 0.32, { vol: 0.26 });
    },
    truckhorn: d => {
      honk(d, [175, 220], 0.75, { vol: 0.3, lp: 1100, attack: 0.04, rel: 0.12 });
    },
    bushorn: d => {
      honk(d, [290, 365], 0.5, { vol: 0.28, lp: 1300, attack: 0.025, rel: 0.1 });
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
    },
    // —— 場景裝飾與散步小動物的靠近音效 ——
    parrot: d => {
      voice(d, { f0: 900, f1: 1600, dur: 0.12, type: "sawtooth", vol: 0.4, filter: BP(1700, 2) });
      voice(d, { f0: 1500, f1: 800, dur: 0.2, type: "sawtooth", vol: 0.4, delay: 0.14, filter: BP(1400, 2), vib: { rate: 16, depth: 60 } });
      voice(d, { f0: 1100, f1: 1900, dur: 0.1, type: "sawtooth", vol: 0.35, delay: 0.4, filter: BP(1800, 2) });
    },
    buzz: d => {
      voice(d, { f0: 330, f1: 380, dur: 0.7, type: "sawtooth", vol: 0.2, filter: LP(1400), attack: 0.1, vib: { rate: 60, depth: 30 } });
      hiss(d, { f0: 4500, dur: 0.6, type: "bandpass", q: 3, vol: 0.12, attack: 0.1 });
    },
    crackle: d => {
      [0, 0.09, 0.2, 0.24, 0.38, 0.47, 0.6].forEach((t, i) => hiss(d, { f0: 2500 + (i % 3) * 800, f1: 1200, dur: 0.03, type: "bandpass", q: 1.2, vol: 0.5, delay: t, attack: 0.002 }));
      hiss(d, { f0: 300, dur: 0.7, type: "lowpass", vol: 0.2, attack: 0.1 });
    },
    crystal: d => {
      [2093, 2637, 3136].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.5, type: "sine", vol: 0.28, delay: i * 0.09, attack: 0.003 });
        voice(d, { f0: f * 1.5, dur: 0.3, type: "sine", vol: 0.1, delay: i * 0.09, attack: 0.003 });
      });
    },
    crow: d => {
      [0, 0.28, 0.54].forEach((t, i) => voice(d, { f0: 520 - i * 30, f1: 300, dur: 0.2, type: "sawtooth", vol: 0.5, delay: t, filter: BP(900, 1.5), attack: 0.01, vib: { rate: 40, depth: 25 } }));
    },
    moan: d => {
      voice(d, { f0: 200, f1: 130, dur: 1.2, type: "sine", vol: 0.5, attack: 0.3, vib: { rate: 4, depth: 10 } });
      hiss(d, { f0: 500, f1: 900, dur: 1.2, type: "bandpass", q: 2, vol: 0.2, attack: 0.4 });
    },
    cackle: d => {
      [0, 0.14, 0.28, 0.42, 0.56].forEach((t, i) => voice(d, { f0: 380 + (i % 2) * 90, f1: 240, dur: 0.1, type: "sawtooth", vol: 0.4, delay: t, filter: BP(800, 1.5), attack: 0.008 }));
    },
    lamp: d => {
      voice(d, { f0: 120, dur: 0.6, type: "sawtooth", vol: 0.2, filter: LP(500), attack: 0.05 });
      [0.25, 0.32, 0.5].forEach(t => hiss(d, { f0: 3500, dur: 0.025, type: "highpass", vol: 0.35, delay: t, attack: 0.002 }));
    },
    creak: d => {
      voice(d, { f0: 160, f1: 420, dur: 0.7, type: "sawtooth", vol: 0.28, filter: BP(600, 4), attack: 0.1, vib: { rate: 26, depth: 40 } });
      voice(d, { f0: 420, f1: 200, dur: 0.4, type: "sawtooth", vol: 0.22, delay: 0.7, filter: BP(500, 4), vib: { rate: 22, depth: 30 } });
    },
    twinkle: d => {
      [2093, 2637, 3136, 2637, 3520].forEach((f, i) => voice(d, { f0: f, dur: 0.2, type: "sine", vol: 0.3, delay: i * 0.08, attack: 0.003 }));
    },
    snowcrunch: d => {
      [0, 0.2, 0.42].forEach(t => {
        hiss(d, { f0: 3800, f1: 2400, dur: 0.14, type: "bandpass", q: 1.5, vol: 0.45, delay: t, attack: 0.01 });
        hiss(d, { f0: 1200, f1: 700, dur: 0.1, type: "bandpass", q: 1, vol: 0.2, delay: t + 0.03, attack: 0.01 });
      });
    },
    icecreak: d => {
      voice(d, { f0: 1400, f1: 500, dur: 0.5, type: "sine", vol: 0.3, attack: 0.02, vib: { rate: 30, depth: 120 } });
      voice(d, { f0: 190, f1: 80, dur: 0.18, type: "sine", vol: 0.6, delay: 0.5, attack: 0.004 });
      hiss(d, { f0: 5500, f1: 3500, dur: 0.15, type: "highpass", vol: 0.3, delay: 0.5, attack: 0.002 });
    },
    radio: d => {
      hiss(d, { f0: 2500, dur: 0.35, type: "bandpass", q: 1, vol: 0.3, attack: 0.02 });
      [1100, 900, 1300].forEach((f, i) => voice(d, { f0: f, dur: 0.08, type: "square", vol: 0.14, delay: 0.38 + i * 0.12, filter: LP(2000) }));
    },
    flap: d => {
      [0, 0.1, 0.18, 0.3, 0.38, 0.5].forEach((t, i) => hiss(d, { f0: 1500 + (i % 2) * 600, f1: 600, dur: 0.07, type: "bandpass", q: 0.8, vol: 0.4, delay: t, attack: 0.01 }));
    },
    plop: d => {
      [0, 0.28].forEach((t, i) => {
        voice(d, { f0: 520 - i * 80, f1: 200, dur: 0.1, type: "sine", vol: 0.55, delay: t, attack: 0.004 });
        hiss(d, { f0: 2000, f1: 800, dur: 0.12, type: "lowpass", vol: 0.2, delay: t, attack: 0.004 });
      });
    },
    shiphorn: d => {
      honk(d, [92, 138], 1.1, { vol: 0.34, lp: 600, attack: 0.1, rel: 0.25 });
    },
    dingdong: d => {
      voice(d, { f0: 1319, dur: 0.35, type: "triangle", vol: 0.4, attack: 0.004 });
      voice(d, { f0: 1047, dur: 0.55, type: "triangle", vol: 0.4, delay: 0.3, attack: 0.004 });
    },
    chatter: d => {
      [0, 0.14, 0.26, 0.44, 0.58, 0.72].forEach((t, i) => voice(d, { f0: 220 + (i * 53) % 130, f1: 180 + (i * 31) % 90, dur: 0.1, type: "sawtooth", vol: 0.26, delay: t, filter: BP(700 + (i % 3) * 150, 2), attack: 0.02 }));
    },
    furin: d => {
      [0, 0.12, 0.31, 0.5].forEach((t, i) => voice(d, { f0: 2600 + (i % 3) * 330, dur: 0.5, type: "sine", vol: 0.26, delay: t, attack: 0.003 }));
      hiss(d, { f0: 800, f1: 1600, dur: 0.5, type: "bandpass", q: 0.7, vol: 0.1, attack: 0.15 });
    },
    templebell: d => {
      [220, 441, 662, 1110].forEach((f, i) => voice(d, { f0: f, dur: 1.6 - i * 0.3, type: "sine", vol: 0.5 - i * 0.1, attack: 0.004 }));
    },
    bamboo: d => {
      hiss(d, { f0: 600, f1: 400, dur: 0.4, type: "lowpass", vol: 0.15, attack: 0.1 });
      voice(d, { f0: 600, f1: 420, dur: 0.1, type: "triangle", vol: 0.7, delay: 0.45, attack: 0.002 });
      voice(d, { f0: 1200, f1: 800, dur: 0.06, type: "sine", vol: 0.2, delay: 0.45, attack: 0.002 });
    },
    wave: d => {
      hiss(d, { f0: 300, f1: 1800, dur: 0.8, type: "bandpass", q: 0.6, vol: 0.5, attack: 0.4 });
      hiss(d, { f0: 1800, f1: 400, dur: 0.8, type: "bandpass", q: 0.6, vol: 0.4, delay: 0.8, attack: 0.1 });
    },
    gull: d => {
      voice(d, { f0: 1500, f1: 2400, dur: 0.2, type: "sawtooth", vol: 0.3, filter: BP(2000, 2), vib: { rate: 20, depth: 80 } });
      voice(d, { f0: 2400, f1: 1300, dur: 0.35, type: "sawtooth", vol: 0.3, delay: 0.2, filter: BP(1800, 2), vib: { rate: 20, depth: 80 } });
      voice(d, { f0: 1900, f1: 1200, dur: 0.2, type: "sawtooth", vol: 0.25, delay: 0.65, filter: BP(1700, 2) });
    },
    clink: d => {
      [0, 0.18, 0.4].forEach((t, i) => voice(d, { f0: 3200 + i * 300, dur: 0.12, type: "triangle", vol: 0.35, delay: t, attack: 0.002 }));
    },
    boing: d => {
      [0, 0.22, 0.4].forEach((t, i) => voice(d, { f0: 150, f1: 320, dur: 0.12 - i * 0.02, type: "sine", vol: 0.7 - i * 0.15, delay: t, attack: 0.004, vib: { rate: 20, depth: 15 } }));
    },
    wind: d => {
      hiss(d, { f0: 500, f1: 1100, dur: 1.2, type: "bandpass", q: 3, vol: 0.4, attack: 0.5 });
      voice(d, { f0: 380, f1: 450, dur: 1.2, type: "sine", vol: 0.12, attack: 0.5, vib: { rate: 3, depth: 15 } });
    },
    rattle: d => {
      for (let i = 0; i < 14; i += 1) hiss(d, { f0: 5200, dur: 0.02, type: "highpass", vol: 0.3, delay: i * 0.035, attack: 0.002 });
      hiss(d, { f0: 3500, f1: 2500, dur: 0.5, type: "highpass", vol: 0.15, attack: 0.05 });
    },
    water: d => {
      for (let i = 0; i < 6; i += 1) voice(d, { f0: 500 + (i * 137) % 400, f1: 900 + (i * 91) % 500, dur: 0.06, type: "sine", vol: 0.3, delay: i * 0.1, attack: 0.003 });
      hiss(d, { f0: 2500, f1: 2000, dur: 0.7, type: "bandpass", q: 0.8, vol: 0.15, attack: 0.1 });
    },
    mystic: d => {
      voice(d, { f0: 110, f1: 100, dur: 1.4, type: "sine", vol: 0.55, attack: 0.4, vib: { rate: 3, depth: 4 } });
      voice(d, { f0: 165, f1: 150, dur: 1.4, type: "sine", vol: 0.3, attack: 0.5 });
    },
    turtle: d => {
      hiss(d, { f0: 1800, f1: 900, dur: 0.3, type: "bandpass", q: 1, vol: 0.2, attack: 0.05 });
      voice(d, { f0: 300, f1: 360, dur: 0.12, type: "sine", vol: 0.35, delay: 0.3, vib: { rate: 18, depth: 12 } });
    },
    kid: d => {
      [0, 0.1, 0.2, 0.3].forEach((t, i) => voice(d, { f0: 750 + (i % 2) * 100, f1: 600, dur: 0.07, type: "triangle", vol: 0.4, delay: t, filter: BP(1300, 1.5), attack: 0.008 }));
    },
    wolf: d => {
      voice(d, { f0: 330, f1: 620, dur: 0.7, type: "sine", vol: 0.45, attack: 0.25, vib: { rate: 5, depth: 8 } });
      voice(d, { f0: 620, f1: 560, dur: 0.5, type: "sine", vol: 0.45, delay: 0.7, attack: 0.02, vib: { rate: 5, depth: 10 } });
      voice(d, { f0: 560, f1: 300, dur: 0.9, type: "sine", vol: 0.4, delay: 1.2, attack: 0.02, vib: { rate: 5, depth: 12 } });
      voice(d, { f0: 1240, f1: 1120, dur: 0.5, type: "sine", vol: 0.1, delay: 0.7, attack: 0.02 });
    },
    siren: d => {
      voice(d, { f0: 700, f1: 1000, dur: 0.5, type: "sine", vol: 0.4, attack: 0.05 });
      voice(d, { f0: 1000, f1: 700, dur: 0.5, type: "sine", vol: 0.4, delay: 0.5, attack: 0.02 });
      voice(d, { f0: 700, f1: 1000, dur: 0.5, type: "sine", vol: 0.35, delay: 1.0, attack: 0.02 });
    },
    hawk: d => {
      voice(d, { f0: 2800, f1: 1700, dur: 0.7, type: "sawtooth", vol: 0.28, filter: BP(2300, 2.5), attack: 0.03, vib: { rate: 30, depth: 90 } });
    },
    // 隔壁車道的車子從身邊呼嘯而過
    passby: d => {
      hiss(d, { f0: 600, f1: 2200, dur: 0.18, type: "bandpass", q: 0.9, vol: 0.5, attack: 0.08 });
      hiss(d, { f0: 2200, f1: 350, dur: 0.3, type: "bandpass", q: 0.9, vol: 0.5, delay: 0.17, attack: 0.01 });
    },
    passlow: d => {
      hiss(d, { f0: 200, f1: 700, dur: 0.3, type: "lowpass", vol: 0.8, attack: 0.15 });
      hiss(d, { f0: 700, f1: 130, dur: 0.5, type: "lowpass", vol: 0.8, delay: 0.3, attack: 0.01 });
      voice(d, { f0: 70, f1: 50, dur: 0.6, type: "sine", vol: 0.5, attack: 0.15 });
    },
    trainpass: d => {
      hiss(d, { f0: 150, f1: 500, dur: 0.6, type: "lowpass", vol: 0.9, attack: 0.3 });
      hiss(d, { f0: 500, f1: 120, dur: 0.9, type: "lowpass", vol: 0.9, delay: 0.6, attack: 0.01 });
      for (let i = 0; i < 8; i += 1) {
        voice(d, { f0: 140, f1: 70, dur: 0.07, type: "triangle", vol: 0.45, delay: 0.1 + i * 0.13, attack: 0.002 });
      }
    },
    // 路人打招呼的「哈～囉」。
    adult: d => {
      voice(d, { f0: 170, f1: 215, dur: 0.14, type: "sawtooth", vol: 0.5, filter: BP(700, 2) });
      voice(d, { f0: 235, f1: 150, dur: 0.24, type: "sawtooth", vol: 0.5, delay: 0.18, filter: BP(520, 2) });
    },
    // 撐傘的人輕輕哼著歌。
    umbrella: d => {
      [392, 440, 349, 392].forEach((f, i) => voice(d, { f0: f, dur: 0.22, type: "triangle", vol: 0.4, delay: i * 0.24, attack: 0.02, vib: { rate: 6, depth: 6 } }));
    },
    // 平交道警示聲：兩個音高交替的金屬「叮、叮、叮」。
    crossing: d => {
      [1180, 990, 1180].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.3, type: "sine", vol: 0.8, delay: i * 0.3, attack: 0.002 });
        voice(d, { f0: f * 2.76, dur: 0.15, type: "sine", vol: 0.28, delay: i * 0.3, attack: 0.002 });
        voice(d, { f0: f * 4.1, dur: 0.07, type: "sine", vol: 0.12, delay: i * 0.3, attack: 0.002 });
      });
    },
    // —— 即將撞上時的警告音（比一般環境音更急促） ——
    carhorn: d => {
      honk(d, [420, 525], 0.34, { vol: 0.3 });
    },
    taxihorn: d => {
      honk(d, [480, 600], 0.16, { vol: 0.28 });
      honk(d, [480, 600], 0.16, { vol: 0.28, delay: 0.24 });
    },
    sporthorn: d => {
      honk(d, [560, 700], 0.2, { vol: 0.26, lp: 2300 });
      hiss(d, { f0: 500, f1: 1800, dur: 0.3, type: "bandpass", q: 0.9, vol: 0.3, attack: 0.08 });
    },
    bikebell: d => {
      [0, 0.15, 0.3].forEach(delay => {
        voice(d, { f0: 2000, dur: 0.18, type: "triangle", vol: 0.42, delay, attack: 0.003 });
        voice(d, { f0: 3000, dur: 0.12, type: "sine", vol: 0.16, delay, attack: 0.003 });
      });
    },
    raptor: d => {
      voice(d, { f0: 900, f1: 2200, dur: 0.22, type: "sawtooth", vol: 0.34, filter: BP(1800, 2), vib: { rate: 22, depth: 70 } });
      voice(d, { f0: 1700, f1: 700, dur: 0.3, type: "sawtooth", vol: 0.3, delay: 0.2, filter: BP(1500, 2), vib: { rate: 20, depth: 60 } });
      hiss(d, { f0: 1800, f1: 700, dur: 0.4, type: "bandpass", q: 1.2, vol: 0.18, delay: 0.1, attack: 0.05 });
    },
    trikegrunt: d => {
      voice(d, { f0: 150, f1: 70, dur: 0.55, type: "sawtooth", vol: 0.6, filter: LP(380), vib: { rate: 14, depth: 8 } });
      voice(d, { f0: 135, f1: 62, dur: 0.5, type: "sawtooth", vol: 0.55, delay: 0.5, filter: LP(340), vib: { rate: 14, depth: 8 } });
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
      bus.connect(audioOutput(context, "sfx"));
      AMBIENT[kind](bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, 2600);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
  }

  // ===== 天氣環境音（取代背景音樂）：日間鳥鳴、深夜蟲鳴與貓頭鷹、下雨與雷聲、下雪的寂靜、起風的呼嘯 =====
  // 全部用 Web Audio 即時合成。持續的聲音（風、雨）是一直在跑的噪音層，音量隨天氣漸變；
  // 鳥叫、蟲鳴、雷聲則是依天氣隨機排程的單次音效。
  const ambience = { theme: "classic", on: false, timer: 0, master: null, layers: null, target: { night: 0, rain: 0, snow: 0, wind: 0.3 }, lv: {}, nextEvent: {}, tickAt: 0 };
  // 天氣環境音的總音量（0~1）。覺得太大聲或太小聲就改這個數字。
  const AMBIENCE_VOLUME = 0.35;
  const clamp01 = v => Math.max(0, Math.min(1, v));

  // 由天氣數值（0~1）算出每一層該有多大聲。
  function ambienceLevels() {
    const t = ambience.target;
    const windy = clamp01((t.wind - 0.3) / 0.7);
    const wet = Math.max(t.rain, t.snow);
    const day = 1 - t.night;
    return {
      breeze: 0.1 + 0.85 * windy + 0.12 * t.rain + 0.12 * t.snow,
      howl: windy,
      rain: t.rain,
      hush: t.snow,
      birds: day * (1 - wet) * (1 - 0.85 * windy),
      crickets: t.night * (1 - t.rain) * (1 - t.snow) * (1 - 0.6 * windy),
      owl: t.night * (1 - t.rain) * (1 - 0.6 * t.snow),
      rustle: windy * (1 - 0.5 * t.snow),
      thunder: t.rain
    };
  }

  // 風雨是長時間持續的聲音，用 6 秒的噪音循環，聽不出重複感。
  let longNoise = null;
  function getLongNoise(context) {
    if (!longNoise || longNoise.sampleRate !== context.sampleRate) {
      longNoise = context.createBuffer(1, context.sampleRate * 6, context.sampleRate);
      const data = longNoise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
    }
    return longNoise;
  }

  function makeNoiseLayer(context, dest, type, freq, q) {
    const src = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    src.buffer = getLongNoise(context);
    src.loop = true;
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    gain.gain.value = 0.0001;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    src.start(0, Math.random() * 5);
    return { src, filter, gain };
  }

  function buildAmbience(context, dest) {
    const layers = {
      breeze: makeNoiseLayer(context, dest, "lowpass", 520, 0.6),
      howl: makeNoiseLayer(context, dest, "bandpass", 700, 4),
      rain: makeNoiseLayer(context, dest, "bandpass", 5200, 0.5),
      rainLow: makeNoiseLayer(context, dest, "lowpass", 900, 0.5),
      hush: makeNoiseLayer(context, dest, "lowpass", 260, 0.4)
    };
    // 風的陣風：用很慢的振盪器調變風的音量與音高。
    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    lfo.frequency.value = 0.17;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain);
    lfoGain.connect(layers.howl.filter.frequency);
    lfo.start();
    const lfo2 = context.createOscillator();
    const lfo2Gain = context.createGain();
    lfo2.frequency.value = 0.11;
    lfo2Gain.gain.value = 140;
    lfo2.connect(lfo2Gain);
    lfo2Gain.connect(layers.breeze.filter.frequency);
    lfo2.start();
    layers.extra = [lfo, lfoGain, lfo2, lfo2Gain];
    return layers;
  }

  // 各層音量上限（整體刻意壓低，當作背景）。
  const LAYER_GAIN = { breeze: 0.1, howl: 0.16, rain: 0.1, rainLow: 0.06, hush: 0.05 };

  function applyAmbience() {
    if (!ambience.on || !ambience.layers) {
      return;
    }
    const context = audioContext;
    const lv = ambienceLevels();
    ambience.lv = lv;
    const now = context.currentTime;
    const set = (layer, value) => layer.gain.gain.setTargetAtTime(Math.max(0.0001, value), now, 0.6);
    set(ambience.layers.breeze, lv.breeze * LAYER_GAIN.breeze);
    set(ambience.layers.howl, lv.howl * LAYER_GAIN.howl);
    set(ambience.layers.rain, lv.rain * LAYER_GAIN.rain);
    set(ambience.layers.rainLow, lv.rain * LAYER_GAIN.rainLow);
    set(ambience.layers.hush, lv.hush * LAYER_GAIN.hush);
  }

  // —— 單次音效（dest 是環境音的總音量節點）——
  const EVENTS = {
    // 日間：小鳥啁啾，一次 2~4 聲，音高每次略不同。
    birds: d => {
      const base = 1500 + Math.random() * 900;
      const n = 2 + Math.floor(Math.random() * 3);
      const kind = Math.random();
      for (let i = 0; i < n; i += 1) {
        const up = kind < 0.5;
        voice(d, { f0: base * (up ? 0.85 : 1.15), f1: base * (up ? 1.25 : 0.8), dur: 0.07 + Math.random() * 0.05, type: "sine", vol: 0.5, delay: i * (0.11 + Math.random() * 0.04), attack: 0.006 });
      }
      if (Math.random() < 0.3) {
        voice(d, { f0: 2400, f1: 3000, dur: 0.05, type: "sine", vol: 0.3, delay: n * 0.13 + 0.12, attack: 0.004 });
      }
    },
    // 深夜：蟲鳴，一串快速的高頻短音。
    crickets: d => {
      const f = 4000 + Math.random() * 600;
      const pulses = 3 + Math.floor(Math.random() * 3);
      for (let i = 0; i < pulses; i += 1) {
        voice(d, { f0: f, dur: 0.035, type: "sine", vol: 0.32, delay: i * 0.065, attack: 0.004 });
        voice(d, { f0: f * 1.5, dur: 0.03, type: "sine", vol: 0.08, delay: i * 0.065, attack: 0.004 });
      }
    },
    // 深夜：遠處的貓頭鷹「呼～呼」。
    owl: d => {
      voice(d, { f0: 420, f1: 360, dur: 0.38, type: "sine", vol: 0.55, attack: 0.07, vib: { rate: 5, depth: 6 } });
      voice(d, { f0: 400, f1: 330, dur: 0.5, type: "sine", vol: 0.5, delay: 0.55, attack: 0.07, vib: { rate: 5, depth: 6 } });
    },
    // 樹葉沙沙聲。
    rustle: d => {
      hiss(d, { f0: 3200, f1: 5200, dur: 1.1, type: "bandpass", q: 0.7, vol: 0.28, attack: 0.35 });
      hiss(d, { f0: 2400, f1: 4200, dur: 0.8, type: "bandpass", q: 0.9, vol: 0.2, delay: 0.5, attack: 0.25 });
    },
    // 風的呼嘯口哨聲。
    whistle: d => {
      voice(d, { f0: 520, f1: 760, dur: 1.6, type: "sine", vol: 0.16, attack: 0.5, vib: { rate: 4, depth: 24 } });
      voice(d, { f0: 780, f1: 560, dur: 1.4, type: "sine", vol: 0.08, delay: 0.3, attack: 0.5, vib: { rate: 5, depth: 18 } });
    },
    // 下雪：遠方極輕的風鈴。
    chime: d => {
      const notes = [1568, 1976, 2349, 1760];
      const n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i += 1) {
        voice(d, { f0: notes[Math.floor(Math.random() * notes.length)], dur: 0.9, type: "sine", vol: 0.12, delay: i * 0.28, attack: 0.004 });
      }
    },
    // 遠方的悶雷（隨機）。
    rumble: d => {
      hiss(d, { f0: 260, f1: 60, dur: 3.2, type: "lowpass", q: 0.7, vol: 0.5, attack: 0.5 });
      voice(d, { f0: 58, f1: 32, dur: 2.6, type: "sine", vol: 0.5, attack: 0.4 });
    },
    // 閃電後的大雷聲：先一聲爆裂，再接長長的轟隆聲，並帶一次回音。
    thunder: d => {
      hiss(d, { f0: 5000, f1: 700, dur: 0.35, type: "highpass", vol: 0.8, attack: 0.004 });
      hiss(d, { f0: 1400, f1: 90, dur: 1.2, type: "lowpass", q: 0.8, vol: 1, attack: 0.01 });
      voice(d, { f0: 95, f1: 34, dur: 1.6, type: "sine", vol: 1, attack: 0.02 });
      hiss(d, { f0: 420, f1: 55, dur: 3.6, type: "lowpass", q: 0.6, vol: 0.75, delay: 0.5, attack: 0.5 });
      voice(d, { f0: 62, f1: 28, dur: 3.2, type: "sine", vol: 0.75, delay: 0.7, attack: 0.5, vib: { rate: 7, depth: 3 } });
      hiss(d, { f0: 300, f1: 70, dur: 2.2, type: "lowpass", q: 0.6, vol: 0.4, delay: 2.2, attack: 0.6 });
    }
  };

  function playEvent(name, level, ttl = 6000) {
    const context = audioContext;
    if (!context || !ambience.master) {
      return;
    }
    try {
      const bus = context.createGain();
      bus.gain.value = level;
      bus.connect(ambience.master);
      (EVENTS[name] || AMBIENT[name] || CRITTER[name])(bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, ttl);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
  }

  // 每個單次音效的出現間隔（秒）與音量；實際機率由該層目前的音量決定。
  const EVENT_RULES = [
    { name: "birds", layer: "birds", gap: [2.5, 6], level: 0.16 },
    { name: "crickets", layer: "crickets", gap: [0.9, 2.4], level: 0.12 },
    { name: "owl", layer: "owl", gap: [11, 22], level: 0.14 },
    { name: "rustle", layer: "rustle", gap: [2.5, 6], level: 0.12 },
    { name: "whistle", layer: "howl", gap: [7, 15], level: 0.16, need: 0.55 },
    { name: "chime", layer: "hush", gap: [8, 16], level: 0.14, need: 0.5 },
    { name: "rumble", layer: "thunder", gap: [18, 40], level: 0.3, need: 0.6, ttl: 7000 }
  ];

  // 各冒險主題的「背景氛圍」：隨機出現的遠方聲響（音量刻意很小）。name 可用單次音效、環境音或角色叫聲。
  const THEME_EVENTS = {
    classic: [
      { name: "dog", gap: [16, 30], level: 0.22 }, { name: "cow", gap: [24, 40], level: 0.2 },
      { name: "chick", gap: [12, 22], level: 0.2 }, { name: "duck", gap: [20, 34], level: 0.2 }
    ],
    polar: [
      { name: "wind", gap: [6, 12], level: 0.3 }, { name: "icecreak", gap: [14, 26], level: 0.28 },
      { name: "penguin", gap: [18, 32], level: 0.2 }, { name: "seal", gap: [22, 38], level: 0.2 }
    ],
    desert: [
      { name: "wind", gap: [6, 12], level: 0.3 }, { name: "hawk", gap: [20, 34], level: 0.22 },
      { name: "rattle", gap: [22, 38], level: 0.2 }
    ],
    city: [
      { name: "horn", gap: [6, 13], level: 0.18 }, { name: "siren", gap: [30, 50], level: 0.18 },
      { name: "chatter", gap: [10, 18], level: 0.2 }, { name: "bell", gap: [14, 24], level: 0.2 }
    ],
    island: [
      { name: "wave", gap: [4, 8], level: 0.28 }, { name: "gull", gap: [9, 17], level: 0.22 },
      { name: "water", gap: [14, 24], level: 0.2 }
    ],
    japan: [
      { name: "furin", gap: [7, 13], level: 0.24 }, { name: "templebell", gap: [24, 40], level: 0.22 },
      { name: "bamboo", gap: [12, 22], level: 0.24 }, { name: "birds", gap: [8, 14], level: 0.2 }
    ],
    jungle: [
      { name: "parrot", gap: [9, 18], level: 0.22 }, { name: "monkey", gap: [14, 26], level: 0.2 },
      { name: "buzz", gap: [4, 9], level: 0.2 }, { name: "frog", gap: [10, 18], level: 0.2 }
    ],
    volcano: [
      { name: "rumble", gap: [12, 24], level: 0.3, ttl: 7000 }, { name: "crackle", gap: [6, 12], level: 0.25 },
      { name: "lava", gap: [10, 20], level: 0.25 }
    ],
    jurassic: [
      { name: "roar", gap: [20, 36], level: 0.2 }, { name: "ptero", gap: [12, 24], level: 0.22 },
      { name: "chirp", gap: [8, 16], level: 0.22 }
    ],
    halloween: [
      { name: "owl", gap: [8, 15], level: 0.22 }, { name: "moan", gap: [10, 20], level: 0.22 },
      { name: "crow", gap: [12, 22], level: 0.22 }, { name: "wolf", gap: [25, 40], level: 0.22, ttl: 7000 },
      { name: "bat", gap: [9, 18], level: 0.2 }
    ],
    xmas: [
      { name: "bells", gap: [10, 18], level: 0.22 }, { name: "twinkle", gap: [8, 14], level: 0.22 },
      { name: "wind", gap: [8, 14], level: 0.25 }
    ]
  };

  // 切換目前的冒險主題（每一格畫面都可以呼叫）；沒登記的主題會用「經典」。
  function ambienceTheme(id) {
    ambience.theme = THEME_EVENTS[id] ? id : "classic";
  }

  function ambienceTick() {
    const context = audioContext;
    if (!ambience.on || !context) {
      return;
    }
    applyAmbience();
    const now = context.currentTime;
    for (const rule of EVENT_RULES) {
      const lvl = ambience.lv[rule.layer] || 0;
      if (lvl < (rule.need || 0.25)) {
        // 這個天氣不需要這種聲音：把下次時間往後延，等天氣轉過來再重新計時。
        ambience.nextEvent[rule.name] = now + rule.gap[0] * (0.4 + Math.random() * 0.6);
        continue;
      }
      if (now >= (ambience.nextEvent[rule.name] || 0)) {
        playEvent(rule.name, rule.level * (0.6 + 0.4 * lvl), rule.ttl);
        ambience.nextEvent[rule.name] = now + (rule.gap[0] + Math.random() * (rule.gap[1] - rule.gap[0])) / Math.max(0.5, lvl);
      }
    }
    // 主題氛圍：下大雨或暴風雪時變少；用各自的計時器。
    const calm = Math.max(0.25, 1 - 0.7 * ambience.target.rain - 0.4 * ambience.target.snow);
    for (const rule of THEME_EVENTS[ambience.theme] || []) {
      const key = ambience.theme + ":" + rule.name;
      if (ambience.nextEvent[key] === undefined) {
        ambience.nextEvent[key] = now + 1.5 + Math.random() * rule.gap[1] * 0.6;
      }
      if (now >= ambience.nextEvent[key]) {
        playEvent(rule.name, rule.level * calm, rule.ttl);
        ambience.nextEvent[key] = now + (rule.gap[0] + Math.random() * (rule.gap[1] - rule.gap[0])) / calm;
      }
    }
  }

  // 天氣數值（night / rain / snow / wind，皆 0~1）：每一格畫面都可以呼叫，聲音會自己平順漸變。
  function ambienceSet(weather) {
    if (!weather) {
      return;
    }
    const t = ambience.target;
    t.night = clamp01(weather.night || 0);
    t.rain = clamp01(weather.rain || 0);
    t.snow = clamp01(weather.snow || 0);
    t.wind = clamp01(weather.wind === undefined ? 0.3 : weather.wind);
  }

  function ambienceStart(weather) {
    ambienceSet(weather);
    if (ambience.on) {
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      ambience.master = context.createGain();
      ambience.master.gain.setValueAtTime(0.0001, context.currentTime);
      ambience.master.gain.linearRampToValueAtTime(AMBIENCE_VOLUME, context.currentTime + 1.2);
      ambience.master.connect(audioOutput(context, "music"));
      ambience.layers = buildAmbience(context, ambience.master);
      ambience.on = true;
      ambience.nextEvent = {};
      applyAmbience();
      ambience.timer = window.setInterval(ambienceTick, 250);
    } catch {
      ambience.on = false;
    }
  }

  function ambienceStop() {
    if (!ambience.on) {
      return;
    }
    ambience.on = false;
    window.clearInterval(ambience.timer);
    const master = ambience.master;
    const layers = ambience.layers;
    ambience.master = null;
    ambience.layers = null;
    try {
      master.gain.cancelScheduledValues(audioContext.currentTime);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), audioContext.currentTime);
      master.gain.linearRampToValueAtTime(0.0001, audioContext.currentTime + 0.4);
    } catch {
      // 忽略淡出失敗。
    }
    window.setTimeout(() => {
      try {
        ["breeze", "howl", "rain", "rainLow", "hush"].forEach(name => {
          layers[name].src.stop();
          layers[name].src.disconnect();
        });
        layers.extra.forEach(node => {
          try { if (node.stop) node.stop(); node.disconnect(); } catch { /* 已斷開 */ }
        });
        master.disconnect();
      } catch {
        // 已斷開。
      }
    }, 700);
  }

  // 閃電亮起時呼叫：光先到、雷聲隔一小段才到（delay 秒）。
  function thunder(delay = 0.6, level = 1) {
    if (!enabled || !ambience.on) {
      return;
    }
    window.setTimeout(() => {
      if (ambience.on) {
        playEvent("thunder", 0.55 * Math.max(0.3, Math.min(1, level)), 7000);
      }
    }, Math.max(0, delay) * 1000);
  }

  // ===== 角色的動物叫聲：選到動物角色時會發出自己的叫聲 =====
  // 選角色、開始遊戲、以及遊戲中偶爾跳躍時播放。全部即時合成，沒有任何音檔。
  const CRITTER = {
    chick: d => {
      [0, 0.13, 0.26].forEach((t, i) => voice(d, { f0: 2300 + i * 120, f1: 3300, dur: 0.07, type: "sine", vol: 0.5, delay: t, attack: 0.004 }));
    },
    duck: d => {
      [0, 0.21].forEach(t => {
        voice(d, { f0: 520, f1: 330, dur: 0.15, type: "sawtooth", vol: 0.55, delay: t, filter: BP(1100, 1.6), attack: 0.01 });
        voice(d, { f0: 1040, f1: 660, dur: 0.1, type: "square", vol: 0.1, delay: t, filter: BP(1800, 2) });
      });
    },
    cat: d => {
      voice(d, { f0: 520, f1: 880, dur: 0.2, type: "triangle", vol: 0.5, filter: BP(1500, 1.4), attack: 0.03 });
      voice(d, { f0: 880, f1: 470, dur: 0.42, type: "triangle", vol: 0.5, delay: 0.18, filter: BP(1200, 1.4), vib: { rate: 6, depth: 10 } });
    },
    cow: d => {
      voice(d, { f0: 150, f1: 125, dur: 1.1, type: "sawtooth", vol: 0.6, filter: LP(650), attack: 0.12, vib: { rate: 5, depth: 4 } });
      voice(d, { f0: 300, f1: 250, dur: 1.0, type: "sawtooth", vol: 0.2, filter: LP(900), attack: 0.14 });
    },
    pig: d => {
      [0, 0.22].forEach(t => {
        voice(d, { f0: 230, f1: 150, dur: 0.14, type: "sawtooth", vol: 0.55, delay: t, filter: LP(750), vib: { rate: 40, depth: 10 } });
        hiss(d, { f0: 800, dur: 0.1, type: "lowpass", vol: 0.25, delay: t });
      });
    },
    frog: d => {
      [0, 1, 2, 3].forEach(i => voice(d, { f0: 330, f1: 260, dur: 0.04, type: "square", vol: 0.35, delay: i * 0.05, filter: LP(850), attack: 0.004 }));
      [0, 1, 2].forEach(i => voice(d, { f0: 480, f1: 380, dur: 0.05, type: "square", vol: 0.35, delay: 0.32 + i * 0.055, filter: LP(950), attack: 0.004 }));
    },
    rabbit: d => {
      [0, 0.12].forEach(t => voice(d, { f0: 1900, f1: 2400, dur: 0.07, type: "sine", vol: 0.35, delay: t, attack: 0.005 }));
      voice(d, { f0: 140, f1: 55, dur: 0.12, type: "sine", vol: 0.7, delay: 0.3, attack: 0.004 });
    },
    bear: d => {
      voice(d, { f0: 120, f1: 75, dur: 0.65, type: "sawtooth", vol: 0.65, filter: LP(380), attack: 0.05, vib: { rate: 26, depth: 8 } });
      hiss(d, { f0: 350, f1: 180, dur: 0.55, type: "lowpass", vol: 0.25 });
    },
    lion: d => {
      voice(d, { f0: 190, f1: 80, dur: 1.0, type: "sawtooth", vol: 0.65, filter: LP(800), attack: 0.08, vib: { rate: 30, depth: 12 } });
      voice(d, { f0: 95, f1: 45, dur: 1.0, type: "sawtooth", vol: 0.5, filter: LP(300), attack: 0.08 });
      hiss(d, { f0: 700, f1: 250, dur: 0.95, type: "bandpass", q: 0.8, vol: 0.35 });
    },
    elephant: d => {
      voice(d, { f0: 380, f1: 700, dur: 0.35, type: "sawtooth", vol: 0.5, filter: BP(1100, 1.2), attack: 0.04, vib: { rate: 8, depth: 12 } });
      voice(d, { f0: 700, f1: 480, dur: 0.5, type: "sawtooth", vol: 0.5, delay: 0.32, filter: BP(1100, 1.2), vib: { rate: 8, depth: 14 } });
      hiss(d, { f0: 1500, dur: 0.7, type: "bandpass", q: 0.8, vol: 0.14, attack: 0.05 });
    },
    monkey: d => {
      [0, 0.14, 0.28].forEach(t => voice(d, { f0: 430, f1: 560, dur: 0.11, type: "triangle", vol: 0.5, delay: t, filter: BP(900, 1) }));
      [0.5, 0.65].forEach(t => voice(d, { f0: 720, f1: 520, dur: 0.13, type: "triangle", vol: 0.5, delay: t, filter: BP(1100, 1), vib: { rate: 14, depth: 14 } }));
    },
    panda: d => {
      [0, 0.4].forEach(t => voice(d, { f0: 430, f1: 340, dur: 0.35, type: "sawtooth", vol: 0.4, delay: t, filter: BP(950, 2), attack: 0.02, vib: { rate: 30, depth: 18 } }));
    },
    koala: d => {
      voice(d, { f0: 95, f1: 60, dur: 0.55, type: "sawtooth", vol: 0.6, filter: LP(320), vib: { rate: 32, depth: 10 } });
      hiss(d, { f0: 400, dur: 0.4, type: "lowpass", vol: 0.22 });
    },
    giraffe: d => {
      voice(d, { f0: 110, f1: 95, dur: 0.8, type: "sine", vol: 0.55, attack: 0.2, vib: { rate: 4, depth: 4 } });
      hiss(d, { f0: 600, f1: 300, dur: 0.3, type: "lowpass", vol: 0.2, delay: 0.6 });
    },
    fox: d => {
      [0, 0.15].forEach(t => voice(d, { f0: 700, f1: 1300, dur: 0.09, type: "triangle", vol: 0.5, delay: t, filter: BP(1500, 1.2) }));
      voice(d, { f0: 900, f1: 1150, dur: 0.28, type: "sawtooth", vol: 0.28, delay: 0.34, filter: BP(1400, 1.5), vib: { rate: 14, depth: 25 } });
    },
    penguin: d => AMBIENT.penguin(d),
    shark: d => {
      [0, 0.12, 0.26].forEach((t, i) => voice(d, { f0: 200 + i * 20, f1: 520 + i * 40, dur: 0.09, type: "sine", vol: 0.5, delay: t, filter: BP(600, 1) }));
      hiss(d, { f0: 3000, dur: 0.06, type: "highpass", vol: 0.45, delay: 0.46, attack: 0.003 });
      voice(d, { f0: 180, f1: 70, dur: 0.12, type: "sine", vol: 0.7, delay: 0.46, attack: 0.004 });
    },
    turtle: d => {
      [0, 0.2].forEach(t => voice(d, { f0: 300, f1: 360, dur: 0.12, type: "sine", vol: 0.45, delay: t, vib: { rate: 18, depth: 12 } }));
      hiss(d, { f0: 1800, dur: 0.12, type: "highpass", vol: 0.1, delay: 0.38 });
    },
    octopus: d => {
      voice(d, { f0: 160, f1: 420, dur: 0.16, type: "sine", vol: 0.6, vib: { rate: 24, depth: 30 } });
      voice(d, { f0: 140, f1: 380, dur: 0.18, type: "sine", vol: 0.55, delay: 0.22, vib: { rate: 24, depth: 30 } });
      hiss(d, { f0: 900, dur: 0.1, type: "bandpass", q: 1, vol: 0.2, delay: 0.4 });
    },
    bee: d => {
      voice(d, { f0: 210, f1: 260, dur: 0.65, type: "sawtooth", vol: 0.32, filter: LP(1500), attack: 0.08, vib: { rate: 70, depth: 40 } });
      voice(d, { f0: 420, f1: 520, dur: 0.6, type: "square", vol: 0.08, filter: LP(1800), attack: 0.08, vib: { rate: 70, depth: 60 } });
    },
    dino: d => {
      voice(d, { f0: 420, f1: 170, dur: 0.5, type: "sawtooth", vol: 0.55, filter: LP(1200), attack: 0.03, vib: { rate: 18, depth: 40 } });
      hiss(d, { f0: 900, dur: 0.4, type: "bandpass", q: 0.8, vol: 0.2 });
    },
    dragon: d => {
      voice(d, { f0: 150, f1: 60, dur: 0.85, type: "sawtooth", vol: 0.65, filter: LP(700), attack: 0.06, vib: { rate: 22, depth: 10 } });
      hiss(d, { f0: 400, f1: 1800, dur: 0.6, type: "bandpass", q: 0.9, vol: 0.45, delay: 0.15, attack: 0.1 });
    },
    unicorn: d => {
      voice(d, { f0: 500, f1: 1100, dur: 0.25, type: "sawtooth", vol: 0.36, filter: BP(1500, 1.5), vib: { rate: 12, depth: 30 } });
      voice(d, { f0: 1100, f1: 520, dur: 0.5, type: "sawtooth", vol: 0.36, delay: 0.22, filter: BP(1400, 1.5), vib: { rate: 14, depth: 30 } });
      hiss(d, { f0: 2500, dur: 0.5, type: "bandpass", q: 0.8, vol: 0.1, delay: 0.1 });
    },

    // ===== 人物角色音效 =====
    astronaut: d => {
      // 無線電「嗶—嗶」加一點靜電雜訊
      hiss(d, { f0: 2400, dur: 0.1, type: "bandpass", q: 1, vol: 0.2, attack: 0.005 });
      voice(d, { f0: 1250, dur: 0.09, type: "sine", vol: 0.45, delay: 0.1, attack: 0.004 });
      voice(d, { f0: 1250, dur: 0.09, type: "sine", vol: 0.45, delay: 0.24, attack: 0.004 });
      voice(d, { f0: 880, dur: 0.16, type: "sine", vol: 0.4, delay: 0.4, attack: 0.004 });
      hiss(d, { f0: 3000, dur: 0.14, type: "bandpass", q: 1, vol: 0.18, delay: 0.58, attack: 0.005 });
    },
    chef: d => {
      // 櫃台叮叮鈴 + 煎鍋滋滋聲
      [0, 0.2].forEach(t => {
        voice(d, { f0: 2350, dur: 0.35, type: "triangle", vol: 0.4, delay: t, attack: 0.003 });
        voice(d, { f0: 3520, dur: 0.2, type: "sine", vol: 0.14, delay: t, attack: 0.003 });
      });
      hiss(d, { f0: 5000, f1: 3500, dur: 0.5, type: "highpass", vol: 0.25, delay: 0.35, attack: 0.05 });
    },
    diver: d => {
      // 調節器呼吸聲 + 咕嚕咕嚕的氣泡
      hiss(d, { f0: 1200, f1: 700, dur: 0.3, type: "bandpass", q: 0.9, vol: 0.3, attack: 0.08 });
      [0.36, 0.46, 0.55, 0.66, 0.74].forEach((t, i) => {
        voice(d, { f0: 380 + i * 90, f1: 700 + i * 140, dur: 0.07, type: "sine", vol: 0.45, delay: t, attack: 0.004 });
      });
    },
    doctor: d => {
      // 心電圖監測器「嗶、嗶、嗶」，最後一聲拉長
      [0, 0.22, 0.44].forEach(t => voice(d, { f0: 1050, dur: 0.1, type: "sine", vol: 0.45, delay: t, attack: 0.004 }));
      voice(d, { f0: 1050, dur: 0.45, type: "sine", vol: 0.35, delay: 0.7, attack: 0.004 });
    },
    farmer: d => {
      // 鄉村風的「呦呼～」約德爾式拉音
      voice(d, { f0: 280, f1: 560, dur: 0.18, type: "sawtooth", vol: 0.45, filter: BP(1000, 1.2), attack: 0.03 });
      voice(d, { f0: 720, f1: 420, dur: 0.14, type: "sawtooth", vol: 0.4, delay: 0.17, filter: BP(1200, 1.2) });
      voice(d, { f0: 480, f1: 900, dur: 0.3, type: "sawtooth", vol: 0.4, delay: 0.32, filter: BP(1300, 1.2), vib: { rate: 10, depth: 30 } });
    },
    firefighter: d => {
      // 消防車警笛「嗚—嗚」加警鈴
      voice(d, { f0: 600, f1: 950, dur: 0.38, type: "sawtooth", vol: 0.32, filter: LP(1800), attack: 0.05 });
      voice(d, { f0: 950, f1: 600, dur: 0.38, type: "sawtooth", vol: 0.32, delay: 0.38, filter: LP(1800), attack: 0.03 });
      [0.8, 0.96].forEach(t => voice(d, { f0: 1700, dur: 0.14, type: "triangle", vol: 0.35, delay: t, attack: 0.003 }));
    },
    king: d => {
      // 號角小番「噠噠—噠～」
      honk(d, [392], 0.14, { vol: 0.22, lp: 2200 });
      honk(d, [392], 0.14, { vol: 0.22, lp: 2200, delay: 0.17 });
      honk(d, [523], 0.2, { vol: 0.24, lp: 2400, delay: 0.34 });
      honk(d, [659, 784], 0.55, { vol: 0.22, lp: 2600, delay: 0.56, rel: 0.15 });
    },
    knight: d => {
      // 拔劍鏗鏘 + 盔甲碰撞
      hiss(d, { f0: 2500, f1: 7000, dur: 0.22, type: "highpass", vol: 0.3, attack: 0.04 });
      [1850, 2790, 3980].forEach((f, i) => voice(d, { f0: f, dur: 0.5 - i * 0.1, type: "triangle", vol: 0.3 - i * 0.05, delay: 0.2, attack: 0.002 }));
      voice(d, { f0: 180, f1: 90, dur: 0.1, type: "sine", vol: 0.6, delay: 0.5, attack: 0.003 });
      hiss(d, { f0: 2200, f1: 1000, dur: 0.08, type: "bandpass", q: 1.5, vol: 0.4, delay: 0.5, attack: 0.002 });
    },
    magician: d => {
      // 魔術閃亮音階 + 咻
      hiss(d, { f0: 500, f1: 2400, dur: 0.3, type: "bandpass", q: 0.9, vol: 0.28, attack: 0.08 });
      [1319, 1568, 1976, 2349, 2637, 3136].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.18, type: "triangle", vol: 0.32, delay: 0.25 + i * 0.07, attack: 0.003 });
      });
    },
    ninja: d => {
      // 咻咻兩下飛鏢破風，最後釘在木頭上
      hiss(d, { f0: 3500, f1: 900, dur: 0.16, type: "bandpass", q: 1.1, vol: 0.5, attack: 0.02 });
      hiss(d, { f0: 3800, f1: 1000, dur: 0.16, type: "bandpass", q: 1.1, vol: 0.5, delay: 0.2, attack: 0.02 });
      voice(d, { f0: 420, f1: 180, dur: 0.07, type: "triangle", vol: 0.6, delay: 0.38, attack: 0.002 });
      voice(d, { f0: 2100, f1: 1700, dur: 0.12, type: "sine", vol: 0.18, delay: 0.39, attack: 0.002, vib: { rate: 40, depth: 40 } });
    },
    pirate: d => {
      // 海盜低吼「啊～哈！」
      voice(d, { f0: 230, f1: 150, dur: 0.55, type: "sawtooth", vol: 0.6, filter: BP(520, 1.2), attack: 0.06, vib: { rate: 22, depth: 10 } });
      hiss(d, { f0: 500, f1: 250, dur: 0.5, type: "lowpass", vol: 0.18 });
      voice(d, { f0: 300, f1: 230, dur: 0.18, type: "sawtooth", vol: 0.5, delay: 0.62, filter: BP(700, 1.2), attack: 0.01 });
    },
    police: d => {
      // 哨音「嗶～嗶！」
      voice(d, { f0: 2750, dur: 0.3, type: "sine", vol: 0.38, attack: 0.01, vib: { rate: 32, depth: 90 } });
      voice(d, { f0: 2900, dur: 0.4, type: "sine", vol: 0.38, delay: 0.38, attack: 0.01, vib: { rate: 32, depth: 90 } });
      hiss(d, { f0: 3200, dur: 0.6, type: "bandpass", q: 2, vol: 0.06, attack: 0.02 });
    },
    princess: d => {
      // 叮叮噹噹的魔法鈴音
      [1568, 1976, 2349, 3136].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.3, type: "triangle", vol: 0.34, delay: i * 0.1, attack: 0.003 });
        voice(d, { f0: f * 2, dur: 0.18, type: "sine", vol: 0.1, delay: i * 0.1, attack: 0.003 });
      });
    },
    rockstar: d => {
      // 電吉他強力和弦 + 銅鈸
      [82, 123, 165].forEach(f => voice(d, { f0: f * 1.06, f1: f, dur: 0.7, type: "sawtooth", vol: 0.3, filter: LP(1500, 1.2), attack: 0.005 }));
      voice(d, { f0: 165, dur: 0.7, type: "square", vol: 0.1, filter: LP(1100), attack: 0.005 });
      hiss(d, { f0: 6500, f1: 5000, dur: 0.7, type: "highpass", vol: 0.28, delay: 0.02, attack: 0.004 });
    },
    skater: d => {
      // 滑板 ollie：板子「叩」一聲、輪子滾動、落地「喀」
      voice(d, { f0: 260, f1: 110, dur: 0.07, type: "triangle", vol: 0.6, attack: 0.002 });
      hiss(d, { f0: 600, f1: 1400, dur: 0.3, type: "bandpass", q: 0.8, vol: 0.3, delay: 0.06, attack: 0.05 });
      voice(d, { f0: 300, f1: 120, dur: 0.08, type: "triangle", vol: 0.65, delay: 0.4, attack: 0.002 });
      hiss(d, { f0: 1800, f1: 800, dur: 0.06, type: "bandpass", q: 1.2, vol: 0.35, delay: 0.4, attack: 0.002 });
    },
    wizard: d => {
      // 施法：低沉嗡鳴往上爬升，再炸開成閃亮星光
      voice(d, { f0: 220, f1: 1100, dur: 0.55, type: "sawtooth", vol: 0.28, filter: LP(1600), attack: 0.1, vib: { rate: 14, depth: 25 } });
      hiss(d, { f0: 600, f1: 3000, dur: 0.5, type: "bandpass", q: 1, vol: 0.2, attack: 0.15 });
      [2093, 2637, 3136, 3951].forEach((f, i) => voice(d, { f0: f, dur: 0.16, type: "sine", vol: 0.3, delay: 0.55 + i * 0.06, attack: 0.003 }));
    },

    // ===== 美食角色音效 =====
    bubbletea: d => {
      // 吸管「啾～」大口吸，珍珠咕嚕嚕滾進來
      hiss(d, { f0: 700, f1: 1700, dur: 0.4, type: "bandpass", q: 1.4, vol: 0.4, attack: 0.05 });
      voice(d, { f0: 500, f1: 900, dur: 0.38, type: "sine", vol: 0.12, attack: 0.05 });
      [0.45, 0.54, 0.62, 0.73].forEach((t, i) => {
        voice(d, { f0: 300 + i * 40, f1: 620 + i * 60, dur: 0.06, type: "sine", vol: 0.5, delay: t, attack: 0.003 });
      });
    },
    burger: d => {
      // 煎肉排滋滋，然後咬下去「喀滋」
      hiss(d, { f0: 5200, f1: 3800, dur: 0.45, type: "highpass", vol: 0.28, attack: 0.04 });
      [0.5, 0.64].forEach(t => {
        hiss(d, { f0: 2400, f1: 900, dur: 0.07, type: "bandpass", q: 1.2, vol: 0.55, delay: t, attack: 0.002 });
        voice(d, { f0: 190, f1: 100, dur: 0.08, type: "sine", vol: 0.5, delay: t, attack: 0.003 });
      });
      voice(d, { f0: 260, f1: 380, dur: 0.18, type: "sine", vol: 0.3, delay: 0.82, attack: 0.02, vib: { rate: 8, depth: 12 } });
    },
    icecream: d => {
      // 冰淇淋車叮叮噹的小旋律
      [784, 659, 784, 1047].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.17, type: "triangle", vol: 0.38, delay: i * 0.16, attack: 0.004 });
        voice(d, { f0: f * 2, dur: 0.1, type: "sine", vol: 0.1, delay: i * 0.16, attack: 0.004 });
      });
    },
    sushi: d => {
      // 菜刀切魚「叩、叩」，再輕拍一下飯糰
      [0, 0.17].forEach(t => {
        voice(d, { f0: 420, f1: 190, dur: 0.07, type: "triangle", vol: 0.6, delay: t, attack: 0.002 });
        hiss(d, { f0: 2600, f1: 1200, dur: 0.05, type: "bandpass", q: 1.3, vol: 0.4, delay: t, attack: 0.002 });
      });
      voice(d, { f0: 300, f1: 140, dur: 0.1, type: "sine", vol: 0.5, delay: 0.42, attack: 0.004 });
      hiss(d, { f0: 900, dur: 0.08, type: "lowpass", vol: 0.25, delay: 0.42, attack: 0.004 });
      voice(d, { f0: 1760, dur: 0.3, type: "sine", vol: 0.16, delay: 0.55, attack: 0.003 });
    },
    xiaolongbao: d => {
      // 蒸籠冒煙「嘶～」、掀蓋「喀」、湯汁 Q 彈一下
      hiss(d, { f0: 2500, f1: 5200, dur: 0.5, type: "highpass", vol: 0.3, attack: 0.1 });
      voice(d, { f0: 720, f1: 400, dur: 0.07, type: "triangle", vol: 0.5, delay: 0.5, attack: 0.002 });
      voice(d, { f0: 380, f1: 140, dur: 0.16, type: "sine", vol: 0.55, delay: 0.62, attack: 0.005, vib: { rate: 22, depth: 25 } });
      voice(d, { f0: 520, f1: 780, dur: 0.1, type: "sine", vol: 0.3, delay: 0.8, attack: 0.005 });
    },

    // ===== 植物角色音效 =====
    cactus: d => {
      // 被刺到的 Q 彈「啵～咿」加幾聲細刺聲
      voice(d, { f0: 180, f1: 520, dur: 0.22, type: "sine", vol: 0.6, attack: 0.01, vib: { rate: 16, depth: 30 } });
      [0.28, 0.36, 0.43, 0.52].forEach(t => hiss(d, { f0: 4200, dur: 0.02, type: "highpass", vol: 0.4, delay: t, attack: 0.002 }));
      voice(d, { f0: 900, f1: 1300, dur: 0.12, type: "triangle", vol: 0.3, delay: 0.55, attack: 0.01 });
    },
    mushroom: d => {
      // 蘑菇冒出來「啵噗」，孢子噗噗飄散
      voice(d, { f0: 200, f1: 700, dur: 0.1, type: "sine", vol: 0.6, attack: 0.004 });
      voice(d, { f0: 260, f1: 900, dur: 0.12, type: "sine", vol: 0.55, delay: 0.16, attack: 0.004 });
      hiss(d, { f0: 1800, f1: 700, dur: 0.3, type: "bandpass", q: 0.8, vol: 0.2, delay: 0.3, attack: 0.04 });
      [0.5, 0.6, 0.72].forEach((t, i) => voice(d, { f0: 600 + i * 120, f1: 300, dur: 0.06, type: "sine", vol: 0.25, delay: t, attack: 0.003 }));
    },
    sakura: d => {
      // 微風吹落花瓣，加上古箏般的五聲音階輕撥
      hiss(d, { f0: 500, f1: 1800, dur: 0.5, type: "bandpass", q: 0.7, vol: 0.18, attack: 0.15 });
      [659, 784, 988, 1319, 988].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.3, type: "triangle", vol: 0.34, delay: 0.1 + i * 0.12, attack: 0.003, filter: LP(2600) });
      });
    },
    sunflower: d => {
      // 葉子沙沙，然後開朗的木琴音階往上
      hiss(d, { f0: 3000, f1: 2000, dur: 0.18, type: "bandpass", q: 0.8, vol: 0.2, attack: 0.03 });
      [523, 659, 784, 1047].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.14, type: "sine", vol: 0.5, delay: 0.15 + i * 0.1, attack: 0.003 });
        voice(d, { f0: f * 3, dur: 0.05, type: "sine", vol: 0.12, delay: 0.15 + i * 0.1, attack: 0.002 });
      });
    },
    xmastree: d => {
      // 雪橇鈴鐺 + 《Jingle Bells》開頭「叮叮叮」
      [0, 0.03, 0.07, 0.11, 0.16].forEach((t, i) => voice(d, { f0: 2600 + (i % 3) * 450, dur: 0.2, type: "triangle", vol: 0.2, delay: t, attack: 0.003 }));
      [0.3, 0.5, 0.7].forEach(t => {
        voice(d, { f0: 659, dur: 0.14, type: "triangle", vol: 0.4, delay: t, attack: 0.004 });
        voice(d, { f0: 3100, dur: 0.12, type: "triangle", vol: 0.14, delay: t, attack: 0.003 });
      });
    },

    // ===== 載具角色音效 =====
    balloon: d => {
      // 瓦斯噴火「呼～」加氣球橡膠摩擦吱吱聲
      hiss(d, { f0: 300, f1: 1400, dur: 0.6, type: "bandpass", q: 0.7, vol: 0.5, attack: 0.1 });
      hiss(d, { f0: 200, f1: 500, dur: 0.6, type: "lowpass", vol: 0.4, attack: 0.1 });
      voice(d, { f0: 900, f1: 1400, dur: 0.14, type: "sine", vol: 0.25, delay: 0.7, vib: { rate: 40, depth: 80 } });
      voice(d, { f0: 1300, f1: 800, dur: 0.14, type: "sine", vol: 0.25, delay: 0.86, vib: { rate: 40, depth: 80 } });
    },
    bus: d => {
      // 公車喇叭、氣動煞車洩氣、「叮咚」下車鈴
      honk(d, [290, 365], 0.4, { vol: 0.26, lp: 1300, attack: 0.025, rel: 0.1 });
      hiss(d, { f0: 5000, f1: 3000, dur: 0.4, type: "highpass", vol: 0.3, delay: 0.5, attack: 0.02 });
      voice(d, { f0: 1175, dur: 0.18, type: "triangle", vol: 0.35, delay: 0.95, attack: 0.004 });
      voice(d, { f0: 880, dur: 0.3, type: "triangle", vol: 0.35, delay: 1.12, attack: 0.004 });
    },
    rocket: d => {
      // 倒數嗶嗶嗶，點火轟隆升空
      [0, 0.22, 0.44].forEach(t => voice(d, { f0: 1000, dur: 0.1, type: "sine", vol: 0.4, delay: t, attack: 0.004 }));
      voice(d, { f0: 1500, dur: 0.3, type: "sine", vol: 0.4, delay: 0.66, attack: 0.004 });
      hiss(d, { f0: 200, f1: 900, dur: 1.2, type: "lowpass", vol: 0.8, delay: 0.7, attack: 0.15 });
      hiss(d, { f0: 1500, f1: 4000, dur: 1.0, type: "bandpass", q: 0.6, vol: 0.3, delay: 0.8, attack: 0.2 });
      voice(d, { f0: 60, f1: 120, dur: 1.1, type: "sine", vol: 0.8, delay: 0.7, attack: 0.1 });
    },
    submarine: d => {
      // 聲納「嘟～」迴響兩次 + 氣泡
      [0, 0.45].forEach((t, i) => {
        voice(d, { f0: 1250, dur: 0.5 - i * 0.12, type: "sine", vol: 0.5 - i * 0.2, delay: t, attack: 0.01 });
        voice(d, { f0: 1250, dur: 0.15, type: "sine", vol: 0.12, delay: t + 0.1, attack: 0.01 });
      });
      [0.9, 0.99, 1.07].forEach((t, i) => voice(d, { f0: 350 + i * 80, f1: 700 + i * 100, dur: 0.07, type: "sine", vol: 0.4, delay: t, attack: 0.004 }));
    },

    // ===== 運動角色音效 =====
    basketball: d => {
      // 拍球「咚、咚、咚」，投籃進網「唰」
      [0, 0.2, 0.4].forEach(t => {
        voice(d, { f0: 170, f1: 70, dur: 0.12, type: "sine", vol: 0.8, delay: t, attack: 0.003 });
        hiss(d, { f0: 500, dur: 0.05, type: "lowpass", vol: 0.25, delay: t, attack: 0.002 });
      });
      hiss(d, { f0: 3500, f1: 6000, dur: 0.25, type: "highpass", vol: 0.35, delay: 0.7, attack: 0.04 });
      voice(d, { f0: 190, f1: 80, dur: 0.1, type: "sine", vol: 0.6, delay: 0.98, attack: 0.003 });
    },
    soccer: d => {
      // 大腳一踢「碰」、裁判哨音、觀眾歡呼
      voice(d, { f0: 150, f1: 55, dur: 0.14, type: "sine", vol: 0.85, attack: 0.003 });
      hiss(d, { f0: 1200, f1: 400, dur: 0.1, type: "bandpass", q: 0.8, vol: 0.35, attack: 0.003 });
      voice(d, { f0: 2850, dur: 0.22, type: "sine", vol: 0.32, delay: 0.35, attack: 0.01, vib: { rate: 34, depth: 90 } });
      hiss(d, { f0: 900, f1: 1500, dur: 0.6, type: "bandpass", q: 0.5, vol: 0.28, delay: 0.62, attack: 0.15 });
    },

    // ===== 奇幻角色音效（龍與獨角獸已有叫聲） =====
    angel: d => {
      // 天使合唱般的柔和和弦 + 豎琴滑音
      [523, 659, 784].forEach(f => voice(d, { f0: f, dur: 0.9, type: "sine", vol: 0.26, attack: 0.18, vib: { rate: 5, depth: 4 } }));
      [1047, 1319, 1568, 2093].forEach((f, i) => voice(d, { f0: f, dur: 0.3, type: "triangle", vol: 0.22, delay: 0.3 + i * 0.09, attack: 0.003 }));
    },
    elf: d => {
      // 森林精靈的輕巧笛聲「嘟嚕嚕～」+ 樹葉沙沙
      hiss(d, { f0: 3200, f1: 2200, dur: 0.18, type: "bandpass", q: 0.8, vol: 0.15, attack: 0.03 });
      [784, 988, 1175, 988, 1319].forEach((f, i) => voice(d, { f0: f, dur: 0.14, type: "sine", vol: 0.42, delay: 0.1 + i * 0.11, attack: 0.02, vib: { rate: 8, depth: 8 } }));
    },
    ghost: d => {
      // 幽幽的「嗚～」下滑音，帶顫抖
      voice(d, { f0: 520, f1: 260, dur: 0.9, type: "sine", vol: 0.5, attack: 0.15, vib: { rate: 6, depth: 24 } });
      voice(d, { f0: 780, f1: 390, dur: 0.9, type: "sine", vol: 0.18, attack: 0.2, vib: { rate: 6.5, depth: 20 } });
      hiss(d, { f0: 1500, f1: 600, dur: 0.8, type: "bandpass", q: 1.2, vol: 0.12, attack: 0.2 });
    },
    golem: d => {
      // 石頭巨人沉重的腳步「轟、轟」+ 碎石摩擦
      [0, 0.4].forEach((t, i) => {
        voice(d, { f0: 90 - i * 10, f1: 40, dur: 0.3, type: "sine", vol: 0.9, delay: t, attack: 0.004 });
        hiss(d, { f0: 700, f1: 200, dur: 0.25, type: "lowpass", vol: 0.5, delay: t, attack: 0.004 });
      });
      hiss(d, { f0: 2200, f1: 900, dur: 0.3, type: "bandpass", q: 1.2, vol: 0.3, delay: 0.8, attack: 0.03 });
      voice(d, { f0: 100, f1: 70, dur: 0.5, type: "sawtooth", vol: 0.4, delay: 0.8, filter: LP(260), vib: { rate: 20, depth: 6 } });
    },
    mermaid: d => {
      // 空靈歌聲上行 + 水泡
      voice(d, { f0: 784, f1: 988, dur: 0.4, type: "sine", vol: 0.4, attack: 0.08, vib: { rate: 6, depth: 14 } });
      voice(d, { f0: 988, f1: 1319, dur: 0.5, type: "sine", vol: 0.4, delay: 0.38, attack: 0.05, vib: { rate: 6, depth: 14 } });
      [0.85, 0.94, 1.03].forEach((t, i) => voice(d, { f0: 450 + i * 90, f1: 800 + i * 110, dur: 0.07, type: "sine", vol: 0.35, delay: t, attack: 0.004 }));
    },
    pumpkin: d => {
      // 南瓜燈的陰森笑聲「嘿、嘿、嘿」+ 吱嘎聲
      [0, 0.17, 0.34].forEach((t, i) => voice(d, { f0: 300 - i * 25, f1: 200 - i * 20, dur: 0.12, type: "sawtooth", vol: 0.45, delay: t, filter: BP(650, 1.4), attack: 0.01 }));
      voice(d, { f0: 600, f1: 900, dur: 0.3, type: "sawtooth", vol: 0.18, delay: 0.55, filter: BP(1100, 3), vib: { rate: 30, depth: 60 } });
    },
    skeleton: d => {
      // 骨頭喀啦喀啦 + 下巴打顫
      [0, 0.07, 0.15, 0.21, 0.3, 0.37, 0.43].forEach((t, i) => {
        voice(d, { f0: 700 + (i % 3) * 220, f1: 380, dur: 0.04, type: "triangle", vol: 0.5, delay: t, attack: 0.001 });
        hiss(d, { f0: 3200, dur: 0.02, type: "highpass", vol: 0.3, delay: t, attack: 0.001 });
      });
      voice(d, { f0: 160, f1: 90, dur: 0.12, type: "sine", vol: 0.5, delay: 0.55, attack: 0.003 });
    },
    snowman: d => {
      // 踩雪「嘎吱嘎吱」+ 小鈴鐺
      [0, 0.22].forEach(t => {
        hiss(d, { f0: 3800, f1: 2400, dur: 0.14, type: "bandpass", q: 1.5, vol: 0.45, delay: t, attack: 0.01 });
        hiss(d, { f0: 1200, f1: 700, dur: 0.1, type: "bandpass", q: 1, vol: 0.2, delay: t + 0.03, attack: 0.01 });
      });
      [0.5, 0.58, 0.68].forEach((t, i) => voice(d, { f0: 2400 + (i % 2) * 500, dur: 0.18, type: "triangle", vol: 0.28, delay: t, attack: 0.003 }));
    },
    vampire: d => {
      // 蝙蝠振翅 + 低沉的「呵呵呵」
      [0, 0.06, 0.12, 0.18].forEach(t => hiss(d, { f0: 500, f1: 250, dur: 0.05, type: "lowpass", vol: 0.4, delay: t, attack: 0.004 }));
      voice(d, { f0: 150, f1: 120, dur: 0.18, type: "sawtooth", vol: 0.5, delay: 0.3, filter: LP(480), attack: 0.02, vib: { rate: 18, depth: 6 } });
      voice(d, { f0: 140, f1: 105, dur: 0.18, type: "sawtooth", vol: 0.5, delay: 0.52, filter: LP(450), attack: 0.02, vib: { rate: 18, depth: 6 } });
      voice(d, { f0: 130, f1: 80, dur: 0.4, type: "sawtooth", vol: 0.5, delay: 0.74, filter: LP(420), attack: 0.02, vib: { rate: 18, depth: 6 } });
    },
    zombie: d => {
      // 殭屍呻吟「呃啊～」+ 拖著腳步的沙沙聲
      voice(d, { f0: 140, f1: 90, dur: 0.8, type: "sawtooth", vol: 0.6, filter: BP(380, 1.5), attack: 0.1, vib: { rate: 7, depth: 14 } });
      voice(d, { f0: 280, f1: 180, dur: 0.7, type: "sawtooth", vol: 0.18, filter: BP(700, 2), attack: 0.1, vib: { rate: 7, depth: 20 } });
      hiss(d, { f0: 700, f1: 300, dur: 0.5, type: "bandpass", q: 0.8, vol: 0.18, delay: 0.55, attack: 0.1 });
    },

    // ===== 科幻角色音效 =====
    alien: d => {
      // 外星語：怪異的滑音加顫音，像飛碟起飛
      voice(d, { f0: 400, f1: 1500, dur: 0.3, type: "sine", vol: 0.45, attack: 0.02, vib: { rate: 30, depth: 120 } });
      voice(d, { f0: 1300, f1: 300, dur: 0.35, type: "sine", vol: 0.4, delay: 0.28, attack: 0.02, vib: { rate: 25, depth: 100 } });
      voice(d, { f0: 600, f1: 2000, dur: 0.25, type: "triangle", vol: 0.3, delay: 0.62, attack: 0.02, vib: { rate: 40, depth: 150 } });
    },
    mecha: d => {
      // 機甲啟動：伺服馬達上升 + 金屬「鏘」+ 能量充飽
      voice(d, { f0: 90, f1: 420, dur: 0.45, type: "sawtooth", vol: 0.32, filter: LP(1400), attack: 0.05, vib: { rate: 40, depth: 10 } });
      hiss(d, { f0: 800, f1: 3500, dur: 0.4, type: "bandpass", q: 1, vol: 0.2, attack: 0.1 });
      [1450, 2200, 3300].forEach((f, i) => voice(d, { f0: f, dur: 0.35 - i * 0.07, type: "triangle", vol: 0.3 - i * 0.05, delay: 0.45, attack: 0.002 }));
      voice(d, { f0: 120, f1: 60, dur: 0.15, type: "sine", vol: 0.6, delay: 0.45, attack: 0.003 });
      voice(d, { f0: 700, f1: 1400, dur: 0.2, type: "square", vol: 0.14, delay: 0.85, filter: LP(2200) });
    },
    robot: d => {
      // 機器人嗶嗶啵啵的電子語音
      [[900, 1400], [1400, 800], [700, 1100], [1100, 1100], [1600, 600]].forEach(([a, b], i) => {
        voice(d, { f0: a, f1: b, dur: 0.07, type: "square", vol: 0.2, delay: i * 0.1, filter: LP(2400), attack: 0.004 });
      });
      voice(d, { f0: 300, f1: 300, dur: 0.12, type: "sawtooth", vol: 0.2, delay: 0.55, filter: BP(900, 3), vib: { rate: 60, depth: 40 } });
    }
  };

  // 角色的叫聲／專屬音效（動物叫聲，以及人物、美食、植物、載具、運動、奇幻、科幻的特色音效）；沒有登記的角色則不發聲。volume 0~1。
  function critter(id, volume = 1) {
    if (!enabled || !CRITTER[id]) {
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      const bus = context.createGain();
      bus.gain.value = Math.max(0.2, Math.min(1, volume)) * 0.22;
      bus.connect(audioOutput(context, "sfx"));
      CRITTER[id](bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, 2400);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
  }

  // 即將撞上的警告音：比一般環境音大聲，volume 0~1。
  // 平交道警示聲（音量隨離鐵道的距離變化）。
  function crossing(volume = 1) {
    if (!enabled) {
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      const bus = context.createGain();
      bus.gain.value = Math.max(0.1, Math.min(1, volume)) * 0.32;
      bus.connect(audioOutput(context, "sfx"));
      AMBIENT.crossing(bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, 1500);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
  }

  function warn(kind, volume = 1) {
    if (!enabled || !AMBIENT[kind]) {
      return;
    }
    try {
      const context = getAudioContext();
      if (!context) {
        return;
      }
      const bus = context.createGain();
      bus.gain.value = Math.max(0.4, Math.min(1, volume)) * 0.42;
      bus.connect(audioOutput(context, "sfx"));
      AMBIENT[kind](bus);
      window.setTimeout(() => {
        try { bus.disconnect(); } catch { /* 已斷開 */ }
      }, 2600);
    } catch {
      // 音訊失敗時不影響遊戲。
    }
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
      bus.connect(audioOutput(context, "sfx"));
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

  // 掉進水裡的「撲通」：先是身體砸進水面的低沉「撲」，緊接著氣泡竄上來的「通」，
  // 再加上水花四濺的嘶聲、幾顆水滴落回水面，最後冒幾個小氣泡。
  function splash(d, delay = 0) {
    // 撞擊水面的一瞬間（啪）
    hiss(d, { f0: 2400, f1: 300, dur: 0.22, type: "lowpass", q: 0.7, vol: 0.9, delay, attack: 0.003 });
    // 撲：低沉的下沉聲
    voice(d, { f0: 260, f1: 62, dur: 0.3, type: "sine", vol: 1, delay, attack: 0.004 });
    voice(d, { f0: 130, f1: 48, dur: 0.38, type: "sine", vol: 0.7, delay, attack: 0.006 });
    // 通：水被擠開、氣泡往上竄
    voice(d, { f0: 150, f1: 440, dur: 0.16, type: "sine", vol: 0.75, delay: delay + 0.1, attack: 0.008 });
    voice(d, { f0: 230, f1: 620, dur: 0.1, type: "sine", vol: 0.4, delay: delay + 0.15, attack: 0.006 });
    // 水花四濺
    hiss(d, { f0: 2800, f1: 900, dur: 0.5, type: "bandpass", q: 0.7, vol: 0.55, delay: delay + 0.03, attack: 0.02 });
    hiss(d, { f0: 5200, f1: 2500, dur: 0.3, type: "highpass", vol: 0.18, delay: delay + 0.05, attack: 0.01 });
    // 水滴落回水面
    [0.32, 0.43, 0.5, 0.63, 0.74].forEach((t, i) => {
      voice(d, { f0: 1500 - i * 130, f1: 700 - i * 40, dur: 0.05, type: "sine", vol: 0.22, delay: delay + t, attack: 0.002 });
    });
    // 咕嚕咕嚕的小氣泡
    [0.52, 0.66, 0.82].forEach((t, i) => {
      voice(d, { f0: 280 + i * 60, f1: 620 + i * 90, dur: 0.09, type: "sine", vol: 0.32, delay: delay + t, attack: 0.005 });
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
      honk(d, [420, 525], 0.3, { vol: 0.3 });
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

  // ===== 跳躍腳步聲：依腳下的地面（草地、沙地、雪地、柏油……）發出不同的聲音 =====
  const jit = () => 0.88 + Math.random() * 0.24;
  const STEP = {
    grass: d => {
      hiss(d, { f0: 1100 * jit(), f1: 600, dur: 0.08, type: "bandpass", q: 0.7, vol: 0.55, attack: 0.004 });
      voice(d, { f0: 140, f1: 85, dur: 0.07, type: "sine", vol: 0.5, attack: 0.003 });
    },
    garden: d => {
      hiss(d, { f0: 1400 * jit(), f1: 800, dur: 0.07, type: "bandpass", q: 0.8, vol: 0.45, attack: 0.004 });
      voice(d, { f0: 190, f1: 110, dur: 0.06, type: "sine", vol: 0.4, attack: 0.003 });
    },
    leaves: d => {
      hiss(d, { f0: 3000 * jit(), f1: 1800, dur: 0.1, type: "bandpass", q: 0.7, vol: 0.5, attack: 0.004 });
      voice(d, { f0: 150, f1: 90, dur: 0.06, type: "sine", vol: 0.4, attack: 0.003 });
    },
    sand: d => {
      hiss(d, { f0: 2400 * jit(), f1: 1200, dur: 0.11, type: "bandpass", q: 0.6, vol: 0.55, attack: 0.006 });
      voice(d, { f0: 120, f1: 80, dur: 0.06, type: "sine", vol: 0.3, attack: 0.003 });
    },
    snow: d => {
      hiss(d, { f0: 3600 * jit(), f1: 2200, dur: 0.1, type: "bandpass", q: 1.4, vol: 0.5, attack: 0.004 });
      hiss(d, { f0: 1100, f1: 700, dur: 0.07, type: "bandpass", q: 1, vol: 0.25, delay: 0.02, attack: 0.004 });
    },
    pave: d => {
      voice(d, { f0: 520 * jit(), f1: 280, dur: 0.04, type: "triangle", vol: 0.55, attack: 0.001 });
      hiss(d, { f0: 3200, f1: 1800, dur: 0.03, type: "bandpass", q: 1.4, vol: 0.3, attack: 0.001 });
    },
    road: d => {
      voice(d, { f0: 330 * jit(), f1: 180, dur: 0.05, type: "triangle", vol: 0.5, attack: 0.002 });
      hiss(d, { f0: 1500, f1: 700, dur: 0.05, type: "lowpass", vol: 0.3, attack: 0.002 });
    },
    rail: d => {
      voice(d, { f0: 1200 * jit(), f1: 900, dur: 0.06, type: "triangle", vol: 0.3, attack: 0.001 });
      hiss(d, { f0: 2600, f1: 1400, dur: 0.06, type: "bandpass", q: 1.2, vol: 0.45, attack: 0.002 });
      voice(d, { f0: 200, f1: 110, dur: 0.05, type: "sine", vol: 0.35, attack: 0.002 });
    },
    gravel: d => {
      [0, 0.025, 0.05].forEach(t => hiss(d, { f0: 2800 * jit(), f1: 1500, dur: 0.03, type: "bandpass", q: 1.2, vol: 0.45, delay: t, attack: 0.002 }));
      voice(d, { f0: 130, f1: 80, dur: 0.06, type: "sine", vol: 0.35, attack: 0.003 });
    },
    mud: d => {
      voice(d, { f0: 200 * jit(), f1: 90, dur: 0.1, type: "sine", vol: 0.5, attack: 0.004, vib: { rate: 25, depth: 20 } });
      hiss(d, { f0: 700, f1: 350, dur: 0.1, type: "lowpass", vol: 0.35, attack: 0.004 });
    }
  };

  // 往前／左右跳一步：一聲輕快的「噗」加上腳下材質的聲音。
  function hop(surface) {
    const j = jit();
    fx(d => {
      voice(d, { f0: 400 * j, f1: 620 * j, dur: 0.07, type: "sine", vol: 0.26, attack: 0.004 });
      (STEP[surface] || STEP.grass)(d);
    }, 0.2, 900);
  }

  // 分數里程碑：每 10 分輕輕「叮叮」，每 50 分三連音，每 100 分小號角。
  function milestone(score) {
    if (score > 0 && score % 100 === 0) {
      fx(d => {
        [523, 659, 784, 1047].forEach((f, i) => {
          voice(d, { f0: f, dur: 0.2, type: "triangle", vol: 0.5, delay: i * 0.1, attack: 0.004 });
          voice(d, { f0: f * 2, dur: 0.14, type: "sine", vol: 0.14, delay: i * 0.1, attack: 0.004 });
        });
        voice(d, { f0: 1047, dur: 0.5, type: "triangle", vol: 0.45, delay: 0.42, attack: 0.004 });
        [0.45, 0.52, 0.6].forEach((t, i) => voice(d, { f0: 2093 + i * 400, dur: 0.18, type: "sine", vol: 0.2, delay: t, attack: 0.003 }));
      }, 0.3, 1400);
    } else if (score > 0 && score % 50 === 0) {
      fx(d => {
        [659, 784, 1047].forEach((f, i) => voice(d, { f0: f, dur: 0.14, type: "triangle", vol: 0.5, delay: i * 0.08, attack: 0.004 }));
      }, 0.26, 900);
    } else if (score > 0 && score % 10 === 0) {
      fx(d => {
        voice(d, { f0: 880, dur: 0.1, type: "sine", vol: 0.45, attack: 0.004 });
        voice(d, { f0: 1175, dur: 0.14, type: "sine", vol: 0.4, delay: 0.08, attack: 0.004 });
      }, 0.2, 600);
    }
  }

  // 刷新個人最佳紀錄：歡呼式的上行音階與閃亮星光。
  function record() {
    fx(d => {
      [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => {
        voice(d, { f0: f, dur: 0.22, type: "triangle", vol: 0.5, delay: i * 0.09, attack: 0.004 });
        voice(d, { f0: f * 2, dur: 0.15, type: "sine", vol: 0.14, delay: i * 0.09, attack: 0.004 });
      });
      voice(d, { f0: 1568, dur: 0.7, type: "triangle", vol: 0.45, delay: 0.55, attack: 0.004 });
      voice(d, { f0: 1047, dur: 0.7, type: "triangle", vol: 0.3, delay: 0.55, attack: 0.004 });
      for (let i = 0; i < 6; i += 1) voice(d, { f0: 2600 + (i * 370) % 1500, dur: 0.12, type: "sine", vol: 0.18, delay: 0.6 + i * 0.07, attack: 0.003 });
      hiss(d, { f0: 5000, f1: 7000, dur: 0.5, type: "highpass", vol: 0.12, delay: 0.55, attack: 0.1 });
    }, 0.3, 2000);
  }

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
    warn,
    crossing,
    critter,
    ambienceStart,
    ambienceStop,
    ambienceSet,
    ambienceTheme,
    hop,
    milestone,
    record,
    thunder
  });
})();
