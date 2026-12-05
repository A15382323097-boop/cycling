"use strict";
const { db } = require("../db");
const { parseCookies, httpError, nowIso } = require("../util/http");

const COOKIE = "cyc_sid";
const SESSION_DAYS = 14;

function attach(req, res, next) {
  req.user = null;
  req.sessionId = null;
  const sid = parseCookies(req.headers.cookie)[COOKIE];
  if (!sid) return next();
  const row = db
    .prepare(
      `SELECT s.id AS sid, s.expires_at, u.id, u.email, u.phone, u.nickname, u.campus, u.role, u.status, u.credit_score, u.violations, u.created_at
       FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = ?`
    )
    .get(sid);
  if (!row) return next();
  if (row.expires_at <= nowIso()) {
    db.prepare("DELETE FROM sessions WHERE id = ?").run(sid);
    return next();
  }
  if (row.status !== "active") return next();
  req.user = row;
  req.sessionId = sid;
  next();
}

function createSession(res, userId, req) {
  const crypto = require("crypto");
  const sid = crypto.randomBytes(24).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 86400000);
  db.prepare("INSERT INTO sessions (id, user_id, expires_at, ip, ua) VALUES (?,?,?,?,?)").run(
    sid,
    userId,
    expires.toISOString().replace(/\.\d{3}Z$/, "Z"),
    req.ip || null,
    (req.headers["user-agent"] || "").slice(0, 200)
  );
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure}`
  );
  return sid;
}

function destroySession(req, res) {
  if (req.sessionId) db.prepare("DELETE FROM sessions WHERE id = ?").run(req.sessionId);
  res.setHeader("Set-Cookie", `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

function requireAuth(req, res, next) {
  if (!req.user) return next(httpError(401, "请先登录"));
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(httpError(401, "请先登录"));
    if (!roles.includes(req.user.role)) return next(httpError(403, "没有权限"));
    next();
  };
}

module.exports = { attach, createSession, destroySession, requireAuth, requireRole, COOKIE };
