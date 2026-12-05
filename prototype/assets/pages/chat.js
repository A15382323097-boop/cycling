/* 站内会话：列表、消息轮询、发送（站外支付引导由服务端拦截） */
(function () {
  "use strict";
  const { api, toast, money, qs, h, fmtTime } = window.CYC;
  const $ = (i) => document.getElementById(i);

  let convId = Number(qs("c") || 0);
  let lastId = 0;

  function msgEl(m) {
    if (m.type === "system") return h("div", { class: "msg system" }, [h("div", { class: "bubble", text: m.content })]);
    const cls = m.type === "blocked" ? "msg blocked" : m.mine ? "msg mine" : "msg theirs";
    const who = m.type === "blocked" ? "系统提示" : m.mine ? "我" : "对方";
    return h("div", { class: cls }, [h("span", { class: "who", text: who }), h("div", { class: "bubble", text: m.content })]);
  }

  function renderHeader(c) {
    $("ch-avatar").textContent = (c.other.nickname || "?").slice(0, 1);
    $("ch-name").textContent = c.other.nickname;
    $("ch-meta").textContent = "信用 " + c.other.creditScore + " 分" + (c.other.campus ? " · " + c.other.campus : "");
    if (!c.product) return;
    $("ch-item").href = "item.html?id=" + c.product.id;
    $("cp-title").textContent = c.product.title;
    $("cp-meta").textContent = c.product.status === "on_sale" ? "在售" : "已锁定 / 已售出";
    const price = $("cp-price");
    price.textContent = "";
    price.appendChild(h("small", { text: "¥" }));
    price.appendChild(document.createTextNode(money(c.product.price)));
    $("cp-buy").href = "checkout.html?id=" + c.product.id;
    const poster = $("cp-poster");
    poster.innerHTML = "";
    if (c.product.cover) {
      poster.className = "tiny-poster has-img";
      poster.appendChild(h("img", { src: c.product.cover, alt: "" }));
    } else {
      poster.className = "tiny-poster bg-sage";
      poster.textContent = "物";
    }
  }

  async function loadThreads() {
    const data = await api("/api/conversations");
    const list = $("thread-list");
    list.innerHTML = "";
    let unread = 0;
    data.items.forEach((c) => {
      unread += c.unread || 0;
      const el = h("div", { class: "thread" + (c.id === convId ? " on" : "") }, [
        h("span", { class: "mini-avatar", text: (c.other.nickname || "?").slice(0, 1) }),
        h("div", { class: "thread-body" }, [
          h("div", { class: "row" }, [
            h("span", { text: c.other.nickname }),
            h("time", { text: c.lastMsgAt ? fmtTime(c.lastMsgAt).slice(5) : "" }),
          ]),
          h("p", { text: c.lastMessage ? c.lastMessage.content : c.product ? c.product.title : "开始聊天" }),
        ]),
      ]);
      el.addEventListener("click", () => {
        convId = c.id;
        lastId = 0;
        $("messages").innerHTML = "";
        loadThreads();
        loadMessages();
      });
      list.appendChild(el);
    });
    $("unread-tag").textContent = unread + " 条未读";
    if (!convId && data.items.length) convId = data.items[0].id;
    return data.items;
  }

  async function loadMessages() {
    if (!convId) return;
    try {
      const data = await api("/api/conversations/" + convId + "/messages?afterId=" + lastId);
      renderHeader(data.conversation);
      const box = $("messages");
      data.messages.forEach((m) => {
        box.appendChild(msgEl(m));
        lastId = Math.max(lastId, m.id);
      });
      box.scrollTop = box.scrollHeight;
    } catch (e) {
      if (e.status === 401) return;
      toast(e.message);
    }
  }

  async function send() {
    const input = $("chat-input");
    const text = input.value.trim();
    if (!text) return;
    if (!convId) return toast("请先选择一个会话");
    input.value = "";
    const box = $("messages");
    try {
      const r = await api("/api/conversations/" + convId + "/messages", { body: { content: text } });
      box.appendChild(msgEl(r.message));
      lastId = Math.max(lastId, r.message.id);
    } catch (e) {
      if (e.status === 422 && e.data && e.data.message) {
        box.appendChild(msgEl(e.data.message));
        lastId = Math.max(lastId, e.data.message.id);
      }
      toast(e.message);
    }
    box.scrollTop = box.scrollHeight;
  }

  $("chat-send").addEventListener("click", send);
  $("chat-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      send();
    }
  });
  document.querySelectorAll("[data-reply]").forEach((b) => {
    b.addEventListener("click", () => {
      $("chat-input").value = b.dataset.reply;
      $("chat-input").focus();
    });
  });

  (async function () {
    try {
      const items = await loadThreads();
      if (!items.length) {
        $("ch-name").textContent = "还没有会话";
        $("messages").appendChild(
          h("div", { class: "msg system" }, [h("div", { class: "bubble", text: "在商品详情页点击「聊一聊」即可发起会话" })])
        );
        return;
      }
      await loadMessages();
      setInterval(loadMessages, 3000);
    } catch (e) {
      toast(e.message);
    }
    window.CYC.hydrateHeader();
  })();
})();
