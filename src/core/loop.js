/**
 * loop.js —— 固定步长主循环。
 * 原作 rAF + 30ms 门限（~30fps 逻辑帧），此处用累加器实现固定 30ms 逻辑步，
 * 渲染按 rAF 全速率执行，逻辑与手感与原作一致。
 */
export class Loop {
  constructor(tickMs) {
    this.tickMs = tickMs;
    this.acc = 0;
    this.last = 0;
    this.running = false;
    this.paused = false;
    this._raf = 0;
    this.onTick = null;    // (dtMs) => void   固定步长逻辑
    this.onRender = null;  // (alpha, dtMs) => void  每帧渲染
    this.onFocusPause = null;
    this._onRaf = this._rafFn.bind(this);
    this._onBlur = () => { if (this.onFocusPause) this.onFocusPause(); };
    window.addEventListener('blur', this._onBlur);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    this.acc = 0;
    this._raf = requestAnimationFrame(this._onRaf);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  setPaused(p) {
    if (p && !this.paused) { this.paused = true; }
    else if (!p && this.paused) { this.paused = false; this.last = performance.now(); this.acc = 0; }
  }

  _rafFn(now) {
    if (!this.running) return;
    this._raf = requestAnimationFrame(this._onRaf);
    let dt = now - this.last;
    this.last = now;
    if (dt > 250) dt = 250;            // 后台切回时的巨帧保护
    if (!this.paused && this.onTick) {
      this.acc += dt;
      let steps = 0;
      while (this.acc >= this.tickMs && steps < 8) {
        this.onTick(this.tickMs);
        this.acc -= this.tickMs;
        steps++;
      }
      if (steps >= 8) this.acc = 0;
    }
    if (this.onRender) this.onRender(this.acc / this.tickMs, dt);
  }
}
