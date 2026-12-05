# Cycling · 校园二手交易 —— Remotion 网站介绍视频方案

## 1. 目标与交付规格

用 Remotion 为 `https://37nummhazfg1hn343ag.traesite.cn`（Cycling · 校园二手交易）制作一支竖屏品牌介绍片。

| 项 | 规格 |
|---|---|
| 画幅 | 9:16 竖屏，1080×1920 |
| 帧率 / 时长 | 30fps / 45 秒 = 1350 帧 |
| 编码 | H.264 MP4 + AAC 音频，CRF 16–18 |
| 声音 | 背景音乐 + 屏幕动态文字，**无旁白**（按"静音也能看懂"设计） |
| 风格 | 奶油纸底 + 深绿 + 朱红印章的编辑感（Editorial）风格，对标 Linear / Notion / Framer 类发布片 |
| 产出 | `video/out/cycling-intro-9x16.mp4` |

---

## 2. 网站信息采集结论（已完成）

### 2.1 产品事实（来源：`Cycling-PRD.html` + 线上站点）

- **定位**：以校园为边界、以学生身份为信任基础的大学生二手交易网站
- **形态**：Web 网站；目标用户在校大学生；交易模式为平台担保交易；准入为学生认证后交易
- **主链路**：学生认证 → 上架/浏览 → 售前咨询 → 担保支付 → 当面/快递交付 → 确认收货 → 售后保障
- **明确不做**：议价/砍价/拍卖、消费信贷、直播带货、内容社区
- **关键规则**：标价即成交价（不议价）；货款确认收货前由平台托管；确认收货后 T+1 结算；确认收货后 7 天内可发起售后；卖家 48 小时未响应可申请平台介入；站外支付消息拦截
- **原型声明**：站内商品、卖家、金额均为虚构演示数据（页脚已声明）

### 2.2 页面与文案（来源：`prototype/*.html`，9 个页面已全部读取）

| 页面 | 文件 | 标题 / 关键文案 |
|---|---|---|
| 首页 | `index.html` | 「把毕业季，**骑**进新学年」/「学长学姐的学习资料、生活用品等，正好是新生开学的清单。」 |
| 信任条 | `index.html` | 仅认证学生可交易 · 平台担保交易 · 确认收货后放款 · 支持当面验货与快递 · 售后协商优先 · 平台可介入 |
| 市场区 | `index.html` | eyebrow `Market / 02` /「今天，谁在出闲置」/「全部来自南山大学认证学生 · 支持当面验货 · 标价即成交价」 |
| 卖家 CTA | `index.html` | eyebrow `Sell your idle` /「你的旧物，是别人的开学清单。」/「三分钟上架，标价即成交价。平台担保交易，确认收货后货款才结算给你。」 |
| 学生认证 | `auth.html` | eyebrow `Verified students only` /「先证明你是同学，再开始交易。」/ 按钮「完成认证，进入市场 →」 |
| 商品详情 | `item.html` | 「高等数学（第七版）上册」/ 标签「已认证卖家」「标价成交」/ 按钮「立即购买 · 平台担保」 |
| 确认订单 | `checkout.html` | 4 步「确认订单 → 担保支付 → 交付 → 确认收货」/ 金额明细 /「担保支付 →」/「付款后货款由平台保管，你确认收货后才会结算给卖家。交付前可申请退款。」 |
| 订单详情 | `order.html` | 状态「待**收货**」/ stepper 待付款·待交付·待收货·已完成 /「确认收货后 7 天内可发起售后，货款仍在平台监管。」 |
| 消息 | `chat.html` | 会话列表 + 商品卡片 + 买卖气泡 + 站外支付拦截提示 |
| 发布闲置 | `publish.html` | eyebrow `Sell / 03` /「把闲置交给下一位同学」/ 4 段表单 + LIVE PREVIEW |
| 我的 | `me.html` | 「林晓 · 已认证 · 南山大学」/ 在售·已售·信用分 / Tab：我的商品·我的订单·我的售后·账号认证 |
| 售后 | `aftersales.html` | 「售后申请」/「提交售后申请」/「申请平台介入」 |
| 页脚 | 各页 | 「Cycling 校园二手 · 让闲置继续骑下去」/ 原型演示免责声明 |

