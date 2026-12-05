"use strict";
const path = require("path");
const express = require("express");
const { db } = require("./db");
const auth = require("./middleware/auth");
const csrf = require("./middleware/csrf");
const { UPLOAD_DIR } = require("./middleware/upload");
const jobs = require("./jobs");

const PUBLIC_DIR = process.env.PUBLIC_DIR || path.join(__dirname, "..", "..", "prototype");

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

// 支付回调必须最先挂载：需要原始报文，且不做 session / CSRF 校验
app.use("/api/payments/notify", express.raw({ type: "*/*", limit: "1mb" }), require("./routes/notify"));

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: false, limit: "1mb" }));

app.use(auth.attach);
app.use("/api", csrf);

app.get("/healthz", (req, res) => {
  res.json({
    ok: true,
    products: db.prepare("SELECT COUNT(*) AS n FROM products").get().n,
    payMode: process.env.PAY_MODE || "mock",
    time: new Date().toISOString(),
  });
});

app.use("/api/auth", require("./routes/auth"));
app.use("/api/media", require("./routes/media"));
app.use("/api/products", require("./routes/products"));
app.use("/api/orders", require("./routes/orders"));
app.use("/api/payments", require("./routes/payments"));
app.use("/api/conversations", require("./routes/conversations"));
app.use("/api/aftersales", require("./routes/aftersales"));
app.use("/api/me", require("./routes/me"));
app.use("/api/admin", require("./routes/admin"));
app.use("/api", require("./routes/stats"));

// 上传文件：只读、禁止执行、nosniff
app.use(
  "/uploads",
  express.static(UPLOAD_DIR, {
    index: false,
    maxAge: "30d",
    setHeaders(res) {
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", "default-src 'none'; media-src 'self'; img-src 'self'");
    },
  })
);

app.use(express.static(PUBLIC_DIR, { extensions: ["html"], maxAge: "1h" }));

app.use("/api", (req, res) => res.status(404).json({ error: { code: "NOT_FOUND", message: "接口不存在" } }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: { code: err.code || "INTERNAL_ERROR", message: status >= 500 ? "服务器内部错误" : err.message },
  });
});

const PORT = Number(process.env.PORT || 3000);
if (require.main === module) {
  jobs.start();
  app.listen(PORT, () => console.log(`Cycling server running at http://localhost:${PORT} (pay mode: ${process.env.PAY_MODE || "mock"})`));
}

module.exports = app;
