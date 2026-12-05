import {Easing} from 'remotion';

/**
 * 色板、字体、圆角、阴影、缓动 —— 全部取自 prototype/assets/style.css
 * 视频调色与动效曲线的唯一依据
 */
export const C = {
	paper: '#F4EFE1',
	paper2: '#ECE5D6',
	card: '#FBF7EC',
	ink: '#13251D',
	inkSoft: '#3E4B43',
	muted: '#7C8B80',
	line: '#E3DDCE',
	lineStrong: '#CFC6B2',
	green: '#14654A',
	greenDeep: '#0E3A2A',
	mint: '#CFE3D6',
	mintSoft: '#E6EFE8',
	vermilion: '#D9482B',
	vermilionSoft: '#F6DFD8',
	trust: '#DCE9DF',
	white: '#FFFFFF',
	/** 深色区块上的纸色文字 */
	paperOnDark: 'rgba(245,240,230,1)',
	paperOnDarkSoft: 'rgba(245,240,230,.65)',
	paperOnDarkFaint: 'rgba(245,240,230,.5)',
} as const;

export const F = {
	sans: '"Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif',
	serif: '"Noto Serif SC", "Songti SC", "STSong", "Noto Serif CJK SC", Georgia, serif',
	mono: 'Consolas, "SFMono-Regular", "Liberation Mono", monospace',
} as const;

/** 画布与安全区 */
export const W = 1080;
export const H = 1920;
export const SAFE_X = 72;
export const SAFE_TOP = 120;
export const SAFE_BOTTOM = 120;
export const CONTENT_W = W - SAFE_X * 2;

/** 圆角（按 1.46 倍放大自站点） */
export const R = {
	card: 24,
	reel: 32,
	modal: 38,
	input: 18,
	pill: 999,
} as const;

export const SHADOW = {
	soft: '0 12px 34px rgba(19,37,29,.07)',
	hover: '0 20px 48px rgba(19,37,29,.12)',
	reel: '0 26px 58px rgba(19,37,29,.14)',
	dialog: '0 58px 130px rgba(10,30,22,.45)',
} as const;

/** 缓动：入场「快进慢落」，同层转场利落 */
export const EASE = {
	enter: Easing.bezier(0.22, 1, 0.36, 1),
	reveal: Easing.bezier(0.2, 0.7, 0.2, 1),
	modal: Easing.bezier(0.2, 0.8, 0.2, 1),
	exit: Easing.bezier(0.65, 0, 0.35, 1),
	/** 盖章：加速砸向纸面 */
	slam: Easing.bezier(0.55, 0, 0.95, 0.45),
	ui: Easing.bezier(0.2, 0, 0, 1),
} as const;

export const SPRING = {
	snappy: {stiffness: 400, damping: 30, mass: 1},
	standard: {stiffness: 300, damping: 20, mass: 1},
	gentle: {stiffness: 120, damping: 14, mass: 1},
} as const;

/** 120 BPM → 每拍 15 帧；所有场景边界落在整秒 */
export const BPM = 120;
export const FRAMES_PER_BEAT = 15;
