"use strict";
const { randomId } = require("../util/http");

/**
 * 模拟支付：不产生任何真实扣款，仅用于在没有商户资质时跑通
 * 下单 → 支付 → 交付 → 确认收货 → 结算 的完整状态流转。
 */
module.exports = {
  name: "mock",
  async createPayment(order, scene, paymentNo) {
    return { payUrl: `/order.html?id=${order.id}&pay=${paymentNo}`, qrCode: null, mock: true };
  },
  async queryPayment() {
    return { status: "pending", channelTxnId: null, amountCents: null };
  },
  async refund() {
    return { ok: true, channelRefundId: "MOCKRF" + randomId().slice(0, 8).toUpperCase() };
  },
  verifyNotify() {
    throw new Error("mock provider does not support notify");
  },
};
