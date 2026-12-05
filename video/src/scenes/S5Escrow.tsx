import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {Cursor} from '../components/Cursor';
import {FadeUp, MaskLine, sceneExit} from '../components/Kinetic';
import {Paper} from '../components/Paper';
import {ArrowRight, Eyebrow} from '../components/Primitives';
import {Stepper} from '../components/Widgets';
import {COPY, SCENES} from '../config';
import {C, EASE, F, SAFE_X} from '../theme';

/* ---- 版式常量（光标坐标由此推导） ---- */
const PANEL_TOP = 470;
const PANEL_W = 1080 - SAFE_X * 2;
const HEAD_H = 100;
const BODY_PAD = 36;
const ROW_H = 86;
const TOTAL_H = 124;
const BTN_H = 96;
const PAY_CX = 540;
const PAY_CY = PANEL_TOP + HEAD_H + BODY_PAD + ROW_H * 2 + TOTAL_H + 28 + BTN_H / 2;
const TIP_TOP = PAY_CY + BTN_H / 2 + 24 + 84 + 36 + 34;

const MODAL_W = 660;
const MODAL_CY = 920;
const MODAL_H = 660;
const MODAL_LEFT = (1080 - MODAL_W) / 2;
const MODAL_TOP = MODAL_CY - MODAL_H / 2;
const CONFIRM_W = 326.7;
const CONFIRM_CX = MODAL_LEFT + 42 + 233.3 + 16 + CONFIRM_W / 2;
const CONFIRM_CY = MODAL_TOP + MODAL_H - 42 - 40;

const PAY_CLICK = 60; // 与 SFX.click2 对齐
const CONFIRM_CLICK = 90; // 与 SFX.click3 对齐
const PAID = 106; // 与 SFX.chime 对齐

/* 资金流节点 */
const NODE_W = 260;
const NODE_H = 140;
const NODE_TOP = 880;
const NODE_GAP = (PANEL_W - NODE_W * 3) / 2;
const NODE_CX = [
	SAFE_X + NODE_W / 2,
	SAFE_X + NODE_W + NODE_GAP + NODE_W / 2,
	SAFE_X + (NODE_W + NODE_GAP) * 2 + NODE_W / 2,
];
const TRACK_Y = NODE_TOP + NODE_H / 2;
const CHIP_Y = 790;

/** stepper 进度：在 tick 帧恰好完成一段推进 */
const stepProgress = (f: number) => {
	if (f < 113) return 0;
	if (f < 120) return interpolate(f, [113, 120], [0, 1], {easing: EASE.enter});
	if (f < 128) return 1;
	if (f < 135) return interpolate(f, [128, 135], [1, 2], {easing: EASE.enter});
	if (f < 143) return 2;
	if (f < 150) return interpolate(f, [143, 150], [2, 3], {easing: EASE.enter});
	return 3;
};

