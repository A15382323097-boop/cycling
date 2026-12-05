"use strict";
const { db } = require("../db");
const { nowIso } = require("../util/http");
const order = require("../services/order");
const payment = require("../services/payment");

let timer = null;

function run() {
  const now = nowIso();
  // 1) 超时未支付：关闭订单并释放库存
  const expired = db.prepare("SELECT id FROM orders WHERE status='pending_payment' AND expire_at IS NOT NULL AND expire_at <= ?").all(now);
  for (const r of expired) {
    try {
      order.closeOrder(r.id, null, "超时未支付");
    } catch (e) {
      console.error("[job] close expired order failed", r.id, e.message);
    }
  }
  // 2) 确认窗口期满：自动确认收货（售后中的订单已暂停计时，不会被扫到）
  const auto = db.prepare("SELECT id FROM orders WHERE status='pending_receipt' AND auto_confirm_at IS NOT NULL AND auto_confirm_at <= ?").all(now);
  for (const r of auto) {
    try {
      order.completeOrder(r.id, null, "auto");
    } catch (e) {
      console.error("[job] auto confirm failed", r.id, e.message);
    }
  }
  // 3) 真实渠道支付补偿查单
  payment.reconcile().catch((e) => console.error("[job] reconcile failed", e.message));
}

function start() {
  if (timer) return;
  timer = setInterval(run, 60000);
  if (typeof timer.unref === "function") timer.unref();
  run();
}

module.exports = { start, run };
