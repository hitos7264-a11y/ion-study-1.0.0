/* ============================================================
   quiz.js — クイズエンジン
   7つのモード:
     name2formula : 名称 → 化学式(4択)
     formula2name : 化学式 → 名称(4択)
     typing       : 名称 → 化学式をタイピング入力
     charge       : 価数あてクイズ
     poly         : 多原子イオン限定(4択ミックス)
     timeattack   : 60秒タイムアタック
     mixed        : 全形式ミックス
   ============================================================ */

const MODE_META = {
  name2formula: { label: "名称→化学式", icon: "fa-arrow-right-arrow-left", desc: "イオンの名称から正しい化学式を選ぼう" },
  formula2name: { label: "化学式→名称", icon: "fa-font",                  desc: "化学式から正しいイオン名を選ぼう" },
  typing:       { label: "タイピング",   icon: "fa-keyboard",              desc: "化学式をキーボードで直接入力" },
  charge:       { label: "価数クイズ",   icon: "fa-plus-minus",            desc: "イオンの価数と電荷を答えよう" },
  poly:         { label: "多原子イオン", icon: "fa-atom",                  desc: "多原子イオンだけを集中特訓" },
  timeattack:   { label: "タイムアタック", icon: "fa-stopwatch",           desc: "60秒間で何問正解できるか挑戦" },
  mixed:        { label: "ミックス",     icon: "fa-shuffle",               desc: "すべての形式からランダム出題" },
};

class QuizEngine {
  constructor(mode) {
    this.mode = mode;
    this.settings = Store.getSettings();
    this.isTimeAttack = mode === "timeattack";
    this.totalQuestions = this.isTimeAttack ? Infinity : this.settings.questionCount;
    this.timeLimit = 60; // タイムアタック秒数

    this.sessionId = "s_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
    this.qIndex = 0;
    this.correctCount = 0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.records = [];
    this.startTime = Date.now();
    this.questionStart = 0;
    this.timerInterval = null;
    this.remaining = this.timeLimit;
    this.finished = false;
    this.currentQ = null;
    this.locked = false;

    this.pool = this._buildPool();

    this.el = {
      qType: document.getElementById("q-type"),
      qMain: document.getElementById("q-main"),
      qSub: document.getElementById("q-sub"),
      choices: document.getElementById("choices"),
      typingArea: document.getElementById("typing-area"),
      typingInput: document.getElementById("typing-input"),
      typingSubmit: document.getElementById("typing-submit"),
      feedback: document.getElementById("feedback"),
      progress: document.getElementById("quiz-progress-bar"),
      hudQ: document.getElementById("hud-question"),
      hudScore: document.getElementById("hud-score"),
      hudCombo: document.getElementById("hud-combo"),
      hudTimer: document.getElementById("hud-timer"),
      hudTimerWrap: document.getElementById("hud-timer-wrap"),
      questionPanel: document.getElementById("question-panel"),
      quizStage: document.getElementById("quiz-stage"),
      resultStage: document.getElementById("result-stage"),
    };

    this._bindTyping();
  }

  /* ---------- 出題プール ---------- */
  _buildPool() {
    let ions = this.mode === "poly" ? IonDB.poly() : IonDB.all();
    return this._shuffle(ions);
  }

  _shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = (Math.random() * (i + 1)) | 0;
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  _nextIon() {
    if (this.pool.length === 0) this.pool = this._buildPool();
    return this.pool.pop();
  }

  /* ---------- 開始 ---------- */
  start() {
    Store.updateStreak();
    if (this.isTimeAttack) {
      this.el.hudTimerWrap.style.display = "";
      this._startTimer();
    } else {
      this.el.hudTimerWrap.style.display = "none";
    }
    this.nextQuestion();
  }

  _startTimer() {
    this.remaining = this.timeLimit;
    this._renderTimer();
    this.timerInterval = setInterval(() => {
      this.remaining--;
      this._renderTimer();
      if (this.remaining <= 10 && this.remaining > 0) FX.soundTick();
      if (this.remaining <= 0) this.finish();
    }, 1000);
  }

