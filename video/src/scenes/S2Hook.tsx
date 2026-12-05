import React from 'react';
import {AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {MaskLine, MintUnderline} from '../components/Kinetic';
import {Paper} from '../components/Paper';
import {COPY, SCENES} from '../config';
import {ITEMS} from '../data';
import {C, EASE, F, SHADOW} from '../theme';

const CARD_W = 216;
const CARD_H = CARD_W * 1.6;
const GAP = 22;
const GRID_LEFT = (1080 - (CARD_W * 4 + GAP * 3)) / 2;
const GRID_TOP = 760;
const TEXT_TOP = 290;
const PILE_CY = 1130;

/** 堆叠状态：相对画面中心的偏移与旋转 */
const PILE = [
	{dx: -168, dy: -112, r: -9},
	{dx: -42, dy: -150, r: 5},
	{dx: 96, dy: -96, r: -4},
	{dx: 182, dy: -140, r: 8},
	{dx: -132, dy: 74, r: 6},
	{dx: 4, dy: 112, r: -7},
	{dx: 128, dy: 62, r: 4},
	{dx: -22, dy: -18, r: -2},
];

/** 一句陈述：逐行遮罩揭示 + 出场淡出 */
const Statement: React.FC<{
	frame: number;
	from: number;
	to: number;
	lines: readonly React.ReactNode[];
	size: number;
	top: number;
}> = ({frame, from, to, lines, size, top}) => {
	if (frame < from - 1 || frame > to + 1) return null;
	const out = interpolate(frame, [to - 9, to], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.exit,
	});
	return (
		<div
			style={{
				position: 'absolute',
				top,
				left: 0,
				right: 0,
				textAlign: 'center',
				fontFamily: F.sans,
				fontSize: size,
				fontWeight: 800,
				lineHeight: 1.22,
				letterSpacing: '-0.03em',
				color: C.ink,
				opacity: 1 - out,
				transform: `translateY(${-out * 26}px)`,
			}}
		>
			{lines.map((l, i) => (
				<MaskLine key={i} frame={frame} start={from + i * 5} dur={18}>
					{l}
				</MaskLine>
			))}
		</div>
	);
};

/** S2 · 痛点 Hook（2–7s）：三句递进 + 8 张实拍封面卡片 */
export const S2Hook: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s2.dur;

	// 卡片：掉落堆叠 → 排成清单网格 → 压暗
	const toGrid = interpolate(frame, [50, 78], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const dim = interpolate(frame, [98, 118], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const exit = interpolate(frame, [dur - 12, dur], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.exit,
	});

	// 绿色虚线：把画面一分为二
	const line = interpolate(frame, [100, 124], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	return (
		<Paper>
			<AbsoluteFill style={{opacity: 1 - exit, transform: `translateY(${-exit * 40}px)`}}>
				{/* 卡片 */}
				{ITEMS.map((item, i) => {
					const col = i % 4;
					const row = Math.floor(i / 4);
					const gx = GRID_LEFT + col * (CARD_W + GAP);
					const gy = GRID_TOP + row * (CARD_H + GAP);
					const px = 540 - CARD_W / 2 + PILE[i].dx;
					const py = PILE_CY - CARD_H / 2 + PILE[i].dy;

					const drop = interpolate(frame, [2 + i * 2.2, 20 + i * 2.2], [0, 1], {
						extrapolateLeft: 'clamp',
						extrapolateRight: 'clamp',
						easing: EASE.enter,
					});

					const left = px + (gx - px) * toGrid;
					const top = py + (gy - py) * toGrid + (1 - drop) * 520;
					const rot = PILE[i].r * (1 - toGrid);

					return (
						<div
							key={item.reel}
							style={{
								position: 'absolute',
								left,
								top,
								width: CARD_W,
								height: CARD_H,
								borderRadius: 26,
								overflow: 'hidden',
								background: C.paper2,
								boxShadow: SHADOW.reel,
								opacity: drop * (1 - dim * 0.76),
								transform: `rotate(${rot}deg) scale(${1 - dim * 0.05})`,
							}}
						>
							<Img
								src={staticFile(`reels/${item.reel}.jpg`)}
								style={{
									width: '100%',
									height: '100%',
									objectFit: 'cover',
									display: 'block',
								}}
							/>
						</div>
					);
				})}

				{/* 绿色虚线：把两排卡片一分为二 */}
				<div
					style={{
						position: 'absolute',
						left: 90,
						right: 90,
						top: GRID_TOP + CARD_H + GAP / 2,
						borderTop: `4px dashed ${C.green}`,
						opacity: line * 0.75,
						transform: `scaleX(${line})`,
					}}
				/>

				{/* 三句陈述 */}
				<Statement frame={frame} from={2} to={48} lines={COPY.hook1} size={80} top={TEXT_TOP} />
				<Statement frame={frame} from={50} to={96} lines={COPY.hook2} size={80} top={TEXT_TOP} />

				{/* 第三句：字号更大，「信任」加 mint 高亮条 */}
				{frame >= 96 ? (
					<div
						style={{
							position: 'absolute',
							top: TEXT_TOP - 6,
							left: 0,
							right: 0,
							textAlign: 'center',
							fontFamily: F.sans,
							fontSize: 98,
							fontWeight: 800,
							lineHeight: 1.22,
							letterSpacing: '-0.035em',
							color: C.ink,
							opacity: 1 - exit,
						}}
					>
						<MaskLine frame={frame} start={98} dur={18}>
							{COPY.hook3[0]}
						</MaskLine>
						<MaskLine frame={frame} start={104} dur={18}>
							<span style={{position: 'relative', display: 'inline-block'}}>
								<span style={{color: C.green}}>是信任</span>
								<MintUnderline frame={frame} start={114} dur={16} height={24} bottom={12} />
							</span>
							<span>。</span>
						</MaskLine>
					</div>
				) : null}
			</AbsoluteFill>
		</Paper>
	);
};
