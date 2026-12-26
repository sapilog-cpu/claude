// 소리: 나무 말, 말발굽, 실로폰. 그리고 한국어로 읽어주기
export const conf = {fx: true, talk: true};
let ac; const ctx = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {} } if (ac.state !== 'running') ac.resume(); return ac };
export const wake = () => { try { ctx() } catch {} };
const go = f => { if (!conf.fx) return; try { const a = ctx(); f(a, a.currentTime) } catch {} };
const env = (a, t, v, d, at = .004) => { const g = a.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + at); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(a.destination); return g };
const tone = (a, t, f0, f1, v, d, type = 'sine') => { const o = a.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + d * .8); o.connect(env(a, t, v, d)); o.start(t); o.stop(t + d + .02) };
const noise = (a, t, d, f0, f1, v, q = 1, type = 'bandpass') => { const n = a.createBuffer(1, Math.ceil(a.sampleRate * d), a.sampleRate), x = n.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = a.createBufferSource(), b = a.createBiquadFilter(); s.buffer = n; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(b).connect(env(a, t, v, d, .01)); s.start(t) };
export const tock = (k = 1) => go((a, t) => { tone(a, t, 260 * k, 130 * k, .34, .13); noise(a, t, .04, 1500 * k, 700 * k, .3, 1.5) });
export const tap = () => go((a, t) => tone(a, t, 620, 480, .12, .07, 'triangle'));
export const hoof = i => go((a, t) => { const f = [760, 640, 330][i]; tone(a, t + .02, f, f * .6, i === 2 ? .42 : .3, i === 2 ? .16 : .07, 'triangle'); noise(a, t + .02, .03, f * 2.4, f, .32, 3); if (i < 2) { tone(a, t + .1, f * 1.12, f * .7, .18, .05, 'triangle') } });
export const swish = d => go((a, t) => noise(a, t, Math.max(.15, d), 500, 1500, .09, .8));
export const whoosh = () => go((a, t) => noise(a, t, .32, 300, 1900, .14, .9));
export const bonk = () => go((a, t) => { tone(a, t, 210, 70, .55, .24); tone(a, t, 520, 180, .2, .1, 'triangle'); noise(a, t, .06, 1300, 400, .4, 1) });
// 불이 확 붙고 타닥타닥 탄다
export const fire = () => go((a, t) => { noise(a, t, .7, 250, 1100, .22, .7); noise(a, t + .3, 1.7, 420, 260, .13, .5); for (let i = 0; i < 13; i++) noise(a, t + .3 + Math.random() * 1.6, .025, 2600 + Math.random() * 1800, 1400, .1 + Math.random() * .16, 2.5) });
// 가루가 되어 스르르 무너진다
export const crumble = () => go((a, t) => { noise(a, t, 1.5, 2400, 700, .16, .6); for (let i = 0; i < 12; i++) noise(a, t + Math.random() * 1.3, .03, 900 + Math.random() * 900, 500, .14, 1.5) });
export const dizzy = () => go((a, t) => [880, 990, 880, 990, 1100].forEach((f, i) => tone(a, t + i * .09, f, f * 1.04, .05, .12)));
export const chime = (L, gap = .1, v = .13) => go((a, t) => L.forEach((f, i) => { tone(a, t + i * gap, f, f, v, .55); tone(a, t + i * gap, f * 2, f * 2, v * .3, .3) }));
const SC = [523, 587, 659, 784, 880, 1047, 1175, 1319]; export const pluck = i => chime([SC[Math.min(i, 7)], SC[Math.min(i, 7)] * 1.5], .06);
export const hooray = () => chime([523, 659, 784, 1047, 784, 1047], .11, .14);
export const even = () => chime([523, 659, 587, 523], .16, .11);
export const oops = () => go((a, t) => { tone(a, t, 330, 250, .16, .2, 'triangle'); tone(a, t + .16, 250, 190, .16, .26, 'triangle') });
export const click = () => go((a, t) => { tone(a, t, 900, 1300, .1, .06); tone(a, t + .06, 1300, 1500, .08, .08) });
/* 읽어주기: 미리 만들어 둔 목소리(voice.mp3 안에 짧은 소리들이 이어져 있다). 없으면 기기의 한국어 목소리 */
let bank = null, blob = null, cur = null, tick = 0; const memo = new Map();
export const loadVoice = () => Promise.all([fetch('voice.json').then(r => r.json()), fetch('voice.mp3').then(r => r.arrayBuffer())]).then(([j, b]) => { bank = j; blob = b }).catch(() => {});
let voice = null; const syn = window.speechSynthesis, find = () => { try { const V = syn.getVoices().filter(v => /^ko/i.test(v.lang)); voice = V.find(v => /yuna|유나|google/i.test(v.name)) || V[0] || null } catch {} return voice };
if (syn) { find(); try { syn.addEventListener('voiceschanged', find) } catch {} }
export const canTalk = () => !!bank || !!(syn && (voice || find()));
export const missing = new Set(), heard = [];
const clip = (t, by) => { const T = bank?.[t]; return T ? T[by] || T[''] || Object.values(T)[0] : null };
async function load(at) { const k = at[0]; if (memo.has(k)) return memo.get(k); const a = ctx(), B = await new Promise((r, j) => { const p = a.decodeAudioData(blob.slice(at[0], at[0] + at[1]), r, j); p?.catch?.(j) }); memo.set(k, B); if (memo.size > 60) memo.delete(memo.keys().next().value); return B }
function play(B, v = 1) { const a = ctx(), s = a.createBufferSource(), g = a.createGain(); g.gain.value = v; s.buffer = B; s.connect(g).connect(a.destination); s.start(); return s }
let fin = Promise.resolve(); export const done = (max = 4500) => Promise.race([fin, new Promise(r => setTimeout(r, max))]);
let last = ['', '']; export function say(t, by = '', force = false) {
  last = [t, by]; heard.push([t, by]); const n = ++tick; if (!conf.talk && !force) { fin = Promise.resolve(); return } let end; fin = new Promise(r => { end = r }); const c = clip(t, by); if (bank && !(bank[t] && (bank[t][by] || bank[t]['']))) missing.add(by + '|' + t); quietNow();
  if (c) { load(c).then(B => { if (n === tick) { cur = play(B); cur.onended = end } else end() }).catch(end); return } if (!syn || !(voice || find())) return end();
  try { const u = new SpeechSynthesisUtterance(t); u.voice = voice; u.lang = 'ko-KR'; u.rate = .95; u.pitch = 1.15; u.onend = u.onerror = end; syn.speak(u) } catch { end() }
}
// 나이트의 "하나! 둘! 콩!" — 발걸음에 딱 맞춰
const BEAT = ['하나!', '둘!', '콩!']; export const count = i => { if (!conf.talk || !conf.fx) return; const c = clip(BEAT[i], 'n'); if (c) { if (!i) { tick++; quietNow() } load(c).then(B => play(B)).catch(() => {}) } else missing.add('n|' + BEAT[i]) };
export const warm = L => { if (bank && ac) for (const [t, by] of L) { const c = clip(t, by); if (c) load(c).catch(() => {}) } };
const quietNow = () => { try { cur?.stop() } catch {} cur = null; try { syn?.cancel() } catch {} };
export const again = () => say(...last, true), keep = (t, by) => { last = [t, by] };
export const quiet = () => { tick++; quietNow() };
