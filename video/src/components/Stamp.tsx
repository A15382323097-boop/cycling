import React from 'react';
import {Easing, interpolate} from 'remotion';
import {C, EASE, F} from '../theme';

/**
 * 盖章动画：加速砸向纸面 → 落定微弹 → 朱红/绿色印圈扩散
 * at = 落印帧（此时 scale 到达 1）
 */
export const Stamp: React.FC<{
	frame: number;
	at: number;
	children: React.ReactNode;
	color?: string;
	size?: number;
	rotate?: number;
	ringColor?: string;
	style?: React.CSSProperties;
}> = ({frame, at, children, color = C.green, size = 44, rotate = -6, ringColor, style}) => {
	// 砸下：加速
	const slam = interpolate(frame, [at - 9, at], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.slam,
	});
	const opacity = interpolate(frame, [at - 9, at - 4], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	// 落定后轻微回弹
	const settle = interpolate(frame, [at, at + 5, at + 11], [1, 0.955, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: Easing.out(Easing.quad),
	});
	const scale = (2.5 - 1.5 * slam) * settle;
	const rot = rotate - (1 - slam) * 10;

	// 印圈扩散
	const ring = interpolate(frame, [at, at + 22], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	return (
		<div
			style={{
				position: 'absolute',
				display: 'grid',
				placeItems: 'center',
				pointerEvents: 'none',
				...style,
			}}
		>
			{/* 扩散印圈 */}
			<div
				style={{
					position: 'absolute',
					width: 260,
					height: 260,
					borderRadius: '50%',
					border: `5px solid ${ringColor ?? color}`,
					opacity: (1 - ring) * 0.5 * (frame >= at ? 1 : 0),
					transform: `scale(${0.55 + ring * 1.5})`,
				}}
			/>
			{/* 印章本体 */}
			<div
				style={{
					opacity,
					transform: `rotate(${rot}deg) scale(${scale})`,
					border: `5px solid ${color}`,
					outline: `2px solid ${color}`,
					outlineOffset: 7,
					borderRadius: 16,
					padding: `${size * 0.34}px ${size * 0.72}px`,
					background: 'rgba(251,247,236,.94)',
					color,
					fontFamily: F.serif,
					fontWeight: 900,
					fontSize: size,
					letterSpacing: '.06em',
					whiteSpace: 'nowrap',
					boxShadow: '0 10px 30px rgba(19,37,29,.12)',
				}}
			>
				{children}
			</div>
		</div>
	);
};

/** 纸面震动：盖章瞬间的轻微抖动，返回 translate 值 */
export const paperShake = (frame: number, at: number, amp = 9) => {
	if (frame < at || frame > at + 9) return {x: 0, y: 0};
	const t = (frame - at) / 9;
	const decay = 1 - t;
	return {
		x: Math.sin(t * Math.PI * 5) * amp * 0.35 * decay,
		y: Math.cos(t * Math.PI * 6) * amp * decay,
	};
};
