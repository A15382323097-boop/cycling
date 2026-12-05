/**
 * 纯 Node 合成背景音乐与音效（无第三方素材、无授权风险）
 * 120 BPM —— 每拍 0.5s = 15 帧（30fps），场景边界全部落在整秒上
 *
 * 产物：
 *   public/audio/music.wav
 *   public/audio/sfx/{stamp,whoosh,click,tick,chime,pop,alert,rise}.wav
 *
 * 替换自有音乐：把文件放到 public/audio/music.wav，再按其 BPM 调整 src/config.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, '..', 'public', 'audio');
const SFX_DIR = path.join(OUT, 'sfx');
const SR = 44100;
const BPM = 120;
const BEAT = 60 / BPM;
const BAR = BEAT * 4;
const DUR = 45;

fs.mkdirSync(SFX_DIR, {recursive: true});

/* ------------------------------------------------------------------ 基础工具 */

const createBuf = (sec) => ({
	L: new Float32Array(Math.ceil(sec * SR)),
	R: new Float32Array(Math.ceil(sec * SR)),
});

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

let seed = 20261204;
const rand = () => {
	seed = (seed * 1664525 + 1013904223) >>> 0;
	return (seed / 4294967296) * 2 - 1;
};

/** 加入一个带泛音的正弦音；env(t, dur) 返回 0..1 */
function addTone(buf, t0, dur, freq, amp, env, pan = 0, harmonics = [[1, 1]]) {
	const i0 = Math.floor(t0 * SR);
	const n = Math.floor(dur * SR);
	const gl = Math.cos(((pan + 1) * Math.PI) / 4);
	const gr = Math.sin(((pan + 1) * Math.PI) / 4);
	for (let i = 0; i < n; i++) {
		const idx = i0 + i;
		if (idx < 0 || idx >= buf.L.length) continue;
		const t = i / SR;
		let s = 0;
		for (const [h, a] of harmonics) s += a * Math.sin(2 * Math.PI * freq * h * t);
		const v = s * env(t, dur) * amp;
		buf.L[idx] += v * gl;
		buf.R[idx] += v * gr;
	}
}

/** 加入一段低通噪声 */
function addNoise(buf, t0, dur, amp, env, lp = 0.2, pan = 0) {
	const i0 = Math.floor(t0 * SR);
	const n = Math.floor(dur * SR);
	const gl = Math.cos(((pan + 1) * Math.PI) / 4);
	const gr = Math.sin(((pan + 1) * Math.PI) / 4);
	let y = 0;
	for (let i = 0; i < n; i++) {
		const idx = i0 + i;
		if (idx < 0 || idx >= buf.L.length) continue;
		y += lp * (rand() - y);
		const v = y * env(i / SR, dur) * amp;
		buf.L[idx] += v * gl;
		buf.R[idx] += v * gr;
	}
}

/** 频率随时间变化的正弦（用于 kick / pop / rise / alert） */
function addSweep(buf, t0, dur, freqAt, amp, env, pan = 0) {
	const i0 = Math.floor(t0 * SR);
	const n = Math.floor(dur * SR);
	const gl = Math.cos(((pan + 1) * Math.PI) / 4);
	const gr = Math.sin(((pan + 1) * Math.PI) / 4);
	let phase = 0;
	for (let i = 0; i < n; i++) {
		const idx = i0 + i;
		if (idx < 0 || idx >= buf.L.length) continue;
		const t = i / SR;
		phase += (2 * Math.PI * freqAt(t)) / SR;
		const v = Math.sin(phase) * env(t, dur) * amp;
		buf.L[idx] += v * gl;
		buf.R[idx] += v * gr;
	}
}

/* ------------------------------------------------------------------ 包络 */

const envPluck = (tau) => (t) => Math.exp(-t / tau);

const envPad = (attack, release) => (t, dur) => {
	if (t < attack) return t / attack;
	if (t > dur - release) return Math.max(0, (dur - t) / release);
	return 1;
};

const envHann = () => (t, dur) => 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / dur);

const envAD = (attack, decay) => (t) =>
	t < attack ? t / attack : Math.exp(-(t - attack) / decay);

/* ------------------------------------------------------------------ 效果器 */

