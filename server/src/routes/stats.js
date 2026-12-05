"use strict";
const express = require("express");
const { db } = require("../db");

const router = express.Router();

/** 首页统计：真实数据，不再写死 */
router.get("/stats", (req, res) => {
  const dayStart = new Date();
  dayStart.setUTCHours(0, 0, 0, 0);
  const iso = dayStart.toISOString().replace(/\.\d{3}Z$/, "Z");
  res.json({
    onSale: db.prepare("SELECT COUNT(*) AS n FROM products WHERE status = 'on_sale'").get().n,
    todayNew: db.prepare("SELECT COUNT(*) AS n FROM products WHERE created_at >= ?").get(iso).n,
    completed: db.prepare("SELECT COUNT(*) AS n FROM orders WHERE status = 'completed'").get().n,
    campuses: db
      .prepare("SELECT DISTINCT campus FROM products WHERE status IN ('on_sale','locked') AND campus IS NOT NULL AND campus <> '' ORDER BY campus")
      .all()
      .map((r) => r.campus),
  });
});

module.exports = router;
