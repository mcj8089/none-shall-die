/**
 * game.config.js —— 核心玩法参数（严格对齐原作《一个都不能死》main.js 逆向结果）
 * 原作逻辑帧 ~30fps（rAF + 30ms 门限），所有速度/跳跃均为"每逻辑帧"增量。
 * 修改任何数值都会改变原版手感 —— 除美术/演出外禁止调整。
 */
export const GAME = {
  version: '1.0.0',
  savePrefix: 'none-shall-die',

  // ---- 主循环 ----
  tickMs: 30,                 // 原作 system.timeout = 30ms → 逻辑帧 30fps

  // ---- 赛道布局（原作：640px 高的赛道带垂直居中，lane 高 = 640 / 赛道数）----
  bandHeight: 640,            // 赛道带总高
  bandMaxViewportRatio: 0.86, // 视口过矮时赛道带占视口比例上限（视觉适配，不改变比例关系）
  groundHeight: 5,            // 原作地面条 5px
  runnerOffsetX: 100,         // 原作小人站在赛道左起 x+100

  // ---- 小人（原作 sprite 26x37 / 身体判定 bR=[-10,-25,20,20]）----
  runner: {
    bodyW: 20,                // 判定盒宽
    bodyH: 20,                // 判定盒高（锚点=脚底中心，盒为 [-10,-25,20,20]）
    bodyOffY: -25,            // 判定盒相对脚底的 y 偏移
    scale: 1.35,              // 视觉放大倍数（仅美术升级，判定盒保持原作尺寸）
  },

  // ---- 障碍（原作：宽 5~30，高 10~50，每帧左移 8px，落点贴地）----
  obstacle: {
    speed: 8,                 // px / 逻辑帧
    wMin: 5, wMax: 30,
    hMin: 10, hMax: 50,
  },

  // ---- 生成节奏（原作：首个 1000~2000ms，之后 1000~3000ms）----
  spawn: {
    firstMin: 1000, firstMax: 2000,
    min: 1000, max: 3000,
  },

  // ---- 跳跃（原作 18 帧固定路径，净位移 0，峰值 -105px）----
  jumpPath: [
    [0, -20], [0, -20], [0, -20],
    [0, -10], [0, -10], [0, -10],
    [0, -5], [0, -5], [0, -5],
    [0, 5], [0, 5], [0, 5],
    [0, 10], [0, 10], [0, 10],
    [0, 20], [0, 20], [0, 20],
  ],

  // ---- 死亡演出（原作：死亡 → 1000ms 后结算）----
  death: {
    settleDelayMs: 1000,      // 原作 dieTimeout
  },

  // ---- 计时显示 ----
  sharePromptAfterMs: 10000,  // 原作 >10 秒弹炫耀提示（此处改为面板内炫耀按钮高亮）

  hud: { showMute: true },

  debug: { showHitbox: false },
};
