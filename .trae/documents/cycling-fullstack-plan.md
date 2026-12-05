# Cycling 真实化改造方案（真实注册交易 + 真实数据 + 微信/支付宝）

## Context

现在 `prototype/` 是一套打磨很久的**静态原型**：9 个页面、全部商品/卖家/订单/聊天/售后都是写死的假数据，`assets/app.js`（约 350 行）里的交互全是前端演示（toast、假跳转、模拟支付弹窗），没有任何后端与持久化。业务规则写在 `Cycling-PRD.html`。

用户希望把它变成**所有人都能注册交易的真实网站**：取消"必须学生认证"的限制、所有数据真实输入并持久化、接入微信支付与支付宝、跑在自己的云服务器上，同时**保留现有 9 个页面和整套视觉**，并需要一个简易管理后台（售后仲裁、违规商品处理）。

已确认的前提：用户**目前没有微信/支付宝商户资质**（营业执照、商户号、密钥、备案域名都没有，个人无法开通）。因此支付先做"模拟支付 + 完整真实接口骨架"，资质到位后改配置即可切换真实收款。

目标产出：一个可真实注册、发布（含图片/视频上传）、浏览搜索、下单、支付（先模拟）、交付、确认收货、售后协商与平台仲裁的完整闭环站点。

## 必须先讲清的三条硬约束

1. **真实收款需要资质**：微信支付需商户号 + APIv3 密钥 + 平台证书；支付宝需企业/个体执照 + ICP 备案 + 应用 APPID；回调必须是已备案的 HTTPS 域名。个人无法开通。
2. **没有资质就不能"托管资金"**：平台不能真实收款，也不能做分账（二次清算需支付牌照）。现阶段做法是**账本记账 + 后台人工结算**（运营用个人收款转账给卖家并回填凭证）；页面文案里的"货款由平台托管"必须同步改掉，否则是虚假宣传。
3. **需要一台长期在线的 Linux 服务器 + 域名 + HTTPS**。现有 Trae 静态部署链接（`37nummhazfg1hn343ag.traesite.cn`）只托管静态文件，改造后不再适用。

## 架构（推荐方案）

- **后端**：Node 24 + Express + better-sqlite3（WAL 模式）。单机零运维、备份即拷文件、事务足够；并发写上来后再迁 PostgreSQL（schema 用 Drizzle 写，留迁移余地）。PM2 只开 1 个实例（SQLite 单写者）。
- **目录**（`prototype/` 现有文件基本不动，保持视觉与类名）：

```
prototype/              静态壳：9 页 + style.css + reels.js + brand/ + reels/
  assets/api.js         新增：fetch 封装、登录态、header 水合、统一错误/骨架态
  assets/pages/*.js     新增：每页一个模块（home/item/auth/publish/chat/checkout/order/aftersales/me）
  admin.html            新增：管理后台
server/
  src/{app.js,db/,routes/,services/,payments/,jobs/,middleware/}
  data/cycling.db  uploads/{img,video}/YYYY/MM/  scripts/{seed,promote-admin}
```

- **鉴权**：HttpOnly + SameSite=Lax + Secure 的 session cookie，session 落 `sessions` 表（可吊销）；密码用 `node:crypto.scrypt` + 每用户 salt；写接口校验 `Origin` + `X-Requested-With` 防 CSRF。MVP 不做邮箱验证码（无 SMTP/备案域名），用限流兜底；邮箱验证与找回密码放后续。
- **上传**：multer 内存接 → 校验 magic bytes → sharp 重编码 WebP（≤1600px、剥 EXIF）→ 落盘 `uploads/img/YYYY/MM/<uuid>.webp`；单图 ≤10MB、1–9 张、首图为封面；视频每商品 ≤1 条（mp4/webm ≤30MB、≤15s），前端截首帧作 poster；禁 SVG/HTML。

## 数据表（金额一律整数分，时间存 UTC）

| 表 | 关键字段 / 状态枚举 |
|---|---|
| users | id, email UNIQUE, phone, password_hash, nickname, campus, role `user\|support\|finance\|admin`, status `active\|frozen`, credit_score |
| sessions | id PK, user_id, expires_at, ip, ua |
| products | id, seller_id, title, category `books\|exams\|digital\|life\|transport\|other`, condition `new\|almost_new\|light_use\|heavy_use`, price_cents, orig_price_cents, stock 1–99, campus, delivery `meet\|express\|both`, shipping_cents, meet_place, description, status `on_sale\|locked\|sold\|draft\|off_shelf`；索引 (status,category,price,created_at) |
| product_media | id, product_id, kind `image\|video`, url, poster_url, sort_order |
| orders | id, order_no UNIQUE, buyer_id, seller_id, product_id, qty, **快照** snapshot_title/cover/condition/category/campus, unit_price_cents, item_amount_cents, shipping_cents, paid_cents, delivery_type, address_snapshot, status `pending_payment\|pending_delivery\|pending_receipt\|completed\|closed\|refunded\|aftersales`, close_reason, expire_at, delivered_at, auto_confirm_at, completed_at |
| order_events | id, order_id, type, actor_id, payload_json（渲染 stepper / 时间线） |
| payments | id, payment_no UNIQUE, order_id, channel `mock\|wechat\|alipay`, scene `native\|h5\|pc\|wap`, amount_cents, status `pending\|succeeded\|failed\|closed`, channel_txn_id UNIQUE, notify_raw, paid_at |
| refunds | id, refund_no, payment_id, order_id, amount_cents, status, reason, operator_id |
| ledger_entries | id, order_id, user_id, type `escrow_in\|settle_out\|fee\|refund`, amount_cents, status, memo（无资质阶段的"记账"） |
| conversations / messages | UNIQUE(product_id,buyer_id,seller_id)；messages.type `text\|system\|blocked`, blocked_reason |
| aftersales_cases | id, case_no, order_id, buyer_id, seller_id, reason, expect_type, expect_amount_cents, status `pending_seller\|negotiating\|pending_arbitration\|resolved\|adjudicated`, seller_reply_deadline, result_type, result_amount_cents, adjudicated_by |
| aftersales_evidence / admin_audit_logs | 举证文件；管理员操作审计（谁、对谁、原因） |

