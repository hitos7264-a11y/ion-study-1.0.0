/* ============================================================
   stats.js — 統計ページ(Chart.js)
   ============================================================ */

(async function () {
  // Chart.js グローバル設定(グラステーマ)
  Chart.defaults.color = "rgba(255,255,255,0.6)";
  Chart.defaults.borderColor = "rgba(255,255,255,0.09)";
  Chart.defaults.font.family = "'Inter','Noto Sans JP',sans-serif";

  const [sessions, records] = await Promise.all([
    Store.fetchSessions(),
    Store.fetchQuestionRecords(),
  ]);
  sessions.sort((a, b) => new Date(a.played_at) - new Date(b.played_at));

  /* ---------- サマリー ---------- */
  const totalQ = sessions.reduce((s, x) => s + (x.total_count || 0), 0);
  const totalC = sessions.reduce((s, x) => s + (x.correct_count || 0), 0);
  const acc = totalQ ? Math.round((totalC / totalQ) * 1000) / 10 : 0;
  const maxCombo = sessions.reduce((m, x) => Math.max(m, x.max_combo || 0), 0);

  FX.countUp(document.getElementById("st-sessions"), sessions.length);
  FX.countUp(document.getElementById("st-questions"), totalQ);
  FX.countUp(document.getElementById("st-accuracy"), acc, { suffix: "%", decimals: acc % 1 ? 1 : 0 });
  FX.countUp(document.getElementById("st-combo"), maxCombo);

  /* ---------- 推移チャート(直近30セッション) ---------- */
  const recent = sessions.slice(-30);
  const labels = recent.map((s, i) => {
    const d = new Date(s.played_at);
    return `${d.getMonth() + 1}/${d.getDate()}`;
  });

  new Chart(document.getElementById("chart-trend"), {
    type: "line",
    data: {
      labels,
      datasets: [
        {
          label: "正答率 (%)",
          data: recent.map((s) => s.accuracy),
          borderColor: "#67e8f9",
          backgroundColor: createGrad("chart-trend", "rgba(103,232,249,0.35)", "rgba(103,232,249,0)"),
          fill: true,
          tension: 0.38,
          pointBackgroundColor: "#67e8f9",
          pointRadius: 4,
          pointHoverRadius: 7,
          yAxisID: "y",
        },
        {
          label: "スコア",
          data: recent.map((s) => s.score),
          borderColor: "#c084fc",
          borderDash: [6, 4],
          tension: 0.38,
          pointBackgroundColor: "#c084fc",
          pointRadius: 3,
          fill: false,
          yAxisID: "y1",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: { legend: { labels: { usePointStyle: true, padding: 18 } } },
      scales: {
        y: { min: 0, max: 100, title: { display: true, text: "正答率 (%)" } },
        y1: { position: "right", grid: { drawOnChartArea: false }, title: { display: true, text: "スコア" } },
      },
    },
  });

  /* ---------- モード別正答率 ---------- */
  const modeAgg = {};
  for (const s of sessions) {
    if (!modeAgg[s.mode]) modeAgg[s.mode] = { c: 0, t: 0 };
    modeAgg[s.mode].c += s.correct_count || 0;
    modeAgg[s.mode].t += s.total_count || 0;
  }
  const modeKeys = Object.keys(MODE_META).filter((m) => modeAgg[m]);
  const MODE_BAR_COLORS = ["#67e8f9", "#60a5fa", "#a78bfa", "#f472b6", "#34d399", "#fbbf24", "#fb7185"];

  new Chart(document.getElementById("chart-mode"), {
    type: "bar",
    data: {
      labels: modeKeys.map((m) => MODE_META[m].label),
      datasets: [{
        label: "正答率 (%)",
        data: modeKeys.map((m) => modeAgg[m].t ? Math.round((modeAgg[m].c / modeAgg[m].t) * 100) : 0),
        backgroundColor: modeKeys.map((_, i) => MODE_BAR_COLORS[i % MODE_BAR_COLORS.length] + "59"),
        borderColor: modeKeys.map((_, i) => MODE_BAR_COLORS[i % MODE_BAR_COLORS.length]),
        borderWidth: 2,
        borderRadius: 10,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { min: 0, max: 100 } },
    },
  });

  /* ---------- 正解/不正解ドーナツ ---------- */
  new Chart(document.getElementById("chart-pie"), {
    type: "doughnut",
    data: {
      labels: ["正解", "不正解"],
      datasets: [{
        data: [totalC, Math.max(0, totalQ - totalC)],
        backgroundColor: ["rgba(52,211,153,0.55)", "rgba(251,113,133,0.5)"],
        borderColor: ["#34d399", "#fb7185"],
        borderWidth: 2,
        hoverOffset: 10,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: "62%",
      plugins: { legend: { position: "bottom", labels: { usePointStyle: true, padding: 18 } } },
    },
  });

  /* ---------- 苦手イオン ワースト10 ---------- */
  // サーバー記録とローカル統計をマージ
  const ionAgg = {};
  for (const r of records) {
    if (!ionAgg[r.ion_id]) ionAgg[r.ion_id] = { c: 0, t: 0 };
    ionAgg[r.ion_id].t++;
    if (r.correct) ionAgg[r.ion_id].c++;
  }
  const localStats = Store.getIonStats();
  for (const [id, s] of Object.entries(localStats)) {
    if (!ionAgg[id] || s.total > ionAgg[id].t) ionAgg[id] = { c: s.correct, t: s.total };
  }

  const weak = Object.entries(ionAgg)
    .filter(([id, s]) => s.t >= 2 && IonDB.byId(id))
    .map(([id, s]) => ({ ion: IonDB.byId(id), acc: Math.round((s.c / s.t) * 100), total: s.t }))
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 10);

  const weakList = document.getElementById("weak-list");
  if (weak.length) {
    weakList.innerHTML = weak.map((w, i) => `
      <div class="weak-item anim-fade-in-up" style="animation-delay:${i * 0.06}s;">
        <span style="width:26px; text-align:center; font-weight:800; color:var(--text-tertiary);">${i + 1}</span>
        <span class="formula" style="width:80px; font-size:1.15rem; text-align:center;">${w.ion.formulaHTML}</span>
        <span style="width:170px; font-size:0.88rem; font-weight:600;">${w.ion.name}</span>
        <div class="weak-bar-track"><div class="weak-bar ${w.acc >= 70 ? "ok" : ""}" style="width:${w.acc}%;"></div></div>
        <span style="width:88px; text-align:right; font-weight:700; color:${w.acc >= 70 ? "var(--accent-emerald)" : "var(--accent-rose)"};">${w.acc}% <small style="color:var(--text-tertiary); font-weight:600;">(${w.total})</small></span>
      </div>`).join("");
  }

  /* ---------- 履歴テーブル ---------- */
  if (sessions.length) {
    const tbody = document.getElementById("history-tbody");
    const desc = sessions.slice().reverse();
    tbody.innerHTML = desc.slice(0, 50).map((s, i) => {
      const d = new Date(s.played_at);
      const dateStr = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
      const meta = MODE_META[s.mode] || { label: s.mode, icon: "fa-circle-question" };
      const accColor = s.accuracy >= 90 ? "var(--accent-emerald)" : s.accuracy >= 70 ? "var(--accent-amber)" : "var(--accent-rose)";
      return `
        <tr>
          <td style="color:var(--text-tertiary);">${desc.length - i}</td>
          <td style="color:var(--text-secondary);">${dateStr}</td>
          <td><i class="fa-solid ${meta.icon}" style="margin-right:6px; opacity:0.7;"></i>${meta.label}</td>
          <td class="grad-text" style="font-weight:800;">${s.score}</td>
          <td>${s.correct_count} / ${s.total_count}</td>
          <td style="font-weight:700; color:${accColor};">${s.accuracy}%</td>
          <td><i class="fa-solid fa-fire" style="color:var(--accent-amber); margin-right:4px;"></i>${s.max_combo}</td>
          <td style="color:var(--text-secondary);">${s.duration_sec}s</td>
        </tr>`;
    }).join("");
  }

  /* ---------- グラデーション生成ヘルパ ---------- */
  function createGrad(canvasId, c1, c2) {
    const ctx = document.getElementById(canvasId).getContext("2d");
    const g = ctx.createLinearGradient(0, 0, 0, 320);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    return g;
  }
})();
