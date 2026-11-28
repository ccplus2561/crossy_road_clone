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

  // 結束音效：撞車用低沉的下滑音，落水用較輕的水聲，被追上用急促的提示音。
  function fail(kind) {
    if (kind === "slow") {
      playTone(330, 0.12, "triangle", 0.04);
      playTone(247, 0.2, "triangle", 0.04, 0.12);
      return;
    }
    if (kind === "water" || kind === "drift") {
      playTone(520, 0.08, "sine", 0.04);
      playTone(390, 0.14, "sine", 0.035, 0.07);
      playTone(260, 0.22, "sine", 0.03, 0.16);
      return;
    }
    playTone(220, 0.12, "sawtooth", 0.05);
    playTone(150, 0.22, "square", 0.045, 0.08);
    playTone(98, 0.3, "sawtooth", 0.04, 0.2);
  }

  window.GameAudio = Object.freeze({
    setEnabled,
    click,
    reward,
    unlock,
    start,
    pause,
    success,
    fail
  });
})();
