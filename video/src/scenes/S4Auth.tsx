import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Cursor} from '../components/Cursor';
import {FadeUp, MaskLine, sceneExit} from '../components/Kinetic';
import {Paper} from '../components/Paper';
import {ArrowRight, Eyebrow} from '../components/Primitives';
import {paperShake, Stamp} from '../components/Stamp';
import {Typed} from '../components/Widgets';
import {COPY, SCENES} from '../config';
import {C, EASE, F, SAFE_X} from '../theme';

/* ---- 版式常量（光标坐标由此推导） ---- */
const CARD_TOP = 460;
const CARD_PAD = 48;
const CARD_LEFT = SAFE_X;
const CARD_W = 1080 - SAFE_X * 2;
const INNER_W = CARD_W - CARD_PAD * 2;
const INNER_LEFT = CARD_LEFT + CARD_PAD;
const INNER_RIGHT = INNER_LEFT + INNER_W;

const TABS_TOP = CARD_TOP + CARD_PAD;
const TABS_H = 62;
const FIELDS_TOP = TABS_TOP + TABS_H + 30;
const ROW_H = 136;
const INPUT_H = 79;

const rowTop = (i: number) => FIELDS_TOP + i * ROW_H;
const inputTop = (i: number) => rowTop(i) + 33;
const inputCenterY = (i: number) => inputTop(i) + INPUT_H / 2;

const SEND_BTN_W = 216;
const SEND_CX = INNER_RIGHT - SEND_BTN_W / 2;
const SEND_CY = inputCenterY(3);

const SUBMIT_TOP = rowTop(5) + 8;
const SUBMIT_H = 79;
const SUBMIT_CX = 540;
const SUBMIT_CY = SUBMIT_TOP + SUBMIT_H / 2;

const STAMP_AT = 108; // 与 SFX.stamp2 对齐

const Label: React.FC<{children: React.ReactNode}> = ({children}) => (
	<div
		style={{
			fontFamily: F.sans,
			fontSize: 19,
			lineHeight: 1.2,
			letterSpacing: '.12em',
			fontWeight: 700,
			color: C.muted,
			marginBottom: 10,
		}}
	>
		{children}
	</div>
);

const Input: React.FC<{
	children: React.ReactNode;
	placeholder?: string;
	filled?: boolean;
	style?: React.CSSProperties;
}> = ({children, placeholder, filled = true, style}) => (
	<div
		style={{
			height: INPUT_H,
			boxSizing: 'border-box',
			border: `1px solid ${C.lineStrong}`,
			background: filled ? C.card : C.paper,
			borderRadius: 18,
			padding: '0 22px',
			display: 'flex',
			alignItems: 'center',
			fontFamily: F.sans,
			fontSize: 26,
			color: filled ? C.ink : C.muted,
			whiteSpace: 'nowrap',
			overflow: 'hidden',
			...style,
		}}
	>
		{children ?? placeholder}
	</div>
);

