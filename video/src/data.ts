/**
 * 商品数据 —— 与 prototype/index.html 完全一致
 *
 * reel 实拍视频规格（npx remotion ffprobe 实测，8 段全部相同）：
 *   720×1280 (9:16)，H.264 yuv420p，30 fps，时长 5.00 秒 = 150 帧
 * 站点卡片容器为 10:16 + object-fit: cover，本片沿用同一处理。
 */
export type Item = {
	idx: number;
	/** 票券编号，如 NO. 01 / BOOK */
	no: string;
	/** 衬线大字形 */
	glyph: string;
	/** 旋转印章文字 */
	stamp: string;
	/** thumb 底色 */
	bg: string;
	title: string;
	condition: string;
	campus: string;
	price: number;
	oldPrice: number;
	delivery: string;
	/** tag-moss（深绿底）还是普通 tag */
	deliveryMoss: boolean;
	seller: string;
	sellerInitial: string;
	rating: string;
	deals: number;
	/** public/reels/<reel>.mp4 与 .jpg */
	reel: string;
	/** reel 卡底部标题 */
	reelTitle: string;
	/** reel 卡底部副标题（卖家 · 校区） */
	reelSub: string;
};

export const ITEMS: Item[] = [
	{
		idx: 1,
		no: 'NO. 01 / BOOK',
		glyph: '书',
		stamp: '面交优先',
		bg: '#cdd8c3',
		title: '高等数学（第七版）上册',
		condition: '轻微使用痕迹',
		campus: '竹园校区',
		price: 28,
		oldPrice: 52,
		delivery: '面交',
		deliveryMoss: true,
		seller: '林同学',
		sellerInitial: '林',
		rating: '4.9',
		deals: 23,
		reel: 'book',
		reelTitle: '高等数学（第七版）上册',
		reelSub: '林同学 · 竹园校区',
	},
	{
		idx: 2,
		no: 'NO. 02 / EXAM',
		glyph: '研',
		stamp: '含手写笔记',
		bg: '#e8c9a6',
		title: '考研英语真题 2015–2025',
		condition: '轻微使用痕迹',
		campus: '竹园校区',
		price: 45,
		oldPrice: 89,
		delivery: '面交',
		deliveryMoss: true,
		seller: '周学姐',
		sellerInitial: '周',
		rating: '5.0',
		deals: 41,
		reel: 'exam',
		reelTitle: '考研英语真题 2015–2025',
		reelSub: '周学姐 · 竹园校区',
	},
	{
		idx: 3,
		no: 'NO. 03 / LAMP',
		glyph: '灯',
		stamp: '几乎全新',
		bg: '#e6c2b5',
		title: '宿舍护眼台灯 · 三档色温',
		condition: '几乎全新',
		campus: '杏林校区',
		price: 35,
		oldPrice: 79,
		delivery: '可快递',
		deliveryMoss: false,
		seller: '陈同学',
		sellerInitial: '陈',
		rating: '4.8',
		deals: 12,
		reel: 'lamp',
		reelTitle: '宿舍护眼台灯 · 三档色温',
		reelSub: '陈同学 · 杏林校区',
	},
	{
		idx: 4,
		no: 'NO. 04 / BIKE',
		glyph: '车',
		stamp: '仅此一件',
		bg: '#b9c8d4',
		title: '20 寸折叠自行车 · 送车锁',
		condition: '明显使用痕迹',
		campus: '竹园校区',
		price: 260,
		oldPrice: 699,
		delivery: '面交',
		deliveryMoss: true,
		seller: '阿泽',
		sellerInitial: '泽',
		rating: '4.9',
		deals: 8,
		reel: 'bike',
		reelTitle: '20 寸折叠自行车 · 送车锁',
		reelSub: '阿泽 · 竹园校区',
	},
	{
		idx: 5,
		no: 'NO. 05 / FRIDGE',
		glyph: '冰',
		stamp: '宿舍神器',
		bg: '#cfdfd2',
		title: '迷你冰箱 45L · 静音款',
		condition: '轻微使用痕迹',
		campus: '杏林校区',
		price: 180,
		oldPrice: 399,
		delivery: '自提',
		deliveryMoss: true,
		seller: '吴同学',
		sellerInitial: '吴',
		rating: '4.7',
		deals: 6,
		reel: 'fridge',
		reelTitle: '迷你冰箱 45L · 静音款',
		reelSub: '吴同学 · 杏林校区',
	},
	{
		idx: 6,
		no: 'NO. 06 / RACKET',
		glyph: '羽',
		stamp: '一对价',
		bg: '#dfd09f',
		title: '羽毛球拍一对 · 含拍套',
		condition: '轻微使用痕迹',
		campus: '竹园校区',
		price: 45,
		oldPrice: 120,
		delivery: '面交',
		deliveryMoss: true,
		seller: '小满',
		sellerInitial: '满',
		rating: '4.9',
		deals: 15,
		reel: 'racket',
		reelTitle: '羽毛球拍一对 · 含拍套',
		reelSub: '小满 · 竹园校区',
	},
	{
		idx: 7,
		no: 'NO. 07 / BOX',
		glyph: '箱',
		stamp: '三件套',
		bg: '#d7c9d9',
		title: '收纳箱三件套 · 可叠放',
		condition: '几乎全新',
		campus: '杏林校区',
		price: 30,
		oldPrice: 69,
		delivery: '可快递',
		deliveryMoss: false,
		seller: '许同学',
		sellerInitial: '许',
		rating: '4.8',
		deals: 19,
		reel: 'box',
		reelTitle: '收纳箱三件套 · 可叠放',
		reelSub: '许同学 · 杏林校区',
	},
	{
		idx: 8,
		no: 'NO. 08 / KEYBOARD',
		glyph: '键',
		stamp: '手感在线',
		bg: '#d2cabc',
		title: '87 键机械键盘 · 茶轴',
		condition: '轻微使用痕迹',
		campus: '杏林校区',
		price: 120,
		oldPrice: 299,
		delivery: '可快递',
		deliveryMoss: false,
		seller: '高同学',
		sellerInitial: '高',
		rating: '5.0',
		deals: 27,
		reel: 'keyboard',
		reelTitle: '87 键机械键盘 · 茶轴',
		reelSub: '高同学 · 杏林校区',
	},
];

/** reel 视频时长（帧），用于 <Loop> 循环播放 */
export const REEL_FRAMES = 150;
