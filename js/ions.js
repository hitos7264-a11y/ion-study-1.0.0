/* ============================================================
   ions.js — イオンデータベース
   教科書「表5 イオンの価数と陽イオン・陰イオン」より作成
   ============================================================ */

const IONS = [
  // ---------- 1価 陽イオン ----------
  { id: "h",      name: "水素イオン",        formulaHTML: "H<sup>+</sup>",                plain: "H+",        charge: 1,  valence: 1, type: "cation", poly: false },
  { id: "li",     name: "リチウムイオン",    formulaHTML: "Li<sup>+</sup>",               plain: "Li+",       charge: 1,  valence: 1, type: "cation", poly: false },
  { id: "na",     name: "ナトリウムイオン",  formulaHTML: "Na<sup>+</sup>",               plain: "Na+",       charge: 1,  valence: 1, type: "cation", poly: false },
  { id: "k",      name: "カリウムイオン",    formulaHTML: "K<sup>+</sup>",                plain: "K+",        charge: 1,  valence: 1, type: "cation", poly: false },
  { id: "cu1",    name: "銅(Ⅰ)イオン",      formulaHTML: "Cu<sup>+</sup>",               plain: "Cu+",       charge: 1,  valence: 1, type: "cation", poly: false },
  { id: "ag",     name: "銀イオン",          formulaHTML: "Ag<sup>+</sup>",               plain: "Ag+",       charge: 1,  valence: 1, type: "cation", poly: false },
  { id: "nh4",    name: "アンモニウムイオン", formulaHTML: "NH<sub>4</sub><sup>+</sup>",  plain: "NH4+",      charge: 1,  valence: 1, type: "cation", poly: true  },
  { id: "h3o",    name: "オキソニウムイオン", formulaHTML: "H<sub>3</sub>O<sup>+</sup>",  plain: "H3O+",      charge: 1,  valence: 1, type: "cation", poly: true  },

  // ---------- 1価 陰イオン ----------
  { id: "f",      name: "フッ化物イオン",    formulaHTML: "F<sup>−</sup>",                plain: "F-",        charge: -1, valence: 1, type: "anion",  poly: false },
  { id: "cl",     name: "塩化物イオン",      formulaHTML: "Cl<sup>−</sup>",               plain: "Cl-",       charge: -1, valence: 1, type: "anion",  poly: false },
  { id: "br",     name: "臭化物イオン",      formulaHTML: "Br<sup>−</sup>",               plain: "Br-",       charge: -1, valence: 1, type: "anion",  poly: false },
  { id: "i",      name: "ヨウ化物イオン",    formulaHTML: "I<sup>−</sup>",                plain: "I-",        charge: -1, valence: 1, type: "anion",  poly: false },
  { id: "oh",     name: "水酸化物イオン",    formulaHTML: "OH<sup>−</sup>",               plain: "OH-",       charge: -1, valence: 1, type: "anion",  poly: true  },
  { id: "hco3",   name: "炭酸水素イオン",    formulaHTML: "HCO<sub>3</sub><sup>−</sup>",  plain: "HCO3-",     charge: -1, valence: 1, type: "anion",  poly: true  },
  { id: "no3",    name: "硝酸イオン",        formulaHTML: "NO<sub>3</sub><sup>−</sup>",   plain: "NO3-",      charge: -1, valence: 1, type: "anion",  poly: true  },
  { id: "ch3coo", name: "酢酸イオン",        formulaHTML: "CH<sub>3</sub>COO<sup>−</sup>", plain: "CH3COO-",  charge: -1, valence: 1, type: "anion",  poly: true  },

  // ---------- 2価 陽イオン ----------
  { id: "mg",     name: "マグネシウムイオン", formulaHTML: "Mg<sup>2+</sup>",             plain: "Mg2+",      charge: 2,  valence: 2, type: "cation", poly: false },
  { id: "ca",     name: "カルシウムイオン",  formulaHTML: "Ca<sup>2+</sup>",              plain: "Ca2+",      charge: 2,  valence: 2, type: "cation", poly: false },
  { id: "zn",     name: "亜鉛イオン",        formulaHTML: "Zn<sup>2+</sup>",              plain: "Zn2+",      charge: 2,  valence: 2, type: "cation", poly: false },
  { id: "fe2",    name: "鉄(Ⅱ)イオン",      formulaHTML: "Fe<sup>2+</sup>",              plain: "Fe2+",      charge: 2,  valence: 2, type: "cation", poly: false },
  { id: "cu2",    name: "銅(Ⅱ)イオン",      formulaHTML: "Cu<sup>2+</sup>",              plain: "Cu2+",      charge: 2,  valence: 2, type: "cation", poly: false },

  // ---------- 2価 陰イオン ----------
  { id: "o",      name: "酸化物イオン",      formulaHTML: "O<sup>2−</sup>",               plain: "O2-",       charge: -2, valence: 2, type: "anion",  poly: false },
  { id: "s",      name: "硫化物イオン",      formulaHTML: "S<sup>2−</sup>",               plain: "S2-",       charge: -2, valence: 2, type: "anion",  poly: false },
  { id: "co3",    name: "炭酸イオン",        formulaHTML: "CO<sub>3</sub><sup>2−</sup>",  plain: "CO32-",     charge: -2, valence: 2, type: "anion",  poly: true  },
  { id: "so4",    name: "硫酸イオン",        formulaHTML: "SO<sub>4</sub><sup>2−</sup>",  plain: "SO42-",     charge: -2, valence: 2, type: "anion",  poly: true  },
  { id: "cr2o7",  name: "ニクロム酸イオン",  formulaHTML: "Cr<sub>2</sub>O<sub>7</sub><sup>2−</sup>", plain: "Cr2O72-", charge: -2, valence: 2, type: "anion", poly: true },

  // ---------- 3価 陽イオン ----------
  { id: "al",     name: "アルミニウムイオン", formulaHTML: "Al<sup>3+</sup>",             plain: "Al3+",      charge: 3,  valence: 3, type: "cation", poly: false },
  { id: "fe3",    name: "鉄(Ⅲ)イオン",      formulaHTML: "Fe<sup>3+</sup>",              plain: "Fe3+",      charge: 3,  valence: 3, type: "cation", poly: false },

  // ---------- 3価 陰イオン ----------
  { id: "po4",    name: "リン酸イオン",      formulaHTML: "PO<sub>4</sub><sup>3−</sup>",  plain: "PO43-",     charge: -3, valence: 3, type: "anion",  poly: true  },
];

