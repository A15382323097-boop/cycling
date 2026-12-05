"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, centsToYuan } = require("../util/http");
const { requireAuth } = require("../middleware/auth");
const { publicUser, unreadCount } = require("./auth");
const { serialize: serializeProduct } = require("./products");
const { serializeOrder } = require("./orders");
const { serializeCase } = require("./aftersales");

const router = express.Router();

router.get("/profile", requireAuth, (req, res) => {
  const counts = {
    products: db.prepare("SELECT COUNT(*) AS n FROM products WHERE seller_id = ? AND status IN ('on_sale','locked')").get(req.user.id).n,
    buying: db.prepare("SELECT COUNT(*) AS n FROM orders WHERE buyer_id = ? AND status NOT IN ('closed','refunded')").get(req.user.id).n,
    selling: db.prepare("SELECT COUNT(*) AS n FROM orders WHERE seller_id = ? AND status NOT IN ('closed','refunded')").get(req.user.id).n,
    aftersales: db
      .prepare("SELECT COUNT(*) AS n FROM aftersales_cases WHERE (buyer_id = ? OR seller_id = ?) AND status IN ('pending_seller','negotiating','pending_arbitration')")
      .get(req.user.id, req.user.id).n,
    unread: unreadCount(req.user.id),
  };
  res.json({ user: publicUser(req.user), counts });
});

router.put("/profile", requireAuth, (req, res) => {
  const b = req.body || {};
  const nickname = b.nickname !== undefined ? String(b.nickname).trim() : req.user.nickname;
  const phone = b.phone !== undefined ? String(b.phone).trim() || null : req.user.phone;
  const campus = b.campus !== undefined ? String(b.campus).trim() || null : req.user.campus;
  if (nickname.length < 2 || nickname.length > 20) throw httpError(400, "昵称需 2–20 字");
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) throw httpError(400, "手机号格式不正确");
  db.prepare("UPDATE users SET nickname = ?, phone = ?, campus = ? WHERE id = ?").run(nickname, phone, campus, req.user.id);
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(req.user.id);
  res.json({ user: publicUser(u) });
});

router.get("/products", requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.*, u.nickname AS seller_nickname, u.campus AS seller_campus, u.credit_score
       FROM products p JOIN users u ON u.id = p.seller_id WHERE p.seller_id = ? ORDER BY p.id DESC`
    )
    .all(req.user.id);
  const ids = rows.map((r) => r.id);
  const media = new Map();
  if (ids.length) {
    const mrows = db
      .prepare(`SELECT product_id, kind, url, poster_url, sort_order FROM product_media WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY product_id, sort_order, id`)
      .all(...ids);
    mrows.forEach((m) => {
      if (!media.has(m.product_id)) media.set(m.product_id, []);
      media.get(m.product_id).push(m);
    });
  }
  res.json({ items: rows.map((r) => serializeProduct(r, media.get(r.id))) });
});

router.get("/orders", requireAuth, (req, res) => {
  const role = req.query.role === "seller" ? "seller" : "buyer";
  const status = String(req.query.status || "");
  const where = [role === "seller" ? "seller_id = ?" : "buyer_id = ?"];
  const args = [req.user.id];
  if (status) {
    where.push("status = ?");
    args.push(status);
  }
  const rows = db.prepare(`SELECT * FROM orders WHERE ${where.join(" AND ")} ORDER BY id DESC LIMIT 100`).all(...args);
  res.json({ items: rows.map((o) => serializeOrder(o, req.user.id)) });
});

router.get("/aftersales", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT * FROM aftersales_cases WHERE buyer_id = ? OR seller_id = ? ORDER BY id DESC").all(req.user.id, req.user.id);
  res.json({ items: rows.map((c) => serializeCase(c, req.user.id)) });
});

/** 账本：我的待结算 / 待退款 */
router.get("/ledger", requireAuth, (req, res) => {
  const rows = db.prepare("SELECT * FROM ledger_entries WHERE user_id = ? ORDER BY id DESC LIMIT 100").all(req.user.id);
  res.json({
    items: rows.map((r) => ({ id: r.id, orderId: r.order_id, type: r.type, amount: centsToYuan(r.amount_cents), status: r.status, memo: r.memo, createdAt: r.created_at })),
  });
});

module.exports = router;