## 支付模块

统一抽象 `PaymentProvider { createPayment, queryPayment, refund, verifyNotify }`，三个实现：`MockProvider`（无网络、真实走完状态流转）、`WechatProvider`（v3：Native 扫码 / H5 + 退款 + 回调 AES-256-GCM 解密验签）、`AlipayProvider`（page.pay / wap.pay + trade.refund + RSA2 验签）。用 `PAY_MODE=mock|live` 与各渠道 env 切换，**前端与订单流转代码零改动**。

- **幂等**：回调先验签 → `UPDATE payments SET status='succeeded', channel_txn_id=? WHERE payment_no=? AND status<>'succeeded'`，`rowsAffected=1` 才在同一事务里推进订单 `pending_payment→pending_delivery`、写 `order_events`、写 `ledger_entries(escrow_in)`；`channel_txn_id` 唯一索引兜住跨单重复入账。
- **补偿 job**：每分钟对 `pending` 且创建 >2min 的支付主动查单；对过 `expire_at` 的 `pending_payment` 订单关闭并释放库存。
- **现在就能写**：抽象层、orders/payments/refunds/ledger 表、Mock provider、notify 路由与验签骨架、幂等与对账 job、后台结算/退款工单、**支付宝沙箱联调**（沙箱无需资质）。
- **必须等资质**：微信 Native/H5 真实下单（v3 无可用沙箱）、支付宝正式环境、任何 HTTPS 回调域名。

## 管理后台

`prototype/admin.html` + `assets/admin.js`，复用 `style.css` 里的 `.panel/.list-row/.tabs/.tag/.btn/.kv/.table`，只加少量 `admin.css`。权限走 `users.role`，`/api/admin/*` 过 `requireRole('support'|'finance'|'admin')`；**首个管理员只能用 CLI 提升**（`node server/scripts/promote-admin.js <email>`），注册接口永不产出管理员；每次操作写 `admin_audit_logs`。最小范围：待仲裁售后列表 + 裁决（退款金额/驳回）、商品列表 + 强制下架、用户列表 + 封禁、订单列表 + 人工结算/退款执行、账本与支付流水查看。

## 前端改造（保留 HTML 结构与类名）

**新增 `prototype/assets/api.js`**：`api(path, opts)`（带 cookie、JSON、401 跳 `auth.html`）、`renderHeader()`（把 9 页重复 header 里的头像/消息徽章换成真实昵称与未读数，未登录显示"登录/注册"）、统一错误与骨架态；继续复用 `window.cycToast`。

**`assets/app.js` 分段替换**（保留 toast、导航高亮、`[data-toast]`、me 的 tab 切换、详情切图）：

- 首页（L36–102）：删掉本地 `cards` 数组，改为请求 `GET /api/products`，用同一套 `.card` 结构（`.thumb/.card-body/.card-title/.card-meta/.price/.tag/.card-seller`）模板生成；分类 chip / 搜索 / 排序只改 URL 参数并重查（输入 250ms 防抖）。**`style.css` 需补** `.thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}`（现在 `.thumb` 是色块 + `.glyph`，见 style.css L251–259），有图时隐藏 `.glyph`；校区下拉补 `id`。
- 发布（L104–149）：实时预览保留；`#upload-box` 接隐藏 `<input type=file multiple>` + 缩略图 + `POST /api/media`；`#publish-submit` 改 `POST /api/products`，成功跳 `item.html?id=`；库存/校区/约见地点等无 id 的输入补 id。
- 会话（L151–199）：`.thread` 与 `#messages` 由接口渲染 + 3s 轮询；发送走接口，服务端命中站外支付/联系方式返回 422 时渲染 `.msg.blocked`；**拦截正则搬到服务端并扩展**（手机号/QQ/链接/收款码变体）；`item.html` 的"聊一聊"改 `chat.html?productId=`。
- 下单（L201–243）：`unit/stock/shipping` 从 `GET /api/products/:id` 取；`#pay-confirm` → 建单 + 建支付 → 跳 `payUrl`；去掉"校园卡"选项；`.deliv[data-ship]` 由商品 delivery 生成。
- 订单（L245–262）：`order.html?id=`，`#confirm-receipt` 走接口，stepper/时间线由 `order_events` 渲染。
- 售后（L264–308）：`#as-result` 目前被当成"触发裁决"的按钮（演示 bug），改为只展示结果；卖家响应与裁决由服务端状态驱动；`[data-evidence]` 换真实 file input。
- 登录（L337–353）：`auth.html` 的输入框目前**没有 id/name**，需补齐；提交按钮改成真实 `POST /api/auth/register|login`；**注册表单去掉学号/学生证/邮箱验证码**（用户要求所有人可注册），加密码字段，左侧文案"只对南山大学在校学生开放"同步改掉。
- 我的（L310–321）：tab 切换保留，切换时懒加载四个 panel 数据。

