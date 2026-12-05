"use strict";
const { db } = require("../db");
const { nowIso } = require("../util/http");

/**
 * 账本记账（无支付资质阶段不做真实资金托管）：
 * escrow_in  买家已支付，平台代管记账
 * settle_out 待结算给卖家（人工打款后由后台标记完成）
 * fee        平台服务费
 * refund     待退款给买家
 */
function addEntry({ orderId, userId, type, amountCents, status = "pending", memo }) {
  return db
    .prepare(
      "INSERT INTO ledger_entries (order_id, user_id, type, amount_cents, status, memo, created_at) VALUES (?,?,?,?,?,?,?)"
    )
    .run(orderId ?? null, userId ?? null, type, amountCents, status, memo || null, nowIso());
}

module.exports = { addEntry };
