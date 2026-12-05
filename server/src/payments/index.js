"use strict";
const { httpError } = require("../util/http");
const mock = require("./mock");
const wechat = require("./wechat");
const alipay = require("./alipay");

/**
 * 支付通道工厂。
 * PAY_MODE=mock（默认）：所有渠道都走模拟支付，页面流程完整但不产生真实扣款。
 * PAY_MODE=live：按渠道走微信 / 支付宝真实接口，需要配置对应的商户参数。
 */
const MODE = process.env.PAY_MODE || "mock";

function getProvider(channel) {
  if (channel === "mock") return mock;
  if (MODE !== "live") return mock;
  if (channel === "wechat") return wechat;
  if (channel === "alipay") return alipay;
  throw httpError(400, "不支持的支付渠道");
}

module.exports = { getProvider, MODE };
