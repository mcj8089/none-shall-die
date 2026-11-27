/**
 * fx.js —— 特效系统：起跳尘土 / 落地灰 / 死亡烟雾+升天灵魂 / 新纪录彩纸 / 屏幕震动。
 * 全部为"发生-存续-消散"完整生命周期的粒子，禁用简单闪烁。
 */
import { randF } from '../core/utils.js';
import { drawStickman } from './stickman.js';

export class FX {
  constructor() {
    this.parts = [];
    this.shakeT = 0;
    this.shakeDur = 0;
    this.shakePower = 0;
  }

  shake(power, durMs) {
    if (power >= this.shakePower * (this.shakeDur > 0 ? 1 : 0) || this.shakeDur <= 0) {
      this.shakePower = power; this.shakeDur = durMs; this.shakeT = durMs;
    }
  }

  /** 起跳蹬地尘土 */
  jumpDust(x, groundY, color) {
    for (let i = 0; i < 7; i++) {
      this.parts.push({
        kind: 'dust', x: x + randF(-6, 6), y: groundY - 2,
        vx: randF(-40, 40), vy: randF(-55, -12),
        life: 0, max: randF(320, 520), r: randF(1.5, 3.4),
        color: 'rgba(220,210,190,0.8)',
      });
    }
  }

  /** 落地灰 */
  landPuff(x, groundY) {
    for (let i = 0; i < 5; i++) {
      this.parts.push({
        kind: 'dust', x: x + randF(-8, 8), y: groundY - 2,
        vx: randF(-55, 55), vy: randF(-24, -4),
        life: 0, max: randF(260, 420), r: randF(1.8, 3.8),
        color: 'rgba(200,195,180,0.7)',
      });
    }
  }

  /** 死亡：白闪 + 烟雾团 + 灵魂小人升天 */
  death(x, groundY) {
    this.flash = { t: 0, max: 220, x, y: groundY - 26 };
    for (let i = 0; i < 16; i++) {
      this.parts.push({
        kind: 'smoke', x: x + randF(-8, 8), y: groundY - randF(4, 40),
        vx: randF(-30, 30), vy: randF(-70, -25),
        life: 0, max: randF(600, 1100), r: randF(4, 9),
        color: 'rgba(235,238,255,0.85)',
      });
    }
    this.parts.push({
      kind: 'soul', x, y: groundY - 10,
      vx: randF(-6, 6), vy: -34,
      life: 0, max: 1400, r: 1,
      color: '#dff4ff',
    });
  }

  /** 新纪录彩纸 */
  record(x, y) {
    const colors = ['#ffd166', '#6ee7ff', '#ff5d73', '#8bff9e', '#c792ff'];
    for (let i = 0; i < 34; i++) {
      this.parts.push({
        kind: 'confetti', x: x + randF(-30, 30), y: y + randF(-10, 10),
        vx: randF(-160, 160), vy: randF(-260, -60),
        life: 0, max: randF(900, 1600), r: randF(2, 4.2),
        color: colors[i % colors.length],
        rot: randF(0, Math.PI * 2), vr: randF(-8, 8),
      });
    }
  }

  update(dtMs) {
    if (this.shakeDur > 0) {
      this.shakeT -= dtMs;
      if (this.shakeT <= 0) { this.shakeDur = 0; this.shakePower = 0; }
    }
    if (this.flash) {
      this.flash.t += dtMs;
      if (this.flash.t >= this.flash.max) this.flash = null;
    }
    const d = dtMs / 1000;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.life += dtMs;
      if (p.life >= p.max) { this.parts.splice(i, 1); continue; }
      if (p.kind === 'confetti') { p.vy += 420 * d; p.x += p.vx * d; p.y += p.vy * d; p.rot += p.vr * d; }
      else { p.x += p.vx * d; p.y += p.vy * d; if (p.kind === 'smoke') { p.vx *= 0.985; p.vy *= 0.985; p.r += 6 * d; } }
    }
  }

  /** 返回本帧屏幕震动偏移 */
  getShakeOffset() {
    if (this.shakeDur <= 0) return { x: 0, y: 0 };
    const k = this.shakeT / this.shakeDur;
    const a = this.shakePower * k * k;
    return { x: randF(-a, a), y: randF(-a, a) };
  }

  draw(ctx) {
    // 白闪
    if (this.flash) {
      const k = 1 - this.flash.t / this.flash.max;
      ctx.save();
      ctx.globalAlpha = 0.55 * k * k;
      const g = ctx.createRadialGradient(this.flash.x, this.flash.y, 2, this.flash.x, this.flash.y, 160);
      g.addColorStop(0, 'rgba(255,255,255,0.95)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.fillRect(this.flash.x - 170, this.flash.y - 170, 340, 340);
      ctx.restore();
    }
    for (const p of this.parts) {
      const k = 1 - p.life / p.max;
      ctx.save();
      ctx.globalAlpha = Math.max(0, k);
      if (p.kind === 'soul') {
        // 升天灵魂：迷你火柴人 + 光环，渐隐渐透明
        const a = Math.min(1, k * 1.6);
        drawStickman(ctx, { x: p.x, y: p.y, scale: 0.72, state: 'dead', color: '#eaf6ff', alpha: a * 0.9, faceLeft: false });
        ctx.strokeStyle = 'rgba(255,255,255,' + (a * 0.85) + ')';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(p.x, p.y - 34, 9, 3, 0, 0, Math.PI * 2);
        ctx.stroke();
        const g = ctx.createRadialGradient(p.x, p.y - 22, 1, p.x, p.y - 22, 30);
        g.addColorStop(0, 'rgba(190,235,255,' + (a * 0.4) + ')');
        g.addColorStop(1, 'rgba(190,235,255,0)');
        ctx.fillStyle = g;
        ctx.fillRect(p.x - 32, p.y - 54, 64, 64);
      } else if (p.kind === 'confetti') {
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.r, -p.r * 0.5, p.r * 2, p.r);
      } else {
        // dust / smoke：柔和圆
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        g.addColorStop(0, p.color);
        g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();
    }
  }

  clear() { this.parts = []; this.flash = null; this.shakeDur = 0; }
}