  _renderTimer() {
    this.el.hudTimer.textContent = this.remaining + "s";
    this.el.hudTimer.classList.toggle("warning", this.remaining <= 10);
  }

  /* ---------- 質問生成 ---------- */
  nextQuestion() {
    if (this.finished) return;
    if (!this.isTimeAttack && this.qIndex >= this.totalQuestions) return this.finish();

    this.locked = false;
    this.qIndex++;
    const ion = this._nextIon();

    // 出題形式の決定
    let qKind = this.mode;
    if (this.mode === "mixed" || this.mode === "timeattack") {
      qKind = ["name2formula", "formula2name", "charge"][(Math.random() * 3) | 0];
    } else if (this.mode === "poly") {
      qKind = Math.random() > 0.5 ? "name2formula" : "formula2name";
    }

    this.currentQ = this._generate(qKind, ion);
    this.questionStart = Date.now();
    this._render();
  }

  _generate(kind, ion) {
    switch (kind) {
      case "name2formula": {
        const wrongs = this._distractors(ion, "formulaHTML");
        return {
          kind, ion,
          typeLabel: "名称 → 化学式",
          mainHTML: ion.name,
          subText: "正しい化学式を選んでください",
          choices: this._shuffle([{ html: `<span class="formula">${ion.formulaHTML}</span>`, correct: true },
            ...wrongs.map((w) => ({ html: `<span class="formula">${w.formulaHTML}</span>`, correct: false }))]),
          answerHTML: `<span class="formula">${ion.formulaHTML}</span>`,
        };
      }
      case "formula2name": {
        const wrongs = this._distractors(ion, "name");
        return {
          kind, ion,
          typeLabel: "化学式 → 名称",
          mainHTML: `<span class="formula">${ion.formulaHTML}</span>`,
          subText: "このイオンの名称を選んでください",
          choices: this._shuffle([{ html: ion.name, correct: true },
            ...wrongs.map((w) => ({ html: w.name, correct: false }))]),
          answerHTML: ion.name,
        };
      }
      case "typing":
        return {
          kind, ion,
          typeLabel: "タイピング入力",
          mainHTML: ion.name,
          subText: "化学式を入力してください(例: Na+ / SO42- / CO32-)",
          typing: true,
          answerHTML: `<span class="formula">${ion.formulaHTML}</span>`,
        };
      case "charge": {
        const correctLabel = this._chargeChoiceLabel(ion);
        const wrongSet = new Set([correctLabel]);
        const all = [];
        // 全イオンから異なる価数ラベルを集める
        for (const x of this._shuffle(IonDB.all())) {
          const l = this._chargeChoiceLabel(x);
          if (!wrongSet.has(l)) { wrongSet.add(l); all.push(l); }
          if (all.length >= 3) break;
        }
        return {
          kind, ion,
          typeLabel: "価数クイズ",
          mainHTML: `<span class="formula">${ion.formulaHTML.replace(/<sup>.*?<\/sup>/, "<sup>?</sup>")}</span><span style="font-size:0.55em; display:block; margin-top:10px; color:var(--text-secondary); font-family:'Noto Sans JP',sans-serif; font-weight:600;">${ion.name}</span>`,
          subText: "このイオンの電荷(価数)はどれ?",
          choices: this._shuffle([{ html: correctLabel, correct: true },
            ...all.map((l) => ({ html: l, correct: false }))]),
          answerHTML: correctLabel,
        };
      }
      default:
        return this._generate("name2formula", ion);
    }
  }

  _chargeChoiceLabel(ion) {
    const n = Math.abs(ion.charge);
    const sign = ion.charge > 0 ? "+" : "−";
    return `${n === 1 ? "" : n}${sign}(${n}価の${ion.charge > 0 ? "陽" : "陰"}イオン)`;
  }

