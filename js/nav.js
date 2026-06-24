/* ============================================================
   nav.js — 共通ナビゲーションバーの生成
   ============================================================ */

(function () {
  const current = location.pathname.split("/").pop() || "index.html";
  const links = [
    { href: "index.html", icon: "fa-house",        label: "ホーム" },
    { href: "quiz.html",  icon: "fa-bolt",          label: "クイズ" },
    { href: "study.html", icon: "fa-book-open",     label: "学習" },
    { href: "stats.html", icon: "fa-chart-line",    label: "統計" },
    { href: "achievements.html", icon: "fa-trophy", label: "実績" },
  ];

  const nav = document.createElement("nav");
  nav.className = "glass-nav glass glass-shine";
  nav.setAttribute("aria-label", "メインナビゲーション");
  nav.innerHTML = `
    <a href="index.html" style="display:flex; align-items:center; gap:11px; text-decoration:none; color:inherit;">
      <span class="glass-icon icon-sm icon-cyan"><i class="fa-solid fa-atom"></i></span>
      <strong style="font-size:1.04rem; letter-spacing:0.02em;">ION <span class="grad-text">QUEST</span></strong>
    </a>
    <div class="nav-links">
      ${links.map((l) => `
        <a class="nav-link ${current === l.href ? "active" : ""}" href="${l.href}">
          <i class="fa-solid ${l.icon}"></i><span>${l.label}</span>
        </a>`).join("")}
      <button id="sound-toggle" class="nav-link" type="button" style="background:transparent; cursor:pointer; font-family:inherit;" aria-label="サウンド切り替え">
        <i class="fa-solid fa-volume-high"></i>
      </button>
    </div>`;
  document.body.prepend(nav);

  // 背景オーブとパーティクルキャンバスを全ページ共通で注入
  if (!document.querySelector(".bg-orbs")) {
    const orbs = document.createElement("div");
    orbs.className = "bg-orbs";
    orbs.setAttribute("aria-hidden", "true");
    orbs.innerHTML = `
      <div class="bg-orb orb-1"></div>
      <div class="bg-orb orb-2"></div>
      <div class="bg-orb orb-3"></div>
      <div class="bg-orb orb-4"></div>`;
    document.body.prepend(orbs);
  }
  if (!document.getElementById("particle-canvas")) {
    const c = document.createElement("canvas");
    c.id = "particle-canvas";
    c.setAttribute("aria-hidden", "true");
    document.body.prepend(c);
  }

  // サウンドトグル
  const btn = nav.querySelector("#sound-toggle");
  const icon = btn.querySelector("i");
  const settings = Store.getSettings();
  FX.setSound(settings.sound);
  updateIcon();
  btn.addEventListener("click", () => {
    const s = Store.getSettings();
    s.sound = !s.sound;
    Store.saveSettings(s);
    FX.setSound(s.sound);
    updateIcon();
    if (s.sound) FX.soundClick();
  });
  function updateIcon() {
    const on = Store.getSettings().sound;
    icon.className = "fa-solid " + (on ? "fa-volume-high" : "fa-volume-xmark");
    btn.style.opacity = on ? 1 : 0.55;
  }
})();
