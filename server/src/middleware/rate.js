"use strict";
const { httpError } = require("../util/http");

/** 极简内存限流：按 IP + 桶名计数，窗口内超过上限则 429。 */
function limiter(bucket, max, windowMs) {
  const store = new Map();
  return function (req, res, next) {
    const key = bucket + "|" + (req.ip || "unknown");
    const now = Date.now();
    const rec = store.get(key);
    if (!rec || now > rec.resetAt) {
      store.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    rec.count += 1;
    if (rec.count > max) return next(httpError(429, "操作过于频繁，请稍后再试"));
    next();
  };
}

module.exports = { limiter };