### 2.3 首页 8 件商品数据（视频中商品卡与 reel 卡的唯一数据源）

| # | 标题 | 现价 | 原价 | 成色 | 校区 | 交付 | 卖家 | 评分 | 成交 | 印章 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 高等数学（第七版）上册 | ¥28 | ¥52 | 轻微使用痕迹 | 竹园 | 面交 | 林同学 | 4.9 | 23 | 面交优先 |
| 2 | 考研英语真题 2015–2025 | ¥45 | ¥89 | 轻微使用痕迹 | 竹园 | 面交 | 周学姐 | 5.0 | 41 | 含手写笔记 |
| 3 | 宿舍护眼台灯 · 三档色温 | ¥35 | ¥79 | 几乎全新 | 杏林 | 可快递 | 陈同学 | 4.8 | 12 | 几乎全新 |
| 4 | 20 寸折叠自行车 · 送车锁 | ¥260 | ¥699 | 明显使用痕迹 | 竹园 | 面交 | 阿泽 | 4.9 | 8 | 仅此一件 |
| 5 | 迷你冰箱 45L · 静音款 | ¥180 | ¥399 | 轻微使用痕迹 | 杏林 | 自提 | 吴同学 | 4.7 | 6 | 宿舍神器 |
| 6 | 羽毛球拍一对 · 含拍套 | ¥45 | ¥120 | 轻微使用痕迹 | 竹园 | 面交 | 小满 | 4.9 | 15 | 一对价 |
| 7 | 收纳箱三件套 · 可叠放 | ¥30 | ¥69 | 几乎全新 | 杏林 | 可快递 | 许同学 | 4.8 | 19 | 三件套 |
| 8 | 87 键机械键盘 · 茶轴 | ¥120 | ¥299 | 轻微使用痕迹 | 杏林 | 可快递 | 高同学 | 5.0 | 27 | 手感在线 |

首页统计：1,284 件闲置在售 / 36 今日上新 / 9,602 笔已完成交易
搜索占位：「搜一本书、一盏灯、一辆车…」；热词：高等数学、台灯、折叠车、收纳箱

### 2.4 视觉语言（来源：`prototype/assets/style.css`）

**色板（视频调色唯一依据）**

| Token | 值 | 用途 |
|---|---|---|
| `--paper` | `#F4EFE1` | 页面底色（奶油纸） |
| `--paper-2` | `#ECE5D6` | 次级底色 |
| `--card` | `#FBF7EC` | 卡片底 |
| `--ink` | `#13251D` | 主文字 |
| `--ink-soft` | `#3E4B43` | 次级文字 |
| `--muted` | `#7C8B80` | 弱化文字 |
| `--line` / `--line-strong` | `#E3DDCE` / `#CFC6B2` | 分割线 |
| `--green` | `#14654A` | **品牌主色**（CTA、强调） |
| `--green-deep` | `#0E3A2A` | 深绿（深色区块、modal 遮罩） |
| `--mint` / `--mint-soft` | `#CFE3D6` / `#E6EFE8` | 高亮条、标签 |
| `--vermilion` | `#D9482B` | 价格、印章、未读角标 |
| 信任条底 | `#DCE9DF` | trust pill |
| 卡片色块 | `#cdd8c3` `#e8c9a6` `#e6c2b5` `#b9c8d4` `#cfdfd2` `#dfd09f` `#d7c9d9` `#d2cabc` | 8 件商品 thumb 底色 |

**字体**：标题/正文为 PingFang SC 系无衬线（800 字重、负字距 `-0.02em ~ -0.035em`）；价格、印章、商品字形（glyph）、页脚品牌用宋体系衬线。视频统一为 **Noto Serif SC（大标题/价格/印章）+ Noto Sans SC（UI 与正文）**。

