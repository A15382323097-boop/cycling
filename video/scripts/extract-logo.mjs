/**
 * 从 prototype/assets/brand/logo-primary.svg 提取精确路径，生成 src/components/logoPaths.ts
 * 保证视频里的 Logo 与站点完全一致（不手抄路径，避免转录错误）
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(
	__dirname,
	'..',
	'..',
	'prototype',
	'assets',
	'brand',
	'logo-primary.svg',
);
const OUT = path.join(__dirname, '..', 'src', 'components', 'logoPaths.ts');

const svg = fs.readFileSync(SRC, 'utf8');
const paths = [...svg.matchAll(/<path\s+d="([^"]+)"[^>]*\/>/g)].map((m) => m[1]);
if (paths.length !== 3) {
	throw new Error(`期望 3 条 path，实际 ${paths.length} 条`);
}
const [markArc, markArrow, wordmark] = paths;
const viewBox = svg.match(/viewBox="([^"]+)"/)[1];

const ts = `/**
 * 由 scripts/extract-logo.mjs 自动生成，请勿手改。
 * 数据来源：prototype/assets/brand/logo-primary.svg
 * 原始 viewBox：${viewBox}
 */

/** 标志图形：环形箭头（圆心在原点，半径 30.5） */
export const MARK_ARC = ${JSON.stringify(markArc)};
export const MARK_ARROW = ${JSON.stringify(markArrow)};

/** 字标 "Cycling"（局部坐标，x: -1.4 ~ 299.1，y: -75.6 ~ 21.7） */
export const WORDMARK = ${JSON.stringify(wordmark)};

/** logo-primary.svg 的原始 viewBox */
export const LOCKUP_VIEWBOX = ${JSON.stringify(viewBox)};
`;

fs.mkdirSync(path.dirname(OUT), {recursive: true});
fs.writeFileSync(OUT, ts);
console.log(`logoPaths.ts 已生成：${OUT}`);
console.log(`markArc ${markArc.length} 字符，markArrow ${markArrow.length}，wordmark ${wordmark.length}`);
