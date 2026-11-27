/**
 * lane.js —— 单条赛道（对标原作 Scene 类，逐帧逻辑 1:1）。
 * 原作行为：
 *  - 障碍生成于赛道右缘 x=width，每逻辑帧左移 8px，移出左缘(-w)销毁；
 *  - 生成间隔：首个 1000~2000ms，此后 1000~3000ms；
 *  - 障碍尺寸：宽 5~30，高 10~50，贴地；
 *  - 点击赛道（未跳跃时）→ 18 帧固定跳跃路径（峰值 -105px）；
 *  - 身体判定盒 bR=[-10,-25,20,20]（锚点=脚底基线）与障碍 AABB 相交 → 死亡。
 */
import { rand } from '../core/utils.js';
import { drawStickman, drawRunnerShadow } from '../art/stickman.js';
import { drawObstacle, pickObstacleKind } from '../art/obstacles.js';

export class Lane {
  /**
   * @param opts {index, x, top, height, width, groundTop, cfg, theme, backdrop, runnerColor}
   */
  constructor(opts) {
    this.index = opts.index;
    this.x = opts.x;
    this.top = opts.top;
    this.height = opts.height;
    this.width = opts.width;
    this.groundTop = opts.groundTop;
    this.cfg = opts.cfg;
    this.theme = opts.theme;
    this.backdrop = opts.backdrop;
    this.runnerColor = opts.runnerColor;
    this.keyLabel = opts.keyLabel || '';      // 赛道键帽提示（↑/↓ 或数字键）

    // 小人状态（原作 host）
    this.runnerX = this.x + this.cfg.runnerOffsetX;
    this.baseY = this.groundTop;              // 脚底基线
    this.dy = 0;                              // 跳跃累计位移
    this.path = [];                           // 剩余跳跃路径（每帧 dy）
    this.phase = Math.random();               // 跑步周期
    this.dead = false;

    // 障碍
    this.obstacles = [];
    this.spawnTimer = rand(this.cfg.spawn.firstMin, this.cfg.spawn.firstMax);
    this.tickCount = 0;

    // 残影队列
    this.trail = [];
    // 跳跃事件（供外部触发音效/尘土，只触发一次）
    this.onJump = null;
    this.onLand = null;
  }

  get jumping() { return this.path.length > 0; }

  /** 布局变化（窗口 resize）时更新几何 */
  layout(o) {
    this.x = o.x; this.top = o.top; this.height = o.height;
    this.width = o.width; this.groundTop = o.groundTop;
    this.baseY = o.groundTop;
    this.runnerX = o.x + this.cfg.runnerOffsetX;
  }

  /**
   * 每逻辑帧推进（仅 running 状态调用；死亡后原作只推进小人动画、障碍冻结）
   */
  tick(freezeObstacles) {
    this.tickCount++;
    this.phase = (this.phase + 0.09) % 1;    // 跑步循环 ~333ms（原作 240ms 基础上按用户反馈整体减速约 27%，仅视觉节奏，障碍速度不变）

    if (!freezeObstacles) {
      // ---- 生成 ----
      this.spawnTimer -= this.cfg.tickMs;
      if (this.spawnTimer <= 0) {
        const w = rand(this.cfg.obstacle.wMin, this.cfg.obstacle.wMax);
        const h = rand(this.cfg.obstacle.hMin, this.cfg.obstacle.hMax);
        this.obstacles.unshift({
          x: this.width, y: this.groundTop - h, w, h,
          kind: pickObstacleKind(this.theme),
          seed: (this.tickCount * 31 + this.index * 977) | 0,
        });
        this.spawnTimer = rand(this.cfg.spawn.min, this.cfg.spawn.max);
      }
      // ---- 移动（每帧左移 8px）----
      const sp = this.cfg.obstacle.speed;
      for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const o = this.obstacles[i];
        o.x -= sp;
        if (o.x <= -o.w) this.obstacles.splice(i, 1);
      }
    }

    // ---- 跳跃路径（原作：每帧从 path 取 dy 累加）----
    if (this.path.length > 0) {
      const step = this.path.shift();
      this.dy += step[1];
      if (this.path.length === 0 && this.onLand) this.onLand(this);
    }

    // ---- 残影 ----
    this.trail.push({ dy: this.dy, phase: this.phase });
    if (this.trail.length > 7) this.trail.shift();