**标志性设计母题（视频必须复用）**
1. 奶油纸底 + SVG `feTurbulence` 颗粒（opacity 0.028）
2. Hero 标题「骑」字下方的 **mint 高亮条**（`#CFE3D6`，圆角 4px）
3. **倾斜的横向 reel 卡片轨**：10:16 竖卡，`perspective(1100px) rotateY()`，中间小两边大（`--tilt` 最大 ±14°，`--grow` 0→1），卡片带底部渐变遮罩、播放按钮、衬线价格胶囊
4. **印章/票券式商品卡**：等宽 `NO. 01 / BOOK` 编号 + 超大衬线汉字字形 + 旋转 -3° 的虚线印章标签
5. 药丸形按钮与标签（`border-radius: 999px`）、`mono` 字体 eyebrow（`letter-spacing .22em`）带绿色短横前缀
6. 深绿底 + 旋转轮辐线稿（`wheel-bg`，60s 线性旋转）
7. 柔和阴影：`0 8px 24px rgba(19,37,29,.07)` / hover `0 14px 34px rgba(19,37,29,.12)`
8. 圆角：卡片 16px，reel 22px，modal 26px

**动效曲线（视频 easing 直接沿用）**
- 入场：`cubic-bezier(.2,.7,.2,1)`（reveal，0.6s，错峰 .06/.14/.22/.3s）
- reel modal 展开：`cubic-bezier(.2,.8,.2,1)`，0.46s
- 按钮 hover 上浮 2px + 阴影；卡片 hover 上浮 4px
- reel 自动滚动 60px/s，hover 减速到 0.3

### 2.5 可用素材清单（全部在本地）

- **实拍视频 8 段**：`prototype/assets/reels/{book,exam,lamp,bike,fridge,racket,box,keyboard}.mp4`（0.24–0.6 MB/个）
- **视频封面 8 张**：`prototype/assets/reels/*.jpg`（0.17–0.4 MB/个）
- **品牌 Logo 3 个**：`prototype/assets/brand/logo-primary.svg`（横版字标 + 圆形箭头环，深绿）、`logo-mark.svg`（独立图形标）、`logo-reverse.svg`（反白版）
- **品牌预览页**：`brand/preview.html`、`brand/icon-tile.svg`

### 2.6 仍需采集 / 待确认

| 项 | 状态 | 处理方式 |
|---|---|---|
| reel 视频实际分辨率与时长 | 待测 | 实施第 1 步用 `npx remotion ffprobe` 读取；CSS 用 `object-fit: cover` + 10:16 容器兜底 |
| 中文字体文件 | 待下载 | 从 google/fonts 仓库取 `NotoSerifSC[wght].ttf`、`NotoSansSC[wght].ttf` 自托管；失败则回退系统 Songti SC / Microsoft YaHei |
| 背景音乐 | 待定 | 默认用脚本合成（无授权风险）；若你提供曲目，替换 `public/audio/music.wav` 并按其 BPM 调整 `src/config.ts` |
| CTA 中的网址 | 默认用线上地址 | 集中在 `src/config.ts`，一行可改 |
| 学校名 | 默认沿用演示数据「南山大学」 | 视频结尾保留「原型演示 · 商品、卖家与金额均为虚构数据」免责声明 |

---

## 3. 参考风格与风格落点

**结构参考**：45 秒 8 段式 SaaS 发布片（Logo → 价值主张 → 功能演示 → 信任点 → 功能演示 → CTA → 品牌收尾），前 3 秒内必须出现产品或产品界面，全程按静音可懂设计。

**镜头语言参考与落点**

| 参考 | 借鉴点 | 本片落点 |
|---|---|---|
| Framer | 重建并平滑光标路径（不用原始录屏）；对 UI 局部 punch-in；无限画布漂移建立尺度 | 所有 UI 用 React 重建，光标路径用 spring 平滑；S5 对「担保支付」按钮与金额做推近 |
| Notion | 温暖非技术受众；用填入真实内容的模板而非空 UI | 全部使用站内真实商品与文案，不用占位符 |
| Linear / Arc | 统一高速、非线性缓动、"hit fast and land slow" | 全片 120 BPM 卡拍；入场 `cubic-bezier(.22,1,.36,1)`，spring snappy `{stiffness:400,damping:30}` |
| Stripe | 递增剪辑率；关键状态闪切 | S5 支付成功瞬间硬切到「货款托管中」状态 |
| 闲鱼 | 「翻面感」转场衔接不同产品面 | S6 商品卡翻转揭示「标价成交」印章 |
| 飞书 | 多层动力学混合而非用力感 | 纸面颗粒层、轮辐线稿层、UI 层三层不同速率运动 |

