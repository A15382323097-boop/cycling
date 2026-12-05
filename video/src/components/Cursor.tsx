import React from 'react';
import {interpolate} from 'remotion';
import {C, EASE} from '../theme';

type Pt = {f: number; x: number; y: number};

/**
 * 平滑光标（重建路径，不使用原始录屏）+ 点击涟漪
 * path 中的坐标为画布绝对坐标
 */
export const Cursor: React.FC<{
	frame: number;
	path: Pt[];
	clicks?: number[];
	showFrom?: number;
	showTo?: number;
	size?: number;
}> = ({frame, path, clicks = [], showFrom, showTo, size = 54}) => {
	if (path.length === 0) return null;
	if (showFrom !== undefined && frame < showFrom) return null;
	if (showTo !== undefined && frame > showTo) return null;

	const input = path.map((p) => p.f);
	const xs = path.map((p) => p.x);
	const ys = path.map((p) => p.y);

	const x = interpolate(frame, input, xs, {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const y = interpolate(frame, input, ys, {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});

	const opacity = interpolate(
		frame,
		[showFrom ?? path[0].f, (showFrom ?? path[0].f) + 8],
		[0, 1],
		{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
	);

	return (
		<div style={{position: 'absolute', left: 0, top: 0, pointerEvents: 'none', opacity}}>
			{clicks.map((c) => {
				const p = interpolate(frame, [c, c + 18], [0, 1], {
					extrapolateLeft: 'clamp',
					extrapolateRight: 'clamp',
					easing: EASE.enter,
				});
				if (frame < c || p >= 1) return null;
				return (
					<div
						key={c}
						style={{
							position: 'absolute',
							left: x - 70,
							top: y - 70,
							width: 140,
							height: 140,
							borderRadius: '50%',
							border: `4px solid ${C.green}`,
							background: 'rgba(20,101,74,.10)',
							opacity: (1 - p) * 0.85,
							transform: `scale(${0.25 + p * 0.95})`,
						}}
					/>
				);
			})}
			{/* 指针：按下时略微缩小 */}
			<svg
				width={size}
				height={size}
				viewBox="0 0 24 24"
				style={{
					position: 'absolute',
					left: x - size * 0.18,
					top: y - size * 0.08,
					transform: `scale(${clicks.some((c) => frame >= c && frame <= c + 4) ? 0.88 : 1})`,
					transformOrigin: '20% 10%',
					filter: 'drop-shadow(0 6px 10px rgba(19,37,29,.28))',
				}}
			>
				<path
					d="M4 2.5l15.5 9.2-6.9 1.5 4.2 7.3-2.9 1.7-4.2-7.4L4 19.5z"
					fill="#fff"
					stroke={C.ink}
					strokeWidth={1.5}
					strokeLinejoin="round"
				/>
			</svg>
		</div>
	);
};
