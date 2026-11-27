/**
 * ui.js —— DOM 界面层：菜单 / HUD / 引导 / 结算 / 分享面板 / Toast / 域名锁遮罩。
 * 游戏世界全在 canvas，DOM 只承载面板与按钮（带材质阴影，非线条占位）。
 * 结算按钮排布规则：两列一排；末行若为单个按钮则宽度 100%。
 */
import { t } from '@config/locales.js';
import { MODES } from '@config/levels.js';
import { formatTime, el, esc } from '../core/utils.js';
import { renderLogo } from '../art/logo.js';
import { PLATFORMS, doShare, buildShareCard, GAME_URL } from './share.js';
import { Storage } from '../core/storage.js';

const HAND_SVG = `<svg viewBox="0 0 64 64"><path d="M26 4c3 0 5 2.2 5 5.4V28l3-.6c1.6-.3 3 .9 3.4 2.4l5.4 1.2c1.7.4 2.8 2 2.4 3.7L43 46.5C42 52 37.4 56 31.8 56h-3.3a11 11 0 01-9.5-5.5l-6.6-11.3a3.4 3.4 0 015.6-3.8l2.6 3.4V9.4C21 6.2 23 4 26 4z" fill="#ffd166" stroke="#7c4a12" stroke-width="2.4" stroke-linejoin="round"/></svg>`;

export class UI {
  constructor(root, lang, audio) {
    this.root = root;
    this.lang = lang;
    this.audio = audio;
    this.screens = {};
    this.hud = null;
    this.tutorial = null;
    this.lastTimeStr = '';
  }

  /* ================= 菜单 ================= */
  buildMenu({ onStart, onHowTo, bestOf }) {
    const s = el('div', 'screen show');
    s.id = 'screen-menu';

    const logoWrap = el('div', 'logo-wrap');
    const logo = el('canvas', 'logo-canvas');
    logoWrap.appendChild(logo);
    logoWrap.appendChild(el('div', 'logo-tagline', esc(t(this.lang, 'tagline'))));

    const diffTitle = el('div', 'screen-sub', esc(t(this.lang, 'difficulty')));
    const grid = el('div', 'diff-grid');
    const names = { classic: 'modeClassic', nightmare: 'modeNightmare', hell: 'modeHell', inferno: 'modeInferno' };
    const flares = ['#ffd166', '#ff5d73', '#a45cff', '#ff7a45'];
    MODES.forEach((m, i) => {
      const best = bestOf(m.id);
      const b = el('button', 'diff-btn');
      b.innerHTML =
        `<span class="diff-name">${esc(t(this.lang, names[m.key]))}</span>` +
        `<span class="diff-lanes">${esc(t(this.lang, 'modeLanes', { n: m.lanes }))}</span>` +
        `<span class="diff-best">${best > 0 ? t(this.lang, 'best') + ' ' + formatTime(best) + 's' : ''}</span>` +
        `<span class="diff-flare" style="background:radial-gradient(140px 60px at 50% 0%, ${flares[i]}44, transparent 70%)"></span>`;
      b.addEventListener('click', () => onStart(m));
      grid.appendChild(b);
    });

    const row2 = el('div', 'btn-row even-2');
    const howBtn = el('button', 'btn ghost', esc(t(this.lang, 'menuHowTo')));
    howBtn.addEventListener('click', onHowTo);
    const jokeBtn = el('button', 'btn joke', esc(t(this.lang, 'dontPress')));
    jokeBtn.addEventListener('click', () => {
      this.audio.play('scream');
      this.toast(t(this.lang, 'dontPressToast'));
    });
    row2.appendChild(howBtn);
    row2.appendChild(jokeBtn);

    s.appendChild(logoWrap);
    s.appendChild(diffTitle);
    s.appendChild(grid);
    s.appendChild(row2);
    this.root.appendChild(s);
    renderLogo(logo, this.lang);
    this.screens.menu = s;
    return s;
  }

  refreshMenuBest(bestOf) {
    const grid = this.screens.menu && this.screens.menu.querySelector('.diff-grid');
    if (!grid) return;
    const names = { classic: 'modeClassic', nightmare: 'modeNightmare', hell: 'modeHell', inferno: 'modeInferno' };
    [...grid.children].forEach((b, i) => {
      const m = MODES[i];
      const best = bestOf(m.id);
      const slot = b.querySelector('.diff-best');
      slot.textContent = best > 0 ? t(this.lang, 'best') + ' ' + formatTime(best) + 's' : '';
      slot.dataset.name = t(this.lang, names[m.key]);
    });
  }

