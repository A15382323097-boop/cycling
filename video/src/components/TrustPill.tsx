import React from 'react';
import {interpolate} from 'remotion';
import {C, EASE, F} from '../theme';
import {Asterisk} from './Primitives';

/**
 * 信任药丸（.trust-pill）—— 横向单行版本
 */
export const TrustPill: React.FC<{
	items: string[];
	size?: number;
	style?: React.CSSProperties;
}> = ({items, size = 22, style}) => (
	<div
		style={{
			display: 'inline-flex',
			alignItems: 'center',
			gap: size * 0.85,
			background: C.trust,
			color: C.green,
			borderRadius: 999,
			padding: `${size * 0.62}px ${size * 1.5}px`,
			fontSize: size,
			fontWeight: 600,
			lineHeight: 1.5,
			fontFamily: F.sans,
			whiteSpace: 'nowrap',
			...style,
		}}
	>
		{items.map((t, i) => (
			<React.Fragment key={t}>
				{i > 0 ? <Asterisk size={size * 0.72} /> : null}
				<span>{t}</span>
			</React.Fragment>
		))}
	</div>
);

/**
 * 信任条目竖排版本 —— 每条独立药丸，逐条点亮
 * active: 当前高亮的条目索引（-1 表示无）
 */
export const TrustList: React.FC<{
	items: string[];
	frame: number;
	start: number;
	stagger?: number;
	size?: number;
}> = ({items, frame, start, stagger = 12, size = 26}) => (
	<div style={{display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start'}}>
		{items.map((t, i) => {
			const p = interpolate(frame, [start + i * stagger, start + i * stagger + 18], [0, 1], {
				extrapolateLeft: 'clamp',
				extrapolateRight: 'clamp',
				easing: EASE.enter,
			});
			// 点亮瞬间的绿色闪光
			const flash = interpolate(
				frame,
				[start + i * stagger + 6, start + i * stagger + 18, start + i * stagger + 40],
				[0, 1, 0],
				{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
			);
			return (
				<div
					key={t}
					style={{
						display: 'inline-flex',
						alignItems: 'center',
						gap: 14,
						background: C.trust,
						color: C.green,
						borderRadius: 999,
						padding: `${size * 0.55}px ${size * 1.25}px`,
						fontSize: size,
						fontWeight: 600,
						fontFamily: F.sans,
						opacity: p,
						transform: `translateY(${(1 - p) * 22}px)`,
						boxShadow: `0 0 0 ${flash * 5}px rgba(20,101,74,${flash * 0.28})`,
					}}
				>
					<Asterisk size={size * 0.72} opacity={0.75} />
					{t}
				</div>
			);
		})}
	</div>
);
