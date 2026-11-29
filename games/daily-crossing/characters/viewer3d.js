// 角色 3D 展示器：用方塊（voxel）模型在 canvas 上繪製會自動慢慢旋轉 360 度的角色。
// 角色檔案只要多登記一個 model（方塊陣列）就會有 3D 展示，沒有 model 的角色會退回顯示 emoji。
//   model: [[x0, y0, z0, x1, y1, z1, "#顏色"], ...]    y 向上，角色面向 +z，腳底在 y = 0，中心在 x = z = 0
(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const PITCH = 0.42;              // 鏡頭俯角
  const SPIN_MS = 14000;           // 轉一圈的時間（慢慢轉）
  const LIGHT = normalize([-0.45, 0.85, 0.5]);
  const NORMALS = [
    [0, 1, 0], [0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]
  ];
  const SHADE = [1.08, 0.5, 0.86, 0.86, 0.94, 0.7]; // 各面的基本亮度（上、下、右、左、前、後）

  let raf = 0;
  let running = false;
  const reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const cache = new Map();
  const hops = new Map();          // 角色 id → 開始跳的時間（點選角色時跳一下）
  const HOP_MS = 480;

  function normalize(v) {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function parseColor(hex) {
    const h = hex.replace("#", "");
    const full = h.length === 3 ? h.split("").map(c => c + c).join("") : h;
    return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
  }

  function shadeColor(rgb, k) {
    return `rgb(${Math.min(255, Math.round(rgb[0] * k))},${Math.min(255, Math.round(rgb[1] * k))},${Math.min(255, Math.round(rgb[2] * k))})`;
  }

  function prepare(character) {
    if (cache.has(character.id)) {
      return cache.get(character.id);
    }
    const boxes = (character.model || []).map(b => ({ b, rgb: parseColor(b[6]) }));
    let height = 0;
    let radius = 0;
    boxes.forEach(({ b }) => {
      height = Math.max(height, b[4], b[1]);
      radius = Math.max(radius, Math.hypot(Math.max(Math.abs(b[0]), Math.abs(b[3])), Math.max(Math.abs(b[2]), Math.abs(b[5]))));
    });
    const info = { boxes, height: height || 1, radius: radius || 0.5 };
    cache.set(character.id, info);
    return info;
  }

  function faceCorners(b, f) {
    const [x0, y0, z0, x1, y1, z1] = b;
    switch (f) {
      case 0: return [[x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]];
      case 1: return [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]];
      case 2: return [[x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0]];
      case 3: return [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]];
      case 4: return [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
      default: return [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]];
    }
  }

  function drawModel(ctx, w, h, info, angle, fill = 0.78, lift = 0) {
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    const sinP = Math.sin(PITCH);
    const cosP = Math.cos(PITCH);
    const extentV = info.height * cosP + info.radius * 2 * sinP;
    const size = Math.max(extentV, info.radius * 2);
    const scale = Math.min(w, h) * fill / size;
    const cx = w / 2;
    const cy = h / 2 + (info.height * 0.5 * cosP) * scale - info.radius * sinP * scale * 0.0;

    const toScreen = (x, y, z) => {
      const rx = x * cosA + z * sinA;
      const rz = -x * sinA + z * cosA;
      return { x: cx + rx * scale, y: cy - ((y + lift) * cosP - rz * sinP) * scale, d: rz * cosP + y * sinP };
    };

    // 地面陰影
    const sh = info.radius * scale;
    const shrink = 1 - lift * 0.5;
    ctx.fillStyle = `rgba(37,67,41,${0.18 * shrink})`;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 0.02 * scale, sh * 1.05 * shrink, sh * 1.05 * sinP * shrink, 0, 0, TAU);
    ctx.fill();

    const faces = [];
    info.boxes.forEach(({ b, rgb }) => {
      for (let f = 0; f < 6; f += 1) {
        const n = NORMALS[f];
        const nx = n[0] * cosA + n[2] * sinA;
        const nz = -n[0] * sinA + n[2] * cosA;
        if (n[1] * sinP + nz * cosP <= 0.001) {
          continue;
        }
        const ny = n[1] * cosP - nz * sinP;
        const dot = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + (n[1] * sinP + nz * cosP) * LIGHT[2]);
        const pts = faceCorners(b, f).map(p => toScreen(p[0], p[1], p[2]));
        const depth = pts.reduce((s, p) => s + p.d, 0) / 4;
        faces.push({ pts, depth, color: shadeColor(rgb, SHADE[f] * (0.82 + dot * 0.22)) });
      }
    });
    faces.sort((a, b) => a.depth - b.depth);

    ctx.lineJoin = "round";
    ctx.lineWidth = 0.8;
    faces.forEach(face => {
      ctx.fillStyle = face.color;
      ctx.strokeStyle = face.color;
      ctx.beginPath();
      ctx.moveTo(face.pts[0].x, face.pts[0].y);
      for (let i = 1; i < 4; i += 1) {
        ctx.lineTo(face.pts[i].x, face.pts[i].y);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
  }

  function drawCanvas(canvas, t, index, fixedAngle) {
    const character = (window.DailyCrossingCharacters.list || []).find(c => c.id === canvas.dataset.model3d);
    if (!character) {
      return;
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    if (!cw || !ch) {
      return;
    }
    if (canvas.width !== Math.round(cw * ratio) || canvas.height !== Math.round(ch * ratio)) {
      canvas.width = Math.round(cw * ratio);
      canvas.height = Math.round(ch * ratio);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    if (!character.model || !character.model.length) {
      ctx.font = `${Math.round(Math.min(cw, ch) * 0.5)}px "Apple Color Emoji","Segoe UI Emoji",sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(character.emoji, cw / 2, ch / 2);
      return;
    }
    const isStatic = typeof fixedAngle === "number";
    const angle = isStatic ? fixedAngle : reduced ? 0.6 : (t / SPIN_MS) * TAU + index * 0.9;
    let lift = 0;
    const hopStart = hops.get(character.id);
    if (!isStatic && hopStart) {
      const p = (performance.now() - hopStart) / HOP_MS;
      if (p >= 0 && p < 1) {
        lift = 4 * p * (1 - p) * 0.42;
      } else if (p >= 1) {
        hops.delete(character.id);
      }
    }
    drawModel(ctx, cw, ch, prepare(character), angle, isStatic ? 0.92 : 0.72, lift);
  }

  function frame(t) {
    if (!running) {
      return;
    }
    raf = window.requestAnimationFrame(frame);
    const vw = window.innerWidth || 0;
    const vh = window.innerHeight || 0;
    document.querySelectorAll("canvas[data-model3d]:not([data-static])").forEach((canvas, i) => {
      // 橫向捲動列中看不到的角色不用重畫，省效能。
      const rect = canvas.getBoundingClientRect();
      if (rect.right < 0 || rect.left > vw || rect.bottom < 0 || rect.top > vh) {
        return;
      }
      drawCanvas(canvas, t, i);
    });
  }

  window.DailyCrossingViewer = {
    hop(characterId) {
      hops.set(characterId, performance.now());
    },
    // 畫一張固定正面的角色圖（大廳按鈕的角色圖示用，設計與角色頁 3D 展示的正面相同）。
    drawStatic(canvas, characterId) {
      canvas.dataset.model3d = characterId;
      canvas.dataset.static = "1";
      drawCanvas(canvas, 0, 0, 0);
    },
    start() {
      if (running) {
        return;
      }
      running = true;
      raf = window.requestAnimationFrame(frame);
    },
    stop() {
      running = false;
      if (raf) {
        window.cancelAnimationFrame(raf);
        raf = 0;
      }
    }
  };
})();
