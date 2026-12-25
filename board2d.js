// 움직이지 않는 2D 판: 말, 별, 표시, 화살표, 잡는 장면. 규칙은 모르고, 칸은 'e4'처럼 쓴다
import * as S from './snd.js';
export const conf = {cine: 'on'};
const mk = (c, p, html = '', t = 'div') => { const e = document.createElement(t); e.className = c; if (html) e.innerHTML = html; p?.append(e); return e };
let L = {}, view = '', speed = 1, epoch = 0, film = false, films = 0; const run = new Set();
export const men = {};
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const xy = s => { const x = s.charCodeAt(0) - 97, y = s[1] - 1; return view === 'b' ? [7 - x, y] : [x, 7 - y] };
const tr = s => { const [x, y] = xy(s); return `translate(${x * 100}%,${y * 100}%)` };
const put = (e, s) => { e._s = s; e.style.transform = tr(s); if (e._m) e.style.zIndex = 10 + xy(s)[1] };
export const sprite = (t, c) => `<img src="${c}${t}.webp" alt="" draggable="false">`;
/* 움직임은 모두 여기를 지난다: 화면을 떠나면 멈추고, rush()로 빨리 감는다 */
export function anim(e, k, o) { if (!e) return Promise.resolve(); const a = e.animate(k, {easing: 'ease-in-out', fill: 'both', ...(typeof o === 'number' ? {duration: o} : o)}); a.playbackRate = speed; run.add(a); return a.finished.catch(() => {}).then(() => { run.delete(a); if (!o.hold) try { a.cancel() } catch {} }) }
export const tween = ms => anim(L.root, [{}, {}], ms);
export const rush = () => { if (!film) return false; speed = 7; run.forEach(a => { a.playbackRate = 7 }); return true };
export const filming = () => film;
const stopAll = () => { epoch++; run.forEach(a => { try { a.cancel() } catch {} }); run.clear(); film = false; speed = 1; L.cut.hidden = true; L.cut.replaceChildren(); hideHand() };

