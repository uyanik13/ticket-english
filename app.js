"use strict";
/* ================= Ayarlar & durum ================= */
const LV = ["B1", "B2", "C1"], NEED = 15, MAXH = 5, GOAL = 100;
const $ = s => document.querySelector(s);
const today = () => new Date().toLocaleDateString("sv");
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString("sv"); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clean = w => w.toLowerCase().replace(/[^a-z'-]/g, "");

const DEF = { xp: 0, lvl: "B1", prog: { B1: 0, B2: 0, C1: 0 }, hearts: MAXH, days: 0, lastDay: "", day: "", dayXp: 0, tts: true, sfx: true, rate: 0.9, voiceEn: "", voiceTr: "" };
let st = null;
try { st = JSON.parse(localStorage.te2 || "null"); } catch (e) {}
if (!st) { // eski sürümden ilerlemeyi taşı
  try { const o = JSON.parse(localStorage.te || "null"); if (o) st = { xp: o.score || 0, lvl: o.lvl, prog: o.prog }; } catch (e) {}
}
st = Object.assign(JSON.parse(JSON.stringify(DEF)), st || {});
st.prog = Object.assign({ B1: 0, B2: 0, C1: 0 }, st.prog);
if (st.day !== today()) { st.day = today(); st.dayXp = 0; st.hearts = MAXH; }
const save = () => { localStorage.te2 = JSON.stringify(st); };
save();

// Sık kelimeler için ek Türkçe sözlük
const EXTRA = { the: "(belirli tanımlık)", a: "bir", an: "bir", is: "-dır / -dir", are: "-dırlar", was: "idi (-dı)", be: "olmak", been: "olmuş", we: "biz", i: "ben", it: "o", not: "değil", no: "hiç", and: "ve", so: "bu yüzden", to: "-mek / -e", can: "-ebilmek", cannot: "-emez", may: "-ebilir", will: "-ecek", need: "ihtiyaç duymak", think: "düşünmek", that: "ki / o", as: "olarak", well: "de / iyi", stays: "kalır", stay: "kalmak", released: "yayınlanmış", delay: "geciktirmek", with: "ile", in: "içinde", for: "için", of: "-in", only: "sadece", every: "her", which: "ki bu", gets: "olur", same: "aynı", set: "küme", both: "her ikisi", exactly: "tam olarak", systems: "sistemler", addresses: "adresler", user: "kullanıcı", run: "çalıştırmak", this: "bu", sent: "gönderilmiş", real: "gerçek", visible: "görünür", details: "detaylar", return: "döndürmek", message: "mesaj", out: "dışarı", emails: "e-postalar", responses: "yanıtlar", contain: "içermek", logic: "mantık", by: "tarafından", active: "aktif", having: "-dıktan sonra", change: "değişiklik", end: "son / uç", release: "yayınlamak" };
for (const k in EXTRA) if (!(k in G)) G[k] = EXTRA[k];

/* ================= Ses: efektler + TTS ================= */
let ac = null;
function tone(freqs, dur = .12, type = "sine", gap = .09, vol = .14) {
  if (!st.sfx) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume();
    freqs.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * gap;
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .01); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + .03);
    });
  } catch (e) {}
}
const sfx = {
  pop: () => tone([620, 880], .07, "triangle", .04),
  back: () => tone([500, 360], .07, "triangle", .04),
  drop: () => tone([740], .06, "triangle"),
  ok: () => tone([523, 659, 784, 1047], .2, "sine", .08, .16),
  bad: () => tone([311, 233], .22, "square", .13, .06),
  lvl: () => tone([523, 659, 784, 1047, 1319, 1568], .28, "triangle", .1, .16),
  tick: () => tone([1200], .03, "sine", 0, .05)
};
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

