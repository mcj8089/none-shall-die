/**
 * share.js —— 海外社媒分享。
 * ① 移动端优先 Web Share API（含图片文件，直接调起系统面板）；
 * ② 桌面端打开平台官方分享 URL（Facebook/X/Reddit/WhatsApp/Telegram/LinkedIn）；
 * ③ YouTube/TikTok/Instagram 无网页直达分享 → 生成 Canvas 分享卡片供保存 + 复制链接。
 * 分享文案："{@昵称} 邀请你来玩 xxx"，卡片由游戏画面实时合成。
 */
import { t } from '@config/locales.js';
import { formatTime } from '../core/utils.js';
import { drawStickman } from '../art/stickman.js';

export const GAME_URL = 'https://pipygames.com/games/none-shall-die/';

export const PLATFORMS = [
  { id: 'facebook',  label: 'Facebook',  color: '#1877f2', icon: 'M13.5 9H16V6h-2.5C11.6 6 10 7.6 10 9.5V12H8v3h2v7h3v-7h2.4l.6-3H13v-2c0-.6.4-1 .5-1z' },
  { id: 'x',         label: 'X',         color: '#14171f', icon: 'M17.5 4h2.7l-6 6.8L21 20h-5.5l-4.3-5.6L6.3 20H3.6l6.4-7.3L3 4h5.6l3.9 5.2L17.5 4zm-1 14h1.5L7.6 5.5H6L16.5 18z' },
  { id: 'reddit',    label: 'Reddit',    color: '#ff4500', icon: 'M20 12a2 2 0 00-3.4-1.4 8.2 8.2 0 00-3.9-1.2l.9-3 2.3.5a1.5 1.5 0 101.4-2l-3.4-.7a.7.7 0 00-.8.5l-1.2 4.1c-1.6.1-3 .6-4.3 1.4A2 2 0 004 12a2 2 0 00.9 1.7 4 4 0 00-.1.8c0 2.8 3.1 5 7.2 5s7.2-2.2 7.2-5a4 4 0 00-.1-.8A2 2 0 0020 12zm-11 1.4a1.2 1.2 0 111.2-1.2 1.2 1.2 0 01-1.2 1.2zm6.8 2.8a5.6 5.6 0 01-3.8 1 5.6 5.6 0 01-3.8-1 .5.5 0 01.6-.7 4.8 4.8 0 003.2.8 4.8 4.8 0 003.2-.8.5.5 0 01.6.7zm-.3-2.8a1.2 1.2 0 111.2-1.2 1.2 1.2 0 01-1.2 1.2z' },
  { id: 'whatsapp',  label: 'WhatsApp',  color: '#25d366', icon: 'M12 3a9 9 0 00-7.8 13.5L3 21l4.6-1.2A9 9 0 1012 3zm4.6 12.4c-.2.6-1.1 1.1-1.6 1.1s-2.4-.2-4.6-2.2-2.5-3.7-2.6-4.2.4-1.3.9-1.6c.2-.2.5-.2.7-.1l1 1.7c.1.2 0 .5-.1.6l-.5.6a6 6 0 002.6 2.6l.6-.5c.2-.2.4-.2.6-.1l1.7 1c.3.1.4.5.3.7z' },
  { id: 'telegram',  label: 'Telegram',  color: '#229ed9', icon: 'M20.7 5.2L3.9 11.6c-.9.3-.9.9-.2 1.1l4.3 1.3 1.6 5c.2.5.4.6.8.6s.6-.2.9-.5l2.1-2 4.4 3.2c.8.5 1.4.2 1.6-.7l3-14.3c.2-1-.4-1.5-1.7-1.1zM9 13.9l8.5-5.4c.4-.2.7-.1.5.2l-7.1 6.4-.3 3.2-1.6-4.4z' },
  { id: 'linkedin',  label: 'LinkedIn',  color: '#0a66c2', icon: 'M6.5 8.5H4V20h2.5V8.5zM5.2 7.3a1.5 1.5 0 10-1.5-1.5 1.5 1.5 0 001.5 1.5zM20 13.3c0-2.8-1.5-4.1-3.5-4.1a3 3 0 00-2.7 1.5V8.5H11.3V20h2.5v-6.1c0-1.3.6-2 1.7-2s1.9.8 1.9 2V20H20v-6.7z' },
  { id: 'youtube',   label: 'YouTube',   color: '#ff0000', icon: 'M21.6 7.2a2.5 2.5 0 00-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 002.4 7.2 26 26 0 002 12a26 26 0 00.4 4.8 2.5 2.5 0 001.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 001.8-1.8A26 26 0 0022 12a26 26 0 00-.4-4.8zM10 15V9l5.2 3L10 15z' },
  { id: 'tiktok',    label: 'TikTok',    color: '#010101', icon: 'M16.6 3c.3 1.7 1.4 3 3.4 3.2v2.6a6 6 0 01-3.4-1v5.6A5.4 5.4 0 1111 7.9v2.8a2.6 2.6 0 102 2.5V3h3.6z' },
  { id: 'instagram', label: 'Instagram', color: '#d62976', icon: 'M12 4.3c2.5 0 2.8 0 3.8.1a5.2 5.2 0 011.8.3 3.1 3.1 0 011.8 1.8 5.2 5.2 0 01.3 1.8c0 1 .1 1.3.1 3.8s0 2.8-.1 3.8a5.2 5.2 0 01-.3 1.8 3.1 3.1 0 01-1.8 1.8 5.2 5.2 0 01-1.8.3c-1 0-1.3.1-3.8.1s-2.8 0-3.8-.1a5.2 5.2 0 01-1.8-.3 3.1 3.1 0 01-1.8-1.8 5.2 5.2 0 01-.3-1.8c0-1-.1-1.3-.1-3.8s0-2.8.1-3.8a5.2 5.2 0 01.3-1.8 3.1 3.1 0 011.8-1.8 5.2 5.2 0 011.8-.3c1-.1 1.3-.1 3.8-.1zM12 7.4A4.6 4.6 0 1016.6 12 4.6 4.6 0 0012 7.4zm0 7.6a3 3 0 113-3 3 3 0 01-3 3zm4.8-8.9a1.1 1.1 0 11-1.1 1.1 1.1 1.1 0 011.1-1.1z' },
];

