import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {FadeUp, MaskLine, sceneExit} from '../components/Kinetic';
import {Paper} from '../components/Paper';
import {Avatar, Eyebrow, Tag} from '../components/Primitives';
import {ProductCard} from '../components/ProductCard';
import {Bubble} from '../components/Widgets';
import {COPY, SCENES} from '../config';
import {ITEMS} from '../data';
import {C, EASE, F, SAFE_X} from '../theme';

const ITEM = ITEMS[0];
const CARD_W = 420;
const CARD_LEFT = (1080 - CARD_W) / 2;
const CARD_TOP = 450;

const CHAT_TOP = 1068;
const CHAT_LEFT = SAFE_X;
const CHAT_W = 1080 - SAFE_X * 2;
const HEAD_H = 96;
const PROD_H = 104;

const BUBBLE_AT = [58, 78, 98]; // 与 SFX.pop1/2/3 对齐
const BLOCK_FLASH = 126; // 与 SFX.alert 对齐

/** S6 · 功能三：标价成交 + 当面验货（26–32s） */
export const S6Fixed: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s6.dur;
	const exit = sceneExit(frame, dur, 10);

	// 商品卡：翻转入场 → 推近
	const flip = interpolate(frame, [14, 38], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const push = interpolate(frame, [40, 56, 72], [0, 1, 0.55], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});

	// 「标价成交」标签砸下
	const tagAt = 44;
	const tagSlam = interpolate(frame, [tagAt - 8, tagAt], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.slam,
	});

	// 聊天面板
	const chatIn = interpolate(frame, [44, 62], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	const bubbleIn = (i: number) =>
		interpolate(frame, [BUBBLE_AT[i], BUBBLE_AT[i] + 12], [0, 1], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: EASE.enter,
		});

	// 拦截提示：朱红闪烁 + 抖动
	const flash = interpolate(frame, [BLOCK_FLASH, BLOCK_FLASH + 8, BLOCK_FLASH + 30], [0, 1, 0], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const shakeX =
		frame >= BLOCK_FLASH && frame <= BLOCK_FLASH + 12
			? Math.sin((frame - BLOCK_FLASH) * 1.9) * 9 * (1 - (frame - BLOCK_FLASH) / 12)
			: 0;

	const bubbles = [
		{variant: 'mine' as const, who: '我', text: COPY.fixed.mine1},
		{variant: 'theirs' as const, who: '林同学（卖家）', text: COPY.fixed.theirs2},
		{variant: 'blocked' as const, who: COPY.fixed.blockedWho, text: COPY.fixed.blocked},
	];

	return (
		<Paper>
			<AbsoluteFill style={{opacity: exit.opacity, transform: `translateY(${exit.translateY}px)`}}>
				{/* eyebrow */}
				<div style={{position: 'absolute', top: 150, left: SAFE_X}}>
					<FadeUp frame={frame} start={0} dur={16}>
						<Eyebrow>{COPY.fixed.eyebrow}</Eyebrow>
					</FadeUp>
				</div>

				{/* 标题 */}
				<div
					style={{
						position: 'absolute',
						top: 212,
						left: SAFE_X,
						right: SAFE_X,
						fontFamily: F.sans,
						fontSize: 84,
						fontWeight: 800,
						lineHeight: 1.18,
						letterSpacing: '-0.03em',
						color: C.ink,
					}}
				>
					<MaskLine frame={frame} start={4} dur={18}>
						{COPY.fixed.title[0]}
					</MaskLine>
					<MaskLine frame={frame} start={10} dur={18}>
						{COPY.fixed.title[1]}
					</MaskLine>
				</div>

				{/* 商品卡：翻转揭示 */}
				<div
					style={{
						position: 'absolute',
						top: CARD_TOP,
						left: CARD_LEFT,
						opacity: flip,
						transform: `perspective(1500px) rotateY(${(1 - flip) * -78}deg) scale(${1 + push * 0.05})`,
						transformOrigin: 'center center',
					}}
				>
					<ProductCard item={ITEM} width={CARD_W} />

					{/* 「标价成交」标签 */}
					<div
						style={{
							position: 'absolute',
							top: 26,
							right: -34,
							opacity: tagSlam,
							transform: `rotate(-6deg) scale(${2.4 - 1.4 * tagSlam})`,
							transformOrigin: 'center center',
						}}
					>
						<Tag
							variant="red"
							size={27}
							style={{
								padding: '9px 20px',
								boxShadow: '0 10px 26px rgba(217,72,43,.25)',
								border: `2px solid ${C.vermilion}`,
							}}
						>
							{COPY.fixed.priceTag}
						</Tag>
					</div>
				</div>

				{/* 聊天面板 */}
				<div
					style={{
						position: 'absolute',
						top: CHAT_TOP,
						left: CHAT_LEFT,
						width: CHAT_W,
						boxSizing: 'border-box',
						background: C.card,
						border: `1px solid ${C.line}`,
						borderRadius: 24,
						boxShadow: '0 12px 34px rgba(19,37,29,.07)',
						overflow: 'hidden',
						opacity: chatIn,
						transform: `translateY(${(1 - chatIn) * 44}px)`,
						fontFamily: F.sans,
					}}
				>
					{/* .chat-head */}
					<div
						style={{
							height: HEAD_H,
							boxSizing: 'border-box',
							display: 'flex',
							alignItems: 'center',
							gap: 18,
							padding: '0 28px',
							borderBottom: `1px solid ${C.line}`,
						}}
					>
						<Avatar size={52}>{ITEM.sellerInitial}</Avatar>
						<div>
							<div style={{fontSize: 25, fontWeight: 700, color: C.ink}}>
								{COPY.fixed.chatHead}
							</div>
							<div style={{fontSize: 18, color: C.muted, marginTop: 2}}>
								{COPY.fixed.chatSub}
							</div>
						</div>
					</div>

					{/* .chat-product */}
					<div
						style={{
							height: PROD_H,
							boxSizing: 'border-box',
							display: 'flex',
							alignItems: 'center',
							gap: 18,
							padding: '0 28px',
							background: C.paper,
							borderBottom: `1px dashed ${C.line}`,
						}}
					>
						<div
							style={{
								width: 54,
								height: 62,
								display: 'grid',
								placeItems: 'center',
								fontFamily: F.serif,
								fontSize: 26,
								border: `1px solid ${C.line}`,
								borderRadius: 12,
								background: ITEM.bg,
								flexShrink: 0,
							}}
						>
							{ITEM.glyph}
						</div>
						<div style={{flex: 1, minWidth: 0}}>
							<div style={{fontSize: 22, fontWeight: 700, color: C.ink}}>
								{COPY.fixed.chatProduct}
							</div>
							<div style={{fontSize: 17, color: C.muted, marginTop: 2}}>
								{COPY.fixed.chatProductSub}
							</div>
						</div>
						<span
							style={{
								fontFamily: F.serif,
								fontWeight: 700,
								fontSize: 30,
								color: C.vermilion,
							}}
						>
							<small style={{fontSize: 17, fontFamily: F.sans, marginRight: 2}}>¥</small>
							{ITEM.price}
						</span>
					</div>

					{/* .messages */}
					<div
						style={{
							display: 'flex',
							flexDirection: 'column',
							gap: 26,
							padding: '28px 28px 32px',
							background: C.paper,
							minHeight: 480,
						}}
					>
						{bubbles.map((b, i) => {
							const p = bubbleIn(i);
							const isBlocked = b.variant === 'blocked';
							return (
								<div
									key={i}
									style={{
										opacity: p,
										transform: `translateY(${(1 - p) * 26}px) translateX(${isBlocked ? shakeX : 0}px)`,
										display: 'flex',
										flexDirection: 'column',
										alignItems:
											b.variant === 'mine' || isBlocked ? 'flex-end' : 'flex-start',
									}}
								>
									<Bubble
										variant={b.variant}
										who={b.who}
										style={
											isBlocked
												? {
														boxShadow: `0 0 0 ${flash * 7}px rgba(217,72,43,${flash * 0.3})`,
													}
												: undefined
										}
									>
										{b.text}
									</Bubble>
								</div>
							);
						})}
					</div>
				</div>
			</AbsoluteFill>
		</Paper>
	);
};