const synth = window.speechSynthesis;
let voices = [];
const loadVoices = () => { voices = synth ? synth.getVoices() : []; };
if (synth) { loadVoices(); synth.onvoiceschanged = loadVoices; }
// macOS/iOS'taki robotik "eğlence" sesleri
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|eddy|flo|reed|rocko|sandy|shelley/i;
function voiceScore(v, lang) {
  const n = v.name.toLowerCase(), l = v.lang.replace("_", "-").toLowerCase();
  let s = 0;
  if (/premium/.test(n)) s += 100;
  else if (/enhanced|neural|natural|online/.test(n)) s += 80;
  else if (/siri/.test(n)) s += 70;
  else if (/google/.test(n)) s += 50;
  if (lang === "en") {
    if (l === "en-us") s += 15; else if (l === "en-gb") s += 10;
    if (/ava|zoe|samantha|allison|evan|nathan|aria|jenny|guy/.test(n)) s += 8;
  } else if (/yelda|emel|ahmet/.test(n)) s += 8;
  return s;
}
const voiceList = lang => voices
  .filter(v => v.lang.replace("_", "-").toLowerCase().startsWith(lang) && !NOVELTY.test(v.name))
  .sort((a, b) => voiceScore(b, lang) - voiceScore(a, lang));
function pickVoice(lang) {
  const list = voiceList(lang), want = lang === "en" ? st.voiceEn : st.voiceTr;
  return list.find(v => v.voiceURI === want) || list[0];
}
function say(text, lang = "en", rate = st.rate) {
  if (!st.tts || !synth) return null;
  synth.cancel();
  const single = !/\s/.test(text.trim());
  const u = new SpeechSynthesisUtterance(single ? text.replace(/[^\p{L}'-]/gu, "") : text);
  u.lang = lang === "en" ? "en-US" : "tr-TR";
  const v = pickVoice(lang); if (v) { u.voice = v; u.lang = v.lang; }
  // Tek kelimeler biraz daha yavaş ve net okunur
  u.rate = single ? Math.min(rate, .85) : rate;
  u.pitch = 1;
  synth.speak(u);
  return u;
}
// Doğru cevabı okurken kelimeleri sırayla parlatır (karaoke)
function sayKaraoke() {
  const u = say(cur.en);
  if (!u) return;
  const starts = []; let p = 0;
  cur.words.forEach(w => { starts.push(p); p += w.length + 1; });
  const mark = i => picked.forEach((t, k) => t.el.classList.toggle("speak", k === i));
  u.onboundary = e => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= e.charIndex) i++; mark(i); };
  u.onend = () => mark(-1);
}

/* ================= Efektler ================= */
const fx = $("#fx"), ctx = fx.getContext("2d");
let parts = [], raf = 0;
function sizeFx() { const d = devicePixelRatio || 1; fx.width = innerWidth * d; fx.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener("resize", sizeFx); sizeFx();
function confetti(n = 140, x = innerWidth / 2, y = innerHeight * .45) {
  const cols = ["#58cc02", "#ffc800", "#ff4b4b", "#1cb0f6", "#ce82ff", "#ff9600"];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 10;
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 7, r: Math.random() * 6.28, vr: (Math.random() - .5) * .4, w: 6 + Math.random() * 6, h: 8 + Math.random() * 8, c: cols[i % cols.length], life: 110 + Math.random() * 60 });
  }
  if (!raf) raf = requestAnimationFrame(tick);
}
function tick() {
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter(p => p.life-- > 0 && p.y < innerHeight + 40);
  for (const p of parts) {
    p.vy += .3; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.globalAlpha = Math.min(1, p.life / 30);
    ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2)) + 1); ctx.restore();
  }
  raf = parts.length ? requestAnimationFrame(tick) : 0;
}
const bump = (sel, s = 1.35) => $(sel).animate([{ transform: "scale(1)" }, { transform: `scale(${s})` }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(.3,1.6,.5,1)" });
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); }
function setMascot(e) { const m = $("#mascot"); m.textContent = e; m.animate([{ transform: "scale(.6) rotate(-15deg)" }, { transform: "scale(1.2) rotate(8deg)" }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.3,1.6,.5,1)" }); }
function flyXp(pts) {
  const s = document.createElement("div"); s.className = "flyxp"; s.textContent = "+" + pts; document.body.appendChild(s);
  const a = $("#answer").getBoundingClientRect(), b = $("#xpStat").getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2, dx = b.left + b.width / 2 - x0, dy = b.top - y0;
  s.style.left = x0 + "px"; s.style.top = y0 + "px";
  s.animate([
    { transform: "translate(-50%,0) scale(.4)", opacity: 0 },
    { transform: "translate(-50%,-30px) scale(1.5)", opacity: 1, offset: .3 },
    { transform: `translate(calc(-50% + ${dx}px),${dy}px) scale(.5)`, opacity: .3 }
  ], { duration: 1100, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { s.remove(); $("#xp").textContent = st.xp; bump("#xpStat"); sfx.tick(); };
}
let glossT;
function gloss(t) {
  const g = G[clean(t.w)], b = $("#gloss");
  if (!g) { b.classList.remove("show"); return; }
  const r = t.el.getBoundingClientRect();
  b.textContent = g; b.style.left = r.left + r.width / 2 + "px"; b.style.top = r.top - 10 + "px";
  b.classList.add("show"); clearTimeout(glossT); glossT = setTimeout(() => b.classList.remove("show"), 1500);
}

/* ================= Oyun ================= */
let level = st.lvl, cur = null, toks = [], picked = [], done = false, combo = 0, listened = false, hints = 0, pending = null;
const seen = new Set();
const unlocked = i => i === 0 || st.prog[LV[i - 1]] >= NEED;

function gen() {
  const mine = TPL.filter(t => t[0] === level), hand = HAND.filter(h => h[0] === level);
  for (let i = 0; i < 40; i++) {
    const r = Math.random() < .15 && hand.length ? pick(hand).slice(1) : pick(mine)[1]();
    if (!seen.has(r[0])) { seen.add(r[0]); return r; }
  }
  return pick(mine)[1]();
}

function renderHud() {
  $("#xp").textContent = st.xp; $("#days").textContent = st.days; $("#hp").textContent = st.hearts;
  $("#goalFill").style.width = Math.min(100, st.dayXp / GOAL * 100) + "%";
  $("#goalTxt").textContent = `${Math.min(st.dayXp, GOAL)}/${GOAL} XP`;
  const p = Math.min(st.prog[level], NEED);
  $("#lvlFill").style.width = p / NEED * 100 + "%";
  $("#lvlTxt").textContent = p >= NEED ? `${level} tamam ✓` : `${level} · ${p}/${NEED}`;
  const nav = $("#levels"); nav.innerHTML = "";
  LV.forEach((l, i) => {
    const b = document.createElement("button"), lock = !unlocked(i);
    b.textContent = (lock ? "🔒 " : "") + l;
    b.className = (l === level ? "on " : "") + (lock ? "locked" : "");
    b.onclick = () => {
      if (lock) { toast(`${LV[i - 1]}'de ${NEED} doğru yap, ${l} açılsın`); b.animate([{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "none" }], { duration: 250 }); return; }
      if (l === level) return;
      level = st.lvl = l; save(); combo = 0; renderHud(); nextRound();
    };
    nav.appendChild(b);
  });
  $("#combo").textContent = combo >= 2 ? `🔥 ${combo}x kombo` : "";
}

function build() {
  const r = gen();
  cur = { en: r[0], tr: r[1], words: r[0].split(" ") };
  picked = []; done = false; listened = false; hints = 0;
  $("#tr").textContent = cur.tr;
  $(".bubble").animate([{ transform: "scale(.9)", opacity: 0 }, { transform: "scale(1.03)", opacity: 1 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
  const pool = $("#pool"), ans = $("#answer");
  pool.innerHTML = ""; ans.innerHTML = "";
  let order;
  do { order = shuffle(cur.words.map((w, i) => ({ w, i }))); } while (cur.words.length > 2 && order.every((t, k) => t.i === k));
  toks = order;
  toks.forEach(t => {
    t.slot = document.createElement("div"); t.slot.className = "slot";
    t.el = document.createElement("div"); t.el.className = "chip"; t.el.textContent = t.w;
    t.el.addEventListener("pointerdown", e => onDown(e, t));
    t.el.addEventListener("pointermove", onMove);
    t.el.addEventListener("pointerup", onUp);
    t.el.addEventListener("pointercancel", onUp);
    t.slot.appendChild(t.el); pool.appendChild(t.slot);
  });
  toks.forEach((t, k) => {
    t.slot.style.width = t.el.offsetWidth + "px"; t.slot.style.height = t.el.offsetHeight + "px";
    t.el.animate([{ transform: "translateY(24px) scale(.3)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, delay: k * 40, easing: "cubic-bezier(.3,1.6,.5,1)", fill: "backwards" });
  });
  setMascot("🦊");
  renderHud(); updateCheck();
}

function nextRound() {
  hideSheet();
  if (!toks.length) return build();
  const anims = toks.map((t, i) => t.el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-18px) scale(.5)" }], { duration: 200, delay: i * 15, fill: "forwards" }));
  Promise.all(anims.map(a => a.finished.catch(() => {}))).then(build);
}

// FLIP: elemanları yeni yerlerine taşı ve eski konumdan kaydırarak animasyonla getir
function layout(skip) {
  const first = new Map(toks.map(t => [t, t.el.getBoundingClientRect()]));
  toks.forEach(t => { if (t !== skip) t.el.getAnimations().forEach(a => a.cancel()); });
  const ans = $("#answer");
  picked.forEach(t => ans.appendChild(t.el));
  toks.forEach(t => { if (!picked.includes(t) && t.el.parentNode !== t.slot) t.slot.appendChild(t.el); });
  toks.forEach(t => {
    if (t === skip) return;
    const a = first.get(t), b = t.el.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
    if (Math.abs(dx) > .5 || Math.abs(dy) > .5)
      t.el.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: "none" }], { duration: 340, easing: "cubic-bezier(.2,.9,.3,1.18)" });
  });
  updateCheck();
}

function updateCheck() {
  const c = $("#check"), ready = !done && cur && picked.length === cur.words.length;
  c.disabled = !ready; c.classList.toggle("ready", ready);
}

/* ---------- Sürükle & bırak ---------- */
let drag = null;
function onDown(e, t) {
  if (drag) return;
  e.preventDefault();
  gloss(t);
  say(t.w.replace(/[.,]/g, ""), "en");
  if (done) return;
  t.el.getAnimations().forEach(a => a.cancel());
  const r = t.el.getBoundingClientRect();
  drag = { t, id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: e.clientX - r.left, oy: e.clientY - r.top, w: r.width, h: r.height, moved: false };
  try { t.el.setPointerCapture(e.pointerId); } catch (err) {}
}
function overAnswer(x, y) { const r = $("#answer").getBoundingClientRect(); return x > r.left - 30 && x < r.right + 30 && y > r.top - 30 && y < r.bottom + 30; }
function targetIndex(x, y, t) {
  const ans = $("#answer"), ar = ans.getBoundingClientRect(), px = x - ar.left - ans.clientLeft, py = y - ar.top - ans.clientTop;
  let i = 0;
  for (const p of picked) {
    if (p === t) continue;
    const el = p.el, cx = el.offsetLeft + el.offsetWidth / 2, cy = el.offsetTop + el.offsetHeight / 2, h = el.offsetHeight;
    if (py > cy + h / 2 + 4 || (Math.abs(py - cy) <= h / 2 + 4 && px > cx)) i++;
  }
  return i;
}
function follow(x, y) {
  const el = drag.t.el; el.style.transform = "";
  const n = el.getBoundingClientRect();
  el.style.transform = `translate(${x - drag.ox - n.left}px,${y - drag.oy - n.top}px) scale(1.1) rotate(-3deg)`;
}
function onMove(e) {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 7) return;
    drag.moved = true; drag.t.el.classList.add("dragging"); $("#gloss").classList.remove("show"); sfx.pop(); buzz(8);
  }
  const t = drag.t, cx = e.clientX - drag.ox + drag.w / 2, cy = e.clientY - drag.oy + drag.h / 2;
  const inside = overAnswer(cx, cy);
  $("#answer").classList.toggle("hot", inside);
  let changed = false;
  if (inside) {
    const idx = targetIndex(cx, cy, t), at = picked.indexOf(t);
    if (at !== idx) { if (at > -1) picked.splice(at, 1); picked.splice(idx, 0, t); changed = true; }
  } else if (picked.includes(t)) { picked.splice(picked.indexOf(t), 1); changed = true; }
  if (changed) { t.el.style.transform = ""; layout(t); sfx.tick(); }
  follow(e.clientX, e.clientY);
}
function onUp(e) {
  if (!drag || e.pointerId !== drag.id) return;
  const { t, moved } = drag; drag = null;
  $("#answer").classList.remove("hot");
  if (!moved) {
    if (picked.includes(t)) { picked.splice(picked.indexOf(t), 1); sfx.back(); } else { picked.push(t); sfx.pop(); }
    buzz(5); layout(); return;
  }
  const from = t.el.style.transform; t.el.style.transform = ""; t.el.classList.remove("dragging");
  t.el.animate([{ transform: from }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(.2,.9,.3,1.3)" });
  sfx.drop(); updateCheck();
}
document.addEventListener("touchmove", e => { if (drag && drag.moved) e.preventDefault(); }, { passive: false });

/* ---------- Kontrol ---------- */
function check() {
  if (done || picked.length !== cur.words.length) return;
  done = true; updateCheck();
  const ok = picked.map(t => t.w).join(" ") === cur.en;
  picked.forEach((t, i) => t.el.classList.add(t.w === cur.words[i] ? "good" : "wrong"));
  ok ? win() : lose();
}
function win() {
  combo++;
  const pts = Math.max(2, (listened ? 6 : 10) - hints * 2) + Math.min(combo - 1, 5) * 2;
  const before = st.dayXp;
  st.xp += pts; st.dayXp += pts; st.prog[level]++;
  if (st.lastDay !== today()) { st.days = st.lastDay === yesterday() ? st.days + 1 : 1; st.lastDay = today(); setTimeout(() => { toast(`🔥 ${st.days} günlük seri!`); bump("#daysStat", 1.6); }, 900); }
  save();
  picked.forEach((t, i) => t.el.animate([{ transform: "none" }, { transform: "translateY(-14px) scale(1.12)" }, { transform: "none" }], { duration: 420, delay: i * 60, easing: "cubic-bezier(.3,1.6,.5,1)" }));
  sfx.ok(); buzz(30); confetti(); setMascot("🤩"); flyXp(pts);
  setTimeout(sayKaraoke, 350);
  if (before < GOAL && st.dayXp >= GOAL) setTimeout(() => { toast("🎯 Günlük hedef tamam!"); confetti(200, innerWidth / 2, innerHeight * .3); }, 1200);
  const i = LV.indexOf(level);
  if (st.prog[level] === NEED && i < LV.length - 1) pending = "levelup";
  const praise = ["Harika!", "Süper!", "Mükemmel!", "Tam isabet!", "Bravo!", "Çok iyi!"];
  showSheet("ok", pick(praise), `+${pts} XP${combo >= 2 ? ` · 🔥 ${combo}x kombo` : ""}${listened ? " · dinleyerek" : ""}`, cur.en, false);
  renderHud(); $("#xp").textContent = st.xp - pts;
  bump("#combo", 1.5);
}
function lose() {
  combo = 0; st.hearts = Math.max(0, st.hearts - 1); save();
  $("#answer").animate([{ transform: "translateX(0)" }, { transform: "translateX(-12px)" }, { transform: "translateX(12px)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "none" }], { duration: 420 });
  sfx.bad(); buzz([40, 50, 40]); setMascot("😵");
  $("#heartStat").animate([{ transform: "scale(1)", filter: "none" }, { transform: "scale(1.6) rotate(-12deg)", filter: "grayscale(1)" }, { transform: "scale(1)", filter: "none" }], { duration: 600 });
  const right = picked.filter((t, i) => t.w === cur.words[i]).length;
  if (st.hearts === 0) pending = "nohearts";
  showSheet("bad", "Olmadı!", `${right}/${cur.words.length} kelime doğru yerde · ❤️ ${st.hearts}`, "Doğrusu: " + cur.en, st.hearts > 0);
  renderHud();
  setTimeout(() => say(cur.en), 500);
}
function retry() {
  hideSheet(); done = false;
  let k = 0; while (k < picked.length && picked[k].w === cur.words[k]) k++;
  toks.forEach(t => t.el.classList.remove("good", "wrong", "speak"));
  picked = picked.slice(0, k); layout(); setMascot("🦊");
}
function hint() {
  if (done) return;
  let k = 0; while (k < picked.length && picked[k].w === cur.words[k]) k++;
  picked = picked.slice(0, k);
  const t = toks.find(t => !picked.includes(t) && t.w === cur.words[k]);
  if (!t) return;
  picked.push(t); hints++; layout(); sfx.pop();
  setTimeout(() => t.el.animate([{ boxShadow: "0 0 0 0 #ffc800" }, { boxShadow: "0 0 0 10px #ffc80000" }], { duration: 700 }), 300);
  toast(`💡 İpucu: ödül -2 XP`);
}

/* ---------- Alt panel & modallar ---------- */
function showSheet(kind, title, sub, text, canRetry) {
  const s = $("#sheet"); s.className = "sheet " + kind;
  $("#sheetIcon").textContent = kind === "ok" ? "🎉" : "💥";
  $("#sheetTitle").textContent = title; $("#sheetSub").textContent = sub; $("#sheetText").textContent = text;
  $("#retry").hidden = !canRetry;
  $("#continue").textContent = kind === "ok" ? "Devam" : "Sonraki";
  requestAnimationFrame(() => requestAnimationFrame(() => s.classList.add("show")));
}
const hideSheet = () => $("#sheet").classList.remove("show");
function modal(html) { $("#modalCard").innerHTML = html; $("#modal").classList.add("show"); }
const closeModal = () => $("#modal").classList.remove("show");

function onContinue() {
  hideSheet();
  if (pending === "levelup") {
    pending = null;
    const nxt = LV[LV.indexOf(level) + 1];
    sfx.lvl(); confetti(220, innerWidth / 2, innerHeight * .35); buzz([30, 60, 30]);
    modal(`<div class="big">🏆</div><h2>${nxt} açıldı!</h2><p>${level} seviyesinde ${NEED} cümleyi doğru kurdun.</p>
      <button class="btn wide" id="mGo">${nxt}'e geç</button><button class="btn ghost wide" id="mStay">${level}'de kal</button>`);
    $("#mGo").onclick = () => { closeModal(); level = st.lvl = nxt; save(); nextRound(); };
    $("#mStay").onclick = () => { closeModal(); nextRound(); };
    return;
  }
  if (pending === "nohearts") {
    pending = null;
    modal(`<div class="big">💔</div><h2>Canların bitti</h2><p>Yarın canların otomatik dolar. Yanlış cevapları sesli tekrar etmek iyi bir pratik!</p>
      <button class="btn wide" id="mRefill">❤️ Canları doldur</button>`);
    $("#mRefill").onclick = () => { st.hearts = MAXH; save(); closeModal(); bump("#heartStat", 1.6); nextRound(); };
    return;
  }
  nextRound();
}

function openSettings() {
  const opts = (lang, cur) => voiceList(lang).map(v => `<option value="${v.voiceURI.replace(/"/g, "&quot;")}" ${v === cur ? "selected" : ""}>${v.name} (${v.lang})</option>`).join("") || "<option>Ses bulunamadı</option>";
  modal(`<h2>⚙️ Ayarlar</h2>
    <label class="row"><span>🔊 Sesli okuma</span><input type="checkbox" class="switch" id="sTts" ${st.tts ? "checked" : ""}></label>
    <label class="row"><span>🎵 Ses efektleri</span><input type="checkbox" class="switch" id="sSfx" ${st.sfx ? "checked" : ""}></label>
    <label class="row"><span>🇬🇧 İngilizce ses</span><select id="sVoiceEn">${opts("en", pickVoice("en"))}</select></label>
    <label class="row"><span>🇹🇷 Türkçe ses</span><select id="sVoiceTr">${opts("tr", pickVoice("tr"))}</select></label>
    <label class="row"><span>🗣️ Konuşma hızı</span><input type="range" id="sRate" min="0.5" max="1.2" step="0.05" value="${st.rate}"></label>
    <p class="note">iPhone'da daha doğal ses için: Ayarlar › Erişilebilirlik › Seslendirilen İçerik › Sesler › English › <b>Ava (Premium)</b> veya <b>Zoe (Premium)</b> indir, sonra buradan seç.</p>
    <button class="btn ghost wide" id="sTest">Sesi dene</button>
    <button class="btn ghost wide" id="sReset">İlerlemeyi sıfırla</button>
    <button class="btn wide" id="mClose">Kapat</button>`);
  $("#sTts").onchange = e => { st.tts = e.target.checked; save(); };
  $("#sSfx").onchange = e => { st.sfx = e.target.checked; save(); if (st.sfx) sfx.pop(); };
  $("#sVoiceEn").onchange = e => { st.voiceEn = e.target.value; save(); say("The ticket is ready for review."); };
  $("#sVoiceTr").onchange = e => { st.voiceTr = e.target.value; save(); say("Talep incelemeye hazır.", "tr", 1); };
  $("#sRate").oninput = e => { st.rate = +e.target.value; save(); };
  $("#sTest").onclick = () => say("The ticket is ready for review.");
  $("#sReset").onclick = () => {
    if (!confirm("Tüm ilerleme silinsin mi?")) return;
    const keep = { tts: st.tts, sfx: st.sfx, rate: st.rate };
    st = Object.assign(JSON.parse(JSON.stringify(DEF)), keep, { day: today() }); save();
    level = "B1"; combo = 0; closeModal(); nextRound();
  };
  $("#mClose").onclick = closeModal;
}

/* ---------- Bağlantılar ---------- */
$("#check").onclick = check;
$("#continue").onclick = onContinue;
$("#retry").onclick = retry;
$("#skip").onclick = () => { if (done) return onContinue(); combo = 0; renderHud(); sfx.back(); nextRound(); };
$("#hint").onclick = hint;
$("#listen").onclick = () => { if (!done) listened = true; say(cur.en); };
$("#slow").onclick = () => { if (!done) listened = true; say(cur.en, "en", .55); };
$("#sayTr").onclick = () => say(cur.tr, "tr", 1);
$("#sheetSay").onclick = sayKaraoke;
$("#settingsBtn").onclick = openSettings;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("pointerdown", () => { tone([1], .001, "sine", 0, 0); }, { once: true });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
build();
