/* 首页顶部实拍卡片：自动滚动 / 拖动 / 箭头 / 中间小两边大 / 点击放大播放 */
(function () {
  "use strict";
  const rail = document.getElementById("reel-rail");
  if (!rail) return;

  /* ---------- 复制一份卡片，做成无缝循环 ---------- */
  const originals = Array.from(rail.querySelectorAll(".reel"));
  originals.forEach((c) => {
    const clone = c.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.tabIndex = -1;
    rail.appendChild(clone);
  });
  const cards = Array.from(rail.querySelectorAll(".reel"));
  const perSet = originals.length;

  const modal = document.getElementById("reel-modal");
  const dialog = document.getElementById("reel-dialog");
  const video = document.getElementById("reel-video");
  const elTitle = document.getElementById("reel-title");
  const elMeta = document.getElementById("reel-meta");
  const elPrice = document.getElementById("reel-price");
  const elLink = document.getElementById("reel-link");
  const btnClose = document.getElementById("reel-close");

  let dragging = false, hovering = false, focused = false, modalOpen = false, moved = 0;

  /* ---------- 视觉：中间小、两边大，越靠边越前倾 ---------- */
  let raf = 0;
  function layout() {
    raf = 0;
    const r = rail.getBoundingClientRect();
    const center = r.left + r.width / 2;
    const half = r.width / 2 || 1;
    const sl = rail.scrollLeft;
    for (let i = 0; i < cards.length; i++) {
      const c = cards[i];
      const cx = r.left + c.offsetLeft + c.offsetWidth / 2 - sl;
      const k = Math.max(-1, Math.min(1, (cx - center) / half));
      c.style.setProperty("--tilt", (-k * 14).toFixed(2) + "deg");
      c.style.setProperty("--grow", Math.min(1, Math.abs(k) / 0.7).toFixed(3));
    }
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(layout); };
  rail.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);

  /* ---------- 自动滚动：无缝循环；拖动/弹层/键盘聚焦时停，悬停时减速 ---------- */
  let pauseUntil = 0;
  const hold = (ms) => { pauseUntil = Math.max(pauseUntil, performance.now() + ms); };
  const speedFactor = () => {
    if (modalOpen || dragging || focused) return 0;
    if (performance.now() < pauseUntil) return 0;
    return hovering ? 0.3 : 1;
  };
  const period = () => (perSet && cards[perSet] ? cards[perSet].offsetLeft - cards[0].offsetLeft : 0);
  const SPEED = 60; // px/s
  let lastT = 0;
  let carry = 0;
  function advance(now) {
    if (!lastT) lastT = now;
    const dt = Math.min(120, now - lastT);
    lastT = now;
    const f = speedFactor();
    if (f <= 0) return;
    carry += (SPEED * f * dt) / 1000;
    const step = Math.floor(carry);
    if (step < 1) return;
    carry -= step;
    const p = period();
    let next = rail.scrollLeft + step;
    if (p && next >= p) next -= p;
    rail.scrollLeft = next;
    layout();
  }
  function loop(t) { advance(t); requestAnimationFrame(loop); }

  /* 初始停在偏左位置，让左右两侧卡片都出血 */
  rail.scrollLeft = Math.round((cards[0] ? cards[0].offsetWidth : 240) * 0.45);
  layout();
  requestAnimationFrame(loop);
  /* rAF 被节流（后台标签等）时的兜底，保证卡片始终在自动滚动 */
  setInterval(() => { if (performance.now() - lastT > 150) advance(performance.now()); }, 100);

  /* ---------- 悬停：减速（指针与鼠标事件都监听，兼容各类输入） ---------- */
  const enter = () => { hovering = true; };
  const leave = () => { hovering = false; hold(500); };
  rail.addEventListener("pointerenter", enter);
  rail.addEventListener("pointerleave", leave);
  rail.addEventListener("mouseenter", enter);
  rail.addEventListener("mouseleave", leave);
  rail.addEventListener("focusin", () => { focused = true; });
  rail.addEventListener("focusout", () => { focused = false; hold(1000); });

  /* ---------- 鼠标拖动（触摸走原生滚动） ---------- */
  let startX = 0, startLeft = 0;
  rail.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    dragging = true;
    moved = 0;
    startX = e.clientX;
    startLeft = rail.scrollLeft;
    rail.classList.add("is-drag");
  });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 4) {
      rail.scrollLeft = startLeft - dx;
      e.preventDefault();
    }
  });
  const endDrag = () => {
    if (!dragging) return;
    dragging = false;
    rail.classList.remove("is-drag");
    hold(1200);
    setTimeout(() => { moved = 0; }, 0);
  };
  window.addEventListener("pointerup", endDrag);
  window.addEventListener("pointercancel", endDrag);

  /* ---------- 左右箭头 / 键盘 / 滚轮 ---------- */
  const gap = () => parseFloat(getComputedStyle(rail).columnGap || "22") || 22;
  const step = () => (cards[0] ? cards[0].offsetWidth + gap() : 320);
  const go = (dir) => {
    hold(2200);
    rail.scrollBy({ left: dir * step(), behavior: "smooth" });
  };
  document.querySelector(".reel-nav.prev")?.addEventListener("click", () => go(-1));
  document.querySelector(".reel-nav.next")?.addEventListener("click", () => go(1));
  rail.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
  });
  rail.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    const before = rail.scrollLeft;
    rail.scrollLeft = before + e.deltaY;
    if (rail.scrollLeft !== before) { e.preventDefault(); hold(1500); }
  }, { passive: false });

  /* ---------- 悬停静音预览 ---------- */
  cards.forEach((c) => {
    const v = c.querySelector("video");
    const src = c.dataset.src;
    let loaded = false;
    const play = () => {
      if (!v || !src) return;
      if (!loaded) { v.src = src; v.muted = true; v.loop = true; loaded = true; }
      const p = v.play();
      if (p && p.then) p.then(() => c.classList.add("is-playing")).catch(() => {});
    };
    const stop = () => {
      if (!loaded) return;
      v.pause();
      c.classList.remove("is-playing");
    };
    c.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") play(); });
    c.addEventListener("pointerleave", stop);
    c.addEventListener("focus", play);
    c.addEventListener("blur", stop);
    c._stopPreview = stop;
  });

  /* ---------- 点击放大并播放 ---------- */
  let lastCard = null;
  function open(card) {
    lastCard = card;
    modalOpen = true;
    cards.forEach((c) => c._stopPreview && c._stopPreview());

    elTitle.textContent = card.dataset.title || "";
    elMeta.textContent = card.dataset.meta || "";
    elPrice.innerHTML = "<small>¥</small>" + (card.dataset.price || "");
    elLink.setAttribute("href", card.dataset.href || "item.html");
    video.poster = card.dataset.poster || "";
    video.src = card.dataset.src || "";
    video.muted = false;

    modal.classList.add("show");
    modal.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";

    const from = card.getBoundingClientRect();
    const to = dialog.getBoundingClientRect();
    const s = Math.min(from.width / to.width, from.height / to.height);
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    dialog.style.transition = "none";
    dialog.style.transform = "translate(" + dx + "px," + dy + "px) scale(" + s + ")";
    requestAnimationFrame(() => {
      dialog.style.transition = "transform .46s cubic-bezier(.2,.8,.2,1)";
      dialog.style.transform = "none";
    });

    const p = video.play();
    if (p && p.catch) {
      p.catch(() => {
        video.muted = true;
        const p2 = video.play();
        if (p2 && p2.catch) p2.catch(() => {});
      });
    }
    btnClose.focus();
  }

  function close() {
    if (!modal.classList.contains("show")) return;
    modalOpen = false;
    video.pause();
    modal.classList.remove("show");
    modal.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    dialog.style.transition = "none";
    dialog.style.transform = "";
    setTimeout(() => {
      video.removeAttribute("src");
      video.load();
      const img = dialog.querySelector(".reel-frame img");
      if (img) img.remove();
    }, 220);
    hold(800);
    if (lastCard) lastCard.focus();
  }

  cards.forEach((c) => {
    c.addEventListener("click", () => { if (moved > 4) return; open(c); });
    c.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(c); }
    });
  });

  btnClose?.addEventListener("click", close);
  modal?.addEventListener("click", (e) => { if (e.target === modal) close(); });
  window.addEventListener("keydown", (e) => { if (e.key === "Escape") close(); });

  /* 视频文件缺失时退回封面运镜动画 */
  video?.addEventListener("error", () => {
    const frame = video.parentElement;
    if (!frame || frame.querySelector("img") || !video.poster) return;
    const img = document.createElement("img");
    img.src = video.poster;
    img.alt = "";
    frame.appendChild(img);
  });
})();
