"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const sharp = require("sharp");
const { httpError } = require("../util/http");

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "uploads");
const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_VIDEO = 30 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_VIDEO, files: 1 },
});

/** 只认文件头，不信任扩展名与 MIME */
function sniff(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { kind: "image", ext: "jpg" };
  if (buf.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return { kind: "image", ext: "png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP")
    return { kind: "image", ext: "webp" };
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") return { kind: "video", ext: "mp4" };
  if (buf.subarray(0, 4).toString("hex") === "1a45dfa3") return { kind: "video", ext: "webm" };
  return null;
}

async function saveFile(buf) {
  const type = sniff(buf);
  if (!type) throw httpError(415, "仅支持 JPG/PNG/WebP 图片与 MP4/WebM 视频", "UNSUPPORTED_MEDIA_TYPE");
  const d = new Date();
  const sub = `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  const name = crypto.randomBytes(16).toString("hex");

  if (type.kind === "image") {
    if (buf.length > MAX_IMAGE) throw httpError(413, "单张图片不能超过 10MB");
    const dir = path.join(UPLOAD_DIR, "img", ...sub.split("/"));
    fs.mkdirSync(dir, { recursive: true });
    // 重编码为 WebP：统一格式、限制尺寸、丢弃 EXIF（避免泄露拍摄位置）
    let out;
    try {
      out = await sharp(buf)
        .rotate()
        .resize({ width: 1600, withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
    } catch (e) {
      throw httpError(400, "图片无法解析，请更换文件");
    }
    fs.writeFileSync(path.join(dir, name + ".webp"), out);
    return { kind: "image", url: `/uploads/img/${sub}/${name}.webp`, bytes: out.length };
  }

  const dir = path.join(UPLOAD_DIR, "video", ...sub.split("/"));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name + "." + type.ext), buf);
  return { kind: "video", url: `/uploads/video/${sub}/${name}.${type.ext}`, bytes: buf.length };
}

module.exports = { upload, saveFile, UPLOAD_DIR, MAX_IMAGE, MAX_VIDEO };
