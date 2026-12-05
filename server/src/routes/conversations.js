"use strict";
const express = require("express");
const { db } = require("../db");
const { httpError, nowIso } = require("../util/http");
const { requireAuth } = require("../middleware/auth");
const { detectOffsite } = require("../services/block");

const router = express.Router();

function loadConversation(id, userId) {
  const c = db.prepare("SELECT * FROM conversations WHERE id = ?").get(id);
  if (!c) throw httpError(404, "会话不存在");
  if (c.buyer_id !== userId && c.seller_id !== userId) throw httpError(403, "无权查看该会话");
  return c;
}

function serializeConversation(c, userId) {
  const other = db.prepare("SELECT id, nickname, campus, credit_score FROM users WHERE id = ?").get(userId === c.buyer_id ? c.seller_id : c.buyer_id);
  const product = db.prepare("SELECT id, title, price_cents, status, seller_id FROM products WHERE id = ?").get(c.product_id);
  const cover = db.prepare("SELECT url FROM product_media WHERE product_id = ? AND kind='image' ORDER BY sort_order LIMIT 1").get(c.product_id);
  const last = db.prepare("SELECT content, type, created_at, sender_id FROM messages WHERE conversation_id = ? ORDER BY id DESC LIMIT 1").get(c.id);
  const unread = db
    .prepare("SELECT COUNT(*) AS n FROM messages WHERE conversation_id = ? AND sender_id IS NOT NULL AND sender_id <> ? AND read_at IS NULL")
    .get(c.id, userId).n;
  return {
    id: c.id,
    productId: c.product_id,
    product: product ? { id: product.id, title: product.title, price: (product.price_cents / 100).toFixed(2), status: product.status, cover: cover ? cover.url : null } : null,
    other,
    lastMessage: last ? { content: last.content, type: last.type, createdAt: last.created_at, mine: last.sender_id === userId } : null,
    unread,
    lastMsgAt: c.last_msg_at,
  };
}

router.get("/", requireAuth, (req, res) => {
  const rows = db
    .prepare("SELECT * FROM conversations WHERE buyer_id = ? OR seller_id = ? ORDER BY COALESCE(last_msg_at, created_at) DESC")
    .all(req.user.id, req.user.id);
  res.json({ items: rows.map((c) => serializeConversation(c, req.user.id)) });
});

/** 从商品页发起会话：同一买家 + 同一商品复用已有会话 */
router.post("/", requireAuth, (req, res) => {
  const productId = Number(req.body.productId);
  const p = db.prepare("SELECT id, seller_id, status FROM products WHERE id = ?").get(productId);
  if (!p) throw httpError(404, "商品不存在");
  if (p.seller_id === req.user.id) throw httpError(400, "不能和自己聊天");
  let c = db.prepare("SELECT * FROM conversations WHERE product_id = ? AND buyer_id = ?").get(productId, req.user.id);
  if (!c) {
    const info = db
      .prepare("INSERT INTO conversations (product_id, buyer_id, seller_id, last_msg_at, created_at) VALUES (?,?,?,?,?)")
      .run(productId, req.user.id, p.seller_id, nowIso(), nowIso());
    c = db.prepare("SELECT * FROM conversations WHERE id = ?").get(info.lastInsertRowid);
  }
  res.status(201).json({ conversation: serializeConversation(c, req.user.id) });
});

router.get("/:id/messages", requireAuth, (req, res) => {
  const c = loadConversation(Number(req.params.id), req.user.id);
  const afterId = Number(req.query.afterId || 0);
  const rows = db
    .prepare("SELECT id, sender_id, type, content, blocked_reason, created_at FROM messages WHERE conversation_id = ? AND id > ? ORDER BY id")
    .all(c.id, afterId);
  db.prepare("UPDATE messages SET read_at = ? WHERE conversation_id = ? AND sender_id IS NOT NULL AND sender_id <> ? AND read_at IS NULL").run(
    nowIso(), c.id, req.user.id
  );
  res.json({
    conversation: serializeConversation(c, req.user.id),
    messages: rows.map((m) => ({
      id: m.id,
      senderId: m.sender_id,
      mine: m.sender_id === req.user.id,
      type: m.type,
      content: m.content,
      blockedReason: m.blocked_reason,
      createdAt: m.created_at,
    })),
  });
});

router.post("/:id/messages", requireAuth, (req, res) => {
  const c = loadConversation(Number(req.params.id), req.user.id);
  const content = String(req.body.content || "").trim();
  if (!content) throw httpError(400, "消息不能为空");
  if (content.length > 500) throw httpError(400, "消息不能超过 500 字");

  const reason = detectOffsite(content);
  if (reason) {
    // 拦截：入库一条 blocked 消息 + 记违规，不作为正常消息送达
    const info = db
      .prepare("INSERT INTO messages (conversation_id, sender_id, type, content, blocked_reason, created_at) VALUES (?,?, 'blocked', ?, ?, ?)")
      .run(c.id, req.user.id, "消息未送达：" + reason + "。平台仅支持站内担保交易，请勿引导站外支付。", reason, nowIso());
    db.prepare("UPDATE users SET violations = violations + 1 WHERE id = ?").run(req.user.id);
    db.prepare("UPDATE conversations SET last_msg_at = ? WHERE id = ?").run(nowIso(), c.id);
    return res.status(422).json({
      error: { code: "OFFSITE_PAYMENT_BLOCKED", message: "消息未送达：" + reason + "，平台仅支持站内担保交易" },
      message: {
        id: Number(info.lastInsertRowid),
        senderId: req.user.id,
        mine: true,
        type: "blocked",
        content: "消息未送达：" + reason + "。平台仅支持站内担保交易，请勿引导站外支付。",
        blockedReason: reason,
        createdAt: nowIso(),
      },
    });
  }

  const info = db
    .prepare("INSERT INTO messages (conversation_id, sender_id, type, content, created_at) VALUES (?,?, 'text', ?, ?)")
    .run(c.id, req.user.id, content, nowIso());
  db.prepare("UPDATE conversations SET last_msg_at = ? WHERE id = ?").run(nowIso(), c.id);
  res.status(201).json({
    message: { id: Number(info.lastInsertRowid), senderId: req.user.id, mine: true, type: "text", content, blockedReason: null, createdAt: nowIso() },
  });
});

module.exports = router;
