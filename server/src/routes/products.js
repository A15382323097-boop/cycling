"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, nowIso, yuanToCents, centsToYuan, parsePaging } = require("../util/http");
const { requireAuth } = require("../middleware/auth");
const { detectOffsite } = require("../services/block");

const router = express.Router();

const CATEGORIES = ["books", "exams", "digital", "life", "transport", "other"];
const CONDITIONS = ["new", "almost_new", "light_use", "heavy_use"];
const DELIVERIES = ["meet", "express", "both"];

function mediaOf(productIds) {
  const map = new Map();
  if (!productIds.length) return map;
  const rows = db
    .prepare(
      `SELECT id, product_id, kind, url, poster_url, sort_order FROM product_media
       WHERE product_id IN (${productIds.map(() => "?").join(",")}) ORDER BY product_id, sort_order, id`
    )
    .all(...productIds);
  rows.forEach((r) => {
    if (!map.has(r.product_id)) map.set(r.product_id, []);
    map.get(r.product_id).push(r);
  });
  return map;
}

function serialize(p, media) {
  const list = media || [];
  const images = list.filter((m) => m.kind === "image").map((m) => m.url);
  const video = list.find((m) => m.kind === "video");
  return {
    id: p.id,
    title: p.title,
    category: p.category,
    condition: p.condition,
    price: centsToYuan(p.price_cents),
    origPrice: p.orig_price_cents ? centsToYuan(p.orig_price_cents) : null,
    stock: p.stock,
    campus: p.campus,
    delivery: p.delivery,
    shipping: centsToYuan(p.shipping_cents),
    meetPlace: p.meet_place,
    description: p.description,
    status: p.status,
    views: p.views,
    createdAt: p.created_at,
    cover: images[0] || null,
    images,
    video: video ? video.url : null,
    poster: video ? video.poster_url : images[0] || null,
    seller: { id: p.seller_id, nickname: p.seller_nickname, campus: p.seller_campus, creditScore: p.credit_score },
  };
}

const BASE_SQL = `SELECT p.*, u.nickname AS seller_nickname, u.campus AS seller_campus, u.credit_score
                  FROM products p JOIN users u ON u.id = p.seller_id`;

