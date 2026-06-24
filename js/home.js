/* ============================================================
   home.js — ホーム(ダッシュボード)のコントローラ
   ============================================================ */

(async function () {
  /* ---------- クイックスタートカード ---------- */
  const QUICK = [
    { mode: "name2formula", color: "icon-cyan" },
    { mode: "typing", color: "icon-violet" },
    { mode: "timeattack", color: "icon-amber" },
  ];
  const quick = document.getElementById("quick-modes");
  quick.innerHTML = QUICK.map(({ mode, color }, i) => {
    const meta = MODE_META[mode];
    return `
      <a class="mode-card glass glass-shine glass-card anim-fade-in-up delay-${i + 1}" href="quiz.html?mode=${mode}">
        <div class="mode-head">
          <span class="glass-icon ${color}"><i class="fa-solid ${meta.icon}"></i></span>
          <h3>${meta.label}</h3>
        </div>
        <p>${meta.desc}</p>
        <div class="mode-meta"><span class="glass-chip chip-cyan"><i class="fa-solid fa-play"></i> 今すぐ開始</span></div>
      </a>`;
  }).join("") + `
      <a class="mode-card glass glass-shine glass-card anim-fade-in-up delay-4" href="quiz.html">
        <div class="mode-head">
          <span class="glass-icon icon-pink"><i class="fa-solid fa-grip"></i></span>
          <h3>すべてのモード</h3>
        </div>
        <p>名称⇄化学式、価数クイズ、多原子イオン特訓、ミックスなど全7モードから選択。</p>
        <div class="mode-meta"><span class="glass-chip chip-pink">7モード</span></div>
      </a>`;

  /* ---------- ローカル統計 ---------- */
  document.getElementById("sum-streak").textContent = Store.getStreak() + "日";
  const bestScores = Store.getBestScores();
  const bestAll = Object.values(bestScores).reduce((m, v) => Math.max(m, v), 0);
  const unlocked = Store.getUnlockedAchievements();
  document.getElementById("sum-ach").textContent = `${unlocked.length}/${Achievements.list.length}`;

  /* ---------- サーバー統計 ---------- */
  const sessions = await Store.fetchSessions();
  sessions.sort((a, b) => new Date(b.played_at) - new Date(a.played_at));

  const totalQ = sessions.reduce((s, x) => s + (x.total_count || 0), 0);
  const totalC = sessions.reduce((s, x) => s + (x.correct_count || 0), 0);
  const acc = totalQ ? Math.round((totalC / totalQ) * 1000) / 10 : 0;
  const maxScore = Math.max(bestAll, ...sessions.map((s) => s.score || 0), 0);

  FX.countUp(document.getElementById("sum-sessions"), sessions.length, { duration: 900 });
  FX.countUp(document.getElementById("sum-accuracy"), acc, { duration: 1000, suffix: "%", decimals: acc % 1 ? 1 : 0 });
  FX.countUp(document.getElementById("sum-best"), maxScore, { duration: 1100 });

  /* ---------- 最近の記録テーブル ---------- */
  if (sessions.length) {
    const tbody = document.getElementById("recent-tbody");
    tbody.innerHTML = sessions.slice(0, 8).map((s) => {
      const d = new Date(s.played_at);
      const dateStr = `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const meta = MODE_META[s.mode] || { label: s.mode, icon: "fa-circle-question" };
      const accColor = s.accuracy >= 90 ? "var(--accent-emerald)" : s.accuracy >= 70 ? "var(--accent-amber)" : "var(--accent-rose)";
      return `
        <tr>
          <td style="color:var(--text-secondary);">${dateStr}</td>
          <td><i class="fa-solid ${meta.icon}" style="margin-right:7px; opacity:0.7;"></i>${meta.label}</td>
          <td style="font-weight:700;" class="grad-text">${s.score}</td>
          <td style="font-weight:700; color:${accColor};">${s.accuracy}%</td>
          <td><i class="fa-solid fa-fire" style="color:var(--accent-amber); margin-right:5px;"></i>${s.max_combo}</td>
        </tr>`;
    }).join("");
  }
})();
