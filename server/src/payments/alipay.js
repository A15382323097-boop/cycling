"use strict";
const crypto = require("crypto");
const { httpError } = require("../util/http");

/**
 * 支付宝（电脑网站支付 / 手机网站支付）。需要企业或个体资质才能启用：
 * ALIPAY_APP_ID / ALIPAY_PRIVATE_KEY / ALIPAY_PUBLIC_KEY / ALIPAY_NOTIFY_URL / ALIPAY_RETURN_URL
 * 沙箱联调：把 ALIPAY_GATEWAY 指向 https://openapi-sandbox.dl.alipaydev.com/gateway.do
 */
const CFG = {
  appId: process.env.ALIPAY_APP_ID || "",
  privateKey: (process.env.ALIPAY_PRIVATE_KEY || "").replace(/\\n/g, "\n"),
  alipayPublicKey: (process.env.ALIPAY_PUBLIC_KEY || "").replace(/\\n/g, "\n"),
  gateway: process.env.ALIPAY_GATEWAY || "https://openapi.alipay.com/gateway.do",
  notifyUrl: process.env.ALIPAY_NOTIFY_URL || "",
  returnUrl: process.env.ALIPAY_RETURN_URL || "",
};

function assertConfigured() {
  if (!CFG.appId || !CFG.privateKey || !CFG.notifyUrl) {
    throw httpError(503, "支付宝尚未配置（需要 APPID、应用私钥与已备案回调域名）", "PAYMENT_NOT_CONFIGURED");
  }
}

const timestamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);

function signContent(params) {
  return Object.keys(params)
    .filter((k) => k !== "sign" && params[k] !== undefined && params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
}

function sign(params) {
  return crypto.createSign("RSA-SHA256").update(signContent(params), "utf8").sign(CFG.privateKey, "base64");
}

function baseParams(method, bizContent) {
  return {
    app_id: CFG.appId,
    method,
    format: "JSON",
    charset: "utf-8",
    sign_type: "RSA2",
    timestamp: timestamp(),
    version: "1.0",
    biz_content: JSON.stringify(bizContent),
  };
}

/** 生成跳转支付的表单地址 */
function buildPayUrl(method, bizContent) {
  const params = { ...baseParams(method, bizContent), notify_url: CFG.notifyUrl, return_url: CFG.returnUrl || undefined };
  params.sign = sign(params);
  const qs = Object.keys(params)
    .filter((k) => params[k] !== undefined)
    .map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(params[k])}`)
    .join("&");
  return `${CFG.gateway}?${qs}`;
}

async function call(method, bizContent) {
  const params = baseParams(method, bizContent);
  params.sign = sign(params);
  const body = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined)).toString();
  const res = await fetch(CFG.gateway, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const data = await res.json();
  const payload = data[method.replace(/\./g, "_") + "_response"];
  if (!payload || payload.code !== "10000") {
    throw httpError(502, `支付宝接口错误：${payload ? payload.sub_msg || payload.msg : res.status}`, "ALIPAY_API_ERROR");
  }
  return payload;
}

module.exports = {
  name: "alipay",
  async createPayment(order, scene, paymentNo) {
    assertConfigured();
    const amount = ((order.item_amount_cents + order.shipping_cents) / 100).toFixed(2);
    const isWap = scene === "wap";
    return {
      payUrl: buildPayUrl(isWap ? "alipay.trade.wap.pay" : "alipay.trade.page.pay", {
        out_trade_no: paymentNo,
        total_amount: amount,
        subject: order.snapshot_title.slice(0, 100),
        product_code: isWap ? "QUICK_WAP_WAY" : "FAST_INSTANT_TRADE_PAY",
      }),
      qrCode: null,
    };
  },
  async queryPayment(paymentNo) {
    assertConfigured();
    const data = await call("alipay.trade.query", { out_trade_no: paymentNo });
    const ok = data.trade_status === "TRADE_SUCCESS" || data.trade_status === "TRADE_FINISHED";
    return {
      status: ok ? "succeeded" : data.trade_status === "TRADE_CLOSED" ? "closed" : "pending",
      channelTxnId: data.trade_no || null,
      amountCents: data.total_amount ? Math.round(Number(data.total_amount) * 100) : null,
    };
  },
  async refund(payment, amountCents, reason, refundNo) {
    assertConfigured();
    const data = await call("alipay.trade.refund", {
      trade_no: payment.channel_txn_id,
      refund_amount: (amountCents / 100).toFixed(2),
      out_request_no: refundNo,
      refund_reason: (reason || "买家申请退款").slice(0, 80),
    });
    return { ok: true, channelRefundId: data.trade_no };
  },
  /** 回调：RSA2 验签（用支付宝公钥） */
  verifyNotify(headers, rawBody) {
    assertConfigured();
    const params = Object.fromEntries(new URLSearchParams(rawBody.toString("utf8")));
    if (CFG.alipayPublicKey) {
      const content = signContent(params);
      const ok = crypto
        .createVerify("RSA-SHA256")
        .update(content, "utf8")
        .verify(CFG.alipayPublicKey, params.sign || "", "base64");
      if (!ok) throw httpError(400, "支付宝回调验签失败", "ALIPAY_SIGNATURE_INVALID");
    }
    const ok = params.trade_status === "TRADE_SUCCESS" || params.trade_status === "TRADE_FINISHED";
    return {
      paymentNo: params.out_trade_no,
      channelTxnId: params.trade_no,
      status: ok ? "succeeded" : "pending",
      amountCents: params.total_amount ? Math.round(Number(params.total_amount) * 100) : null,
    };
  },
};
