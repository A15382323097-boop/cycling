"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, centsToYuan } = require("../util/http");
const { requireAuth } = require("../middleware/auth");
const order = require("../services/order");
const payment = require("../services/payment");
const { MODE } = require("../payments");

const router = express.Router();

function serializePayment(p) {
  return {
    paymentNo: p.payment_no,
    orderId: p.order_id,
    channel: p.channel,
    scene: p.scene,
    amount: centsToYuan(p.amount_cents),
    status: p.status,
    payUrl: p.pay_url,
    paidAt: p.paid_at,
    createdAt: p.created_at,
  };
}

/** 发起支付。mock 模式下不产生真实扣款，只推进订单状态 */
router.post("/", requireAuth, async (req, res) => {
  const orderId = Number(req.body.orderId);
  const channel = String(req.body.channel || "mock");
  const ua = String(req.headers["user-agent"] || "");
  const scene = String(req.body.scene || (/Mobi|Android|iPhone/i.test(ua) ? "h5" : "pc"));
  if (!["mock", "wechat", "alipay"].includes(channel)) throw httpError(400, "不支持的支付渠道");
  const out = await payment.createPayment({ orderId, channel, scene, userId: req.user.id });
  res.status(201).json({ payment: serializePayment(out.payment), qrCode: out.qrCode, mock: out.mock, payMode: MODE });
});

router.get("/:paymentNo", requireAuth, (req, res) => {
  const p = db.prepare("SELECT * FROM payments WHERE payment_no = ?").get(req.params.paymentNo);
  if (!p) throw httpError(404, "支付单不存在");
  const o = order.getOrder(p.order_id);
  if (o.buyer_id !== req.user.id && o.seller_id !== req.user.id) throw httpError(403, "无权查看该支付单");
  res.json({ payment: serializePayment(p), orderStatus: o.status });
});

/** 模拟支付确认：仅在 PAY_MODE=mock 时可用 */
router.post("/:paymentNo/mock-confirm", requireAuth, (req, res) => {
  if (MODE !== "mock") throw httpError(403, "当前为真实支付模式，不能手动确认支付");
  const p = db.prepare("SELECT * FROM payments WHERE payment_no = ?").get(req.params.paymentNo);
  if (!p) throw httpError(404, "支付单不存在");
  const o = order.getOrder(p.order_id);
  if (o.buyer_id !== req.user.id) throw httpError(403, "只有买家可以确认支付");
  const r = payment.confirmPaid({ paymentNo: p.payment_no, channelTxnId: "MOCK" + Date.now(), raw: "mock-confirm" });
  res.json({ ok: r.ok, duplicated: !!r.duplicated, orderStatus: order.getOrder(o.id).status });
});

module.exports = router;
