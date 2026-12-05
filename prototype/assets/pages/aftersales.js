/* 售后：新建申请（?order=ID）与处理（?case=ID），状态由服务端驱动 */
(async function () {
  "use strict";
  const { api, toast, money, qs, h, CASE_STATUS, ORDER_STATUS, fmtTime } = window.CYC;
  const $ = (i) => document.getElementById(i);

  const orderId = Number(qs("order") || 0);
  const caseId = Number(qs("case") || 0);
  if (!orderId && !caseId) {
    location.href = "me.html";
    return;
  }

  function kv(k, v) {
    return h("div", { class: "kv" }, [h("span", { text: k }), h("b", { text: String(v) })]);
  }

  function renderOrderSide(o) {
    $("as-order-link").href = "order.html?id=" + o.id;
    const box = $("as-order");
    box.innerHTML = "";
    box.appendChild(
      h("div", { class: "line-item", style: "gap:12px;" }, [
        h("div", { class: "line-poster" + (o.product.cover ? " has-img" : " bg-sage"), style: "width:58px;height:68px;font-size:24px;" }, o.product.cover ? [h("img", { src: o.product.cover, alt: "" })] : ["物"]),
        h("div", { class: "info" }, [
          h("b", { style: "font-size:13px;", text: o.product.title }),
          h("div", { class: "muted small", style: "margin-top:2px;", text: "卖家 " + o.seller.nickname + (o.product.campus ? " · " + o.product.campus : "") }),
        ]),
      ])
    );
    box.appendChild(kv("订单金额", "¥" + o.paidAmount));
    box.appendChild(kv("当前状态", ORDER_STATUS[o.status] || o.status));

    const notes = $("as-refund-notes");
    notes.innerHTML = "";
    [
      "退款金额不超过订单实付金额 ¥" + o.paidAmount + "。",
      "部分退款后，剩余金额正常结算给卖家。",
      "退款默认原路退回支付账户（当前为模拟支付）。",
    ].forEach((t) => notes.appendChild(h("li", { text: t })));
  }

  function renderTimeline(c) {
    const tl = $("as-timeline");
    tl.innerHTML = "";
    const steps = [
      { key: "submit", title: "买家提交售后申请", desc: fmtTime(c.createdAt), on: true },
      { key: "seller", title: "卖家响应 / 双方协商", desc: c.sellerReply ? "卖家：" + c.sellerReply : "48 小时内响应，超时可申请平台介入", on: ["negotiating", "pending_arbitration", "resolved", "adjudicated"].includes(c.status) },
      { key: "arbitration", title: "平台裁决", desc: c.resultNote || "平台在 48 小时内给出退款、部分退款或驳回结论", on: ["pending_arbitration", "adjudicated"].includes(c.status) },
      { key: "refund", title: "退款执行", desc: c.resultAmount ? "退款 ¥" + c.resultAmount : "原路退回", on: ["resolved", "adjudicated"].includes(c.status) && !!c.resultAmount },
    ];
    steps.forEach((s) => tl.appendChild(h("li", { class: s.on ? "on" : "", id: "as-step-" + s.key }, [h("b", { text: s.title }), h("time", { text: s.desc })])));

    let note = "";
    if (c.status === "pending_seller") note = "已提交，等待卖家在 48 小时内响应。";
    else if (c.status === "negotiating") note = c.sellerOffer ? "卖家提出退款 ¥" + c.sellerOffer + "，你可以接受或申请平台介入。" : "双方协商中，协商不成可申请平台介入。";
    else if (c.status === "pending_arbitration") note = "已申请平台介入，客服将在 48 小时内裁决。";
    else if (c.status === "resolved") note = "双方已达成一致" + (c.resultAmount ? "，退款 ¥" + c.resultAmount : "") + "。";
    else if (c.status === "adjudicated") note = "平台裁决：" + (c.resultNote || "") + (c.resultAmount ? "，退款 ¥" + c.resultAmount : "") + "。";
    $("as-timeline-note").textContent = note;
  }

  function renderEvidence(c) {
    const grid = $("as-evidence");
    grid.innerHTML = "";
    c.evidence.forEach((e) => {
      const cell = h("div", { class: "evidence has-img" }, [h("img", { src: e.url, alt: "举证材料" })]);
      grid.appendChild(cell);
    });
    if (["pending_seller", "negotiating", "pending_arbitration"].includes(c.status)) {
      const add = h("div", { class: "evidence", text: "＋ 上传凭证" });
      add.addEventListener("click", () => $("as-file").click());
      grid.appendChild(add);
    }
  }

  function renderCase(c) {
    $("as-form-panel").hidden = true;
    $("as-detail-panel").hidden = false;
    $("as-evidence-panel").hidden = false;
    $("as-no").textContent = "After-sales · " + c.caseNo;
    $("as-title").textContent = "售后详情";
    $("as-sub").textContent = "关联订单 " + (c.orderNo || "") + " · " + (c.order ? c.order.title : "") + " · 实付 ¥" + (c.order ? c.order.paidAmount : "");
    $("as-status").textContent = CASE_STATUS[c.status] || c.status;
    $("as-created").textContent = fmtTime(c.createdAt);

    const d = $("as-detail");
    d.innerHTML = "";
    d.appendChild(kv("问题", c.reason));
    if (c.description) d.appendChild(kv("说明", c.description));
    d.appendChild(kv("期望处理", c.expectType === "full_refund" ? "全额退款" : c.expectType === "exchange" ? "换货 / 补发" : "部分退款"));
    d.appendChild(kv("期望金额", "¥" + c.expectAmount));
    if (c.sellerReply) d.appendChild(kv("卖家回复", c.sellerReply));
    if (c.sellerOffer) d.appendChild(kv("卖家方案", "退款 ¥" + c.sellerOffer));
    if (c.resultAmount) d.appendChild(kv("裁决结果", "退款 ¥" + c.resultAmount));
    if (c.resultNote) d.appendChild(kv("结论", c.resultNote));

    const open = ["pending_seller", "negotiating"].includes(c.status);
    if (c.viewerRole === "buyer") {
      if (c.status === "negotiating" && c.sellerOffer) {
        const accept = h("button", { class: "btn btn-accent", type: "button", text: "接受卖家方案（退款 ¥" + c.sellerOffer + "）" });
        accept.addEventListener("click", async () => {
          try {
            await api("/api/aftersales/" + c.id + "/buyer-accept", { body: {} });
            toast("已接受方案");
            location.reload();
          } catch (e) {
            toast(e.message);
          }
        });
        d.appendChild(accept);
      }
      if (open) {
        const esc = h("button", { class: "btn btn-plain", type: "button", style: "margin-left:10px;", text: "申请平台介入" });
        esc.addEventListener("click", async () => {
          try {
            await api("/api/aftersales/" + c.id + "/escalate", { body: {} });
            toast("已申请平台介入");
            location.reload();
          } catch (e) {
            toast(e.message);
          }
        });
        d.appendChild(esc);
      }
    }

    if (c.viewerRole === "seller" && open) {
      const reply = h("input", { class: "input", type: "text", placeholder: "回复买家" });
      const amount = h("input", { class: "input", type: "number", min: "0", step: "0.01", placeholder: "退款金额" });
      const accept = h("button", { class: "btn btn-accent", type: "button", text: "同意退款" });
      const reject = h("button", { class: "btn btn-plain", type: "button", text: "拒绝并给方案" });
      accept.addEventListener("click", async () => {
        try {
          await api("/api/aftersales/" + c.id + "/seller-reply", { body: { accept: true, reply: reply.value.trim(), amount: amount.value } });
          toast("已同意退款");
          location.reload();
        } catch (e) {
          toast(e.message);
        }
      });
      reject.addEventListener("click", async () => {
        try {
          await api("/api/aftersales/" + c.id + "/seller-reply", { body: { accept: false, reply: reply.value.trim(), offerAmount: amount.value } });
          toast("已回复买家");
          location.reload();
        } catch (e) {
          toast(e.message);
        }
      });
      d.appendChild(h("div", { style: "display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;" }, [reply, amount, accept, reject]));
    }

    renderTimeline(c);
    renderEvidence(c);
    if (c.order) renderOrderSide({ id: c.orderId, product: { title: c.order.title, cover: c.order.cover }, seller: { nickname: "" }, paidAmount: c.order.paidAmount, status: c.order.status });
  }

  /* ---------- 举证上传 ---------- */
  $("as-file").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f || !caseId) return;
    const fd = new FormData();
    fd.append("file", f);
    try {
      const r = await api("/api/aftersales/" + caseId + "/evidence", { body: fd });
      toast("举证材料已上传");
      renderCase(r.case);
    } catch (err) {
      toast(err.message);
    }
  });

  /* ---------- 新建申请 ---------- */
  let reason = "商品与描述不符";
  document.querySelectorAll("#as-reasons .reason").forEach((b) => {
    b.addEventListener("click", () => {
      document.querySelectorAll("#as-reasons .reason").forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      reason = b.dataset.reason;
    });
  });

  $("as-submit").addEventListener("click", async () => {
    const btn = $("as-submit");
    btn.disabled = true;
    try {
      const r = await api("/api/aftersales", {
        body: {
          orderId,
          reason,
          expectType: $("as-expect").value,
          expectAmount: $("as-amount").value || 0,
          description: $("as-desc").value.trim(),
        },
      });
      toast("售后申请已提交");
      location.href = "aftersales.html?case=" + r.case.id;
    } catch (e) {
      toast(e.message);
      btn.disabled = false;
    }
  });

  /* ---------- 初始化 ---------- */
  try {
    if (caseId) {
      const c = (await api("/api/aftersales/" + caseId)).case;
      renderCase(c);
    } else {
      const o = (await api("/api/orders/" + orderId)).order;
      $("as-sub").textContent = "关联订单 " + o.orderNo + " · " + o.product.title + " · 实付 ¥" + o.paidAmount;
      $("as-status").textContent = "待提交";
      $("as-amount").max = o.paidAmount;
      $("as-timeline-note").textContent = "尚未提交。提交后卖家需在 48 小时内响应；协商不成可申请平台介入。";
      $("as-timeline").innerHTML = "";
      [
        ["买家提交售后申请", "等待提交"],
        ["卖家响应 / 双方协商", "48 小时内响应"],
        ["平台裁决", "平台在 48 小时内给出结论"],
        ["退款执行", "原路退回"],
      ].forEach(([t, d]) => $("as-timeline").appendChild(h("li", {}, [h("b", { text: t }), h("time", { text: d })])));
      renderOrderSide(o);
    }
  } catch (e) {
    toast(e.message);
  }
  window.CYC.hydrateHeader();
})();
