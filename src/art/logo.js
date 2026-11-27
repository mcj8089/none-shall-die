/**
 * logo.js —— 主菜单标题 Logo（canvas 程序化绘制）。
 * 双语标题：EN "NONE SHALL DIE" / ZH "一个都不能死"，
 * 层叠描边 + 渐变填充 + 辉光 + 跳跃小人剪影 + 底部速度线。
 */
import { drawStickman } from './stickman.js';

export function renderLogo(canvas, lang) {
  const W = 560, H = 190;
  canvas.width = W; canvas.height = H;
  canvas.style.width = 'min(88vw, 560px)';
  canvas.style.height = 'auto';
  const c = canvas.getContext('2d');

  const title = lang === 'zh' ? '一个都不能死' : 'NONE SHALL DIE';
  const big = lang === 'zh' ? 58 : 54;
  const sub = lang === 'zh' ? 'NONE SHALL DIE' : '一个都不能死';

  c.clearRect(0, 0, W, H);
  c.textAlign = 'center';
  c.textBaseline = 'middle';

  // 速度线
  c.save();
  c.strokeStyle = 'rgba(110,231,255,0.35)';
  c.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const y = 30 + i * 19;
    const len = 40 + Math.sin(i * 2.3) * 26;
    const x0 = 14 + (i % 3) * 22;
    c.lineWidth = 2.4 - (i % 3) * 0.6;
    c.beginPath(); c.moveTo(x0, y); c.lineTo(x0 + len, y); c.stroke();
    c.beginPath(); c.moveTo(W - x0, y + 9); c.lineTo(W - x0 - len, y + 9); c.stroke();
  }
  c.restore();

  const cy = 84;
  // 主标题：多层描边营造厚度
  const grad = c.createLinearGradient(0, cy - big / 2, 0, cy + big / 2);
  grad.addColorStop(0, '#fff6d8');
  grad.addColorStop(0.45, '#ffd166');
  grad.addColorStop(1, '#f08c2e');
  c.font = '800 ' + big + 'px "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
  c.lineJoin = 'round';
  c.shadowColor = 'rgba(255,120,60,0.55)';
  c.shadowBlur = 26;
  c.strokeStyle = '#2a0f04';
  c.lineWidth = 10;
  c.strokeText(title, W / 2, cy);
  c.shadowBlur = 0;
  c.strokeStyle = '#7c2d12';
  c.lineWidth = 4;
  c.strokeText(title, W / 2, cy);
  c.fillStyle = grad;
  c.fillText(title, W / 2, cy);

  // 副标题条
  const sy = 138;
  c.font = '700 15px "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
  const tw = c.measureText(sub).width;
  c.fillStyle = 'rgba(10,13,30,0.75)';
  roundRectPath(c, W / 2 - tw / 2 - 16, sy - 13, tw + 32, 26, 13);
  c.fill();
  c.strokeStyle = 'rgba(255,209,102,0.5)';
  c.lineWidth = 1.4;
  roundRectPath(c, W / 2 - tw / 2 - 16, sy - 13, tw + 32, 26, 13);
  c.stroke();
  c.fillStyle = '#9aa3c7';
  c.fillText(sub, W / 2, sy + 1);

  // 左侧起跳小人（朝左，对齐原作 sprite 朝向）
  drawStickman(c, { x: 66, y: 118, scale: 1.15, state: 'jump', jumpP: 0.38, color: '#6ee7ff', faceLeft: true });
  // 右侧奔跑小人
  drawStickman(c, { x: W - 60, y: 122, scale: 1.15, state: 'run', phase: 0.35, color: '#ffd166', faceLeft: true });
}

function roundRectPath(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
