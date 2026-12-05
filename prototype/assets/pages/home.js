/* 首页：实拍卡片轨道 + 商品列表（分类 / 搜索 / 校区 / 排序 / 分页），数据全部来自接口 */
(function () {
  "use strict";
  const { api, toast, money, h, cardEl, CONDITION } = window.CYC;

  const grid = document.getElementById("product-grid");
  const empty = document.getElementById("empty-state");
  const search = document.getElementById("search-input");
  const sortSel = document.getElementById("sort-select");
  const campusSel = document.getElementById("campus-select");
  const moreBtn = document.getElementById("load-more");

  const state = { category: "all", q: "", sort: "latest", campus: "", page: 1, pageSize: 12, total: 0 };
  const SORT_MAP = { latest: "latest", "price-asc": "price_asc", "price-desc": "price_desc" };

  async function load(append) {
    if (!grid) return;
    const params = new URLSearchParams();
    if (state.category !== "all") params.set("category", state.category);
    if (state.q) params.set("q", state.q);
    if (state.campus) params.set("campus", state.campus);
    params.set("sort", SORT_MAP[state.sort] || "latest");
    params.set("page", String(state.page));
    params.set("pageSize", String(state.pageSize));
    try {
      const data = await api("/api/products?" + params.toString());
      state.total = data.total;
      if (!append) grid.innerHTML = "";
      data.items.forEach((p) => grid.appendChild(cardEl(p)));
      if (empty) empty.style.display = data.total === 0 ? "block" : "none";
      if (moreBtn) moreBtn.hidden = state.page * state.pageSize >= data.total;
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------- 筛选 / 搜索 / 排序 ---------- */
  document.querySelectorAll("[data-cat]").forEach((chip) => {
    chip.addEventListener("click", () => {
      document.querySelectorAll("[data-cat]").forEach((c) => c.classList.remove("on"));
      chip.classList.add("on");
      state.category = chip.dataset.cat;
      state.page = 1;
      load(false);
    });
  });

  let timer = 0;
  const debounced = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      state.q = search ? search.value.trim() : "";
      state.page = 1;
      load(false);
    }, 250);
  };
  if (search) search.addEventListener("input", debounced);

  const goMarket = () => document.getElementById("market")?.scrollIntoView({ behavior: "smooth" });
  document.getElementById("search-btn")?.addEventListener("click", (e) => {
    e.preventDefault();
    state.q = search ? search.value.trim() : "";
    state.page = 1;
    load(false);
    goMarket();
  });
  document.querySelectorAll("[data-hot]").forEach((a) => {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      if (search) search.value = a.dataset.hot;
      state.q = a.dataset.hot;
      state.page = 1;
      load(false);
      goMarket();
    });
  });
  if (sortSel) {
    sortSel.addEventListener("change", () => {
      state.sort = sortSel.value;
      state.page = 1;
      load(false);
      toast("已按" + sortSel.options[sortSel.selectedIndex].text + "排序");
    });
  }
  if (campusSel) {
    campusSel.addEventListener("change", () => {
      state.campus = campusSel.value;
      state.page = 1;
      load(false);
    });
  }
  if (moreBtn) {
    moreBtn.addEventListener("click", () => {
      state.page += 1;
      load(true);
    });
  }

  /* ---------- 顶部实拍卡片：渲染完成后再加载 reels.js ---------- */
  async function loadReels() {
    const rail = document.getElementById("reel-rail");
    if (!rail) return;
    try {
      const data = await api("/api/products/reels?limit=8");
      rail.innerHTML = "";
      data.items.forEach((p) => {
        if (!p.video) return;
        const poster = p.poster || p.cover || "";
        rail.appendChild(
          h(
            "article",
            {
              class: "reel",
              tabindex: "0",
              role: "button",
              "aria-label": "播放实拍：" + p.title + "，¥" + money(p.price),
              "data-src": p.video,
              "data-poster": poster,
              "data-title": p.title,
              "data-price": money(p.price),
              "data-meta": [p.seller.nickname, p.campus, CONDITION[p.condition]].filter(Boolean).join(" · "),
              "data-href": "item.html?id=" + p.id,
            },
            [
              h("div", { class: "reel-media" }, [
                h("img", { src: poster, alt: p.title + "实拍", loading: "lazy" }),
                h("video", { muted: "", loop: "", playsinline: "", preload: "none" }),
              ]),
              h("span", { class: "reel-shade" }),
              h("div", { class: "reel-cap" }, [h("b", { text: p.title }), h("span", { text: [p.seller.nickname, p.campus].filter(Boolean).join(" · ") })]),
              h("span", { class: "reel-play", "aria-hidden": "true" }),
              h("span", { class: "reel-price", text: "¥" + money(p.price) }),
            ]
          )
        );
      });
      const s = document.createElement("script");
      s.src = "assets/reels.js";
      document.body.appendChild(s);
    } catch (e) {
      toast(e.message);
    }
  }

  /* ---------- 统计数字与校区下拉 ---------- */
  async function loadStats() {
    try {
      const s = await api("/api/stats");
      const els = document.querySelectorAll(".stats-strip .stat b");
      if (els[0]) els[0].textContent = s.onSale;
      if (els[1]) els[1].textContent = s.todayNew;
      if (els[2]) els[2].textContent = s.completed;
      if (campusSel && Array.isArray(s.campuses)) {
        const cur = campusSel.value;
        campusSel.innerHTML = "";
        campusSel.appendChild(h("option", { value: "", text: "全部校区" }));
        s.campuses.forEach((c) => campusSel.appendChild(h("option", { value: c, text: c })));
        campusSel.value = cur;
      }
    } catch (e) {
      /* 统计失败不影响主流程 */
    }
  }

  window.CYC.hydrateHeader();
  load(false);
  loadReels();
  loadStats();
})();
