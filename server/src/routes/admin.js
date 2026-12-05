"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, nowIso, yuanToCents, centsToYuan, parsePaging } = require("../util/http");
const { requireRole } = require("../middleware/auth");
const { serialize: serializeProduct } = require("./products");
const { serializeOrder } = require("./orders");
const { serializeCase } = require("./aftersales");
const payment = require("../services/payment");
const order = require("../services/order");

const router = express.Router();
router.use(requireRole("support", "finance", "admin"));

function audit(adminId, action, targetType, targetId, reason) {
  db.prepare("INSERT INTO admin_audit_logs (admin_id, action, target_type, target_id, reason, created_at) VALUES (?,?,?,?,?,?)").run(
    adminId, action, targetType, String(targetId ?? ""), reason || null, nowIso()
  );
}

/** 待仲裁售后列表 */
router.get("/aftersales", (req, res) => {
  const status = String(req.query.status || "pending_arbitration");
  const rows =
    status === "all"
      ? db.prepare("SELECT * FROM aftersales_cases ORDER BY id DESC LIMIT 100").all()
      : db.prepare("SELECT * FROM aftersales_cases WHERE status = ? ORDER BY id DESC LIMIT 100").all(status);
  res.json({ items: rows.map((c) => serializeCase(c, req.user.id)) });
});

/** 平台裁决：给出退款金额并执行 */
router.post("/aftersales/:id/adjudicate", async (req, res) => {
  const c = db.prepare("SELECT * FROM aftersales_cases WHERE id = ?").get(Number(req.params.id));
  if (!c) throw httpError(404, "售后单不存在");
  if (c.status !== "pending_arbitration") throw httpError(409, "只有待仲裁的售后单可以裁决");
  const o = order.getOrder(c.order_id);
  const refundCents = req.body.refundAmount === undefined || req.body.refundAmount === "" ? 0 : yuanToCents(req.body.refundAmount);
  if (!Number.isFinite(refundCents) || refundCents < 0 || refundCents > o.paid_cents) throw httpError(400, "退款金额需在 0 与实付金额之间");
  const note = String(req.body.note || "").trim().slice(0, 300) || "平台裁决";

  db.prepare(
    "UPDATE aftersales_cases SET status='adjudicated', result_type='refund', result_amount_cents=?, result_note=?, adjudicated_by=?, updated_at=? WHERE id=?"
  ).run(refundCents, note, req.user.id, nowIso(), c.id);
  if (refundCents > 0) await payment.refundPayment(c.order_id, refundCents, "平台裁决退款", req.user.id);
  else {
    db.prepare("UPDATE orders SET status='completed', completed_at=COALESCE(completed_at,?), updated_at=? WHERE id=? AND status='aftersales'").run(nowIso(), nowIso(), c.order_id);
    order.event(c.order_id, "aftersales_rejected", req.user.id, { note });
  }
  audit(req.user.id, "adjudicate", "aftersales", c.id, note);
  res.json({ case: serializeCase(db.prepare("SELECT * FROM aftersales_cases WHERE id=?").get(c.id), req.user.id) });
});

router.get("/products", (req, res) => {
  const { page, pageSize, offset } = parsePaging(req.query, 20, 100);
  const q = String(req.query.q || "").trim();
  const status = String(req.query.status || "");
  const where = ["1=1"];
  const args = [];
  if (q) {
    where.push("p.title LIKE ?");
    args.push(`%${q}%`);
  }
  if (status) {
    where.push("p.status = ?");
    args.push(status);
  }
  const total = db.prepare(`SELECT COUNT(*) AS n FROM products p WHERE ${where.join(" AND ")}`).get(...args).n;
  const rows = db
    .prepare(
      `SELECT p.*, u.nickname AS seller_nickname, u.campus AS seller_campus, u.credit_score
       FROM products p JOIN users u ON u.id = p.seller_id WHERE ${where.join(" AND ")} ORDER BY p.id DESC LIMIT ? OFFSET ?`
    )
    .all(...args, pageSize, offset);
  const ids = rows.map((r) => r.id);
  const media = new Map();
  if (ids.length) {
    db.prepare(`SELECT product_id, kind, url, poster_url, sort_order FROM product_media WHERE product_id IN (${ids.map(() => "?").join(",")}) ORDER BY product_id, sort_order, id`)
      .all(...ids)
      .forEach((m) => {
        if (!media.has(m.product_id)) media.set(m.product_id, []);
        media.get(m.product_id).push(m);
      });
  }
  res.json({ items: rows.map((r) => serializeProduct(r, media.get(r.id))), total, page, pageSize });
});

