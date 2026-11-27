/**
 * ads.config.js —— 广告 SDK 预留配置位。
 * 接入正式广告账号时：填 placements.*.id、把 provider 从 'mock' 改为对应渠道、打开 enabled。
 * 频控：interstitialEveryRuns = 每N局结束插屏一次；minIntervalMs = 两次展示最小间隔。
 */
export const ADS = {
  enabled: true,            // 总开关（false 时全部走 mock/不展示）
  provider: 'mock',         // mock | y8bridge | custom
  placements: {
    gameoverInterstitial: { id: '', type: 'interstitial' },
    revive:               { id: '', type: 'rewarded' },
  },
  frequency: {
    interstitialEveryRuns: 3,
    minIntervalMs: 60000,
    firstRunNoAds: true,
  },
};
