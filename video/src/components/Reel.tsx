import React from 'react';
import {Img, Loop, OffthreadVideo, staticFile} from 'remotion';
import {REEL_FRAMES, type Item} from '../data';
import {C, F, SHADOW, W} from '../theme';

/**
 * 实拍卡片（.reel）—— 10:16 竖卡，perspective + rotateY 倾斜，中间小两边大
 * 内部尺寸以 380px 宽为基准，用 u 等比缩放
 */
export const Reel: React.FC<{
	item: Item;
	width: number;
	tilt?: number;
	grow?: number;
	playing?: boolean;
	style?: React.CSSProperties;
}> = ({item, width, tilt = 0, grow = 0, playing = true, style}) => {
	const u = width / 380;
	const height = width * 1.6;
	const scale = 0.78 + grow * 0.22;

	const mediaStyle: React.CSSProperties = {
		position: 'absolute',
		inset: 0,
		width: '100%',
		height: '100%',
		objectFit: 'cover',
		display: 'block',
		transform: 'scale(1.1)',
		transformOrigin: '50% 40%',
	};

	return (
		<div
			style={{
				position: 'relative',
				width,
				height,
				borderRadius: 32 * u,
				overflow: 'hidden',
				background: C.paper2,
				boxShadow: SHADOW.reel,
				transform: `perspective(1100px) rotateY(${tilt}deg) scale(${scale})`,
				...style,
			}}
		>
			{/* .reel-media：inset -6% + scale 1.1 */}
			<div style={{position: 'absolute', inset: '-6%'}}>
				{playing ? (
					<Loop durationInFrames={REEL_FRAMES}>
						<OffthreadVideo
							src={staticFile(`reels/${item.reel}.mp4`)}
							muted
							style={mediaStyle}
						/>
					</Loop>
				) : (
					<Img src={staticFile(`reels/${item.reel}.jpg`)} style={mediaStyle} />
				)}
			</div>

			{/* .reel-shade */}
			<span
				style={{
					position: 'absolute',
					inset: 0,
					background:
						'linear-gradient(180deg, rgba(19,37,29,0) 42%, rgba(19,37,29,.62) 100%)',
				}}
			/>

			{/* .reel-cap */}
			<div
				style={{
					position: 'absolute',
					left: 23 * u,
					right: 23 * u,
					bottom: 90 * u,
					color: '#fff',
					fontFamily: F.sans,
				}}
			>
				<b
					style={{
						display: 'block',
						fontSize: 21 * u,
						fontWeight: 700,
						lineHeight: 1.35,
						textShadow: '0 1px 8px rgba(0,0,0,.28)',
					}}
				>
					{item.reelTitle}
				</b>
				<span style={{fontSize: 17 * u, color: 'rgba(255,255,255,.82)'}}>
					{item.reelSub}
				</span>
			</div>

			{/* .reel-play */}
			<span
				style={{
					position: 'absolute',
					left: 20 * u,
					bottom: 20 * u,
					width: 55 * u,
					height: 55 * u,
					borderRadius: '50%',
					background: 'rgba(251,247,236,.3)',
					border: '1px solid rgba(251,247,236,.55)',
					backdropFilter: 'blur(6px)',
					display: 'grid',
					placeItems: 'center',
				}}
			>
				<span
					style={{
						borderLeft: `${16 * u}px solid #fff`,
						borderTop: `${10 * u}px solid transparent`,
						borderBottom: `${10 * u}px solid transparent`,
						marginLeft: 4 * u,
					}}
				/>
			</span>

			{/* .reel-price */}
			<span
				style={{
					position: 'absolute',
					right: 20 * u,
					bottom: 20 * u,
					background: 'rgba(251,247,236,.94)',
					color: C.greenDeep,
					fontFamily: F.serif,
					fontWeight: 700,
					fontSize: 22 * u,
					padding: `${7 * u}px ${17 * u}px`,
					borderRadius: 999,
				}}
			>
				¥{item.price}
			</span>
		</div>
	);
};

/**
 * 横向实拍卡片轨（.reel-rail）
 * 复刻 reels.js 的 layout()：k = (卡片中心 - 轨道中心) / 半宽
 *   --tilt = -k * 14deg，--grow = min(1, |k| / 0.7)，scale = 0.78 + grow * 0.22
 */
export const ReelRail: React.FC<{
	items: Item[];
	cardWidth: number;
	gap?: number;
	scroll?: number;
	offsetX?: number;
	playing?: boolean;
	top?: number;
}> = ({items, cardWidth, gap = 32, scroll = 0, offsetX = 0, playing = true, top = 40}) => {
	const step = cardWidth + gap;
	const centerX = W / 2;
	const half = W / 2;
	const doubled = [...items, ...items];

	return (
		<div
			style={{
				position: 'relative',
				width: W,
				height: cardWidth * 1.6 + top * 2,
			}}
		>
			{doubled.map((item, i) => {
				const left = offsetX + i * step - scroll;
				if (left < -cardWidth * 1.15 || left > W + cardWidth * 0.15) return null;
				const cx = left + cardWidth / 2;
				const k = Math.max(-1, Math.min(1, (cx - centerX) / half));
				const tilt = -k * 14;
				const grow = Math.min(1, Math.abs(k) / 0.7);
				return (
					<div key={`${item.reel}-${i}`} style={{position: 'absolute', left, top}}>
						<Reel
							item={item}
							width={cardWidth}
							tilt={tilt}
							grow={grow}
							playing={playing}
						/>
					</div>
				);
			})}
		</div>
	);
};