/** S4 · 功能一：仅认证学生可交易（14–20s） */
export const S4Auth: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s4.dur;
	const exit = sceneExit(frame, dur, 10);
	const shake = paperShake(frame, STAMP_AT, 12);

	// 卡片整体
	const cardIn = interpolate(frame, [8, 26], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});
	// 盖章后表单压暗，把注意力交给印章
	const dim = interpolate(frame, [STAMP_AT - 2, STAMP_AT + 10], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	const rowIn = (i: number) =>
		interpolate(frame, [10 + i * 8, 24 + i * 8], [0, 1], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: EASE.enter,
		});

	// 验证码：6 位逐位弹出
	const codeDigits = COPY.auth.code.value.split('');
	const codeShown = Math.max(
		0,
		Math.min(codeDigits.length, Math.floor((frame - 50) / 3)),
	);

	// 提交按钮按下
	const press = interpolate(frame, [98, 102, 108], [1, 0.96, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
	});

	return (
		<Paper>
			<AbsoluteFill
				style={{
					opacity: exit.opacity,
					transform: `translate(${shake.x}px, ${shake.y + exit.translateY}px)`,
				}}
			>
				{/* eyebrow */}
				<div style={{position: 'absolute', top: 150, left: SAFE_X}}>
					<FadeUp frame={frame} start={0} dur={16}>
						<Eyebrow>{COPY.auth.eyebrow}</Eyebrow>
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
						{COPY.auth.title[0]}
					</MaskLine>
					<MaskLine frame={frame} start={10} dur={18}>
						{COPY.auth.title[1]}
					</MaskLine>
				</div>

				{/* 认证表单卡片 */}
				<div
					style={{
						position: 'absolute',
						top: CARD_TOP,
						left: CARD_LEFT,
						width: CARD_W,
						boxSizing: 'border-box',
						background: C.card,
						border: `1px solid ${C.line}`,
						borderRadius: 24,
						boxShadow: '0 12px 34px rgba(19,37,29,.07)',
						padding: CARD_PAD,
						opacity: cardIn,
						transform: `translateY(${(1 - cardIn) * 40}px)`,
					}}
				>
					<div style={{opacity: 1 - dim * 0.62}}>
						{/* tabs */}
						<div
							style={{
								display: 'flex',
								gap: 40,
								borderBottom: `1px solid ${C.line}`,
								height: TABS_H,
								boxSizing: 'border-box',
								marginBottom: 30,
							}}
						>
							{COPY.auth.tabs.map((t, i) => (
								<div
									key={t}
									style={{
										fontFamily: F.sans,
										fontSize: 25,
										fontWeight: 700,
										color: i === 0 ? C.green : C.muted,
										paddingBottom: 16,
										borderBottom: i === 0 ? `3px solid ${C.green}` : 'none',
										marginBottom: -1,
									}}
								>
									{t}
								</div>
							))}
						</div>

						{/* 01 昵称 */}
						<div style={{opacity: rowIn(0)}}>
							<Label>{COPY.auth.nickname.label}</Label>
							<Input>
								<Typed frame={frame} start={12} text={COPY.auth.nickname.value} cps={14} />
							</Input>
						</div>

						{/* 02 学校 / 常用校区 */}
						<div style={{display: 'flex', gap: 20, marginTop: 24, opacity: rowIn(1)}}>
							<div style={{flex: 1}}>
								<Label>{COPY.auth.school.label}</Label>
								<Input>{COPY.auth.school.value}</Input>
							</div>
							<div style={{flex: 1}}>
								<Label>{COPY.auth.campus.label}</Label>
								<Input>{COPY.auth.campus.value}</Input>
							</div>
						</div>

						{/* 03 校园邮箱 */}
						<div style={{marginTop: 24, opacity: rowIn(2)}}>
							<Label>{COPY.auth.email.label}</Label>
							<Input>
								<Typed frame={frame} start={30} text={COPY.auth.email.value} cps={30} />
							</Input>
						</div>

						{/* 04 邮箱验证码 */}
						<div style={{marginTop: 24, opacity: rowIn(3)}}>
							<Label>{COPY.auth.code.label}</Label>
							<div style={{display: 'flex', gap: 16}}>
								<Input style={{flex: 1}} filled={codeShown > 0}>
									{codeShown > 0 ? (
										<span style={{letterSpacing: '.32em', fontFamily: F.mono, fontSize: 28}}>
											{codeDigits.slice(0, codeShown).join('')}
										</span>
									) : (
										COPY.auth.code.placeholder
									)}
								</Input>
								<div
									style={{
										width: SEND_BTN_W,
										height: INPUT_H,
										boxSizing: 'border-box',
										border: `1px solid ${C.lineStrong}`,
										borderRadius: 999,
										display: 'grid',
										placeItems: 'center',
										fontFamily: F.sans,
										fontSize: 23,
										fontWeight: 600,
										color: C.inkSoft,
										flexShrink: 0,
										transform: `scale(${interpolate(frame, [44, 47, 52], [1, 0.95, 1], {
											extrapolateLeft: 'clamp',
											extrapolateRight: 'clamp',
										})})`,
									}}
								>
									{COPY.auth.sendCode}
								</div>
							</div>
						</div>

						{/* 05 学号 */}
						<div style={{marginTop: 24, opacity: rowIn(4)}}>
							<Label>{COPY.auth.studentNo.label}</Label>
							<Input>
								<Typed frame={frame} start={56} text={COPY.auth.studentNo.value} cps={24} />
							</Input>
						</div>

						{/* 提交 */}
						<div
							style={{
								marginTop: 32,
								height: SUBMIT_H,
								boxSizing: 'border-box',
								borderRadius: 999,
								background: C.green,
								color: C.white,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								gap: 12,
								fontFamily: F.sans,
								fontSize: 26,
								fontWeight: 600,
								transform: `scale(${press})`,
								boxShadow: '0 10px 26px rgba(20,101,74,.28)',
							}}
						>
							{COPY.auth.submit}
							<ArrowRight size={26} color={C.white} />
						</div>

						<div
							style={{
								marginTop: 18,
								fontFamily: F.sans,
								fontSize: 19,
								color: C.muted,
								textAlign: 'center',
							}}
						>
							{COPY.auth.note}
						</div>
					</div>
				</div>

				{/* 印章 */}
				<Stamp
					frame={frame}
					at={STAMP_AT}
					color={C.green}
					size={50}
					rotate={-6}
					style={{left: 0, right: 0, top: 820}}
				>
					{COPY.auth.stamp}
				</Stamp>

				{/* 光标 */}
				<Cursor
					frame={frame}
					size={58}
					path={[
						{f: 26, x: 960, y: 1560},
						{f: 42, x: SEND_CX, y: SEND_CY},
						{f: 68, x: SEND_CX, y: SEND_CY},
						{f: 94, x: SUBMIT_CX + 120, y: SUBMIT_CY + 8},
					]}
					clicks={[46, 100]}
					showFrom={26}
					showTo={STAMP_AT + 4}
				/>
			</AbsoluteFill>
		</Paper>
	);
};
