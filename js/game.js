"use strict";
// かんじバトル ～3年生の ぼうけん～
const SAVE_KEY = "kanjibattle.grade3.v1";
const STAGE_SIZE = 20;
const STAGES = [
  { name: "はじまりの森", em: "🌳", boss: "👹", bossName: "ドロンおに" },
  { name: "ひかりの草原", em: "🌼", boss: "🐗", bossName: "いのしし大王" },
  { name: "ささやきの湖", em: "🏞️", boss: "🐊", bossName: "ワニぼう" },
  { name: "ほのおの火山", em: "🌋", boss: "🐲", bossName: "ファイアドラゴン" },
  { name: "ひえひえの雪山", em: "🏔️", boss: "⛄", bossName: "ゆきだるま魔王" },
  { name: "ざわめく港町", em: "⚓", boss: "🐙", bossName: "クラーケン" },
  { name: "ふしぎな砂ばく", em: "🏜️", boss: "🦂", bossName: "サソリ将軍" },
  { name: "くものうえの城", em: "🏰", boss: "🦅", bossName: "ゴールドイーグル" },
  { name: "やみの洞くつ", em: "🕳️", boss: "🦇", bossName: "ナイトバット" },
  { name: "かんじ魔王の城", em: "👑", boss: "😈", bossName: "かんじ魔王" },
].map((s, i) => ({ ...s, ids: Array.from({ length: STAGE_SIZE }, (_, j) => i * STAGE_SIZE + j) }));
const HEROES = ["🧒", "👦", "👧", "🧙", "🦸", "🥷"];
const K = KANJI_GRADE3;

// ---------- save data ----------
function freshSave() { return { name: "", hero: "🧒", exp: 0, stars: {}, mastery: {} }; }
let save = (() => {
  try { return { ...freshSave(), ...JSON.parse(localStorage.getItem(SAVE_KEY) || "{}") }; }
  catch { return freshSave(); }
})();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {} }
const levelOf = exp => Math.floor(Math.sqrt(exp / 40)) + 1;
const maxHp = () => Math.min(6, 3 + Math.floor((levelOf(save.exp) - 1) / 3));
const m = id => save.mastery[id] || (save.mastery[id] = { ok: 0, ng: 0, streak: 0 });
const mastered = id => m(id).streak >= 2;
const unlocked = i => i === 0 || (save.stars[i - 1] || 0) > 0;

// ---------- helpers ----------
const $app = document.getElementById("app");
const el = (tag, attrs = {}, ...kids) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null) continue;
    if (k === "class") e.className = v; else if (k.startsWith("on")) e[k] = v; else e.setAttribute(k, v);
  }
  for (const c of kids.flat()) if (c != null) e.append(c.nodeType ? c : document.createTextNode(c));
  return e;
};
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const show = node => { $app.replaceChildren(el("div", { class: "screen" }, node)); window.scrollTo(0, 0); };

let actx;
function beep(freqs, dur = 0.12) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    freqs.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = "square"; o.frequency.value = f; g.gain.value = 0.06;
      o.connect(g); g.connect(actx.destination);
      const t = actx.currentTime + i * dur; o.start(t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.stop(t + dur);
    });
  } catch {}
}
const sfx = { ok: () => beep([660, 880]), ng: () => beep([220, 160], 0.18), win: () => beep([523, 659, 784, 1047], 0.14) };

// ---------- screens ----------
function titleScreen() {
  if (save.name) return mapScreen();
  const input = el("input", { type: "text", maxlength: "8", placeholder: "なまえを いれてね" });
  let hero = save.hero;
  const heroRow = el("div", { class: "center" });
  const drawHeroes = () => heroRow.replaceChildren(...HEROES.map(h =>
    el("button", { class: h === hero ? "" : "ghost", style: "font-size:2rem;margin:4px", onclick: () => { hero = h; drawHeroes(); } }, h)));
  drawHeroes();
  show(el("div", { class: "stack" },
    el("h1", {}, "かんじバトル"), el("div", { class: "center" }, "～ 3年生の ぼうけん ～"),
    el("div", { class: "hero-big" }, "⚔️"),
    el("div", { class: "center" }, "きみは かんじ村の ゆうしゃ！", el("br"), "かんじ魔王を たおして 200この かんじを とりもどそう！"),
    heroRow, input,
    el("button", { onclick: () => { save.name = input.value.trim() || "ゆうしゃ"; save.hero = hero; persist(); mapScreen(); } }, "ぼうけん スタート！")));
}

