import React from 'react';
import {interpolate} from 'remotion';
import {C, EASE, F} from '../theme';

/**
 * 订单四段 stepper（.stepper）
 * progress: 0..3 的浮点数，表示当前推进到第几段
 */
export const Stepper: React.FC<{
	steps: string[];
	progress: number;
	width: number;
}> = ({steps, progress, width}) => {
	const cur = Math.min(steps.length - 1, Math.floor(progress));
	const frac = progress - cur;

	return (
		<div
			style={{
				width,
				display: 'grid',
				gridTemplateColumns: `repeat(${steps.length}, 1fr)`,
				border: `1px solid ${C.line}`,
				background: C.card,
				borderRadius: 21,
				overflow: 'hidden',
				fontFamily: F.sans,
			}}
		>
			{steps.map((s, i) => {
				const isDone = i < cur;
				const isCur = i === cur;
				// 当前段从 pending 色过渡到深绿
				const fill = isCur ? interpolate(frac, [0, 0.35], [0, 1], {
					extrapolateLeft: 'clamp',
					extrapolateRight: 'clamp',
					easing: EASE.enter,
				}) : 0;
				const bg = isDone ? C.mint : isCur ? C.green : 'transparent';
				const color = isDone ? C.greenDeep : isCur ? C.white : C.muted;
				return (
					<div
						key={s}
						style={{
							padding: '21px 10px',
							textAlign: 'center',
							fontSize: 17,
							color,
							background: bg,
							borderRight: i === steps.length - 1 ? 'none' : `1px solid ${C.line}`,
							position: 'relative',
							overflow: 'hidden',
						}}
					>
						{/* 当前段的高亮扫入 */}
						{isCur ? (
							<span
								style={{
									position: 'absolute',
									inset: 0,
									background: C.green,
									transformOrigin: 'left center',
									transform: `scaleX(${fill})`,
								}}
							/>
						) : null}
						<span style={{position: 'relative'}}>
							<b
								style={{
									display: 'block',
									fontSize: 21,
									color: 'inherit',
									marginBottom: 3,
									fontWeight: 700,
								}}
							>
								{s}
							</b>
						</span>
					</div>
				);
			})}
		</div>
	);
};

/**
 * 聊天气泡（.msg / .bubble）
 */
type BubbleVariant = 'theirs' | 'mine' | 'system' | 'blocked';

const BUBBLE: Record<BubbleVariant, React.CSSProperties> = {
	theirs: {
		background: C.card,
		border: `1px solid ${C.line}`,
		color: C.ink,
		borderRadius: '22px 22px 22px 6px',
	},
	mine: {
		background: C.green,
		border: `1px solid ${C.green}`,
		color: C.white,
		borderRadius: '22px 22px 6px 22px',
	},
	system: {
		background: 'transparent',
		border: `1px dashed ${C.lineStrong}`,
		color: C.muted,
		borderRadius: 30,
		padding: '6px 18px',
		fontSize: 17,
	},
	blocked: {
		background: C.vermilionSoft,
		border: `2px dashed ${C.vermilion}`,
		color: '#8f2b17',
		borderRadius: '22px 22px 6px 22px',
	},
};

export const Bubble: React.FC<{
	children: React.ReactNode;
	variant: BubbleVariant;
	who?: string;
	maxWidth?: number;
	style?: React.CSSProperties;
}> = ({children, variant, who, maxWidth = 620, style}) => {
	const align =
		variant === 'mine' || variant === 'blocked'
			? 'flex-end'
			: variant === 'system'
				? 'center'
				: 'flex-start';

	return (
		<div
			style={{
				display: 'flex',
				flexDirection: 'column',
				gap: 5,
				maxWidth: variant === 'system' ? 860 : maxWidth,
				alignItems: align,
				alignSelf: align,
				fontFamily: F.sans,
				...style,
			}}
		>
			{who ? (
				<span style={{fontSize: 15, color: C.muted, letterSpacing: '.05em'}}>{who}</span>
			) : null}
			<div
				style={{
					padding: '16px 22px',
					fontSize: 21,
					lineHeight: 1.6,
					...BUBBLE[variant],
				}}
			>
				{children}
			</div>
		</div>
	);
};

/**
 * 浏览器地址栏 —— 在竖屏里用最省空间的方式表明「这是一个网站」
 */
export const BrowserBar: React.FC<{
	url: string;
	style?: React.CSSProperties;
}> = ({url, style}) => (
	<div
		style={{
			height: 78,
			display: 'flex',
			alignItems: 'center',
			gap: 18,
			padding: '0 40px',
			background: 'rgba(244,239,225,.92)',
			borderBottom: `1px solid ${C.line}`,
			...style,
		}}
	>
		<div style={{display: 'flex', gap: 10}}>
			{['#E3DDCE', '#E3DDCE', '#E3DDCE'].map((c, i) => (
				<span
					key={i}
					style={{width: 16, height: 16, borderRadius: '50%', background: c}}
				/>
			))}
		</div>
		<div
			style={{
				flex: 1,
				display: 'flex',
				alignItems: 'center',
				gap: 12,
				background: C.card,
				border: `1px solid ${C.line}`,
				borderRadius: 999,
				padding: '10px 22px',
				fontFamily: F.mono,
				fontSize: 21,
				color: C.inkSoft,
				letterSpacing: '.02em',
			}}
		>
			<svg width={20} height={20} viewBox="0 0 24 24" fill="none">
				<rect x="5" y="11" width="14" height="9" rx="2" stroke={C.green} strokeWidth={1.8} />
				<path
					d="M8.5 11V8a3.5 3.5 0 017 0v3"
					stroke={C.green}
					strokeWidth={1.8}
					strokeLinecap="round"
				/>
			</svg>
			{url}
		</div>
	</div>
);

/**
 * 数字滚动（count-up）
 */
export const CountUp: React.FC<{
	frame: number;
	start: number;
	dur?: number;
	value: number;
	format?: (n: number) => string;
}> = ({frame, start, dur = 30, value, format}) => {
	const p = interpolate(frame, [start, start + dur], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});
	const n = Math.round(value * p);
	return <>{format ? format(n) : n.toLocaleString('en-US')}</>;
};

/** 打字机：按字符数逐步显示 */
export const Typed: React.FC<{
	frame: number;
	start: number;
	text: string;
	cps?: number;
	caret?: boolean;
}> = ({frame, start, text, cps = 30, caret = true}) => {
	const n = Math.max(0, Math.min(text.length, Math.floor(((frame - start) / 30) * cps)));
	const done = n >= text.length;
	return (
		<>
			{text.slice(0, n)}
			{caret && !done && frame >= start ? (
				<span
					style={{
						display: 'inline-block',
						width: 3,
						height: '1em',
						background: C.green,
						marginLeft: 3,
						verticalAlign: '-0.12em',
					}}
				/>
			) : null}
		</>
	);
};
