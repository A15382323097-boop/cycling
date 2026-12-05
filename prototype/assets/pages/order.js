/* 订单详情：状态、交付、确认收货、取消、支付（全部走接口） */
(async function () {
  "use strict";
  const { api, toast, money, qs, h, ORDER_STATUS, CONDITION, CATEGORY, DELIVERY, fmtTime } = window.CYC;
  const $ = (i) => document.getElementById(i);

  const id = Number(qs("id") || 0);
  if (!id) {
    location.href = "me.html";
    return;
  }

  const EVENT_TEXT = {
    created: "买家已下单",
    paid: "买家已支付",
    delivered: "卖家已交付",
    completed: "交易完成",
    closed: "订单已关闭",
    refunded: "已全额退款",
    partial_refunded: "已部分退款",
    aftersales_opened: "买家发起售后",
    aftersales_escalated: "买家申请平台介入",
    aftersales_rejected: "平台驳回售后",
  };
  const CHANNEL = { mock: "模拟支付", wechat: "微信支付", alipay: "支付宝" };
  const STEP_ORDER = ["pending_payment", "pending_delivery", "pending_receipt", "completed"];

  function kv(k, v, style) {
    return h("div", { class: "kv" }, [h("span", { text: k }), h("b", { style: style || "", text: String(v) })]);
  }

  function render(o) {
    $("order-no").textContent = "Order · " + o.orderNo;

    const label = ORDER_STATUS[o.status] || o.status;
    const statusEl = $("order-status");
    statusEl.textContent = "";
    statusEl.appendChild(document.createTextNode(label.slice(0, 1)));
    statusEl.appendChild(h("span", { text: label.slice(1) }));

    let sub = "";
    if (o.status === "pending_payment") sub = "请尽快完成支付，超时订单会自动关闭并释放库存（截止 " + fmtTime(o.expireAt) + "）";
    else if (o.status === "pending_delivery") sub = "买家已支付，等待卖家交付";
    else if (o.status === "pending_receipt") {
      const left = o.autoConfirmAt ? Math.max(0, Math.ceil((new Date(o.autoConfirmAt) - Date.now()) / 86400000)) : null;
      sub = "卖家已交付，请验货后确认收货" + (left !== null ? " · 剩余 " + left + " 天自动确认" : "");
    } else if (o.status === "completed") sub = "交易完成，货款已进入待结算";
    else if (o.status === "closed") sub = "订单已关闭：" + (o.closeReason || "");
    else if (o.status === "refunded") sub = "已退款：" + (o.closeReason || "");
    else if (o.status === "aftersales") sub = "售后处理中，货款暂不结算";
    $("order-sub").textContent = sub;

    /* ---------- 操作区 ---------- */
    const actions = $("order-actions");
    actions.innerHTML = "";
    const isBuyer = o.viewerRole === "buyer";
    const isSeller = o.viewerRole === "seller";

    actions.appendChild(h("a", { class: "btn btn-sm btn-plain", href: "chat.html", text: isBuyer ? "联系卖家" : "联系买家" }));

    if (o.aftersales) {
      actions.appendChild(h("a", { class: "btn btn-sm btn-plain", href: "aftersales.html?case=" + o.aftersales.id, text: "查看售后" }));
    } else if (isBuyer && ["pending_delivery", "pending_receipt", "completed"].includes(o.status)) {
      actions.appendChild(h("a", { class: "btn btn-sm btn-plain", href: "aftersales.html?order=" + o.id, text: "申请售后" }));
    }

    if (isBuyer && o.status === "pending_payment") {
      const pay = h("button", { class: "btn btn-accent", type: "button", text: "立即支付" });
      pay.addEventListener("click", async () => {
        pay.disabled = true;
        try {
          const p = await api("/api/payments", { body: { orderId: o.id, channel: "wechat" } });
          if (p.mock) {
            await api("/api/payments/" + p.payment.paymentNo + "/mock-confirm", { body: {} });
            toast("模拟支付成功");
            location.reload();
          } else if (p.payment.payUrl) location.href = p.payment.payUrl;
          else toast("请使用渠道扫码支付：" + (p.qrCode || ""));
        } catch (e) {
          toast(e.message);
          pay.disabled = false;
        }
      });
      actions.appendChild(pay);
      const cancel = h("button", { class: "btn btn-sm btn-plain", type: "button", text: "取消订单" });
      cancel.addEventListener("click", async () => {
        try {
          await api("/api/orders/" + o.id + "/cancel", { body: {} });
          toast("订单已取消");
          location.reload();
        } catch (e) {
          toast(e.message);
        }
      });
      actions.appendChild(cancel);
    }

    if (isBuyer && o.status === "pending_receipt") {
      const confirm = h("button", { class: "btn btn-accent", type: "button", text: "确认收货" });
      confirm.addEventListener("click", async () => {
        confirm.disabled = true;
        try {
          await api("/api/orders/" + o.id + "/confirm-receipt", { body: {} });
          toast("已确认收货，交易完成");
          location.reload();
        } catch (e) {
          toast(e.message);
          confirm.disabled = false;
        }
      });
      actions.appendChild(confirm);
    }

    if (isSeller && o.status === "pending_delivery") {
      if (o.deliveryType === "express") {
        const company = h("input", { class: "input", type: "text", placeholder: "物流公司" });
        const no = h("input", { class: "input", type: "text", placeholder: "运单号" });
        const btn = h("button", { class: "btn btn-accent", type: "button", text: "确认发货" });
        btn.addEventListener("click", async () => {
          try {
            await api("/api/orders/" + o.id + "/deliver", { body: { type: "express", logisticsCompany: company.value.trim(), logisticsNo: no.value.trim() } });
            toast("已发货");
            location.reload();
          } catch (e) {
            toast(e.message);
          }
        });
        actions.appendChild(h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;" }, [company, no, btn]));
      } else {
        const btn = h("button", { class: "btn btn-accent", type: "button", text: "标记已当面交付" });
        btn.addEventListener("click", async () => {
          try {
            await api("/api/orders/" + o.id + "/deliver", { body: { type: "meet" } });
            toast("已标记交付，等待买家确认");
            location.reload();
          } catch (e) {
            toast(e.message);
          }
        });
        actions.appendChild(btn);
      }
    }

    /* ---------- 步骤条 ---------- */
    const stepper = $("stepper");
    stepper.innerHTML = "";
    const idx = STEP_ORDER.indexOf(o.status === "aftersales" ? "pending_receipt" : o.status);
    const times = {};
    o.events.forEach((e) => (times[e.type] = e.createdAt));
    [
      ["待付款", times.created],
      ["待交付", times.paid],
      ["待收货", times.delivered],
      ["已完成", times.completed],
    ].forEach(([name, t], i) => {
      const cls = o.status === "closed" || o.status === "refunded" ? (i === 0 ? "st done" : "st") : i < idx ? "st done" : i === idx ? "st cur" : "st";
      stepper.appendChild(h("div", { class: cls }, [h("b", { text: name }), t ? fmtTime(t).slice(5) : "—"]));
    });

    /* ---------- 订单信息 ---------- */
    $("order-created").textContent = fmtTime(o.createdAt);
    const info = $("order-info");
    info.innerHTML = "";
    info.appendChild(kv("订单号", o.orderNo));
    info.appendChild(kv("支付方式", o.payment ? CHANNEL[o.payment.channel] || o.payment.channel : "未支付"));
    info.appendChild(kv("实付金额", "¥" + o.paidAmount));
    info.appendChild(kv("买家备注", o.remark || "无"));

    /* ---------- 商品 ---------- */
    $("order-item-link").href = "item.html?id=" + o.product.id;
    const line = $("order-line");
    line.innerHTML = "";
    line.appendChild(
      h("div", { class: "line-poster" + (o.product.cover ? " has-img" : " bg-sage") }, o.product.cover ? [h("img", { src: o.product.cover, alt: "" })] : ["物"])
    );
    line.appendChild(
      h("div", { class: "info" }, [
        h("b", { style: "font-size:14px;", text: o.product.title }),
        h("div", { class: "muted small", style: "margin-top:2px;", text: [CONDITION[o.product.condition], CATEGORY[o.product.category], o.product.campus].filter(Boolean).join(" · ") }),
      ])
    );
    line.appendChild(
      h("div", { style: "text-align:right;" }, [
        h("div", { class: "price" }, [h("small", { text: "¥" }), money(o.unitPrice)]),
        h("div", { class: "muted small", text: "× " + o.qty }),
      ])
    );

    /* ---------- 交付信息 ---------- */
    $("order-deliv-tag").textContent = DELIVERY[o.deliveryType] || "";
    const deliv = $("order-deliv");
    deliv.innerHTML = "";
    deliv.appendChild(kv("交付方式", o.deliveryType === "express" ? "快递" : "当面交易"));
    if (o.deliveryType === "express") {
      deliv.appendChild(kv("收件信息", o.address || "—"));
      if (o.logistics) deliv.appendChild(kv("物流", o.logistics.company + " " + o.logistics.no));
    } else {
      deliv.appendChild(kv("约定信息", o.remark || "—"));
    }
    deliv.appendChild(kv(isBuyer ? "卖家" : "买家", isBuyer ? o.seller.nickname : o.buyer.nickname));
    deliv.appendChild(kv("交付时间", o.deliveredAt ? fmtTime(o.deliveredAt) : "尚未交付"));

    /* ---------- 时间线 ---------- */
    const tl = $("order-timeline");
    tl.innerHTML = "";
    o.events.forEach((e) => {
      tl.appendChild(h("li", { class: "on" }, [h("b", { text: EVENT_TEXT[e.type] || e.type }), h("time", { text: fmtTime(e.createdAt) })]));
    });
    if (!o.events.length) tl.appendChild(h("li", {}, [h("b", { text: "暂无动态" })]));

    /* ---------- 金额 ---------- */
    const amount = $("order-amount");
    amount.innerHTML = "";
    amount.appendChild(kv("商品金额", "¥" + o.itemAmount));
    amount.appendChild(kv("运费", "¥" + o.shipping));
    amount.appendChild(kv("平台服务费", "卖家承担"));
    amount.appendChild(kv("实付金额", "¥" + o.paidAmount, "color:var(--vermilion);font-size:18px;"));

    $("after-receipt").hidden = o.status !== "completed";
  }

  let o;
  try {
    o = (await api("/api/orders/" + id)).order;
  } catch (e) {
    toast(e.message);
    $("order-status").textContent = "订单不存在";
    return;
  }
  render(o);
  window.CYC.hydrateHeader();
})();