/** 商品列表：分类 / 关键词 / 校区 / 排序 / 分页 */
router.get("/", (req, res) => {
  const { page, pageSize, offset } = parsePaging(req.query, 12, 48);
  const where = ["p.status IN ('on_sale','locked')"];
  const args = [];
  const category = String(req.query.category || "");
  if (category && category !== "all") {
    if (!CATEGORIES.includes(category)) throw httpError(400, "未知分类");
    where.push("p.category = ?");
    args.push(category);
  }
  const q = String(req.query.q || "").trim();
  if (q) {
    where.push("(p.title LIKE ? OR p.description LIKE ?)");
    args.push(`%${q}%`, `%${q}%`);
  }
  const campus = String(req.query.campus || "").trim();
  if (campus) {
    where.push("p.campus = ?");
    args.push(campus);
  }
  const sort = String(req.query.sort || "latest");
  const orderBy =
    sort === "price_asc" ? "p.price_cents ASC, p.id DESC" : sort === "price_desc" ? "p.price_cents DESC, p.id DESC" : "p.created_at DESC, p.id DESC";

  const total = db.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${where.join(" AND ")}`).get(...args).n;
  const rows = db.prepare(`${BASE_SQL} WHERE ${where.join(" AND ")} ORDER BY ${orderBy} LIMIT ? OFFSET ?`).all(...args, pageSize, offset);
  const media = mediaOf(rows.map((r) => r.id));
  res.json({
    items: rows.map((r) => serialize(r, media.get(r.id))),
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
});

/** 首页实拍卡片：只取带视频的商品 */
router.get("/reels", (req, res) => {
  const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 8));
  const rows = db
    .prepare(
      `${BASE_SQL}
       WHERE p.status IN ('on_sale','locked')
         AND EXISTS (SELECT 1 FROM product_media m WHERE m.product_id = p.id AND m.kind = 'video')
       ORDER BY p.created_at DESC, p.id DESC LIMIT ?`
    )
    .all(limit);
  const media = mediaOf(rows.map((r) => r.id));
  res.json({ items: rows.map((r) => serialize(r, media.get(r.id))) });
});

router.get("/:id", (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare(`${BASE_SQL} WHERE p.id = ?`).get(id);
  if (!p) throw httpError(404, "商品不存在");
  if (p.status === "draft" && (!req.user || req.user.id !== p.seller_id)) throw httpError(404, "商品不存在");
  db.prepare("UPDATE products SET views = views + 1 WHERE id = ?").run(id);
  const media = mediaOf([id]).get(id) || [];
  const sold = db.prepare("SELECT COUNT(*) AS n FROM orders WHERE seller_id = ? AND status = 'completed'").get(p.seller_id).n;
  res.json({ product: { ...serialize(p, media), seller: { ...serialize(p, media).seller, soldCount: sold } } });
});

/** 发布商品 */
router.post("/", requireAuth, (req, res) => {
  const b = req.body || {};
  const title = String(b.title || "").trim();
  const category = String(b.category || "");
  const condition = String(b.condition || "");
  const delivery = String(b.delivery || "");
  const priceCents = yuanToCents(b.price);
  const origCents = b.origPrice ? yuanToCents(b.origPrice) : null;
  const stock = Math.floor(Number(b.stock) || 1);
  const shippingCents = delivery === "meet" ? 0 : yuanToCents(b.shipping || 0);
  const description = String(b.description || "").trim();
  const campus = String(b.campus || "").trim() || null;
  const meetPlace = String(b.meetPlace || "").trim() || null;
  const media = Array.isArray(b.media) ? b.media : [];

  if (title.length < 4 || title.length > 40) throw httpError(400, "标题需 4–40 字");
  if (detectOffsite(title)) throw httpError(400, "标题不能包含联系方式或外链");
  if (!CATEGORIES.includes(category)) throw httpError(400, "请选择分类");
  if (!CONDITIONS.includes(condition)) throw httpError(400, "请选择成色");
  if (!DELIVERIES.includes(delivery)) throw httpError(400, "请选择交付方式");
  if (!Number.isFinite(priceCents) || priceCents < 1 || priceCents > 9999900) throw httpError(400, "售价需在 0.01–99999 元之间");
  if (origCents !== null && (!Number.isFinite(origCents) || origCents <= priceCents)) throw httpError(400, "原价需大于售价");
  if (stock < 1 || stock > 99) throw httpError(400, "库存需为 1–99 的整数");
  if (delivery !== "meet" && (!Number.isFinite(shippingCents) || shippingCents < 0)) throw httpError(400, "请填写运费");
  if (description.length > 500) throw httpError(400, "描述不能超过 500 字");
  if (detectOffsite(description)) throw httpError(400, "描述不能包含联系方式或外链");
  if (delivery !== "express" && !meetPlace) throw httpError(400, "请填写约见地点");

  const images = media.filter((m) => m && m.kind === "image" && m.url);
  const videos = media.filter((m) => m && m.kind === "video" && m.url);
  if (images.length < 1 || images.length > 9) throw httpError(400, "请上传 1–9 张商品图片");
  if (videos.length > 1) throw httpError(400, "最多只能上传 1 条实拍视频");

  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO products (seller_id, title, category, condition, price_cents, orig_price_cents, stock, campus, delivery,
           shipping_cents, meet_place, description, status, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'on_sale', ?, ?)`
      )
      .run(req.user.id, title, category, condition, priceCents, origCents, stock, campus, delivery, shippingCents, meetPlace, description, nowIso(), nowIso());
    const pid = Number(info.lastInsertRowid);
    const ins = db.prepare("INSERT INTO product_media (product_id, kind, url, poster_url, sort_order, bytes, created_at) VALUES (?,?,?,?,?,?,?)");
    let order = 0;
    images.forEach((m) => ins.run(pid, "image", String(m.url), null, order++, Number(m.bytes) || null, nowIso()));
    videos.forEach((m) => ins.run(pid, "video", String(m.url), m.posterUrl ? String(m.posterUrl) : null, order++, Number(m.bytes) || null, nowIso()));
    return pid;
  });
  const pid = tx();
  const p = db.prepare(`${BASE_SQL} WHERE p.id = ?`).get(pid);
  res.status(201).json({ product: serialize(p, mediaOf([pid]).get(pid)) });
});

