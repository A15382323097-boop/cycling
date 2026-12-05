import React from 'react';
import type {Item} from '../data';
import {C, F, SHADOW} from '../theme';
import {Avatar, Tag} from './Primitives';

/**
 * 印章 / 票券式商品卡（.card）
 * 等宽编号 + 超大衬线汉字字形 + 旋转 -3° 的印章标签
 */
export const ProductCard: React.FC<{
	item: Item;
	width: number;
	showStamp?: boolean;
	style?: React.CSSProperties;
}> = ({item, width, showStamp = true, style}) => {
	const u = width / 380;
	const thumbH = width * 0.75;

	return (
		<div
			style={{
				width,
				background: C.card,
				border: `1px solid ${C.line}`,
				borderRadius: 24 * u,
				overflow: 'hidden',
				boxShadow: SHADOW.soft,
				display: 'flex',
				flexDirection: 'column',
				fontFamily: F.sans,
				...style,
			}}
		>
			{/* .thumb */}
			<div
				style={{
					height: thumbH,
					position: 'relative',
					display: 'grid',
					placeItems: 'center',
					overflow: 'hidden',
					background: item.bg,
					borderBottom: `1px solid ${C.line}`,
				}}
			>
				<span
					style={{
						position: 'absolute',
						top: 15 * u,
						left: 18 * u,
						fontFamily: F.mono,
						fontSize: 13 * u,
						letterSpacing: '.2em',
						opacity: 0.5,
					}}
				>
					{item.no}
				</span>
				<span
					style={{
						fontFamily: F.serif,
						fontSize: width * 0.3,
						lineHeight: 1,
						color: 'rgba(19,37,29,.72)',
					}}
				>
					{item.glyph}
				</span>
				{showStamp ? (
					<span
						style={{
							position: 'absolute',
							right: 15 * u,
							bottom: 15 * u,
							fontSize: 14 * u,
							letterSpacing: '.05em',
							fontWeight: 600,
							border: '1px solid rgba(19,37,29,.25)',
							padding: `${5 * u}px ${12 * u}px`,
							borderRadius: 999,
							transform: 'rotate(-3deg)',
							background: 'rgba(251,247,236,.82)',
							color: C.inkSoft,
							whiteSpace: 'nowrap',
						}}
					>
						{item.stamp}
					</span>
				) : null}
			</div>

			{/* .card-body */}
			<div
				style={{
					padding: `${22 * u}px ${25 * u}px ${25 * u}px`,
					display: 'flex',
					flexDirection: 'column',
					gap: 10 * u,
					flex: 1,
				}}
			>
				<div
					style={{
						fontSize: 21 * u,
						fontWeight: 700,
						lineHeight: 1.45,
						letterSpacing: '.01em',
						color: C.ink,
					}}
				>
					{item.title}
				</div>
				<div
					style={{
						display: 'flex',
						gap: 12 * u,
						fontSize: 17 * u,
						color: C.muted,
					}}
				>
					<span>{item.condition}</span>
					<span>·</span>
					<span>{item.campus}</span>
				</div>
				<div
					style={{
						display: 'flex',
						alignItems: 'baseline',
						justifyContent: 'space-between',
						marginTop: 'auto',
						paddingTop: 12 * u,
					}}
				>
					<div>
						<span
							style={{
								fontFamily: F.serif,
								fontWeight: 700,
								color: C.vermilion,
								fontSize: 36 * u,
								lineHeight: 1,
							}}
						>
							<small
								style={{
									fontSize: 17 * u,
									marginRight: 2 * u,
									fontFamily: F.sans,
									fontWeight: 700,
								}}
							>
								¥
							</small>
							{item.price}
						</span>
						<span
							style={{
								fontSize: 17 * u,
								color: C.muted,
								textDecoration: 'line-through',
								marginLeft: 9 * u,
							}}
						>
							¥{item.oldPrice}
						</span>
					</div>
					<Tag variant={item.deliveryMoss ? 'moss' : 'plain'} size={17 * u}>
						{item.delivery}
					</Tag>
				</div>
				<div
					style={{
						display: 'flex',
						alignItems: 'center',
						gap: 9 * u,
						fontSize: 17 * u,
						color: C.inkSoft,
						borderTop: `1px dashed ${C.line}`,
						paddingTop: 15 * u,
					}}
				>
					<Avatar size={30 * u}>{item.sellerInitial}</Avatar>
					{item.seller} · {item.rating} · {item.deals} 笔成交
				</div>
			</div>
		</div>
	);
};
