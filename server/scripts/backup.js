"use strict";
/**
 * 备份：SQLite 在线快照（不停机、保证一致性）+ 上传文件整目录拷贝，并按数量保留最近若干份。
 * 用法：node scripts/backup.js
 * 环境变量：BACKUP_DIR（默认 <项目根>/backups）、BACKUP_KEEP（默认 14）
 */
const fs = require("fs");
const path = require("path");
const { db } = require("../src/db");

const ROOT = path.join(__dirname, "..", "..");
const BACKUP_ROOT = process.env.BACKUP_DIR || path.join(ROOT, "backups");
const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(__dirname, "..", "..", "uploads");
const KEEP = Number(process.env.BACKUP_KEEP || 14);

function stamp() {
  return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function dirSize(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    total += entry.isDirectory() ? dirSize(p) : fs.statSync(p).size;
  }
  return total;
}

function prune() {
  const dirs = fs
    .readdirSync(BACKUP_ROOT, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort()
    .reverse();
  const removed = [];
  for (const name of dirs.slice(KEEP)) {
    fs.rmSync(path.join(BACKUP_ROOT, name), { recursive: true, force: true });
    removed.push(name);
  }
  return { kept: Math.min(dirs.length, KEEP), removed };
}

async function main() {
  const dir = path.join(BACKUP_ROOT, stamp());
  fs.mkdirSync(dir, { recursive: true });

  const dbDest = path.join(dir, "cycling.db");
  await db.backup(dbDest);

  let uploadFiles = 0;
  if (fs.existsSync(UPLOAD_DIR)) {
    fs.cpSync(UPLOAD_DIR, path.join(dir, "uploads"), { recursive: true });
    uploadFiles = fs.readdirSync(UPLOAD_DIR, { recursive: true }).length;
  }

  const { kept, removed } = prune();
  console.log(
    `[backup] ${dir} db=${fs.statSync(dbDest).size}B uploads=${uploadFiles} total=${dirSize(dir)}B kept=${kept} removed=${removed.length}`
  );
}

main()
  .then(() => db.close())
  .catch((err) => {
    console.error("[backup] FAILED", err);
    try {
      db.close();
    } catch (_) {
      /* ignore */
    }
    process.exit(1);
  });