/* ---------- ユーティリティ ---------- */
const IonDB = {
  all: () => IONS.slice(),
  byId: (id) => IONS.find((x) => x.id === id) || null,
  cations: () => IONS.filter((x) => x.type === "cation"),
  anions:  () => IONS.filter((x) => x.type === "anion"),
  poly:    () => IONS.filter((x) => x.poly),
  mono:    () => IONS.filter((x) => !x.poly),
  byValence: (v) => IONS.filter((x) => x.valence === v),

  // 価数表示テキスト
  chargeLabel(ion) {
    const sign = ion.charge > 0 ? "+" : "−";
    const n = Math.abs(ion.charge);
    return `${n}価の${ion.type === "cation" ? "陽" : "陰"}イオン (${n === 1 ? "" : n}${sign})`;
  },

  // タイピング判定の正規化:大小文字・全角半角・記号の揺れを吸収
  normalizePlain(str) {
    if (!str) return "";
    return String(str)
      .trim()
      .replace(/[０-９ａ-ｚＡ-Ｚ＋－]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .replace(/[‐‑–—−ー]/g, "-")
      .replace(/\s+/g, "")
      .replace(/[\^_(){}\[\]]/g, "")
      .toUpperCase();
  },

  // 正答候補(plain 形式)を返す: 電荷数字の有無の揺れを許容
  acceptedAnswers(ion) {
    const out = new Set();
    out.add(this.normalizePlain(ion.plain));
    // "O2-" ⇔ "O-2" のような揺れ
    const m = ion.plain.match(/^(.*?)(\d?)([+-])$/);
    if (m) {
      const [, body, num, sign] = m;
      out.add(this.normalizePlain(`${body}${sign}${num}`));
      if (num === "") out.add(this.normalizePlain(`${body}1${sign}`));
    }
    return Array.from(out);
  },
};

// グローバル公開
window.IONS = IONS;
window.IonDB = IonDB;
