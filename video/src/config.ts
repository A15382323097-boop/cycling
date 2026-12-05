/**
 * 时间轴与全部文案。
 * 改节奏（换音乐 BPM）或改文案只需要改这个文件。
 *
 * 120 BPM：每拍 15 帧，每小节 60 帧（2 秒）。场景边界全部落在整秒上。
 */
export const FPS = 30;
export const WIDTH = 1080;
export const HEIGHT = 1920;
export const DURATION = 1350; // 45 秒

export const SCENES = {
	s1: {from: 0, dur: 60}, // 0–2s   品牌落印
	s2: {from: 60, dur: 150}, // 2–7s   痛点 Hook
	s3: {from: 210, dur: 210}, // 7–14s  产品亮相
	s4: {from: 420, dur: 180}, // 14–20s 学生认证
	s5: {from: 600, dur: 180}, // 20–26s 担保交易
	s6: {from: 780, dur: 180}, // 26–32s 标价成交 + 面交
	s7: {from: 960, dur: 180}, // 32–38s 信任证明
	s8: {from: 1140, dur: 210}, // 38–45s CTA + 收尾
} as const;

/** 文案全部取自站点与 PRD，未做任何改写 */
export const COPY = {
	brand: 'Cycling',
	brandSub: '校园二手 · 让闲置继续骑下去',
	url: '37nummhazfg1hn343ag.traesite.cn',

	hook1: ['毕业季，', '宿舍堆满带不走的旧物。'],
	hook2: ['开学季，', '新生要买齐一整张清单。'],
	hook3: ['中间隔着的，', '是信任。'],

	heroTitle: ['把毕业季，', '骑进新学年'],
	heroLede: '学长学姐的学习资料、生活用品等，正好是新生开学的清单。',
	searchPlaceholder: '搜一本书、一盏灯、一辆车…',
	hotWordsLabel: '大家在找：',
	hotWords: ['高等数学', '台灯', '折叠车', '收纳箱'],
	reelHint: '左右拖动查看更多 · 点击卡片放大看实拍',

	trust: [
		'仅认证学生可交易',
		'平台担保交易 · 确认收货后放款',
		'支持当面验货与快递',
		'售后协商优先 · 平台可介入',
	],

	auth: {
		eyebrow: 'Verified students only',
		title: ['先证明你是同学，', '再开始交易。'],
		quote:
			'Cycling 只对南山大学在校学生开放。认证后你才能上架商品、下单购买与申请售后，这能让每一次见面都更放心。',
		tabs: ['注册并认证', '已有账号登录'],
		nickname: {label: '昵称', value: '林晓', placeholder: '同学们怎么称呼你'},
		school: {label: '学校', value: '南山大学'},
		campus: {label: '常用校区', value: '竹园校区'},
		email: {label: '校园邮箱', value: 'lin.xiao@nanshan.edu.cn'},
		code: {label: '邮箱验证码', value: '482913', placeholder: '6 位验证码'},
		sendCode: '发送验证码',
		studentNo: {label: '学号', value: '2024010372'},
		submit: '完成认证，进入市场',
		note: '认证信息仅用于身份核验，不会展示给其他同学。',
		stamp: '已认证 · 南山大学',
		stats: [
			{value: '3,420', label: '已认证同学'},
			{value: '24h', label: '最迟审核时长'},
		],
	},

	escrow: {
		eyebrow: 'ESCROW · 担保交易',
		title: ['货款先由平台保管，', '确认收货才结算。'],
		panelTitle: '金额明细',
		rows: [
			{label: '商品金额', value: '¥28.00'},
			{label: '平台服务费', value: '卖家承担 ¥0.00'},
		],
		totalLabel: '应付金额',
		totalValue: '¥28.00',
		pay: '担保支付',
		secure: '付款后货款由平台保管，你确认收货后才会结算给卖家。交付前可申请退款。',
		tip: '平台不支持议价，订单金额以商品标价为准。请勿在聊天中引导站外支付。',
		modalTitle: '确认支付',
		modalSub: '货款将由平台托管，确认收货后结算给卖家。',
		methods: ['支付宝', '微信支付', '校园卡余额'],
		cancel: '取消',
		confirm: '确认支付',
		escrowStatus: '货款进入平台托管',
		flow: ['买家', '平台托管', '卖家'],
		steps: ['待付款', '待交付', '待收货', '已完成'],
	},

	fixed: {
		eyebrow: 'FIXED PRICE · 面交验货',
		title: ['标价即成交价，', '不议价。'],
		tags: ['已认证卖家', '教材书籍', '竹园校区'],
		priceTag: '标价成交',
		chatHead: '林同学',
		chatSub: '已认证 · 南山大学 · 4.9 分',
		chatProduct: '高等数学（第七版）上册',
		chatProductSub: '成色：轻微使用痕迹 · 竹园校区面交',
		system1: '2026-12-03 20:12 · 会话已建立，交易请勿脱离平台',
		theirs1:
			'同学你好，书还在的。封面有一点折角，内页干净，前两章有少量铅笔批注，答案册一起送。',
		mine1: '好的，周末图书馆门口面交可以吗？我想先翻一下内页。',
		theirs2: '可以，周六下午三点，图书馆南门。你到了给我发消息，我带你从侧门进去避风。',
		system2: '卖家承诺：答案册随书赠送 · 已记录，可作为售后依据',
		blockedWho: '系统提示',
		blocked: '消息未送达：平台仅支持担保交易，请勿引导站外支付。',
		inputPlaceholder: '输入消息，按 Enter 发送…',
	},

	proof: {
		stats: [
			{value: 1284, label: '件闲置在售'},
			{value: 36, label: '今日上新'},
			{value: 9602, label: '笔已完成交易'},
		],
		policy: [
			'确认收货后 7 天内可发起售后，货款仍在平台监管。',
			'先与卖家协商，48 小时未响应可申请平台介入。',
			'平台依据商品快照、聊天记录与双方举证给出裁决。',
		],
	},

	cta: {
		eyebrow: 'Sell your idle',
		title: '你的旧物，是别人的开学清单。',
		sub: '三分钟上架，标价即成交价。平台担保交易，确认收货后货款才结算给你。',
		button: '发布一件闲置',
		disclaimer:
			'原型演示 · 页面内商品、卖家与金额均为虚构数据 · 仅用于产品评审，不接入真实支付',
	},
} as const;

/** 音效落点（全局帧）。与各场景内部动画帧对齐。 */
export const SFX = {
	// S1
	stamp1: 20,
	// S2
	whoosh1: 62,
	whoosh2: 108,
	tick1: 155,
	// S3
	whoosh3: 214,
	whoosh4: 268,
	// S4
	type1: 436,
	type2: 446,
	type3: 456,
	type4: 466,
	type5: 476,
	click1: 520,
	stamp2: 528,
	// S5
	click2: 660,
	click3: 690,
	chime: 706,
	tick2: 720,
	tick3: 735,
	tick4: 750,
	tick5: 765,
	// S6
	pop1: 838,
	pop2: 858,
	pop3: 878,
	alert: 906,
	// S7
	rise: 966,
	tick6: 990,
	tick7: 1005,
	tick8: 1020,
	// S8
	whoosh5: 1142,
	stamp3: 1240,
} as const;