**明确避免（廉价感黑名单）**：深色紫渐变、emoji 当图标、所有元素同速同延迟入场、纯色无层次背景、整段未剪辑录屏、千篇一律卡片网格。

---

## 4. 分镜脚本（8 场 / 45 秒 / 120 BPM，每拍 15 帧）

全局：奶油纸底 `#F4EFE1` + 颗粒层；每 1–2 秒画面必须有变化；竖屏安全区上下各留 120px。

### S1 · 品牌落印（0–2s，帧 0–60）
- **画面**：奶油纸面。`logo-mark` 圆形箭头环从 0° 旋转到 360° 并由 1.4 倍缩到 1 倍落定；落定瞬间朱红 `#D9482B` 印章圈向外扩散 + 纸面轻微震动；随后 `logo-primary` 字标遮罩上移显现。
- **文字**：Cycling / 校园二手 · 让闲置继续骑下去
- **音效**：stamp thud + 低音起
- **出屏**：整体上移并淡出，接 S2

### S2 · 痛点 Hook（2–7s，帧 60–210）
- **画面**：无 UI，纯动态文字 + 8 张真实 reel 封面卡片。三句递进：
  1. 「毕业季，宿舍堆满带不走的旧物。」→ 封面卡片从底部错落堆叠
  2. 「开学季，新生要买齐一整张清单。」→ 卡片重新排成清单网格
  3. 「中间隔着的，是**信任**。」→ 一条绿色虚线把画面一分为二，「信任」下 mint 高亮条擦出
- **音效**：whoosh ×2、轻 tick

### S3 · 产品亮相 Reveal（7–14s，帧 210–420）—— 全片高光
- **画面**：顶部 trust pill 滑入（仅认证学生可交易 · 平台担保交易 · 确认收货后放款）；大标题「把毕业季，骑进新学年」逐行遮罩揭示，「骑」字下 mint 高亮条从左擦出；副标「学长学姐的学习资料、生活用品等，正好是新生开学的清单。」
- **reel 轨**：8 张 10:16 竖卡（真实 mp4 播放）横向滑入，复刻 `--tilt`/`--grow` 的中间小两边大透视；卡片带底部渐变遮罩、播放按钮、衬线价格胶囊（¥28/¥45/¥35/¥260/¥180/¥45/¥30/¥120）
- **底部**：搜索栏「搜一本书、一盏灯、一辆车…」+ 热词标签
- **音效**：音乐进入主旋律 + whoosh

### S4 · 功能一：仅认证学生可交易（14–20s，帧 420–600）
- **画面**：eyebrow `VERIFIED STUDENTS ONLY`；大字「先证明你是同学，再开始交易。」
- **UI（重建 auth.html 表单）**：昵称 / 学校 / 校区 / 校园邮箱 / 学号 逐项打字填入；6 位验证码逐位弹出；光标点击「完成认证，进入市场 →」+ 点击涟漪
- **高潮**：绿色印章「已认证 · 南山大学」盖下（scale 2.2→1、旋转 -6°、纸面震动）
- **音效**：typing ticks、click、stamp thud

### S5 · 功能二：平台担保交易（20–26s，帧 600–780）
- **画面**：eyebrow `ESCROW · 担保交易`；大字「货款先由平台保管，确认收货才结算。」
- **UI（重建 checkout 金额明细）**：商品金额 ¥28.00 / 平台服务费 卖家承担 ¥0.00 / 应付金额 ¥28.00
- **动作**：光标点击「担保支付 →」→ 支付弹窗（支付宝 / 微信支付 / 校园卡余额）→ 点击「确认支付」→ 硬切到状态「货款托管中」
- **资金流**：¥28.00 沿「买家 → 平台托管 → 卖家」三段滑动
- **stepper**：待付款 → 待交付 → 待收货 → 已完成 依次点亮（当前态深绿、已完成 mint）
- **音效**：click、success chime、tick ×4

