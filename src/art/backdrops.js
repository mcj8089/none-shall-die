/**
 * backdrops.js —— 赛道舞台背景。每条赛道一个主题小世界：
 * 三层视差山峦剪影 + 日月辉光 + 主题道具 + 环境粒子。
 * 静态部分离屏缓存（resize 时重建），动态部分（粒子/辉光脉动）每帧绘制。
 */
import { randF, clamp } from '../core/utils.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class LaneBackdrop {
  /**
   * @param theme  levels.js 主题对象
   * @param seed   赛道索引（决定山形/道具随机布局）
   */
  constructor(theme, seed) {
    this.theme = theme;
    this.seed = seed;
    this.cache = document.createElement('canvas');
    this.cw = 0; this.ch = 0;
    this.particles = [];
    this.time = randF(0, 100);
  }

  _buildCache(w, h) {
    this.cw = w; this.ch = h;
    this.cache.width = w; this.cache.height = h;
    const c = this.cache.getContext('2d');
    const T = this.theme;
    const rng = mulberry32(this.seed * 7919 + 13);

    // ---- 天空 ----
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, T.skyTop);
    sky.addColorStop(0.55, T.skyMid);
    sky.addColorStop(1, T.skyLow);
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    // ---- 日/月 ----
    if (T.sun.r > 0) {
      const sx = T.sun.x * w, sy = T.sun.y * h;
      const glow = c.createRadialGradient(sx, sy, 2, sx, sy, T.sun.r * 5);
      glow.addColorStop(0, T.sun.glow);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = glow;
      c.fillRect(sx - T.sun.r * 5, sy - T.sun.r * 5, T.sun.r * 10, T.sun.r * 10);
      const body = c.createRadialGradient(sx - T.sun.r * 0.3, sy - T.sun.r * 0.3, 1, sx, sy, T.sun.r);
      body.addColorStop(0, '#ffffff');
      body.addColorStop(0.5, T.sun.color);
      body.addColorStop(1, T.sun.moon ? '#b9c7e8' : T.sun.color);
      c.fillStyle = body;
      c.beginPath(); c.arc(sx, sy, T.sun.r, 0, Math.PI * 2); c.fill();
      if (T.sun.moon) { // 月牙阴影
        c.fillStyle = T.skyTop;
        c.globalAlpha = 0.85;
        c.beginPath(); c.arc(sx + T.sun.r * 0.42, sy - T.sun.r * 0.22, T.sun.r * 0.86, 0, Math.PI * 2); c.fill();
        c.globalAlpha = 1;
      }
    }

    // ---- 云带 / 星点 ----
    if (T.id === 'city' || T.id === 'volcano' || T.id === 'inferno') {
      for (let i = 0; i < 26; i++) {
        const x = rng() * w, y = rng() * h * 0.5, r = rng() * 1.2 + 0.3;
        c.fillStyle = 'rgba(255,255,255,' + (rng() * 0.5 + 0.15).toFixed(2) + ')';
        c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const cx = rng() * w, cy = h * (0.12 + rng() * 0.22), cw = w * (0.14 + rng() * 0.2);
        const cloud = c.createRadialGradient(cx, cy, 2, cx, cy, cw);
        cloud.addColorStop(0, 'rgba(255,255,255,0.30)');
        cloud.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = cloud;
        c.beginPath(); c.ellipse(cx, cy, cw, cw * 0.32, 0, 0, Math.PI * 2); c.fill();
      }
    }

    // ---- 三层山峦剪影（自远及近，逐层压暗）----
    const kinds = T.layers.map(l => l.hills);
    T.layers.forEach((L, li) => {
      const baseY = h * (0.42 + li * 0.16);
      const amp = h * (0.16 - li * 0.03);
      c.fillStyle = L.color;
      c.beginPath();
      c.moveTo(0, h);
      const kind = kinds[li];
      if (kind === 'skyline') {
        // 城市天际线：矩形楼群 + 零星亮窗
        let x = -10;
        while (x < w + 10) {
          const bw = 14 + rng() * 34, bh = amp * (0.5 + rng() * 0.9);
          c.rect(x, baseY - bh, bw, bh + h - baseY + 10);
          if (li < 2) {
            c.save(); c.fillStyle = 'rgba(255, 220, 130, 0.5)';
            const wn = Math.floor(rng() * 4);
            for (let k = 0; k < wn; k++) {
              c.rect(x + 3 + rng() * (bw - 6), baseY - bh + 4 + rng() * (bh - 8), 2, 3);
            }
            c.restore(); c.fillStyle = L.color;
          }
          x += bw + rng() * 8;
        }
      } else {
        // 山脊 / 沙丘 / 冰峰 / 尖峰：平滑或尖锐起伏
        const jagged = kind === 'peaks' || kind === 'jagged' || kind === 'icepeaks';
        c.lineTo(0, baseY);
        let x = 0;
        while (x < w) {
          const step = jagged ? w * (0.06 + rng() * 0.07) : w * (0.1 + rng() * 0.12);
          const y = baseY - amp * (jagged ? rng() : Math.abs(Math.sin(x * 0.01 + li)) * (0.4 + rng() * 0.6));
          c.lineTo(x + step * 0.5, y);
          if (jagged) c.lineTo(x + step, baseY - amp * 0.15 * rng());
          else c.quadraticCurveTo(x + step * 0.5, y, x + step, baseY - amp * rng() * 0.5);
          x += step;
        }
        c.lineTo(w, baseY);
      }
      c.lineTo(w, h);
      c.closePath();
      c.fill();
    });

    // ---- 主题道具（近层剪影）----
    this._drawProps(c, w, h, rng);

    // ---- 轻雾压暗，保证前景可读 ----
    const fog = c.createLinearGradient(0, h * 0.55, 0, h);
    fog.addColorStop(0, 'rgba(0,0,0,0)');
    fog.addColorStop(1, 'rgba(0,0,0,0.42)');
    c.fillStyle = fog;
    c.fillRect(0, 0, w, h);
  }

  _drawProps(c, w, h, rng) {
    const T = this.theme;
    const groundY = h - 4;
    if (T.props.includes('trees')) {
      for (let i = 0; i < 5; i++) {
        const x = rng() * w, s = 0.5 + rng() * 0.7;
        c.fillStyle = 'rgba(8,12,26,0.85)';
        c.fillRect(x - 1.6 * s, groundY - 26 * s, 3.2 * s, 26 * s);
        c.beginPath();
        c.ellipse(x, groundY - 30 * s, 10 * s, 13 * s, 0, 0, Math.PI * 2);
        c.ellipse(x - 6 * s, groundY - 24 * s, 7 * s, 9 * s, 0, 0, Math.PI * 2);
        c.ellipse(x + 6 * s, groundY - 25 * s, 7 * s, 10 * s, 0, 0, Math.PI * 2);
        c.fill();
      }
    }
    if (T.props.includes('cactus')) {
      for (let i = 0; i < 4; i++) {
        const x = rng() * w, s = 0.5 + rng() * 0.6;
        c.fillStyle = 'rgba(20,8,18,0.9)';
        c.fillRect(x - 2.5 * s, groundY - 30 * s, 5 * s, 30 * s);
        c.fillRect(x - 9 * s, groundY - 22 * s, 7 * s, 3.5 * s);
        c.fillRect(x - 9 * s, groundY - 22 * s, 3.5 * s, -8 * s);
        c.fillRect(x + 2 * s, groundY - 17 * s, 7 * s, 3.5 * s);
        c.fillRect(x + 6 * s, groundY - 14 * s, 3.5 * s, 7 * s);
      }
    }
    if (T.props.includes('lamps')) {
      for (let i = 0; i < 4; i++) {
        const x = w * (0.12 + i * 0.24), s = 0.8;
        c.strokeStyle = 'rgba(6,8,20,0.95)'; c.lineWidth = 2.4 * s;
        c.beginPath(); c.moveTo(x, groundY); c.lineTo(x, groundY - 34 * s); c.stroke();
        c.beginPath(); c.moveTo(x, groundY - 34 * s); c.quadraticCurveTo(x + 6 * s, groundY - 38 * s, x + 9 * s, groundY - 36 * s); c.stroke();
        const g = c.createRadialGradient(x + 9 * s, groundY - 34 * s, 1, x + 9 * s, groundY - 34 * s, 26 * s);
        g.addColorStop(0, 'rgba(255,214,130,0.8)'); g.addColorStop(1, 'rgba(255,214,130,0)');
        c.fillStyle = g;
        c.beginPath(); c.arc(x + 9 * s, groundY - 34 * s, 26 * s, 0, Math.PI * 2); c.fill();
      }
    }
    if (T.props.includes('ice-crystals')) {
      for (let i = 0; i < 6; i++) {
        const x = rng() * w, s = 0.4 + rng() * 0.8;
        c.fillStyle = 'rgba(160,225,255,0.5)';
        c.beginPath();
        c.moveTo(x, groundY);
        c.lineTo(x - 5 * s, groundY);
        c.lineTo(x - 2 * s, groundY - 20 * s);
        c.closePath(); c.fill();
        c.fillStyle = 'rgba(220,250,255,0.35)';
        c.beginPath();
        c.moveTo(x + 2 * s, groundY);
        c.lineTo(x + 8 * s, groundY);
        c.lineTo(x + 5 * s, groundY - 13 * s);
        c.closePath(); c.fill();
      }
    }
    if (T.props.includes('rocks') || T.props.includes('snowdrift')) {
      for (let i = 0; i < 5; i++) {
        const x = rng() * w, s = 0.5 + rng() * 0.8;
        c.fillStyle = T.props.includes('rocks') ? 'rgba(24,10,22,0.9)' : 'rgba(210,240,255,0.4)';
        c.beginPath(); c.ellipse(x, groundY, 9 * s, 4.5 * s, 0, Math.PI, 0); c.fill();
      }
    }
    if (T.props.includes('lava-cracks')) {
      for (let i = 0; i < 5; i++) {
        const x = rng() * w;
        const g = c.createRadialGradient(x, groundY - 4, 1, x, groundY - 4, 20 + rng() * 18);
        g.addColorStop(0, 'rgba(255,120,40,0.55)');
        g.addColorStop(1, 'rgba(255,120,40,0)');
        c.fillStyle = g;
        c.fillRect(x - 40, groundY - 24, 80, 24);
      }
    }
    if (T.props.includes('bones')) {
      for (let i = 0; i < 3; i++) {
        const x = rng() * w, s = 0.6 + rng() * 0.5;
        c.strokeStyle = 'rgba(220,210,190,0.35)'; c.lineWidth = 2.4 * s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(x, groundY - 2); c.lineTo(x + 10 * s, groundY - 5 * s); c.stroke();
        c.beginPath(); c.arc(x, groundY - 2, 2.2 * s, 0, Math.PI * 2); c.arc(x + 10 * s, groundY - 5 * s, 2.2 * s, 0, Math.PI * 2); c.stroke();
      }
    }
  }

  _initParticles(w, h) {
    this.particles = [];
    const T = this.theme, p = T.particle;
    for (let i = 0; i < p.count; i++) {
      this.particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2,
        vx: p.kind === 'snow' ? (Math.random() - 0.5) * 12 : (Math.random() - 0.5) * 6,
        vy: p.kind === 'ember' ? -(8 + Math.random() * 16) : p.kind === 'snow' ? (6 + Math.random() * 10) : -(2 + Math.random() * 4),
        tw: Math.random() * Math.PI * 2,
      });
    }
  }

  /** 每帧绘制。runnerX 用于给小人附近一点额外照亮（可选拟真，暂不用） */
  draw(ctx, x, y, w, h, dtMs) {
    if (w <= 1 || h <= 1) return; // 0×0 视口（后台标签）防 drawImage InvalidStateError
    if (this.cw !== w || this.ch !== h) { this._buildCache(w, h); this._initParticles(w, h); }
    this.time += dtMs / 1000;
    ctx.drawImage(this.cache, x, y);

    // 环境粒子（局部坐标）
    const T = this.theme, p = T.particle;
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = p.color;
    for (const pt of this.particles) {
      pt.x += pt.vx * dtMs / 1000; pt.y += pt.vy * dtMs / 1000;
      if (pt.y < -4) { pt.y = h + 4; pt.x = Math.random() * w; }
      if (pt.y > h + 4) { pt.y = -4; pt.x = Math.random() * w; }
      if (pt.x < -4) pt.x = w + 4;
      if (pt.x > w + 4) pt.x = -4;
      ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(this.time * 2 + pt.tw));
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