function mapScreen() {
  const lv = levelOf(save.exp), base = 40 * (lv - 1) ** 2, next = 40 * lv ** 2;
  const total = K.filter(k => mastered(k.id)).length;
  const grid = el("div", { class: "map" }, STAGES.map((s, i) => {
    const open = unlocked(i), st = save.stars[i] || 0;
    return el("button", { class: "stage" + (open ? "" : " locked"), disabled: open ? null : "", onclick: () => battleScreen(i) },
      el("div", { class: "em" }, open ? s.em : "🔒"),
      el("b", {}, `${i + 1}. ${s.name}`),
      el("small", {}, `${K[s.ids[0]].kanji}〜${K[s.ids[STAGE_SIZE - 1]].kanji} の かんじ`),
      el("div", { class: "stars" }, "★".repeat(st) + "☆".repeat(3 - st)));
  }));
  show(el("div", { class: "stack" },
    el("div", { class: "card" },
      el("div", { class: "bar" }, el("span", {}, `${save.hero} ${save.name}`), el("span", {}, `Lv.${lv}`), el("span", {}, `❤️ ${maxHp()}`)),
      el("div", { class: "meter exp" }, el("i", { style: `width:${Math.min(100, (save.exp - base) / (next - base) * 100)}%` })),
      el("div", { class: "center", style: "font-size:.85rem;margin-top:6px" }, `おぼえた かんじ ${total} / ${K.length}`)),
    el("h2", {}, "ぼうけんの ちず"), grid,
    el("div", { class: "bar" },
      el("button", { class: "sub", onclick: notebookScreen }, "📖 かんじノート"),
      el("button", { class: "ghost", onclick: () => { if (confirm("さいしょから やりなおす？")) { save = freshSave(); persist(); titleScreen(); } } }, "リセット"))));
}

function notebookScreen() {
  const items = K.map(k => {
    const s = m(k.id);
    const cls = s.streak >= 2 ? "m2" : s.ng > s.ok ? "weak" : s.ok + s.ng > 0 ? "m1" : "m0";
    return el("div", { class: "k " + cls }, k.kanji, el("small", {}, k.reading));
  });
  show(el("div", { class: "stack" }, el("h2", {}, "📖 かんじノート"),
    el("div", { class: "center", style: "font-size:.8rem" }, "みどり=おぼえた  きいろ=れんしゅうちゅう  あか=にがて  うすい=まだ"),
    el("div", { class: "list" }, items), el("button", { onclick: mapScreen }, "もどる")));
}

// ---------- battle ----------
function pickQuestions(stage, n) {
  // にがてな かんじを おおめに えらぶ
  const w = stage.ids.map(id => { const s = m(id); return { id, w: 1 + s.ng * 2 - Math.min(s.streak, 3) * 0.5 + Math.random() }; });
  return w.sort((a, b) => b.w - a.w).slice(0, n).map(x => x.id);
}
function makeQuestion(id) {
  const k = K[id], s = m(id);
  if (s.streak >= 1 && Math.random() < 0.3) { // 書き取り
    return { id, write: true, prompt: "□に あてはまる かんじを かこう！",
      blank: k.word.split(k.kanji).join("□"), reading: k.reading };
  }
  const kaki = s.streak >= 1 && Math.random() < 0.5; // よみ→かんじ
  const pool = shuffle(K.filter(o => o.id !== id && o.reading !== k.reading));
  const picks = [];
  // おなじ ながさの よみを ゆうせんして まぎらわしく する
  for (const o of pool.sort((a, b) => Math.abs(a.reading.length - k.reading.length) - Math.abs(b.reading.length - k.reading.length) + (Math.random() - .5) * 2)) {
    const key = kaki ? o.word : o.reading;
    if (key !== (kaki ? k.word : k.reading) && !picks.some(p => (kaki ? p.word : p.reading) === key)) picks.push(o);
    if (picks.length === 3) break;
  }
  const opts = shuffle([k, ...picks]);
  return kaki
    ? { id, kaki: true, prompt: "この よみの かんじは どれ？", big: k.reading, opts: opts.map(o => ({ text: o.word, ok: o.id === id })) }
    : { id, kaki: false, prompt: "あかい かんじの よみは どれ？", word: k, opts: opts.map(o => ({ text: o.reading, ok: o.id === id })) };
}