const CARD_PLATFORMS = ['youtube', 'tiktok', 'instagram'];

export function buildShareText(lang, timeMs, nickname) {
  const time = formatTime(timeMs);
  if (nickname && nickname.trim()) {
    return t(lang, 'shareInvite', { name: nickname.trim(), time });
  }
  return t(lang, 'shareDefault', { time });
}

/** 生成 1080×1080 分享卡片（含昵称、成绩、pipygames.com 水印） */
export function buildShareCard(lang, timeMs, nickname) {
  const W = 1080, H = 1080;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  const time = formatTime(timeMs);

  // 背景：夜色渐变 + 赛道
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#141a3d');
  bg.addColorStop(0.6, '#0d1128');
  bg.addColorStop(1, '#07091a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  const glow = ctx.createRadialGradient(W / 2, H * 0.34, 20, W / 2, H * 0.34, 520);
  glow.addColorStop(0, 'rgba(255,209,102,0.16)');
  glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 赛道条纹
  for (let i = 0; i < 3; i++) {
    const gy = 620 + i * 110;
    ctx.fillStyle = 'rgba(255,255,255,0.03)';
    ctx.fillRect(0, gy, W, 100);
    ctx.fillStyle = 'rgba(110,231,255,0.25)';
    ctx.fillRect(0, gy, W, 2);
    drawStickman(ctx, { x: 200 + i * 330, y: gy, scale: 1.7, state: 'run', phase: i * 0.33, color: ['#ffd166', '#6ee7ff', '#8bff9e'][i] });
  }

  // 标题
  ctx.textAlign = 'center';
  const title = t(lang, 'gameTitle');
  ctx.font = '800 86px "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.shadowColor = 'rgba(255,140,46,0.7)';
  ctx.shadowBlur = 34;
  ctx.fillText(title, W / 2, 210);
  ctx.shadowBlur = 0;

  // 成绩
  ctx.font = '800 150px "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(110,231,255,0.6)';
  ctx.shadowBlur = 40;
  ctx.fillText(time + 's', W / 2, 410);
  ctx.shadowBlur = 0;
  ctx.font = '600 40px "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText(t(lang, 'survived'), W / 2, 480);

  // 昵称
  if (nickname && nickname.trim()) {
    ctx.font = '700 44px "Trebuchet MS", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#6ee7ff';
    ctx.fillText('@' + nickname.trim(), W / 2, 560);
  }

  // 网址条
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.fillRect(0, H - 110, W, 110);
  ctx.font = '800 46px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('pipygames.com', W / 2, H - 52);
  ctx.font = '600 26px "Trebuchet MS", sans-serif';
  ctx.fillStyle = '#9aa3c7';
  ctx.fillText(t(lang, 'shareTitle'), W / 2, H - 96);

  return c;
}

function canvasToBlob(canvas) {
  return new Promise((res) => canvas.toBlob((b) => res(b), 'image/png'));
}

async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; }
  catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e2) {}
    document.body.removeChild(ta);
    return ok;
  }
}

/**
 * 分享入口。
 * @returns {Promise<{kind:'native'|'url'|'card-copied'|'card-saved'|'cancelled', ok:boolean}>}
 */
export async function doShare(platform, lang, timeMs, nickname) {
  const text = buildShareText(lang, timeMs, nickname);
  const payload = text + ' ' + GAME_URL;
  Pipy_trackShare(platform, timeMs);

  // 移动端：优先系统原生分享（一次带出全部 App）
  if (platform === 'native' && navigator.share) {
    try {
      const card = buildShareCard(lang, timeMs, nickname);
      const blob = await canvasToBlob(card);
      const file = new File([blob], 'none-shall-die.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ title: t(lang, 'gameTitle'), text, url: GAME_URL, files: [file] });
      } else {
        await navigator.share({ title: t(lang, 'gameTitle'), text, url: GAME_URL });
      }
      return { kind: 'native', ok: true };
    } catch (e) {
      if (e && e.name === 'AbortError') return { kind: 'cancelled', ok: false };
      // 继续走平台链接
    }
  }

  if (CARD_PLATFORMS.includes(platform)) {
    // 无网页分享直连的平台：下载卡片 + 复制文案链接
    const card = buildShareCard(lang, timeMs, nickname);
    const blob = await canvasToBlob(card);
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'none-shall-die-share.png';
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 1500);
    await copyText(payload);
    return { kind: 'card-copied', ok: true };
  }

  const u = encodeURIComponent(GAME_URL);
  const txt = encodeURIComponent(text);
  const urls = {
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}&quote=${txt}`,
    x: `https://twitter.com/intent/tweet?text=${txt}&url=${u}`,
    reddit: `https://www.reddit.com/submit?url=${u}&title=${txt}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(payload)}`,
    telegram: `https://t.me/share/url?url=${u}&text=${txt}`,
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
  };
  if (urls[platform]) {
    window.open(urls[platform], '_blank', 'noopener,width=680,height=640');
    return { kind: 'url', ok: true };
  }
  return { kind: 'cancelled', ok: false };
}

function Pipy_trackShare(platform, timeMs) {
  // 延迟注入避免循环依赖：pipy.js 全局桥
  if (window.__nsdTrackShare) window.__nsdTrackShare(platform, timeMs);
}
