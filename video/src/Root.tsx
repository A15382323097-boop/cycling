import React from 'react';
import {Composition} from 'remotion';
import {DURATION, FPS, HEIGHT, WIDTH} from './config';
import './fonts';
import {Video} from './Video';

export const Root: React.FC = () => (
	<Composition
		id="CyclingIntro"
		component={Video}
		durationInFrames={DURATION}
		fps={FPS}
		width={WIDTH}
		height={HEIGHT}
	/>
);
