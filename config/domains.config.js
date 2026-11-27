/**
 * domains.config.js —— 域名锁配置。
 * 仅允许本地 localhost 与 pipygames.com 正常运行；
 * 其他域名加载完成后停留 3 秒自动跳转至 pipygames.com。
 * 该配置同时喂给公共 SDK（window.GameSDK.protect.guardDomain）作为兜底。
 */
export const DOMAINS = {
  allowedHosts: [
    'localhost', '127.0.0.1', '::1',
    'pipygames.com', 'www.pipygames.com',
  ],
  redirectUrl: 'https://pipygames.com',
  redirectDelayMs: 3000,
  allowIpLocalhost: true,   // 127.x / 192.168.x 等本地地址视为开发环境放行
};