const mixInto = (dst, src, gain = 1) => {
	for (let i = 0; i < dst.L.length; i++) {
		dst.L[i] += src.L[i] * gain;
		dst.R[i] += src.R[i] * gain;
	}
};

/** 乒乓延迟 + 轻微低通，营造空间感 */
function pingPongDelay(src, delaySec, feedback, wet) {
	const out = createBuf(src.L.length / SR);
	const d = Math.floor(delaySec * SR);
	mixInto(out, src, 1);
	let lpL = 0;
	let lpR = 0;
	for (let i = 0; i < src.L.length; i++) {
		const j = i - d;
		if (j < 0) continue;
		lpL += 0.35 * (out.L[j] * feedback - lpL);
		lpR += 0.35 * (out.R[j] * feedback - lpR);
		out.L[i] += lpR * wet;
		out.R[i] += lpL * wet;
	}
	return out;
}

const softLimit = (buf, drive = 1) => {
	for (let i = 0; i < buf.L.length; i++) {
		buf.L[i] = Math.tanh(buf.L[i] * drive);
		buf.R[i] = Math.tanh(buf.R[i] * drive);
	}
};

const normalize = (buf, peak) => {
	let max = 0;
	for (let i = 0; i < buf.L.length; i++) {
		max = Math.max(max, Math.abs(buf.L[i]), Math.abs(buf.R[i]));
	}
	if (max === 0) return;
	const g = peak / max;
	for (let i = 0; i < buf.L.length; i++) {
		buf.L[i] *= g;
		buf.R[i] *= g;
	}
};

const fadeOut = (buf, sec) => {
	const n = Math.floor(sec * SR);
	const total = buf.L.length;
	for (let i = 0; i < n; i++) {
		const idx = total - 1 - i;
		if (idx < 0) break;
		const g = i / n;
		buf.L[idx] *= g;
		buf.R[idx] *= g;
	}
};

function writeWav(file, buf) {
	const n = buf.L.length;
	const data = Buffer.alloc(n * 4);
	for (let i = 0; i < n; i++) {
		const l = Math.max(-1, Math.min(1, buf.L[i]));
		const r = Math.max(-1, Math.min(1, buf.R[i]));
		data.writeInt16LE(Math.round(l * 32767), i * 4);
		data.writeInt16LE(Math.round(r * 32767), i * 4 + 2);
	}
	const header = Buffer.alloc(44);
	header.write('RIFF', 0);
	header.writeUInt32LE(36 + data.length, 4);
	header.write('WAVE', 8);
	header.write('fmt ', 12);
	header.writeUInt32LE(16, 16);
	header.writeUInt16LE(1, 20);
	header.writeUInt16LE(2, 22);
	header.writeUInt32LE(SR, 24);
	header.writeUInt32LE(SR * 4, 28);
	header.writeUInt16LE(4, 32);
	header.writeUInt16LE(16, 34);
	header.write('data', 36);
	header.writeUInt32LE(data.length, 40);
	fs.writeFileSync(file, Buffer.concat([header, data]));
}

/* ------------------------------------------------------------------ 音乐 */

/**
 * 和声：IV – V – vi – I（C 大调），温暖、向上、略带书卷气
 * 每小节 2 秒（120 BPM、4/4）
 */
const CHORDS = [
	{name: 'Fmaj7', pad: [53, 57, 60, 64], pluck: [65, 69, 72, 76], bass: 41},
	{name: 'G6', pad: [55, 59, 62, 64], pluck: [67, 71, 74, 76], bass: 43},
	{name: 'Am7', pad: [57, 60, 64, 67], pluck: [69, 72, 76, 79], bass: 45},
	{name: 'Cmaj7', pad: [48, 55, 64, 71], pluck: [72, 76, 79, 83], bass: 36},
];

const ARP_PATTERN = [0, 1, 2, 3, 2, 1, 2, 3];

