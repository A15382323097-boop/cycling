"use strict";
const { db } = require("../db");
const { httpError, nowIso, plusMinutes, plusDays, randomId } = require("../util/http");
const { addEntry } = require("./ledger");

const FEE_BPS = Number(process.env.FEE_BPS || 0); // 服务费率（万分比），默认 0

function event(orderId, type, actorId, payload) {
  db.prepare("INSERT INTO order_events (order_id, type, actor_id, payload_json, created_at) VALUES (?,?,?,?,?)").run(
    orderId,
    type,
    actorId ?? null,
    payload ? JSON.stringify(payload) : null,
    nowIso()
  );
}

const getOrder = (id) => db.prepare("SELECT * FROM orders WHERE id = ?").get(id);
const getOrderByNo = (no) => db.prepare("SELECT * FROM orders WHERE order_no = ?").get(no);

function getEvents(orderId) {
  return db.prepare("SELECT id, type, actor_id, payload_json, created_at FROM order_events WHERE order_id = ? ORDER BY id").all(orderId);
}

/** 下单：条件扣库存（防超卖）+ 写商品快照 + 30 分钟支付有效期 */
const createOrderTx = db.transaction(({ buyerId, productId, qty, deliveryType, address, remark }) => {
  const p = db.prepare("SELECT * FROM products WHERE id = ?").get(productId);
  if (!p) throw httpError(404, "商品不存在");
  if (p.seller_id === buyerId) throw httpError(400, "不能购买自己发布的商品");
  if (p.status !== "on_sale") throw httpError(409, "商品已售出或已下架");
  if (deliveryType === "express" && p.delivery === "meet") throw httpError(400, "该商品仅支持当面交易");
  if (deliveryType === "meet" && p.delivery === "express") throw httpError(400, "该商品仅支持快递");
  if (deliveryType === "express" && !address) throw httpError(400, "请填写收件信息");

  const q = Math.max(1, Math.min(99, Math.floor(Number(qty) || 1)));
  const upd = db
    .prepare(
      `UPDATE products
         SET stock = stock - ?, status = CASE WHEN stock - ? = 0 THEN 'locked' ELSE status END, updated_at = ?
       WHERE id = ? AND status = 'on_sale' AND stock >= ?`
    )
    .run(q, q, nowIso(), productId, q);
  if (upd.changes !== 1) throw httpError(409, "库存不足或商品已被买走");

  const cover = db.prepare("SELECT url FROM product_media WHERE product_id = ? ORDER BY sort_order LIMIT 1").get(productId);
  const shipping = deliveryType === "express" ? p.shipping_cents : 0;
  const orderNo = "CYC" + Date.now().toString(36).toUpperCase() + randomId().slice(0, 6).toUpperCase();

  const info = db
    .prepare(
      `INSERT INTO orders (order_no, buyer_id, seller_id, product_id, qty, snapshot_title, snapshot_cover, snapshot_condition,
         snapshot_category, snapshot_campus, unit_price_cents, item_amount_cents, shipping_cents, delivery_type,
         address_snapshot, remark, status, expire_at, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'pending_payment',?,?,?)`
    )
    .run(
      orderNo, buyerId, p.seller_id, productId, q, p.title, cover ? cover.url : null, p.condition, p.category, p.campus,
      p.price_cents, p.price_cents * q, shipping, deliveryType, address || null, remark || null,
      plusMinutes(30), nowIso(), nowIso()
    );
  const orderId = Number(info.lastInsertRowid);
  event(orderId, "created", buyerId, { qty: q, deliveryType });
  return getOrder(orderId);
});

const createOrder = (args) => createOrderTx.immediate(args);

/** 支付成功：待付款 → 待交付（幂等，重复调用返回 false） */
const markPaidTx = db.transaction((orderId, paidCents) => {
  const o = getOrder(orderId);
  if (!o || o.status !== "pending_payment") return false;
  const upd = db
    .prepare("UPDATE orders SET status='pending_delivery', paid_cents=?, updated_at=? WHERE id=? AND status='pending_payment'")
    .run(paidCents, nowIso(), orderId);
  if (upd.changes !== 1) return false;
  addEntry({ orderId, userId: o.buyer_id, type: "escrow_in", amountCents: paidCents, status: "pending", memo: "买家已支付，平台代管记账" });
  event(orderId, "paid", o.buyer_id, { paidCents });
  return true;
});
const markPaid = (orderId, paidCents) => markPaidTx.immediate(orderId, paidCents);

/** 卖家交付：待交付 → 待收货，买家获得 7 天确认窗口 */
function deliver(orderId, sellerId, { type, logisticsCompany, logisticsNo }) {
  const o = getOrder(orderId);
  if (!o) throw httpError(404, "订单不存在");
  if (o.seller_id !== sellerId) throw httpError(403, "无权操作该订单");
  if (o.status !== "pending_delivery") throw httpError(409, "当前订单状态不可交付");
  const t = type === "express" ? "express" : "meet";
  if (t === "express" && (!logisticsCompany || !logisticsNo)) throw httpError(400, "请填写物流公司与运单号");
  db.prepare(
    `UPDATE orders SET status='pending_receipt', delivered_at=?, auto_confirm_at=?, logistics_company=?, logistics_no=?, updated_at=?
     WHERE id=? AND status='pending_delivery'`
  ).run(nowIso(), plusDays(7), t === "express" ? logisticsCompany : null, t === "express" ? logisticsNo : null, nowIso(), orderId);
  event(orderId, "delivered", sellerId, { type: t, logisticsCompany: logisticsCompany || null, logisticsNo: logisticsNo || null });
  return getOrder(orderId);
}