**`assets/reels.js` 逻辑不用改**，但卡片必须先于脚本存在：`index.html` 里改为由 `api.js` 渲染完 `#reel-rail` 后再动态插入 `reels.js`（或把 IIFE 改成 `window.initReels()` 再调用）。无视频的商品只给 `data-poster`、不给 `data-src`，现有"video error → 退回封面运镜"分支可直接复用。现有 8 张封面/短片用 seed 脚本导入成真实商品，避免上线空站。

**必须同步改掉的文案**（否则与真实产品矛盾）：`index.html` L31 trust-bar"仅认证学生可交易"、L176–178 stats-strip 写死的三个数字、L189"全部来自南山大学认证学生"、L355 footer"原型演示 · 页面内商品、卖家与金额均为虚构数据 · 不接入真实支付"、L368 reel-modal meta"南山大学 · 认证学生"；`auth.html` L33–39 的"Verified students only / 已认证同学 3,420"；以及所有"货款由平台托管"表述（无资质阶段改为"平台代管记账，模拟支付演示"）。

## 落地顺序（每阶段可独立验证）

1. **阶段 0 骨架**：Express + SQLite 迁移 + 静态托管 + seed 8 个商品 + `/healthz`。验证：本地 `npm run dev` 打开首页，商品来自数据库。
2. **阶段 1 交易闭环**：注册登录 session、发布+上传、列表/筛选/排序、详情、下单锁库存、模拟支付、交付/确认收货、超时 job、我的页面。验证：两个账号完整走完一单；30 分钟不付款自动关闭并释放库存。
3. **阶段 2 沟通与纠纷**：聊天轮询 + 服务端拦截、售后三态 + 举证、管理后台（仲裁/下架/用户/订单）、账本与人工结算工单。验证：拦截生效；仲裁后订单转已退款/部分退款。
4. **阶段 3 体验**：真实商品视频、搜索优化、站内通知、评价与信用、举报。
5. **阶段 4（资质到位后）**：支付宝沙箱联调 → 真实支付、退款自动化、结算自动化、备案与合规文案。

## 部署（Linux 云服务器）

Ubuntu + Node 24（nvm）+ `npm ci --omit=dev`（**不要拷 Windows 的 node_modules**，sharp/better-sqlite3 需在 Linux 重编）+ PM2（`instances:1`、`TZ=Asia/Shanghai`）。Nginx：`root` 指向 `prototype/`，`/api` 反代 3000，`/uploads` 用 `alias` + 只允许图片/视频后缀 + 禁执行 + 长缓存，`client_max_body_size 32m`，`location ~ /\.` deny；certbot 上 HTTPS 并强制跳转。备份：每日 cron `sqlite3 cycling.db ".backup …"` + `rsync uploads`。上线只发 `prototype/` + `server/`；`brand/`、`video/`、`.screenshots/`、`.trae-html-share-packages/` 不上线。

## 验证

- **本地端到端**：Windows 上 `npm run dev`，用两个账号走：注册 → 发布（上传图片/视频）→ 搜索筛选 → 下单 → 模拟支付 → 卖家交付 → 买家确认收货 → 发起售后 → 卖家拒绝 → 升级仲裁 → 后台裁决退款。
- **关键用例**：并发下单不超卖（`BEGIN IMMEDIATE` + 条件扣库存，影响行数 0 即失败）；同一支付回调重复投递只入账一次；非订单参与者访问订单/会话/售后返回 403；聊天里发"加我微信/收款码"被服务端拦截并入库 `blocked`；上传伪造扩展名的脚本被拒绝；金额以服务端 `price_cents` 计算（前端改价无效）。
- **上线后**：HTTPS 与回调可达、`/uploads` 不可执行、数据库与上传目录备份可恢复。

## 风险清单

超卖、支付重复回调、金额篡改、上传安全（magic bytes + 重编码 + 随机文件名 + 目录禁执行）、XSS（用户内容一律 `textContent`，描述不渲染 HTML）、越权（订单/会话/售后必须校验参与者）、站外交易（服务端拦截 + 违规计数 + 举报）、**无资质却宣传"平台托管"的法律风险**、视频带宽与 SQLite 单写者。