### S6 · 功能三：标价成交 + 当面验货（26–32s，帧 780–960）
- **画面**：eyebrow `FIXED PRICE · 面交验货`；大字「标价即成交价，不议价。」
- **UI**：商品卡（高等数学 ¥28 / 原价 ¥52 / 印章「标价成交」/ 标签「面交」）翻转揭示印章并推近
- **聊天**：买家「周末图书馆门口面交可以吗？」→ 卖家「可以，周六 15:00 南门见。」
- **拦截演示**：买家发「加我微信转账更便宜」→ 气泡变朱红虚线 + 系统提示「请使用平台担保交易」（复刻 `.msg.blocked`）
- **音效**：bubble pop ×3、alert

### S7 · 信任证明（32–38s，帧 960–1140）
- **画面**：三个数字 count-up（绿色 800 字重）：1,284 件闲置在售 / 36 今日上新 / 9,602 笔已完成交易
- **trust pill** 四条依次点亮
- **售后时间线**：确认收货后 7 天内可发起售后 → 48 小时未响应可申请平台介入 → 平台依据商品快照与聊天记录裁决
- **音效**：count ticks、上升音

### S8 · CTA + 品牌收尾（38–45s，帧 1140–1350）
- **画面**：深绿底 `#0E3A2A` + 纸色文字 + 缓慢旋转的轮辐线稿（复刻首页 CTA 区块）
- **文字**：衬线大字「你的旧物，是别人的开学清单。」/「三分钟上架，标价即成交价。平台担保交易，确认收货后货款才结算给你。」
- **CTA 按钮**：「发布一件闲置 →」上浮入场
- **收尾**：`logo-reverse.svg` + 「Cycling · 校园二手 · 让闲置继续骑下去」+ 网址
- **免责小字**：「原型演示 · 页面内商品、卖家与金额均为虚构数据」
- **音效**：音乐收束 + 印章尾音

---

## 5. 技术方案

### 5.1 工程位置与结构

