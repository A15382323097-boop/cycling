"use strict";
/**
 * 初始化示例数据：把原型里的 8 件商品（封面 + 短片已随站点发布）导入数据库，
 * 避免上线后首页是空的。重复执行不会重复导入。
 */
const crypto = require("crypto");
const { db } = require("../src/db");
const { nowIso } = require("../src/util/http");

const DEMO_PASSWORD = process.env.SEED_PASSWORD || "cycling123";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  return `scrypt$${salt}$${crypto.scryptSync(password, salt, 64).toString("hex")}`;
}

const SELLERS = {
  lin: { nickname: "林同学", campus: "竹园校区" },
  zhou: { nickname: "周学姐", campus: "竹园校区" },
  chen: { nickname: "陈同学", campus: "杏林校区" },
  aze: { nickname: "阿泽", campus: "竹园校区" },
  wu: { nickname: "吴同学", campus: "杏林校区" },
  xiaoman: { nickname: "小满", campus: "竹园校区" },
  xu: { nickname: "许同学", campus: "杏林校区" },
  gao: { nickname: "高同学", campus: "杏林校区" },
};

const PRODUCTS = [
  {
    seller: "lin", media: "book", title: "高等数学（第七版）上册", category: "books", condition: "light_use",
    price: 28, origPrice: 58, campus: "竹园校区", delivery: "both", shipping: 8, meetPlace: "竹园校区 3 号宿舍楼下",
    description: "考研用书，章节完整无缺页，重点章节有铅笔标注，可擦除。附赠一份自己整理的公式总结。",
  },
  {
    seller: "zhou", media: "exam", title: "考研英语真题 2015–2025", category: "exams", condition: "light_use",
    price: 45, origPrice: 98, campus: "竹园校区", delivery: "both", shipping: 8, meetPlace: "竹园校区图书馆南门",
    description: "近十年真题合集，逐篇手写笔记与长难句拆解都在书里，适合刚开始刷真题的同学。",
  },
  {
    seller: "chen", media: "lamp", title: "宿舍护眼台灯 · 三档色温", category: "life", condition: "almost_new",
    price: 35, origPrice: 89, campus: "杏林校区", delivery: "both", shipping: 10, meetPlace: "杏林校区 5 号宿舍楼下",
    description: "三档色温可调，USB 供电，夹式底座不占桌面。用了一个学期，功能完好，附原装充电线。",
  },
  {
    seller: "aze", media: "bike", title: "20 寸折叠自行车 · 送车锁", category: "transport", condition: "heavy_use",
    price: 260, origPrice: 499, campus: "竹园校区", delivery: "meet", shipping: 0, meetPlace: "竹园校区车棚",
    description: "车架有刮痕，刹车与变速已保养，骑行正常。毕业带不走，送一把钢丝锁和打气筒，仅支持当面验车。",
  },
  {
    seller: "wu", media: "fridge", title: "迷你冰箱 45L · 静音款", category: "life", condition: "light_use",
    price: 180, origPrice: 399, campus: "杏林校区", delivery: "both", shipping: 15, meetPlace: "杏林校区 2 号宿舍楼下",
    description: "宿舍用小冰箱，制冷正常，噪音小。门封条无老化，内部干净。快递需自行承担运费。",
  },
  {
    seller: "xiaoman", media: "racket", title: "羽毛球拍一对 · 含拍套", category: "other", condition: "light_use",
    price: 45, origPrice: 129, campus: "竹园校区", delivery: "both", shipping: 10, meetPlace: "竹园校区体育馆门口",
    description: "两支球拍加拍套，线床完好，手胶已换新。适合课余打球，附赠两个旧球。",
  },
  {
    seller: "xu", media: "box", title: "收纳箱三件套 · 可叠放", category: "life", condition: "almost_new",
    price: 30, origPrice: 69, campus: "杏林校区", delivery: "both", shipping: 10, meetPlace: "杏林校区 6 号宿舍楼下",
    description: "三个不同尺寸的收纳箱，可叠放，搬家整理用得上。几乎全新，无破损。",
  },
  {
    seller: "gao", media: "keyboard", title: "87 键机械键盘 · 茶轴", category: "digital", condition: "light_use",
    price: 120, origPrice: 299, campus: "杏林校区", delivery: "both", shipping: 12, meetPlace: "杏林校区 1 号宿舍楼下",
    description: "茶轴手感偏软，键帽无打油，附拔键器与备用键帽。有线连接，兼容 Windows / macOS。",
  },
];

function seed() {
  const existing = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;
  if (existing > 0) {
    console.log(`数据库已有 ${existing} 件商品，跳过导入。`);
    return;
  }
  const tx = db.transaction(() => {
    const insUser = db.prepare(
      "INSERT INTO users (email, password_hash, nickname, campus, role, status, created_at) VALUES (?,?,?,?, 'user','active',?)"
    );
    const insProduct = db.prepare(
      `INSERT INTO products (seller_id, title, category, condition, price_cents, orig_price_cents, stock, campus, delivery,
         shipping_cents, meet_place, description, status, created_at, updated_at)
       VALUES (?,?,?,?,?,?,1,?,?,?,?,?, 'on_sale', ?, ?)`
    );
    const insMedia = db.prepare(
      "INSERT INTO product_media (product_id, kind, url, poster_url, sort_order, bytes, created_at) VALUES (?,?,?,?,?,?,?)"
    );

    for (const p of PRODUCTS) {
      const s = SELLERS[p.seller];
      const email = `${p.seller}@demo.local`;
      let user = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
      if (!user) user = { id: Number(insUser.run(email, hashPassword(DEMO_PASSWORD), s.nickname, s.campus, nowIso()).lastInsertRowid) };
      const info = insProduct.run(
        user.id, p.title, p.category, p.condition, Math.round(p.price * 100), Math.round(p.origPrice * 100),
        p.campus, p.delivery, Math.round(p.shipping * 100), p.meetPlace, p.description, nowIso(), nowIso()
      );
      const pid = Number(info.lastInsertRowid);
      insMedia.run(pid, "image", `/assets/reels/${p.media}.jpg`, null, 0, null, nowIso());
      insMedia.run(pid, "video", `/assets/reels/${p.media}.mp4`, `/assets/reels/${p.media}.jpg`, 1, null, nowIso());
    }
  });
  tx();
  console.log(`已导入 ${PRODUCTS.length} 件示例商品，卖家演示账号密码：${DEMO_PASSWORD}`);
}

seed();