function buildMusic() {
	const pad = createBuf(DUR);
	const pluck = createBuf(DUR);
	const drums = createBuf(DUR);
	const bass = createBuf(DUR);

	const bars = Math.ceil(DUR / BAR);

	for (let b = 0; b < bars; b++) {
		const t0 = b * BAR;
		if (t0 >= DUR) break;
		const chord = CHORDS[b % 4];

		/* ---- 段落划分：与场景边界对齐 ----
		   0–2s   引子（pad 渐入）
		   2–7s   铺垫（pad + 稀疏拨弦）
		   7–38s  主段（完整编配）
		   38–45s 收束（编配渐薄，末和弦延音） */
		const isIntro = t0 < 2;
		const isBuild = t0 >= 2 && t0 < 7;
		const isMain = t0 >= 7 && t0 < 38;
		const isOutro = t0 >= 38;

		/* ---- Pad：每小节一个和弦，略微重叠 ---- */
		const padDur = isOutro && t0 + BAR >= DUR - 0.01 ? DUR - t0 : BAR + 0.5;
		const padAmp = isIntro ? 0.16 : isBuild ? 0.15 : isMain ? 0.13 : 0.14;
		chord.pad.forEach((m, i) => {
			const f = midiToFreq(m);
			addTone(pad, t0, padDur, f, padAmp, envPad(0.45, 0.7), (i - 1.5) * 0.25, [
				[1, 1],
				[2, 0.16],
			]);
			// 轻微失谐的第二声部，增加厚度
			addTone(pad, t0, padDur, f * 1.003, padAmp * 0.6, envPad(0.6, 0.7), -(i - 1.5) * 0.25, [
				[1, 1],
			]);
		});

		/* ---- Bass ---- */
		if (isMain || isOutro) {
			const f = midiToFreq(chord.bass);
			addTone(bass, t0, BAR * 0.95, f, isOutro ? 0.2 : 0.26, envAD(0.02, 1.1), 0, [
				[1, 1],
				[2, 0.22],
			]);
		} else if (isBuild) {
			addTone(bass, t0, BAR * 0.9, midiToFreq(chord.bass), 0.14, envAD(0.05, 0.9), 0, [[1, 1]]);
		}

		/* ---- Pluck 分解和弦 ---- */
		if (!isIntro) {
			const steps = isBuild ? 4 : 8;
			const stepDur = BAR / steps;
			for (let s = 0; s < steps; s++) {
				const note = chord.pluck[ARP_PATTERN[s % ARP_PATTERN.length]];
				const vel = (s % 2 === 0 ? 1 : 0.72) * (isOutro ? 0.75 : 1);
				const pan = s % 2 === 0 ? -0.3 : 0.3;
				addTone(
					pluck,
					t0 + s * stepDur,
					0.6,
					midiToFreq(note),
					0.2 * vel,
					envPluck(0.16),
					pan,
					[
						[1, 1],
						[2, 0.3],
						[3, 0.1],
					],
				);
			}
		}

		/* ---- 鼓：轻 kick + 轻 hat，克制不抢戏 ---- */
		if (isMain) {
			for (let k = 0; k < 4; k++) {
				const tk = t0 + k * BEAT;
				if (k === 0 || k === 2) {
					addSweep(
						drums,
						tk,
						0.24,
						(t) => 46 + 96 * Math.exp(-t / 0.028),
						0.5,
						envAD(0.002, 0.085),
					);
				}
				// 反拍 hat
				addNoise(drums, tk + BEAT / 2, 0.045, 0.07, envAD(0.001, 0.012), 0.55, 0.15);
			}
		}
	}

	/* ---- 7s 主段入口前的上扬（riser）与 38s 收束前的过渡 ---- */
	addSweep(pad, 6.0, 1.0, (t) => 220 * Math.pow(2, t / 1.0), 0.07, envHann());
	addNoise(pad, 6.0, 1.0, 0.05, envHann(), 0.5);
	addSweep(pad, 37.0, 1.0, (t) => 330 * Math.pow(2, t / 1.2), 0.05, envHann());

	/* ---- 混音 ---- */
	const padWet = pingPongDelay(pad, 0.375, 0.28, 0.22);
	const pluckWet = pingPongDelay(pluck, 0.25, 0.35, 0.3);

	const mix = createBuf(DUR);
	mixInto(mix, padWet, 0.9);
	mixInto(mix, pluckWet, 1);
	mixInto(mix, bass, 1);
	mixInto(mix, drums, 0.9);

	softLimit(mix, 1.1);
	normalize(mix, 0.7);
	fadeOut(mix, 2.2);
	return mix;
}

