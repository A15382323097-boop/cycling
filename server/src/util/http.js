"use strict";

const CODES = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  413: "PAYLOAD_TOO_LARGE",
  422: "UNPROCESSABLE",
  429: "TOO_MANY_REQUESTS",
  500: "INTERNAL_ERROR",
};

function httpError(status, message, code) {
  const err = new Error(message);
  err.status = status;
  err.code = code || CODES[status] || "ERROR";
  return err;
}

const nowIso = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
const plusMinutes = (m) => new Date(Date.now() + m * 60000).toISOString().replace(/\.\d{3}Z$/, "Z");
const plusDays = (d) => new Date(Date.now() + d * 86400000).toISOString().replace(/\.\d{3}Z$/, "Z");

function yuanToCents(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return NaN;
  return Math.round(n * 100);
}
const centsToYuan = (c) => (Number(c || 0) / 100).toFixed(2);

function parseCookies(header) {
  const out = {};
  if (!header) return out;
  header.split(";").forEach((part) => {
    const i = part.indexOf("=");
    if (i < 0) return;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function randomId(prefix) {
  const crypto = require("crypto");
  return (prefix || "") + crypto.randomBytes(12).toString("hex");
}

/** 统一分页参数 */
function parsePaging(query, defSize, maxSize) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const pageSize = Math.min(maxSize || 50, Math.max(1, parseInt(query.pageSize, 10) || defSize || 20));
  return { page, pageSize, offset: (page - 1) * pageSize };
}

module.exports = { httpError, nowIso, plusMinutes, plusDays, yuanToCents, centsToYuan, parseCookies, randomId, parsePaging };
