import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {FadeUp, MaskLine, MintUnderline, sceneExit} from '../components/Kinetic';
import {Paper} from '../components/Paper';
import {Btn} from '../components/Primitives';
import {ReelRail} from '../components/Reel';
import {TrustPill} from '../components/TrustPill';
import {BrowserBar} from '../components/Widgets';
import {COPY, SCENES} from '../config';
import {ITEMS} from '../data';
import {C, EASE, F, SAFE_X} from '../theme';

const CARD_W = 360;
const GAP = 30;
const STEP = CARD_W + GAP;
const RAIL_TOP = 790;
const BASE_SCROLL = CARD_W * 0.45; // 复刻 reels.js 的初始 scrollLeft
const DRIFT = 2.6; // px / 帧
const LOOP = STEP * ITEMS.length;

/** S3 · 产品亮相（7–14s）：信任条 → 标题 → 实拍卡片轨 → 搜索栏 */
export const S3Reveal: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s3.dur;
	const exit = sceneExit(frame, dur, 10);

	// 卡片轨：从右侧扫入后持续向左漂移
	const sweep = interpolate(frame, [40, 76], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const scroll = (BASE_SCROLL + Math.max(0, frame - 40) * DRIFT) % LOOP;
	const offsetX = (1 - sweep) * 1250;

	const railOpacity = interpolate(frame, [38, 52], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<Paper>
			<AbsoluteFill style={{opacity: exit.opacity, transform: `translateY(${exit.translateY}px)`}}>
				{/* 地址栏 */}
				<FadeUp frame={frame} start={0} dur={16} dist={-30}>
					<BrowserBar
						url={COPY.url}
						style={{
							position: 'absolute',
							top: 120,
							left: SAFE_X,
							right: SAFE_X,
							borderRadius: 999,
							border: `1px solid ${C.line}`,
							background: C.card,
						}}
					/>
				</FadeUp>

				{/* 信任条 */}
				<div
					style={{
						position: 'absolute',
						top: 228,
						left: 0,
						right: 0,
						display: 'flex',
						justifyContent: 'center',
					}}
				>
					<FadeUp frame={frame} start={6} dur={18} dist={-26}>
						<TrustPill items={[COPY.trust[0], COPY.trust[1]]} size={23} />
					</FadeUp>
				</div>

				{/* 主标题 */}
				<div
					style={{
						position: 'absolute',
						top: 352,
						left: 0,
						right: 0,
						textAlign: 'center',
						fontFamily: F.sans,
						fontSize: 106,
						fontWeight: 800,
						lineHeight: 1.04,
						letterSpacing: '-0.035em',
						color: C.ink,
					}}
				>
					<MaskLine frame={frame} start={14} dur={20}>
						{COPY.heroTitle[0]}
					</MaskLine>
					<MaskLine frame={frame} start={20} dur={20}>
						<span style={{position: 'relative', display: 'inline-block'}}>
							<span style={{color: C.green}}>骑</span>
							<MintUnderline frame={frame} start={36} dur={16} height={24} bottom={12} />
						</span>
						{COPY.heroTitle[1].slice(1)}
					</MaskLine>
				</div>

				{/* 副标 */}
				<div
					style={{
						position: 'absolute',
						top: 596,
						left: SAFE_X + 40,
						right: SAFE_X + 40,
						textAlign: 'center',
						fontFamily: F.sans,
						fontSize: 31,
						lineHeight: 1.7,
						color: C.inkSoft,
					}}
				>
					<FadeUp frame={frame} start={30} dur={18}>
						{COPY.heroLede}
					</FadeUp>
				</div>

				{/* 实拍卡片轨 */}
				<div style={{position: 'absolute', top: RAIL_TOP, left: 0, opacity: railOpacity}}>
					<ReelRail
						items={ITEMS}
						cardWidth={CARD_W}
						gap={GAP}
						scroll={scroll}
						offsetX={offsetX}
					/>
				</div>

				{/* 卡片轨底部：左右箭头 + 提示 */}
				<div
					style={{
						position: 'absolute',
						top: 1478,
						left: 0,
						right: 0,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						gap: 22,
					}}
				>
					<FadeUp frame={frame} start={72} dur={16}>
						<div style={{display: 'flex', alignItems: 'center', gap: 22}}>
							<NavBtn dir="prev" />
							<span
								style={{
									fontFamily: F.sans,
									fontSize: 22,
									color: C.muted,
									letterSpacing: '.04em',
								}}
							>
								{COPY.reelHint}
							</span>
							<NavBtn dir="next" />
						</div>
					</FadeUp>
				</div>

				{/* 搜索栏 */}
				<div style={{position: 'absolute', top: 1580, left: SAFE_X + 40, right: SAFE_X + 40}}>
					<FadeUp frame={frame} start={86} dur={18}>
						<div
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: 12,
								border: `1px solid ${C.lineStrong}`,
								background: C.card,
								borderRadius: 999,
								padding: '11px 11px 11px 34px',
								boxShadow: '0 12px 34px rgba(19,37,29,.07)',
							}}
						>
							<svg width={30} height={30} viewBox="0 0 24 24" fill="none">
								<circle cx="11" cy="11" r="7" stroke={C.muted} strokeWidth={1.8} />
								<path
									d="M16.5 16.5L21 21"
									stroke={C.muted}
									strokeWidth={1.8}
									strokeLinecap="round"
								/>
							</svg>
							<span
								style={{
									flex: 1,
									fontFamily: F.sans,
									fontSize: 27,
									color: C.muted,
								}}
							>
								{COPY.searchPlaceholder}
							</span>
							<Btn variant="accent" size={24}>
								搜一搜
							</Btn>
						</div>
					</FadeUp>
				</div>

				{/* 热门搜索 */}
				<div
					style={{
						position: 'absolute',
						top: 1700,
						left: 0,
						right: 0,
						display: 'flex',
						justifyContent: 'center',
					}}
				>
					<FadeUp frame={frame} start={100} dur={16}>
						<div
							style={{
								display: 'flex',
								alignItems: 'center',
								gap: 22,
								fontFamily: F.sans,
								fontSize: 23,
								color: C.muted,
							}}
						>
							<span>{COPY.hotWordsLabel}</span>
							{COPY.hotWords.map((w) => (
								<span
									key={w}
									style={{
										borderBottom: `1px dashed ${C.lineStrong}`,
										paddingBottom: 2,
									}}
								>
									{w}
								</span>
							))}
						</div>
					</FadeUp>
				</div>
			</AbsoluteFill>
		</Paper>
	);
};

const NavBtn: React.FC<{dir: 'prev' | 'next'}> = ({dir}) => (
	<span
		style={{
			width: 56,
			height: 56,
			borderRadius: '50%',
			border: `1px solid ${C.lineStrong}`,
			background: 'rgba(251,247,236,.92)',
			color: C.ink,
			display: 'grid',
			placeItems: 'center',
			boxShadow: '0 12px 34px rgba(19,37,29,.07)',
			flexShrink: 0,
		}}
	>
		<svg width={24} height={24} viewBox="0 0 24 24" fill="none">
			<path
				d={dir === 'prev' ? 'M15 6l-6 6 6 6' : 'M9 6l6 6-6 6'}
				stroke={C.ink}
				strokeWidth={2}
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	</span>
);