function battleScreen(si) {
  const stage = STAGES[si];
  const total = 10;
  let queue = pickQuestions(stage, total);
  let monsterHp = total, hp = maxHp(), hpMax = hp, combo = 0, bestCombo = 0, miss = 0, gained = 0, locked = false;
  const hearts = el("span", { class: "hearts" }), mon = el("div", { class: "fighter monster" }, stage.boss);
  const hero = el("div", { class: "fighter" }, save.hero), arena = el("div", { class: "arena" }, hero, mon);
  const monBar = el("i", { style: "width:100%" }), comboEl = el("span", {}), qBox = el("div", { class: "q" });
  const choices = el("div", { class: "choices" }), msg = el("div", { class: "msg" });
  const drawTop = () => { hearts.textContent = "❤️".repeat(hp) + "🖤".repeat(hpMax - hp); comboEl.textContent = combo > 1 ? `🔥 ${combo}れんぞく！` : ""; monBar.style.width = monsterHp / total * 100 + "%"; };
  const fx = (t, color) => { const f = el("div", { class: "fx", style: `color:${color}` }, t); arena.append(f); setTimeout(() => f.remove(), 800); };
  const anim = (node, cls) => { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); };

  function next() {
    locked = false; msg.textContent = "";
    const q = makeQuestion(queue[0]);
    if (q.write) return writeQuestion(q);
    qBox.replaceChildren(el("div", { class: "prompt" }, q.prompt),
      q.kaki ? el("div", { class: "word", style: "font-size:2.2rem" }, q.big)
             : el("div", { class: "word" }, ...q.word.word.split(q.word.kanji).flatMap((p, i, a) => i < a.length - 1 ? [p, el("b", {}, q.word.kanji)] : [p])));
    choices.replaceChildren(...q.opts.map(o => {
      const b = el("button", {}, o.text);
      b.onclick = () => answer(q, o, b);
      return b;
    }));
  }
  function answer(q, o, btn) {
    if (locked) return; locked = true;
    [...choices.children].forEach((b, i) => { if (q.opts[i].ok) b.classList.add("right"); b.disabled = true; });
    if (!o.ok) btn.classList.add("wrong");
    resolve(q, o.ok);
  }
  function writeQuestion(q) {
    const k = K[q.id];
    const cv = el("canvas", { width: "300", height: "300", class: "pad" });
    const ctx = cv.getContext("2d");
    ctx.lineWidth = 12; ctx.lineCap = ctx.lineJoin = "round"; ctx.strokeStyle = "#3b2a1a";
    let drawing = false;
    const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); ctx.beginPath(); ctx.moveTo(...pos(e)); ctx.lineTo(...pos(e)); ctx.stroke(); };
    cv.onpointermove = e => { if (drawing) { ctx.lineTo(...pos(e)); ctx.stroke(); } };
    cv.onpointerup = cv.onpointercancel = () => { drawing = false; };
    const clear = () => ctx.clearRect(0, 0, cv.width, cv.height);
    const reveal = el("button", { class: "sub" }, "こたえを みる");
    const clr = el("button", { class: "ghost" }, "けす");
    qBox.replaceChildren(el("div", { class: "prompt" }, q.prompt),
      el("div", { class: "word" }, q.blank), el("div", {}, `（${q.reading}）`),
      el("div", { class: "padwrap" }, cv));
    choices.replaceChildren(clr, reveal);
    clr.onclick = clear;
    reveal.onclick = () => {
      if (locked) return; locked = true;
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = "#e8453c"; ctx.font = "260px 'Hiragino Maru Gothic ProN','Yu Gothic','Noto Sans JP',sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(k.kanji, 150, 160); ctx.restore();
      msg.textContent = `せいかいは「${k.kanji}」。じぶんの じと くらべて みよう！`; msg.style.color = "var(--ink)";
      const okB = el("button", { style: "background:var(--ok)" }, "かけた！");
      const ngB = el("button", { style: "background:var(--ng)" }, "ちがった…");
      okB.onclick = ngB.onclick = e => { okB.disabled = ngB.disabled = true; resolve(q, e.currentTarget === okB); };
      choices.replaceChildren(okB, ngB);
    };
  }
  function resolve(q, ok) {
    const s = m(q.id), k = K[q.id];
    const o = { ok };
    if (o.ok) {
      s.ok++; s.streak++; combo++; bestCombo = Math.max(bestCombo, combo);
      const dmg = 10 + Math.min(combo, 5) * 2; gained += dmg; monsterHp--; queue.shift();
      sfx.ok(); anim(hero, "atk"); setTimeout(() => anim(mon, "hit"), 150); fx(`-${dmg}`, "#e8453c");
      msg.textContent = combo > 2 ? "すごい！ ばつぐん！" : "せいかい！ こうげき！";
      msg.style.color = "var(--ok)";
    } else {
      s.ng++; s.streak = 0; combo = 0; miss++; hp--;
      queue.push(queue.shift()); // あとで もういちど
      sfx.ng(); anim(mon, "atk"); setTimeout(() => anim(hero, "hit"), 150); fx("💥", "#e8453c");
      msg.textContent = q.write ? `ざんねん… 「${k.reading}」は「${k.word}」。もういちど！` : `ざんねん… 「${k.word}」は「${k.reading}」だよ`;
      msg.style.color = "var(--ng)";
    }
    drawTop(); persist();
    setTimeout(() => monsterHp <= 0 ? win() : hp <= 0 ? lose() : next(), o.ok ? 900 : 2200);
  }
  function win() {
    sfx.win();
    const stars = miss === 0 ? 3 : miss <= 2 ? 2 : 1;
    const bonus = 50 + stars * 10, first = !(save.stars[si] > 0);
    const oldLv = levelOf(save.exp);
    save.exp += gained + bonus; save.stars[si] = Math.max(save.stars[si] || 0, stars); persist();
    const up = levelOf(save.exp) > oldLv;
    show(el("div", { class: "stack center" },
      el("h1", {}, "しょうり！"), el("div", { class: "hero-big" }, "🎉"),
      el("div", {}, `${stage.bossName}を たおした！`),
      el("div", { class: "stars", style: "font-size:2.4rem" }, "★".repeat(stars) + "☆".repeat(3 - stars)),
      el("div", {}, `けいけんち +${gained + bonus}　さいだい ${bestCombo}れんぞく`),
      up ? el("div", { style: "color:var(--main);font-weight:900" }, `レベルアップ！ Lv.${levelOf(save.exp)}`) : null,
      first && si < STAGES.length - 1 ? el("div", {}, `つぎの ステージ「${STAGES[si + 1].name}」が ひらいた！`) : null,
      si === STAGES.length - 1 ? el("div", { style: "font-weight:900" }, "🏆 かんじ魔王を たおした！ きみは かんじマスターだ！") : null,
      el("button", { onclick: () => battleScreen(si) }, "もういちど たたかう"),
      el("button", { class: "sub", onclick: mapScreen }, "ちずに もどる")));
  }
  function lose() {
    sfx.ng();
    show(el("div", { class: "stack center" }, el("h1", {}, "やられた…"), el("div", { class: "hero-big" }, "💫"),
      el("div", {}, "だいじょうぶ！ まちがえた かんじは つぎは でやすく なるよ。"),
      el("button", { onclick: () => battleScreen(si) }, "もういちど ちょうせん"),
      el("button", { class: "sub", onclick: mapScreen }, "ちずに もどる")));
  }

  show(el("div", { class: "stack" },
    el("div", { class: "bar" }, el("span", {}, `${stage.em} ${stage.name}`), hearts, comboEl),
    el("div", { class: "bar" }, el("span", {}, stage.bossName), el("div", { class: "meter", style: "flex:1" }, monBar)),
    arena, qBox, msg, choices,
    el("button", { class: "ghost", onclick: mapScreen }, "にげる")));
  drawTop(); next();
}

titleScreen();
