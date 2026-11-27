/**
 * obstacles.js —— 障碍物美术。原作是随机宽高的小方块，此处按主题换装为
 * 木箱/木桶/尖刺块/冰块四种精致小道具，判定盒与原作完全一致（宽5-30 高10-50）。
 * 尺寸过小时自动退化为"贴地石块"细节，避免细节糊成一团。
 */
import { randF } from '../core/utils.js';

function seeded(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param o {x, y(顶), w, h, kind, seed, groundY}
 */
export function drawObstacle(ctx, o) {
  const kind = o.kind || 'crate';
  if (kind === 'barrel') drawBarrel(ctx, o);
  else if (kind === 'spikeblock') drawSpike(ctx, o);
  else if (kind === 'iceblock') drawIce(ctx, o);
  else drawCrate(ctx, o);
}

function baseShadow(ctx, o) {
  ctx.save();
  ctx.globalAlpha = 0.3;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(o.x + o.w / 2, o.groundY - 1, o.w * 0.7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCrate(ctx, o) {
  const { x, y, w, h } = o;
  baseShadow(ctx, o);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#a9713d');
  g.addColorStop(0.5, '#8a5427');
  g.addColorStop(1, '#6e3f1c');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, Math.min(3, w * 0.2));
  ctx.fill();

  // 木纹板条
  ctx.strokeStyle = 'rgba(60,32,10,0.55)';
  ctx.lineWidth = 1;
  const planks = Math.max(1, Math.floor(h / 8));
  for (let i = 1; i < planks; i++) {
    const py = y + (h / planks) * i;
    ctx.beginPath(); ctx.moveTo(x + 1, py); ctx.lineTo(x + w - 1, py); ctx.stroke();
  }
  // 斜撑
  if (w >= 12 && h >= 12) {
    ctx.strokeStyle = 'rgba(48,26,8,0.65)';
    ctx.lineWidth = Math.min(3, w * 0.16);
    ctx.beginPath(); ctx.moveTo(x + 1.5, y + h - 1.5); ctx.lineTo(x + w - 1.5, y + 1.5); ctx.stroke();
  }
  // 边框 + 顶部高光 + 底部 AO
  ctx.strokeStyle = 'rgba(40,20,6,0.8)';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, Math.min(3, w * 0.2));
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,230,180,0.35)';
  ctx.fillRect(x + 1, y + 1, w - 2, Math.max(1, h * 0.12));
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(x + 1, y + h - Math.max(1, h * 0.14), w - 2, Math.max(1, h * 0.14));
  // 铆钉
  if (w >= 10 && h >= 10) {
    ctx.fillStyle = 'rgba(255,240,200,0.7)';
    [[x + 2, y + 2], [x + w - 2, y + 2], [x + 2, y + h - 2], [x + w - 2, y + h - 2]].forEach(p => {
      ctx.beginPath(); ctx.arc(p[0], p[1], 1, 0, Math.PI * 2); ctx.fill();
    });
  }
}

function drawBarrel(ctx, o) {
  const { x, y, w, h } = o;
  baseShadow(ctx, o);
  const g = ctx.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#5e3418');
  g.addColorStop(0.3, '#a06a33');
  g.addColorStop(0.55, '#c78d4a');
  g.addColorStop(0.8, '#8a5427');
  g.addColorStop(1, '#4e2c12');
  ctx.fillStyle = g;
  const r = w * 0.22;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  // 金属箍
  ctx.fillStyle = 'rgba(70,70,80,0.9)';
  const b1 = y + h * 0.22, b2 = y + h * 0.68;
  if (h > 8) {
    ctx.fillRect(x, b1, w, Math.max(1.4, h * 0.07));
    ctx.fillRect(x, b2, w, Math.max(1.4, h * 0.07));
  }
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  if (h > 8) { ctx.fillRect(x + w * 0.28, b1, w * 0.1, Math.max(1.4, h * 0.07)); ctx.fillRect(x + w * 0.28, b2, w * 0.1, Math.max(1.4, h * 0.07)); }
  // 竖木纹
  ctx.strokeStyle = 'rgba(50,28,10,0.4)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(x + w * 0.5, y + 1); ctx.lineTo(x + w * 0.5, y + h - 1); ctx.stroke();
  // 高光 / AO
  ctx.fillStyle = 'rgba(255,235,190,0.3)';
  ctx.fillRect(x + 1, y + 1, Math.max(1, w * 0.14), h - 2);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(x + 1, y + h - 2, w - 2, 1.6);
}

