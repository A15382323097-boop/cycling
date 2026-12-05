"use strict";
/**
 * 提升管理员：注册接口永远不会产生管理员，只能用这个脚本提升。
 * 用法：node scripts/promote-admin.js <邮箱> [support|finance|admin]
 */
const { db } = require("../src/db");

const email = String(process.argv[2] || "").trim().toLowerCase();
const role = process.argv[3] || "admin";

if (!email) {
  console.error("用法：node scripts/promote-admin.js <邮箱> [support|finance|admin]");
  process.exit(1);
}
if (!["support", "finance", "admin"].includes(role)) {
  console.error("角色只能是 support / finance / admin");
  process.exit(1);
}

const user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
if (!user) {
  console.error("该邮箱尚未注册，请先在网站上注册账号");
  process.exit(1);
}
db.prepare("UPDATE users SET role = ? WHERE id = ?").run(role, user.id);
console.log(`已将 ${user.email}（${user.nickname}）提升为 ${role}`);
