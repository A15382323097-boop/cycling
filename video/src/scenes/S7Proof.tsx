import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {FadeUp, sceneExit} from '../components/Kinetic';
import {Paper} from '../components/Paper';
import {TrustList} from '../components/TrustPill';
import {CountUp} from '../components/Widgets';
import {COPY, SCENES} from '../config';
import {C, EASE, F, SAFE_X} from '../theme';

const STAT_TOP = 200;
const STAT_ROW_H = 205;
const TRUST_TOP = 880;
const POLICY_TOP = 1330;

/** S7 · 信任证明（32–38s）：三个数字滚动 + 四条信任条目 + 售后规则 */
export const S7Proof: React.FC = () => {
	const frame = useCurrentFrame();
	const dur = SCENES.s7.dur;
	const exit = sceneExit(frame, dur, 10);

	const statIn = (i: number) =>
		interpolate(frame, [2 + i * 15, 20 + i * 15], [0, 1], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: EASE.enter,
		});

	const policyIn = (i: number) =>
		interpolate(frame, [118 + i * 12, 136 + i * 12], [0, 1], {
			extrapolateLeft: 'clamp',
			extrapolateRight: 'clamp',
			easing: EASE.enter,
		});

	return (
		<Paper>
			<AbsoluteFill style={{opacity: exit.opacity, transform: `translateY(${exit.translateY}px)`}}>
				{/* 三个统计数字 */}
				<div style={{position: 'absolute', top: STAT_TOP, left: SAFE_X, right: SAFE_X}}>
					{COPY.proof.stats.map((s, i) => (
						<div
							key={s.label}
							style={{
								height: STAT_ROW_H,
								boxSizing: 'border-box',
								display: 'flex',
								alignItems: 'baseline',
								justifyContent: 'space-between',
								gap: 24,
								borderBottom: `1px solid ${C.line}`,
								opacity: statIn(i),
								transform: `translateY(${(1 - statIn(i)) * 30}px)`,
								fontFamily: F.sans,
							}}
						>
							<b
								style={{
									fontSize: 132,
									fontWeight: 800,
									letterSpacing: '-0.03em',
									lineHeight: 1,
									color: C.green,
								}}
							>
								<CountUp
									frame={frame}
									start={6 + i * 15}
									dur={24}
									value={s.value}
								/>
							</b>
							<span style={{fontSize: 32, color: C.muted, letterSpacing: '.05em'}}>
								{s.label}
							</span>
						</div>
					))}
				</div>

				{/* 信任条目 */}
				<div style={{position: 'absolute', top: TRUST_TOP, left: SAFE_X}}>
					<TrustList items={[...COPY.trust]} frame={frame} start={70} stagger={12} size={30} />
				</div>

				{/* 售后规则 */}
				<div style={{position: 'absolute', top: POLICY_TOP, left: SAFE_X, right: SAFE_X}}>
					<div
						style={{
							background: C.card,
							border: `1px solid ${C.line}`,
							borderRadius: 24,
							padding: '30px 34px',
							boxShadow: '0 12px 34px rgba(19,37,29,.07)',
							display: 'flex',
							flexDirection: 'column',
							gap: 22,
						}}
					>
						{COPY.proof.policy.map((p, i) => (
							<div
								key={p}
								style={{
									display: 'flex',
									gap: 16,
									alignItems: 'flex-start',
									fontFamily: F.sans,
									fontSize: 27,
									lineHeight: 1.6,
									color: C.inkSoft,
									opacity: policyIn(i),
									transform: `translateX(${(1 - policyIn(i)) * 28}px)`,
								}}
							>
								<span
									style={{
										fontFamily: F.serif,
										color: C.green,
										flexShrink: 0,
										fontSize: 26,
										lineHeight: 1.5,
									}}
								>
									§
								</span>
								{p}
							</div>
						))}
					</div>
				</div>
			</AbsoluteFill>
		</Paper>
	);
};
