/**
 * world.js —— 游戏世界：多赛道容器 + 局面状态机。
 * 状态：running（计时+生成+碰撞）→ dead（任一小人阵亡：障碍冻结、其余小人继续跑、
 * 死亡演出 1000ms，同原作 dieTimeout）→ 结算（回调 UI）。
 * 计时为真实生存时长（毫秒），死亡瞬间冻结。
 */
import { Lane } from './lane.js';
import { FX } from '../art/fx.js';
import { LaneBackdrop } from '../art/backdrops.js';
import { THEME_MAP } from '@config/levels.js';
import { clamp } from '../core/utils.js';

const RUNNER_COLORS = ['#ffd166', '#6ee7ff', '#8bff9e', '#ff9d76', '#d7a6ff'];

export class World {
  /**
   * @param canvas  主画布
   * @param cfg     game.config GAME
   * @param mode    levels.js MODES 项
   * @param hooks   {onDeath(lane), onSettle(result), onJump(lane), onLand(lane)}
   */
  constructor(canvas, cfg, mode, hooks, audio) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cfg = cfg;
    this.mode = mode;
    this.hooks = hooks;
    this.audio = audio;
    this.fx = new FX();
    this.state = 'running';
    this.timeMs = 0;
    this.deadLane = null;
    this.deathAt = 0;
    this._resultFired = false;
    this.lanes = [];
    this._buildLanes();
    this._resize();
  }

  _buildLanes() {
    const themes = this.mode.themeOrder;
    this.lanes = [];
    for (let i = 0; i < this.mode.lanes; i++) {
      const lane = new Lane({
        index: i, x: 0, top: 0, height: 100, width: 100, groundTop: 95,
        cfg: this.cfg, theme: THEME_MAP[themes[i % themes.length]], backdrop: new LaneBackdrop(THEME_MAP[themes[i % themes.length]], i),
        runnerColor: RUNNER_COLORS[i % RUNNER_COLORS.length],
        keyLabel: this.mode.lanes === 2 ? (i === 0 ? '↑' : '↓') : String(i + 1),
      });
      lane.onJump = (l) => {
        this.audio.play('jump');
        this.fx.jumpDust(l.runnerX, l.groundTop, l.runnerColor);
        if (this.hooks.onJump) this.hooks.onJump(l);
      };
      lane.onLand = (l) => {
        this.audio.play('land');
        this.fx.landPuff(l.runnerX, l.groundTop);
        if (this.hooks.onLand) this.hooks.onLand(l);
      };
      this.lanes.push(lane);
    }
  }

  _resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.vw = w; this.vh = h;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 赛道带：原作 640px 垂直居中；矮视口按比例收窄
    const band = clamp(Math.min(this.cfg.bandHeight, h * this.cfg.bandMaxViewportRatio), 240, this.cfg.bandHeight);
    const laneH = band / this.lanes.length;
    const top0 = (h - band) / 2;
    this.lanes.forEach((l, i) => {
      l.layout({
        x: 0, top: top0 + i * laneH, height: laneH,
        width: w, groundTop: top0 + (i + 1) * laneH - this.cfg.groundHeight,
      });
    });
    this.bandRect = { x: 0, y: top0, w, h: band };
  }

  resize() { this._resize(); }

  /** 每逻辑帧（30ms） */
  tick() {
    if (this.state === 'running') {
      this.timeMs += this.cfg.tickMs;
      for (const l of this.lanes) {
        if (l.tick(false)) {
          // 原作：第一个死亡立即冻结全场并进入死亡流程
          this.state = 'dead';
          this.deadLane = l;
          this.deathAt = performance.now();
          this.fx.death(l.runnerX, l.groundTop);
          this.fx.shake(9, 500);
          this.audio.play('death');
          this.audio.stopBgm();
          if (this.hooks.onDeath) this.hooks.onDeath(l);
          break;
        }
      }
    } else if (this.state === 'dead') {
      // 其余小人继续原地奔跑（原作：died 分支只调 host.action + render）
      for (const l of this.lanes) {
        if (!l.dead) l.tick(true);
      }
      if (performance.now() - this.deathAt >= this.cfg.death.settleDelayMs) {
        this.state = 'settled';
        if (!this._resultFired) {
          this._resultFired = true;
          if (this.hooks.onSettle) this.hooks.onSettle({ timeMs: this.timeMs, mode: this.mode, deadLane: this.deadLane });
        }
      }
    }
  }

  /** 点击路由（原作：遍历所有赛道，各自判定点击矩形） */
  tap(x, y) {
    if (this.state !== 'running') return false;
    let jumped = false;
    for (const l of this.lanes) {
      if (l.tryJump(x, y, this.cfg.jumpPath)) jumped = true;
    }
    return jumped;
  }

  /** 调试辅助：某条赛道强制起跳（引导演示用） */
  jumpLane(i) {
    const l = this.lanes[i];
    if (l && !l.dead && !l.jumping) {
      l.path = this.cfg.jumpPath.map(p => [p[0], p[1]]);
      if (l.onJump) l.onJump(l);
      return true;
    }
    return false;
  }

  laneRect(i) {
    const l = this.lanes[i];
    return { x: l.x, y: l.top, w: l.width, h: l.height };
  }

  render(dtMs) {
    const ctx = this.ctx;
    const shake = this.fx.getShakeOffset();
    ctx.save();
    ctx.translate(shake.x, shake.y);

    // 赛道带外的暗幕（顶部/底部留边）
    ctx.fillStyle = '#070912';
    ctx.fillRect(-20, -20, this.vw + 40, this.vh + 40);

    for (const l of this.lanes) l.render(ctx, dtMs);

    this.fx.update(dtMs);
    this.fx.draw(ctx);

    // 整体暗角，聚焦赛道
    const vg = ctx.createRadialGradient(this.vw / 2, this.vh / 2, this.vh * 0.42, this.vw / 2, this.vh / 2, this.vh * 0.95);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, this.vw, this.vh);

    ctx.restore();
  }

  destroy() { /* 目前无持久监听 */ }
}
