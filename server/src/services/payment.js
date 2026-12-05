"use strict";
const { db } = require("../db");
const { httpError, nowIso, randomId } = require("../util/http");
const { getProvider } = require("../payments");
const order = require("./order");

const newPaymentNo = () => "PM" + Date.now().toString(36).toUpperCase() + randomId().slice(0, 6).toUpperCase();

/** 发起支付：同一订单复用未完成的支付单，避免重复下单 */
function initPayment({ orderId, channel, scene, userId }) {
  const o = order.getOrder(orderId);
  if (!o) throw httpError(404, "订单不存在");
  if (o.buyer_id !== userId) throw httpError(403, "无权支付该订单");
  if (o.status !== "pending_payment") throw httpError(409, "订单当前不可支付");
  const existing = db.prepare("SELECT * FROM payments WHERE order_id=? AND status='pending' ORDER BY id DESC LIMIT 1").get(orderId);
  if (existing) return { payment: existing, provider: getProvider(existing.channel), order: o };
  const provider = getProvider(channel);
  const amount = o.item_amount_cents + o.shipping_cents;
  const info = db
    .prepare("INSERT INTO payments (payment_no, order_id, channel, scene, amount_cents, status, created_at) VALUES (?,?,?,?,?,'pending',?)")
    .run(newPaymentNo(), orderId, provider.name, scene || "pc", amount, nowIso());
  return { payment: db.prepare("SELECT * FROM payments WHERE id=?").get(info.lastInsertRowid), provider, order: o };
}

async function createPayment({ orderId, channel, scene, userId }) {
  const { payment, provider, order: o } = initPayment({ orderId, channel, scene, userId });
  if (payment.pay_url) return { payment, provider, qrCode: null, mock: provider.name === "mock" };
  const result = await provider.createPayment(o, payment.scene, payment.payment_no);
  db.prepare("UPDATE payments SET pay_url=? WHERE id=?").run(result.payUrl || null, payment.id);
  return {
    payment: db.prepare("SELECT * FROM payments WHERE id=?").get(payment.id),
    provider,
    qrCode: result.qrCode || null,
    mock: provider.name === "mock",
  };
}

/** 支付成功入账（幂等）：同一 payment_no 重复回调只生效一次 */
const confirmTx = db.transaction(({ paymentNo, channelTxnId, raw }) => {
  const p = db.prepare("SELECT * FROM payments WHERE payment_no=?").get(paymentNo);
  if (!p) return { ok: false, reason: "not_found" };
  const upd = db
    .prepare("UPDATE payments SET status='succeeded', channel_txn_id=?, paid_at=?, notify_raw=? WHERE payment_no=? AND status<>'succeeded'")
    .run(channelTxnId || null, nowIso(), raw || null, paymentNo);
  if (upd.changes !== 1) return { ok: true, duplicated: true, payment: p };
  order.markPaid(p.order_id, p.amount_cents);
  return { ok: true, payment: db.prepare("SELECT * FROM payments WHERE id=?").get(p.id) };
});

function confirmPaid(args) {
  try {
    return confirmTx.immediate(args);
  } catch (e) {
    if (String(e.message).includes("UNIQUE")) return { ok: true, duplicated: true };
    throw e;
  }
}

/** 主动查单补偿：pending 超过 2 分钟的真实渠道支付 */
async function reconcile() {
  const cutoff = new Date(Date.now() - 120000).toISOString().replace(/\.\d{3}Z$/, "Z");
  const rows = db.prepare("SELECT * FROM payments WHERE status='pending' AND channel<>'mock' AND created_at <= ?").all(cutoff);
  for (const p of rows) {
    try {
      const provider = getProvider(p.channel);
      const r = await provider.queryPayment(p.payment_no);
      if (r && r.status === "succeeded") confirmPaid({ paymentNo: p.payment_no, channelTxnId: r.channelTxnId, raw: "reconcile" });
      else if (r && r.status === "closed") db.prepare("UPDATE payments SET status='closed' WHERE id=?").run(p.id);
    } catch (e) {
      /* 渠道未配置或网络异常时跳过，等下一轮 */
    }
  }
}

/** 退款：先写本地退款单与账本，再尝试渠道原路退回；渠道失败则保持 pending 由后台人工处理 */
async function refundPayment(orderId, amountCents, reason, operatorId) {
  const pay = db.prepare("SELECT * FROM payments WHERE order_id=? AND status='succeeded' ORDER BY id DESC LIMIT 1").get(orderId);
  const r = order.refund(orderId, amountCents, reason, operatorId);
  if (pay && pay.channel !== "mock") {
    try {
      const provider = getProvider(pay.channel);
      const out = await provider.refund(pay, r.amountCents, reason, r.refundNo);
      db.prepare("UPDATE refunds SET status='succeeded', updated_at=? WHERE id=?").run(nowIso(), r.refundId);
      return { ...r, channelRefundId: out.channelRefundId };
    } catch (e) {
      /* 渠道退款失败：保持 pending */
    }
  }
  return r;
}

module.exports = { initPayment, createPayment, confirmPaid, reconcile, refundPayment };