/** 编辑：已产生订单的商品只允许改描述 */
router.put("/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!p) throw httpError(404, "商品不存在");
  if (p.seller_id !== req.user.id) throw httpError(403, "无权编辑该商品");
  const hasOrders = db.prepare("SELECT COUNT(*) AS n FROM orders WHERE product_id = ?").get(id).n > 0;
  const description = String(req.body.description ?? p.description ?? "").trim();
  if (description.length > 500) throw httpError(400, "描述不能超过 500 字");
  if (detectOffsite(description)) throw httpError(400, "描述不能包含联系方式或外链");
  if (hasOrders) {
    db.prepare("UPDATE products SET description = ?, updated_at = ? WHERE id = ?").run(description, nowIso(), id);
  } else {
    const title = String(req.body.title ?? p.title).trim();
    const priceCents = req.body.price !== undefined ? yuanToCents(req.body.price) : p.price_cents;
    if (title.length < 4 || title.length > 40) throw httpError(400, "标题需 4–40 字");
    if (detectOffsite(title)) throw httpError(400, "标题不能包含联系方式或外链");
    if (!Number.isFinite(priceCents) || priceCents < 1) throw httpError(400, "售价不合法");
    db.prepare("UPDATE products SET title = ?, price_cents = ?, description = ?, updated_at = ? WHERE id = ?").run(
      title, priceCents, description, nowIso(), id
    );
  }
  const row = db.prepare(`${BASE_SQL} WHERE p.id = ?`).get(id);
  res.json({ product: serialize(row, mediaOf([id]).get(id)) });
});

router.post("/:id/off-shelf", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!p) throw httpError(404, "商品不存在");
  if (p.seller_id !== req.user.id) throw httpError(403, "无权操作该商品");
  if (p.status === "locked") throw httpError(409, "商品已被订单锁定，暂时不能下架");
  db.prepare("UPDATE products SET status = 'off_shelf', updated_at = ? WHERE id = ?").run(nowIso(), id);
  res.json({ ok: true });
});

router.post("/:id/on-shelf", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!p) throw httpError(404, "商品不存在");
  if (p.seller_id !== req.user.id) throw httpError(403, "无权操作该商品");
  if (p.status !== "off_shelf") throw httpError(409, "只有已下架商品可以重新上架");
  if (p.stock < 1) throw httpError(409, "库存为 0，无法上架");
  db.prepare("UPDATE products SET status = 'on_sale', updated_at = ? WHERE id = ?").run(nowIso(), id);
  res.json({ ok: true });
});

router.delete("/:id", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!p) throw httpError(404, "商品不存在");
  if (p.seller_id !== req.user.id) throw httpError(403, "无权删除该商品");
  if (db.prepare("SELECT COUNT(*) AS n FROM orders WHERE product_id = ?").get(id).n > 0) throw httpError(409, "已有订单的商品只能下架，不能删除");
  db.prepare("DELETE FROM products WHERE id = ?").run(id);
  res.json({ ok: true });
});

module.exports = router;
module.exports.serialize = serialize;
module.exports.CATEGORIES = CATEGORIES;
module.exports.CONDITIONS = CONDITIONS;
