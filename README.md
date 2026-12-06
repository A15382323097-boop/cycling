# Cycling · 校园二手交易

面向高校学生的二手闲置交易站点：学长学姐带不走的旧物，正好是新生开学的清单。仓库包含前端页面、Express + SQLite 后端、Remotion 竖屏介绍片与品牌素材。

## 目录

| 路径 | 说明 |
|---|---|
| `prototype/` | 前端 10 个页面（首页 / 商品 / 发布 / 聊天 / 下单 / 订单 / 售后 / 登录 / 我的 / 管理后台）与 `assets/`，由后端静态托管 |
| `server/` | 后端：Express 5 + better-sqlite3；session cookie 鉴权、图片与视频上传、订单、支付、售后、管理后台接口 |
| `video/` | Remotion 介绍片工程（1080×1920，30fps，45 秒），成品在 `video/out/` |
| `brand/` | 品牌 logo（SVG）与预览页 |
| `Cycling-PRD.html` | 产品需求文档 |
| `.trae/documents/` | 全栈改造方案、介绍片方案 |

## 本地运行

需要 Node.js 24（开发环境 v24.22.1）。

```powershell
cd server
npm install
npm run seed    # 可选：导入 8 件示例商品
npm start       # http://localhost:3000
```

- 后端同时托管 `prototype/`，打开 http://localhost:3000 即完整站点；健康检查 `/healthz`。
- `npm run seed` 创建的演示卖家账号为 `<卖家>@demo.local`，密码 `cycling123`（可用 `SEED_PASSWORD` 覆盖）。
- 首个管理员：先在网站注册账号，再执行 `npm run admin -- <邮箱>`，角色可选 `support` / `finance` / `admin`。

## 环境变量

项目未使用 dotenv，变量需由命令行或进程管理器传入；`server/.env.example` 是完整清单。

| 变量 | 默认值 | 说明 |
|---|---|---|
| `PORT` | `3000` | 监听端口 |
| `DATA_DIR` | `server/data` | SQLite 数据库目录 |
| `UPLOAD_DIR` | `server/uploads` | 上传文件目录 |
| `PAY_MODE` | `mock` | `mock` 为模拟支付，`live` 走微信 / 支付宝 |

`PAY_MODE=live` 需要商户资质与已备案的 HTTPS 回调域名，渠道参数见 `server/.env.example`。

## 介绍片

```powershell
cd video
npm install
npm run studio   # 预览与调试
npm run render   # 输出 out/cycling-intro-9x16.mp4
```

时间轴与文案集中在 `video/src/config.ts`。

## 部署

`server/deploy/` 提供 PM2 配置（`ecosystem.config.cjs`）、Nginx 配置（`nginx.conf`）与备份脚本（`backup.sh`）。SQLite 为单写者，PM2 保持 1 个实例。

## 未纳入版本库

`node_modules/`、`server/data/*.db`、`server/uploads/`、`.env`。数据库可用 `npm run seed` 重新生成。