/* ------------------------------------------------------------------ 音效 */

const sfx = {
	/** 盖章：低频冲击 + 短促纸面噪声 */
	stamp() {
		const b = createBuf(0.5);
		addSweep(b, 0, 0.3, (t) => 42 + 90 * Math.exp(-t / 0.03), 0.9, envAD(0.002, 0.1));
		addNoise(b, 0, 0.09, 0.35, envAD(0.001, 0.02), 0.35);
		addNoise(b, 0.005, 0.25, 0.08, envAD(0.01, 0.08), 0.12);
		return b;
	},
	/** 划过：带通噪声扫频 */
	whoosh() {
		const b = createBuf(0.55);
		const i0 = 0;
		const n = Math.floor(0.55 * SR);
		let y = 0;
		for (let i = 0; i < n; i++) {
			const t = i / SR;
			const lp = 0.04 + 0.5 * Math.sin((Math.PI * t) / 0.55);
			y += lp * (rand() - y);
			const v = y * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / 0.55)) * 0.9;
			const pan = -0.6 + 1.2 * (t / 0.55);
			b.L[i0 + i] += v * Math.cos(((pan + 1) * Math.PI) / 4);
			b.R[i0 + i] += v * Math.sin(((pan + 1) * Math.PI) / 4);
		}
		return b;
	},
	/** 点击 */
	click() {
		const b = createBuf(0.12);
		addTone(b, 0, 0.05, 1750, 0.5, envAD(0.001, 0.008));
		addTone(b, 0, 0.05, 2600, 0.25, envAD(0.001, 0.006));
		addNoise(b, 0, 0.02, 0.25, envAD(0.001, 0.004), 0.7);
		return b;
	},
	/** 轻 tick（打字 / 数字滚动 / 步骤点亮） */
	tick() {
		const b = createBuf(0.08);
		addTone(b, 0, 0.04, 2350, 0.45, envAD(0.001, 0.006));
		addNoise(b, 0, 0.012, 0.18, envAD(0.001, 0.003), 0.8);
		return b;
	},
	/** 支付成功：上行两音 */
	chime() {
		const b = createBuf(1.1);
		addTone(b, 0, 0.9, midiToFreq(88), 0.42, envAD(0.004, 0.28), -0.15, [
			[1, 1],
			[2, 0.25],
		]);
		addTone(b, 0.11, 0.95, midiToFreq(93), 0.42, envAD(0.004, 0.32), 0.15, [
			[1, 1],
			[2, 0.25],
		]);
		return b;
	},
	/** 气泡弹出 */
	pop() {
		const b = createBuf(0.16);
		addSweep(b, 0, 0.12, (t) => 380 + 620 * (t / 0.12), 0.55, envAD(0.002, 0.03));
		return b;
	},
	/** 拦截提示：下行两音，带一点警示感 */
	alert() {
		const b = createBuf(0.5);
		addTone(b, 0, 0.18, midiToFreq(81), 0.4, envAD(0.004, 0.09), 0, [
			[1, 1],
			[2, 0.4],
			[3, 0.2],
		]);
		addTone(b, 0.16, 0.28, midiToFreq(76), 0.4, envAD(0.004, 0.12), 0, [
			[1, 1],
			[2, 0.4],
			[3, 0.2],
		]);
		return b;
	},
	/** 数字上升 */
	rise() {
		const b = createBuf(1.0);
		addSweep(b, 0, 0.95, (t) => 330 * Math.pow(2, (t / 0.95) * 1.6), 0.32, envHann());
		addNoise(b, 0, 0.95, 0.05, envHann(), 0.4);
		return b;
	},
};

/* ------------------------------------------------------------------ 输出 */

const music = buildMusic();
writeWav(path.join(OUT, 'music.wav'), music);
console.log(`music.wav  ${DUR}s  ${BPM} BPM`);

for (const [name, make] of Object.entries(sfx)) {
	const b = make();
	normalize(b, 0.9);
	writeWav(path.join(SFX_DIR, `${name}.wav`), b);
	console.log(`sfx/${name}.wav  ${(b.L.length / SR).toFixed(2)}s`);
}
