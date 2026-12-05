import React from 'react';
import {
	AbsoluteFill,
	interpolate,
	spring,
	useCurrentFrame,
	useVideoConfig,
} from 'remotion';
import {FadeUp, MaskLine, sceneExit} from '../components/Kinetic';
import {LogoMark, LogoWordmark} from '../components/Logo';
import {Paper} from '../components/Paper';
import {paperShake} from '../components/Stamp';
import {COPY, SCENES} from '../config';
import {C, EASE, F, SPRING, W} from '../theme';

/**
 * S1 · 品牌落印（0–2s）
 *
 * 品牌结构：标志图形本身就是字母「C」（环形箭头），字标路径只含「ycling」。
 * 因此动画为：图形在画面中心旋转落印 → 缩小左移，同时「ycling」在右侧揭示 → 组成完整 lockup。
 *
 * 几何换算自 logo-primary.svg（viewBox "-14 -90 416 126"）：
 *   图形中心 (36, -34.65)，外径 72；字标原点 translate(87.37, 0)，viewBox "-2 -76 302 98"
 */
const LOCKUP_H = 190;
const K = LOCKUP_H / 126;
const LOCKUP_W = 416 * K;
const LOCKUP_TOP = 830;
const LOCKUP_LEFT = (W - LOCKUP_W) / 2;

const MARK_SIZE = 72 * K;
const MARK_CX = LOCKUP_LEFT + 50 * K;
const MARK_CY = LOCKUP_TOP + 55.35 * K;

const WM_LEFT = LOCKUP_LEFT + 99.37 * K;
const WM_TOP = LOCKUP_TOP + 14 * K;
const WM_H = 98 * K;

/** 落印时图形所在的位置与尺寸 */
const LAND_CX = W / 2;
const LAND_CY = 900;
const LAND_SIZE = 250;

export const S1Logo: React.FC = () => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	const dur = SCENES.s1.dur;
	const AT = 20; // 落印帧，与 SFX.stamp1 对齐

	// 图形：旋转 + 收缩落定
	const land = spring({
		frame,
		fps,
		config: SPRING.snappy,
		durationInFrames: AT,
	});
	const rotate = interpolate(land, [0, 1], [-210, 0]);
	const landScale = interpolate(land, [0, 1], [1.6, 1]);
	const markOpacity = interpolate(frame, [0, 6], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	// 组装：图形缩小并左移到 lockup 位置
	const assemble = interpolate(frame, [AT + 2, AT + 20], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const size = interpolate(assemble, [0, 1], [LAND_SIZE, MARK_SIZE]);
	const cx = interpolate(assemble, [0, 1], [LAND_CX, MARK_CX]);
	const cy = interpolate(assemble, [0, 1], [LAND_CY, MARK_CY]);

	// 朱红印圈扩散（留在落印位置）
	const ring = interpolate(frame, [AT, AT + 26], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	const shake = paperShake(frame, AT, 12);
	const exit = sceneExit(frame, dur, 9);

	return (
		<Paper>
			<AbsoluteFill
				style={{
					opacity: exit.opacity,
					transform: `translate(${shake.x}px, ${shake.y + exit.translateY}px)`,
				}}
			>
				{/* 印圈 */}
				<div
					style={{
						position: 'absolute',
						left: LAND_CX - 150,
						top: LAND_CY - 150,
						width: 300,
						height: 300,
						borderRadius: '50%',
						border: `7px solid ${C.vermilion}`,
						opacity: frame >= AT ? (1 - ring) * 0.55 : 0,
						transform: `scale(${0.6 + ring * 1.5})`,
					}}
				/>

				{/* 字标「ycling」 */}
				<div style={{position: 'absolute', left: WM_LEFT, top: WM_TOP}}>
					<MaskLine
						frame={frame}
						start={AT + 6}
						dur={18}
						style={{paddingBottom: 14, marginBottom: -14}}
					>
						<LogoWordmark height={WM_H} color={C.green} />
					</MaskLine>
				</div>

				{/* 图形「C」 */}
				<div
					style={{
						position: 'absolute',
						left: cx - size / 2,
						top: cy - size / 2,
						opacity: markOpacity,
						transform: `rotate(${rotate}deg) scale(${landScale})`,
					}}
				>
					<LogoMark size={size} color={C.green} />
				</div>

				{/* 副标 */}
				<div style={{position: 'absolute', left: 0, right: 0, top: LOCKUP_TOP + LOCKUP_H + 52}}>
					<FadeUp frame={frame} start={AT + 20} dur={16}>
						<div
							style={{
								textAlign: 'center',
								fontFamily: F.sans,
								fontSize: 34,
								color: C.inkSoft,
								letterSpacing: '.1em',
							}}
						>
							{COPY.brandSub}
						</div>
					</FadeUp>
				</div>
			</AbsoluteFill>
		</Paper>
	);
};
