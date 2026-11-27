/**
 * input.js —— 统一输入（指针 + 键盘）。
 * 指针：原作 mouseDown / touchStart 把画布坐标投给所有赛道做命中判定；
 *       额外记录最近指针位置（hoverX/hoverY），供键盘选道使用。
 * 键盘：↑/W/空格 = 跳鼠标悬停赛道（无悬停则最上条可跳），↓/S = 最下条，数字键 1-9 = 直达赛道。
 * 输出归一化的 CSS 像素坐标（DPR 无关），多指触控每次 pointerdown 都触发。
 */
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.onTap = null;         // (x, y) => void
    this.onKey = null;         // (key: 'up'|'down'|'1'..'9') => void
    this.hoverX = -1;          // 最近指针位置（CSS 像素，画布内）
    this.hoverY = -1;
    this._down = false;
    const opts = { passive: false };

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this._down = true;
      this._track(e);
      this._fire(e);
    }, opts);
    canvas.addEventListener('pointerup', (e) => { this._down = false; }, opts);
    canvas.addEventListener('pointercancel', () => { this._down = false; }, opts);
    canvas.addEventListener('pointermove', (e) => this._track(e), opts);
    // 桌面端原作只有 mousedown 触发；这里保持按下即触发，避免拖动误触
    window.addEventListener('contextmenu', (e) => { if (e.target === canvas) e.preventDefault(); });

    // 键盘映射（键盘也是合法用户手势，可用于解锁音频上下文）
    window.addEventListener('keydown', (e) => {
      if (!this.onKey) return;
      const c = e.code;
      let key = null;
      if (c === 'ArrowUp' || c === 'KeyW' || c === 'Space') key = 'up';
      else if (c === 'ArrowDown' || c === 'KeyS') key = 'down';
      else if (/^(Digit|Numpad)[1-9]$/.test(c)) key = c.slice(-1);
      if (!key) return;
      e.preventDefault();
      this.onKey(key);
    });
  }

  _track(e) {
    const r = this.canvas.getBoundingClientRect();
    this.hoverX = e.clientX - r.left;
    this.hoverY = e.clientY - r.top;
  }

  _fire(e) {
    const r = this.canvas.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (this.onTap) this.onTap(x, y);
  }
}
