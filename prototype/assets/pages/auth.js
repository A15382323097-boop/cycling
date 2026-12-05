/* 登录 / 注册：真实提交到后端，成功后跳回来源页 */
(function () {
  "use strict";
  const { api, toast, qs } = window.CYC;

  document.querySelectorAll(".auth-tab[data-auth]").forEach((t) => {
    t.addEventListener("click", () => {
      document.querySelectorAll(".auth-tab").forEach((x) => x.classList.remove("on"));
      document.querySelectorAll(".auth-form").forEach((f) => (f.hidden = true));
      t.classList.add("on");
      document.getElementById("form-" + t.dataset.auth)?.removeAttribute("hidden");
    });
  });

  const redirect = qs("redirect") || "index.html";
  const val = (id) => (document.getElementById(id)?.value || "").trim();

  async function submit(path, body, btn) {
    btn.disabled = true;
    const label = btn.textContent;
    btn.textContent = "提交中…";
    try {
      await api(path, { body });
      toast("欢迎来到 Cycling");
      setTimeout(() => (location.href = redirect), 500);
    } catch (e) {
      toast(e.message);
      btn.disabled = false;
      btn.textContent = label;
    }
  }

  const regBtn = document.getElementById("auth-submit");
  regBtn?.addEventListener("click", () => {
    const agree = document.getElementById("reg-agree");
    if (agree && !agree.checked) return toast("请先同意交易规则与隐私说明");
    submit(
      "/api/auth/register",
      {
        nickname: val("reg-nickname"),
        email: val("reg-email"),
        password: document.getElementById("reg-password")?.value || "",
        phone: val("reg-phone"),
        campus: val("reg-campus"),
      },
      regBtn
    );
  });

  const loginBtn = document.getElementById("login-submit");
  loginBtn?.addEventListener("click", () => {
    submit(
      "/api/auth/login",
      { email: val("login-email"), password: document.getElementById("login-password")?.value || "" },
      loginBtn
    );
  });

  /* 回车提交 */
  document.querySelectorAll("#form-register input, #form-login input").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const form = inp.closest("form");
      if (form && form.id === "form-register") regBtn?.click();
      else loginBtn?.click();
    });
  });

  window.CYC.hydrateHeader();
})();