export function init(root) {
  root.innerHTML = '<img class="bimg" src="board8.webp" alt=""><div class="grid"><div class="co"></div><div class="marks"></div><svg class="lines" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="stars"></div><div class="men"></div><div class="tags"></div><svg class="lines top" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="fx"></div></div><div class="cut" hidden></div>';
  const q = s => root.querySelector(s); L = {root, grid: q('.grid'), co: q('.co'), marks: q('.marks'), lines: q('.lines'), top: q('.lines.top'), stars: q('.stars'), men: q('.men'), tags: q('.tags'), fx: q('.fx'), cut: q('.cut')}; look('w', 'home');
}
// 어느 쪽에서 볼지. 판의 자리와 크기는 바뀌지 않는다
export function look(side = view, kind = document.body.dataset.v) {
  document.body.dataset.v = kind; if (side === view) return; view = side; noArrows(); const f = [...'abcdefgh'], r = [8, 7, 6, 5, 4, 3, 2, 1]; if (side === 'b') { f.reverse(); r.reverse() }
  L.co.innerHTML = r.map((n, i) => `<i class="${i % 2 ? 'l' : 'd'}" style="top:${i * 12.5}%">${n}</i>`).join('') + f.map((c, i) => `<b class="${i % 2 ? 'd' : 'l'}" style="left:${i * 12.5}%">${c}</b>`).join('');
  for (const k of ['marks', 'stars', 'men', 'tags']) for (const e of L[k].children) if (e._s) put(e, e._s);
}
/* ---------- 말 ---------- */
function add(s, t, c) { const e = mk(`man ${t}`, null, `<i class="sh"></i><div class="bd">${sprite(t, c)}</div>`); e._m = true; put(e, s); L.men.append(e); men[s] = {e, bd: e.querySelector('.bd'), userData: {type: t, color: c}} }
export function lay(list) { stopAll(); L.men.replaceChildren(); L.fx.replaceChildren(); for (const k in men) delete men[k]; for (const [s, t, c] of list) add(s, t, c) }
export const drop = s => { const m = men[s]; if (m) { m.e.classList.remove('held'); put(m.e, s) } };
export function carry(s, p) { const m = men[s]; if (!m || !p) return; m.e.style.zIndex = 90; m.e.classList.add('held'); m.e.style.transform = `translate(${(p.u - .5) * 100}%,${(p.v - .9) * 100}%)` }
export const nudge = s => { const m = men[s]; return m && anim(m.bd, [{transform: 'none'}, {transform: 'rotate(-6deg)'}, {transform: 'rotate(5deg)'}, {transform: 'rotate(-3deg)'}, {transform: 'none'}], 380) };
/* ---------- 별과 표시 ---------- */
export function setStars(list) { L.stars.replaceChildren(); for (const s of list) put(mk('star', L.stars, '<img src="star.webp" alt="">'), s) }
export async function takeStar(s) { const e = [...L.stars.children].find(x => x._s === s); if (!e) return; e._s = null; await anim(e.firstChild, [{transform: 'none', opacity: 1}, {transform: 'translateY(-45%) scale(1.25) rotate(40deg)', opacity: 1, offset: .5}, {transform: 'translateY(-80%) scale(.4) rotate(90deg)', opacity: 0}], 460); e.remove() }
export const clearMarks = () => { L.marks.replaceChildren(); L.tags.replaceChildren(); L.lines.replaceChildren() };
export const mark = (g, k, s, html = '<i></i>') => { const e = mk(`mk ${k} ${(s.charCodeAt(0) + +s[1]) % 2 ? 'lt' : 'dk'}`, g === 'tag' ? L.tags : L.marks, html); put(e, s); return e };
/* ---------- 길과 화살표 ---------- */
const mid = s => { const [x, y] = xy(s); return [x + .5, y + .5] }, svg = (box, t, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); box.append(e); return e };
export const isL = (a, b) => { const x = Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), y = Math.abs(a[1] - b[1]); return x + y === 3 && x > 0 && y > 0 };
// 나이트의 길: 곧게 두 칸, 옆으로 한 칸
export const legs = (a, b) => { const ax = a.charCodeAt(0), ay = +a[1], bx = b.charCodeAt(0), by = +b[1], up = Math.abs(by - ay) === 2, i = up ? 0 : Math.sign(bx - ax), j = up ? Math.sign(by - ay) : 0, at = k => String.fromCharCode(ax + i * k) + (ay + j * k); return [at(1), at(2), b] };
export function lpath(a, b, strong = false) { const o = mid(a), [, q, r] = legs(a, b).map(mid); svg(L.lines, 'path', {d: `M${o}L${q}L${r}`, fill: 'none', stroke: strong ? '#dba845' : '#3f6f5c', 'stroke-width': strong ? .16 : .055, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': strong ? '' : '.01 .13', opacity: strong ? .85 : .75}) }
export const noArrows = () => { L.top?.replaceChildren(); hideHand() };
export function arrow(a, b, color = '#3f7d63') {
  const P = [mid(a), ...(isL(a, b) ? [mid(legs(a, b)[1])] : []), mid(b)], [x0, y0] = P[P.length - 2], [x1, y1] = P[P.length - 1], d = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / d, v = (y1 - y0) / d, w = .19, ex = x1 - u * .12, ey = y1 - v * .12; const s = P[0], t = P[1], e = Math.hypot(t[0] - s[0], t[1] - s[1]); P[0] = [s[0] + (t[0] - s[0]) / e * .3, s[1] + (t[1] - s[1]) / e * .3]; P[P.length - 1] = [ex - u * .3, ey - v * .3];
  svg(L.top, 'path', {d: 'M' + P.map(p => p.map(z => z.toFixed(3)).join()).join('L'), stroke: color, 'stroke-width': .13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none', opacity: .88}); svg(L.top, 'path', {d: `M${ex},${ey}L${ex - u * .36 - v * w},${ey - v * .36 + u * w}L${ex - u * .36 + v * w},${ey - v * .36 - u * w}Z`, fill: color, stroke: color, 'stroke-width': .05, 'stroke-linejoin': 'round', opacity: .94});
}
/* ---------- 손가락 시범 ---------- */
let hand = null; export const hideHand = () => { hand?.remove(); hand = null };
export async function point(a, b = null) {
  hideHand(); const h = hand = mk('hand', L.fx, '<img src="hand.webp" alt="">'), im = h.firstChild, via = !b ? [] : isL(a, b) ? legs(a, b).slice(1) : [b], on = () => hand === h && h.isConnected;
  while (on()) { h.style.transform = tr(a); await anim(im, [{transform: 'translate(14%,40%)', opacity: 0}, {transform: 'translate(8%,30%)', opacity: 1, offset: .5}, {transform: 'translate(6%,22%) scale(.9)', opacity: 1, offset: .75}, {transform: 'translate(8%,30%)', opacity: 1}], {duration: 850, hold: true}); let c = a; for (const q of via) { if (!on()) return; await anim(h, [{transform: tr(c)}, {transform: tr(q)}], {duration: via.length > 1 ? 480 : 700, hold: true}); c = q; h.style.transform = tr(c) } if (!on()) return; await anim(im, [{transform: 'translate(8%,30%)', opacity: 1}, {transform: 'translate(6%,22%) scale(.9)', opacity: 1, offset: .25}, {transform: 'translate(8%,30%)', opacity: 1, offset: .45}, {transform: 'translate(8%,30%)', opacity: 0}], {duration: 1100, hold: true}); await new Promise(r => setTimeout(r, 350)) }
}
/* ---------- 움직이기 ---------- */
const lift = h => [{transform: 'none'}, {transform: `translateY(-${h}%) scale(1.04)`, offset: .45}, {transform: 'none'}];
async function walk(m, a, b, ok, o = {}) {
  if (still()) return; const [ax, ay] = xy(a), [bx, by] = xy(b), d = Math.max(Math.abs(ax - bx), Math.abs(ay - by)), t = m.userData.type; m.e.style.zIndex = 60;
  if (t === 'n' && isL(a, b)) {
    const [p, q] = legs(a, b);
    if (o.count) { let c = a; for (const [i, s] of [p, q, b].entries()) { mark('sq', 'st', s); S.hoof(i); S.count(i); await Promise.all([anim(m.e, [{transform: tr(c)}, {transform: tr(s)}], 430), anim(m.bd, lift(i < 2 ? 16 : 34), 430)]); if (!ok()) return; c = s; m.e.style.transform = tr(c); await tween(90); if (!ok()) return } S.tock(1.1); return }
    const ms = 640; S.hoof(0); setTimeout(() => ok() && S.hoof(1), ms * .32); await Promise.all([anim(m.e, [{transform: tr(a)}, {transform: tr(q), offset: .62}, {transform: tr(b)}], {duration: ms, easing: 'linear'}), anim(m.bd, [{transform: 'none'}, {transform: 'translateY(-34%) scale(1.07)', offset: .2}, {transform: 'translateY(-38%) scale(1.07)', offset: .7}, {transform: 'none'}], ms)]); if (ok()) S.hoof(2); return
  }
  if (t === 'p' || t === 'k' || d === 1) { await Promise.all([anim(m.e, [{transform: tr(a)}, {transform: tr(b)}], 300), anim(m.bd, lift(12), 300)]); if (ok()) S.tock(t === 'k' ? .85 : 1.15); return }
  const ms = 220 + 62 * d; S.swish(ms / 1000); await anim(m.e, [{transform: tr(a)}, {transform: tr(b)}], {duration: ms, easing: 'cubic-bezier(.45,.05,.35,1)'}); if (ok()) S.tock(t === 'r' ? .7 : .95);
}
export async function animate(d, dragged, o = {}) {
  const m = men[d.from]; if (!m) return; const ep = epoch, ok = () => ep === epoch, v = d.eat ? men[d.eat] : null; delete men[d.from]; if (v) delete men[d.eat]; men[d.to] = m; if (dragged) { m.e.classList.remove('held'); if (!v) S.tock(1) }
  if (v) await strike(m, v, d.from, d.to, ok, dragged); else if (!dragged) await walk(m, d.from, d.to, ok, o); if (!ok()) return; put(m.e, d.to);
  if (d.rook) { const r = men[d.rook[0]]; if (r) { delete men[d.rook[0]]; men[d.rook[1]] = r; await walk(r, d.rook[0], d.rook[1], ok); if (!ok()) return; put(r.e, d.rook[1]) } }
  if (d.promo) { S.chime([523, 659, 784, 1047]); await anim(m.bd, [{transform: 'none', opacity: 1}, {transform: 'scale(.7,1.1)', opacity: 0}], 200); if (!ok()) return; m.userData.type = d.promo; m.e.className = `man ${d.promo}`; m.bd.innerHTML = sprite(d.promo, m.userData.color); await anim(m.bd, [{transform: 'scale(.7,1.1)', opacity: 0}, {transform: 'scale(1.18)', opacity: 1, offset: .6}, {transform: 'none', opacity: 1}], 380) }
}
// 상대 말이 내 말을 잡으러 온다
export async function ambush(a, b) { const m = men[a], v = men[b]; if (!m || !v) return; const ep = epoch, ok = () => ep === epoch; delete men[a]; men[b] = m; await strike(m, v, a, b, ok); if (ok()) put(m.e, b) }
/* ---------- 잡기 ---------- */
async function strike(m, v, a, b, ok, dragged) {
  const how = still() ? 'off' : conf.cine; if (how === 'off') { v.e.remove(); put(m.e, b); S.bonk(); return }
  if (how === 'on') { film = true; speed = films++ ? 1.45 : 1.1; await scene(m, v, ok); if (!ok()) return; film = false; speed = 1; v.e.remove(); put(m.e, b); await anim(m.bd, lift(8), 200); return }
  m.e.style.zIndex = 70; const at = dragged ? b : a; await Promise.all([anim(m.e, [{transform: tr(at)}, {transform: tr(b)}], 330), anim(m.bd, [{transform: 'none'}, {transform: 'translateY(-70%) scale(1.1)', offset: .6}, {transform: 'translateY(-12%)'}], 330)]); if (!ok()) return; S.bonk(); put(m.e, b); m.e.style.zIndex = 70; const s = xy(b)[0] > 3 ? -1 : 1;
  v.bd.style.transformOrigin = '50% 96%'; await Promise.all([anim(m.bd, [{transform: 'translateY(-12%)'}, {transform: 'none'}], 220), anim(v.bd, [{transform: 'none', opacity: 1}, {transform: `translateX(${30 * s}%) rotate(${88 * s}deg)`, opacity: 1, offset: .6}, {transform: `translateX(${42 * s}%) rotate(${88 * s}deg)`, opacity: 0}], 520)]); if (ok()) v.e.remove();
}
/* 잡는 장면: 바닥 가까이에서 잡히는 말을 올려다보고, 위에서 상대 말이 내려친다. 판은 그대로 있다 */
async function scene(m, v, ok) {
  const c = L.cut, A = m.userData, V = v.userData, H = {hold: true}; c.hidden = false;
  c.innerHTML = `<div class="fr"><img class="cb" src="cut.webp" alt=""><i class="cs a"></i><i class="cs v"></i><div class="vi">${sprite(V.type, V.color)}</div><div class="at2" style="opacity:0">${sprite(A.type, A.color)}</div><svg class="hit" viewBox="-60 -60 120 120"><path d="${boom(1)}" fill="#dba845"/><path d="${boom(.62)}" fill="#fff8e6"/></svg><div class="dust">${'<i></i>'.repeat(7)}</div></div>`;
  const q = s => c.querySelector(s), fr = q('.fr'), vi = q('.vi'), at = q('.at2'), cb = q('.cb'), T = 'perspective(1000px) rotateX(17deg)';
  S.whoosh(); anim(fr, [{transform: 'scale(.55)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 220, easing: 'ease-out', ...H}); anim(cb, [{transform: 'scale(1.12)'}, {transform: 'scale(1.02)'}], {duration: 620, easing: 'ease-out', ...H}); anim(vi, [{transform: `${T} scale(.94)`}, {transform: `${T} scale(1)`}], {duration: 620, easing: 'ease-out', ...H}); anim(q('.cs.a'), [{opacity: 0, transform: 'scale(.3)'}, {opacity: .55, transform: 'scale(1.15)'}], {duration: 700, ...H}); await tween(480); if (!ok()) return;
  at.style.opacity = 1; await anim(at, [{transform: 'translate(-46%,-215%) scale(1.95) rotate(-24deg)'}, {transform: 'translate(-13%,-55%) scale(1.2) rotate(9deg)'}], {duration: 250, easing: 'cubic-bezier(.55,0,.95,.5)', ...H}); if (!ok()) return;
  S.bonk(); vi.style.transformOrigin = '76% 97%'; anim(q('.hit'), [{transform: 'scale(.3)', opacity: 1}, {transform: 'scale(1.15) rotate(10deg)', opacity: 1, offset: .35}, {transform: 'scale(1.3) rotate(14deg)', opacity: 0}], {duration: 380, ...H}); anim(cb, [{transform: 'scale(1.02)'}, {transform: 'scale(1.05) translate(-1.6%,1.4%)'}, {transform: 'scale(1.05) translate(1.2%,-1%)'}, {transform: 'scale(1.02)'}], {duration: 220, ...H});
  anim(at, [{transform: 'translate(-13%,-55%) scale(1.2) rotate(9deg)'}, {transform: 'translate(-26%,-74%) scale(1.14) rotate(-7deg)', offset: .4}, {transform: 'translate(-34%,0) scale(1.06) rotate(1deg)', offset: .85}, {transform: 'translate(-34%,0) scale(1.06)'}], {duration: 520, ...H}); anim(q('.cs.v'), [{opacity: .5, transform: 'none'}, {opacity: .5, transform: 'translateX(75%) scale(1.5,1)'}], {duration: 520, ...H});
  await anim(vi, [{transform: `${T} rotate(0)`, easing: 'ease-out'}, {transform: `${T} rotate(15deg)`, offset: .16, easing: 'cubic-bezier(.5,0,.9,.6)'}, {transform: `${T} rotate(93deg)`, offset: .66, easing: 'ease-out'}, {transform: `${T} rotate(84deg)`, offset: .82, easing: 'ease-in'}, {transform: `${T} translateX(4%) rotate(91deg)`}], {duration: 640, ...H}); if (!ok()) return; S.tock(.6);
  [...q('.dust').children].forEach((e, i) => { const x = (i - 3) * 60 + 40; anim(e, [{transform: 'translate(0,0) scale(.3)', opacity: .8}, {transform: `translate(${x}%,${-40 - (i % 3) * 30}%) scale(${1 + (i % 3) * .35})`, opacity: 0}], {duration: 520, easing: 'ease-out', ...H}) });
  await tween(430); if (!ok()) return; await anim(fr, [{transform: 'none', opacity: 1}, {transform: 'scale(.7)', opacity: 0}], {duration: 170, ...H}); if (!ok()) return; c.hidden = true; c.replaceChildren();
}
const boom = k => 'M' + Array.from({length: 20}, (_, i) => { const r = (i % 2 ? 28 : 54) * k * (1 + .1 * Math.sin(i * 2.7)), a = i * Math.PI / 10; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}` }).join('L') + 'Z';
export const scenes0 = () => { films = 0 };
// 진 킹이 제 칸 안에서 눕는다
export async function bow(s) { const m = men[s]; if (!m) return; const d = xy(s)[0] > 3 ? -1 : 1, f = (r, x, y = 0) => `translate(${x * d}%,${y}%) rotate(${r * d}deg)`; S.tock(.5); m.bd.style.transformOrigin = '50% 94%'; await anim(m.bd, [{transform: 'none'}, {transform: f(-6, 2), offset: .2}, {transform: f(90, -46, -14), offset: .72}, {transform: f(80, -43, -15), offset: .86}, {transform: f(88, -46, -14)}], {duration: 850, hold: true}) }
/* ---------- 손 ---------- */
export function hit(e) {
  const r = L.grid.getBoundingClientRect(), u = (e.clientX - r.left) / r.width * 8, v = (e.clientY - r.top) / r.height * 8, X = Math.floor(u), Y = Math.floor(v), one = (x, y) => x < 0 || x > 7 || y < 0 || y > 7 ? null : view === 'b' ? 'abcdefgh'[7 - x] + (y + 1) : 'abcdefgh'[x] + (8 - y), sq = one(X, Y), all = [sq, v - Y > .82 ? one(X, Y + 1) : null].filter(Boolean); return {sq, all, p: {u, v}};
}
export const dist = (p, s) => { const [x, y] = xy(s); return Math.hypot(p.u - x - .5, p.v - y - .5) };
