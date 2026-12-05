import React from 'react';
import {C} from '../theme';
import {LOCKUP_VIEWBOX, MARK_ARC, MARK_ARROW, WORDMARK} from './logoPaths';

/** 标志图形：环形箭头。圆心在原点，半径 30.5（含描边 36） */
export const LogoMark: React.FC<{
	size: number;
	color?: string;
	style?: React.CSSProperties;
}> = ({size, color = C.green, style}) => (
	<svg
		width={size}
		height={size}
		viewBox="-36 -36 72 72"
		fill="none"
		style={{display: 'block', flexShrink: 0, ...style}}
	>
		<path d={MARK_ARC} stroke={color} strokeWidth={11} fill="none" />
		<path d={MARK_ARROW} fill={color} />
	</svg>
);

/** 字标 "Cycling"。原始比例 302 × 98 */
export const LogoWordmark: React.FC<{
	height: number;
	color?: string;
	style?: React.CSSProperties;
}> = ({height, color = C.green, style}) => (
	<svg
		width={(height * 302) / 98}
		height={height}
		viewBox="-2 -76 302 98"
		fill="none"
		style={{display: 'block', flexShrink: 0, ...style}}
	>
		<path d={WORDMARK} fill={color} />
	</svg>
);

/** 图形 + 字标横排，与 logo-primary.svg 完全一致 */
export const LogoLockup: React.FC<{
	height: number;
	color?: string;
	style?: React.CSSProperties;
}> = ({height, color = C.green, style}) => (
	<svg
		width={(height * 416) / 126}
		height={height}
		viewBox={LOCKUP_VIEWBOX}
		fill="none"
		style={{display: 'block', flexShrink: 0, ...style}}
	>
		<g transform="translate(36.00 -34.65)">
			<path d={MARK_ARC} stroke={color} strokeWidth={11} fill="none" />
			<path d={MARK_ARROW} fill={color} />
		</g>
		<g transform="translate(87.37 0)">
			<path d={WORDMARK} fill={color} />
		</g>
	</svg>
);

/** 首页 CTA 区块与认证页的轮辐线稿（wheel-bg） */
export const WheelArt: React.FC<{
	size: number;
	color?: string;
	opacity?: number;
	rotation?: number;
	style?: React.CSSProperties;
}> = ({size, color = C.paper, opacity = 0.1, rotation = 0, style}) => (
	<svg
		width={size}
		height={size}
		viewBox="0 0 100 100"
		fill="none"
		style={{
			display: 'block',
			opacity,
			transform: `rotate(${rotation}deg)`,
			...style,
		}}
	>
		<circle cx="50" cy="50" r="48" stroke={color} strokeWidth="1" />
		<circle cx="50" cy="50" r="38" stroke={color} strokeWidth="1" />
		<circle cx="50" cy="50" r="6" stroke={color} strokeWidth="1.4" />
		<path
			d="M50 2v96M2 50h96M16 16l68 68M84 16L16 84"
			stroke={color}
			strokeWidth=".8"
		/>
	</svg>
);
