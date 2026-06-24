/* ============================================================
   storage.js — データ永続化レイヤー
   ・RESTful Table API(tables/quiz_sessions, tables/question_records)
   ・localStorage(設定 / 実績 / イオン別統計のキャッシュ)
   ============================================================ */

const Store = {
  LS_KEYS: {
    settings: "ionquiz_settings",
    achievements: "ionquiz_achievements",
    ionStats: "ionquiz_ion_stats",
    streak: "ionquiz_streak",
    bestScores: "ionquiz_best_scores",
  },

  /* ============ localStorage ============ */
  _get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  },
  _set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  },

  /* ---------- 設定 ---------- */
  getSettings() {
    return Object.assign(
      { sound: true, questionCount: 10, choiceCount: 4 },
      this._get(this.LS_KEYS.settings, {})
    );
  },
  saveSettings(s) { this._set(this.LS_KEYS.settings, s); },

  /* ---------- イオン別統計 ---------- */
  getIonStats() { return this._get(this.LS_KEYS.ionStats, {}); },
  recordIonResult(ionId, correct) {
    const stats = this.getIonStats();
    if (!stats[ionId]) stats[ionId] = { correct: 0, total: 0 };
    stats[ionId].total += 1;
    if (correct) stats[ionId].correct += 1;
    this._set(this.LS_KEYS.ionStats, stats);
  },

  /* ---------- 実績 ---------- */
  getUnlockedAchievements() { return this._get(this.LS_KEYS.achievements, []); },
  unlockAchievement(id) {
    const list = this.getUnlockedAchievements();
    if (!list.includes(id)) {
      list.push(id);
      this._set(this.LS_KEYS.achievements, list);
      return true; // 新規解除
    }
    return false;
  },

  /* ---------- 連続学習日数 ---------- */
  updateStreak() {
    const today = new Date().toISOString().slice(0, 10);
    const st = this._get(this.LS_KEYS.streak, { last: null, days: 0 });
    if (st.last === today) return st.days;
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    st.days = st.last === yesterday ? st.days + 1 : 1;
    st.last = today;
    this._set(this.LS_KEYS.streak, st);
    return st.days;
  },
  getStreak() {
    const st = this._get(this.LS_KEYS.streak, { last: null, days: 0 });
    const today = new Date().toISOString().slice(0, 10);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    return (st.last === today || st.last === yesterday) ? st.days : 0;
  },

  /* ---------- ベストスコア ---------- */
  getBestScores() { return this._get(this.LS_KEYS.bestScores, {}); },
  updateBestScore(mode, score) {
    const best = this.getBestScores();
    if (!best[mode] || score > best[mode]) {
      best[mode] = score;
      this._set(this.LS_KEYS.bestScores, best);
      return true; // 新記録
    }
    return false;
  },

  /* ============ RESTful Table API ============ */
  async saveSession(session) {
    try {
      const res = await fetch("tables/quiz_sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(session),
      });
      return await res.json();
    } catch (e) {
      console.warn("セッション保存に失敗:", e);
      return null;
    }
  },

  async saveQuestionRecords(records) {
    // 並列でPOST(失敗してもアプリは継続)
    const jobs = records.map((r) =>
      fetch("tables/question_records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(r),
      }).catch(() => null)
    );
    try { await Promise.all(jobs); } catch (e) {}
  },

  async fetchSessions(limit = 1000) {
    try {
      const res = await fetch(`tables/quiz_sessions?limit=${limit}&sort=played_at`);
      const json = await res.json();
      return (json.data || []).filter((r) => !r.deleted);
    } catch (e) {
      console.warn("セッション取得に失敗:", e);
      return [];
    }
  },

  async fetchQuestionRecords(limit = 1000) {
    try {
      const res = await fetch(`tables/question_records?limit=${limit}`);
      const json = await res.json();
      return (json.data || []).filter((r) => !r.deleted);
    } catch (e) {
      console.warn("回答記録取得に失敗:", e);
      return [];
    }
  },
};

window.Store = Store;