新建独立工程 `d:\trae ai agent全国大学生创意大赛\video\`（与 `prototype/` 分离，不污染站点源码）。

```
video/
  package.json
  tsconfig.json
  remotion.config.ts
  scripts/
    gen-audio.mjs            # 纯 Node 合成音乐与音效 WAV
  public/
    reels/*.mp4, *.jpg       # 从 prototype/assets/reels 复制
    brand/*.svg              # 从 prototype/assets/brand 复制
    fonts/*.ttf              # Noto Serif SC / Noto Sans SC
    audio/music.wav, sfx/*.wav
  src/
    index.ts                 # registerRoot
    Root.tsx                 # Composition: 1080×1920, 30fps, 1350 帧
    config.ts                # 场景起止帧 + 全部文案（改文案/改节奏只改这里）
    theme.ts                 # 色板、字体名、easing、spring 预设
    fonts.ts                 # @remotion/fonts 加载 + delayRender 门控
    data.ts                  # 8 件商品数据、trust 条目、统计数字
    Video.tsx                # 场景编排 + 全局颗粒层 + Audio
    components/
      Paper.tsx              # 奶油纸底 + feTurbulence 颗粒
      KineticText.tsx        # 逐行遮罩揭示
      MintUnderline.tsx      # 「骑」字高亮条擦出
      Reel.tsx               # 10:16 竖卡：OffthreadVideo + 遮罩 + 播放钮 + 价格胶囊
      ReelRail.tsx           # 透视倾斜轨道（复刻 --tilt/--grow）
      ProductCard.tsx        # 印章式商品卡（编号 + 字形 + 印章）
      TrustPill.tsx
      Stamp.tsx              # 盖章动画
      Cursor.tsx             # 平滑光标 + 点击涟漪
      CountUp.tsx
      Stepper.tsx
      ChatBubble.tsx
      BrowserFrame.tsx       # 竖屏设备/窗口外框
    scenes/
      S1Logo.tsx … S8CTA.tsx
  out/
    cycling-intro-9x16.mp4
```

### 5.2 依赖（版本保持一致）

```
remotion, @remotion/cli, @remotion/fonts, @remotion/transitions
react, react-dom, typescript, @types/react
```

不引入 `@remotion/three`（CSS 3D 透视足够）、不引入 `@remotion/google-fonts`（中文字体分片请求易触发 delayRender 超时）、不引入 Playwright（UI 全部依据已读取的 HTML/CSS 源码重建，比截图更精确且可无损推近）。

### 5.3 关键实现约定

- **UI 全部用 React 重建**，色值/圆角/阴影/字重直接取自 `style.css` 的 token，保证与站点一致且任意缩放清晰。
- **reel 视频**用 `<OffthreadVideo>`（渲染时 FFmpeg 精确抽帧，无闪烁/重复帧），封面用 `<Img>`。
- **本地资源**一律 `staticFile()`；不使用远程图片（避免 CORS）。
- **字体**用 `@remotion/fonts` 的 `loadFont({ family, url: staticFile(...), weight })` 集中在一个模块导出，用 `delayRender`/`continueRender` 门控；`catch` 分支必须调用 `continueRender()`，否则渲染卡死。
- **时间轴**集中在 `src/config.ts`（场景起止帧 + 文案），120 BPM 下每拍 15 帧，场景边界全部落在整秒。
- **转场**手写在各场景的入场/出场（stamp 落印、mint 条擦除、zoom match-cut），不用通用 fade 堆叠。
- **颗粒层**复刻 `style.css` 的 `body::before` feTurbulence data URI（固定 seed，渲染确定）。

### 5.4 音频方案

`scripts/gen-audio.mjs` 纯 Node 写 PCM WAV，无第三方素材、无授权风险：

- `public/audio/music.wav`：45 秒、120 BPM，柔和 pad + pluck 分解和弦 + 轻 kick，段落与场景边界对齐（0–2s 引子，2–7s 铺垫，7s 起主旋律，38s 起收束）
- `public/audio/sfx/`：`stamp.wav`（盖章）、`whoosh.wav`、`click.wav`、`tick.wav`、`chime.wav`（支付成功）、`pop.wav`（气泡）、`alert.wav`（拦截）、`rise.wav`（数字上升）

替换入口：把自有音乐放到 `public/audio/music.wav`，再按其 BPM 调整 `src/config.ts` 的场景帧。

### 5.5 渲染命令

```bash
npx remotion compositions src/index.ts
npx remotion still src/index.ts CyclingIntro out/stills/s3-150.png --frame=360
npx remotion studio
npx remotion render src/index.ts CyclingIntro out/cycling-intro-9x16.mp4 --codec=h264 --crf=17
```

---

## 6. 实施步骤

### 阶段 1 · 脚手架与素材（可并行）
1. 创建 `video/`，初始化 `package.json`、tsconfig、remotion.config.ts，安装依赖
2. 复制 `prototype/assets/reels/*` 与 `prototype/assets/brand/*` 到 `video/public/`
3. 下载 Noto Serif SC / Noto Sans SC 到 `public/fonts/`（失败则记录并走系统字体回退）
4. `npx remotion ffprobe` 读取 8 段 reel 的分辨率/时长/帧率，记录到 `src/data.ts` 注释
5. 写 `scripts/gen-audio.mjs` 并生成音乐与音效

### 阶段 2 · 基础层
6. `theme.ts`（色板/字体/easing/spring）、`fonts.ts`（字体加载门控）、`config.ts`（时间轴 + 文案）、`data.ts`（商品与统计数据）
7. `Paper.tsx`、`KineticText.tsx`、`MintUnderline.tsx`、`Stamp.tsx`、`Cursor.tsx`、`CountUp.tsx` 等基础组件
8. `Root.tsx` 注册 Composition（1080×1920 / 30fps / 1350 帧），`Video.tsx` 编排 8 个 Sequence + 颗粒层 + Audio

### 阶段 3 · 场景实现（按 S1→S8 顺序，每场完成后抽帧自检）
9. S1 品牌落印、S2 痛点 Hook
10. S3 产品亮相（含 `Reel.tsx` / `ReelRail.tsx` / `TrustPill.tsx`）
11. S4 学生认证（表单打字 + 盖章）、S5 担保交易（金额面板 + 支付弹窗 + 资金流 + stepper）
12. S6 标价成交与面交（`ProductCard.tsx` + `ChatBubble.tsx` + 拦截态）、S7 信任证明
13. S8 CTA 与收尾

### 阶段 4 · 校验与渲染
14. 抽帧自检：每场抽 2–3 帧，用 Read 工具查看图片，检查中文渲染、竖屏安全区、文字溢出、元素重叠
15. `npx remotion studio` 通看节奏，确认每 1–2 秒有画面变化、场景边界卡拍
16. 渲染全片，核对时长 45.0s、分辨率 1080×1920、含音轨
17. 输出最终文件并交付

---

## 7. 假设与决策

| # | 决策 | 理由 |
|---|---|---|
| D1 | UI 用 React 重建，不用站点截图 | 竖屏下桌面截图不可读；重建可无损推近、可做光标/打字/状态动画；源码已完整读取，保真度有保障 |
| D2 | 竖屏下 reel 卡放大到约 300–340px 宽，标题字号 96–110px | 10:16 的 reel 卡天然契合竖屏，是本片最强的视觉资产 |
| D3 | 音乐用脚本合成而非下载素材 | 无授权风险、可按 120 BPM 精确卡拍、可复现；保留一键替换入口 |
| D4 | 不加旁白与字幕 | 用户选择；按静音可懂设计，关键数字与 CTA 全部上屏 |
| D5 | 沿用演示数据（南山大学、虚构商品与金额）并在片尾保留免责声明 | 与站点页脚声明一致，避免误导 |
| D6 | 字体自托管而非 `@remotion/google-fonts` | 中文字体分片请求多，易触发 delayRender 超时；自托管渲染稳定 |
| D7 | 120 BPM、场景边界落在整秒 | 每拍恰为 15 帧，卡拍精确且易调整 |
| D8 | 只做 9:16，不出横屏 | 用户选择 |

---

## 8. 风险与回退

| 风险 | 回退方案 |
|---|---|
| 字体下载失败或渲染时未生效 | 回退系统 Songti SC / Microsoft YaHei；抽帧检查字重是否一致 |
| reel 视频实际比例非 10:16 | 容器固定 10:16 + `object-fit: cover`，视觉不受影响 |
| 合成音乐观感不足 | 替换 `public/audio/music.wav` 并按新 BPM 调整 `src/config.ts` |
| 渲染耗时过长 | 调整 `--concurrency` / `--scale`，必要时用 `npx remotion benchmark` 找最优 |
| 竖屏排版拥挤 | 逐场抽帧检查，优先保证大标题与关键数字可读，次要信息可裁 |

---

## 9. 验证清单

- [ ] `npx remotion compositions` 能列出 `CyclingIntro`，1080×1920 / 30fps / 1350 帧
- [ ] 8 场场景起止帧与 `src/config.ts` 一致，总长 45.0s
- [ ] 抽帧检查：中文字体正常（无豆腐块/回退字重）、无文字溢出或元素重叠、上下安全区留白
- [ ] reel 卡内视频正常播放且无闪烁/重复帧
- [ ] 站点色值与视频一致（`#F4EFE1` / `#14654A` / `#13251D` / `#D9482B` / `#CFE3D6`）
- [ ] 文案与站点完全一致（无自造文案）
- [ ] 片尾含免责声明与网址
- [ ] 成片含音轨，音乐与场景边界对齐
- [ ] 最终 MP4 可正常播放，H.264 + AAC