  /* ================= HUD ================= */
  buildHUD(bestOf) {
    const h = el('div', 'hud');
    h.innerHTML =
      `<div><div class="hud-timer" id="hud-timer">0.000</div>` +
      `<div class="hud-best" id="hud-best"></div></div>` +
      `<div class="hud-btns"><button class="icon-btn" id="hud-mute" title="sound">🔊</button></div>`;
    this.root.appendChild(h);
    this.hud = h;
    h.querySelector('#hud-mute').addEventListener('click', () => {
      const m = this.audio.toggleMute();
      h.querySelector('#hud-mute').textContent = m ? '🔇' : '🔊';
      this.toast(t(this.lang, m ? 'muted' : 'unmuted'));
    });
    h.querySelector('#hud-mute').textContent = this.audio.muted ? '🔇' : '🔊';
    return h;
  }

  setHudBest(modeId) {
    const slot = this.hud && this.hud.querySelector('#hud-best');
    if (!slot) return;
    const best = Storage.getBest(modeId);
    slot.textContent = best > 0 ? t(this.lang, 'best') + ' ' + formatTime(best) + 's' : '';
  }

  updateTimer(ms) {
    if (!this.hud) return;
    const str = formatTime(ms);
    if (str !== this.lastTimeStr) {
      this.lastTimeStr = str;
      this.hud.querySelector('#hud-timer').textContent = str;
    }
  }

  showHud(show) {
    if (this.hud) this.hud.style.display = show ? 'flex' : 'none';
  }

  /* ================= 引导 ================= */
  /**
   * 交互式引导：
   *  step1 高亮一条赛道 + 按压手势动画，等待玩家点击任意赛道起跳 → 前进；
   *  step2 提示"每条赛道都要照顾"，2.4s 后自动结束。
   */
  showTutorial(world, onDone, onSkip) {
    if (this.tutorial) this.hideTutorial();
    const layer = el('div', 'tutorial-layer');
    const tip = el('div', 'tutorial-tip');
    tip.innerHTML = esc(t(this.lang, 'tutorialTap')) +
      `<span class="tutorial-keys">${esc(t(this.lang, 'tutorialKeys'))}</span>`;
    const hand = el('div', 'tutorial-hand', HAND_SVG);
    const skip = el('button', 'tutorial-skip', 'Skip ✕');
    layer.appendChild(tip);
    layer.appendChild(hand);
    layer.appendChild(skip);
    this.root.appendChild(layer);
    this.tutorial = { layer, tip, hand, stage: 1, done: false };

    const rect = world.laneRect(Math.min(1, world.lanes.length - 1));
    const place = () => {
      hand.style.left = (rect.x + rect.w * 0.62) + 'px';
      hand.style.top = (rect.y + rect.h * 0.52) + 'px';
      tip.style.top = Math.max(12, rect.y - 66) + 'px';
    };
    place();

    // 赛道高亮呼吸框（canvas 世界之外用 DOM 光晕）
    const hl = el('div');
    hl.style.cssText = `position:absolute;left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px;` +
      `box-shadow:inset 0 0 0 3px rgba(255,209,102,0.9), inset 0 0 60px rgba(255,209,102,0.25);` +
      `border-radius:6px;pointer-events:none;animation:tip-bob 1.4s ease-in-out infinite;`;
    layer.appendChild(hl);
    this.tutorial.hl = hl;

    const finish = () => {
      if (this.tutorial && !this.tutorial.done) {
        this.tutorial.done = true;
        Storage.setTutorialSeen();
        this.hideTutorial();
        if (onDone) onDone();
      }
    };
    skip.addEventListener('click', () => {
      // 立即隐藏跳过按钮并给出反馈（避免点击无响应假象）
      skip.style.display = 'none';
      this.toast(Storage.getTutorialSeen() ? '' : '✓');
      finish();
      if (onSkip) onSkip();
    });
    this._tutorialTapHandler = () => {
      if (!this.tutorial || this.tutorial.done) return;
      if (this.tutorial.stage === 1) {
        this.tutorial.stage = 2;
        tip.textContent = t(this.lang, 'tutorialAll');
        tip.style.top = '38%';
        if (this.tutorial.hl) this.tutorial.hl.remove();
        hand.style.display = 'none';
        setTimeout(finish, 2400);
      }
    };
    world.hooks && (world.hooks.onJump = this._tutorialTapHandler);
    return layer;
  }