    // ---- 碰撞（原作：bR=[-10,-25,20,20] vs 障碍 AABB）----
    if (!this.dead && !freezeObstacles) {
      const bx = this.runnerX - 10, by = this.baseY + this.dy - 25, bw = 20, bh = 20;
      for (const o of this.obstacles) {
        if (bx < o.x + o.w && bx + bw > o.x && by < o.y + o.h && by + bh > o.y) {
          this.dead = true;
          break;
        }
      }
    }
    return this.dead;
  }

  /** 点击尝试起跳（原作：路径为空且点击点在赛道矩形内） */
  tryJump(px, py, jumpPath) {
    if (this.dead || this.jumping) return false;
    if (px < this.x || px > this.x + this.width || py < this.top || py > this.top + this.height) return false;
    this.path = jumpPath.map(p => [p[0], p[1]]);
    if (this.onJump) this.onJump(this);
    return true;
  }

  /** 单赛道渲染（坐标为画布绝对坐标） */
  render(ctx, dtMs) {
    // 背景
    if (this.backdrop) this.backdrop.draw(ctx, this.x, this.top, this.width, this.height, dtMs);

    // 地面条（原作 5px 黑条 → 升级为带顶缘亮光的厚地面）
    const gh = this.cfg.groundHeight;
    const gg = ctx.createLinearGradient(0, this.groundTop, 0, this.groundTop + gh + 6);
    gg.addColorStop(0, this.theme.ground.top);
    gg.addColorStop(1, this.theme.ground.body);
    ctx.fillStyle = gg;
    ctx.fillRect(this.x, this.groundTop, this.width, gh + 6);
    ctx.fillStyle = this.theme.ground.edge;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(this.x, this.groundTop, this.width, 1.6);
    ctx.globalAlpha = 0.25;
    ctx.fillRect(this.x, this.groundTop + 2.2, this.width, 0.8);
    ctx.globalAlpha = 1;

    // 障碍
    for (const o of this.obstacles) {
      drawObstacle(ctx, { x: o.x, y: o.y, w: o.w, h: o.h, kind: o.kind, seed: o.seed, groundY: this.groundTop });
    }

    // 残影：仅跳跃时绘制（沿轨迹的速度感）。跑动时小人是原地跑，
    // 原作无残影——若也叠残影会糊成一团抖动的重影。
    if (this.jumping || this.dy !== 0) {
      const n = this.trail.length;
      for (let i = 0; i < n - 1; i++) {
        const tr = this.trail[i];
        const age = (i - (n - 1)) / -6; // 越旧越淡
        drawStickman(ctx, {
          x: this.runnerX, y: this.baseY + tr.dy, scale: this.cfg.runner.scale,
          state: 'jump',
          jumpP: this.jumping ? 1 - this.path.length / this.cfg.jumpPath.length : 1,
          phase: tr.phase, color: this.runnerColor, alpha: 0.12 * age, faceLeft: true,
        });
      }
    }

    // 投影 + 小人
    const airH = Math.max(0, -this.dy);
    drawRunnerShadow(ctx, this.runnerX, this.groundTop, airH, this.cfg.runner.scale);
    if (!this.dead) {
      drawStickman(ctx, {
        x: this.runnerX, y: this.baseY + this.dy, scale: this.cfg.runner.scale,
        state: this.jumping ? 'jump' : 'run',
        jumpP: this.jumping ? 1 - this.path.length / this.cfg.jumpPath.length : 0,
        phase: this.phase, color: this.runnerColor, faceLeft: true,  // 原作 sprite 朝左奔跑
      });
    }

    // 赛道分隔微光
    if (this.index > 0) {
      const dg = ctx.createLinearGradient(0, this.top - 3, 0, this.top + 3);
      dg.addColorStop(0, 'rgba(0,0,0,0.55)');
      dg.addColorStop(0.5, 'rgba(110,231,255,0.16)');
      dg.addColorStop(1, 'rgba(0,0,0,0.35)');
      ctx.fillStyle = dg;
      ctx.fillRect(this.x, this.top - 3, this.width, 6);
    }

    // 赛道键帽提示：每条赛道左缘标注对应按键（2 赛道=↑/↓，多赛道=数字键）
    if (this.keyLabel) {
      const s = 30, kx = this.x + 14, ky = this.groundTop - 40 - s * 0.5;
      ctx.save();
      ctx.globalAlpha = 0.92;
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      ctx.fillStyle = 'rgba(10, 13, 30, 0.62)';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(kx, ky, s, s, 8);
      else ctx.rect(kx, ky, s, s);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 15px "Trebuchet MS", "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(this.keyLabel, kx + s / 2, ky + s / 2 + 1);
      ctx.restore();
    }
  }
}
