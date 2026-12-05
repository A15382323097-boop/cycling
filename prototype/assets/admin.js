/* 管理后台：待仲裁售后、结算/退款工单、商品、订单、用户、操作日志 */
(async function () {
  "use strict";
  const { api, toast, money, h, CASE_STATUS, ORDER_STATUS, PRODUCT_STATUS, fmtTime } = window.CYC;
  const $ = (i) => document.getElementById(i);

  const loaded = {};
  function empty(box, text) {
    box.innerHTML = "";
    box.appendChild(h("div", { class: "admin-empty", text }));
  }
  function row(main, ops) {
    return h("div", { class: "admin-row" }, [h("div", { class: "main" }, main), ops ? h("div", { class: "ops" }, ops) : null]);
  }

  const loaders = {
    async cases() {
      const box = $("cases-list");
      const data = await api("/api/admin/aftersales?status=pending_arbitration");
      if (!data.items.length) return empty(box, "没有待仲裁的售后单。");
      box.innerHTML = "";
      data.items.forEach((c) => {
        const amount = h("input", { class: "input", type: "number", min: "0", step: "0.01", placeholder: "退款金额" });
        const note = h("input", { class: "input", type: "text", placeholder: "裁决说明" });
        const btn = h("button", { class: "btn btn-sm btn-accent", type: "button", text: "提交裁决" });
        btn.addEventListener("click", async () => {
          try {
            await api("/api/admin/aftersales/" + c.id + "/adjudicate", { body: { refundAmount: amount.value || 0, note: note.value.trim() } });
            toast("裁决已提交");
            loaded.cases = false;
            loaders.cases();
          } catch (e) {
            toast(e.message);
          }
        });
        box.appendChild(
          row(
            [
              h("b", { text: `${c.caseNo} · ${c.reason}` }),
              h("div", {
                class: "muted",
                text: `订单 ${c.orderNo || ""} · ${c.order ? c.order.title : ""} · 实付 ¥${c.order ? c.order.paidAmount : ""} · 期望 ¥${c.expectAmount} · ${fmtTime(c.createdAt)}`,
              }),
              c.description ? h("div", { class: "muted", text: "买家说明：" + c.description }) : null,
              c.sellerReply ? h("div", { class: "muted", text: "卖家回复：" + c.sellerReply }) : null,
              c.evidence.length ? h("div", { class: "muted", text: "举证材料 " + c.evidence.length + " 张" }) : null,
            ],
            [amount, note, btn]
          )
        );
      });
    },

    async ledger() {
      const box = $("ledger-list");
      box.innerHTML = "";
      box.appendChild(h("p", { class: "admin-note", text: "无支付资质阶段由人工打款：线下转账后在此标记完成，并填写凭证备注。" }));
      const data = await api("/api/admin/ledger?status=pending");
      if (!data.items.length) return box.appendChild(h("div", { class: "admin-empty", text: "没有待处理的结算或退款。" }));
      data.items.forEach((x) => {
        const memo = h("input", { class: "input", type: "text", placeholder: "打款凭证备注" });
        const btn = h("button", { class: "btn btn-sm btn-accent", type: "button", text: "标记完成" });
        btn.addEventListener("click", async () => {
          try {
            await api("/api/admin/ledger/" + x.id + "/mark-done", { body: { memo: memo.value.trim() } });
            toast("已标记完成");
            loaded.ledger = false;
            loaders.ledger();
          } catch (e) {
            toast(e.message);
          }
        });
        const typeText = { escrow_in: "买家已支付（记账）", settle_out: "待结算给卖家", fee: "服务费", refund: "待退款给买家" }[x.type] || x.type;
        box.appendChild(
          row(
            [
              h("b", { text: `${typeText} · ¥${x.amount}` }),
              h("div", {
                class: "muted",
                text: `订单 ${x.orderNo || "-"} · 用户 ${x.user ? x.user.nickname + "（" + x.user.email + (x.user.phone ? " / " + x.user.phone : "") + "）" : "-"} · ${fmtTime(x.createdAt)}`,
              }),
              x.memo ? h("div", { class: "muted", text: x.memo }) : null,
            ],
            [memo, btn]
          )
        );
      });
    },

    async products() {
      const box = $("products-list");
      const data = await api("/api/admin/products");
      if (!data.items.length) return empty(box, "没有商品。");
      box.innerHTML = "";
      data.items.forEach((p) => {
        const reason = h("input", { class: "input", type: "text", placeholder: "下架原因" });
        const btn = h("button", { class: "btn btn-sm btn-plain", type: "button", text: "强制下架" });
        btn.addEventListener("click", async () => {
          try {
            await api("/api/admin/products/" + p.id + "/force-offshelf", { body: { reason: reason.value.trim() } });
            toast("已下架");
            loaded.products = false;
            loaders.products();
          } catch (e) {
            toast(e.message);
          }
        });
        const ops = p.status === "off_shelf" ? [h("a", { class: "btn btn-sm btn-plain", href: "item.html?id=" + p.id, text: "查看" })] : [reason, btn];
        box.appendChild(
          row(
            [
              h("b", { text: `${p.title} · ¥${money(p.price)}` }),
              h("div", { class: "muted", text: `ID ${p.id} · 卖家 ${p.seller.nickname} · ${PRODUCT_STATUS[p.status] || p.status} · ${fmtTime(p.createdAt)}` }),
            ],
            ops
          )
        );
      });
    },

    async orders() {
      const box = $("orders-list");
      const data = await api("/api/admin/orders");
      if (!data.items.length) return empty(box, "没有订单。");
      box.innerHTML = "";
      data.items.forEach((o) => {
        box.appendChild(
          row(
            [
              h("b", { text: `${o.orderNo} · ${o.product.title}` }),
              h("div", { class: "muted", text: `买家 ${o.buyer.nickname} · 卖家 ${o.seller.nickname} · 实付 ¥${o.paidAmount} · ${ORDER_STATUS[o.status] || o.status} · ${fmtTime(o.createdAt)}` }),
            ],
            [h("a", { class: "btn btn-sm btn-plain", href: "order.html?id=" + o.id, text: "查看" })]
          )
        );
      });
    },

    async users() {
      const box = $("users-list");
      const data = await api("/api/admin/users");
      if (!data.items.length) return empty(box, "没有用户。");
      box.innerHTML = "";
      data.items.forEach((u) => {
        const reason = h("input", { class: "input", type: "text", placeholder: "原因" });
        const btn = h("button", { class: "btn btn-sm btn-plain", type: "button", text: u.status === "active" ? "冻结" : "解冻" });
        btn.addEventListener("click", async () => {
          try {
            await api("/api/admin/users/" + u.id + (u.status === "active" ? "/freeze" : "/unfreeze"), { body: { reason: reason.value.trim() } });
            toast("已操作");
            loaded.users = false;
            loaders.users();
          } catch (e) {
            toast(e.message);
          }
        });
        box.appendChild(
          row(
            [
              h("b", { text: `${u.nickname}（${u.email}）` }),
              h("div", { class: "muted", text: `ID ${u.id} · 角色 ${u.role} · 状态 ${u.status} · 信用 ${u.creditScore} · 违规 ${u.violations} 次 · ${fmtTime(u.createdAt)}` }),
            ],
            [reason, btn]
          )
        );
      });
    },

    async audit() {
      const box = $("audit-list");
      const data = await api("/api/admin/audit");
      if (!data.items.length) return empty(box, "暂无操作日志。");
      box.innerHTML = "";
      data.items.forEach((a) => {
        box.appendChild(
          row([
            h("b", { text: `${a.action} · ${a.targetType} #${a.targetId}` }),
            h("div", { class: "muted", text: `操作人 ${a.admin} · ${fmtTime(a.createdAt)}${a.reason ? " · 原因：" + a.reason : ""}` }),
          ])
        );
      });
    },
  };

  document.querySelectorAll(".tab[data-tab]").forEach((t) => {
    t.addEventListener("click", async () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.remove("on"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("on"));
      t.classList.add("on");
      $("panel-" + t.dataset.tab)?.classList.add("on");
      const key = t.dataset.tab;
      if (loaded[key]) return;
      loaded[key] = true;
      try {
        await loaders[key]();
      } catch (e) {
        loaded[key] = false;
        toast(e.message);
      }
    });
  });

  /* ---------- 权限校验 ---------- */
  let me;
  try {
    me = await api("/api/auth/me", { silent401: true });
  } catch (e) {
    me = null;
  }
  if (!me || !me.user) {
    location.href = "auth.html?redirect=admin.html";
    return;
  }
  if (!["support", "finance", "admin"].includes(me.user.role)) {
    $("admin-who").textContent = "当前账号没有后台权限。";
    document.querySelectorAll(".tabs .tab").forEach((t) => (t.disabled = true));
    return;
  }
  $("admin-who").textContent = `当前管理员：${me.user.nickname}（${me.user.role}）`;
  window.CYC.hydrateHeader();
  try {
    await loaders.cases();
    loaded.cases = true;
  } catch (e) {
    toast(e.message);
  }
})();