/** S5 · 功能二：平台担保交易（20–26s） */
export const S5Escrow: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s5.dur;
	const exit = sceneExit(frame, dur, 10);

	const panelIn = interpolate(frame, [8, 26], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	// 支付弹窗
	const modalIn = interpolate(frame, [PAY_CLICK + 4, PAY_CLICK + 20], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.modal,
	});
	const modalOut = interpolate(frame, [PAID - 2, PAID + 6], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.exit,
	});
	const modal = modalIn * (1 - modalOut);

	// 支付完成后：面板淡出，托管状态入场
	const toEscrow = interpolate(frame, [PAID - 2, PAID + 12], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	// 资金流：买家 → 平台托管 → 卖家
	const chip = interpolate(
		frame,
		[112, 122, 155, 165],
		[0, 1, 1, 2],
		{extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: EASE.modal},
	);
	const chipX =
		chip <= 1
			? NODE_CX[0] + (NODE_CX[1] - NODE_CX[0]) * chip
			: NODE_CX[1] + (NODE_CX[2] - NODE_CX[1]) * (chip - 1);

	// 结算完成：状态切换（先淡出旧状态，再淡入新状态，避免两行叠字）
	const settledOut = interpolate(frame, [160, 167], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.exit,
	});
	const settled = interpolate(frame, [167, 176], [0, 1], {
		extrapolateLeft: 'clamp',
		extrapolateRight: 'clamp',
		easing: EASE.enter,
	});

	const progress = stepProgress(frame);

	return (
		<Paper>
			<AbsoluteFill style={{opacity: exit.opacity, transform: `translateY(${exit.translateY}px)`}}>
				{/* eyebrow */}
				<div style={{position: 'absolute', top: 150, left: SAFE_X}}>
					<FadeUp frame={frame} start={0} dur={16}>
						<Eyebrow>{COPY.escrow.eyebrow}</Eyebrow>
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
						{COPY.escrow.title[0]}
					</MaskLine>
					<MaskLine frame={frame} start={10} dur={18}>
						{COPY.escrow.title[1]}
					</MaskLine>
				</div>

				{/* ---------- 阶段 A：金额明细面板 ---------- */}
				<div
					style={{
						position: 'absolute',
						top: PANEL_TOP,
						left: SAFE_X,
						width: PANEL_W,
						boxSizing: 'border-box',
						background: C.card,
						border: `1px solid ${C.line}`,
						borderRadius: 24,
						boxShadow: '0 12px 34px rgba(19,37,29,.07)',
						overflow: 'hidden',
						opacity: panelIn * (1 - toEscrow),
						transform: `translateY(${(1 - panelIn) * 40 - toEscrow * 30}px)`,
					}}
				>
					<div
						style={{
							height: HEAD_H,
							boxSizing: 'border-box',
							padding: '0 32px',
							display: 'flex',
							alignItems: 'center',
							borderBottom: `1px solid ${C.line}`,
							fontFamily: F.sans,
							fontSize: 31,
							fontWeight: 700,
							color: C.ink,
						}}
					>
						{COPY.escrow.panelTitle}
					</div>
					<div style={{padding: BODY_PAD}}>
						{COPY.escrow.rows.map((r) => (
							<div
								key={r.label}
								style={{
									height: ROW_H,
									boxSizing: 'border-box',
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'center',
									fontFamily: F.sans,
									fontSize: 29,
									color: C.inkSoft,
								}}
							>
								<span>{r.label}</span>
								<span>{r.value}</span>
							</div>
						))}
						<div
							style={{
								height: TOTAL_H,
								boxSizing: 'border-box',
								marginTop: 16,
								borderTop: `1px solid ${C.line}`,
								paddingTop: 24,
								display: 'flex',
								justifyContent: 'space-between',
								alignItems: 'baseline',
								fontFamily: F.sans,
								fontSize: 29,
								color: C.ink,
							}}
						>
							<span>{COPY.escrow.totalLabel}</span>
							<span
								style={{
									fontFamily: F.serif,
									fontSize: 74,
									fontWeight: 700,
									color: C.vermilion,
									lineHeight: 1,
								}}
							>
								{COPY.escrow.totalValue}
							</span>
						</div>
						<div
							style={{
								marginTop: 28,
								height: BTN_H,
								boxSizing: 'border-box',
								borderRadius: 999,
								background: C.green,
								color: C.white,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								gap: 12,
								fontFamily: F.sans,
								fontSize: 31,
								fontWeight: 600,
								boxShadow: '0 10px 26px rgba(20,101,74,.28)',
								transform: `scale(${interpolate(frame, [PAY_CLICK - 3, PAY_CLICK, PAY_CLICK + 6], [1, 0.96, 1], {
									extrapolateLeft: 'clamp',
									extrapolateRight: 'clamp',
								})})`,
							}}
						>
							{COPY.escrow.pay}
							<ArrowRight size={30} color={C.white} />
						</div>
						<div
							style={{
								marginTop: 24,
								display: 'flex',
								gap: 14,
								alignItems: 'flex-start',
								fontFamily: F.sans,
								fontSize: 24,
								lineHeight: 1.6,
								color: C.muted,
							}}
						>
							<svg width={30} height={30} viewBox="0 0 24 24" fill="none" style={{flexShrink: 0, marginTop: 4}}>
								<path
									d="M12 3l7 3v6c0 4.4-3 7.4-7 9-4-1.6-7-4.6-7-9V6l7-3z"
									stroke={C.green}
									strokeWidth={1.6}
								/>
								<path
									d="M9 12l2 2 4-4"
									stroke={C.green}
									strokeWidth={1.6}
									strokeLinecap="round"
								/>
							</svg>
							<span>{COPY.escrow.secure}</span>
						</div>
					</div>
				</div>

				{/* 结算页提示（.preview-tip） */}
				<div
					style={{
						position: 'absolute',
						top: TIP_TOP,
						left: SAFE_X,
						right: SAFE_X,
						background: C.mintSoft,
						borderLeft: `5px solid ${C.green}`,
						borderRadius: '0 16px 16px 0',
						padding: '22px 26px',
						fontFamily: F.sans,
						fontSize: 25,
						lineHeight: 1.65,
						color: C.greenDeep,
						opacity: panelIn * (1 - toEscrow),
						transform: `translateY(${(1 - panelIn) * 40 - toEscrow * 30}px)`,
					}}
				>
					{COPY.escrow.tip}
				</div>

				{/* ---------- 阶段 B：支付弹窗 ---------- */}
				{modal > 0.001 ? (
					<AbsoluteFill
						style={{
							background: 'rgba(19,37,29,.5)',
							opacity: modal,
						}}
					>
						<div
							style={{
								position: 'absolute',
								left: MODAL_LEFT,
								top: MODAL_TOP,
								width: MODAL_W,
								height: MODAL_H,
								boxSizing: 'border-box',
								background: C.card,
								border: `1px solid ${C.line}`,
								borderRadius: 38,
								padding: 42,
								boxShadow: '0 58px 130px rgba(19,37,29,.25)',
								transform: `translateY(${(1 - modalIn) * 30}px) scale(${0.97 + modalIn * 0.03})`,
								fontFamily: F.sans,
							}}
						>
							<div style={{fontSize: 36, fontWeight: 800, color: C.ink, lineHeight: 1.3}}>
								{COPY.escrow.modalTitle}
							</div>
							<div style={{marginTop: 8, fontSize: 21, color: C.muted}}>
								{COPY.escrow.modalSub}
							</div>

							<div style={{marginTop: 26, display: 'flex', flexDirection: 'column', gap: 14}}>
								{COPY.escrow.methods.map((m, i) => (
									<div
										key={m}
										style={{
											height: 77.5,
											boxSizing: 'border-box',
											display: 'flex',
											alignItems: 'center',
											gap: 18,
											padding: '0 24px',
											border: `2px solid ${i === 0 ? C.green : C.line}`,
											background: i === 0 ? C.mintSoft : C.paper,
											borderRadius: 18,
											fontSize: 25,
											color: C.ink,
										}}
									>
										<span
											style={{
												width: 40,
												height: 40,
												borderRadius: 10,
												display: 'grid',
												placeItems: 'center',
												fontSize: 17,
												fontWeight: 700,
												color: C.white,
												background: ['#1677ff', '#07c160', C.green][i],
											}}
										>
											{m.slice(0, 1)}
										</span>
										{m}
									</div>
								))}
							</div>

							<div
								style={{
									marginTop: 26,
									borderTop: `1px solid ${C.line}`,
									paddingTop: 22,
									display: 'flex',
									justifyContent: 'space-between',
									alignItems: 'baseline',
									fontSize: 21,
									color: C.muted,
								}}
							>
								<span>{COPY.escrow.totalLabel}</span>
								<b
									style={{
										fontFamily: F.serif,
										fontSize: 46,
										color: C.vermilion,
										lineHeight: 1,
									}}
								>
									{COPY.escrow.totalValue}
								</b>
							</div>

							<div style={{marginTop: 26, display: 'flex', gap: 16, height: 80}}>
								<div
									style={{
										flex: 1,
										borderRadius: 999,
										border: `2px solid ${C.lineStrong}`,
										display: 'grid',
										placeItems: 'center',
										fontSize: 25,
										fontWeight: 600,
										color: C.inkSoft,
									}}
								>
									{COPY.escrow.cancel}
								</div>
								<div
									style={{
										flex: 1.4,
										borderRadius: 999,
										background: C.green,
										color: C.white,
										display: 'grid',
										placeItems: 'center',
										fontSize: 25,
										fontWeight: 600,
										boxShadow: '0 10px 26px rgba(20,101,74,.28)',
										transform: `scale(${interpolate(
											frame,
											[CONFIRM_CLICK - 3, CONFIRM_CLICK, CONFIRM_CLICK + 6],
											[1, 0.96, 1],
											{extrapolateLeft: 'clamp', extrapolateRight: 'clamp'},
										)})`,
									}}
								>
									{COPY.escrow.confirm}
								</div>
							</div>
						</div>
					</AbsoluteFill>
				) : null}

				{/* ---------- 阶段 C：托管状态 + 资金流 + stepper ---------- */}
				{toEscrow > 0.001 ? (
					<div style={{position: 'absolute', inset: 0, opacity: toEscrow}}>
						{/* 状态大字 */}
						<div style={{position: 'absolute', top: 490, left: SAFE_X, right: SAFE_X}}>
							<div
								style={{
									position: 'relative',
									height: 96,
									fontFamily: F.sans,
									fontSize: 72,
									fontWeight: 800,
									letterSpacing: '-0.02em',
									lineHeight: 1.3,
									color: C.ink,
								}}
							>
								<span
									style={{
										position: 'absolute',
										left: 0,
										opacity: 1 - settledOut,
										transform: `translateY(${-settledOut * 24}px)`,
									}}
								>
									货款进入
									<span style={{color: C.green}}>平台托管</span>
								</span>
								<span
									style={{
										position: 'absolute',
										left: 0,
										opacity: settled,
										transform: `translateY(${(1 - settled) * 24}px)`,
									}}
								>
									交易<span style={{color: C.green}}>已完成</span>
								</span>
							</div>
							<div
								style={{
									marginTop: 12,
									fontFamily: F.sans,
									fontSize: 26,
									color: C.muted,
									opacity: settled,
								}}
							>
								货款 T+1 结算
							</div>
						</div>

						{/* 资金流 */}
						<div style={{position: 'absolute', top: 0, left: 0, right: 0}}>
							{/* 轨道 */}
							<div
								style={{
									position: 'absolute',
									left: NODE_CX[0],
									width: NODE_CX[2] - NODE_CX[0],
									top: TRACK_Y,
									borderTop: `3px dashed ${C.lineStrong}`,
								}}
							/>
							{/* 金额胶囊 */}
							<div
								style={{
									position: 'absolute',
									left: chipX,
									top: CHIP_Y,
									transform: 'translate(-50%, -50%)',
									background: C.green,
									color: C.white,
									fontFamily: F.serif,
									fontWeight: 700,
									fontSize: 40,
									padding: '14px 30px',
									borderRadius: 999,
									boxShadow: '0 12px 28px rgba(20,101,74,.3)',
									whiteSpace: 'nowrap',
								}}
							>
								{COPY.escrow.totalValue}
							</div>
							{/* 三个节点 */}
							{COPY.escrow.flow.map((label, i) => {
								const active =
									i === 0
										? chip < 0.5
										: i === 1
											? chip >= 0.5 && chip < 1.5
											: chip >= 1.5;
								return (
									<div
										key={label}
										style={{
											position: 'absolute',
											left: NODE_CX[i] - NODE_W / 2,
											top: NODE_TOP,
											width: NODE_W,
											height: NODE_H,
											boxSizing: 'border-box',
											borderRadius: 24,
											border: `2px solid ${active ? C.green : C.line}`,
											background: active ? C.mintSoft : C.card,
											color: active ? C.greenDeep : C.muted,
											display: 'grid',
											placeItems: 'center',
											fontFamily: F.sans,
											fontSize: 34,
											fontWeight: 700,
											boxShadow: '0 12px 34px rgba(19,37,29,.07)',
										}}
									>
										{label}
									</div>
								);
							})}
						</div>

						{/* stepper */}
						<div style={{position: 'absolute', top: 1150, left: SAFE_X}}>
							<Stepper steps={[...COPY.escrow.steps]} progress={progress} width={PANEL_W} />
						</div>

						{/* 提示 */}
						<div
							style={{
								position: 'absolute',
								top: 1350,
								left: SAFE_X,
								right: SAFE_X,
								background: C.mintSoft,
								borderLeft: `5px solid ${C.green}`,
								borderRadius: '0 16px 16px 0',
								padding: '22px 26px',
								fontFamily: F.sans,
								fontSize: 25,
								lineHeight: 1.65,
								color: C.greenDeep,
							}}
						>
							{COPY.escrow.tip}
						</div>
					</div>
				) : null}

				{/* 光标 */}
				<Cursor
					frame={frame}
					size={58}
					path={[
						{f: 26, x: 940, y: 1500},
						{f: 54, x: PAY_CX + 110, y: PAY_CY + 6},
						{f: PAY_CLICK + 6, x: PAY_CX + 110, y: PAY_CY + 6},
						{f: 84, x: CONFIRM_CX + 62, y: CONFIRM_CY + 14},
					]}
					clicks={[PAY_CLICK, CONFIRM_CLICK]}
					showFrom={26}
					showTo={PAID}
				/>
			</AbsoluteFill>
		</Paper>
	);
};
