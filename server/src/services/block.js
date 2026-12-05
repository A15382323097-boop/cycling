"use strict";

/** 站外交易引导识别：命中即拦截，不入库为正常消息 */
const RULES = [
  { re: /微信|wechat|\bvx\b|\bwx\b/i, reason: "疑似引导站外沟通" },
  { re: /支付宝|alipay/i, reason: "疑似引导站外支付" },
  { re: /转账|收款码|二维码|红包|打款|先款/, reason: "疑似引导站外支付" },
  { re: /加我|私聊|私下|私下交易/, reason: "疑似引导站外沟通" },
  { re: /https?:\/\/|www\./i, reason: "包含外链" },
  { re: /(?<!\d)1[3-9]\d{9}(?!\d)/, reason: "疑似手机号" },
  { re: /(?:qq|扣扣)\s*[:：]?\s*\d{5,}/i, reason: "疑似 QQ 号" },
];

function detectOffsite(text) {
  const s = String(text || "");
  for (const r of RULES) if (r.re.test(s)) return r.reason;
  return null;
}

module.exports = { detectOffsite };
