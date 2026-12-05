/* Cycling 全局交互：toast、导航高亮、通用 data-toast 按钮。页面业务逻辑见 assets/pages/*.js */
(function () {
  "use strict";

  /* ---------- 全局 toast ---------- */
  let toastTimer;
  function toast(msg) {
    let el = document.querySelector(".toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    clearTimeout(toastTimer);
    requestAnimationFrame(() => el.classList.add("show"));
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }
  window.cycToast = toast;

  /* ---------- 导航高亮 ---------- */
  const page = location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".main-nav a").forEach((a) => {
    const href = a.getAttribute("href");
    if (href === page) a.classList.add("active");
  });

  /* ---------- 通用：带 data-toast 的按钮 ---------- */
  document.querySelectorAll("[data-toast]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (btn.tagName === "A" && btn.getAttribute("href") === "#") e.preventDefault();
      toast(btn.dataset.toast);
    });
  });
})();
