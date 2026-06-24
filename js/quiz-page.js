/* ============================================================
   quiz-page.js — クイズページのコントローラ
   URL: quiz.html?mode=name2formula など
   mode未指定の場合はモード選択画面を表示
   ============================================================ */

(function () {
  const params = new URLSearchParams(location.search);
  const mode = params.get("mode");
  const VALID = Object.keys(MODE_META);

  const modeSelect = document.getElementById("mode-select");
  const quizStage = document.getElementById("quiz-stage");

  const MODE_COLORS = {
    name2formula: "icon-cyan",
    formula2name: "icon-blue",
    typing: "icon-violet",
    charge: "icon-pink",
    poly: "icon-emerald",
    timeattack: "icon-amber",
    mixed: "icon-rose",
  };
  const MODE_CHIPS = {
    name2formula: ["4択", "基礎"],
    formula2name: ["4択", "基礎"],
    typing: ["記述", "上級"],
    charge: ["4択", "価数"],
    poly: ["4択", "多原子限定"],
    timeattack: ["60秒", "スピード"],
    mixed: ["全形式", "総合"],
  };

  if (mode && VALID.includes(mode)) {
    // ===== クイズ開始 =====
    modeSelect.style.display = "none";
    quizStage.style.display = "block";

    const engine = new QuizEngine(mode);
    engine.start();

    document.getElementById("quit-btn").addEventListener("click", () => {
      FX.soundClick();
      engine.finish();
    });

    // ページ離脱時にタイマー解放
    window.addEventListener("beforeunload", () => {
      if (engine.timerInterval) clearInterval(engine.timerInterval);
    });
  } else {
    // ===== モード選択画面 =====
    const grid = document.getElementById("mode-grid");
    const best = Store.getBestScores();

    grid.innerHTML = VALID.map((m, i) => {
      const meta = MODE_META[m];
      const chips = MODE_CHIPS[m].map((c) => `<span class="glass-chip">${c}</span>`).join("");
      const bestChip = best[m]
        ? `<span class="glass-chip chip-amber"><i class="fa-solid fa-trophy"></i> ベスト ${best[m]}</span>` : "";
      return `
        <a class="mode-card glass glass-shine glass-card anim-fade-in-up delay-${Math.min(i + 1, 8)}" href="quiz.html?mode=${m}">
          <div class="mode-head">
            <span class="glass-icon ${MODE_COLORS[m]}"><i class="fa-solid ${meta.icon}"></i></span>
            <h3>${meta.label}</h3>
          </div>
          <p>${meta.desc}</p>
          <div class="mode-meta">${chips}${bestChip}</div>
        </a>`;
    }).join("");

    // 出題数セグメントコントロール
    const ctrl = document.getElementById("qcount-control");
    const settings = Store.getSettings();
    ctrl.querySelectorAll("button").forEach((b) => {
      b.classList.toggle("active", Number(b.dataset.count) === settings.questionCount);
      b.addEventListener("click", () => {
        FX.soundClick();
        const s = Store.getSettings();
        s.questionCount = Number(b.dataset.count);
        Store.saveSettings(s);
        ctrl.querySelectorAll("button").forEach((x) => x.classList.remove("active"));
        b.classList.add("active");
      });
    });
  }
})();
