/** utils.js —— 通用小工具 */

export function rand(min, max) {
  return Math.round(Math.random() * (max - min) + min);
}

export function randF(min, max) {
  return Math.random() * (max - min) + min;
}

export function clamp(v, a, b) {
  return v < a ? a : (v > b ? b : v);
}

/**
 * 计时显示：原作格式 秒.毫秒(3位)，如 12.345
 * （原作毫秒段补零有 bug，此处按标准 3 位补零显示，属显示层修复）
 */
export function formatTime(ms) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(ms % 1000);
  return s + '.' + String(m).padStart(3, '0');
}

export function el(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
