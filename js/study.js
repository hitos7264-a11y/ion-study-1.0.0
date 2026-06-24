/* ============================================================
   study.js — 学習モード(フラッシュカード & イオン一覧)
   ============================================================ */

(function () {
  /* ================= フラッシュカード ================= */
  let deck = shuffle(IonDB.all());
  let idx = 0;
  let faceMode = "name"; // name: 名称→式 / formula: 式→名称
  let filter = "all";

  const card = document.getElementById("flashcard");
  const front = document.getElementById("fc-front");
  const back = document.getElementById("fc-back");
  const info = document.getElementById("fc-info");
  const counter = document.getElementById("fc-counter");

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function filteredIons() {
    switch (filter) {
      case "cation": return IonDB.cations();
      case "anion":  return IonDB.anions();
      case "poly":   return IonDB.poly();
      default:       return IonDB.all();
    }
  }

  function rebuildDeck() {
    deck = shuffle(filteredIons());
    idx = 0;
    renderCard(false);
  }

  function renderCard(animate = true) {
    const ion = deck[idx];
    card.classList.remove("flipped");
    // フリップが戻るのを待ってから内容更新
    setTimeout(() => {
      if (faceMode === "name") {
        front.textContent = ion.name;
        back.innerHTML = `<span class="formula">${ion.formulaHTML}</span>`;
      } else {
        front.innerHTML = `<span class="formula">${ion.formulaHTML}</span>`;
        back.textContent = ion.name;
      }
      info.innerHTML = `${IonDB.chargeLabel(ion)}${ion.poly ? ' ・ <span class="glass-chip chip-violet" style="font-size:0.72rem;">多原子イオン</span>' : ""}`;
      counter.textContent = `${idx + 1} / ${deck.length}`;
      if (animate) {
        card.parentElement.classList.remove("anim-scale-pop");
        void card.parentElement.offsetWidth;
        card.parentElement.classList.add("anim-scale-pop");
      }
    }, card.classList.contains("flipped") ? 320 : 0);
  }

  card.addEventListener("click", () => {
    FX.soundClick();
    card.classList.toggle("flipped");
  });
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      card.classList.toggle("flipped");
    }
  });

  document.getElementById("fc-prev").addEventListener("click", () => {
    FX.soundClick();
    idx = (idx - 1 + deck.length) % deck.length;
    renderCard();
  });
  document.getElementById("fc-next").addEventListener("click", () => {
    FX.soundClick();
    idx = (idx + 1) % deck.length;
    renderCard();
  });
  document.getElementById("fc-shuffle").addEventListener("click", () => {
    FX.soundClick();
    rebuildDeck();
  });

  // 絞り込みセグメント
  document.querySelectorAll("#fc-filter button").forEach((b) => {
    b.addEventListener("click", () => {
      FX.soundClick();
      document.querySelectorAll("#fc-filter button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      filter = b.dataset.filter;
      rebuildDeck();
    });
  });
  document.querySelectorAll("#fc-face button").forEach((b) => {
    b.addEventListener("click", () => {
      FX.soundClick();
      document.querySelectorAll("#fc-face button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      faceMode = b.dataset.face;
      renderCard();
    });
  });

  // キーボード操作
  document.addEventListener("keydown", (e) => {
    if (e.target.tagName === "INPUT") return;
    if (e.key === "ArrowLeft") document.getElementById("fc-prev").click();
    if (e.key === "ArrowRight") document.getElementById("fc-next").click();
  });

  renderCard(false);

  /* ================= イオン一覧 ================= */
  const grid = document.getElementById("ion-grid");
  const searchInput = document.getElementById("ion-search");
  let listFilter = "all";

  function accBadge(ionId) {
    const stats = Store.getIonStats()[ionId];
    if (!stats || !stats.total) return `<span class="glass-chip">未挑戦</span>`;
    const acc = Math.round((stats.correct / stats.total) * 100);
    const cls = acc >= 80 ? "chip-emerald" : acc >= 50 ? "chip-amber" : "chip-pink";
    return `<span class="glass-chip ${cls}"><i class="fa-solid fa-bullseye"></i> ${acc}% (${stats.total}問)</span>`;
  }

  function renderGrid() {
    const q = IonDB.normalizePlain(searchInput.value || "");
    const qRaw = (searchInput.value || "").trim();
    let ions = IonDB.all();
    if (listFilter !== "all") ions = ions.filter((x) => x.valence === Number(listFilter));
    if (qRaw) {
      ions = ions.filter((x) =>
        x.name.includes(qRaw) || IonDB.normalizePlain(x.plain).includes(q));
    }

    grid.innerHTML = ions.length ? ions.map((ion, i) => `
      <article class="ion-card glass glass-shine glass-card anim-fade-in-up" style="animation-delay:${Math.min(i * 0.04, 0.5)}s;">
        <div class="ion-formula formula glass-icon ${ion.type === "cation" ? "icon-cyan" : "icon-pink"}" style="width:84px; height:64px; font-size:1.25rem;">${ion.formulaHTML}</div>
        <div style="flex:1;">
          <div class="ion-name">${ion.name}</div>
          <div class="ion-tags">
            <span class="glass-chip ${ion.type === "cation" ? "chip-cyan" : "chip-pink"}">${ion.valence}価・${ion.type === "cation" ? "陽" : "陰"}</span>
            ${ion.poly ? '<span class="glass-chip chip-violet">多原子</span>' : ""}
            ${accBadge(ion.id)}
          </div>
        </div>
      </article>`).join("")
      : `<p style="grid-column:1/-1; text-align:center; color:var(--text-tertiary); padding:40px;">該当するイオンが見つかりません</p>`;
  }

  searchInput.addEventListener("input", renderGrid);
  document.querySelectorAll("#list-filter button").forEach((b) => {
    b.addEventListener("click", () => {
      FX.soundClick();
      document.querySelectorAll("#list-filter button").forEach((x) => x.classList.remove("active"));
      b.classList.add("active");
      listFilter = b.dataset.filter;
      renderGrid();
    });
  });

  renderGrid();
})();
