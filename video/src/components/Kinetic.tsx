import React from 'react';
import {interpolate} from 'remotion';
import {C, EASE} from '../theme';

/** 遮罩逐行揭示：文字从下方滑入 */
export const MaskLine: React.FC<{
	frame: number;
	start: number;
	dur?: number;
	children: React.ReactNode;
	style?: React.CSSProperties;
	inner?: React.CSSProperties;
}> = ({frame, start, dur = 20, children, style, inner}) => {
	const p = interpolate(frame, [start, start + dur], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});
	return (
		<div style={{overflow: 'hidden', paddingBottom: '0.12em', marginBottom: '-0.12em', ...style}}>
			<div style={{transform: `translateY(${(1 - p) * 108}%)`, ...inner}}>{children}</div>
		</div>
	);
};

/** 淡入上移（.reveal） */
export const FadeUp: React.FC<{
	frame: number;
	start: number;
	dur?: number;
	dist?: number;
	children: React.ReactNode;
	style?: React.CSSProperties;
}> = ({frame, start, dur = 18, dist = 26, children, style}) => {
	const p = interpolate(frame, [start, start + dur], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});
	return (
		<div
			style={{
				opacity: p,
				transform: `translateY(${(1 - p) * dist}px)`,
				...style,
			}}
		>
			{children}
		</div>
	);
};

/** mint 高亮条，从左向右擦出（复刻 .hero h1 em::after） */
export const MintUnderline: React.FC<{
	frame: number;
	start: number;
	dur?: number;
	height?: number;
	bottom?: number;
	color?: string;
	style?: React.CSSProperties;
}> = ({frame, start, dur = 16, height = 18, bottom = 10, color = C.mint, style}) => {
	const p = interpolate(frame, [start, start + dur], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});
	return (
		<span
			style={{
				position: 'absolute',
				left: -4,
				right: -4,
				bottom,
				height,
				background: color,
				opacity: 0.85,
				borderRadius: 6,
				zIndex: -1,
				transformOrigin: 'left center',
				transform: `scaleX(${p})`,
				...style,
			}}
		/>
	);
};

/** 场景出场：整体上移淡出。返回 opacity 与 translateY（px），便于与其他位移叠加 */
export const sceneExit = (frame: number, dur: number, exitFrames = 12) => {
	const p = interpolate(frame, [dur - exitFrames, dur], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.exit,
	});
	return {
		opacity: 1 - p,
		translateY: -p * 48,
	};
};
