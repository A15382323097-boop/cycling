"use strict";
const express = require("express");
const { getProvider } = require("../payments");
const payment = require("../services/payment");

const router = express.Router();

/**
 * 支付渠道异步回调（外部服务器调用，无 session、无自定义头）。
 * 幂等：同一 payment_no 重复通知只会入账一次。
 */
function handle(channel) {
  return (req, res) => {
    try {
      const provider = getProvider(channel);
      const result = provider.verifyNotify(req.headers, req.body);
      if (result.status === "succeeded") {
        payment.confirmPaid({
          paymentNo: result.paymentNo,
          channelTxnId: result.channelTxnId,
          raw: req.body.toString("utf8").slice(0, 2000),
        });
      }
      res.status(200).send(channel === "alipay" ? "success" : "");
    } catch (e) {
      res.status(e.status || 400).json({ error: { code: e.code || "NOTIFY_FAILED", message: e.message } });
    }
  };
}

router.post("/wechat", handle("wechat"));
router.post("/alipay", handle("alipay"));

module.exports = router;
