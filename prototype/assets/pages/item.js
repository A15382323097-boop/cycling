/* 商品详情：全部内容来自 GET /api/products/:id */
(async function () {
  "use strict";
  const { api, toast, money, qs, h, cardEl, CATEGORY, CONDITION, DELIVERY, PRODUCT_STATUS, GLYPH, TINT, fmtTime } = window.CYC;

  const id = Number(qs("id") || 0);
  if (!id) {
    location.href = "index.html";
    return;
  }

  const $ = (i) => document.getElementById(i);
  const main = $("gallery-main");
  const thumbs = $("gallery-thumbs");

  let p;
  try {
    p = (await api("/api/products/" + id)).product;
  } catch (e) {
    toast(e.message);
    $("buy-title").textContent = "商品不存在或已下架";
    return;
  }

  document.title = p.title + " · Cycling";
  $("bc-cat").textContent = CATEGORY[p.category] || "分类";
  $("bc-cat").href = "index.html?category=" + p.category;
  $("bc-title").textContent = p.title;

  /* ---------- 图集 ---------- */
  function showImage(url) {
    main.className = "gallery-main has-img";
    main.innerHTML = "";
    main.appendChild(h("img", { src: url, alt: p.title }));
  }
  function showVideo() {
    main.className = "gallery-main has-img";
    main.innerHTML = "";
    main.appendChild(h("video", { src: p.video, poster: p.poster || "", controls: "", playsinline: "", preload: "metadata" }));
  }
  function showFallback() {
    main.className = "gallery-main " + (TINT[p.category] || "bg-sage");
    main.innerHTML = "";
    main.appendChild(h("span", { class: "glyph", text: GLYPH[p.category] || "物" }));
  }

  const items = (p.images || []).map((u) => ({ type: "img", url: u }));
  if (p.video) items.unshift({ type: "video" });
  thumbs.innerHTML = "";
  if (!items.length) {
    showFallback();
  } else {
    items.forEach((it, i) => {
      const t = h("div", { class: "gthumb" + (i === 0 ? " on" : "") + (it.type === "img" ? " has-img" : " is-video") }, [
        it.type === "img" ? h("img", { src: it.url, alt: "" }) : "视频",
      ]);
      t.addEventListener("click", () => {
        thumbs.querySelectorAll(".gthumb").forEach((x) => x.classList.remove("on"));
        t.classList.add("on");
        if (it.type === "img") showImage(it.url);
        else showVideo();
      });
      thumbs.appendChild(t);
    });
    if (items[0].type === "img") showImage(items[0].url);
    else showVideo();
  }

  /* ---------- 标签 / 标题 / 价格 ---------- */
  const tags = $("buy-tags");
  tags.innerHTML = "";
  tags.appendChild(h("span", { class: "tag", text: CATEGORY[p.category] || "" }));
  if (p.campus) tags.appendChild(h("span", { class: "tag", text: p.campus }));
  tags.appendChild(h("span", { class: "tag tag-moss", text: PRODUCT_STATUS[p.status] || p.status }));

  $("buy-title").textContent = p.title;
  $("buy-subtitle").textContent = [CONDITION[p.condition], DELIVERY[p.delivery]].filter(Boolean).join(" · ");

  const priceEl = $("buy-price");
  priceEl.textContent = "";
  priceEl.appendChild(h("small", { text: "¥" }));
  priceEl.appendChild(document.createTextNode(money(p.price)));
  $("buy-old").textContent = p.origPrice ? "原价 ¥" + money(p.origPrice) : "";

  const sub = $("buy-sub");
  sub.innerHTML = "";
  sub.appendChild(h("span", { text: "成色：" + (CONDITION[p.condition] || "未填") }));
  const meet = p.delivery !== "express" && p.meetPlace ? "（" + p.meetPlace + "）" : "";
  const ship = p.delivery !== "meet" && Number(p.shipping) > 0 ? "，运费 ¥" + money(p.shipping) : "";
  sub.appendChild(h("span", { text: "交付：" + (DELIVERY[p.delivery] || "") + meet + ship }));
  sub.appendChild(h("span", { text: "保障：站内担保交易流程，确认收货后结算" }));

  /* ---------- 卖家 ---------- */
  const box = $("seller-box");
  box.innerHTML = "";
  box.appendChild(h("div", { class: "seller-avatar", text: (p.seller.nickname || "?").slice(0, 1) }));
  box.appendChild(
    h("div", { class: "seller-info" }, [
      h("b", { text: p.seller.nickname }),
      h("div", { class: "muted", text: "信用 " + p.seller.creditScore + " 分 · 已成交 " + (p.seller.soldCount || 0) + " 笔" }),
    ])
  );

  /* ---------- 规格表 ---------- */
  const rows = [
    ["成色", CONDITION[p.condition] || "未填"],
    ["分类", CATEGORY[p.category] || ""],
    ["校区", p.campus || "未填"],
    ["交付方式", DELIVERY[p.delivery] || ""],
    ["约见地点", p.meetPlace || "—"],
    ["库存", p.stock + " 件"],
    ["浏览", p.views + " 次"],
    ["发布时间", fmtTime(p.createdAt)],
  ];
  const table = $("spec-table");
  table.innerHTML = "";
  rows.forEach(([k, v]) => table.appendChild(h("tr", {}, [h("td", { text: k }), h("td", { text: String(v) })])));

  $("desc-text").textContent = p.description || "卖家没有填写描述。";

  /* ---------- 操作 ---------- */
  const buy = $("buy-now");
  if (p.status === "on_sale") {
    buy.href = "checkout.html?id=" + p.id;
    buy.textContent = "立即购买 · 站内担保";
  } else {
    buy.removeAttribute("href");
    buy.textContent = p.status === "locked" ? "已被他人锁定" : "已售出";
    buy.classList.add("btn-disabled");
  }

  $("chat-btn").addEventListener("click", async () => {
    try {
      const r = await api("/api/conversations", { body: { productId: p.id } });
      location.href = "chat.html?c=" + r.conversation.id;
    } catch (e) {
      toast(e.message);
    }
  });

  /* ---------- 相似推荐（同分类不足时补全站商品） ---------- */
  try {
    const grid = $("related-grid");
    let items = (await api("/api/products?pageSize=8&category=" + p.category)).items.filter((x) => x.id !== p.id);
    if (items.length < 4) {
      const more = (await api("/api/products?pageSize=12")).items.filter((x) => x.id !== p.id && !items.some((y) => y.id === x.id));
      items = items.concat(more);
    }
    grid.innerHTML = "";
    items.slice(0, 4).forEach((x) => grid.appendChild(cardEl(x)));
    if (!items.length) grid.closest(".section")?.setAttribute("hidden", "");
  } catch (e) {
    /* 推荐失败不影响详情 */
  }

  window.CYC.hydrateHeader();
})();
