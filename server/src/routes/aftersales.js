"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, nowIso, plusDays, yuanToCents, centsToYuan, randomId } = require("../util/http");
const { requireAuth } = require("../middleware/auth");
const { upload, saveFile } = require("../middleware/upload");
const order = require("../services/order");
const payment = require("../services/payment");

const router = express.Router();
const OPEN = ["pending_seller", "negotiating", "pending_arbitration"];

function loadCase(id, user) {
  const c = db.prepare("SELECT * FROM aftersales_cases WHERE id = ?").get(id);
  if (!c) throw httpError(404, "售后单不存在");
  const isParticipant = c.buyer_id === user.id || c.seller_id === user.id;
  const isStaff = ["support", "finance", "admin"].includes(user.role);
  if (!isParticipant && !isStaff) throw httpError(403, "无权查看该售后单");
  return c;
}

function serializeCase(c, userId) {
  const evidence = db.prepare("SELECT id, uploader_id, url, created_at FROM aftersales_evidence WHERE case_id = ? ORDER BY id").all(c.id);
  const o = order.getOrder(c.order_id);
  return {
    id: c.id,
    caseNo: c.case_no,
    orderId: c.order_id,
    orderNo: o ? o.order_no : null,
    status: c.status,
    reason: c.reason,
    expectType: c.expect_type,
    expectAmount: centsToYuan(c.expect_amount_cents),
    description: c.description,
    sellerReply: c.seller_reply,
    sellerOffer: c.seller_offer_cents != null ? centsToYuan(c.seller_offer_cents) : null,
    sellerReplyDeadline: c.seller_reply_deadline,
    resultType: c.result_type,
    resultAmount: c.result_amount_cents != null ? centsToYuan(c.result_amount_cents) : null,
    resultNote: c.result_note,
    createdAt: c.created_at,
    updatedAt: c.updated_at,
    viewerRole: userId === c.buyer_id ? "buyer" : userId === c.seller_id ? "seller" : "staff",
    order: o
      ? { id: o.id, title: o.snapshot_title, cover: o.snapshot_cover, paidAmount: centsToYuan(o.paid_cents), status: o.status }
      : null,
    evidence: evidence.map((e) => ({ id: e.id, uploaderId: e.uploader_id, url: e.url, createdAt: e.created_at })),
  };
}