  /** 同タイプ優先のひっかけ選択肢を3つ選ぶ */
  _distractors(ion, field) {
    const sameType = IonDB.all().filter((x) => x.id !== ion.id && x.type === ion.type);
    const others = IonDB.all().filter((x) => x.id !== ion.id && x.type !== ion.type);
    // 同価数のものを優先的に混ぜると難易度UP
    const sameValence = sameType.filter((x) => x.valence === ion.valence);
    const rest = sameType.filter((x) => x.valence !== ion.valence);
    const pool = [...this._shuffle(sameValence), ...this._shuffle(rest), ...this._shuffle(others)];
    const picked = [];
    const seen = new Set([ion[field]]);
    for (const c of pool) {
      if (!seen.has(c[field])) { seen.add(c[field]); picked.push(c); }
      if (picked.length >= 3) break;
    }
    return picked;
  }

  /* ---------- 描画 ---------- */
  _render() {
    const q = this.currentQ;
    this.el.feedback.className = "feedback-banner";
    this.el.feedback.innerHTML = "";

    // パネルをアニメーションでリフレッシュ
    this.el.questionPanel.classList.remove("anim-flip-in");
    void this.el.questionPanel.offsetWidth;
    this.el.questionPanel.classList.add("anim-flip-in");

    this.el.qType.textContent = q.typeLabel;
    this.el.qMain.innerHTML = q.mainHTML;
    this.el.qSub.textContent = q.subText;

    // HUD
    this.el.hudQ.textContent = this.isTimeAttack ? `${this.qIndex}問目` : `${this.qIndex} / ${this.totalQuestions}`;
    this.el.hudScore.textContent = this.score;
    this._renderCombo();

    // プログレスバー
    if (!this.isTimeAttack) {
      this.el.progress.style.width = ((this.qIndex - 1) / this.totalQuestions) * 100 + "%";
    }

    if (q.typing) {
      this.el.choices.style.display = "none";
      this.el.typingArea.style.display = "flex";
      this.el.typingInput.value = "";
      this.el.typingInput.disabled = false;
      this.el.typingSubmit.disabled = false;
      setTimeout(() => this.el.typingInput.focus(), 80);
    } else {
      this.el.typingArea.style.display = "none";
      this.el.choices.style.display = "grid";
      this.el.choices.innerHTML = "";
      q.choices.forEach((c, i) => {
        const btn = document.createElement("button");
        btn.className = "choice-btn anim-fade-in-up";
        btn.style.animationDelay = i * 0.07 + "s";
        btn.innerHTML = c.html;
        btn.addEventListener("click", (e) => { FX.ripple(e, btn); this._answerChoice(btn, c.correct); });
        this.el.choices.appendChild(btn);
      });
    }
  }

  _renderCombo() {
    const wrap = this.el.hudCombo;
    wrap.innerHTML = this.combo > 1
      ? `<i class="fa-solid fa-fire"></i> ${this.combo}`
      : `<i class="fa-solid fa-fire" style="opacity:0.35"></i> -`;
    wrap.classList.toggle("on-fire", this.combo >= 5);
    if (this.combo > 1) {
      wrap.classList.remove("anim-combo");
      void wrap.offsetWidth;
      wrap.classList.add("anim-combo");
    }
  }

  /* ---------- 回答処理 ---------- */
  _answerChoice(btn, correct) {
    if (this.locked) return;
    this.locked = true;

    const buttons = Array.from(this.el.choices.children);
    buttons.forEach((b) => (b.disabled = true));
    if (correct) btn.classList.add("correct");
    else {
      btn.classList.add("wrong");
      buttons.forEach((b, i) => {
        if (this.currentQ.choices[i].correct) b.classList.add("correct");
      });
    }
    this._processResult(correct);
  }