router.post("/products/:id/force-offshelf", (req, res) => {
  const id = Number(req.params.id);
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(id);
  if (!p) throw httpError(404, "商品不存在");
  const reason = String(req.body.reason || "").trim().slice(0, 200) || "违反平台规则";
  db.prepare("UPDATE products SET status='off_shelf', updated_at=? WHERE id=?").run(nowIso(), id);
  audit(req.user.id, "force_offshelf", "product", id, reason);
  res.json({ ok: true });
});

router.get("/users", (req, res) => {
  const q = String(req.query.q || "").trim();
  const rows = q
    ? db.prepare("SELECT * FROM users WHERE email LIKE ? OR nickname LIKE ? ORDER BY id DESC LIMIT 100").all(`%${q}%`, `%${q}%`)
    : db.prepare("SELECT * FROM users ORDER BY id DESC LIMIT 100").all();
  res.json({
    items: rows.map((u) => ({
      id: u.id, email: u.email, phone: u.phone, nickname: u.nickname, campus: u.campus, role: u.role, status: u.status,
      creditScore: u.credit_score, violations: u.violations, createdAt: u.created_at,
    })),
  });
});

router.post("/users/:id/freeze", (req, res) => {
  const id = Number(req.params.id);
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
  if (!u) throw httpError(404, "用户不存在");
  if (u.id === req.user.id) throw httpError(400, "不能冻结自己");
  const reason = String(req.body.reason || "").trim().slice(0, 200) || "违规";
  db.prepare("UPDATE users SET status='frozen' WHERE id=?").run(id);
  db.prepare("DELETE FROM sessions WHERE user_id=?").run(id);
  audit(req.user.id, "freeze_user", "user", id, reason);
  res.json({ ok: true });
});

router.post("/users/:id/unfreeze", (req, res) => {
  const id = Number(req.params.id);
  db.prepare("UPDATE users SET status='active' WHERE id=?").run(id);
  audit(req.user.id, "unfreeze_user", "user", id, null);
  res.json({ ok: true });
});

router.get("/orders", (req, res) => {
  const status = String(req.query.status || "");
  const rows = status
    ? db.prepare("SELECT * FROM orders WHERE status = ? ORDER BY id DESC LIMIT 100").all(status)
    : db.prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 100").all();
  res.json({ items: rows.map((o) => serializeOrder(o, req.user.id)) });
});

/** 账本：待结算 / 待退款工单，人工打款后标记完成 */
router.get("/ledger", (req, res) => {
  const status = String(req.query.status || "pending");
  const rows = status === "all" ? db.prepare("SELECT * FROM ledger_entries ORDER BY id DESC LIMIT 200").all() : db.prepare("SELECT * FROM ledger_entries WHERE status = ? ORDER BY id DESC LIMIT 200").all(status);
  res.json({
    items: rows.map((r) => {
      const u = r.user_id ? db.prepare("SELECT id, nickname, email, phone FROM users WHERE id=?").get(r.user_id) : null;
      const o = r.order_id ? order.getOrder(r.order_id) : null;
      return {
        id: r.id, orderId: r.order_id, orderNo: o ? o.order_no : null, type: r.type, amount: centsToYuan(r.amount_cents),
        status: r.status, memo: r.memo, createdAt: r.created_at,
        user: u ? { id: u.id, nickname: u.nickname, email: u.email, phone: u.phone } : null,
      };
    }),
  });
});

router.post("/ledger/:id/mark-done", (req, res) => {
  const id = Number(req.params.id);
  const row = db.prepare("SELECT * FROM ledger_entries WHERE id=?").get(id);
  if (!row) throw httpError(404, "账本记录不存在");
  if (row.status === "done") throw httpError(409, "该记录已完成");
  const memo = String(req.body.memo || "").trim().slice(0, 200) || "人工打款完成";
  db.prepare("UPDATE ledger_entries SET status='done', memo=? WHERE id=?").run(memo, id);
  if (row.type === "refund") db.prepare("UPDATE refunds SET status='succeeded', updated_at=? WHERE order_id=? AND status='pending'").run(nowIso(), row.order_id);
  audit(req.user.id, "ledger_mark_done", "ledger", id, memo);
  res.json({ ok: true });
});

router.get("/audit", (req, res) => {
  const rows = db
    .prepare(
      `SELECT a.*, u.nickname AS admin_nickname FROM admin_audit_logs a JOIN users u ON u.id = a.admin_id ORDER BY a.id DESC LIMIT 200`
    )
    .all();
  res.json({ items: rows.map((r) => ({ id: r.id, admin: r.admin_nickname, action: r.action, targetType: r.target_type, targetId: r.target_id, reason: r.reason, createdAt: r.created_at })) });
});

module.exports = router;