  hideTutorial() {
    if (this.tutorial) {
      this.tutorial.layer.remove();
      this.tutorial = null;
    }
  }

  /* ================= 结算 ================= */
  buildGameover(result, { onRetry, onMenu, onBrag }) {
    const back = el('div', 'modal-backdrop');
    const modal = el('div', 'modal');
    const isRecord = Storage.setBest(result.mode.id, result.timeMs);
    const best = Storage.getBest(result.mode.id);

    modal.innerHTML =
      `<h3 class="danger" style="color:var(--danger)">💀 ${esc(t(this.lang, 'gameOver'))}</h3>` +
      `<div class="dead-stick"><svg viewBox="0 0 64 64"><circle cx="32" cy="14" r="6" fill="#dff4ff"/><g stroke="#dff4ff" stroke-width="4" stroke-linecap="round" fill="none"><path d="M32 20 L26 40"/><path d="M32 24 L18 34"/><path d="M32 24 L46 30"/><path d="M26 40 L34 56"/><path d="M26 40 L16 50"/></g><ellipse cx="32" cy="12" rx="9" ry="3" fill="none" stroke="#dff4ff" stroke-width="2"/></svg></div>` +
      `<div class="result-label">${esc(t(this.lang, 'survived'))}</div>` +
      `<div class="result-time">${formatTime(result.timeMs)}<span style="font-size:0.4em">${esc(t(this.lang, 'seconds'))}</span></div>` +
      (isRecord ? `<div class="record-badge">★ ${esc(t(this.lang, 'newRecord'))}</div>` :
        `<div class="result-label">${esc(t(this.lang, 'best'))} ${formatTime(best)}s</div>`);

    const brag = el('button', 'btn', '📣 ' + esc(t(this.lang, 'brag')));
    brag.style.width = '100%';
    brag.addEventListener('click', onBrag);
    const row = el('div', 'btn-row even-2');
    const retry = el('button', 'btn danger', esc(t(this.lang, 'retry')));
    retry.addEventListener('click', onRetry);
    const menu = el('button', 'btn ghost', esc(t(this.lang, 'menu')));
    menu.addEventListener('click', onMenu);
    row.appendChild(retry);
    row.appendChild(menu);

    const wrap = el('div');
    wrap.style.cssText = 'width:min(420px,90vw);display:flex;flex-direction:column;gap:12px;margin-top:16px';
    wrap.appendChild(brag);
    wrap.appendChild(row);
    modal.appendChild(wrap);
    back.appendChild(modal);
    this.root.appendChild(back);
    if (isRecord) {
      this.audio.play('record');
    } else {
      this.audio.play('gameover');
    }
    return back;
  }

  /* ================= 分享面板 ================= */
  openShare(timeMs, onClose) {
    const back = el('div', 'modal-backdrop');
    const modal = el('div', 'modal');
    modal.innerHTML =
      `<h3>📣 ${esc(t(this.lang, 'shareTitle'))}</h3>` +
      `<p style="margin-bottom:2px">${esc(t(this.lang, 'shareNickname'))}</p>` +
      `<input id="share-nick" maxlength="20" placeholder="${esc(t(this.lang, 'shareNickname'))}" value="${esc(Storage.getNickname())}">`;

    const isMobile = 'ontouchstart' in window && /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);
    const grid = el('div', 'share-grid');
    const buildGrid = () => {
      grid.innerHTML = '';
      if (isMobile && navigator.share) {
        const nativeBtn = el('button', 'share-btn');
        nativeBtn.style.gridColumn = '1 / -1';
        nativeBtn.innerHTML = `<span class="ico" style="background:linear-gradient(135deg,#ffd166,#f08c2e)"><svg viewBox="0 0 24 24"><path d="M18 16.1c-.8 0-1.5.3-2 .8l-7.1-4.2c.1-.2.1-.5.1-.7s0-.5-.1-.7L16 7.2c.5.5 1.2.8 2 .8a3 3 0 100-6 3 3 0 00-3 3c0 .2 0 .5.1.7L8 9.8a3 3 0 100 4.4l7.1 4.2c-.1.2-.1.4-.1.6a3 3 0 103-2.9z"/></svg></span><span>Share</span>`;
        nativeBtn.addEventListener('click', () => {
          const nick = input.value;
          Storage.setNickname(nick);
          doShare('native', this.lang, timeMs, nick).then((r) => {
            if (r.ok) this.toast(t(this.lang, 'cardSaved'));
          });
        });
        grid.appendChild(nativeBtn);
      }
      PLATFORMS.forEach((p) => {
        const b = el('button', 'share-btn');
        b.innerHTML = `<span class="ico" style="background:${p.color}"><svg viewBox="0 0 24 24"><path d="${p.icon}"/></svg></span><span>${esc(p.label)}</span>`;
        b.addEventListener('click', () => {
          const nick = input.value;
          Storage.setNickname(nick);
          doShare(p.id, this.lang, timeMs, nick).then((r) => {
            if (r.kind === 'card-copied') this.toast(t(this.lang, 'cardSaved'));
          });
        });
        grid.appendChild(b);
      });
    };

