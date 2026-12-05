import React from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {Grain} from './components/Paper';
import {SCENES, SFX} from './config';
import {S1Logo} from './scenes/S1Logo';
import {S2Hook} from './scenes/S2Hook';
import {S3Reveal} from './scenes/S3Reveal';
import {S4Auth} from './scenes/S4Auth';
import {S5Escrow} from './scenes/S5Escrow';
import {S6Fixed} from './scenes/S6Fixed';
import {S7Proof} from './scenes/S7Proof';
import {S8Cta} from './scenes/S8Cta';
import {C} from './theme';

const SCENE_LIST = [
	{id: 's1', Component: S1Logo},
	{id: 's2', Component: S2Hook},
	{id: 's3', Component: S3Reveal},
	{id: 's4', Component: S4Auth},
	{id: 's5', Component: S5Escrow},
	{id: 's6', Component: S6Fixed},
	{id: 's7', Component: S7Proof},
	{id: 's8', Component: S8Cta},
] as const;

/** 音效落点与音量 */
const SFX_TRACK: {at: number; file: string; volume: number}[] = [
	{at: SFX.stamp1, file: 'stamp', volume: 0.85},
	{at: SFX.whoosh1, file: 'whoosh', volume: 0.4},
	{at: SFX.whoosh2, file: 'whoosh', volume: 0.4},
	{at: SFX.tick1, file: 'tick', volume: 0.5},
	{at: SFX.whoosh3, file: 'whoosh', volume: 0.45},
	{at: SFX.whoosh4, file: 'whoosh', volume: 0.4},
	{at: SFX.type1, file: 'tick', volume: 0.35},
	{at: SFX.type2, file: 'tick', volume: 0.35},
	{at: SFX.type3, file: 'tick', volume: 0.35},
	{at: SFX.type4, file: 'tick', volume: 0.35},
	{at: SFX.type5, file: 'tick', volume: 0.35},
	{at: SFX.click1, file: 'click', volume: 0.6},
	{at: SFX.stamp2, file: 'stamp', volume: 0.9},
	{at: SFX.click2, file: 'click', volume: 0.6},
	{at: SFX.click3, file: 'click', volume: 0.6},
	{at: SFX.chime, file: 'chime', volume: 0.6},
	{at: SFX.tick2, file: 'tick', volume: 0.45},
	{at: SFX.tick3, file: 'tick', volume: 0.45},
	{at: SFX.tick4, file: 'tick', volume: 0.45},
	{at: SFX.tick5, file: 'tick', volume: 0.45},
	{at: SFX.pop1, file: 'pop', volume: 0.55},
	{at: SFX.pop2, file: 'pop', volume: 0.55},
	{at: SFX.pop3, file: 'pop', volume: 0.55},
	{at: SFX.alert, file: 'alert', volume: 0.55},
	{at: SFX.rise, file: 'rise', volume: 0.4},
	{at: SFX.tick6, file: 'tick', volume: 0.4},
	{at: SFX.tick7, file: 'tick', volume: 0.4},
	{at: SFX.tick8, file: 'tick', volume: 0.4},
	{at: SFX.whoosh5, file: 'whoosh', volume: 0.45},
	{at: SFX.stamp3, file: 'stamp', volume: 0.75},
];

export const Video: React.FC = () => (
	<AbsoluteFill style={{background: C.paper}}>
		{SCENE_LIST.map(({id, Component}) => {
			const s = SCENES[id];
			return (
				<Sequence key={id} name={id} from={s.from} durationInFrames={s.dur}>
					<Component />
				</Sequence>
			);
		})}

		{/* 纸纹颗粒：全局最上层 */}
		<Grain />

		{/* 背景音乐 */}
		<Audio src={staticFile('audio/music.wav')} volume={0.5} />

		{/* 音效 */}
		{SFX_TRACK.map((s, i) => (
			<Sequence key={`${s.file}-${s.at}-${i}`} from={s.at} durationInFrames={60}>
				<Audio src={staticFile(`audio/sfx/${s.file}.wav`)} volume={s.volume} />
			</Sequence>
		))}
	</AbsoluteFill>
);
