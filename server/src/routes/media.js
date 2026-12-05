"use strict";
const express = require("express");
const { requireAuth } = require("../middleware/auth");
const { upload, saveFile } = require("../middleware/upload");
const { limiter } = require("../middleware/rate");
const { httpError } = require("../util/http");

const router = express.Router();
const uploadLimit = limiter("upload", 60, 10 * 60 * 1000);

/** 上传图片或视频，返回可直接引用的地址 */
router.post("/", requireAuth, uploadLimit, upload.single("file"), async (req, res) => {
  if (!req.file || !req.file.buffer) throw httpError(400, "请选择要上传的文件");
  const saved = await saveFile(req.file.buffer);
  res.status(201).json(saved);
});

module.exports = router;
