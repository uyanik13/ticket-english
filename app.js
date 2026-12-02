"use strict";
/* ================= Ayarlar & durum ================= */
const LV = ["B1", "B2", "C1"], NEED = 15, MAXH = 5, GOAL = 100, DAY = 864e5;
const $ = s => document.querySelector(s);
const today = () => new Date().toLocaleDateString("sv");
const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString("sv"); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clean = w => w.toLowerCase().replace(/[^a-z'-]/g, "");
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

const MODES = { mix: ["🎲", "Karışık"], build: ["🧩", "Cümle kur"], choose: ["🔤", "Çeviri seç"], fill: ["✏️", "Boşluk doldur"], listen: ["🎧", "Dinle-yaz"], speak: ["🎤", "Konuş"], rev: ["🔁", "Hatalarım"] };
const HELP = {
  build: "Dokun: ekle/çıkar · Sürükle: sırala · Kelimeye dokun: Türkçesi",
  choose: "Doğru çeviriyi seç · Kelimelere dokun: Türkçesi",
  fill: "Boşluğa uyan kelimeyi seç",
  listen: "Dinle ve duyduğunu yaz · Küçük yazım hataları sorun değil",
  speak: "Mikrofona dokun, cümleyi İngilizce oku (en az %80)"
};

const DEF = {
  xp: 0, lvl: "B1", prog: { B1: 0, B2: 0, C1: 0 }, hearts: MAXH, days: 0, bestDays: 0, lastDay: "", day: "", dayXp: 0,
  tts: true, sfx: true, rate: 0.9, voiceEn: "", voiceTr: "", theme: "dark", mode: "mix",
  rev: [], words: {}, hist: {}, modes: {}, badges: {},
  okN: 0, badN: 0, bestCombo: 0, goalDays: 0, flashN: 0, revFixed: 0, speakOk: 0, speakPerfect: 0, listenOk: 0
};
let st = null;
try { st = JSON.parse(localStorage.te2 || "null"); } catch (e) {}
if (!st) { // eski sürümden ilerlemeyi taşı
  try { const o = JSON.parse(localStorage.te || "null"); if (o) st = { xp: o.score || 0, lvl: o.lvl, prog: o.prog }; } catch (e) {}
}
st = Object.assign(JSON.parse(JSON.stringify(DEF)), st || {});
st.prog = Object.assign({ B1: 0, B2: 0, C1: 0 }, st.prog);
st.bestDays = Math.max(st.bestDays, st.days);
if (st.day !== today()) { st.day = today(); st.dayXp = 0; st.hearts = MAXH; }
if (!MODES[st.mode] || (st.mode === "speak" && !SR)) st.mode = "mix";
const save = () => { localStorage.te2 = JSON.stringify(st); };
save();

// Sık kelimeler için ek Türkçe sözlük
const EXTRA = { the: "(belirli tanımlık)", a: "bir", an: "bir", is: "-dır / -dir", are: "-dırlar", was: "idi (-dı)", be: "olmak", been: "olmuş", we: "biz", i: "ben", it: "o", not: "değil", no: "hiç", and: "ve", so: "bu yüzden", to: "-mek / -e", can: "-ebilmek", cannot: "-emez", may: "-ebilir", will: "-ecek", need: "ihtiyaç duymak", think: "düşünmek", that: "ki / o", as: "olarak", well: "de / iyi", stays: "kalır", stay: "kalmak", released: "yayınlanmış", delay: "geciktirmek", with: "ile", in: "içinde", for: "için", of: "-in", only: "sadece", which: "ki bu", same: "aynı", both: "her ikisi", this: "bu", at: "-de" };
for (const k in EXTRA) if (!(k in G)) G[k] = EXTRA[k];

/* ================= Kelime takibi & aralıklı tekrar ================= */
const STOP = new Set("the a an is are was were be been it its to and so of in on at for by as that this with we i you me my our your he she they them their".split(" "));
const NS = N.map(x => x[0]), VB = V.map(x => x[0]), VP = V.map(x => x[1]), AS = A.map(x => x[0]);
const strength = s => Math.max(0, Math.min(5, (s.box || 0) + Math.floor(s.ok / 3) - s.bad));
const isLearned = s => strength(s) >= 3;
const isHard = s => s.bad > 0 && strength(s) < 2;
const learnedCount = () => Object.values(st.words).filter(isLearned).length;
// data.js'teki pick() bunu kullanır: zor kelimeler cümlelerde daha sık çıkar
function wordWeight(w) { const s = st && st.words[w]; return s ? 1 + Math.max(0, Math.min(4, s.bad * 1.5 - s.ok * .5)) : 1; }
function track(w, ok, ex) {
  const k = clean(w);
  if (!k || STOP.has(k) || !G[k]) return;
  const s = st.words[k] || (st.words[k] = { n: 0, ok: 0, bad: 0, box: 0, due: 0 });
  s.n++;
  if (ok) s.ok++; else { s.bad++; s.box = 0; s.due = 0; }
  if (ex) s.ex = ex;
}
// Yanlış cümleler kısa süre sonra, sonra 1-3-7 gün arayla tekrar gelir
const RIV = [90e3, DAY, 3 * DAY, 7 * DAY];
const dueRev = lvl => st.rev.filter(r => r.due <= Date.now() && (!lvl || r.lvl === lvl) && (!cur || r.en !== cur.en));
function revMiss() {
  let r = st.rev.find(x => x.en === cur.en);
  if (!r) { r = { en: cur.en, tr: cur.tr, lvl: cur.lvl, t: cur.t }; st.rev.unshift(r); if (st.rev.length > 200) st.rev.length = 200; }
  r.box = 0; r.due = Date.now() + RIV[0];
}
function revHit() {
  const i = st.rev.findIndex(x => x.en === cur.en);
  if (i < 0) return;
  const r = st.rev[i]; r.box++; st.revFixed++;
  if (r.box >= RIV.length) st.rev.splice(i, 1); else r.due = Date.now() + RIV[r.box];
}

/* ================= Gramer notları ================= */
const PP = new Set([...VP, "written", "caught", "caused", "moved", "released", "done", "made", "given", "taken", "built", "found", "planned", "delivered", "reduced"]);
const passive = (en, modal) => { const w = en.toLowerCase().replace(/[.,]/g, "").split(" "); return w.some((x, i) => (modal ? /^(must|should|can|could|may|will|might)$/.test(x) && (w[i + 1] === "be" && PP.has(w[i + 2]) || w[i + 1] === "not" && w[i + 2] === "be" && PP.has(w[i + 3])) : /^(is|are|was|were)$/.test(x) && PP.has(w[i + 1]))); };
const GRAM = [
  [/^Had \w+ .*would have/, "Devrik 3. koşul", "<b>Had we written…</b> = <b>If we had written…</b>. Geçmişte gerçekleşmemiş bir durum ve sonucu: Had + V3, … would have + V3. Resmî metinlerde 'if' atılıp yardımcı fiil başa alınır."],
  [/^Not only did/, "Devrik yapı: Not only", "Olumsuz/kısıtlayıcı bir ifade cümle başına gelince soru düzeni kullanılır: <b>Not only did it improve…, but it also…</b> = Sadece …makla kalmadı, ayrıca…"],
  [/\bUnless\b/i, "Unless = if not", "<b>Unless the file is checked</b> = <b>If the file is not checked</b> (kontrol edilmedikçe). Unless'ten sonraki fiil olumlu kalır, olumsuzluk kelimenin içindedir."],
  [/\bturned out to\b/, "turn out to be", "<b>turn out (to be)</b> = sonunda … olduğu ortaya çıkmak. The issue turned out to be… = Sorunun … olduğu ortaya çıktı."],
  [/^Whichever\b/, "-ever kelimeleri", "<b>whichever / whatever / whoever</b> = hangisi / ne / kim olursa olsun. Türkçedeki '-se de / olursa olsun' yapısına denk gelir."],
  [/\bweigh\b.*\bagainst\b/, "weigh A against B", "<b>weigh A against B</b> = A'yı B ile tartmak, karşılaştırmak. Karar verirken artı ve eksileri değerlendirmek için kullanılır."],
  [/\bhave been \w+ing\b|\bhas been \w+ing\b/, "Present perfect continuous", "<b>have/has been + V-ing</b>: geçmişte başlayıp hâlâ süren eylem. <b>since</b> + başlangıç anı (since Monday), <b>for</b> + süre (for two days)."],
  [en => passive(en, true), "Modal + edilgen", "<b>must / should / can + be + V3</b>: must be checked = kontrol edilmeli, should not be deleted = silinmemeli. İşi kimin yaptığı değil, işin kendisi önemli."],
  [en => passive(en, false), "Edilgen çatı (passive)", "<b>be + V3</b>: The file was sent = Dosya gönderildi. Eylemi yapan önemsiz ya da belli değilse kullanılır. Düzenli fiillerde V3 = -ed (checked), düzensizlerde ezber (sent, written)."],
  [/^Failing to|^\w+ing\b/, "Özne olarak -ing", "Fiil + <b>-ing</b> isim gibi davranıp cümlenin öznesi olabilir: <b>Failing to check the file…</b> = Dosyayı kontrol etmemek…"],
  [/^If\b.*\bwill\b/, "1. koşul (First conditional)", "<b>If + geniş/şimdiki zaman, will + V1</b>: gerçekleşmesi olası durum. If the build fails, we will roll back. 'If' cümlesinde will kullanılmaz."],
  [/\bAlthough\b|\bDespite\b/i, "Zıtlık: although / despite", "<b>Although</b> + tam cümle (although it is ready). <b>Despite</b> + isim veya -ing (despite the tight schedule). İkisi de '-e rağmen / -se de' anlamında."],
  [/\bso that\b/, "Amaç: so that", "<b>so that</b> + cümle = … sın diye, … mesi için. We test it so that users stay safe. Arkasından çoğunlukla can/will/stays gibi bir fiil gelir."],
  [/\bbecause\b/, "Sebep: because", "<b>because</b> + cümle = çünkü / …dığı için. Türkçede sebep başta gelir (görseller büyük olduğu için), İngilizcede çoğu zaman sonda."],
  [/^(Can|Could) you\b/, "Kibar rica", "<b>Can you…? / Could you…?</b> rica bildirir. Could daha kibar ve resmîdir. Cevap: Sure / Of course."],
  [/^Please\b/, "Emir + please", "Emir kipi fiilin yalın hâlidir: <b>Please check the file</b>. 'Please' başta veya sonda olabilir; özne (you) söylenmez."],
  [/\bI think\b.*\bnot\b/, "I think … not", "Türkçede 'Bence … değil' denir ama İngilizcede olumsuzluk genelde başa alınır: <b>I don't think the file is ready</b> daha doğal duyulur."],
  [/\bwithout\b/, "without", "<b>without + isim / -ing</b> = …sız, …meden. without the approval = onay olmadan, without testing = test etmeden."],
  [/\bas well\b/, "as well", "<b>as well</b> = de / da, cümle sonunda gelir. 'too' ile aynı anlam; 'also' ise fiilden önce gelir."],
  [/\bwill\b/, "Gelecek zaman: will", "<b>will + V1</b>: anlık karar, söz veya tahmin. I will finish it = Bitireceğim. Plan için 'be going to' da kullanılır."],
  [/\b(must|should)\b/, "must / should", "<b>must</b> = zorunluluk (-meli, kesin). <b>should</b> = tavsiye (-meli, yumuşak). Arkasından fiilin yalın hâli gelir."]
];
function grammarOf(en) {
  const out = [];
  for (const [t, title, txt] of GRAM) { if (typeof t === "function" ? t(en) : t.test(en)) out.push([title, txt]); if (out.length === 2) break; }
  if (!out.length) out.push(["Temel cümle düzeni", "İngilizcede sıra <b>Özne + Fiil + Nesne</b>'dir (We check the file). Türkçede fiil sonda gelir (Dosyayı kontrol ediyoruz). Zaman/yer ifadeleri genelde en sona yazılır."]);
  return out;
}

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
  flip: () => tone([440, 660], .08, "sine", .05, .08),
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
// Cümleyi okurken kelimeleri sırayla parlatır (karaoke)
function sayKaraoke() {
  const u = say(cur.en);
  if (!u) return;
  const els = cur.mode === "build" ? picked.map(t => t.el) : cur.spans;
  const starts = []; let p = 0;
  cur.words.forEach(w => { starts.push(p); p += w.length + 1; });
  const mark = i => els.forEach((el, k) => el.classList.toggle("speak", k === i));
  u.onboundary = e => { let i = 0; while (i + 1 < starts.length && starts[i + 1] <= e.charIndex) i++; mark(i); };
  u.onend = () => mark(-1);
}

/* ================= Konuşma tanıma & karşılaştırma ================= */
const NUM = { 0: "zero", 1: "one", 2: "two", 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten", 11: "eleven", 12: "twelve" };
const nw = w => { w = w.toLowerCase().replace(/[’]/g, "'").replace(/[^a-z0-9']/g, ""); return NUM[w] || w; };
const words = text => text.split(/[\s\-]+/).map(nw).filter(Boolean);
function lev(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i; for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = t; } }
  return d[b.length];
}
const near = (a, b) => a === b || (a.length >= 5 && lev(a, b) <= 1) || (a.length >= 9 && lev(a, b) <= 2);
// Hedef kelimelerle söylenen/yazılan kelimeleri hizalar (LCS)
function align(text) {
  const T = cur.words.map(nw), S = words(text), n = T.length, m = S.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = near(T[i], S[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const hit = new Array(n).fill(false); let i = 0, j = 0;
  while (i < n && j < m) { if (near(T[i], S[j])) { hit[i++] = true; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++; }
  return { hit, s: L[0][0] / n, extra: m - L[0][0], text };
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
const bump = (sel, s = 1.35) => { const e = typeof sel === "string" ? $(sel) : sel; e && e.animate([{ transform: "scale(1)" }, { transform: `scale(${s})` }, { transform: "scale(1)" }], { duration: 380, easing: "cubic-bezier(.3,1.6,.5,1)" }); };
const shake = el => el.animate([{ transform: "translateX(0)" }, { transform: "translateX(-12px)" }, { transform: "translateX(12px)" }, { transform: "translateX(-7px)" }, { transform: "translateX(7px)" }, { transform: "none" }], { duration: 420 });
let toastT;
function toast(msg) { const t = $("#toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("show"), 2200); }
function setMascot(e) { const m = $("#mascot"); m.textContent = e; m.animate([{ transform: "scale(.6) rotate(-15deg)" }, { transform: "scale(1.2) rotate(8deg)" }, { transform: "none" }], { duration: 450, easing: "cubic-bezier(.3,1.6,.5,1)" }); }
function flyXp(pts, from) {
  const s = document.createElement("div"); s.className = "flyxp"; s.textContent = "+" + pts; document.body.appendChild(s);
  const a = from.getBoundingClientRect(), b = $("#xpStat").getBoundingClientRect();
  const x0 = a.left + a.width / 2, y0 = a.top + Math.min(a.height / 2, 80), dx = b.left + b.width / 2 - x0, dy = b.top - y0;
  s.style.left = x0 + "px"; s.style.top = y0 + "px";
  s.animate([
    { transform: "translate(-50%,0) scale(.4)", opacity: 0 },
    { transform: "translate(-50%,-30px) scale(1.5)", opacity: 1, offset: .3 },
    { transform: `translate(calc(-50% + ${dx}px),${dy}px) scale(.5)`, opacity: .3 }
  ], { duration: 1100, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { s.remove(); $("#xp").textContent = st.xp; bump("#xpStat"); sfx.tick(); };
}
let glossT;
function gloss(el, w) {
  const g = G[clean(w)], b = $("#gloss");
  if (!g) { b.classList.remove("show"); return; }
  const r = el.getBoundingClientRect();
  b.textContent = g; b.style.left = Math.max(70, Math.min(innerWidth - 70, r.left + r.width / 2)) + "px"; b.style.top = r.top - 10 + "px";
  b.classList.add("show"); clearTimeout(glossT); glossT = setTimeout(() => b.classList.remove("show"), 1500);
}
// İngilizce cümleyi dokunulabilir kelimelere böler (karaoke + Türkçe ipucu)
function wordSpans(parent, blank = -1) {
  parent.innerHTML = "";
  return cur.words.map((w, i) => {
    const s = document.createElement("span"); s.className = "w" + (i === blank ? " blank" : "");
    s.textContent = i === blank ? "?" + (w.match(/[.,!?]+$/) || [""])[0] : w;
    s.onclick = () => { if (i === blank && !done) return; gloss(s, w); say(w.replace(/[.,!?]/g, "")); };
    parent.append(s, " ");
    return s;
  });
}

/* ================= Oyun ================= */
let level = st.lvl, cur = null, toks = [], picked = [], done = false, combo = 0, listened = false, hints = 0, pending = null;
const seen = new Set();
const unlocked = i => i === 0 || st.prog[LV[i - 1]] >= NEED;

function gen() {
  const revMode = st.mode === "rev";
  if (revMode || Math.random() < .25) {
    const d = dueRev(revMode ? null : level);
    if (d.length) { const r = d[Math.random() * d.length | 0]; return { en: r.en, tr: r.tr, lvl: r.lvl, t: r.t, rev: true }; }
  }
  const mine = TPL.map((x, i) => [x, i]).filter(([x]) => x[0] === level), hand = HAND.filter(h => h[0] === level);
  for (let k = 0; k < 40; k++) {
    let o;
    if (Math.random() < .15 && hand.length) { const h = hand[Math.random() * hand.length | 0]; o = { en: h[1], tr: h[2], t: -1 }; }
    else { const [x, i] = mine[Math.random() * mine.length | 0], r = x[1](); o = { en: r[0], tr: r[1], t: i }; }
    o.lvl = level;
    if (!seen.has(o.en) || k === 39) { seen.add(o.en); return o; }
  }
}
function pickMode() {
  if (st.mode !== "mix" && st.mode !== "rev") return st.mode;
  const w = { build: 4, choose: 2, fill: 2 };
  if (st.tts && synth) w.listen = 1.5;
  let r = Math.random() * Object.values(w).reduce((a, b) => a + b, 0);
  for (const k in w) { r -= w[k]; if (r < 0) return k; }
  return "build";
}
// Aynı şablondan benzer cümleler: çeviri seçeneklerini zorlaştırır
function distract(n) {
  const out = [], en = new Set([cur.en]), tr = new Set([cur.tr]), hand = HAND.filter(h => h[0] === cur.lvl), tpl = TPL.filter(x => x[0] === cur.lvl);
  for (let k = 0; k < 80 && out.length < n; k++) {
    let o;
    if (cur.t >= 0 && k < 50) { const r = TPL[cur.t][1](); o = { en: r[0], tr: r[1] }; }
    else if (hand.length && Math.random() < .6) { const h = hand[Math.random() * hand.length | 0]; o = { en: h[1], tr: h[2] }; }
    else { const r = tpl[Math.random() * tpl.length | 0][1](); o = { en: r[0], tr: r[1] }; }
    if (!en.has(o.en) && !tr.has(o.tr)) { en.add(o.en); tr.add(o.tr); out.push(o); }
  }
  return out;
}
function fillDistract(k, n) {
  let pool = [NS, VB, VP, AS].find(a => a.includes(k));
  if (!pool) pool = Object.keys(G).filter(x => !STOP.has(x) && /^[a-z]+$/.test(x) && Math.abs(x.length - k.length) <= 3);
  const inSent = new Set(cur.words.map(clean));
  return shuffle(pool.filter(x => x !== k && !inSent.has(x))).slice(0, n);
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
      if (lock) { toast(`${LV[i - 1]}'de ${NEED} doğru yap, ${l} açılsın`); shake(b); return; }
      if (l === level) return;
      level = st.lvl = l; save(); combo = 0; renderHud(); nextRound();
    };
    nav.appendChild(b);
  });
  renderModes();
  $("#combo").textContent = combo >= 2 ? `🔥 ${combo}x kombo` : "";
}
function renderModes() {
  const nav = $("#modes"), sx = nav.scrollLeft, due = dueRev().length;
  nav.innerHTML = "";
  Object.entries(MODES).forEach(([k, [ic, name]]) => {
    if (k === "speak" && !SR) return;
    if (k === "rev" && !st.rev.length) return;
    const b = document.createElement("button");
    b.className = st.mode === k ? "on" : "";
    b.innerHTML = `${ic} ${name}${k === "rev" && due ? ` <i>${due}</i>` : ""}`;
    b.onclick = () => {
      if (st.mode === k) return;
      if (k === "rev" && !due) { toast("Şu an tekrar zamanı gelen hata yok 🎉"); return; }
      if (k === "listen" && !st.tts) toast("🔇 Sesli okuma kapalı · ⚙️ Ayarlar'dan aç");
      st.mode = k; save(); combo = 0; renderModes(); nextRound();
    };
    nav.appendChild(b);
  });
  nav.scrollLeft = sx;
}

function setBubble(text) { $("#tr").textContent = text; }
function build() {
  const r = gen(), m = pickMode();
  cur = Object.assign(r, { words: r.en.split(" "), mode: m, spans: [], sel: null, said: null, bad: [] });
  toks = []; picked = []; done = false; listened = false; hints = 0;
  $("#answer").hidden = $("#pool").hidden = m !== "build";
  $("#alt").hidden = m === "build";
  $("#alt").innerHTML = ""; $("#pool").innerHTML = ""; $("#answer").innerHTML = "";
  $("#hint").hidden = m === "speak";
  $("#sayTr").hidden = false;
  (R[cur.mode] || R.build)();
  $("#tag").textContent = MODES[cur.mode][0] + " " + MODES[cur.mode][1] + (r.rev ? " · 🔁 tekrar" : "");
  $("#help").textContent = HELP[cur.mode];
  $(".bubble").animate([{ transform: "scale(.9)", opacity: 0 }, { transform: "scale(1.03)", opacity: 1 }, { transform: "none" }], { duration: 380, easing: "ease-out" });
  if (cur.mode !== "build") $("#alt").animate([{ transform: "translateY(20px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.3,1.4,.5,1)" });
  setMascot(cur.rev ? "🧐" : "🦊");
  renderHud(); updateCheck();
}

/* ---------- Alıştırma türleri ---------- */
function optionButtons(list, label, grid) {
  const box = document.createElement("div"); box.className = "opts" + (grid ? " grid" : "");
  list.forEach(o => {
    const b = document.createElement("button"); b.className = "opt"; b.textContent = label(o); o.el = b;
    b.onclick = () => {
      if (done) return;
      list.forEach(x => x.el.classList.toggle("sel", x === o));
      cur.sel = o; sfx.pop(); buzz(5); bump(b, 1.05); updateCheck();
      if (o.say) say(o.say);
    };
    box.appendChild(b);
  });
  $("#alt").appendChild(box);
  cur.opts = list;
}
const R = {
  build() {
    setBubble(cur.tr);
    const pool = $("#pool");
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
  },
  choose() {
    cur.dir = Math.random() < .5 ? "en" : "tr";
    const list = shuffle([{ en: cur.en, tr: cur.tr, ok: true }, ...distract(3)]);
    if (cur.dir === "en") { cur.spans = wordSpans($("#tr")); optionButtons(list, o => o.tr); }
    else { setBubble(cur.tr); list.forEach(o => o.say = o.en); optionButtons(list, o => o.en); }
  },
  fill() {
    const cand = cur.words.map((w, i) => ({ w, i, k: clean(w) })).filter(o => o.k.length >= 3 && !STOP.has(o.k) && G[o.k] && fillDistract(o.k, 3).length === 3);
    if (!cand.length) { cur.mode = "build"; return R.build(); }
    const ws = cand.map(o => wordWeight(o.k) * (o.k.length > 3 ? 1.5 : 1));
    let r = Math.random() * ws.reduce((a, b) => a + b, 0), c = cand[0];
    for (let i = 0; i < cand.length; i++) { r -= ws[i]; if (r < 0) { c = cand[i]; break; } }
    cur.blank = c.i; cur.ans = c.k;
    setBubble(cur.tr);
    const sent = document.createElement("div"); sent.className = "sent"; $("#alt").appendChild(sent);
    cur.spans = wordSpans(sent, c.i);
    const fmt = k => c.i === 0 ? k[0].toUpperCase() + k.slice(1) : k;
    optionButtons(shuffle([c.k, ...fillDistract(c.k, 3)]).map(k => ({ k, ok: k === c.k, say: k })), o => fmt(o.k), true);
  },
  listen() {
    $("#tr").innerHTML = `<div>Dinle ve duyduğunu yaz 👂</div><button class="reveal" id="reveal">👁 Türkçesini göster (-2 XP)</button>`;
    $("#sayTr").hidden = true;
    $("#reveal").onclick = () => { hints++; setBubble(cur.tr); $("#sayTr").hidden = false; };
    $("#alt").innerHTML = `<textarea class="typed" id="typed" rows="3" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Duyduğun cümleyi buraya yaz…"></textarea><div class="diff" id="diff"></div>`;
    const ta = $("#typed");
    ta.oninput = updateCheck;
    ta.onkeydown = e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ta.blur(); check(); } };
    if (!st.tts) toast("🔇 Sesli okuma kapalı · ⚙️ Ayarlar'dan aç");
    setTimeout(() => { if (cur.mode === "listen" && !done) say(cur.en); }, 500);
  },
  speak() {
    setBubble(cur.tr);
    $("#alt").innerHTML = `<div class="sent" id="sent"></div><button class="mic" id="mic" aria-label="Konuş">🎤</button><div class="heard" id="heard">Mikrofona dokun ve cümleyi İngilizce oku</div>`;
    cur.spans = wordSpans($("#sent"));
    $("#mic").onclick = startRec;
  }
};

let rec = null;
function startRec() {
  if (done) return;
  if (!SR) return toast("Bu tarayıcı konuşma tanımayı desteklemiyor");
  if (rec) { rec.stop(); return; }
  if (synth) synth.cancel();
  let best = null;
  try {
    rec = new SR(); rec.lang = "en-US"; rec.interimResults = true; rec.maxAlternatives = 3; rec.continuous = false;
  } catch (e) { rec = null; return toast("🎤 Konuşma tanıma başlatılamadı"); }
  const mic = $("#mic"), heard = $("#heard");
  mic.classList.add("on"); heard.textContent = "Dinliyorum…"; buzz(10);
  rec.onresult = e => {
    let txt = "";
    for (let i = 0; i < e.results.length; i++) txt += e.results[i][0].transcript;
    heard.textContent = txt;
    const last = e.results[e.results.length - 1];
    if (last.isFinal) best = Array.from({ length: last.length }, (_, k) => align(last[k].transcript)).reduce((a, b) => b.s > a.s ? b : a);
  };
  rec.onerror = e => toast(/not-allowed|service-not-allowed/.test(e.error) ? "🎤 Mikrofon izni gerekli (Safari: Siri & Dikte açık olmalı)" : e.error === "no-speech" ? "🎤 Ses duyamadım, tekrar dene" : "🎤 Hata: " + e.error);
  rec.onend = () => {
    mic.classList.remove("on"); rec = null;
    if (!best || cur.mode !== "speak") return;
    cur.said = best;
    cur.spans.forEach((s, i) => { s.classList.toggle("good", best.hit[i]); s.classList.toggle("wrong", !best.hit[i]); });
    heard.innerHTML = `“${esc(best.text)}”<b>%${Math.round(best.s * 100)}</b>`;
    updateCheck();
    if (best.s >= .8) check(); else { sfx.back(); setMascot("🤔"); }
  };
  try { rec.start(); } catch (e) { mic.classList.remove("on"); rec = null; toast("🎤 Konuşma tanıma başlatılamadı"); }
}

function nextRound() {
  hideSheet();
  if (rec) { try { rec.abort(); } catch (e) {} rec = null; }
  if (st.mode === "rev" && !dueRev().length) { st.mode = "mix"; save(); toast("🔁 Tekrar edilecek hata kalmadı!"); }
  const els = toks.length ? toks.map(t => t.el) : [...$("#alt").children];
  if (!els.length) return build();
  const anims = els.map((el, i) => el.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(-18px) scale(.5)" }], { duration: 200, delay: i * 15, fill: "forwards" }));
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

const READY = {
  build: () => picked.length === cur.words.length,
  choose: () => !!cur.sel, fill: () => !!cur.sel,
  listen: () => !!$("#typed") && $("#typed").value.trim().length > 0,
  speak: () => !!cur.said
};
function updateCheck() {
  const c = $("#check"), ready = !done && !!cur && READY[cur.mode]();
  c.disabled = !ready; c.classList.toggle("ready", ready);
}

/* ---------- Sürükle & bırak ---------- */
let drag = null;
function onDown(e, t) {
  if (drag) return;
  e.preventDefault();
  gloss(t.el, t.w);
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
const CHECK = {
  build() {
    picked.forEach((t, i) => t.el.classList.add(t.w === cur.words[i] ? "good" : "wrong"));
    cur.bad = cur.words.map((w, i) => i).filter(i => picked[i].w !== cur.words[i]);
    cur.detail = `${cur.words.length - cur.bad.length}/${cur.words.length} kelime doğru yerde`;
    return picked.map(t => t.w).join(" ") === cur.en;
  },
  choose() {
    cur.opts.forEach(o => o.el.classList.toggle("good", !!o.ok));
    if (!cur.sel.ok) cur.sel.el.classList.add("wrong");
    cur.detail = "Yanlış çeviri";
    return !!cur.sel.ok;
  },
  fill() {
    const ok = cur.sel.ok, b = cur.spans[cur.blank];
    cur.opts.forEach(o => o.el.classList.toggle("good", o.ok));
    if (!ok) { cur.sel.el.classList.add("wrong"); cur.bad = [cur.blank]; }
    b.textContent = cur.words[cur.blank]; b.classList.add("good");
    b.animate([{ transform: "scale(1.5)" }, { transform: "none" }], { duration: 400, easing: "cubic-bezier(.3,1.6,.5,1)" });
    cur.detail = `Doğrusu: ${cur.ans}`;
    return ok;
  },
  listen() {
    const a = align($("#typed").value), d = $("#diff");
    d.innerHTML = ""; cur.spans = wordSpans(d);
    cur.spans.forEach((s, i) => s.classList.add(a.hit[i] ? "good" : "wrong"));
    cur.bad = a.hit.map((h, i) => h ? -1 : i).filter(i => i >= 0);
    cur.detail = `${a.hit.filter(Boolean).length}/${cur.words.length} kelime doğru${a.extra > 0 ? ` · ${a.extra} fazla kelime` : ""}`;
    return a.s === 1 && a.extra === 0;
  },
  speak() {
    cur.bad = cur.said.hit.map((h, i) => h ? -1 : i).filter(i => i >= 0);
    cur.detail = `%${Math.round(cur.said.s * 100)} benzerlik · en az %80 gerekli`;
    return cur.said.s >= .8;
  }
};
function check() {
  if (done || !cur || !READY[cur.mode]()) return;
  done = true; updateCheck();
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  CHECK[cur.mode]() ? win() : lose();
}
function record(ok, pts) {
  const h = st.hist[today()] || (st.hist[today()] = { ok: 0, bad: 0, xp: 0 });
  ok ? h.ok++ : h.bad++; h.xp += pts;
  const ks = Object.keys(st.hist).sort(); while (ks.length > 60) delete st.hist[ks.shift()];
  const m = st.modes[cur.mode] || (st.modes[cur.mode] = { ok: 0, bad: 0 });
  ok ? m.ok++ : m.bad++;
  ok ? st.okN++ : st.badN++;
}
function addXp(pts) {
  const before = st.dayXp;
  st.xp += pts; st.dayXp += pts;
  if (st.lastDay !== today()) {
    st.days = st.lastDay === yesterday() ? st.days + 1 : 1; st.lastDay = today(); st.bestDays = Math.max(st.bestDays, st.days);
    setTimeout(() => { toast(`🔥 ${st.days} günlük seri!`); bump("#daysStat", 1.6); }, 900);
  }
  if (before < GOAL && st.dayXp >= GOAL) { st.goalDays++; setTimeout(() => { toast("🎯 Günlük hedef tamam!"); confetti(200, innerWidth / 2, innerHeight * .3); }, 1200); }
}
function win() {
  combo++; st.bestCombo = Math.max(st.bestCombo, combo);
  const base = { build: 10, listen: 12, fill: 8, choose: 6, speak: 10 }[cur.mode];
  const pen = listened && (cur.mode === "build" || cur.mode === "fill" || (cur.mode === "choose" && cur.dir === "tr")) ? 4 : 0;
  const pts = Math.max(2, base - pen - hints * 2) + Math.min(combo - 1, 5) * 2;
  addXp(pts); st.prog[cur.lvl]++;
  cur.words.forEach(w => track(w, true, cur.en));
  revHit(); record(true, pts);
  if (cur.mode === "speak") { st.speakOk++; if (cur.said.s === 1) st.speakPerfect++; }
  if (cur.mode === "listen") st.listenOk++;
  save();
  if (cur.mode === "build") picked.forEach((t, i) => t.el.animate([{ transform: "none" }, { transform: "translateY(-14px) scale(1.12)" }, { transform: "none" }], { duration: 420, delay: i * 60, easing: "cubic-bezier(.3,1.6,.5,1)" }));
  else bump("#alt", 1.04);
  sfx.ok(); buzz(30); confetti(); setMascot("🤩"); flyXp(pts, cur.mode === "build" ? $("#answer") : $("#alt"));
  if (cur.mode !== "speak") setTimeout(sayKaraoke, 350);
  if (cur.lvl === level && st.prog[level] === NEED && LV.indexOf(level) < LV.length - 1) pending = "levelup";
  const praise = ["Harika!", "Süper!", "Mükemmel!", "Tam isabet!", "Bravo!", "Çok iyi!"];
  const extra = cur.mode === "speak" ? ` · 🎤 %${Math.round(cur.said.s * 100)}` : listened && pen ? " · dinleyerek" : "";
  showSheet("ok", pick(praise), `+${pts} XP${combo >= 2 ? ` · 🔥 ${combo}x kombo` : ""}${extra}${cur.rev ? " · 🔁 hata düzeldi" : ""}`, cur.en, false);
  renderHud(); $("#xp").textContent = st.xp - pts;
  bump("#combo", 1.5);
  checkBadges();
}
function lose() {
  combo = 0;
  // Konuşmada can gitmez: telaffuz denemesi cezasız olmalı
  const soft = cur.mode === "speak";
  if (!soft) { st.hearts = Math.max(0, st.hearts - 1); revMiss(); }
  cur.bad.forEach(i => track(cur.words[i], false, cur.en));
  record(false, 0); save();
  shake(cur.mode === "build" ? $("#answer") : $("#alt"));
  sfx.bad(); buzz([40, 50, 40]); setMascot("😵");
  if (!soft) $("#heartStat").animate([{ transform: "scale(1)", filter: "none" }, { transform: "scale(1.6) rotate(-12deg)", filter: "grayscale(1)" }, { transform: "scale(1)", filter: "none" }], { duration: 600 });
  if (!soft && st.hearts === 0) pending = "nohearts";
  const canRetry = soft || (st.hearts > 0 && (cur.mode === "build" || cur.mode === "listen"));
  showSheet("bad", soft ? "Biraz daha!" : "Olmadı!", cur.detail + (soft ? "" : ` · ❤️ ${st.hearts}`), "Doğrusu: " + cur.en, canRetry);
  renderHud();
  if (!soft) setTimeout(() => say(cur.en), 500);
}
function retry() {
  hideSheet(); done = false; setMascot("🦊");
  if (cur.mode === "build") {
    let k = 0; while (k < picked.length && picked[k].w === cur.words[k]) k++;
    toks.forEach(t => t.el.classList.remove("good", "wrong", "speak"));
    picked = picked.slice(0, k); layout();
  } else if (cur.mode === "listen") { $("#diff").innerHTML = ""; cur.spans = []; }
  else if (cur.mode === "speak") {
    cur.said = null; cur.spans.forEach(s => s.classList.remove("good", "wrong"));
    $("#heard").textContent = "Tekrar dene 🎤 · Önce 🔊 Dinle ile örneği duyabilirsin";
  }
  updateCheck();
}
function hint() {
  if (done) return;
  if (cur.mode === "build") {
    let k = 0; while (k < picked.length && picked[k].w === cur.words[k]) k++;
    picked = picked.slice(0, k);
    const t = toks.find(t => !picked.includes(t) && t.w === cur.words[k]);
    if (!t) return;
    picked.push(t); hints++; layout(); sfx.pop();
    setTimeout(() => t.el.animate([{ boxShadow: "0 0 0 0 #ffc800" }, { boxShadow: "0 0 0 10px #ffc80000" }], { duration: 700 }), 300);
  } else if (cur.mode === "listen") {
    const ta = $("#typed"), typed = words(ta.value), T = cur.words.map(nw);
    let k = 0; while (k < typed.length && k < T.length && near(T[k], typed[k])) k++;
    if (k >= T.length) return;
    ta.value = cur.words.slice(0, k + 1).join(" ") + " "; hints++; updateCheck();
  } else {
    const wrong = cur.opts.filter(o => !o.ok && !o.el.classList.contains("gone"));
    if (wrong.length <= 1) { toast("Daha fazla ipucu yok"); return; }
    const o = pick(wrong); o.el.classList.add("gone");
    if (cur.sel === o) { cur.sel = null; o.el.classList.remove("sel"); updateCheck(); }
    hints++; sfx.back();
  }
  toast("💡 İpucu: ödül -2 XP");
}

/* ---------- Alt panel & modallar ---------- */
function showSheet(kind, title, sub, text, canRetry) {
  const s = $("#sheet"); s.className = "sheet " + kind;
  $("#sheetIcon").textContent = kind === "ok" ? "🎉" : "💥";
  $("#sheetTitle").textContent = title; $("#sheetSub").textContent = sub; $("#sheetText").textContent = text;
  $("#gramBody").innerHTML = grammarOf(cur.en).map(([t, x]) => `<p><b>${t}</b><br>${x}</p>`).join("");
  $("#gram").open = kind === "bad";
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
    modal(`<div class="big">💔</div><h2>Canların bitti</h2><p>Yarın canların otomatik dolar. Bu arada kelime kartlarıyla çalışabilirsin.</p>
      <button class="btn wide" id="mRefill">❤️ Canları doldur</button><button class="btn ghost wide" id="mCards">🃏 Kelime kartları</button>`);
    $("#mRefill").onclick = () => { st.hearts = MAXH; save(); closeModal(); bump("#heartStat", 1.6); nextRound(); };
    $("#mCards").onclick = () => { st.hearts = MAXH; save(); closeModal(); nextRound(); openPage("📖 Kelimelerim", flashcards); };
    return;
  }
  nextRound();
}

/* ================= Rozetler ================= */
const BADGES = [
  ["first", "🐣", "İlk adım", "İlk doğru cevap", () => st.okN, 1],
  ["c10", "🌱", "Isınma", "10 doğru cevap", () => st.okN, 10],
  ["c100", "🌳", "Yüzlük", "100 doğru cevap", () => st.okN, 100],
  ["c500", "🏔️", "Usta", "500 doğru cevap", () => st.okN, 500],
  ["combo5", "🔥", "Alev aldı", "5'li kombo", () => st.bestCombo, 5],
  ["combo15", "☄️", "Durdurulamaz", "15'li kombo", () => st.bestCombo, 15],
  ["streak3", "📅", "Alışkanlık", "3 günlük seri", () => st.bestDays, 3],
  ["streak7", "🗓️", "Haftalık", "7 günlük seri", () => st.bestDays, 7],
  ["streak30", "👑", "Aylık", "30 günlük seri", () => st.bestDays, 30],
  ["goal", "🎯", "Hedef", "Günlük hedefi tamamla", () => st.goalDays, 1],
  ["goal10", "🏹", "Kararlı", "10 gün hedefi tamamla", () => st.goalDays, 10],
  ["b2", "🚀", "B2'ye hoş geldin", "B2 seviyesini aç", () => st.prog.B1, NEED],
  ["c1", "🧠", "C1'e hoş geldin", "C1 seviyesini aç", () => st.prog.B2, NEED],
  ["top", "🏆", "Zirve", `C1'de ${NEED} doğru`, () => st.prog.C1, NEED],
  ["speak1", "🎤", "İlk söz", "Konuşma alıştırmasını geç", () => st.speakOk, 1],
  ["speak100", "🗣️", "Kusursuz telaffuz", "%100 konuşma skoru", () => st.speakPerfect, 1],
  ["listen10", "🎧", "Keskin kulak", "10 dinle-yaz doğru", () => st.listenOk, 10],
  ["words50", "📖", "Kelime avcısı", "50 kelime öğren", learnedCount, 50],
  ["flash50", "🃏", "Kart ustası", "50 kelime kartı çalış", () => st.flashN, 50],
  ["rev10", "🔁", "Hatalardan ders", "10 hatayı tekrar doğru yap", () => st.revFixed, 10],
  ["allmodes", "🎲", "Çok yönlü", "Her alıştırma türünde doğru", () => ["build", "choose", "fill", "listen", "speak"].filter(m => st.modes[m] && st.modes[m].ok).length, SR ? 5 : 4]
];
function checkBadges() {
  const nw = BADGES.filter(b => !st.badges[b[0]] && b[4]() >= b[5]);
  if (!nw.length) return;
  nw.forEach(b => st.badges[b[0]] = today()); save();
  nw.slice(0, 3).forEach((b, i) => setTimeout(() => {
    toast(`🏅 Yeni rozet: ${b[1]} ${b[2]}` + (i === 2 && nw.length > 3 ? ` (+${nw.length - 3})` : ""));
    sfx.lvl(); confetti(90, innerWidth - 40, 30); bump("#badgeBtn", 1.8);
  }, 1800 + i * 2500));
}

/* ================= Sayfalar ================= */
function openPage(title, render) {
  $("#pageTitle").textContent = title;
  const p = $("#page"), b = $("#pageBody"); p.scrollTop = 0; b.onclick = null;
  render(b);
  p.classList.add("show");
}
const closePage = () => { $("#page").classList.remove("show"); renderHud(); };
const dots = s => { const n = strength(s); return "●".repeat(n) + `<u>${"●".repeat(5 - n)}</u>`; };

function wordsPage(b, filter = "all") {
  const all = Object.entries(st.words);
  b.innerHTML = `<div class="kpis"><div class="kpi"><b>${all.length}</b><span>Kelime</span></div><div class="kpi"><b>${learnedCount()}</b><span>Öğrenilen</span></div><div class="kpi"><b>${all.filter(([, s]) => isHard(s)).length}</b><span>Zor</span></div></div>
    <button class="btn wide" id="fcGo">🃏 Kelime kartları</button>
    <div class="seg">${[["all", "Tümü"], ["hard", "Zor"], ["learned", "Öğrenilen"]].map(([k, t]) => `<button data-f="${k}" class="${k === filter ? "on" : ""}">${t}</button>`).join("")}</div>
    <input class="search" id="wq" type="search" placeholder="🔍 Kelime ara (İngilizce/Türkçe)" autocomplete="off" autocapitalize="none">
    <div id="wl"></div>`;
  const list = () => {
    const q = $("#wq").value.trim().toLowerCase();
    const rows = all.filter(([k, s]) => (filter === "all" || (filter === "hard" ? isHard(s) : isLearned(s))) && (!q || k.includes(q) || G[k].toLowerCase().includes(q)))
      .sort((a, b) => strength(a[1]) - strength(b[1]) || b[1].bad - a[1].bad || a[0].localeCompare(b[0]));
    $("#wl").innerHTML = rows.length ? rows.map(([k, s]) => `<div class="wrow"><button class="icon small" data-say="${k}">🔊</button><div><b>${k}</b><span>${esc(G[k])} · ✅${s.ok} ❌${s.bad}</span></div><div class="dots">${dots(s)}</div></div>`).join("")
      : `<div class="empty">${all.length ? "Eşleşen kelime yok" : "Cümle çözdükçe kelimeler buraya eklenir.<br>Şimdiden kelime kartlarıyla başlayabilirsin 🃏"}</div>`;
  };
  list();
  $("#wq").oninput = list;
  $("#wl").onclick = e => { const k = e.target.dataset && e.target.dataset.say; if (k) say(k); };
  b.querySelectorAll(".seg button").forEach(x => x.onclick = () => wordsPage(b, x.dataset.f));
  $("#fcGo").onclick = () => flashcards(b);
}

const FIV = [0, DAY, 2 * DAY, 4 * DAY, 8 * DAY, 16 * DAY];
function flashDeck() {
  const now = Date.now();
  let d = Object.entries(st.words).filter(([, s]) => (s.due || 0) <= now).sort((a, b) => strength(a[1]) - strength(b[1]) || Math.random() - .5).map(x => x[0]);
  if (d.length < 10) d = d.concat(shuffle([...NS, ...VB, ...AS].filter(w => !st.words[w])).slice(0, 10 - d.length));
  return d.slice(0, 10);
}
function flashcards(b) {
  const deck = flashDeck(); let i = 0, known = 0;
  const show = () => {
    if (i >= deck.length) {
      sfx.lvl(); confetti();
      b.innerHTML = `<div class="empty"><div class="big">🎉</div><h2>${known}/${deck.length} biliyordun</h2><p>Bilmediklerin yakında tekrar karşına çıkacak.</p></div>
        <button class="btn wide" id="fcAgain">🃏 Devam et</button><button class="btn ghost wide" id="fcList">📖 Kelime listesi</button>`;
      $("#fcAgain").onclick = () => flashcards(b); $("#fcList").onclick = () => wordsPage(b);
      checkBadges(); return;
    }
    const k = deck[i], s = st.words[k], ex = s && s.ex ? esc(s.ex).replace(new RegExp(`\\b(${k})\\b`, "i"), "<b>$1</b>") : "";
    b.innerHTML = `<div class="fc-top"><span>${i + 1}/${deck.length}</span><div class="bar"><i style="width:${i / deck.length * 100}%"></i></div></div>
      <div class="card3d" id="fc"><div class="inner">
        <div class="face front"><div class="fw">${k}</div><small>Anlamını düşün, sonra çevirmek için dokun</small></div>
        <div class="face back"><div class="fw">${esc(G[k] || "?")}</div>${ex ? `<p class="ex">${ex}</p>` : ""}</div>
      </div></div>
      <div class="fc-actions"><button class="btn badc" id="fcNo" disabled>😕 Bilmedim</button><button class="btn okc" id="fcYes" disabled>🙂 Biliyorum</button></div>
      <button class="btn ghost wide" id="fcSay">🔊 Dinle</button>`;
    const card = $("#fc");
    card.animate([{ transform: "translateX(60px) rotate(4deg)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 350, easing: "cubic-bezier(.3,1.4,.5,1)" });
    card.onclick = () => { card.classList.toggle("flip"); sfx.flip(); $("#fcNo").disabled = $("#fcYes").disabled = false; };
    $("#fcSay").onclick = () => say(k);
    const answer = ok => {
      const w = st.words[k] || (st.words[k] = { n: 0, ok: 0, bad: 0, box: 0, due: 0 });
      if (ok) { w.box = Math.min(5, w.box + 1); w.due = Date.now() + FIV[w.box]; known++; addXp(1); sfx.ok(); }
      else { w.box = 0; w.due = Date.now(); w.bad++; sfx.back(); }
      st.flashN++; save(); buzz(10);
      card.animate([{ transform: "none" }, { transform: `translateX(${ok ? 120 : -120}%) rotate(${ok ? 14 : -14}deg)`, opacity: 0 }], { duration: 300, easing: "ease-in", fill: "forwards" }).onfinish = () => { i++; show(); };
    };
    $("#fcNo").onclick = () => answer(false); $("#fcYes").onclick = () => answer(true);
    setTimeout(() => say(k), 250);
  };
  show();
}

function statsPage(b) {
  const days = [...Array(7)].map((_, k) => { const d = new Date(); d.setDate(d.getDate() - 6 + k); return d; });
  const dn = ["Pz", "Pt", "Sa", "Ça", "Pe", "Cu", "Ct"], max = Math.max(10, ...days.map(d => (st.hist[d.toLocaleDateString("sv")] || {}).xp || 0));
  const tot = st.okN + st.badN, acc = tot ? Math.round(st.okN / tot * 100) : 0;
  const hard = Object.entries(st.words).filter(([, s]) => s.bad > 0).sort((a, b) => (b[1].bad - b[1].ok / 3) - (a[1].bad - a[1].ok / 3)).slice(0, 8);
  b.innerHTML = `<div class="kpis">
      <div class="kpi"><b>⚡ ${st.xp}</b><span>Toplam XP</span></div><div class="kpi"><b>✅ ${st.okN}</b><span>Doğru</span></div><div class="kpi"><b>🎯 %${acc}</b><span>Doğruluk</span></div>
      <div class="kpi"><b>🔥 ${st.days}</b><span>Seri (en iyi ${st.bestDays})</span></div><div class="kpi"><b>💥 ${st.bestCombo}</b><span>En iyi kombo</span></div><div class="kpi"><b>📖 ${learnedCount()}</b><span>Öğrenilen kelime</span></div>
    </div>
    <h3>Son 7 gün (XP)</h3>
    <div class="chart">${days.map((d, k) => { const h = st.hist[d.toLocaleDateString("sv")] || { xp: 0 }; return `<div class="${k === 6 ? "today" : ""}"><small>${h.xp || ""}</small><i style="height:${h.xp / max * 100}%;animation-delay:${k * 60}ms"></i>${dn[d.getDay()]}</div>`; }).join("")}</div>
    <h3>Alıştırma türleri</h3>
    ${["build", "choose", "fill", "listen", "speak"].filter(m => m !== "speak" || SR).map(m => { const x = st.modes[m] || { ok: 0, bad: 0 }, t = x.ok + x.bad, p = t ? Math.round(x.ok / t * 100) : 0; return `<div class="mrow"><span>${MODES[m].join(" ")}</span><div class="bar"><i style="width:${p}%"></i></div><span>${t ? `%${p} · ${x.ok}/${t}` : "—"}</span></div>`; }).join("")}
    <h3>Seviyeler</h3>
    ${LV.map(l => `<div class="mrow"><span>${l}</span><div class="bar"><i style="width:${Math.min(100, st.prog[l] / NEED * 100)}%;background:linear-gradient(90deg,var(--ok),#89e219)"></i></div><span>${st.prog[l]} doğru</span></div>`).join("")}
    <h3>Zorlandığın kelimeler</h3>
    ${hard.length ? hard.map(([k, s]) => `<div class="wrow"><button class="icon small" data-say="${k}">🔊</button><div><b>${k}</b><span>${esc(G[k])}</span></div><span>❌ ${s.bad}</span></div>`).join("") : `<div class="empty">Henüz zorlandığın kelime yok 💪</div>`}
    ${st.rev.length ? `<h3>Tekrar listesi</h3><div class="mrow"><span>🔁 ${st.rev.length} cümle</span><div></div><span>${dueRev().length} hazır</span></div>` : ""}`;
  b.onclick = e => { const k = e.target.dataset && e.target.dataset.say; if (k) say(k); };
}

function badgesPage(b) {
  const got = BADGES.filter(x => st.badges[x[0]]).length;
  b.innerHTML = `<div class="kpis" style="grid-template-columns:1fr"><div class="kpi"><b>🏅 ${got}/${BADGES.length}</b><span>Kazanılan rozet</span></div></div><h3>Rozetler</h3>
    <div class="badges">${BADGES.map(([id, ic, name, desc, fn, need]) => {
      const d = st.badges[id], v = Math.min(fn(), need);
      return `<div class="badge ${d ? "got" : ""}"><div class="bi">${ic}</div><b>${name}</b><span>${desc}</span>${d ? `<span>✓ ${d}</span>` : `<div class="bar"><i style="width:${v / need * 100}%"></i></div><span>${v}/${need}</span>`}</div>`;
    }).join("")}</div>`;
}

/* ================= Tema & ayarlar ================= */
const mq = matchMedia("(prefers-color-scheme: light)");
function applyTheme() {
  const t = st.theme === "auto" ? (mq.matches ? "light" : "dark") : st.theme;
  document.documentElement.dataset.theme = t;
  $("meta[name=theme-color]").content = t === "light" ? "#f6f4ff" : "#0d1024";
}
mq.addEventListener ? mq.addEventListener("change", applyTheme) : mq.addListener(applyTheme);

function openSettings() {
  const opts = (lang, cur) => voiceList(lang).map(v => `<option value="${esc(v.voiceURI)}" ${v === cur ? "selected" : ""}>${esc(v.name)} (${v.lang})</option>`).join("") || "<option>Ses bulunamadı</option>";
  modal(`<h2>⚙️ Ayarlar</h2>
    <label class="row"><span>🎨 Tema</span><select id="sTheme">${[["dark", "🌙 Koyu"], ["light", "☀️ Açık"], ["auto", "📱 Sistem"]].map(([k, t]) => `<option value="${k}" ${st.theme === k ? "selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="row"><span>🔊 Sesli okuma</span><input type="checkbox" class="switch" id="sTts" ${st.tts ? "checked" : ""}></label>
    <label class="row"><span>🎵 Ses efektleri</span><input type="checkbox" class="switch" id="sSfx" ${st.sfx ? "checked" : ""}></label>
    <label class="row"><span>🇬🇧 İngilizce ses</span><select id="sVoiceEn">${opts("en", pickVoice("en"))}</select></label>
    <label class="row"><span>🇹🇷 Türkçe ses</span><select id="sVoiceTr">${opts("tr", pickVoice("tr"))}</select></label>
    <label class="row"><span>🗣️ Konuşma hızı</span><input type="range" id="sRate" min="0.5" max="1.2" step="0.05" value="${st.rate}"></label>
    <p class="note">iPhone'da daha doğal ses için: Ayarlar › Erişilebilirlik › Seslendirilen İçerik › Sesler › English › <b>Ava (Premium)</b> veya <b>Zoe (Premium)</b> indir, sonra buradan seç.</p>
    <p class="note">${SR ? "🎤 Konuşma alıştırması için mikrofon izni istenecek. iPhone'da <b>Siri & Dikte</b> açık olmalı." : "🎤 Bu tarayıcı konuşma tanımayı desteklemiyor. iPhone'da Safari, bilgisayarda Chrome/Edge dene."}</p>
    <button class="btn ghost wide" id="sTest">Sesi dene</button>
    <button class="btn ghost wide" id="sReset">İlerlemeyi sıfırla</button>
    <button class="btn wide" id="mClose">Kapat</button>`);
  $("#sTheme").onchange = e => { st.theme = e.target.value; save(); applyTheme(); };
  $("#sTts").onchange = e => { st.tts = e.target.checked; save(); };
  $("#sSfx").onchange = e => { st.sfx = e.target.checked; save(); if (st.sfx) sfx.pop(); };
  $("#sVoiceEn").onchange = e => { st.voiceEn = e.target.value; save(); say("The report is ready for review."); };
  $("#sVoiceTr").onchange = e => { st.voiceTr = e.target.value; save(); say("Rapor incelemeye hazır.", "tr", 1); };
  $("#sRate").oninput = e => { st.rate = +e.target.value; save(); };
  $("#sTest").onclick = () => say("The report is ready for review.");
  $("#sReset").onclick = () => {
    if (!confirm("Tüm ilerleme, kelimeler ve rozetler silinsin mi?")) return;
    const keep = { tts: st.tts, sfx: st.sfx, rate: st.rate, theme: st.theme, voiceEn: st.voiceEn, voiceTr: st.voiceTr };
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
$("#sayTr").onclick = () => cur.mode === "choose" && cur.dir === "en" ? say(cur.en) : say(cur.tr, "tr", 1);
$("#sheetSay").onclick = sayKaraoke;
$("#settingsBtn").onclick = openSettings;
$("#wordsBtn").onclick = () => openPage("📖 Kelimelerim", wordsPage);
$("#statsBtn").onclick = () => openPage("📊 İstatistik", statsPage);
$("#badgeBtn").onclick = () => openPage("🏅 Rozetler", badgesPage);
$("#pageBack").onclick = closePage;
$("#modal").addEventListener("click", e => { if (e.target.id === "modal") closeModal(); });
document.addEventListener("pointerdown", () => { tone([1], .001, "sine", 0, 0); }, { once: true });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
applyTheme();
build();
