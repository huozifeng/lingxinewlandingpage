/** 卡片封面迷你粒子树（算法与 publish TSuDVhlRj 同源，降低粒子密度与曝光以贴合原片） */
(function () {
  'use strict';

  function bootXmasMiniCanvas(canvas) {
    if (!canvas || canvas.dataset.xmasBooted === '1') return null;
    canvas.dataset.xmasBooted = '1';

    const TAU = Math.PI * 2;
    const CAM_DIST = 13;
    const CAM_HEIGHT = 6;
    const PITCH = -0.25;
    const COS_P = Math.cos(PITCH);
    const SIN_P = Math.sin(PITCH);
    const TREE_HEIGHT = 12;
    const ROT_SPEED = 0.27;
    const exposure = parseFloat(canvas.dataset.exposure || '0.38');

    const rand = (a, b) => a + Math.random() * (b - a);
    const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
    function gauss(mean, sigma) {
      let u = 0;
      while (u === 0) u = Math.random();
      return mean + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * Math.random());
    }
    const pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;

    const makeCloud = (n) => ({ pos: new Float32Array(n * 3), col: new Uint32Array(n), n });

    function genTree(nPts) {
      const c = makeCloud(nPts);
      const spiralN = Math.floor(nPts * 0.7);
      const LOOPS = 9;
      let k = 0;
      for (let i = 0; i < spiralN; i++, k++) {
        const u = Math.random();
        const h = Math.pow(u, 1.6);
        const y = TREE_HEIGHT * h + 0.2;
        let baseR = Math.pow(1 - h, 1.1) * 3.2;
        const wave = Math.max(0, Math.sin((h * 5.8 + 0.15) * TAU));
        baseR *= 1 + 0.65 * wave;
        const ang = u * LOOPS * TAU + rand(-0.22, 0.22);
        const r = baseR * rand(0.85, 1.08);
        const x = Math.cos(ang) * r;
        const z = Math.sin(ang) * r;
        let mid = 1 - Math.abs(h - 0.55) * 1.5;
        if (mid < 0.15) mid = 0.15;
        let G = 155 + Math.floor(90 * mid) + randInt(-15, 20);
        if (G > 255) G = 255;
        let B = 185 + Math.floor(70 * mid) + randInt(-15, 35);
        if (B > 255) B = 255;
        let R = 255;
        if (Math.random() < 0.08) {
          G = 255 - randInt(0, 35);
          B = Math.min(255, 230 + randInt(0, 25));
        }
        c.pos[k * 3] = x;
        c.pos[k * 3 + 1] = y;
        c.pos[k * 3 + 2] = z;
        c.col[k] = pack(R, G, B);
      }
      for (; k < nPts; k++) {
        const h = Math.pow(Math.random(), 1.9);
        const y = TREE_HEIGHT * h + 0.2 + rand(-0.08, 0.08);
        let baseR = Math.pow(1 - h, 1.1) * 4.3;
        const wave = Math.max(0, Math.sin((h * 5.8 + 0.15) * TAU));
        baseR *= 1 + 0.65 * wave;
        const rr = baseR * Math.sqrt(Math.random());
        const ang = Math.random() * TAU;
        c.pos[k * 3] = Math.cos(ang) * rr + rand(-0.08, 0.08);
        c.pos[k * 3 + 1] = y;
        c.pos[k * 3 + 2] = Math.sin(ang) * rr + rand(-0.08, 0.08);
        c.col[k] = pack(255, randInt(165, 225), randInt(190, 250));
      }
      return c;
    }

    function genGround(nPts) {
      const rings = [4.6, 6, 7.4, 8.8, 10.2, 11.4];
      const c = makeCloud(nPts);
      for (let k = 0; k < nPts; k++) {
        const r = gauss(rings[randInt(0, rings.length - 1)], 0.3);
        const th = Math.random() * TAU;
        c.pos[k * 3] = Math.cos(th) * r;
        c.pos[k * 3 + 1] = -0.25;
        c.pos[k * 3 + 2] = Math.sin(th) * r;
        const cc = Math.random() < 0.15 ? randInt(235, 255) : randInt(190, 235);
        c.col[k] = pack(cc, cc, 255);
      }
      return c;
    }

    function genStars(nPts) {
      const c = makeCloud(nPts);
      for (let k = 0; k < nPts; k++) {
        const base = randInt(215, 255);
        c.pos[k * 3] = rand(-18, 18);
        c.pos[k * 3 + 1] = rand(3, 18);
        c.pos[k * 3 + 2] = rand(-18, 18);
        c.col[k] = pack(base, base, 255);
      }
      return c;
    }

    function genHeart(nPts) {
      const c = makeCloud(nPts);
      const scale = 0.9;
      const topY = TREE_HEIGHT + 0.05;
      let k = 0;
      let guard = 0;
      while (k < nPts && guard++ < 80000) {
        const x = rand(-1.3, 1.3);
        const y = rand(-1.4, 1.4);
        if (Math.pow(x * x + y * y - 1, 3) - x * x * y * y * y > 0) continue;
        const dist = Math.hypot(x, y);
        const factor = Math.max(0.35, 1.15 - 0.5 * dist);
        const G = Math.max(120, Math.min(255, Math.floor(130 * factor + 80)));
        const B = Math.max(120, Math.min(255, Math.floor(190 * factor + 70)));
        c.pos[k * 3] = x * scale * 0.8;
        c.pos[k * 3 + 1] = topY + (y + 1) * scale * 0.5;
        c.pos[k * 3 + 2] = rand(-0.18, 0.18);
        c.col[k] = pack(255, G, B);
        k++;
      }
      c.n = k;
      return c;
    }

    const ctx = canvas.getContext('2d', { alpha: false });
    let W = 0;
    let H = 0;
    let img = null;
    let buf = null;
    let clouds = [];
    let flakes = [];
    let angle = 0;
    let last = 0;
    let running = false;
    let raf = 0;

    function particleBudget() {
      const area = Math.max(1, canvas.clientWidth * canvas.clientHeight);
      const ps = Math.min(1, area / 520000);
      return {
        tree: Math.round(14000 * ps),
        ground: Math.round(900 * ps),
        stars: Math.round(280 * ps),
        heart: Math.round(220 * ps),
      };
    }

    function resize() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(2, Math.round(canvas.clientWidth * dpr));
      H = Math.max(2, Math.round(canvas.clientHeight * dpr));
      canvas.width = W;
      canvas.height = H;
      img = ctx.createImageData(W, H);
      buf = new Uint32Array(img.data.buffer);
      const b = particleBudget();
      clouds = [genTree(b.tree), genGround(b.ground), genStars(b.stars), genHeart(b.heart)];
      flakes = [];
      for (let i = 0; i < 4; i++) flakes.push(newFlake());
    }

    function plot(cx0, cy0, size, r, g, b) {
      r = (r * exposure) | 0;
      g = (g * exposure) | 0;
      b = (b * exposure) | 0;
      if (size === 1) {
        const i = cy0 * W + cx0;
        const p = buf[i];
        let nr = (p & 255) + r;
        if (nr > 255) nr = 255;
        let ng = ((p >> 8) & 255) + g;
        if (ng > 255) ng = 255;
        let nb = ((p >> 16) & 255) + b;
        if (nb > 255) nb = 255;
        buf[i] = 0xff000000 | (nb << 16) | (ng << 8) | nr;
        return;
      }
      const s2 = size * size;
      for (let dy = -size; dy <= size; dy++) {
        const sy = cy0 + dy;
        if (sy < 0 || sy >= H) continue;
        const row = sy * W;
        for (let dx = -size; dx <= size; dx++) {
          if (dx * dx + dy * dy > s2) continue;
          const sx = cx0 + dx;
          if (sx < 0 || sx >= W) continue;
          const i = row + sx;
          const p = buf[i];
          let nr = (p & 255) + r;
          if (nr > 255) nr = 255;
          let ng = ((p >> 8) & 255) + g;
          if (ng > 255) ng = 255;
          let nb = ((p >> 16) & 255) + b;
          if (nb > 255) nb = 255;
          buf[i] = 0xff000000 | (nb << 16) | (ng << 8) | nr;
        }
      }
    }

    function newFlake() {
      const k = H / 900;
      return { x: rand(0, W), y: rand(-80, -10) * k, r: rand(8, 12) * k, v: rand(28, 40) * k };
    }

    function updateSnow(dt) {
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.y += f.v * dt;
        if (f.y > H + 40) flakes[i] = newFlake();
      }
    }

    function drawSnow() {
      ctx.fillStyle = '#fff';
      ctx.globalAlpha = 0.35 * exposure;
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        ctx.beginPath();
        ctx.arc(f.x, f.y, Math.max(0.6, f.r * 0.45), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    function render(ang) {
      buf.fill(0xff000000);
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const cx = W / 2;
      const cy = H / 2;
      const f0 = H * 0.63;
      for (let ci = 0; ci < clouds.length; ci++) {
        const pos = clouds[ci].pos;
        const col = clouds[ci].col;
        const n = clouds[ci].n;
        for (let i = 0; i < n; i++) {
          const x = pos[i * 3];
          const y = pos[i * 3 + 1];
          const z = pos[i * 3 + 2];
          const xz = x * ca - z * sa;
          const zz = x * sa + z * ca;
          const yp = y * COS_P - zz * SIN_P - CAM_HEIGHT;
          const zp = y * SIN_P + zz * COS_P + CAM_DIST;
          if (zp <= 0.1) continue;
          const f = f0 / zp;
          const sx = (cx + xz * f) | 0;
          const sy = (cy - yp * f) | 0;
          if (sx < 0 || sx >= W || sy < 0 || sy >= H) continue;
          let size = (3.2 - zp * 0.13) | 0;
          if (size < 1) size = 1;
          else if (size > 2) size = 2;
          const cc = col[i];
          plot(sx, sy, size, cc & 255, (cc >> 8) & 255, (cc >> 16) & 255);
        }
      }
      ctx.putImageData(img, 0, 0);
      drawSnow();
    }

    function frame(now) {
      if (!running) return;
      const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
      last = now;
      angle += ROT_SPEED * dt;
      updateSnow(dt);
      render(angle);
      raf = requestAnimationFrame(frame);
    }

    function start() {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      running = false;
      if (raf) cancelAnimationFrame(raf);
    }

    resize();
    const ro = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => resize())
      : null;
    if (ro) ro.observe(canvas);
    else window.addEventListener('resize', resize);

    const io = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver((entries) => {
          if (entries[0]?.isIntersecting) start();
          else stop();
        }, { threshold: 0.08 })
      : null;
    if (io) io.observe(canvas);
    else start();

    return { start, stop };
  }

  window.bootXmasMiniCanvas = bootXmasMiniCanvas;

  function bootAll() {
    document.querySelectorAll('.tpl-xmas-canvas').forEach((c) => bootXmasMiniCanvas(c));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootAll);
  } else {
    bootAll();
  }
})();