"use strict";
const crypto = require("crypto");
const { httpError } = require("../util/http");

/**
 * 微信支付 v3（Native 扫码 / H5）。需要商户资质后才能启用：
 * WECHAT_MCHID / WECHAT_APPID / WECHAT_SERIAL_NO / WECHAT_PRIVATE_KEY /
 * WECHAT_APIV3_KEY / WECHAT_PLATFORM_PUBLIC_KEY / WECHAT_NOTIFY_URL
 */
const CFG = {
  mchid: process.env.WECHAT_MCHID || "",
  appid: process.env.WECHAT_APPID || "",
  serialNo: process.env.WECHAT_SERIAL_NO || "",
  privateKey: (process.env.WECHAT_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  apiV3Key: process.env.WECHAT_APIV3_KEY || "",
  platformPublicKey: (process.env.WECHAT_PLATFORM_PUBLIC_KEY || "").replace(/\\n/g, "\n"),
  notifyUrl: process.env.WECHAT_NOTIFY_URL || "",
};
const API = "https://api.mch.weixin.qq.com";

function assertConfigured() {
  if (!CFG.mchid || !CFG.appid || !CFG.privateKey || !CFG.apiV3Key || !CFG.notifyUrl) {
    throw httpError(503, "微信支付尚未配置（需要商户号、APIv3 密钥与已备案回调域名）", "PAYMENT_NOT_CONFIGURED");
  }
}

function authHeader(method, path, body) {
  const timestamp = Math.floor(Date.now() / 1000);
  const nonce = crypto.randomBytes(16).toString("hex");
  const message = `${method}\n${path}\n${timestamp}\n${nonce}\n${body}\n`;
  const signature = crypto.createSign("RSA-SHA256").update(message).sign(CFG.privateKey, "base64");
  return `WECHATPAY2-SHA256-RSA2048 mchid="${CFG.mchid}",nonce_str="${nonce}",timestamp="${timestamp}",serial_no="${CFG.serialNo}",signature="${signature}"`;
}

async function call(method, path, payload) {
  const body = payload ? JSON.stringify(payload) : "";
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: authHeader(method, path, body),
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body || undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) throw httpError(502, `微信支付接口错误：${data.message || res.status}`, "WECHAT_API_ERROR");
  return data;
}

module.exports = {
  name: "wechat",
  async createPayment(order, scene, paymentNo) {
    assertConfigured();
    const base = {
      appid: CFG.appid,
      mchid: CFG.mchid,
      description: order.snapshot_title.slice(0, 120),
      out_trade_no: paymentNo,
      notify_url: CFG.notifyUrl,
      amount: { total: order.item_amount_cents + order.shipping_cents, currency: "CNY" },
    };
    if (scene === "h5") {
      const data = await call("POST", "/v3/pay/transactions/h5", {
        ...base,
        scene_info: { payer_client_ip: "0.0.0.0", h5_info: { type: "Wap" } },
      });
      return { payUrl: data.h5_url, qrCode: null };
    }
    const data = await call("POST", "/v3/pay/transactions/native", base);
    return { payUrl: null, qrCode: data.code_url };
  },
  async queryPayment(paymentNo) {
    assertConfigured();
    const data = await call("GET", `/v3/pay/transactions/out-trade-no/${paymentNo}?mchid=${CFG.mchid}`);
    return {
      status: data.trade_state === "SUCCESS" ? "succeeded" : data.trade_state === "CLOSED" ? "closed" : "pending",
      channelTxnId: data.transaction_id || null,
      amountCents: data.amount ? data.amount.total : null,
    };
  },
  async refund(payment, amountCents, reason, refundNo) {
    assertConfigured();
    const data = await call("POST", "/v3/refund/domestic/refunds", {
      transaction_id: payment.channel_txn_id,
      out_refund_no: refundNo,
      reason: (reason || "买家申请退款").slice(0, 80),
      amount: { refund: amountCents, total: payment.amount_cents, currency: "CNY" },
    });
    return { ok: true, channelRefundId: data.refund_id };
  },
  /** 回调：AES-256-GCM 解密 + 平台证书验签 */
  verifyNotify(headers, rawBody) {
    assertConfigured();
    const raw = rawBody.toString("utf8");
    if (CFG.platformPublicKey) {
      const message = `${headers["wechatpay-timestamp"]}\n${headers["wechatpay-nonce"]}\n${raw}\n`;
      const ok = crypto
        .createVerify("RSA-SHA256")
        .update(message)
        .verify(CFG.platformPublicKey, headers["wechatpay-signature"] || "", "base64");
      if (!ok) throw httpError(400, "微信回调验签失败", "WECHAT_SIGNATURE_INVALID");
    }
    const body = JSON.parse(raw);
    const { ciphertext, associated_data, nonce } = body.resource;
    const buf = Buffer.from(ciphertext, "base64");
    const decipher = crypto.createDecipheriv("aes-256-gcm", Buffer.from(CFG.apiV3Key, "utf8"), Buffer.from(nonce, "utf8"));
    decipher.setAuthTag(buf.subarray(buf.length - 16));
    decipher.setAAD(Buffer.from(associated_data || "", "utf8"));
    const decoded = JSON.parse(Buffer.concat([decipher.update(buf.subarray(0, buf.length - 16)), decipher.final()]).toString("utf8"));
    return {
      paymentNo: decoded.out_trade_no,
      channelTxnId: decoded.transaction_id,
      status: decoded.trade_state === "SUCCESS" ? "succeeded" : "pending",
      amountCents: decoded.amount ? decoded.amount.total : null,
    };
  },
};
