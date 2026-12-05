/* 我的：个人资料、我的商品、我买/我卖的订单、我的售后（全部来自接口） */
(async function () {
  "use strict";
  const { api, toast, money, h, ORDER_STATUS, PRODUCT_STATUS, CASE_STATUS, CONDITION, fmtTime } = window.CYC;
  const $ = (i) => document.getElementById(i);

  document.querySelectorAll(".tab[data-tab]").forEach((t) => {
    t.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach((x) => x.classList.remove("on"));
      document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("on"));
      t.classList.add("on");
      $("panel-" + t.dataset.tab)?.classList.add("on");
    });
  });

  function poster(url, glyph) {
    return h("div", { class: "list-poster" + (url ? " has-img" : " bg-sage") }, url ? [h("img", { src: url, alt: "" })] : [glyph || "物"]);
  }

  let me;
  try {
    me = await api("/api/me/profile");
  } catch (e) {
    if (e.status !== 401) toast(e.message);
    return;
  }

  /* ---------- 资料头 ---------- */
  $("me-avatar").textContent = (me.user.nickname || "我").slice(0, 1);
  $("me-name").textContent = me.user.nickname;
  $("me-role").textContent = me.user.role === "admin" ? "管理员" : me.user.role === "user" ? "注册用户" : me.user.role;
  $("me-sub").textContent = [me.user.campus, "信用 " + me.user.creditScore + " 分", "加入于 " + fmtTime(me.user.createdAt).slice(0, 10)]
    .filter(Boolean)
    .join(" · ");
  $("me-credit").textContent = me.user.creditScore;
  $("acc-email").textContent = me.user.email;
  $("acc-nickname").value = me.user.nickname || "";
  $("acc-phone").value = me.user.phone || "";
  $("acc-campus").value = me.user.campus || "";

  /* ---------- 我的商品 ---------- */
  const items = (await api("/api/me/products")).items;
  const onSale = items.filter((p) => p.status === "on_sale").length;
  const locked = items.filter((p) => p.status === "locked").length;
  const sold = items.filter((p) => p.status === "sold").length;
  $("me-count-items").textContent = onSale + locked;
  $("me-count-sold").textContent = sold;
  $("items-summary").textContent = `共 ${items.length} 件商品 · 在售 ${onSale} 件 · 交易中 ${locked} 件 · 已售出 ${sold} 件`;

  const list = $("items-list");
  list.innerHTML = "";
  if (!items.length) {
    list.appendChild(h("div", { class: "empty-state", text: "还没有发布过商品。" }));
  }
  items.forEach((p) => {
    const actions = h("div", { class: "list-actions" });
    if (p.status === "on_sale") {
      const off = h("button", { class: "btn btn-sm btn-plain", type: "button", text: "下架" });
      off.addEventListener("click", async () => {
        try {
          await api("/api/products/" + p.id + "/off-shelf", { body: {} });
          toast("已下架");
          location.reload();
        } catch (e) {
          toast(e.message);
        }
      });
      actions.appendChild(off);
    } else if (p.status === "off_shelf") {
      const on = h("button", { class: "btn btn-sm btn-plain", type: "button", text: "重新上架" });
      on.addEventListener("click", async () => {
        try {
          await api("/api/products/" + p.id + "/on-shelf", { body: {} });
          toast("已重新上架");
          location.reload();
        } catch (e) {
          toast(e.message);
        }
      });
      actions.appendChild(on);
    }
    actions.appendChild(h("a", { class: "btn btn-sm btn-plain", href: "item.html?id=" + p.id, text: "查看详情" }));

    list.appendChild(
      h("div", { class: "list-row" }, [
        poster(p.cover, "物"),
        h("div", { class: "list-main" }, [
          h("b", { text: p.title }),
          h("div", { class: "muted", text: ["¥" + money(p.price), CONDITION[p.condition], p.campus, fmtTime(p.createdAt).slice(0, 10) + " 发布"].filter(Boolean).join(" · ") }),
        ]),
        h("span", { class: "tag" + (p.status === "on_sale" ? " tag-moss" : p.status === "locked" ? " tag-red" : ""), text: PRODUCT_STATUS[p.status] || p.status }),
        actions,
      ])
    );
  });

  /* ---------- 我的订单 ---------- */
  async function loadOrders(role) {
    const box = $("orders-list");
    box.innerHTML = "";
    try {
      const rows = (await api("/api/me/orders?role=" + role)).items;
      if (!rows.length) {
        box.appendChild(h("div", { class: "empty-state", text: role === "buyer" ? "还没有买过东西。" : "还没有卖出去过商品。" }));
        return;
      }
      rows.forEach((o) => {
        box.appendChild(
          h("a", { class: "list-row", href: "order.html?id=" + o.id }, [
            poster(o.product.cover, "物"),
            h("div", { class: "list-main" }, [
              h("b", { text: o.product.title }),
              h("div", { class: "muted", text: `订单 ${o.orderNo} · 实付 ¥${o.paidAmount} · ${fmtTime(o.createdAt)}` }),
            ]),
            h("span", { class: "tag" + (o.status === "completed" ? " tag-moss" : o.status === "closed" ? "" : " tag-red"), text: ORDER_STATUS[o.status] || o.status }),
            h("div", { class: "list-actions" }, [h("span", { class: "muted small", text: "查看详情 →" })]),
          ])
        );
      });
    } catch (e) {
      toast(e.message);
    }
  }
  document.querySelectorAll("[data-role]").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("[data-role]").forEach((c) => c.classList.remove("on"));
      chip.classList.add("on");
      loadOrders(chip.dataset.role);
    });
  });
  loadOrders("buyer");

  /* ---------- 我的售后 ---------- */
  try {
    const cases = (await api("/api/me/aftersales")).items;
    const box = $("cases-list");
    box.innerHTML = "";
    if (!cases.length) box.appendChild(h("div", { class: "empty-state", text: "没有售后记录。" }));
    cases.forEach((c) => {
      box.appendChild(
        h("a", { class: "list-row", href: "aftersales.html?case=" + c.id }, [
          poster(c.order ? c.order.cover : null, "物"),
          h("div", { class: "list-main" }, [
            h("b", { text: "售后 · " + c.reason }),
            h("div", { class: "muted", text: `关联订单 ${c.orderNo || ""} · 期望 ¥${c.expectAmount}` }),
          ]),
          h("span", { class: "tag tag-red", text: CASE_STATUS[c.status] || c.status }),
          h("div", { class: "list-actions" }, [h("span", { class: "muted small", text: "查看 →" })]),
        ])
      );
    });
  } catch (e) {
    toast(e.message);
  }

  /* ---------- 账号资料 ---------- */
  $("acc-save").addEventListener("click", async () => {
    try {
      await api("/api/me/profile", {
        method: "PUT",
        body: { nickname: $("acc-nickname").value.trim(), phone: $("acc-phone").value.trim(), campus: $("acc-campus").value.trim() },
      });
      toast("资料已保存");
      setTimeout(() => location.reload(), 500);
    } catch (e) {
      toast(e.message);
    }
  });
  $("acc-logout").addEventListener("click", async () => {
    try {
      await api("/api/auth/logout", { body: {} });
    } catch (e) {
      /* 忽略 */
    }
    location.href = "index.html";
  });

  window.CYC.hydrateHeader();
})();