/** 订单完成：写结算账本、商品转已售出、信用分加分 */
const completeOrderTx = db.transaction((orderId, actorId, how) => {
  const o = getOrder(orderId);
  if (!o || o.status !== "pending_receipt") throw httpError(409, "当前订单状态不可确认收货");
  db.prepare("UPDATE orders SET status='completed', completed_at=?, auto_confirm_at=NULL, updated_at=? WHERE id=?").run(
    nowIso(), nowIso(), orderId
  );
  db.prepare("UPDATE products SET status = CASE WHEN stock = 0 THEN 'sold' ELSE 'on_sale' END, updated_at=? WHERE id=?").run(
    nowIso(), o.product_id
  );
  const fee = Math.round((o.paid_cents * FEE_BPS) / 10000);
  addEntry({ orderId, userId: o.seller_id, type: "settle_out", amountCents: o.paid_cents - fee, status: "pending", memo: "待结算给卖家（人工打款）" });
  if (fee > 0) addEntry({ orderId, userId: o.seller_id, type: "fee", amountCents: fee, status: "done", memo: "平台服务费" });
  db.prepare("UPDATE users SET credit_score = credit_score + 1 WHERE id IN (?,?)").run(o.buyer_id, o.seller_id);
  event(orderId, "completed", actorId, { how: how || "manual" });
  return getOrder(orderId);
});
const completeOrder = (orderId, actorId, how) => completeOrderTx.immediate(orderId, actorId, how);

/** 关闭订单并释放库存 */
const closeOrderTx = db.transaction((orderId, actorId, reason) => {
  const o = getOrder(orderId);
  if (!o) throw httpError(404, "订单不存在");
  db.prepare("UPDATE orders SET status='closed', close_reason=?, updated_at=? WHERE id=?").run(reason, nowIso(), orderId);
  db.prepare(
    "UPDATE products SET stock = stock + ?, status = CASE WHEN status='locked' THEN 'on_sale' ELSE status END, updated_at=? WHERE id=?"
  ).run(o.qty, nowIso(), o.product_id);
  db.prepare("UPDATE payments SET status='closed' WHERE order_id=? AND status='pending'").run(orderId);
  event(orderId, "closed", actorId, { reason });
  return getOrder(orderId);
});
const closeOrder = (orderId, actorId, reason) => closeOrderTx.immediate(orderId, actorId, reason);

function cancel(orderId, userId) {
  const o = getOrder(orderId);
  if (!o) throw httpError(404, "订单不存在");
  if (o.buyer_id !== userId && o.seller_id !== userId) throw httpError(403, "无权操作该订单");
  if (o.status !== "pending_payment") throw httpError(409, "只有待付款订单可以直接取消；已支付请申请退款或售后");
  return closeOrder(orderId, userId, "买家取消");
}

/** 退款：写退款单与账本，订单转已退款（全额）或已完成（部分退款） */
const refundTx = db.transaction((orderId, amountCents, reason, operatorId) => {
  const o = getOrder(orderId);
  if (!o) throw httpError(404, "订单不存在");
  const amount = Math.max(0, Math.min(o.paid_cents, Math.floor(Number(amountCents) || 0)));
  const pay = db.prepare("SELECT * FROM payments WHERE order_id=? AND status='succeeded' ORDER BY id DESC LIMIT 1").get(orderId);
  const refundNo = "RF" + Date.now().toString(36).toUpperCase() + randomId().slice(0, 4).toUpperCase();
  const info = db
    .prepare(
      "INSERT INTO refunds (refund_no, payment_id, order_id, amount_cents, status, reason, operator_id, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)"
    )
    .run(refundNo, pay ? pay.id : null, orderId, amount, "pending", reason || null, operatorId ?? null, nowIso(), nowIso());

  const full = amount >= o.paid_cents;
  addEntry({ orderId, userId: o.buyer_id, type: "refund", amountCents: amount, status: "pending", memo: "待退款给买家（人工打款）" });
  if (full) {
    db.prepare("UPDATE orders SET status='refunded', close_reason=?, updated_at=? WHERE id=?").run("已退款", nowIso(), orderId);
    db.prepare("UPDATE products SET stock = stock + ?, status='on_sale', updated_at=? WHERE id=?").run(o.qty, nowIso(), o.product_id);
  } else {
    const remain = o.paid_cents - amount;
    const fee = Math.round((remain * FEE_BPS) / 10000);
    db.prepare("UPDATE orders SET status='completed', completed_at=COALESCE(completed_at,?), updated_at=? WHERE id=?").run(nowIso(), nowIso(), orderId);
    addEntry({ orderId, userId: o.seller_id, type: "settle_out", amountCents: remain - fee, status: "pending", memo: "部分退款后待结算给卖家" });
  }
  event(orderId, full ? "refunded" : "partial_refunded", operatorId, { amountCents: amount, reason: reason || null });
  return { refundId: Number(info.lastInsertRowid), refundNo, full, amountCents: amount };
});
const refund = (orderId, amountCents, reason, operatorId) => refundTx.immediate(orderId, amountCents, reason, operatorId);

module.exports = {
  FEE_BPS,
  getOrder,
  getOrderByNo,
  getEvents,
  createOrder,
  markPaid,
  deliver,
  completeOrder,
  closeOrder,
  cancel,
  refund,
  event,
};
