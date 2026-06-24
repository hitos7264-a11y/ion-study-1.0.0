/* ============================================================
   achievements.js — 実績(アチーブメント)システム
   ============================================================ */

const ACHIEVEMENTS = [
  { id: "first_quiz",    icon: "fa-flag-checkered", color: "icon-cyan",    name: "はじめの一歩",     desc: "初めてクイズを完了する" },
  { id: "perfect",       icon: "fa-crown",          color: "icon-amber",   name: "パーフェクト!",   desc: "1回のクイズで全問正解する" },
  { id: "combo_5",       icon: "fa-fire",           color: "icon-rose",    name: "コンボ・スターター", desc: "5コンボを達成する" },
  { id: "combo_10",      icon: "fa-fire-flame-curved", color: "icon-rose", name: "燃え上がる炎",     desc: "10コンボを達成する" },
  { id: "sessions_5",    icon: "fa-seedling",       color: "icon-emerald", name: "学習の芽",        desc: "クイズを5回完了する" },
  { id: "sessions_20",   icon: "fa-tree",           color: "icon-emerald", name: "継続は力なり",     desc: "クイズを20回完了する" },
  { id: "questions_100", icon: "fa-layer-group",    color: "icon-blue",    name: "百戦錬磨",        desc: "累計100問に回答する" },
  { id: "questions_500", icon: "fa-mountain",       color: "icon-violet",  name: "イオンの山を越えて", desc: "累計500問に回答する" },
  { id: "typing_master", icon: "fa-keyboard",       color: "icon-cyan",    name: "タイピングマスター", desc: "タイピングモードで90%以上の正答率を出す" },
  { id: "speed_demon",   icon: "fa-bolt",           color: "icon-amber",   name: "電光石火",        desc: "タイムアタックで15問以上正解する" },
  { id: "poly_expert",   icon: "fa-atom",           color: "icon-violet",  name: "多原子イオン博士", desc: "多原子イオンモードで全問正解する" },
  { id: "all_modes",     icon: "fa-compass",        color: "icon-blue",    name: "全モード制覇",     desc: "すべてのクイズモードをプレイする" },
  { id: "streak_3",      icon: "fa-calendar-check", color: "icon-emerald", name: "三日坊主卒業",     desc: "3日連続で学習する" },
  { id: "streak_7",      icon: "fa-calendar-star",  color: "icon-amber",   name: "週間チャンピオン", desc: "7日連続で学習する" },
  { id: "night_owl",     icon: "fa-moon",           color: "icon-violet",  name: "夜更かし科学者",   desc: "22時以降にクイズを完了する" },
  { id: "early_bird",    icon: "fa-sun",            color: "icon-amber",   name: "朝活マスター",     desc: "朝7時前にクイズを完了する" },
];

const Achievements = {
  list: ACHIEVEMENTS,

  /** クイズ完了時にチェックし、新規解除分の配列を返す */
  async checkOnQuizComplete(session, history) {
    const unlocked = [];
    const tryUnlock = (id) => { if (Store.unlockAchievement(id)) unlocked.push(this.byId(id)); };

    tryUnlock("first_quiz");
    if (session.total_count > 0 && session.correct_count === session.total_count) tryUnlock("perfect");
    if (session.max_combo >= 5) tryUnlock("combo_5");
    if (session.max_combo >= 10) tryUnlock("combo_10");
    if (session.mode === "typing" && session.accuracy >= 90) tryUnlock("typing_master");
    if (session.mode === "timeattack" && session.correct_count >= 15) tryUnlock("speed_demon");
    if (session.mode === "poly" && session.correct_count === session.total_count && session.total_count > 0) tryUnlock("poly_expert");

    const hour = new Date().getHours();
    if (hour >= 22) tryUnlock("night_owl");
    if (hour < 7) tryUnlock("early_bird");

    const streak = Store.getStreak();
    if (streak >= 3) tryUnlock("streak_3");
    if (streak >= 7) tryUnlock("streak_7");

    // 履歴ベースの実績
    const sessions = history || (await Store.fetchSessions());
    if (sessions.length >= 5) tryUnlock("sessions_5");
    if (sessions.length >= 20) tryUnlock("sessions_20");
    const totalQ = sessions.reduce((s, x) => s + (x.total_count || 0), 0);
    if (totalQ >= 100) tryUnlock("questions_100");
    if (totalQ >= 500) tryUnlock("questions_500");
    const modes = new Set(sessions.map((x) => x.mode));
    const ALL_MODES = ["name2formula", "formula2name", "typing", "charge", "poly", "timeattack", "mixed"];
    if (ALL_MODES.every((m) => modes.has(m))) tryUnlock("all_modes");

    return unlocked;
  },

  byId(id) { return ACHIEVEMENTS.find((a) => a.id === id) || null; },

  /** 実績解除トーストを順番に表示 */
  showToasts(achievements) {
    achievements.forEach((a, i) => {
      setTimeout(() => this._toast(a), i * 2600);
    });
  },

  _toast(a) {
    if (!a) return;
    FX.soundUnlock();
    const el = document.createElement("aside");
    el.className = "achievement-toast glass glass-shine";
    el.setAttribute("role", "status");
    el.innerHTML = `
      <span class="glass-icon ${a.color}" style="animation: badge-unlock 0.7s cubic-bezier(0.34,1.56,0.64,1) both;">
        <i class="fa-solid ${a.icon}"></i>
      </span>
      <div>
        <div style="font-size:0.72rem; letter-spacing:0.1em; color:var(--accent-amber); font-weight:700;">🏆 実績解除!</div>
        <div style="font-weight:800; margin-top:2px;">${a.name}</div>
        <div style="font-size:0.78rem; color:var(--text-secondary); margin-top:2px;">${a.desc}</div>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    setTimeout(() => {
      el.classList.remove("show");
      setTimeout(() => el.remove(), 600);
    }, 2300);
  },
};

window.Achievements = Achievements;