    const input = modal.querySelector('#share-nick');
    buildGrid();

    const preview = el('img', 'share-card-preview');
    preview.alt = 'share card';
    const refreshPreview = () => {
      preview.src = buildShareCard(this.lang, timeMs, input.value).toDataURL('image/jpeg', 0.82);
    };
    input.addEventListener('input', refreshPreview);
    refreshPreview();

    const copyBtn = el('button', 'btn ghost', '🔗 ' + esc(t(this.lang, 'copyLink')));
    copyBtn.style.width = '100%';
    copyBtn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(GAME_URL); this.toast(t(this.lang, 'linkCopied')); } catch (e) {}
    });
    const closeBtn = el('button', 'btn', esc(t(this.lang, 'close')));
    closeBtn.style.width = '100%';
    closeBtn.addEventListener('click', () => { back.remove(); if (onClose) onClose(); });

    modal.appendChild(grid);
    modal.appendChild(preview);
    const wrap = el('div');
    wrap.style.cssText = 'display:flex;flex-direction:column;gap:10px;margin-top:6px';
    wrap.appendChild(copyBtn);
    wrap.appendChild(closeBtn);
    modal.appendChild(wrap);
    back.appendChild(modal);
    back.addEventListener('click', (e) => { if (e.target === back) back.remove(); });
    this.root.appendChild(back);
  }

  /* ================= 玩法说明 ================= */
  openHowTo(onClose) {
    const back = el('div', 'modal-backdrop');
    const modal = el('div', 'modal');
    modal.innerHTML = `<h3>${esc(t(this.lang, 'menuHowTo'))}</h3>` +
      `<ul class="steps">` +
      `<li><span class="no">1</span>${esc(t(this.lang, 'howToBody1'))}</li>` +
      `<li><span class="no">2</span>${esc(t(this.lang, 'howToBody2'))}</li>` +
      `<li><span class="no">3</span>${esc(t(this.lang, 'howToBody3'))}</li>` +
      `<li><span class="no">4</span>${esc(t(this.lang, 'howToBody4'))}</li>` +
      `</ul>`;
    const ok = el('button', 'btn', esc(t(this.lang, 'howToGotIt')));
    ok.style.width = '100%';
    ok.addEventListener('click', () => { back.remove(); if (onClose) onClose(); });
    modal.appendChild(ok);
    back.appendChild(modal);
    back.addEventListener('click', (e) => { if (e.target === back) back.remove(); });
    this.root.appendChild(back);
  }

  /* ================= Toast ================= */
  toast(msg) {
    if (!msg) return;
    let root = this.root.querySelector('#toast-root');
    if (!root) { root = el('div'); root.id = 'toast-root'; this.root.appendChild(root); }
    const tst = el('div', 'toast', esc(msg));
    root.appendChild(tst);
    setTimeout(() => {
      tst.classList.add('out');
      setTimeout(() => tst.remove(), 320);
    }, 1800);
  }

  /* ================= 域名锁遮罩 ================= */
  buildDomainLock() {
    const lock = el('div', 'domain-lock');
    lock.innerHTML =
      `<div><h2>${esc(t(this.lang, 'domainLockedTitle'))}</h2>` +
      `<p id="domain-countdown"></p></div>`;
    this.root.appendChild(lock);
    const slot = lock.querySelector('#domain-countdown');
    window.__nsdDomainTick = (left) => {
      slot.textContent = t(this.lang, 'domainLockedBody', { n: Math.max(0, left) });
    };
    return lock;
  }

  /* ================= 屏幕切换 ================= */
  showScreen(name) {
    for (const k in this.screens) {
      this.screens[k].classList.toggle('show', k === name);
    }
  }

  clearTransient() {
    // 清除结算/分享等临时模态
    [...this.root.querySelectorAll('.modal-backdrop')].forEach((m) => m.remove());
  }
}
