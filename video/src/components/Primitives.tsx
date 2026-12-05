import React from 'react';
import {C, F} from '../theme';

/**
 * 基础 UI 元件 —— 尺寸按约 1.46 倍放大自 style.css（站点卡片约 260px，视频卡片约 380px）
 */

/** 右箭头，替代「→」字符，避免字体缺字 */
export const ArrowRight: React.FC<{
	size?: number;
	color?: string;
	stroke?: number;
	style?: React.CSSProperties;
}> = ({size = 28, color = 'currentColor', stroke = 2.4, style}) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		style={{display: 'block', flexShrink: 0, ...style}}
	>
		<path d="M4 12h15" stroke={color} strokeWidth={stroke} strokeLinecap="round" />
		<path
			d="M13 6l6 6-6 6"
			stroke={color}
			strokeWidth={stroke}
			strokeLinecap="round"
			strokeLinejoin="round"
		/>
	</svg>
);

/** 信任条分隔符，复刻 CSS 的 content:"✳" */
export const Asterisk: React.FC<{
	size?: number;
	color?: string;
	opacity?: number;
}> = ({size = 16, color = C.green, opacity = 0.5}) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 24 24"
		fill="none"
		style={{display: 'block', flexShrink: 0, opacity}}
	>
		{[0, 45, 90, 135].map((a) => (
			<path
				key={a}
				d="M12 3.5v17"
				stroke={color}
				strokeWidth={2.4}
				strokeLinecap="round"
				transform={`rotate(${a} 12 12)`}
			/>
		))}
	</svg>
);

/** 等宽小标签 + 绿色短横前缀（.eyebrow） */
export const Eyebrow: React.FC<{
	children: React.ReactNode;
	color?: string;
	dashColor?: string;
	size?: number;
	style?: React.CSSProperties;
}> = ({children, color = C.muted, dashColor = C.green, size = 20, style}) => (
	<div
		style={{
			display: 'flex',
			alignItems: 'center',
			gap: 15,
			fontFamily: F.mono,
			fontSize: size,
			letterSpacing: '.22em',
			fontWeight: 600,
			textTransform: 'uppercase',
			color,
			...style,
		}}
	>
		<span
			style={{
				width: size * 1.7,
				height: Math.max(2, size * 0.15),
				background: dashColor,
				borderRadius: 2,
				display: 'inline-block',
				flexShrink: 0,
			}}
		/>
		{children}
	</div>
);

type TagVariant = 'plain' | 'moss' | 'red' | 'line';

const TAG_STYLE: Record<TagVariant, React.CSSProperties> = {
	plain: {background: C.mintSoft, color: C.green},
	moss: {background: C.mint, color: C.greenDeep},
	red: {background: C.vermilionSoft, color: '#a5301a'},
	line: {background: 'transparent', border: `1px solid ${C.lineStrong}`, color: C.inkSoft},
};

export const Tag: React.FC<{
	children: React.ReactNode;
	variant?: TagVariant;
	size?: number;
	style?: React.CSSProperties;
}> = ({children, variant = 'plain', size = 17, style}) => (
	<span
		style={{
			display: 'inline-flex',
			alignItems: 'center',
			gap: 7,
			fontSize: size,
			fontWeight: 600,
			padding: `${size * 0.3}px ${size * 0.6}px`,
			borderRadius: 999,
			whiteSpace: 'nowrap',
			fontFamily: F.sans,
			...TAG_STYLE[variant],
			...style,
		}}
	>
		{children}
	</span>
);

type BtnVariant = 'accent' | 'ink' | 'plain';

const BTN_STYLE: Record<BtnVariant, React.CSSProperties> = {
	accent: {background: C.green, borderColor: C.green, color: C.white},
	ink: {background: C.ink, borderColor: C.ink, color: C.paper},
	plain: {background: 'transparent', borderColor: C.lineStrong, color: C.inkSoft},
};

export const Btn: React.FC<{
	children: React.ReactNode;
	variant?: BtnVariant;
	size?: number;
	block?: boolean;
	style?: React.CSSProperties;
}> = ({children, variant = 'accent', size = 22, block = false, style}) => (
	<div
		style={{
			display: 'inline-flex',
			alignItems: 'center',
			justifyContent: 'center',
			gap: 12,
			border: '2px solid transparent',
			padding: `${size * 0.72}px ${size * 1.4}px`,
			borderRadius: 999,
			fontSize: size,
			fontWeight: 600,
			fontFamily: F.sans,
			whiteSpace: 'nowrap',
			width: block ? '100%' : undefined,
			boxSizing: 'border-box',
			...BTN_STYLE[variant],
			...style,
		}}
	>
		{children}
	</div>
);

/** 面板容器（.panel / .form-card） */
export const Panel: React.FC<{
	children: React.ReactNode;
	style?: React.CSSProperties;
	radius?: number;
}> = ({children, style, radius = 24}) => (
	<div
		style={{
			background: C.card,
			border: `1px solid ${C.line}`,
			borderRadius: radius,
			boxShadow: '0 12px 34px rgba(19,37,29,.07)',
			overflow: 'hidden',
			...style,
		}}
	>
		{children}
	</div>
);

/** 圆形头像（.mini-avatar / .avatar-chip） */
export const Avatar: React.FC<{
	children: React.ReactNode;
	size?: number;
	variant?: 'mint' | 'green';
	style?: React.CSSProperties;
}> = ({children, size = 30, variant = 'mint', style}) => (
	<span
		style={{
			width: size,
			height: size,
			borderRadius: '50%',
			background: variant === 'green' ? C.green : C.mint,
			color: variant === 'green' ? C.white : C.greenDeep,
			border: `1px solid ${variant === 'green' ? C.greenDeep : C.lineStrong}`,
			display: 'grid',
			placeItems: 'center',
			fontSize: size * 0.5,
			fontFamily: F.serif,
			flexShrink: 0,
			...style,
		}}
	>
		{children}
	</span>
);
