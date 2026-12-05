/* Cycling 前端数据层：所有页面通过它访问后端接口（真实数据，无本地假数据） */
(function () {
  "use strict";

  const CATEGORY = { books: "教材书籍", exams: "考研资料", digital: "数码电子", life: "生活用品", transport: "代步工具", other: "其他" };
  const CONDITION = { new: "全新", almost_new: "几乎全新", light_use: "轻微使用痕迹", heavy_use: "明显使用痕迹" };
  const DELIVERY = { meet: "当面交易", express: "快递", both: "面交 / 快递" };
  const ORDER_STATUS = {
    pending_payment: "待付款",
    pending_delivery: "待交付",
    pending_receipt: "待收货",
    completed: "已完成",
    closed: "已关闭",
    refunded: "已退款",
    aftersales: "售后中",
  };
  const PRODUCT_STATUS = { on_sale: "在售", locked: "已锁定", sold: "已售出", draft: "草稿", off_shelf: "已下架" };
  const CASE_STATUS = {
    pending_seller: "待卖家响应",
    negotiating: "协商中",
    pending_arbitration: "待平台仲裁",
    resolved: "已解决",
    adjudicated: "已裁决",
  };
  const GLYPH = { books: "书", exams: "研", digital: "数", life: "物", transport: "车", other: "杂" };
  const TINT = { books: "bg-sage", exams: "bg-clay", digital: "bg-stone", life: "bg-blush", transport: "bg-slate", other: "bg-mustard" };

  /** 统一请求：自动带 Cookie 与 CSRF 头；401 时跳登录页 */
  async function api(path, opts) {
    const o = opts || {};
    const headers = { "X-Requested-With": "XMLHttpRequest" };
    let body = o.body;
    if (body && !(body instanceof FormData)) {
      headers["Content-Type"] = "application/json";
      body = JSON.stringify(body);
    }
    const res = await fetch(path, {
      method: o.method || (body ? "POST" : "GET"),
      headers,
      body,
      credentials: "same-origin",
    });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch (e) {
      data = null;
    }
    if (!res.ok) {
      const err = new Error((data && data.error && data.error.message) || "请求失败（" + res.status + "）");
      err.status = res.status;
      err.code = data && data.error && data.error.code;
      err.data = data;
      if (res.status === 401 && !o.silent401) {
        location.href = "auth.html?redirect=" + encodeURIComponent(location.pathname + location.search);
      }
      throw err;
    }
    return data;
  }

  function toast(msg) {
    if (window.cycToast) window.cycToast(msg);
  }

  /** 金额展示：整数不带小数，其余两位 */
  function money(v) {
    const n = Number(v || 0);
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  }

  function fmtTime(iso) {
    if (!iso) return "";
    const d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
  }

  function qs(name) {
    return new URLSearchParams(location.search).get(name);
  }

  /** 安全建节点：文本一律走 textContent，避免 XSS */
  function h(tag, attrs, children) {
    const el = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        const v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") el.className = v;
        else if (k === "text") el.textContent = v;
        else el.setAttribute(k, v);
      });
    }
    const list = Array.isArray(children) ? children : children ? [children] : [];
    list.forEach((c) => {
      if (c === null || c === undefined || c === false) return;
      el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    });
    return el;
  }

  /** 商品卡片（首页列表与详情页推荐共用） */
  function cardEl(p) {
    const locked = p.status !== "on_sale";
    const thumb = h("div", { class: "thumb " + (p.cover ? "has-img" : TINT[p.category] || "bg-sage") }, [
      p.cover ? h("img", { src: p.cover, alt: p.title, loading: "lazy" }) : h("span", { class: "glyph", text: GLYPH[p.category] || "物" }),
      h("span", { class: "stamp", text: locked ? "已锁定" : CONDITION[p.condition] || "" }),
    ]);
    const priceBox = h("div", {}, [
      h("span", { class: "price" }, [h("small", { text: "¥" }), money(p.price)]),
      p.origPrice ? h("span", { class: "price-old", text: "¥" + money(p.origPrice) }) : null,
    ]);
    const tagText = p.delivery === "meet" ? "面交" : p.delivery === "express" ? "快递" : "面交/快递";
    return h("a", { class: "card", href: "item.html?id=" + p.id, "data-cat": p.category, "data-title": p.title, "data-price": p.price }, [
      thumb,
      h("div", { class: "card-body" }, [
        h("div", { class: "card-title", text: p.title }),
        h("div", { class: "card-meta" }, [
          h("span", { text: CONDITION[p.condition] || "" }),
          h("span", { text: "·" }),
          h("span", { text: p.campus || "未填校区" }),
        ]),
        h("div", { class: "card-price-row" }, [priceBox, h("span", { class: "tag" + (p.delivery === "meet" ? " tag-moss" : ""), text: tagText })]),
        h("div", { class: "card-seller" }, [
          h("span", { class: "mini-avatar", text: (p.seller.nickname || "?").slice(0, 1) }),
          p.seller.nickname + " · 信用 " + p.seller.creditScore,
        ]),
      ]),
    ]);
  }

  /** 页头水合：头像、未读数、未登录时换成登录入口 */
  async function hydrateHeader() {
    const chip = document.querySelector(".avatar-chip");
    const badge = document.querySelector(".main-nav .nav-badge");
    let me = null;
    try {
      me = await api("/api/auth/me", { silent401: true });
    } catch (e) {
      me = null;
    }
    if (me && me.user) {
      if (chip) {
        chip.textContent = (me.user.nickname || "我").slice(0, 1);
        chip.setAttribute("title", me.user.nickname);
      }
      if (badge) {
        const n = me.unread || 0;
        badge.textContent = n > 99 ? "99+" : String(n);
        badge.style.display = n > 0 ? "" : "none";
      }
    } else {
      if (chip) {
        chip.textContent = "登录";
        chip.setAttribute("href", "auth.html");
        chip.setAttribute("title", "登录 / 注册");
        chip.classList.add("avatar-chip--guest");
      }
      if (badge) badge.style.display = "none";
    }
    return me;
  }

  window.CYC = {
    api,
    toast,
    money,
    fmtTime,
    qs,
    h,
    cardEl,
    hydrateHeader,
    CATEGORY,
    CONDITION,
    DELIVERY,
    ORDER_STATUS,
    PRODUCT_STATUS,
    CASE_STATUS,
    GLYPH,
    TINT,
  };
})();
