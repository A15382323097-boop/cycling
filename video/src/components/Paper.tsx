import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C} from '../theme';

/**
 * 纸纹颗粒 —— 复刻 style.css 的 body::before
 * feTurbulence 使用固定参数，渲染结果确定
 */
const GRAIN =
	"url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='140' height='140'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2'/%3E%3C/filter%3E%3Crect width='140' height='140' filter='url(%23n)' opacity='0.028'/%3E%3C/svg%3E\")";

export const Grain: React.FC = () => (
	<AbsoluteFill
		style={{
			backgroundImage: GRAIN,
			backgroundRepeat: 'repeat',
			pointerEvents: 'none',
		}}
	/>
);

export const Paper: React.FC<{
	color?: string;
	children?: React.ReactNode;
	style?: React.CSSProperties;
}> = ({color = C.paper, children, style}) => (
	<AbsoluteFill style={{background: color, ...style}}>{children}</AbsoluteFill>
);
