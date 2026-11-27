/**
 * stickman.js —— 程序化火柴人渲染（用户指定沿用火柴人风格，做高级化处理）。
 * 平滑胶囊肢体 + 关节 + 头部渐变高光 + 地面投影 + 运动残影，跑/跳/坠落全套姿态。
 * 仅负责视觉；碰撞判定使用 game 层的原作判定盒。
 */

const LIMB_W = 3.4;          // 肢体基础宽度（× scale）
const HEAD_R = 5.6;

function capsule(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/**
 * 跑步姿态关键帧 —— 对齐原作 3 帧 sprite 循环 0→1→2→1：
 * 触地（一腿前撑一腿后蹬）→ 腾空收腿 → 换腿触地 → 腾空收腿。
 * phase 每 2 逻辑帧推进 1/8 圈（见 lane.tick），即每姿态 60ms、全循环 240ms，与原作节奏一致。
 * 角度约定：0=竖直向下，向前摆为正。
 */
const RUN_KEYS = [
  { legA: 0.95, kneeA: 0.15, legB: -0.75, kneeB: 0.9 },   // A 腿前撑触地，B 腿后蹬
  { legA: 0.12, kneeA: 0.7, legB: -0.12, kneeB: 0.8 },    // 双腿收拢腾空（过渡）
  { legA: -0.75, kneeA: 0.9, legB: 0.95, kneeB: 0.15 },   // 换腿：B 前撑，A 后蹬
  { legA: -0.12, kneeA: 0.8, legB: 0.12, kneeB: 0.7 },    // 收拢腾空（过渡）
];
const RUN_BOB = [0, 1, 0, 1];   // 触地最低 / 腾空最高

/** 跑步周期：phase∈[0,1)，关键帧间 smoothstep 插值，消除硬切折角 */
function runPose(phase) {
  const t = ((phase % 1) + 1) % 1;
  const seg = t * 4;
  const i = Math.floor(seg) % 4;
  const j = (i + 1) % 4;
  const f = seg - Math.floor(seg);
  const e = f * f * (3 - 2 * f);           // smoothstep
  const L = (a, b) => a + (b - a) * e;
  const k0 = RUN_KEYS[i], k1 = RUN_KEYS[j];
  const legA = L(k0.legA, k1.legA), legB = L(k0.legB, k1.legB);
  const kneeA = L(k0.kneeA, k1.kneeA), kneeB = L(k0.kneeB, k1.kneeB);
  return {
    legA, legB, kneeA, kneeB,
    armA: -legA * 0.95, armB: -legB * 0.95,   // 摆臂与对侧腿同步
    elbowA: -0.85, elbowB: -0.85,
    bob: L(RUN_BOB[i], RUN_BOB[j]) * 1.7,     // 躯干起伏：触地↔腾空
    lean: 0.16,                               // 前倾
  };
}

/** 跳跃姿态：p∈[0,1] 跳跃进度，起跳收腿→顶点舒展→落地准备 */
function jumpPose(p) {
  const up = 1 - Math.abs(p - 0.5) * 2;         // 0→1→0
  const tuck = Math.sin(Math.min(p * 2.4, 1) * Math.PI * 0.5); // 前半程收腿
  return {
    legA: -0.9 * tuck + 0.25 * up,
    legB: 0.5 * tuck - 0.15,
    kneeA: 1.5 * tuck,
    kneeB: 0.4 + tuck * 0.5,
    armA: -2.2 * up - 0.3,
    armB: -2.4 * up - 0.1,
    elbowA: -0.35,
    elbowB: -0.5,
    bob: 0,
    lean: 0.1 - up * 0.14,
  };
}

/**
 * 绘制火柴人
 * @param {object} o {x, y(脚底), scale, phase, state:'run'|'jump'|'dead', jumpP, color, alpha, faceLeft}
 */
export function drawStickman(ctx, o) {
  const sc = o.scale || 1;
  const col = o.color || '#ffd166';
  let pose, hipY;
  const H = 22 * sc;                       // 髋部离地高
  if (o.state === 'jump') { pose = jumpPose(o.jumpP || 0); hipY = o.y - H; }
  else if (o.state === 'dead') {
    pose = { legA: -0.5, legB: 0.9, kneeA: 0.2, kneeB: 0.1, armA: -2.6, armB: 2.6, elbowA: 0, elbowB: 0, bob: 0, lean: -0.5 };
    hipY = o.y - H * 0.55;
  } else { pose = runPose(o.phase || 0); hipY = o.y - H - pose.bob * sc * 0.5; }

  ctx.save();
  ctx.globalAlpha = o.alpha != null ? o.alpha : 1;
  ctx.translate(o.x, hipY);
  ctx.scale(o.faceLeft ? -1 : 1, 1);
  ctx.rotate(pose.lean * 0.5);

  const headR = HEAD_R * sc;
  const neckY = -headR - 4.5 * sc;         // 颈根相对髋部
  const hipX = 0, hipYc = 0;

  // ---- 光晕 ----
  ctx.shadowColor = col;
  ctx.shadowBlur = 10 * sc;

  // ---- 腿 ----
  function leg(a, knee, wMul) {
    const L1 = 11 * sc, L2 = 11 * sc;
    const kx = hipX + Math.sin(a) * L1, ky = hipYc + Math.cos(a) * L1;
    const fa = a + knee;
    const fx = kx + Math.sin(fa) * L2, fy = ky + Math.cos(fa) * L2;
    capsule(ctx, hipX, hipYc, kx, ky, LIMB_W * sc * (wMul || 1), col);
    capsule(ctx, kx, ky, fx, fy, LIMB_W * sc * 0.9 * (wMul || 1), col);
    // 脚
    capsule(ctx, fx, fy, fx + 3.2 * sc, fy + 0.5 * sc, LIMB_W * sc * 0.8, col);
    return { kx, ky, fx, fy };
  }
  leg(pose.legB, pose.kneeB, 0.92);
  leg(pose.legA, pose.kneeA, 1);

  // ---- 躯干（髋→颈，带轻微弧度）----
  const torsoGrad = ctx.createLinearGradient(0, neckY, 0, hipYc);
  torsoGrad.addColorStop(0, col);
  torsoGrad.addColorStop(1, shade(col, -0.18));
  capsule(ctx, hipX, hipYc, 0, neckY + headR * 0.4, LIMB_W * sc * 1.25, torsoGrad);

  // ---- 手臂 ----
  function arm(a, elbow) {
    const sx = 0, sy = neckY + headR * 0.55;
    const L1 = 8.5 * sc, L2 = 8 * sc;
    const ex2 = sx + Math.sin(a) * L1, ey = sy + Math.cos(a) * L1;
    const ea = a + elbow;
    const hx = ex2 + Math.sin(ea) * L2, hy = ey + Math.cos(ea) * L2;
    capsule(ctx, sx, sy, ex2, ey, LIMB_W * sc * 0.85, col);
    capsule(ctx, ex2, ey, hx, hy, LIMB_W * sc * 0.75, col);
    // 手
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(hx, hy, LIMB_W * sc * 0.55, 0, Math.PI * 2); ctx.fill();
  }
  arm(pose.armB, pose.elbowB);
  arm(pose.armA, pose.elbowA);

  // ---- 头 ----
  ctx.shadowBlur = 12 * sc;
  const hg = ctx.createRadialGradient(-headR * 0.35, -headR * 0.4, headR * 0.2, 0, 0, headR);
  hg.addColorStop(0, lighten(col, 0.45));
  hg.addColorStop(0.65, col);
  hg.addColorStop(1, shade(col, -0.28));
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(0, neckY - headR * 0.55, headR, 0, Math.PI * 2); ctx.fill();
  // 高光点
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(-headR * 0.3, neckY - headR * 0.8, headR * 0.22, 0, Math.PI * 2); ctx.fill();

  ctx.restore();
}

/** 地面椭圆投影（随离地高度缩小变淡） */
export function drawRunnerShadow(ctx, x, groundY, airH, sc) {
  const k = Math.max(0.25, 1 - airH / 140);
  ctx.save();
  ctx.globalAlpha = 0.35 * k;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 1, 13 * sc * k, 3.6 * sc * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** 颜色工具 */
export function lighten(hex, k) { return mix(hex, '#ffffff', k); }
export function shade(hex, k) { return mix(hex, '#000000', -k); }
export function mix(hexA, hexB, k) {
  const a = parseHex(hexA), b = parseHex(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * k);
  const g = Math.round(a[1] + (b[1] - a[1]) * k);
  const bl = Math.round(a[2] + (b[2] - a[2]) * k);
  return 'rgb(' + r + ',' + g + ',' + bl + ')';
}
function parseHex(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
