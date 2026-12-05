import {loadFont} from '@remotion/fonts';
import {continueRender, delayRender, staticFile} from 'remotion';

/**
 * 中文字体自托管（public/fonts），避免 @remotion/google-fonts 的分片请求触发 delayRender 超时。
 * 字体在每个渲染浏览器实例都会重新加载，因此用 delayRender 门控。
 */
const FONTS = [
	{family: 'Noto Sans SC', file: 'fonts/NotoSansSC-400.ttf', weight: '400'},
	{family: 'Noto Sans SC', file: 'fonts/NotoSansSC-700.ttf', weight: '700'},
	{family: 'Noto Sans SC', file: 'fonts/NotoSansSC-800.ttf', weight: '800'},
	{family: 'Noto Serif SC', file: 'fonts/NotoSerifSC-700.ttf', weight: '700'},
	{family: 'Noto Serif SC', file: 'fonts/NotoSerifSC-900.ttf', weight: '900'},
] as const;

const handle = delayRender('加载中文字体');

Promise.all(
	FONTS.map((f) =>
		loadFont({
			family: f.family,
			url: staticFile(f.file),
			weight: f.weight,
			style: 'normal',
		}),
	),
)
	.then(() => continueRender(handle))
	.catch((err) => {
		// 字体加载失败时回退到系统字体，绝不能卡住渲染
		console.warn('[fonts] 加载失败，回退系统字体：', err);
		continueRender(handle);
	});
