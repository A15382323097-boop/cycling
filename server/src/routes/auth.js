"use strict";
const crypto = require("crypto");
const express = require("express");
const { db } = require("../db");
const { httpError, nowIso } = require("../util/http");
const { createSession, destroySession, requireAuth } = require("../middleware/auth");
const { limiter } = require("../middleware/rate");

const router = express.Router();
const authLimit = limiter("auth", 40, 10 * 60 * 1000);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, stored) {
  const [algo, salt, hex] = String(stored || "").split("$");
  if (algo !== "scrypt" || !salt || !hex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expect = Buffer.from(hex, "hex");
  return derived.length === expect.length && crypto.timingSafeEqual(derived, expect);
}

function publicUser(u) {
  return {
    id: u.id,
    email: u.email,
    phone: u.phone,
    nickname: u.nickname,
    campus: u.campus,
    role: u.role,
    creditScore: u.credit_score,
    createdAt: u.created_at,
  };
}

function unreadCount(userId) {
  const row = db
    .prepare(
      `SELECT COUNT(*) AS n FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       WHERE (c.buyer_id = ? OR c.seller_id = ?) AND m.sender_id IS NOT NULL AND m.sender_id <> ? AND m.read_at IS NULL`
    )
    .get(userId, userId, userId);
  return row.n;
}

router.post("/register", authLimit, (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const nickname = String(req.body.nickname || "").trim();
  const phone = String(req.body.phone || "").trim() || null;
  const campus = String(req.body.campus || "").trim() || null;

  if (!EMAIL_RE.test(email)) throw httpError(400, "请输入有效的邮箱");
  if (password.length < 6 || password.length > 64) throw httpError(400, "密码需 6–64 位");
  if (nickname.length < 2 || nickname.length > 20) throw httpError(400, "昵称需 2–20 字");
  if (phone && !/^1[3-9]\d{9}$/.test(phone)) throw httpError(400, "手机号格式不正确");
  if (db.prepare("SELECT id FROM users WHERE email = ?").get(email)) throw httpError(409, "该邮箱已注册，请直接登录");

  const info = db
    .prepare("INSERT INTO users (email, phone, password_hash, nickname, campus, role, status, created_at) VALUES (?,?,?,?,?, 'user','active',?)")
    .run(email, phone, hashPassword(password), nickname, campus, nowIso());
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(info.lastInsertRowid);
  createSession(res, user.id, req);
  res.status(201).json({ user: publicUser(user), unread: 0 });
});

router.post("/login", authLimit, (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
  if (!user || !verifyPassword(password, user.password_hash)) throw httpError(401, "邮箱或密码不正确");
  if (user.status !== "active") throw httpError(403, "账号已被冻结，请联系客服");
  createSession(res, user.id, req);
  res.json({ user: publicUser(user), unread: unreadCount(user.id) });
});

router.post("/logout", (req, res) => {
  destroySession(req, res);
  res.json({ ok: true });
});

router.get("/me", requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user), unread: unreadCount(req.user.id) });
});

module.exports = router;
module.exports.publicUser = publicUser;
module.exports.unreadCount = unreadCount;
