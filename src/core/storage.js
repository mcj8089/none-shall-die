/** storage.js —— 本地存档（最佳纪录 / 引导标记 / 静音偏好） */

const NS = 'none-shall-die:';

function safeGet(key) {
  try { return localStorage.getItem(NS + key); } catch (e) { return null; }
}
function safeSet(key, val) {
  try { localStorage.setItem(NS + key, val); } catch (e) { /* 隐私模式忽略 */ }
}

export const Storage = {
  getBest(modeId) {
    const v = parseInt(safeGet('best_' + modeId) || '0', 10);
    return isNaN(v) ? 0 : v;
  },
  setBest(modeId, ms) {
    if (ms > this.getBest(modeId)) { safeSet('best_' + modeId, String(Math.floor(ms))); return true; }
    return false;
  },
  getTutorialSeen() { return safeGet('tutorial_seen') === '1'; },
  setTutorialSeen() { safeSet('tutorial_seen', '1'); },
  getMuted() { return safeGet('muted') === '1'; },
  setMuted(m) { safeSet('muted', m ? '1' : '0'); },
  getNickname() { return safeGet('nickname') || ''; },
  setNickname(n) { safeSet('nickname', n); },
};
