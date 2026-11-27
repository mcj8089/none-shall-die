/**
 * levels.js —— 难度（赛道数）与每条赛道的主题舞台。
 * 原作代码内置 2/3/4/5 赛道四档（普通/噩梦/地狱/炼狱），此处全部开放。
 * 每条赛道是一个独立的"迷你舞台"，视觉主题不同，玩法参数完全一致。
 */

export const THEMES = {
  prairie: {
    id: 'prairie',
    skyTop: '#2b3a67', skyMid: '#e8875a', skyLow: '#ffd9a0',
    sun: { x: 0.78, y: 0.30, r: 34, color: '#ffe9b0', glow: 'rgba(255,214,140,0.55)' },
    layers: [
      { color: '#1d2749', parallax: 0.15, hills: 'far' },
      { color: '#2c3a63', parallax: 0.35, hills: 'mid' },
      { color: '#16203c', parallax: 0.60, hills: 'near' },
    ],
    ground: { top: '#3d4f7c', body: '#131b33', edge: '#8fa7ff' },
    props: ['grass', 'trees'],
    particle: { color: 'rgba(255,222,170,0.8)', kind: 'firefly', count: 7 },
    obstacle: 'crate',
  },
  desert: {
    id: 'desert',
    skyTop: '#5a2b4f', skyMid: '#c8563e', skyLow: '#f5b06a',
    sun: { x: 0.22, y: 0.34, r: 30, color: '#ffd28a', glow: 'rgba(255,150,90,0.5)' },
    layers: [
      { color: '#3d1f42', parallax: 0.15, hills: 'dunes' },
      { color: '#57283f', parallax: 0.35, hills: 'dunes' },
      { color: '#2a1430', parallax: 0.60, hills: 'dunes' },
    ],
    ground: { top: '#7c4a3d', body: '#241019', edge: '#ffb073' },
    props: ['cactus', 'rocks'],
    particle: { color: 'rgba(255,200,140,0.7)', kind: 'dust', count: 9 },
    obstacle: 'barrel',
  },
  city: {
    id: 'city',
    skyTop: '#0d1030', skyMid: '#27306b', skyLow: '#545a9e',
    sun: { x: 0.62, y: 0.26, r: 26, color: '#dfe8ff', glow: 'rgba(190,205,255,0.45)', moon: true },
    layers: [
      { color: '#11142e', parallax: 0.15, hills: 'skyline' },
      { color: '#1a1f45', parallax: 0.35, hills: 'skyline' },
      { color: '#0a0c22', parallax: 0.60, hills: 'skyline' },
    ],
    ground: { top: '#2a3060', body: '#0a0d1e', edge: '#6ee7ff' },
    props: ['lamps', 'windows'],
    particle: { color: 'rgba(140,220,255,0.8)', kind: 'spark', count: 6 },
    obstacle: 'crate',
  },
  volcano: {
    id: 'volcano',
    skyTop: '#1c0a14', skyMid: '#5e1420', skyLow: '#a03a22',
    sun: { x: 0.40, y: 0.22, r: 0, color: '#000', glow: 'rgba(0,0,0,0)' },
    layers: [
      { color: '#2a0d18', parallax: 0.15, hills: 'peaks' },
      { color: '#3d1119', parallax: 0.35, hills: 'peaks' },
      { color: '#180510', parallax: 0.60, hills: 'peaks' },
    ],
    ground: { top: '#4a1d22', body: '#12040a', edge: '#ff7a45' },
    props: ['lava-cracks', 'embers'],
    particle: { color: 'rgba(255,140,60,0.9)', kind: 'ember', count: 10 },
    obstacle: 'spikeblock',
  },
  inferno: {
    id: 'inferno',
    skyTop: '#0c0310', skyMid: '#42081c', skyLow: '#7e1e1e',
    sun: { x: 0.85, y: 0.24, r: 0, color: '#000', glow: 'rgba(0,0,0,0)' },
    layers: [
      { color: '#26081a', parallax: 0.15, hills: 'jagged' },
      { color: '#380b1c', parallax: 0.35, hills: 'jagged' },
      { color: '#120310', parallax: 0.60, hills: 'jagged' },
    ],
    ground: { top: '#3a0f1c', body: '#0c0208', edge: '#ff4d6d' },
    props: ['bones', 'lava-cracks'],
    particle: { color: 'rgba(255,90,90,0.9)', kind: 'ember', count: 12 },
    obstacle: 'spikeblock',
  },
  glacier: {
    id: 'glacier',
    skyTop: '#0e2438', skyMid: '#2a6486', skyLow: '#9fd8e8',
    sun: { x: 0.18, y: 0.28, r: 30, color: '#f4ffff', glow: 'rgba(210,245,255,0.55)' },
    layers: [
      { color: '#123049', parallax: 0.15, hills: 'icepeaks' },
      { color: '#1b4560', parallax: 0.35, hills: 'icepeaks' },
      { color: '#0a1c2c', parallax: 0.60, hills: 'icepeaks' },
    ],
    ground: { top: '#2f6f8f', body: '#08161f', edge: '#aef4ff' },
    props: ['ice-crystals', 'snowdrift'],
    particle: { color: 'rgba(220,250,255,0.9)', kind: 'snow', count: 11 },
    obstacle: 'iceblock',
  },
};

/**
 * 模式定义。lanes = 原作 c(n) 的赛道数；逐赛道机制与原作完全一致。
 * themeOrder：赛道从上到下依次套用的舞台主题。
 */
export const MODES = [
  { id: 2, lanes: 2, key: 'classic',  themeOrder: ['prairie', 'desert'] },
  { id: 3, lanes: 3, key: 'nightmare', themeOrder: ['prairie', 'city', 'desert'] },
  { id: 4, lanes: 4, key: 'hell',     themeOrder: ['prairie', 'city', 'volcano', 'glacier'] },
  { id: 5, lanes: 5, key: 'inferno',  themeOrder: ['prairie', 'city', 'volcano', 'glacier', 'inferno'] },
];

export const THEME_MAP = THEMES;
