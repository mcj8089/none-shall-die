/**
 * main.js —— 启动引导。
 * 流程：语言解析 → 域名锁 → 音频预加载（带进度）→ 菜单（自动演示背景）→ 开局（引导）→ 结算（广告/分享）。
 */
import { GAME } from '@config/game.config.js';
import { MODES } from '@config/levels.js';
import { DEFAULT_LANG, t } from '@config/locales.js';
import { Loop } from './core/loop.js';
import { Input } from './core/input.js';
import { AudioManager } from './core/audio.js';
import { Storage } from './core/storage.js';
import { World } from './game/world.js';
import { UI } from './ui/ui.js';
import { Pipy } from './sdk/pipy.js';

async function bootstrap() {
  window.__nsdBooted = true; // file:// 看门狗标记

  // ---- 语言（URL ?lang= 优先，默认英文；单页单语言）----
  const q = new URLSearchParams(location.search);
  const lang = q.get('lang') === 'zh' ? 'zh' : DEFAULT_LANG;
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.title = lang === 'zh'
    ? '一个都不能死 — 守护每一条赛道 | 免费网页游戏'
    : 'None Shall Die — Keep Every Runner Alive | Free Browser Game';

  const canvas = document.getElementById('stage');
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  const uiRoot = document.getElementById('ui-root');
  const audio = new AudioManager();
  const ui = new UI(uiRoot, lang, audio);

  // ---- 域名锁（仅 localhost / pipygames.com）----
  const authorized = await Pipy.init();
  if (!authorized) {
    ui.buildDomainLock();
    return; // 锁定态不启动游戏
  }

  // ---- 音频预加载 ----
  const splash = document.getElementById('boot-splash');
  await audio.load((loaded, total) => {
    const label = splash.querySelector('.boot-host');
    if (label && loaded < total) {
      label.textContent = t(lang, 'loadingAssets') + '  ' + Math.round(loaded / total * 100) + '%';
    }
  });
  splash.classList.add('hide');
  setTimeout(() => splash.remove(), 600);

  // ---- 主循环 ----
  const loop = new Loop(GAME.tickMs);
  let world = null;         // 当前对局
  let demo = null;          // 菜单自动演示
  let currentMode = null;

  const bestOf = (modeId) => Storage.getBest(modeId);

  function makeDemo() {
    const w = new World(canvas, GAME, MODES[1], {}, audio);
    w.demo = true;
    w.hooks = w.hooks || {};
    return w;
  }
  demo = makeDemo();

  // ---- 开局 ----
  function startRun(mode) {
    audio.resumeCtx();
    ui.clearTransient();
    ui.showScreen('_none_');
    ui.showHud(false);
    currentMode = mode;
    if (demo) { demo.destroy(); demo = null; }

    world = new World(canvas, GAME, mode, {
      onSettle: (result) => {
        Pipy.trackFail({ mode: mode.id, lanes: mode.lanes, timeMs: Math.floor(result.timeMs) });
        Pipy.maybeInterstitial().then(() => {
          ui.showHud(false);
          ui.buildGameover(result, {
            onRetry: () => { ui.clearTransient(); startRun(mode); },
            onMenu: () => { ui.clearTransient(); backToMenu(); },
            onBrag: () => ui.openShare(result.timeMs),
          });
        });
      },
    }, audio);
    ui.buildHUD();
    ui.setHudBest(mode.id);
    ui.showHud(true);
    Pipy.trackStart({ mode: mode.id, lanes: mode.lanes });

    // 首次进入：交互式玩法引导（跳过按钮 + 分步提示）
    if (!Storage.getTutorialSeen()) {
      setTimeout(() => ui.showTutorial(world, null, () => Storage.setTutorialSeen()), 350);
    }
  }

  function backToMenu() {
    if (world) { world.destroy(); world = null; }
    ui.clearTransient();
    ui.showHud(false);
    demo = makeDemo();
    ui.refreshMenuBest(bestOf);
    ui.showScreen('menu');
  }

  // ---- 输入 ----
  const input = new Input(canvas);
  input.onTap = (x, y) => {
    if (world && !world.demo) {
      const jumped = world.tap(x, y);
      if (!jumped) audio.resumeCtx();
    }
  };

  // 键盘选道：↑/W/空格 = 最上条可跳赛道，↓/S = 最下条，数字键 1-9 = 直达对应赛道。
  // 判定与点击完全一致。注意：不能做"鼠标悬停优先"——鼠标停留处的赛道会同时
  // 吃掉 ↑ 和 ↓，导致其余赛道永远无法被键盘控制（用户实测反馈）。
  const firstJumpable = (w, from, dir) => {
    for (let i = from; i >= 0 && i < w.lanes.length; i += dir) {
      const l = w.lanes[i];
      if (!l.dead && !l.jumping) return i;
    }
    return -1;
  };
  input.onKey = (key) => {
    const w = world;
    if (!w || w.demo || w.state !== 'running') return;
    audio.resumeCtx();
    let idx = -1;
    if (key >= '1' && key <= '9') {
      idx = Number(key) - 1;
      if (idx >= w.lanes.length) return;
    } else if (key === 'up') idx = firstJumpable(w, 0, 1);
    else if (key === 'down') idx = firstJumpable(w, w.lanes.length - 1, -1);
    if (idx >= 0) w.jumpLane(idx);
  };

  window.addEventListener('resize', () => {
    if (world) world.resize();
    if (demo) demo.resize();
  });

  // ---- 帧驱动 ----
  loop.onTick = () => {
    const w = world || demo;
    if (!w) return;
    if (w.demo) {
      // 菜单演示：AI 自动起跳（障碍迫近 3 帧内且未跳跃），死亡禁用
      for (const l of w.lanes) {
        if (l.jumping || l.dead) continue;
        for (const o of l.obstacles) {
          if (o.x + o.w >= l.runnerX - 10 && o.x - (l.runnerX + 10) <= 24) {
            w.jumpLane(l.index);
            break;
          }
        }
      }
    }
    w.tick();
    if (w.demo) for (const l of w.lanes) l.dead = false;
  };

  loop.onRender = (alpha, dt) => {
    const w = world || demo;
    if (w) {
      w.render(dt);
      if (world && !world.demo && world.state === 'running') ui.updateTimer(world.timeMs);
    } else {
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#070912';
      ctx.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight);
    }
  };

  // ---- 菜单 ----
  ui.buildMenu({
    onStart: (mode) => startRun(mode),
    onHowTo: () => ui.openHowTo(),
    bestOf,
  });
  window.__nsdTrackShare = (platform, timeMs) => Pipy.trackCustom('share', { platform, timeMs: Math.floor(timeMs) });
  window.__nsdTrackShare && Pipy.trackLoad({ lang });

  // QA/调试句柄（只读 + 触发既有输入路径，无游戏逻辑分支）
  window.__NSD_DEBUG = {
    jump: (i) => { const w = world || demo; return w ? w.jumpLane(i) : false; },
    tapAt: (fx, fy) => {
      const w = world || demo;
      if (!w) return { called: false, reason: 'no world' };
      input.onTap(canvas.clientWidth * fx, canvas.clientHeight * fy);
      const viaInput = w.lanes.some((l) => l.jumping);
      if (!viaInput && world) world.tap(canvas.clientWidth * fx, canvas.clientHeight * fy);
      return { called: true, viaInput, jumped: w.lanes.some((l) => l.jumping), state: w.state };
    },
    info: () => {
      const w = world || demo;
      return {
        hasWorld: !!world, isDemo: !!demo && !world,
        canvasW: canvas.clientWidth, canvasH: canvas.clientHeight,
        laneRects: w ? w.lanes.map((l, i) => w.laneRect(i)) : null,
      };
    },
    state: () => {
      const w = world || demo;
      return w ? {
        demo: !!w.demo, state: w.state, timeMs: Math.floor(w.timeMs),
        lanes: w.lanes.map((l) => ({
          jumping: l.jumping, dy: l.dy, dead: l.dead, runnerX: l.runnerX,
          obstacles: l.obstacles.map((o) => ({ x: Math.round(o.x), w: o.w })),
        })),
      } : null;
    },
  };

  loop.start();
}

bootstrap().catch((err) => {
  console.error('[None Shall Die] boot failed:', err);
  const splash = document.getElementById('boot-splash');
  if (splash) {
    splash.querySelector('.boot-bar') && (splash.querySelector('.boot-bar').style.display = 'none');
    const p = splash.querySelector('.boot-host');
    if (p) p.textContent = 'Load failed: ' + (err && err.message ? err.message : err);
  }
});
