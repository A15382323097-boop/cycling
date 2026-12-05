"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, centsToYuan } = require("../util/http");
const { requireAuth } = require("../middleware/auth");
const order = require("../services/order");

const router = express.Router();

function serializeOrder(o, viewerId) {
  const buyer = db.prepare("SELECT id, nickname, campus FROM users WHERE id = ?").get(o.buyer_id);
  const seller = db.prepare("SELECT id, nickname, campus, credit_score FROM users WHERE id = ?").get(o.seller_id);
  const pay = db.prepare("SELECT payment_no, channel, status, paid_at FROM payments WHERE order_id = ? ORDER BY id DESC LIMIT 1").get(o.id);
  const cs = db
    .prepare("SELECT id, case_no, status, expect_type, expect_amount_cents, seller_offer_cents, result_amount_cents, result_note FROM aftersales_cases WHERE order_id = ? ORDER BY id DESC LIMIT 1")
    .get(o.id);
  return {
    id: o.id,
    orderNo: o.order_no,
    status: o.status,
    closeReason: o.close_reason,
    qty: o.qty,
    unitPrice: centsToYuan(o.unit_price_cents),
    itemAmount: centsToYuan(o.item_amount_cents),
    shipping: centsToYuan(o.shipping_cents),
    paidAmount: centsToYuan(o.paid_cents),
    totalAmount: centsToYuan(o.item_amount_cents + o.shipping_cents),
    deliveryType: o.delivery_type,
    address: o.address_snapshot,
    remark: o.remark,
    product: {
      id: o.product_id,
      title: o.snapshot_title,
      cover: o.snapshot_cover,
      condition: o.snapshot_condition,
      category: o.snapshot_category,
      campus: o.snapshot_campus,
    },
    buyer,
    seller,
    logistics: o.logistics_company ? { company: o.logistics_company, no: o.logistics_no } : null,
    expireAt: o.expire_at,
    deliveredAt: o.delivered_at,
    autoConfirmAt: o.auto_confirm_at,
    completedAt: o.completed_at,
    createdAt: o.created_at,
    payment: pay ? { paymentNo: pay.payment_no, channel: pay.channel, status: pay.status, paidAt: pay.paid_at } : null,
    aftersales: cs
      ? {
          id: cs.id,
          caseNo: cs.case_no,
          status: cs.status,
          expectType: cs.expect_type,
          expectAmount: centsToYuan(cs.expect_amount_cents),
          sellerOffer: cs.seller_offer_cents != null ? centsToYuan(cs.seller_offer_cents) : null,
          resultAmount: cs.result_amount_cents != null ? centsToYuan(cs.result_amount_cents) : null,
          resultNote: cs.result_note,
        }
      : null,
    viewerRole: viewerId === o.buyer_id ? "buyer" : "seller",
    events: order.getEvents(o.id).map((e) => ({
      id: e.id,
      type: e.type,
      actorId: e.actor_id,
      payload: e.payload_json ? JSON.parse(e.payload_json) : null,
      createdAt: e.created_at,
    })),
  };
}

/** 下单：锁定库存并生成商品快照 */
router.post("/", requireAuth, (req, res) => {
  const b = req.body || {};
  const productId = Number(b.productId);
  const qty = Number(b.qty || 1);
  const deliveryType = b.deliveryType === "express" ? "express" : "meet";
  const address = String(b.address || "").trim() || null;
  const remark = String(b.remark || "").trim().slice(0, 200) || null;
  if (!productId) throw httpError(400, "缺少商品");
  const o = order.createOrder({ buyerId: req.user.id, productId, qty, deliveryType, address, remark });
  res.status(201).json({ order: serializeOrder(o, req.user.id) });
});

router.get("/:id", requireAuth, (req, res) => {
  const o = order.getOrder(Number(req.params.id));
  if (!o) throw httpError(404, "订单不存在");
  if (o.buyer_id !== req.user.id && o.seller_id !== req.user.id) throw httpError(403, "无权查看该订单");
  res.json({ order: serializeOrder(o, req.user.id) });
});

router.post("/:id/deliver", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const b = req.body || {};
  const o = order.deliver(id, req.user.id, {
    type: b.type === "express" ? "express" : "meet",
    logisticsCompany: String(b.logisticsCompany || "").trim(),
    logisticsNo: String(b.logisticsNo || "").trim(),
  });
  res.json({ order: serializeOrder(o, req.user.id) });
});

router.post("/:id/confirm-receipt", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const o = order.getOrder(id);
  if (!o) throw httpError(404, "订单不存在");
  if (o.buyer_id !== req.user.id) throw httpError(403, "只有买家可以确认收货");
  const done = order.completeOrder(id, req.user.id, "manual");
  res.json({ order: serializeOrder(done, req.user.id) });
});

router.post("/:id/cancel", requireAuth, (req, res) => {
  const id = Number(req.params.id);
  const o = order.cancel(id, req.user.id);
  res.json({ order: serializeOrder(o, req.user.id) });
});

module.exports = router;
module.exports.serializeOrder = serializeOrder;
