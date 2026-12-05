"use strict";
const { httpError } = require("../util/http");

const MUTATING = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * 写接口防 CSRF：要求自定义头 X-Requested-With（跨站表单无法携带），
 * 并且在带 Origin 时要求同源。
 */
module.exports = function csrf(req, res, next) {
  if (!MUTATING.has(req.method)) return next();
  if (req.headers["x-requested-with"] !== "XMLHttpRequest") {
    return next(httpError(403, "缺少 X-Requested-With 请求头", "CSRF_BLOCKED"));
  }
  const origin = req.headers.origin;
  if (origin) {
    const host = req.headers.host;
    let originHost = "";
    try {
      originHost = new URL(origin).host;
    } catch (e) {
      return next(httpError(403, "非法来源", "CSRF_BLOCKED"));
    }
    if (originHost !== host) return next(httpError(403, "跨站请求被拒绝", "CSRF_BLOCKED"));
  }
  next();
};