function drawSpike(ctx, o) {
  const { x, y, w, h } = o;
  baseShadow(ctx, o);
  const bodyH = h * (w < 10 ? 1 : 0.72);
  // 暗色基座
  const g = ctx.createLinearGradient(0, y, 0, y + bodyH);
  g.addColorStop(0, '#3a3f52');
  g.addColorStop(0.5, '#23283a');
  g.addColorStop(1, '#141726');
  ctx.fillStyle = g;
  roundRect(ctx, x, y + h - bodyH, w, bodyH, 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,12,22,0.9)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + h - bodyH + 0.5, w - 1, bodyH - 1, 2);
  ctx.stroke();
  // 尖刺
  if (w >= 8 && h >= 12) {
    const n = Math.max(2, Math.floor(w / 7));
    const sw = w / n;
    const sg = ctx.createLinearGradient(0, y, 0, y + h - bodyH + 2);
    sg.addColorStop(0, '#e8ecf8');
    sg.addColorStop(0.6, '#9aa4c0');
    sg.addColorStop(1, '#5a6280');
    ctx.fillStyle = sg;
    for (let i = 0; i < n; i++) {
      const sx = x + i * sw;
      ctx.beginPath();
      ctx.moveTo(sx + sw * 0.5, y);
      ctx.lineTo(sx + sw * 0.95, y + h - bodyH + 2);
      ctx.lineTo(sx + sw * 0.05, y + h - bodyH + 2);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    // 小尺寸退化为楔形石
    ctx.fillStyle = '#8b93ad';
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,80,90,0.5)';
  ctx.fillRect(x + 1, y + h - 2, w - 2, 1.5);
}

function drawIce(ctx, o) {
  const { x, y, w, h } = o;
  baseShadow(ctx, o);
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, 'rgba(190,235,255,0.92)');
  g.addColorStop(0.5, 'rgba(130,200,240,0.88)');
  g.addColorStop(1, 'rgba(80,150,200,0.92)');
  ctx.fillStyle = g;
  roundRect(ctx, x, y, w, h, 2.5);
  ctx.fill();
  // 冰裂
  const rng = seeded(o.seed || 1);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 0.8;
  const cracks = Math.min(3, Math.floor(w / 8));
  for (let i = 0; i < cracks; i++) {
    const cx = x + w * (0.2 + rng() * 0.6);
    ctx.beginPath();
    ctx.moveTo(cx, y + 1);
    ctx.lineTo(cx + (rng() - 0.5) * w * 0.5, y + h * (0.3 + rng() * 0.6));
    ctx.stroke();
  }
  // 晶面高光
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.12, y + 1);
  ctx.lineTo(x + w * 0.4, y + 1);
  ctx.lineTo(x + w * 0.2, y + h - 1);
  ctx.lineTo(x + w * 0.06, y + h - 1);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(220,250,255,0.8)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 0.5, y + 0.5, w - 1, h - 1, 2.5);
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** 障碍种类随机扰动：同一主题里偶尔换一种邻近材质，增加多样性 */
export function pickObstacleKind(theme) {
  const r = Math.random();
  if (theme.obstacle === 'spikeblock') return r < 0.75 ? 'spikeblock' : 'barrel';
  if (theme.obstacle === 'iceblock') return r < 0.75 ? 'iceblock' : 'crate';
  if (theme.obstacle === 'barrel') return r < 0.7 ? 'barrel' : 'crate';
  return r < 0.8 ? 'crate' : 'barrel';
}