/** 买家发起售后：待收货订单转「售后中」，暂停自动确认计时 */
router.post("/", requireAuth, (req, res) => {
  const b = req.body || {};
  const orderId = Number(b.orderId);
  const o = order.getOrder(orderId);
  if (!o) throw httpError(404, "订单不存在");
  if (o.buyer_id !== req.user.id) throw httpError(403, "只有买家可以发起售后");
  if (!["pending_delivery", "pending_receipt", "completed"].includes(o.status)) throw httpError(409, "当前订单状态不可发起售后");

  const reason = String(b.reason || "").trim();
  if (reason.length < 2 || reason.length > 60) throw httpError(400, "请填写售后原因");
  const expectType = ["partial_refund", "full_refund", "exchange"].includes(b.expectType) ? b.expectType : "partial_refund";
  let expectCents = b.expectAmount ? yuanToCents(b.expectAmount) : 0;
  if (expectType === "full_refund") expectCents = o.paid_cents;
  if (!Number.isFinite(expectCents) || expectCents < 0 || expectCents > o.paid_cents) throw httpError(400, "期望退款金额不能超过实付金额");
  const description = String(b.description || "").trim().slice(0, 500) || null;
  if (db.prepare(`SELECT id FROM aftersales_cases WHERE order_id = ? AND status IN ('pending_seller','negotiating','pending_arbitration')`).get(orderId)) {
    throw httpError(409, "该订单已有进行中的售后单");
  }

  const caseNo = "AS" + Date.now().toString(36).toUpperCase() + randomId().slice(0, 4).toUpperCase();
  const id = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO aftersales_cases (case_no, order_id, buyer_id, seller_id, reason, expect_type, expect_amount_cents, description,
           status, seller_reply_deadline, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?, 'pending_seller', ?, ?, ?)`
      )
      .run(caseNo, orderId, o.buyer_id, o.seller_id, reason, expectType, expectCents, description, plusDays(2), nowIso(), nowIso());
    if (o.status === "pending_receipt") {
      db.prepare("UPDATE orders SET status='aftersales', auto_confirm_at=NULL, updated_at=? WHERE id=?").run(nowIso(), orderId);
      order.event(orderId, "aftersales_opened", req.user.id, { caseNo });
    }
    return Number(info.lastInsertRowid);
  })();

  res.status(201).json({ case: serializeCase(db.prepare("SELECT * FROM aftersales_cases WHERE id=?").get(id), req.user.id) });
});

router.get("/:id", requireAuth, (req, res) => {
  const c = loadCase(Number(req.params.id), req.user);
  res.json({ case: serializeCase(c, req.user.id) });
});

/** 举证材料上传 */
router.post("/:id/evidence", requireAuth, upload.single("file"), async (req, res) => {
  const c = loadCase(Number(req.params.id), req.user);
  if (!OPEN.includes(c.status)) throw httpError(409, "售后单已结案，无法继续举证");
  if (!req.file || !req.file.buffer) throw httpError(400, "请选择要上传的文件");
  const saved = await saveFile(req.file.buffer);
  if (saved.kind !== "image") throw httpError(400, "举证材料仅支持图片");
  db.prepare("INSERT INTO aftersales_evidence (case_id, uploader_id, url, created_at) VALUES (?,?,?,?)").run(c.id, req.user.id, saved.url, nowIso());
  res.status(201).json({ case: serializeCase(db.prepare("SELECT * FROM aftersales_cases WHERE id=?").get(c.id), req.user.id) });
});

/** 卖家响应：同意退款 → 已解决并执行退款；拒绝 → 协商中，可给出退款方案 */
router.post("/:id/seller-reply", requireAuth, async (req, res) => {
  const c = loadCase(Number(req.params.id), req.user);
  if (c.seller_id !== req.user.id) throw httpError(403, "只有卖家可以响应");
  if (!["pending_seller", "negotiating"].includes(c.status)) throw httpError(409, "当前售后状态不可响应");
  const reply = String(req.body.reply || "").trim().slice(0, 300) || null;

  if (req.body.accept) {
    const o = order.getOrder(c.order_id);
    let amount = req.body.amount ? yuanToCents(req.body.amount) : c.expect_amount_cents;
    if (!Number.isFinite(amount) || amount < 0) amount = c.expect_amount_cents;
    amount = Math.min(amount, o.paid_cents);
    db.prepare(
      "UPDATE aftersales_cases SET status='resolved', seller_reply=?, result_type='refund', result_amount_cents=?, result_note='卖家同意退款', updated_at=? WHERE id=?"
    ).run(reply, amount, nowIso(), c.id);
    await payment.refundPayment(c.order_id, amount, "售后协商一致退款", req.user.id);
  } else {
    const offer = req.body.offerAmount ? yuanToCents(req.body.offerAmount) : null;
    db.prepare("UPDATE aftersales_cases SET status='negotiating', seller_reply=?, seller_offer_cents=?, updated_at=? WHERE id=?").run(
      reply, Number.isFinite(offer) ? offer : null, nowIso(), c.id
    );
  }
  res.json({ case: serializeCase(db.prepare("SELECT * FROM aftersales_cases WHERE id=?").get(c.id), req.user.id) });
});

/** 买家接受卖家给出的退款方案 */
router.post("/:id/buyer-accept", requireAuth, async (req, res) => {
  const c = loadCase(Number(req.params.id), req.user);
  if (c.buyer_id !== req.user.id) throw httpError(403, "只有买家可以接受方案");
  if (c.status !== "negotiating" || c.seller_offer_cents == null) throw httpError(409, "卖家尚未给出退款方案");
  const amount = c.seller_offer_cents;
  db.prepare(
    "UPDATE aftersales_cases SET status='resolved', result_type='refund', result_amount_cents=?, result_note='买家接受卖家方案', updated_at=? WHERE id=?"
  ).run(amount, nowIso(), c.id);
  await payment.refundPayment(c.order_id, amount, "售后协商一致退款", req.user.id);
  res.json({ case: serializeCase(db.prepare("SELECT * FROM aftersales_cases WHERE id=?").get(c.id), req.user.id) });
});

/** 买家申请平台介入 */
router.post("/:id/escalate", requireAuth, (req, res) => {
  const c = loadCase(Number(req.params.id), req.user);
  if (c.buyer_id !== req.user.id) throw httpError(403, "只有买家可以申请平台介入");
  if (!["pending_seller", "negotiating"].includes(c.status)) throw httpError(409, "当前售后状态不可申请介入");
  db.prepare("UPDATE aftersales_cases SET status='pending_arbitration', updated_at=? WHERE id=?").run(nowIso(), c.id);
  order.event(c.order_id, "aftersales_escalated", req.user.id, { caseNo: c.case_no });
  res.json({ case: serializeCase(db.prepare("SELECT * FROM aftersales_cases WHERE id=?").get(c.id), req.user.id) });
});

module.exports = router;
module.exports.serializeCase = serializeCase;
