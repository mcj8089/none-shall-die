/**
 * locales.js —— 中英双语文案。默认语言 English，由 game.config / URL ?lang= 控制。
 * 同一页面只渲染单一语言，禁止混排。
 */

export const DEFAULT_LANG = 'en';

export const LOCALES = {
  en: {
    gameTitle: 'NONE SHALL DIE',
    tagline: 'Every lane. Every second. Keep them all alive.',

    loading: 'Warming up the stage…',
    loadingAssets: 'Painting the world…',
    tapToStart: 'TAP TO START',

    menuHowTo: 'How to play',
    menuStart: 'Start Game',
    difficulty: 'Choose your chaos',
    modeClassic: 'Classic',
    modeNightmare: 'Nightmare',
    modeHell: 'Hell',
    modeInferno: 'Inferno',
    modeLanes: '{n} runners',
    dontPress: 'Do NOT press',
    dontPressToast: 'I warned you… 😵',

    howToBody1: 'Each strip is a runner sprinting for his life.',
    howToBody2: 'Tap a strip to make THAT runner leap over the crate.',
    howToBody3: 'One touch = one dead runner. None shall die!',
    howToBody4: 'On keyboard: ↑ / Space jumps the top strip, ↓ the bottom one, number keys 1-9 pick any strip directly.',
    howToGotIt: 'Got it!',

    best: 'Best',
    newRecord: 'NEW RECORD!',

    tutorialTap: 'Tap the highlighted strip to jump!',
    tutorialKeys: 'Keyboard: ↑ / Space = top strip · ↓ = bottom strip · 1-9 = pick a strip',
    tutorialAll: 'Every strip counts — keep them ALL alive!',

    gameOver: 'A RUNNER DIED',
    survived: 'You kept them alive for',
    seconds: 's',
    retry: 'Retry',
    menu: 'Menu',
    brag: 'Brag',

    shareTitle: 'None Shall Die',
    shareInvite: '@{name} survived {time}s and challenges you to beat it!',
    shareDefault: 'Can you keep every runner alive? I survived {time}s!',
    shareNickname: 'Your nickname',
    sharePick: 'Share to',
    copyLink: 'Copy link',
    linkCopied: 'Link copied!',
    cardSaved: 'Share card saved!',
    close: 'Close',
    cancel: 'Cancel',

    muted: 'Sound off',
    unmuted: 'Sound on',

    domainLockedTitle: 'Domain not authorized',
    domainLockedBody: 'This game can only run on pipygames.com. Redirecting in {n}s…',
  },

  zh: {
    gameTitle: '一个都不能死',
    tagline: '每一条赛道，每一秒钟，一个都不能死。',

    loading: '正在热身…',
    loadingAssets: '正在布置舞台…',
    tapToStart: '点击开始',

    menuHowTo: '玩法说明',
    menuStart: '开始游戏',
    difficulty: '选择难度',
    modeClassic: '普通',
    modeNightmare: '噩梦',
    modeHell: '地狱',
    modeInferno: '炼狱',
    modeLanes: '{n} 条赛道',
    dontPress: '别点这里',
    dontPressToast: '都说了别点…… 😵',

    howToBody1: '每一条赛道上都有一个拼命奔跑的小人。',
    howToBody2: '点击对应赛道，让那个小人跳过箱子。',
    howToBody3: '碰到箱子就没了——一个都不能死！',
    howToBody4: '键盘玩家：↑/空格 跳最上条赛道，↓ 跳最下条，数字键 1-9 直接选择任意赛道。',
    howToGotIt: '明白了！',

    best: '最佳',
    newRecord: '新纪录！',

    tutorialTap: '点击高亮的赛道，让小人跳起来！',
    tutorialKeys: '键盘：↑/空格 = 最上条 · ↓ = 最下条 · 数字键 1-9 选择赛道',
    tutorialAll: '每条赛道都要照顾——一个都不能死！',

    gameOver: '有小人倒下了',
    survived: '你守护了',
    seconds: '秒',
    retry: '再来一局',
    menu: '返回菜单',
    brag: '炫耀一下',

    shareTitle: '一个都不能死',
    shareInvite: '@{name} 活过了 {time} 秒，快来挑战他！',
    shareDefault: '你能让所有小人都活下来吗？我坚持了 {time} 秒！',
    shareNickname: '你的昵称',
    sharePick: '分享到',
    copyLink: '复制链接',
    linkCopied: '链接已复制！',
    cardSaved: '分享卡片已保存！',
    close: '关闭',
    cancel: '取消',

    muted: '已静音',
    unmuted: '声音开启',

    domainLockedTitle: '域名未授权',
    domainLockedBody: '本游戏仅允许在 pipygames.com 运行，{n} 秒后跳转…',
  },
};

export function t(lang, key, params) {
  const dict = LOCALES[lang] || LOCALES[DEFAULT_LANG];
  let s = dict[key] != null ? dict[key] : (LOCALES.en[key] || key);
  if (params) {
    for (const k of Object.keys(params)) s = s.replace('{' + k + '}', params[k]);
  }
  return s;
}
