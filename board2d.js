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
  root.innerHTML = '<img class="bimg" src="board.svg" alt=""><div class="co"></div><div class="grid"><div class="marks"></div><svg class="lines" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="stars"></div><div class="men"></div><div class="tags"></div><svg class="lines air tip" viewBox="0 0 8 8" aria-hidden="true"></svg><svg class="lines air now" viewBox="0 0 8 8" aria-hidden="true"></svg><div class="fx"></div></div><div class="cut" hidden></div>';
  const q = s => root.querySelector(s); L = {root, grid: q('.grid'), co: q('.co'), marks: q('.marks'), lines: q('.lines'), top: q('.lines.now'), tip: q('.lines.tip'), stars: q('.stars'), men: q('.men'), tags: q('.tags'), fx: q('.fx'), cut: q('.cut')}; look('w', 'home');
}
// 어느 쪽에서 볼지. 판의 자리와 크기는 바뀌지 않는다
export function look(side = view, kind = document.body.dataset.v) {
  document.body.dataset.v = kind; if (side === view) return; view = side; noArrows(); const f = [...'abcdefgh'], r = [8, 7, 6, 5, 4, 3, 2, 1]; if (side === 'b') { f.reverse(); r.reverse() }
L.co.innerHTML = r.map((n, i) => `<i style="top:${2.6 + 11.85 * (i + .5)}%">${n}</i>`).join('') + f.map((c, i) => `<b style="left:${2.6 + 11.85 * (i + .5)}%">${c}</b>`).join('');
  for (const k of ['marks', 'stars', 'men', 'tags']) for (const e of L[k].children) if (e._s) put(e, e._s);
}
/* ---------- 말 ---------- */
function add(s, t, c) { const e = mk(`man ${t}`, null, `<i class="gs"></i><div class="bd">${sprite(t, c)}</div>`); e._m = true; put(e, s); L.men.append(e); men[s] = {e, gs: e.firstChild, bd: e.lastChild, userData: {type: t, color: c}} }
export function lay(list) { stopAll(); L.men.replaceChildren(); L.fx.replaceChildren(); for (const k in men) delete men[k]; for (const [s, t, c] of list) add(s, t, c) }
export const drop = s => { const m = men[s]; if (m) { m.e.classList.remove('held'); put(m.e, s) } };
export function carry(s, p) { const m = men[s]; if (!m || !p) return; m.e.style.zIndex = 90; m.e.classList.add('held'); m.e.style.transform = `translate(${(p.u - .5) * 100}%,${(p.v - .9) * 100}%)` }
export const nudge = s => { const m = men[s]; return m && anim(m.bd, [{transform: 'none'}, {transform: 'rotate(-6deg)'}, {transform: 'rotate(5deg)'}, {transform: 'rotate(-3deg)'}, {transform: 'none'}], 380) };
// 체크: 킹이 바르르 떤다
export const tremble = s => { const m = men[s]; return m && !still() && anim(m.bd, [0, -2.6, 2.6, -2.2, 2.2, -1.6, 1.6, -.8, 0].map(x => ({transform: `translateX(${x}%) rotate(${x * .5}deg)`})), {duration: 460, easing: 'linear'}) };
/* ---------- 별과 표시 ---------- */
export function setStars(list) { L.stars.replaceChildren(); for (const s of list) put(mk('star', L.stars, '<img src="star.svg" alt="">'), s) }
export async function takeStar(s) { const e = [...L.stars.children].find(x => x._s === s); if (!e) return; e._s = null; await anim(e.firstChild, [{transform: 'none', opacity: 1}, {transform: 'translateY(-45%) scale(1.25) rotate(40deg)', opacity: 1, offset: .5}, {transform: 'translateY(-80%) scale(.4) rotate(90deg)', opacity: 0}], 460); e.remove() }
export const clearMarks = () => { for (const e of L.men.querySelectorAll('.up')) e.classList.remove('up'); L.marks.replaceChildren(); L.tags.replaceChildren(); L.lines.replaceChildren(); L.tip.replaceChildren() };
export const mark = (g, k, s, html = '<i></i>') => { const e = mk(`mk ${k} ${(s.charCodeAt(0) + +s[1]) % 2 ? 'lt' : 'dk'}`, g === 'tag' ? L.tags : L.marks, html); put(e, s); if (k === 'sel') men[s]?.e.classList.add('up'); return e };
/* ---------- 길과 화살표 ---------- */
const mid = s => { const [x, y] = xy(s); return [x + .5, y + .5] }, svg = (box, t, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); for (const k in a) e.setAttribute(k, a[k]); box.append(e); return e };
export const isL = (a, b) => { const x = Math.abs(a.charCodeAt(0) - b.charCodeAt(0)), y = Math.abs(a[1] - b[1]); return x + y === 3 && x > 0 && y > 0 };
// 나이트의 길: 곧게 두 칸, 옆으로 한 칸
export const legs = (a, b) => { const ax = a.charCodeAt(0), ay = +a[1], bx = b.charCodeAt(0), by = +b[1], up = Math.abs(by - ay) === 2, i = up ? 0 : Math.sign(bx - ax), j = up ? Math.sign(by - ay) : 0, at = k => String.fromCharCode(ax + i * k) + (ay + j * k); return [at(1), at(2), b] };
export function lpath(a, b, strong = false) { const o = mid(a), [, q, r] = legs(a, b).map(mid), d = `M${o}L${q}L${r}`, p = (c, w, dash) => svg(L.lines, 'path', {d, fill: 'none', stroke: c, 'stroke-width': w, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': dash}); if (strong) { p('#6b4313', .2, ''); p('#f0c558', .13, '') } else { p('#fff4dc', .115, '.001 .2'); p('#1f5341', .07, '.001 .2') } }
export const noArrows = () => { L.top?.replaceChildren(); hideHand() };
export function arrow(a, b, color = '#1f5341', box = L.top) {
  const P = [mid(a), ...(isL(a, b) ? [mid(legs(a, b)[1])] : []), mid(b)], [x0, y0] = P[P.length - 2], [x1, y1] = P[P.length - 1], d = Math.hypot(x1 - x0, y1 - y0), u = (x1 - x0) / d, v = (y1 - y0) / d, w = .19, ex = x1 - u * .12, ey = y1 - v * .12; const s = P[0], t = P[1], e = Math.hypot(t[0] - s[0], t[1] - s[1]); P[0] = [s[0] + (t[0] - s[0]) / e * .3, s[1] + (t[1] - s[1]) / e * .3]; P[P.length - 1] = [ex - u * .3, ey - v * .3];
  const line = 'M' + P.map(p => p.map(z => z.toFixed(3)).join()).join('L'), tip = `M${ex},${ey}L${ex - u * .36 - v * w},${ey - v * .36 + u * w}L${ex - u * .36 + v * w},${ey - v * .36 - u * w}Z`;
  for (const [c, p, q] of [['#fff4dc', .21, .12], [color, .13, .02]]) { svg(box, 'path', {d: line, stroke: c, 'stroke-width': p, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none'}); svg(box, 'path', {d: tip, fill: c, stroke: c, 'stroke-width': q, 'stroke-linejoin': 'round'}) }
}
// 추천 수: 1이 가장 진하다. 번호표는 화살표 머리 바로 뒤에, 서로 겹치면 뒤로 물린다
const TIP = ['#1f5341', '#4c8b72', '#83ab98'];
export function tips(list) {
  L.tip.replaceChildren(); const at = [];
  for (const [u, n] of [...list].reverse()) arrow(u.slice(0, 2), u.slice(2, 4), TIP[n], L.tip);
  for (const [u, n] of list) {
    const a = u.slice(0, 2), b = u.slice(2, 4), [x0, y0] = mid(isL(a, b) ? legs(a, b)[1] : a), [x1, y1] = mid(b), d = Math.hypot(x1 - x0, y1 - y0); let k = .06; const pos = () => [x1 - (x1 - x0) / d * k, y1 - (y1 - y0) / d * k];
    while (k < d - .3 && at.some(([x, y]) => Math.hypot(x - pos()[0], y - pos()[1]) < .44)) k += .15; const [x, y] = pos(); at.push([x, y]);
    svg(L.tip, 'circle', {cx: x, cy: y, r: .225, fill: TIP[n], stroke: '#fff4dc', 'stroke-width': .05}); svg(L.tip, 'text', {x, y: y + .115, 'text-anchor': 'middle', 'font-size': .33, fill: n > 1 ? '#24160e' : '#fff4dc', class: 'tn'}).textContent = n + 1;
  }
}
/* ---------- 손가락 시범 ---------- */
let hand = null; export const hideHand = () => { hand?.remove(); hand = null };
export async function point(a, b = null) {
  hideHand(); const h = hand = mk('hand', L.fx, '<img src="hand.svg" alt="">'), im = h.firstChild, via = !b ? [] : isL(a, b) ? legs(a, b).slice(1) : [b], on = () => hand === h && h.isConnected;
  while (on()) { h.style.transform = tr(a); await anim(im, [{transform: 'translate(14%,40%)', opacity: 0}, {transform: 'translate(8%,30%)', opacity: 1, offset: .5}, {transform: 'translate(6%,22%) scale(.9)', opacity: 1, offset: .75}, {transform: 'translate(8%,30%)', opacity: 1}], {duration: 850, hold: true}); let c = a; for (const q of via) { if (!on()) return; await anim(h, [{transform: tr(c)}, {transform: tr(q)}], {duration: via.length > 1 ? 480 : 700, hold: true}); c = q; h.style.transform = tr(c) } if (!on()) return; await anim(im, [{transform: 'translate(8%,30%)', opacity: 1}, {transform: 'translate(6%,22%) scale(.9)', opacity: 1, offset: .25}, {transform: 'translate(8%,30%)', opacity: 1, offset: .45}, {transform: 'translate(8%,30%)', opacity: 0}], {duration: 1100, hold: true}); await new Promise(r => setTimeout(r, 350)) }
}
/* ---------- 움직이기 ---------- */
const lift = h => [{transform: 'none'}, {transform: `translateY(-${h}%) scale(1.04)`, offset: .45}, {transform: 'none'}];
async function walk(m, a, b, ok, o = {}) {
  if (still()) return; const [ax, ay] = xy(a), [bx, by] = xy(b), d = Math.max(Math.abs(ax - bx), Math.abs(ay - by)), t = m.userData.type; m.e.style.zIndex = 60;
  if (t === 'n' && isL(a, b)) {
    const [p, q] = legs(a, b);
    if (o.count) { let c = a; for (const [i, s] of [p, q, b].entries()) { mark('sq', 'st', s); S.hoof(i); S.count(i); await Promise.all([anim(m.e, [{transform: tr(c)}, {transform: tr(s)}], 430), anim(m.bd, lift(i < 2 ? 16 : 34), 430)]); if (!ok()) return; c = s; m.e.style.transform = tr(c); await tween(90); if (!ok()) return } S.tock(1.1); return }
    const ms = 700, at = (k, f) => setTimeout(() => ok() && f(), ms * k); S.hoof(0); at(.32, () => S.hoof(1)); at(.84, () => S.hoof(2));
    await Promise.all([anim(m.e, [{transform: tr(a)}, {transform: tr(a), offset: .12}, {transform: tr(q), offset: .6}, {transform: tr(b), offset: .86}, {transform: tr(b)}], {duration: ms, easing: 'linear'}),
      anim(m.bd, [{transform: 'none', easing: 'ease-out'}, {transform: 'scale(1.07,.87)', offset: .11, easing: 'cubic-bezier(.2,.7,.4,1)'}, {transform: 'translateY(-46%) scale(1,1.05)', offset: .42, easing: 'ease-in-out'}, {transform: 'translateY(-42%) scale(1.04)', offset: .64, easing: 'cubic-bezier(.5,0,.9,.5)'}, {transform: 'none', offset: .86, easing: 'ease-out'}, {transform: 'scale(1.08,.9)', offset: .92, easing: 'ease-out'}, {transform: 'none'}], {duration: ms, easing: 'linear'}),
      anim(m.gs, [{transform: 'none', opacity: .34}, {transform: 'none', opacity: .34, offset: .12}, {transform: 'scale(.62)', opacity: .2, offset: .42}, {transform: 'scale(.62)', opacity: .2, offset: .62}, {transform: 'none', opacity: .34, offset: .86}, {transform: 'none', opacity: 0}], ms)]); return
  }
  if (t === 'p' || t === 'k' || d === 1) { await Promise.all([anim(m.e, [{transform: tr(a)}, {transform: tr(b)}], 300), anim(m.bd, lift(12), 300)]); if (ok()) S.tock(t === 'k' ? .85 : 1.15); return }
  const ms = 220 + 62 * d; S.swish(ms / 1000); await anim(m.e, [{transform: tr(a)}, {transform: tr(b)}], {duration: ms, easing: 'cubic-bezier(.45,.05,.35,1)'}); if (ok()) S.tock(t === 'r' ? .7 : .95);
}
export async function animate(d, dragged, o = {}) {
  const m = men[d.from]; if (!m) return; const ep = epoch, ok = () => ep === epoch, v = d.eat ? men[d.eat] : null; delete men[d.from]; if (v) delete men[d.eat]; men[d.to] = m; if (dragged) { m.e.classList.remove('held'); if (!v) S.tock(1) }
  if (v) await strike(m, v, d.from, d.to, ok, dragged); else if (!dragged) await walk(m, d.from, d.to, ok, o); if (!ok()) return; put(m.e, d.to);
  if (d.rook) { const r = men[d.rook[0]]; if (r) { delete men[d.rook[0]]; men[d.rook[1]] = r; await walk(r, d.rook[0], d.rook[1], ok); if (!ok()) return; put(r.e, d.rook[1]) } }
  if (d.promo) {
    S.chime([523, 659, 784, 1047]); await anim(m.bd, [{transform: 'none'}, {transform: 'scale(1.14,.76)', offset: .5}, {transform: 'translateY(-4%) scale(.88,1.1)'}], {duration: 260, hold: true}); if (!ok()) return;
    const ring = mk('pr', m.e); m.userData.type = d.promo; m.e.className = `man ${d.promo}`; m.bd.innerHTML = sprite(d.promo, m.userData.color); m.bd.getAnimations().forEach(x => x.cancel()); anim(ring, [{transform: 'scale(.45,.2)', opacity: 1}, {transform: 'scale(1.5,.62)', opacity: 0}], {duration: 420, delay: 220, fill: 'forwards', easing: 'ease-out'}).then(() => ring.remove());
    await anim(m.bd, [{transform: 'translateY(-3%) scale(.94,1.04)', easing: 'ease-out'}, {transform: 'translateY(-4%) scale(1.03)', offset: .25, easing: 'cubic-bezier(.5,0,.9,.5)'}, {transform: 'none', offset: .6, easing: 'ease-out'}, {transform: 'scale(1.1,.88)', offset: .72, easing: 'ease-out'}, {transform: 'none'}], {duration: 460, easing: 'linear'});
  }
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
/* 잡는 장면: 바닥 가까이에서 잡히는 말을 올려다본다. 상대 말이 위에 떠서 몸을 젖혔다가 내려친다. 판은 그대로 있다 */
// 때리는 말마다 다른 박자: 힘을 모으는 시간, 내려치는 시간, 젖히는 각도, 화면 흔들림, 부딪힌 순간 멈칫하는 시간
const BLOW = {p: [120, 130, -24, .8, 40], r: [210, 130, -5, 2.6, 90], b: [90, 110, -34, 1, 40], n: [150, 130, -26, 1.6, 60], q: [170, 130, -16, 1.9, 70], k: [200, 150, -9, 1.7, 70]};
// 맞는 말의 키: 때리는 말이 닿는 높이와 번쩍이는 자리
const TOP = {p: [55, 18], r: [61, 14], b: [68, 8], n: [68, 7], q: [72, 8], k: [70, 2]};
async function scene(m, v, ok) {
  const c = L.cut, A = m.userData, V = v.userData, H = {hold: true}; c.hidden = false;
  c.innerHTML = `<div class="fr"><img class="cb" src="cut.svg" alt=""><i class="cs a"></i><i class="cs v"></i><div class="vi">${sprite(V.type, V.color)}</div><div class="at2" style="opacity:0">${sprite(A.type, A.color)}</div><svg class="hit" viewBox="-60 -60 120 120"><path d="${boom(1)}" fill="#dba845"/><path d="${boom(.62)}" fill="#fff8e6"/></svg><div class="dust">${'<i></i>'.repeat(7)}</div></div>`;
  const q = s => c.querySelector(s), fr = q('.fr'), vi = q('.vi'), at = q('.at2'), cb = q('.cb'), T = 'perspective(1000px) rotateX(17deg)';
  S.whoosh(); anim(fr, [{transform: 'scale(.55)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 220, easing: 'ease-out', ...H}); anim(cb, [{transform: 'scale(1.12)'}, {transform: 'scale(1.02)'}], {duration: 620, easing: 'ease-out', ...H}); anim(vi, [{transform: `${T} scale(.94)`}, {transform: `${T} scale(1)`}], {duration: 620, easing: 'ease-out', ...H}); anim(q('.cs.a'), [{opacity: 0, transform: 'scale(.3)'}, {opacity: .55, transform: 'scale(1.15)'}], {duration: 700, ...H}); await tween(300); if (!ok()) return;
  const [wait, fall, tilt, quake, stop] = BLOW[A.type], [reach, flash] = TOP[V.type], high = `translate(-34%,-111%) scale(1.46) rotate(${tilt}deg)`, low = `translate(-13%,-${reach}%) scale(1.15) rotate(9deg)`; q('.hit').style.top = flash + '%';
  at.style.opacity = 1; anim(vi, [{transform: T}, {transform: `${T} rotate(2.5deg) scale(1.03,.95)`}], {duration: 170, delay: 70 + wait, easing: 'ease-out', ...H});
  await anim(at, [{transform: `translate(-38%,-185%) scale(1.5) rotate(${tilt * .5}deg)`, easing: 'cubic-bezier(.1,.7,.3,1)'}, {transform: `translate(-30%,-103%) scale(1.42) rotate(${tilt * .6}deg)`, offset: 130 / (130 + wait), easing: 'ease-in-out'}, {transform: high}], {duration: 130 + wait, easing: 'linear', ...H}); if (!ok()) return;
  S.swish(.15); await anim(at, [{transform: high}, {transform: low}], {duration: fall, easing: 'cubic-bezier(.6,0,1,.6)', ...H}); if (!ok()) return;
  S.bonk(); vi.style.transformOrigin = '76% 97%'; anim(q('.hit'), [{transform: 'scale(.75)', opacity: 1}, {transform: 'scale(1.1) rotate(6deg)', opacity: 1, offset: .12}, {transform: 'scale(1.15) rotate(8deg)', opacity: 1, offset: .45}, {transform: 'scale(1.3) rotate(12deg)', opacity: 0}], {duration: 380, ...H}); anim(cb, [{transform: 'scale(1.02)'}, {transform: `scale(1.05) translate(-${quake}%,${quake * .9}%)`}, {transform: `scale(1.05) translate(${quake * .7}%,-${quake * .6}%)`}, {transform: 'scale(1.02)'}], {duration: 220, ...H});
  anim(vi, [{transform: T}, {transform: `${T} scale(1.05,.93)`}], {duration: stop * .5, ...H}); await tween(stop); if (!ok()) return;
  anim(at, [{transform: low}, {transform: 'translate(-26%,-74%) scale(1.14) rotate(-7deg)', offset: .4}, {transform: 'translate(-34%,0) scale(1.06) rotate(1deg)', offset: .85}, {transform: 'translate(-34%,0) scale(1.06)'}], {duration: 520, ...H}); anim(q('.cs.v'), [{opacity: .5, transform: 'none'}, {opacity: .5, transform: 'translateX(75%) scale(1.5,1)'}], {duration: 520, ...H});
  await anim(vi, [{transform: `${T} rotate(0)`, easing: 'ease-out'}, {transform: `${T} rotate(15deg)`, offset: .16, easing: 'cubic-bezier(.5,0,.9,.6)'}, {transform: `${T} rotate(93deg)`, offset: .66, easing: 'ease-out'}, {transform: `${T} rotate(84deg)`, offset: .82, easing: 'ease-in'}, {transform: `${T} translateX(4%) rotate(91deg)`}], {duration: 640, ...H}); if (!ok()) return; S.tock(.6);
  [...q('.dust').children].forEach((e, i) => { const x = (i - 3) * 60 + 40; anim(e, [{transform: 'translate(0,0) scale(.3)', opacity: .8}, {transform: `translate(${x}%,${-40 - (i % 3) * 30}%) scale(${1 + (i % 3) * .35})`, opacity: 0}], {duration: 520, easing: 'ease-out', ...H}) });
  await tween(430); if (!ok()) return; await anim(fr, [{transform: 'none', opacity: 1}, {transform: 'scale(.7)', opacity: 0}], {duration: 170, ...H}); if (!ok()) return; c.hidden = true; c.replaceChildren();
}
const boom = k => 'M' + Array.from({length: 20}, (_, i) => { const r = (i % 2 ? 28 : 54) * k * (1 + .1 * Math.sin(i * 2.7)), a = i * Math.PI / 10; return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}` }).join('L') + 'Z';
export const scenes0 = () => { films = 0 };
/* 체크메이트: 진 킹이 불에 까맣게 탄 다음, 위에서부터 가루로 부서져 내린다. 캔버스 하나가 킹의 칸 둘레를 덮는다(칸 너비 = 1) */
const rnd = (a, b) => a + Math.random() * (b - a), smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) };
export async function burn(s) {
  const m = men[s]; if (!m || m.fire) return; m.fire = true; const ep = epoch, im = m.bd.querySelector('img'), cv = mk('blaze', m.e, '', 'canvas'), W = 440, H = 528, U = W / 2, g = cv.getContext('2d'); cv.width = W; cv.height = H; m.e.style.zIndex = 80;
  // 타 들어가는 모양: 위에서 아래로, 가장자리는 울퉁불퉁하게
  const kw = 150, kh = Math.round(kw * 1.15), k = document.createElement('canvas'); k.width = kw; k.height = kh; const q = k.getContext('2d', {willReadFrequently: true}); try { await im.decode() } catch {} q.drawImage(im, 0, 0, kw, kh); const src = q.getImageData(0, 0, kw, kh), out = q.createImageData(kw, kh), at = new Float32Array(kw * kh), A = Array.from({length: 5}, () => [rnd(.03, .16), rnd(.03, .16), rnd(0, 6)]);
  for (let y = 0; y < kh; y++) for (let x = 0; x < kw; x++) { let n = 0; for (const [a, b, c] of A) n += Math.sin(x * a + y * b + c) * Math.sin(y * a * .9 - x * b + c * 2); at[y * kw + x] = y / kh * .84 + .08 + n * .035 }
  const king = (t, char) => { const f = t * 1.12 - .02; for (let i = 0; i < at.length; i++) { const d = at[i] - f, p = i * 4, a = src.data[p + 3]; if (d <= 0 || !a) { out.data[p + 3] = 0; continue } const e = t > 0 ? Math.max(0, 1 - d / .055) : 0, c = 1 - char * .8; out.data[p] = src.data[p] * c + 150 * e * char; out.data[p + 1] = src.data[p + 1] * c + 70 * e * char; out.data[p + 2] = src.data[p + 2] * c + 20 * e * char; out.data[p + 3] = a } q.putImageData(out, 0, 0); g.drawImage(k, .5 * U, 1.12 * U, U, 1.15 * U) };
  // 가루: 부서지는 자리에서 떨어져 나와 아래에 쌓이거나 바람에 날린다
  const G = []; for (let i = 0; i < 1500 && G.length < 950; i++) { const p = Math.random() * at.length | 0; if (src.data[p * 4 + 3] > 200) G.push({x: .5 + p % kw / kw, y: 1.12 + (p / kw | 0) / kw, f: at[p], z: rnd(.013, .032), c: ['#2c2927', '#47423f', '#6b645e', '#8f877f', '#b9afa3', '#c8923a'][Math.min(5, Math.random() * 5.15 | 0)], w: Math.random() < .3 ? rnd(.25, .8) : rnd(-.1, .1), b: 0, h: 2.24 - Math.random() ** 2 * .13}) }
  const dust = (f, T) => { for (const p of G) { if (p.f > f) continue; p.b ||= T; const t = (T - p.b) / 1000, fly = p.w > .2; let x = p.x + p.w * t * (fly ? 1.1 : 1) + (fly ? 0 : (1 - p.x) * .25 * Math.min(1, t)), y = p.y + (fly ? .1 * t - .16 * Math.sin(t * 3) : .15 * t + 1.5 * t * t), a = fly ? 1 - t / 1.3 : 1; if (!fly && y > p.h) { y = p.h; a = 1 - smooth(.7, 1.6, t) * .75 } if (a <= 0) continue; g.globalAlpha = a; g.fillStyle = p.c; g.fillRect(x * U, y * U, p.z * U, p.z * U) } g.globalAlpha = 1 };
  const ash = v => { if (v <= 0) return; g.save(); g.globalAlpha = v; g.translate(U, 2.22 * U); for (const [x, y, a, b, c] of [[0, 0, .33, .1, '#4b4744'], [-.09, -.045, .2, .09, '#66605b'], [.1, -.03, .17, .07, '#5a5551'], [-.02, -.08, .12, .05, '#7d766f']]) { g.fillStyle = c; g.beginPath(); g.ellipse(x * U, y * U, a * U, b * U, 0, 0, 7); g.fill() } g.rotate(-.35); g.fillStyle = '#c8923a'; g.fillRect(.01 * U, -.15 * U, .035 * U, .16 * U); g.fillRect(-.035 * U, -.115 * U, .125 * U, .035 * U); g.restore() };
  const drop = (x, y, r, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r * 1.75); g.bezierCurveTo(r * .35, -r * .9, r, -r * .5, r, r * .12); g.arc(0, r * .12, r, 0, Math.PI); g.bezierCurveTo(-r, -r * .5, -r * .35, -r * .9, 0, -r * 1.75); g.fill(); g.restore() };
  const F = [], E = [], M = [], LONG = 5200; let T = 0, last = 0, due = 0;
  const frame = dt => {
    T += dt; const t = T / 1000, eat = Math.max(0, Math.min(1, (t - 1.75) / 1.5)), power = smooth(0, .4, t) * (1 - smooth(1.5, 2.3, t)), top = 1.2 + smooth(1.2, 2.2, t) * .9;   // 불은 킹이 남아 있는 높이까지 붙는다
    for (due += dt * power * .075; due > 1; due--) { const y = rnd(top, 2.24), w = .1 + .24 * smooth(1.2, 2.2, y); F.push({x: 1 + rnd(-w, w), y, r: rnd(.1, .17), l: 0, n: rnd(420, 760), v: rnd(.75, 1.25), p: rnd(0, 6)}) } if (power > .2 && Math.random() < dt * .012) E.push({x: 1 + rnd(-.3, .3), y: rnd(top, 2.1), vx: rnd(-.16, .16), v: rnd(.7, 1.3), l: 0, n: rnd(600, 1200)}); if (t > 1.5 && t < 3.3 && Math.random() < dt * .006) M.push({x: 1 + rnd(-.15, .15), y: rnd(1.75, 2.1), r: rnd(.07, .13), l: 0, n: rnd(900, 1500)});
    for (const L of [F, E, M]) for (let i = L.length; i--;) if ((L[i].l += dt) > L[i].n) L.splice(i, 1);
    g.clearRect(0, 0, W, H); if (power > 0) { const R = g.createRadialGradient(U, 1.8 * U, 0, U, 1.8 * U, U); R.addColorStop(0, `rgba(255,170,60,${.5 * power})`); R.addColorStop(1, 'rgba(255,150,40,0)'); g.fillStyle = R; g.fillRect(0, 0, W, H) }
    for (const p of M) { const u = p.l / p.n; const x = (p.x + Math.sin(u * 4) * .06) * U, y = (p.y - u * .9) * U, r = p.r * (1.5 + u * 2) * U, R = g.createRadialGradient(x, y, 0, x, y, r); R.addColorStop(0, `rgba(96,90,85,${.42 * Math.sin(u * Math.PI)})`); R.addColorStop(1, 'rgba(96,90,85,0)'); g.fillStyle = R; g.fillRect(x - r, y - r, 2 * r, 2 * r) }
    ash(smooth(2.3, 3.6, t)); if (eat < 1) king(eat, smooth(.3, 1.6, t)); if (eat > 0) dust(eat * 1.12 - .02, T);
    for (const [c, z, o] of [['#d2472b', 1, .82], ['#ef8a2c', .72, .9], ['#fbd15a', .42, .95]]) { g.fillStyle = c; g.globalAlpha = o; for (const p of F) { const u = p.l / p.n, r = p.r * z * smooth(0, .18, u) * (1 - u) * 1.35 * U; if (r > .6) { const sw = Math.sin(p.p + p.l * .009) * .05 * u; drop((p.x + (1 - p.x) * u * .45 + sw) * U, (p.y - p.v * u * .62) * U + (1 - z) * r * .5, r, sw * 5) } } } g.globalAlpha = 1;
    for (const p of E) { const u = p.l / p.n; g.fillStyle = `rgba(255,${190 - 90 * u | 0},70,${1 - u})`; g.beginPath(); g.arc((p.x + p.vx * u + Math.sin(u * 9) * .02) * U, (p.y - p.v * u) * U, .017 * U * (1 - u * .5), 0, 7); g.fill() }
    if (t > 2.4) for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,${120 + 40 * Math.sin(t * 5 + i * 2)},50,${.8 * (1 - smooth(3.2, 4.2, t))})`; g.beginPath(); g.arc((.84 + i * .1) * U, (2.17 + (i % 2) * .04) * U, .014 * U, 0, 7); g.fill() }
  };
  im.style.visibility = 'hidden'; if (still()) { ash(1); return } S.fire(); setTimeout(() => { if (ep === epoch) S.crumble() }, 1800); for (const e of L.marks.children) if (e._s === s && e.classList.contains('chk')) anim(e, [{opacity: 1}, {opacity: .15}], {duration: 3200, hold: true}); await new Promise(done => { const tick = n => { if (ep !== epoch || !cv.isConnected) return done(); frame(Math.min(50, last ? n - last : 16)); last = n; T < LONG ? requestAnimationFrame(tick) : done() }; requestAnimationFrame(tick) });
}
/* ---------- 손 ---------- */
export function hit(e) {
  const r = L.grid.getBoundingClientRect(), u = (e.clientX - r.left) / r.width * 8, v = (e.clientY - r.top) / r.height * 8, X = Math.floor(u), Y = Math.floor(v), one = (x, y) => x < 0 || x > 7 || y < 0 || y > 7 ? null : view === 'b' ? 'abcdefgh'[7 - x] + (y + 1) : 'abcdefgh'[x] + (8 - y), sq = one(X, Y), all = [sq, v - Y > .82 ? one(X, Y + 1) : null].filter(Boolean); return {sq, all, p: {u, v}};
}
export const dist = (p, s) => { const [x, y] = xy(s); return Math.hypot(p.u - x - .5, p.v - y - .5) };
