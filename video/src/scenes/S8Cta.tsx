import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {FadeUp, MaskLine} from '../components/Kinetic';
import {LogoLockup, WheelArt} from '../components/Logo';
import {Paper} from '../components/Paper';
import {ArrowRight, Eyebrow} from '../components/Primitives';
import {paperShake} from '../components/Stamp';
import {COPY, SCENES} from '../config';
import {C, EASE, F, SAFE_X} from '../theme';

const LOGO_AT = 100; // 与 SFX.stamp3 对齐

/** S8 · CTA + 品牌收尾（38–45s） */
export const S8Cta: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s8.dur;

	// 深色面板自下而上擦入
	const wipe = interpolate(frame, [0, 18], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});

	const btnIn = interpolate(frame, [56, 76], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	// Logo 落印
	const logoSlam = interpolate(frame, [LOGO_AT - 9, LOGO_AT], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.slam,
	});
	const logoOpacity = interpolate(frame, [LOGO_AT - 9, LOGO_AT - 4], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});
	const shake = paperShake(frame, LOGO_AT, 10);

	// 轮辐线稿缓慢旋转（复刻 wheel-bg 60s 线性旋转）
	const wheelRot = frame * 0.2;

	return (
		<Paper>
			{/* 深色面板 */}
			<AbsoluteFill
				style={{
					background: C.greenDeep,
					transform: `translateY(${(1 - wipe) * 100}%)`,
				}}
			/>

			<AbsoluteFill
				style={{
					opacity: wipe,
					transform: `translate(${shake.x}px, ${shake.y}px)`,
				}}
			>
				{/* 轮辐线稿 */}
				<div style={{position: 'absolute', right: -150, bottom: -190}}>
					<WheelArt size={760} color={C.paper} opacity={0.09} rotation={wheelRot} />
				</div>

				{/* eyebrow */}
				<div style={{position: 'absolute', top: 200, left: SAFE_X}}>
					<FadeUp frame={frame} start={10} dur={16}>
						<Eyebrow color={C.paperOnDarkFaint} dashColor={C.mint}>
							{COPY.cta.eyebrow}
						</Eyebrow>
					</FadeUp>
				</div>

				{/* 主标题 */}
				<div
					style={{
						position: 'absolute',
						top: 268,
						left: SAFE_X,
						right: SAFE_X,
						fontFamily: F.serif,
						fontSize: 94,
						fontWeight: 900,
						lineHeight: 1.25,
						letterSpacing: '-0.01em',
						color: C.paperOnDark,
					}}
				>
					<MaskLine frame={frame} start={16} dur={20}>
						{COPY.cta.title.slice(0, 5)}
					</MaskLine>
					<MaskLine frame={frame} start={23} dur={20}>
						{COPY.cta.title.slice(5)}
					</MaskLine>
				</div>

				{/* 副文 */}
				<div
					style={{
						position: 'absolute',
						top: 540,
						left: SAFE_X,
						right: SAFE_X,
						fontFamily: F.sans,
						fontSize: 27,
						lineHeight: 1.8,
						color: C.paperOnDarkSoft,
					}}
				>
					<FadeUp frame={frame} start={36} dur={18}>
						{COPY.cta.sub}
					</FadeUp>
				</div>

				{/* CTA 按钮 */}
				<div style={{position: 'absolute', top: 760, left: SAFE_X}}>
					<div
						style={{
							opacity: btnIn,
							transform: `translateY(${(1 - btnIn) * 26}px)`,
							display: 'inline-flex',
							alignItems: 'center',
							gap: 14,
							background: C.paper,
							color: C.greenDeep,
							borderRadius: 999,
							padding: '26px 44px',
							fontFamily: F.sans,
							fontSize: 32,
							fontWeight: 700,
							boxShadow: '0 16px 40px rgba(0,0,0,.28)',
						}}
					>
						{COPY.cta.button}
						<ArrowRight size={30} color={C.greenDeep} stroke={2.6} />
					</div>
				</div>

				{/* 品牌收尾 */}
				<div
					style={{
						position: 'absolute',
						top: 1030,
						left: 0,
						right: 0,
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
					}}
				>
					<div
						style={{
							opacity: logoOpacity,
							transform: `scale(${2.3 - 1.3 * logoSlam})`,
							transformOrigin: 'center center',
						}}
					>
						<LogoLockup height={120} color={C.paper} />
					</div>

					<FadeUp frame={frame} start={LOGO_AT + 6} dur={16}>
						<div
							style={{
								marginTop: 40,
								fontFamily: F.sans,
								fontSize: 28,
								color: C.paperOnDarkSoft,
								letterSpacing: '.08em',
								textAlign: 'center',
							}}
						>
							{COPY.brandSub}
						</div>
					</FadeUp>

					<FadeUp frame={frame} start={LOGO_AT + 12} dur={16}>
						<div
							style={{
								marginTop: 22,
								fontFamily: F.mono,
								fontSize: 26,
								color: C.mint,
								letterSpacing: '.02em',
								textAlign: 'center',
							}}
						>
							{COPY.url}
						</div>
					</FadeUp>
				</div>

				{/* 免责声明 */}
				<div
					style={{
						position: 'absolute',
						top: 1520,
						left: SAFE_X,
						right: SAFE_X,
						borderTop: '1px dashed rgba(245,240,230,.22)',
						paddingTop: 26,
					}}
				>
					<FadeUp frame={frame} start={LOGO_AT + 18} dur={16}>
						<div
							style={{
								fontFamily: F.sans,
								fontSize: 20,
								lineHeight: 1.7,
								color: C.paperOnDarkFaint,
								letterSpacing: '.03em',
								textAlign: 'center',
							}}
						>
							{COPY.cta.disclaimer}
						</div>
					</FadeUp>
				</div>
			</AbsoluteFill>
		</Paper>
	);
};
