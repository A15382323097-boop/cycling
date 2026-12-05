/* 确认订单：真实下单（锁库存）+ 支付（当前为模拟支付，预留微信/支付宝通道） */
(async function () {
  "use strict";
  const { api, toast, money, qs, h, CONDITION, DELIVERY } = window.CYC;
  const $ = (i) => document.getElementById(i);

  const pid = Number(qs("id") || 0);
  if (!pid) {
    location.href = "index.html";
    return;
  }

  let p, me;
  try {
    const [pr, mr] = await Promise.all([api("/api/products/" + pid), api("/api/auth/me", { silent401: true })]);
    p = pr.product;
    me = mr;
  } catch (e) {
    toast(e.message);
    return;
  }
  if (!me || !me.user) {
    location.href = "auth.html?redirect=" + encodeURIComponent(location.pathname + location.search);
    return;
  }

  const state = {
    qty: 1,
    deliveryType: p.delivery === "express" ? "express" : "meet",
    shipping: 0,
  };

  $("bc-item").textContent = p.title;
  $("bc-item").href = "item.html?id=" + p.id;

  /* ---------- 交付方式 ---------- */
  const opts = [];
  if (p.delivery === "meet" || p.delivery === "both") {
    opts.push({ type: "meet", title: "当面交易 · 免费", desc: p.meetPlace ? "约定地点：" + p.meetPlace : "与卖家约定地点", ship: 0 });
  }
  if (p.delivery === "express" || p.delivery === "both") {
    opts.push({ type: "express", title: "快递 · ¥" + money(p.shipping), desc: "卖家发货后填写物流单号", ship: Number(p.shipping) || 0 });
  }
  const box = $("deliv-options");
  box.innerHTML = "";
  opts.forEach((o) => {
    const el = h("div", { class: "deliv" + (o.type === state.deliveryType ? " on" : ""), "data-ship": o.ship }, [
      h("span", { class: "radio" }),
      h("div", {}, [h("b", { style: "font-size:13px;", text: o.title }), h("div", { class: "muted small", style: "margin-top:2px;", text: o.desc })]),
    ]);
    el.addEventListener("click", () => {
      box.querySelectorAll(".deliv").forEach((x) => x.classList.remove("on"));
      el.classList.add("on");
      state.deliveryType = o.type;
      state.shipping = o.ship;
      render();
    });
    box.appendChild(el);
  });
  state.shipping = (opts.find((o) => o.type === state.deliveryType) || { ship: 0 }).ship;

  /* ---------- 商品清单 ---------- */
  const line = $("line-item");
  line.innerHTML = "";
  const poster = h("div", { class: "line-poster" + (p.cover ? " has-img" : " bg-sage") }, p.cover ? [h("img", { src: p.cover, alt: "" })] : ["物"]);
  const qtyBox = h("div", { class: "qty" }, [
    h("button", { type: "button", id: "qty-minus", "aria-label": "减少数量", text: "−" }),
    h("span", { id: "qty-value", text: "1" }),
    h("button", { type: "button", id: "qty-plus", "aria-label": "增加数量", text: "＋" }),
  ]);
  line.appendChild(poster);
  line.appendChild(
    h("div", { class: "info" }, [
      h("b", { style: "font-size:14px;", text: p.title }),
      h("div", { class: "muted small", style: "margin-top:2px;", text: [CONDITION[p.condition], p.campus, "卖家 " + p.seller.nickname].filter(Boolean).join(" · ") }),
      qtyBox,
    ])
  );
  line.appendChild(
    h("div", { style: "text-align:right;" }, [
      h("div", { class: "price" }, [h("small", { text: "¥" }), money(p.price)]),
      h("div", { class: "muted small", text: "库存 " + p.stock + " 件" }),
    ])
  );

  $("qty-minus").addEventListener("click", () => {
    state.qty = Math.max(1, state.qty - 1);
    render();
  });
  $("qty-plus").addEventListener("click", () => {
    if (state.qty >= p.stock) return toast("最多可购买 " + p.stock + " 件");
    state.qty += 1;
    render();
  });

  function render() {
    const sub = Number(p.price) * state.qty;
    document.querySelectorAll("[data-subtotal]").forEach((el) => (el.textContent = "¥" + sub.toFixed(2)));
    document.querySelectorAll("[data-total]").forEach((el) => (el.textContent = "¥" + (sub + state.shipping).toFixed(2)));
    $("ship-row").style.display = state.shipping > 0 ? "flex" : "none";
    $("ship-amount").textContent = "¥" + state.shipping.toFixed(2);
    $("addr-field").style.display = state.deliveryType === "express" ? "" : "none";
    $("line-count").textContent = "共 " + state.qty + " 件";
    $("qty-value").textContent = String(state.qty);
    $("deliv-tag").textContent = DELIVERY[state.deliveryType] || "";
  }
  render();

  /* ---------- 支付弹窗 ---------- */
  const mask = $("pay-mask");
  $("pay-btn").addEventListener("click", () => {
    if (p.status !== "on_sale") return toast("商品已售出或已下架");
    if (state.deliveryType === "express" && !$("address").value.trim()) return toast("请填写收件信息");
    mask.classList.add("show");
  });
  $("pay-cancel").addEventListener("click", () => mask.classList.remove("show"));
  mask.addEventListener("click", (e) => {
    if (e.target === mask) mask.classList.remove("show");
  });
  document.querySelectorAll(".pay-method").forEach((m) => {
    m.addEventListener("click", () => {
      document.querySelectorAll(".pay-method").forEach((x) => x.classList.remove("on"));
      m.classList.add("on");
    });
  });

  $("pay-confirm").addEventListener("click", async () => {
    const btn = $("pay-confirm");
    btn.disabled = true;
    btn.textContent = "处理中…";
    try {
      const o = await api("/api/orders", {
        body: {
          productId: p.id,
          qty: state.qty,
          deliveryType: state.deliveryType,
          address: $("address").value.trim() || null,
          remark: $("remark").value.trim(),
        },
      });
      const channel = document.querySelector(".pay-method.on")?.dataset.channel || "wechat";
      const pay = await api("/api/payments", { body: { orderId: o.order.id, channel } });

      if (pay.mock) {
        await api("/api/payments/" + pay.payment.paymentNo + "/mock-confirm", { body: {} });
        toast("模拟支付成功，订单已进入待交付");
        setTimeout(() => (location.href = "order.html?id=" + o.order.id), 700);
        return;
      }
      if (pay.payment.payUrl) {
        location.href = pay.payment.payUrl;
        return;
      }
      if (pay.qrCode) {
        $("pay-qr").style.display = "block";
        $("pay-qr").textContent = "请使用微信扫码支付：" + pay.qrCode;
        const timer = setInterval(async () => {
          try {
            const s = await api("/api/payments/" + pay.payment.paymentNo);
            if (s.payment.status === "succeeded") {
              clearInterval(timer);
              location.href = "order.html?id=" + o.order.id;
            }
          } catch (e) {
            /* 轮询失败忽略 */
          }
        }, 2000);
        btn.disabled = false;
        btn.textContent = "确认支付";
        return;
      }
      location.href = "order.html?id=" + o.order.id;
    } catch (e) {
      toast(e.message);
      btn.disabled = false;
      btn.textContent = "确认支付";
    }
  });

  window.CYC.hydrateHeader();
})();