  _bindTyping() {
    if (!this.el.typingInput) return;
    const submit = () => {
      if (this.locked || !this.currentQ || !this.currentQ.typing) return;
      const val = this.el.typingInput.value;
      if (!val.trim()) return;
      this.locked = true;
      this.el.typingInput.disabled = true;
      this.el.typingSubmit.disabled = true;
      const norm = IonDB.normalizePlain(val);
      const ok = IonDB.acceptedAnswers(this.currentQ.ion).includes(norm);
      this._processResult(ok);
    };
    this.el.typingSubmit.addEventListener("click", submit);
    this.el.typingInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); submit(); }
    });
  }

  _processResult(correct) {
    const timeMs = Date.now() - this.questionStart;
    const ion = this.currentQ.ion;

    // 記録
    this.records.push({
      id: "r_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      session_id: this.sessionId,
      ion_id: ion.id,
      ion_name: ion.name,
      mode: this.mode,
      correct,
      time_ms: timeMs,
      answered_at: new Date().toISOString(),
    });
    Store.recordIonResult(ion.id, correct);

    if (correct) {
      this.correctCount++;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      // スコア: 基本100 + コンボボーナス + スピードボーナス
      const comboBonus = Math.min(this.combo - 1, 10) * 12;
      const speedBonus = Math.max(0, Math.round((6000 - Math.min(timeMs, 6000)) / 6000 * 50));
      this.score += 100 + comboBonus + speedBonus;
      if (this.combo >= 3) FX.soundCombo(this.combo); else FX.soundCorrect();
      this._showFeedback(true, `正解! +${100 + comboBonus + speedBonus}pt`, ion);
    } else {
      this.combo = 0;
      FX.soundWrong();
      this.el.questionPanel.classList.add("anim-shake");
      setTimeout(() => this.el.questionPanel.classList.remove("anim-shake"), 550);
      this._showFeedback(false, "不正解…", ion);
    }

    this.el.hudScore.textContent = this.score;
    this._renderCombo();

    const delay = correct ? 950 : 1900;
    setTimeout(() => this.nextQuestion(), this.isTimeAttack ? Math.min(delay, 1100) : delay);
  }

  _showFeedback(good, msg, ion) {
    const fb = this.el.feedback;
    fb.className = "feedback-banner show " + (good ? "good" : "bad");
    fb.innerHTML = good
      ? `<i class="fa-solid fa-circle-check"></i> <span>${msg}</span>`
      : `<i class="fa-solid fa-circle-xmark"></i> <span>${msg} 正解は <strong style="margin:0 4px;">${this.currentQ.answerHTML}</strong>(${ion.name})</span>`;
  }

  /* ---------- 終了 ---------- */
  async finish() {
    if (this.finished) return;
    this.finished = true;
    if (this.timerInterval) clearInterval(this.timerInterval);

    const total = this.records.length;
    const accuracy = total ? Math.round((this.correctCount / total) * 1000) / 10 : 0;
    const duration = Math.round((Date.now() - this.startTime) / 1000);

    const session = {
      id: this.sessionId,
      mode: this.mode,
      score: this.score,
      correct_count: this.correctCount,
      total_count: total,
      accuracy,
      max_combo: this.maxCombo,
      duration_sec: duration,
      played_at: new Date().toISOString(),
    };

    // 保存(非同期・失敗してもUIは進める)
    Store.saveSession(session);
    Store.saveQuestionRecords(this.records);
    const isNewBest = Store.updateBestScore(this.mode, this.score);

    // 結果表示
    this._showResult(session, accuracy, isNewBest);

    // 実績チェック
    const history = await Store.fetchSessions();
    if (!history.find((s) => s.id === session.id)) history.push(session);
    const newAch = await Achievements.checkOnQuizComplete(session, history);
    if (newAch.length) Achievements.showToasts(newAch);
  }

  _rank(accuracy) {
    if (accuracy >= 100) return { label: "S", color: "var(--grad-gold)", msg: "完璧!イオンマスター!" };
    if (accuracy >= 90)  return { label: "A", color: "var(--grad-main)", msg: "素晴らしい!あと一歩で完璧!" };
    if (accuracy >= 75)  return { label: "B", color: "var(--grad-success)", msg: "良い調子!繰り返して定着させよう" };
    if (accuracy >= 50)  return { label: "C", color: "linear-gradient(135deg,#fbbf24,#fb923c)", msg: "まだ伸びしろあり!学習モードで復習しよう" };
    return { label: "D", color: "var(--grad-danger)", msg: "基礎から学習モードでじっくり確認しよう" };
  }

  _showResult(session, accuracy, isNewBest) {
    FX.soundFinish();
    if (accuracy >= 80) FX.confetti(accuracy >= 100 ? 160 : 90);

    this.el.quizStage.style.display = "none";
    const stage = this.el.resultStage;
    stage.style.display = "block";

    const rank = this._rank(accuracy);
    const avgTime = session.total_count
      ? (this.records.reduce((s, r) => s + r.time_ms, 0) / session.total_count / 1000).toFixed(1)
      : "0.0";

    stage.innerHTML = `
      <section class="result-panel glass glass-shine anim-scale-pop" aria-label="クイズ結果">
        <p class="text-secondary" style="letter-spacing:0.15em; font-size:0.85rem;">RESULT — ${MODE_META[this.mode].label}</p>
        <div class="result-rank" style="background:${rank.color}; -webkit-background-clip:text; background-clip:text; -webkit-text-fill-color:transparent;">${rank.label}</div>
        <p style="font-weight:700; font-size:1.05rem;">${rank.msg}</p>
        ${isNewBest ? `<p class="glass-chip chip-amber" style="margin-top:12px;"><i class="fa-solid fa-trophy"></i> 自己ベスト更新!</p>` : ""}
        <div class="result-stats">
          <div class="rs-item"><div class="rs-value grad-text" id="rv-score">0</div><div class="rs-label">スコア</div></div>
          <div class="rs-item"><div class="rs-value" id="rv-acc" style="color:var(--accent-emerald)">0%</div><div class="rs-label">正答率</div></div>
          <div class="rs-item"><div class="rs-value" style="color:var(--accent-cyan)">${session.correct_count} / ${session.total_count}</div><div class="rs-label">正解数</div></div>
          <div class="rs-item"><div class="rs-value" style="color:var(--accent-amber)"><i class="fa-solid fa-fire" style="font-size:0.8em;"></i> ${session.max_combo}</div><div class="rs-label">最大コンボ</div></div>
          <div class="rs-item"><div class="rs-value" style="color:var(--accent-violet)">${avgTime}s</div><div class="rs-label">平均回答時間</div></div>
        </div>
        ${this._wrongListHTML()}
        <div style="display:flex; gap:12px; justify-content:center; flex-wrap:wrap; margin-top:8px;">
          <button class="glass-btn btn-primary btn-lg" onclick="location.reload()"><i class="fa-solid fa-rotate-right"></i> もう一度</button>
          <a class="glass-btn" href="index.html"><i class="fa-solid fa-house"></i> ホームへ</a>
          <a class="glass-btn" href="stats.html"><i class="fa-solid fa-chart-line"></i> 統計を見る</a>
        </div>
      </section>`;

    // カウントアップ演出
    setTimeout(() => {
      FX.countUp(document.getElementById("rv-score"), session.score, { duration: 1100 });
      FX.countUp(document.getElementById("rv-acc"), accuracy, { duration: 1100, suffix: "%", decimals: accuracy % 1 ? 1 : 0 });
    }, 250);
  }

  _wrongListHTML() {
    const wrongs = this.records.filter((r) => !r.correct);
    if (!wrongs.length) return "";
    const seen = new Set();
    const items = wrongs.filter((r) => !seen.has(r.ion_id) && seen.add(r.ion_id)).map((r) => {
      const ion = IonDB.byId(r.ion_id);
      return `<span class="glass-chip" style="font-size:0.88rem; padding:0.5em 1em;"><span class="formula">${ion.formulaHTML}</span>&nbsp; ${ion.name}</span>`;
    }).join(" ");
    return `
      <div style="margin: 6px 0 26px;">
        <p style="font-size:0.85rem; color:var(--text-secondary); margin-bottom:12px;"><i class="fa-solid fa-book-open"></i> 間違えたイオン(復習しよう)</p>
        <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center;">${items}</div>
      </div>`;
  }
}

window.QuizEngine = QuizEngine;
window.MODE_META = MODE_META;
