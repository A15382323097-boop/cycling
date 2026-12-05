/* 发布闲置：真实上传图片/视频并提交到后端 */
(function () {
  "use strict";
  const { api, toast, money, h, CONDITION, DELIVERY } = window.CYC;
  const $ = (i) => document.getElementById(i);

  const state = { images: [], video: null };
  let me = null;

  /* ---------- 实时预览 ---------- */
  function renderThumb() {
    const cat = $("p-cat");
    const opt = cat.options[cat.selectedIndex];
    const thumb = $("pv-thumb");
    thumb.innerHTML = "";
    if (state.images.length) {
      thumb.className = "thumb has-img";
      thumb.appendChild(h("img", { src: state.images[0].url, alt: "" }));
    } else {
      thumb.className = "thumb " + (opt.dataset.bg || "bg-sage");
      thumb.appendChild(h("span", { class: "glyph", text: opt.dataset.glyph || "物" }));
    }
    thumb.appendChild(h("span", { class: "stamp", id: "pv-cond", text: CONDITION[$("p-cond").value] || "" }));
  }

  function sync() {
    $("pv-title").textContent = $("p-title").value.trim() || "你的商品标题";
    $("pv-desc").textContent = $("p-desc").value.trim() || "补充说明会展示在这里，例如购买时间、瑕疵位置。";
    const price = $("p-price").value;
    $("pv-price").textContent = "¥" + (price ? money(price) : "0");
    const orig = $("p-orig").value;
    $("pv-old").textContent = orig ? "¥" + money(orig) : "";
    $("pv-deliv").textContent = DELIVERY[$("p-deliv").value] || "";
    $("ship-field").style.display = $("p-deliv").value === "meet" ? "none" : "";
    renderThumb();
  }

  document.querySelectorAll("#publish-form input, #publish-form select, #publish-form textarea").forEach((el) => {
    el.addEventListener("input", sync);
    el.addEventListener("change", sync);
  });

  /* ---------- 上传 ---------- */
  function uploadFile(file) {
    const fd = new FormData();
    fd.append("file", file);
    return api("/api/media", { body: fd });
  }

  function renderUploads() {
    const box = $("upload-thumbs");
    box.innerHTML = "";
    state.images.forEach((img, i) => {
      const ut = h("div", { class: "ut" }, [h("img", { src: img.url, alt: "" })]);
      if (i === 0) ut.appendChild(h("span", { class: "cover-flag", text: "封面" }));
      const del = h("button", { type: "button", "aria-label": "移除", text: "×" });
      del.addEventListener("click", () => {
        state.images.splice(i, 1);
        renderUploads();
        sync();
      });
      ut.appendChild(del);
      box.appendChild(ut);
    });

    const vbox = $("upload-video-thumbs");
    vbox.innerHTML = "";
    if (state.video) {
      const ut = h("div", { class: "ut" }, [h("video", { src: state.video.url, muted: "", playsinline: "", preload: "metadata" })]);
      const del = h("button", { type: "button", "aria-label": "移除视频", text: "×" });
      del.addEventListener("click", () => {
        state.video = null;
        renderUploads();
      });
      ut.appendChild(del);
      vbox.appendChild(ut);
    }
  }

  $("upload-box").addEventListener("click", () => $("p-files").click());
  $("p-files").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    for (const f of files) {
      if (state.images.length >= 9) {
        toast("最多上传 9 张图片");
        break;
      }
      if (f.size > 10 * 1024 * 1024) {
        toast(f.name + " 超过 10MB，已跳过");
        continue;
      }
      $("publish-status").textContent = "正在上传 " + f.name + "…";
      try {
        const r = await uploadFile(f);
        state.images.push({ kind: "image", url: r.url, bytes: r.bytes });
      } catch (err) {
        toast(err.message);
      }
    }
    $("publish-status").textContent = "已上传 " + state.images.length + " 张图片";
    renderUploads();
    sync();
  });

  /* 截取视频首帧作为封面 */
  async function capturePoster(file) {
    const url = URL.createObjectURL(file);
    try {
      const v = document.createElement("video");
      v.src = url;
      v.muted = true;
      v.playsInline = true;
      await new Promise((res, rej) => {
        v.onloadeddata = res;
        v.onerror = rej;
      });
      v.currentTime = Math.min(0.2, (v.duration || 1) / 2);
      await new Promise((res) => (v.onseeked = res));
      const c = document.createElement("canvas");
      c.width = v.videoWidth || 640;
      c.height = v.videoHeight || 360;
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
      return await new Promise((res) => c.toBlob(res, "image/jpeg", 0.85));
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  $("upload-video-box").addEventListener("click", () => $("p-video-file").click());
  $("p-video-file").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (f.size > 30 * 1024 * 1024) return toast("视频不能超过 30MB");
    $("publish-status").textContent = "正在上传视频…";
    try {
      const r = await uploadFile(f);
      let posterUrl = null;
      try {
        const blob = await capturePoster(f);
        if (blob) {
          const p = await uploadFile(new File([blob], "poster.jpg", { type: "image/jpeg" }));
          posterUrl = p.url;
        }
      } catch (err) {
        /* 封面截取失败不影响发布 */
      }
      state.video = { kind: "video", url: r.url, bytes: r.bytes, posterUrl };
      $("publish-status").textContent = "视频已上传";
    } catch (err) {
      toast(err.message);
    }
    renderUploads();
  });

  /* ---------- 提交 ---------- */
  $("publish-submit").addEventListener("click", async () => {
    const title = $("p-title").value.trim();
    if (title.length < 4) return toast("标题至少 4 个字");
    const price = $("p-price").value;
    if (!price || Number(price) <= 0) return toast("请填写售价");
    if (!state.images.length) return toast("请至少上传 1 张图片");
    const delivery = $("p-deliv").value;
    const meetPlace = $("p-meet").value.trim();
    if (delivery !== "express" && !meetPlace) return toast("请填写约见地点");

    const body = {
      title,
      category: $("p-cat").value,
      condition: $("p-cond").value,
      price,
      origPrice: $("p-orig").value || undefined,
      stock: Number($("p-stock").value || 1),
      campus: $("p-campus").value.trim(),
      delivery,
      shipping: delivery === "meet" ? 0 : $("p-ship").value || 0,
      meetPlace,
      description: $("p-desc").value.trim(),
      media: [...state.images, ...(state.video ? [state.video] : [])],
    };

    const btn = $("publish-submit");
    btn.disabled = true;
    btn.textContent = "发布中…";
    try {
      const r = await api("/api/products", { body });
      toast("发布成功，正在跳转到商品页…");
      setTimeout(() => (location.href = "item.html?id=" + r.product.id), 500);
    } catch (e) {
      toast(e.message);
      btn.disabled = false;
      btn.textContent = "发布商品 →";
    }
  });

  /* ---------- 登录校验与身份回填 ---------- */
  (async function () {
    try {
      me = await api("/api/auth/me", { silent401: true });
    } catch (e) {
      me = null;
    }
    if (!me || !me.user) {
      toast("请先登录后再发布商品");
      setTimeout(() => (location.href = "auth.html?redirect=publish.html"), 800);
      return;
    }
    const tag = $("seller-tag");
    tag.innerHTML = "";
    tag.appendChild(h("span", { class: "dot" }));
    tag.appendChild(document.createTextNode("发布者：" + me.user.nickname));
    $("pv-seller").textContent = me.user.nickname + " · 信用 " + me.user.creditScore;
    $("pv-avatar").textContent = (me.user.nickname || "我").slice(0, 1);
    if (me.user.campus) $("p-campus").value = me.user.campus;
    sync();
    renderUploads();
  })();
})();
