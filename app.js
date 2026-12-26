// 체스: 컴퓨터와 대국, 말 움직임 배우기, 전략 배우기
import * as V from './board2d.js';
import * as S from './snd.js';
import {Chess} from './chess.js';
import {engine, think, hush, judge, forget, simple} from './engine.js';
import * as R from './drill.js';
import {LEARN, PIECES, PLAN} from './course.js';
import {OPEN, nameOf} from './openings.js';

const $ = s => document.querySelector(s), bd = $('#board');
const NAME = {p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹'};
const josa = (w, a, b) => w + ((w.charCodeAt(w.length - 1) - 0xAC00) % 28 ? a : b);
const LV = [null, {n: '이제 막 배웠어요', wild: .65, skill: 0, depth: 1}, {n: '규칙을 알아요', wild: .4, skill: 0, depth: 1}, {n: '가끔 실수해요', wild: .2, skill: 0, depth: 1}, {n: '입문', wild: .08, skill: 0, depth: 1}, {n: '초급', skill: 1, depth: 2}, {n: '초중급', skill: 4, depth: 4}, {n: '중급', skill: 8, depth: 6}, {n: '중상급', skill: 12, depth: 8}, {n: '상급', skill: 16, depth: 10}, {n: '최강', skill: 20, ms: 1800}];

/* ---------- 저장: 아이와 어른이 따로 쓴다. 설정, 배운 것, 두던 판, 이긴 단계, 다시 풀 문제 ---------- */
const KEY = 'chess2d-2', get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {} } catch { return {} } }, clone = x => JSON.parse(JSON.stringify(x));
const SEAT = {kid: ['아이', 'wp'], big: ['어른', 'wk']}, blank = w => ({opt: {mode: 'cpu', lv: w === 'kid' ? 1 : 4, side: 'w', hand: '', pawn: false, coach: true, snd: true, talk: true, cine: 'on', path: true, tips: w === 'kid', ten: true}, done: {l: [], s: [], o: []}, game: null, won: {}, miss: []});
let who = 'kid', seats = {kid: blank('kid'), big: blank('big')}, duo = {w: 0, b: 0}, opt, done, saved, won, miss;
const finished = g => { try { const c = new Chess(g.start); g.mv.forEach(u => c.move({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]})); return c.isGameOver() } catch { return true } };
// 자리가 하나이던 때의 기록: 배운 것은 두 자리에 모두 남기고, 두던 판은 난이도에 맞는 자리에 둔다
function inherit() {
  let d = get('chess2d-1'); if (!d.opt) { const a = get('chess3d-1'), b = get('chesskid-1'); if (!a.done && !b.book && !a.opt && !b.old) return; d = {opt: {}, done: {l: a.done?.l || [], s: [...new Set([...(a.done?.s || []), ...(b.book || [])])], o: []}, game: a.game || b.old || null}; if (a.opt) for (const k of ['mode', 'lv', 'side', 'hand', 'coach']) if (a.opt[k] != null) d.opt[k] = a.opt[k] }
  if (!d.game?.o) d.game = null; if (!d.opt.ten) { const up = v => [0, 1, 2, 4, 5, 6, 7, 9, 10][v] || 2; d.opt.lv = up(d.opt.lv); if (d.game) d.game.o.lv = up(d.game.o.lv); d.opt.ten = true }
  const kid = d.opt.lv <= 3, g = d.game && d.game.mv?.length && !finished(d.game) ? d.game : null; who = kid ? 'kid' : 'big';
  for (const w of ['kid', 'big']) { const x = seats[w], lv = x.opt.lv; Object.assign(x.opt, clone(d.opt)); if ((w === 'kid') !== kid) x.opt.lv = lv; Object.assign(x.done, clone(d.done || {})) }
  if (g) seats[g.o.mode === 'two' ? who : g.o.lv <= 3 ? 'kid' : 'big'].game = g;
}
{ const d = get(KEY); if (d.seats) { for (const w of ['kid', 'big']) { const b = seats[w], x = d.seats[w] || {}; seats[w] = {...b, ...x, opt: {...b.opt, ...x.opt}, done: {...b.done, ...x.done}} } who = d.who === 'big' ? 'big' : 'kid'; Object.assign(duo, d.duo) } else inherit() }
const seat = w => { who = w; ({opt, done, game: saved, won, miss} = seats[w]) }; seat(who);
const store = () => { Object.assign(seats[who], {opt, done, won, miss, game: G.kind === 'match' ? G.snap() : saved}); try { localStorage.setItem(KEY, JSON.stringify({who, seats, duo})) } catch {} };
const tick = (k, id) => { if (!done[k].includes(id)) { done[k].push(id); store() } };
// 틀렸거나 도움을 받은 문제는 섞어 풀기에서 다시 나온다. 혼자 풀면 빠진다
const flub = (id, bad) => { const L = miss.filter(x => x !== id); if (bad) L.push(id); if (L.length !== miss.length || bad) { miss = L; store() } };

/* ---------- 소리 ---------- */
const sound = () => { S.conf.fx = opt.snd; S.conf.talk = opt.talk; V.conf.cine = opt.cine }, bell = () => S.pluck(6), good = () => S.hooray(), oops = () => S.oops(); sound();
const CHEER = ['잘했어요!', '맞았어요!', '멋져요!', '바로 그거예요!']; let cheers = 0; const cheer = () => CHEER[cheers++ % CHEER.length];

/* ---------- 화면 조각 ---------- */
const I = {play: '<path d="M12 6v18h30z"/><path class="f" d="M12 24v18l30-18z"/>', back: '<path d="M23 7 5 24h18z"/><path class="f" d="M23 41 5 24h18z"/><path d="M23 18h20v6H23z"/><path class="f" d="M23 24h20v6H23z"/>', undo: '<path d="M20 5v28L4 19z"/><path class="l f" d="M18 19h12a10 10 0 0 1 0 20H12"/>', hint: '<path d="M24 4C14 4 9 11 9 18c0 7 7 9 7 16h8z"/><path class="f" d="M24 4c10 0 15 7 15 14 0 7-7 9-7 16h-8z"/><path d="M16 37h16v6l-4 3h-8l-4-3z"/>', rev: '<path d="M23 8v32L5 24z"/><path class="f" d="M43 8v32L25 24z"/>', list: '<path d="M6 8h9v8H6zM6 20h9v8H6zM6 32h9v8H6z"/><path class="f" d="M19 8h23v8H19zM19 20h23v8H19zM19 32h23v8H19z"/>', home: '<path d="M24 5 3 24h7v18h10V30h4z"/><path class="f" d="m24 5 21 19h-7v18H28V30h-4z"/>', again: '<path class="l" d="M38 27a14 14 0 1 1-5-14"/><path class="f" d="M41 3v18H23z"/>', pad: '<path fill-rule="evenodd" d="M4 8h40v26H4zm5 5v16h30V13z"/><path class="f" d="M9 13h30v16H9z"/><path d="M16 37h16l3 6H13z"/>', gear: '<path fill-rule="evenodd" d="M38.6 20.5L44.7 20.7L44.7 27.3L38.6 27.5L36.8 31.8L41.0 36.3L36.3 41.0L31.8 36.8L27.5 38.6L27.3 44.7L20.7 44.7L20.5 38.6L16.2 36.8L11.7 41.0L7.0 36.3L11.2 31.8L9.4 27.5L3.3 27.3L3.3 20.7L9.4 20.5L11.2 16.2L7.0 11.7L11.7 7.0L16.2 11.2L20.5 9.4L20.7 3.3L27.3 3.3L27.5 9.4L31.8 11.2L36.3 7.0L41.0 11.7L36.8 16.2ZM24 17a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/><path class="f" d=""/>', say: '<path d="M5 17h9L26 7v34L14 31H5z"/><path class="l f" d="M32 16a11 11 0 0 1 0 16M37 9a20 20 0 0 1 0 30"/>', next: '<path class="f" d="M5 8v32l18-16z"/><path d="M25 8v32l18-16z"/>', eye: '<path fill-rule="evenodd" d="M2 24C8 14 16 9 24 9s16 5 22 15c-6 10-14 15-22 15S8 34 2 24zm22-9a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"/><circle class="f" cx="24" cy="24" r="5"/>', ok: '<path class="l" d="M8 25l11 11L40 12"/>', x: '<path class="l" d="M10 10l28 28M38 10L10 38"/>', mix: '<path class="l" d="M3 14h9l20 20h5"/><path class="l f" d="M3 34h9l20-20h5"/><path d="M35 25l11 9-11 9z"/><path class="f" d="M35 5l11 9-11 9z"/>', hand: '<path d="M18 4c3 0 5 2 5 5v14l4 1v20H18L8 30c-2-4 1-7 5-5z"/><path class="f" d="M27 24l11 3c2 1 3 2 3 5l-2 12H27z"/>'}, ico = k => `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${I[k]}</svg>`;
function h(tag, a = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) k === 'on' ? e.onclick = v : k === 'text' ? e.textContent = v : k === 'html' ? e.innerHTML = v : e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return e }
// 나무 단추: 그림이 먼저, 짧은 말이 다음. go는 화면마다 하나뿐인 놋쇠 단추
const KEYS = {무르기: 'undo', 되돌리기: 'undo', 힌트: 'hint', 복기: 'rev', 이전: 'rev', 다음: 'next', 건너뛰기: 'next', '한 번 더': 'again', '다시 보기': 'again', '다시 해보기': 'again', '다시 두기': 'again', 처음부터: 'again', '직접 두기': 'hand', '이어서 대국': 'play', '문제 풀기': 'play', 닫기: 'x', 처음: 'home', 목록: 'list', '그대로 두기': 'ok', '지키는 칸 보기': 'eye', '지키는 칸 숨기기': 'eye', '다음 오프닝': 'next', '전략 배우기': 'next', 대국하기: 'play', '폰 싸움': 'play', '섞어 풀기': 'mix', '모든 말로 두기': 'play', '쉬운 단계': 'back', '새로 한 판': 'again'};
const act = f => () => { S.wake(); S.tap(); f() }, key = (c, f, ...x) => h('button', {type: 'button', class: 'key ' + (c || ''), on: act(f)}, ...x), svgi = k => h('span', {class: 'ic', html: ico(k)}), im = n => h('img', {src: n + '.webp', alt: '', draggable: 'false'}), vim = n => h('img', {src: n + '.svg', alt: '', draggable: 'false'}), disp = t => h('span', {class: 'd', text: t});
const btn = (t, f, c) => { const k = KEYS[t] || (t.startsWith('다음') ? 'next' : t.startsWith('실수') ? 'hand' : ''); return key(c === 'go' ? 'g' : c, f, k && svgi(k), h('span', {text: t})) }, pic = (t, c) => h('span', {class: 'pc', html: V.sprite(t, c)});
const sub = b => { $('#sub').textContent = b; $('#head').classList.toggle('long', !!b); $('#head').classList.toggle('xl', b.length > 62) }, say = (a, b = '') => { $('#stat').textContent = a; sub(b) };
// 누구 차례인지: 차례인 쪽 이름판이 밝은 단풍나무로 바뀐다
const turn = mine => { $('#head').classList.toggle('on', mine); $('#opp').classList.toggle('on', !mine) }, face = n => { $('#head .av').innerHTML = n ? V.sprite(n[1], n[0]) : ''; $('#head .av').hidden = !n };
// 화면의 글을 소리로도 읽는다. 처음부터 끝까지 읽는 것은 튜토리얼과 전략, 대국에서는 체크처럼 중요한 말만
const talk = t => S.say(t), read = (a, b = '') => { say(a, b); talk(b ? `${a}${/[.!?]$/.test(a) ? '' : '.'} ${b}` : a) }, tell = (a, b, v = a) => { say(a, b); talk(v) };
function panel({top, back, body = [], acts = [], who = '', cls = ''}) { document.body.className = cls; $('#back').onclick = back ? act(back) : null; $('#place').textContent = top || ''; $('#place').hidden = cls === 'match'; $('#opp').hidden = $('#list').hidden = cls !== 'match'; for (const e of document.querySelectorAll('.cap')) e.replaceChildren(); turn(true); face(who); $('#body').replaceChildren(...[body].flat().filter(Boolean)); setActs(acts) }
const setActs = L => { L = L.filter(Boolean); const g = L.some(x => x[2] === 'go'); $('#acts').replaceChildren(...L.map(([t, f, c]) => btn(t, f, c || (!g && t === '힌트' ? 'go' : '')))) };
const card = (t, ...x) => { const o = $('#card'), shut = () => { o.hidden = true }; o.replaceChildren(h('div', {class: 'sheet', role: 'dialog', 'aria-label': t}, h('div', {class: 'sh'}, h('b', {class: 'd', text: t}), h('button', {type: 'button', class: 'key r', 'aria-label': '닫기', html: ico('x'), on: act(shut)})), ...x)); o.onclick = e => { if (e.target === o) shut() }; o.hidden = false; return shut };
// 목록 화면은 판 없이 한 장으로 넓게 쓴다
function page(top, back, ...kids) { V.lay([]); V.look('w', 'page'); say('', ''); panel({top, back}); $('#page').replaceChildren(...kids.flat(Infinity).filter(Boolean)); $('#page').scrollTop = 0 }
const seg = (label, L, get, set, cls = '') => { const box = h('div', {class: 'seg ' + cls, role: 'radiogroup', 'aria-label': label || null}), draw = () => box.replaceChildren(...L.map(([v, t, ...x]) => h('button', {type: 'button', role: 'radio', class: 'key' + (get() === v ? ' on' : ''), 'aria-checked': String(get() === v), on: act(() => { set(v); draw() })}, ...x.map(f => f()), h('span', {text: t})))); draw(); return h('div', {class: 'field'}, label && h('span', {class: 'lab', text: label}), box) };
// 수를 우리말로: 비숍 c4, 나이트로 d4 잡기, 캐슬링
const word = m => /[kq]/.test(m.flags) ? '캐슬링' : m.captured ? `${josa(NAME[m.piece], '으로', '로')} ${m.to} 잡기` : `${NAME[m.piece]} ${m.to}`;
const setPips = (n, i) => $('#pips').replaceChildren(...Array.from({length: n}, (_, k) => h('i', {class: k < i ? 'on' : ''})));

/* ---------- 지금 하고 있는 것: G = {kind, own(칸), to(칸), go(칸, 칸, 끌었나)} ---------- */
let G = {kind: 'home'}, busy = false, sel = null, turnId = 0, cur = null, idleT = 0, shook = null;
const fresh = g => { if (G.kind === 'match') saved = G.snap(); turnId++; hush(); clearTimeout(idleT); S.quiet(); busy = false; sel = null; cur = null; V.rush(); V.noArrows(); setPips(0, 0); $('#card').hidden = true; G = g; return turnId };
const live = id => id === turnId, wait = ms => new Promise(r => setTimeout(r, ms));
// 손을 멈추고 있으면 손가락이 나와 한 번 보여준다(튜토리얼의 첫 단계들)
const idle = (f, ms = 7000) => { clearTimeout(idleT); V.hideHand(); if (!f) return; const id = turnId; idleT = setTimeout(() => { if (live(id) && !busy) { const r = f(); if (r) V.point(...r) } }, ms) };
function paint() {
  V.clearMarks(); if (G.last) for (const s of G.last) V.mark('sq', 'last', s); for (const s of G.red?.() || []) V.mark('sq', 'red', s); for (const s of G.aim || []) V.mark('sq', 'aim', s); const k = G.chk?.() || null; if (k) V.mark('sq', 'chk', k); if (k && k !== shook) V.tremble(k); shook = k;
  if (sel) { V.mark('sq', 'sel', sel); if (!G.quiz) { const T = new Set(G.to(sel)); if (V.men[sel]?.userData.type === 'n' && (opt.path || G.kind === 'learn')) for (const t of T) V.lpath(sel, t); for (const t of T) V.mark('sq', V.men[t] ? 'eat' : 'dot', t) } } if (cur) V.mark('sq', 'cur', cur);
  if (G.tips) V.tips(sel ? G.tips.filter(([u]) => u.startsWith(sel)) : G.tips);
}
const open = () => !busy && G.own;
function tap(all, dragged) {
  if (G.tapAny) return G.tapAny(); if (G.tap && !busy) return G.tap(all[0]); if (!open()) return;
  if (sel) { const t = all.find(s => G.to(sel).includes(s)); if (t) { const a = sel; sel = null; return G.go(a, t, dragged) } }
  const L = all.filter(G.own), s = L.find(x => G.to(x).length) || L[0]; if (s && !G.to(s).length) V.nudge(s); if (!s && all[0]) { S.tock(.6); if (G.keep) return } sel = s && (s !== sel || G.keep) ? s : null; paint();
}
let down = null, drag = null;
bd.addEventListener('pointerdown', e => {
  if (!e.isPrimary) { if (drag) V.drop(drag.s); drag = down = null; return } S.wake(); e.preventDefault(); if (V.rush()) { down = null; return } cur = null; const H = V.hit(e); if (!H.sq && !G.tapAny) return; down = {x: e.clientX, y: e.clientY, H}; try { bd.setPointerCapture(e.pointerId) } catch {} G.poke?.();
  if (!open() || G.tapAny || G.tap || (sel && H.all.some(s => G.to(sel).includes(s)))) return; const L = H.all.filter(G.own), s = L.find(x => G.to(x).length) || L[0]; if (s) { drag = {s, was: sel, on: false}; if (sel !== s) S.tap(); sel = s; if (!G.to(s).length) V.nudge(s); paint() }
});
bd.addEventListener('pointermove', e => { if (!drag || !e.isPrimary) return; if (!drag.on && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 10) return; drag.on = true; V.hideHand(); const H = V.hit(e); V.carry(drag.s, H.p); if (H.sq !== drag.over) { drag.over = H.sq; paint(); if (H.sq && G.to(drag.s).includes(H.sq)) { V.mark('sq', 'cur', H.sq); if (V.men[drag.s]?.userData.type === 'n') V.lpath(drag.s, H.sq, true) } } });
const up = e => {
  if (!e.isPrimary) return; const d = drag, w = down; drag = down = null; if (!w) return;
  if (d) { if (d.on) { const s = e.type === 'pointerup' ? V.hit(e).sq : null; if (s && G.to(d.s).includes(s) && !busy) { sel = null; G.go(d.s, s, true) } else { V.drop(d.s); paint() } } else if (d.was === d.s && !G.keep) { sel = null; paint() } return }
  if (e.type === 'pointerup' && Math.hypot(e.clientX - w.x, e.clientY - w.y) < 14) tap(w.H.all);
};
bd.addEventListener('pointerup', up); bd.addEventListener('pointercancel', up); bd.addEventListener('contextmenu', e => e.preventDefault());
bd.addEventListener('keydown', e => { const D = {ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]}[e.key], s = G.view === 'b' ? -1 : 1;
  if (D) { e.preventDefault(); cur ??= 'e2'; cur = 'abcdefgh'[Math.max(0, Math.min(7, cur.charCodeAt(0) - 97 + D[0] * s))] + Math.max(1, Math.min(8, +cur[1] + D[1] * s)); paint(); const m = V.men[cur]?.userData; $('#live').textContent = cur + (m ? ` ${m.color === 'w' ? '흰' : '검은'} ${NAME[m.type]}` : ' 빈칸') }
  else if ((e.key === 'Enter' || e.key === ' ') && cur) { e.preventDefault(); const c = cur; tap([c]) } });

/* 체스 규칙을 쓰는 판의 공통 부분 */
const mv = u => ({from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4]}), uci = m => m.from + m.to + (m.promotion || '');
const scan = c => c.board().flat().filter(Boolean).map(p => [p.square, p.type, p.color]);
const kingIn = c => c.inCheck() ? scan(c).find(p => p[1] === 'k' && p[2] === c.turn())[0] : null;
const show = c => V.lay(scan(c));
const step = (m, dragged) => V.animate({from: m.from, to: m.to, eat: m.captured ? (m.flags.includes('e') ? m.to[0] + m.from[1] : m.to) : null, rook: /[kq]/.test(m.flags) ? (m.flags.includes('k') ? ['h' + m.to[1], 'f' + m.to[1]] : ['a' + m.to[1], 'd' + m.to[1]]) : null, promo: m.promotion}, dragged);
const askPromo = () => new Promise(r => { const p = $('#prom'), col = G.view || 'w'; p.querySelector('.seg').innerHTML = [['q', '퀸'], ['r', '룩'], ['b', '비숍'], ['n', '나이트']].map(([k, t]) => `<button type="button" class="key" data-p="${k}">${V.sprite(k, col)}<span>${t}</span></button>`).join(''); p.hidden = false; p.querySelector('.seg').onclick = e => { const v = e.target.closest('[data-p]')?.dataset.p; if (v) { p.hidden = true; r(v) } } });
const lastOf = c => { const L = c.history({verbose: true}), m = L[L.length - 1]; return m ? [m.from, m.to] : null };

/* ---------- 첫 화면 ---------- */
function drawHome() {
  const frag = '<svg class="frag" viewBox="0 0 3 3" aria-hidden="true"><path fill="#efdcb8" d="M0 0h3v3H0z"/><path fill="#a8734a" d="M1 0h1v1H1zM0 1h1v1H0zM2 1h1v1H2zM1 2h1v1H1z"/><path fill="#efc871" d="M0 0h1v1H0z"/><image href="bk.svg" x="2" y="-.08" width="1" height="1.08"/><image href="wr.svg" x="-.04" y="1.86" width="1.08" height="1.16"/><path d="M.42 1.85V.72H.24L.5.25.76.72H.58V1.85Z" fill="#1f5341" stroke="#fff4dc" stroke-width=".07"/></svg>';
  const art = h('div', {class: 'art'}, ...[['t ts', 'title'], ['t ty', 'title-1'], ['t tz', 'title-2'], ['k', 'king-split'], ['n1', 'wn'], ['n2', 'bn']].map(([c, n]) => h('img', {class: c, src: n + '.svg', alt: c === 't ts' ? '체스' : '', draggable: 'false'})));
  $('#home').replaceChildren(art, h('div', {class: 'shelf'}, h('nav', {class: 'menu', 'aria-label': '메뉴'}, key('m p', matchSetup, svgi('play'), disp('대국하기')), key('s', () => learnList(), vim('wn'), h('span', {text: '말 배우기'})), key('s', () => planList(), h('span', {class: 'ic', html: frag}), h('span', {text: '전략 배우기'})))), h('button', {type: 'button', class: 'key r set', 'aria-label': '설정', html: ico('gear'), on: act(settings)}), h('div', {class: 'seats', role: 'radiogroup', 'aria-label': '누가 둘까요'})); seatKeys();
}
// 두 자리: 폰은 아이, 킹은 어른. 이긴 단계 수만큼 별이 쌓인다
const seatKeys = () => $('#home .seats').replaceChildren(...Object.entries(SEAT).map(([w, [n, p]]) => { const k = Object.keys(seats[w].won).length; return h('button', {type: 'button', role: 'radio', class: 'key' + (w === who ? ' on' : ''), 'aria-checked': String(w === who), 'aria-label': k ? `${n} 자리, 별 ${k}개` : `${n} 자리`, on: act(() => { if (w === who) return; seat(w); sound(); store(); seatKeys() })}, vim(p), h('span', {text: n}), k > 0 && h('em', {}, vim('star'), String(k))) }));
function home() { fresh({kind: 'home'}); seatKeys(); say(''); panel({}); V.lay([]); V.look('w', 'home') }
// 인터넷 없이 쓸 준비가 끝났는지 설정 화면에 알려준다
const offline = async () => { const e = () => $('#off'), sw = navigator.serviceWorker; if (!e()) return; if (!sw) { e().textContent = '이 브라우저에는 게임을 저장할 수 없어서 인터넷이 필요해요.'; return } e().textContent = '게임을 기기에 저장하고 있어요. 잠시만 켜 두세요.'; try { await sw.ready; if (e()) e().textContent = '게임이 기기에 저장됐어요. 인터넷 없이도 쓸 수 있어요.' } catch {} };
function settings() {
  setTimeout(offline);
  const at = G.at, g = G.kind === 'match' && G.snap(), back = () => g ? match(g) : at && at[0] !== 'match' && goAt(at) || home(); fresh({kind: 'set'}); page(`${SEAT[who][0]} 설정`, back, h('div', {class: 'wrap narrow'}, seg('읽어주기', [[true, '켜기'], [false, '끄기']], () => opt.talk, v => { opt.talk = v; sound(); store(); if (v) talk('잘했어요!') }), seg('효과음', [[true, '켜기'], [false, '끄기']], () => opt.snd, v => { opt.snd = v; sound(); store(); S.tock() }), seg('말을 잡는 장면', [['on', '크게'], ['quick', '짧게'], ['off', '없이']], () => opt.cine, v => { opt.cine = v; sound(); store() }), seg('좋은 수 세 개 보여주기', [[true, '켜기'], [false, '끄기']], () => opt.tips, v => { opt.tips = v; store() }), seg('나이트 길 보여주기', [[true, '켜기'], [false, '끄기']], () => opt.path, v => { opt.path = v; store() }),
    h('p', {class: 'lab', id: 'off'}), h('p', {class: 'credit'}, '말과 판은 이 게임을 위해 새로 그렸어요. 목소리: ', h('a', {href: 'https://github.com/supertone-inc/supertonic', text: 'Supertonic'}), '으로 만든 소리. 엔진: ', h('a', {href: 'https://github.com/niklasf/stockfish.js', text: 'Stockfish.js'}), ' (GPL v3). 전술과 전략 문제: ', h('a', {href: 'https://database.lichess.org/', text: 'Lichess'}), ' 공개 자료(CC0). 규칙: chess.js.')));
  document.body.className = 'set';
}

/* ---------- 말 움직임 배우기 ---------- */
const ofPiece = c => LEARN.map((L, i) => [L, i]).filter(([L]) => L.c === c);
const DOTS = {r: [2, 1, [[0, 1], [1, 1], [3, 1], [4, 1], [2, 0], [2, 2]]], b: [2, 1, [[1, 0], [3, 0], [1, 2], [3, 2]]], q: [2, 1, [[0, 1], [1, 1], [3, 1], [4, 1], [2, 0], [2, 2], [1, 0], [3, 0], [1, 2], [3, 2]]], k: [2, 1, [[1, 1], [3, 1], [2, 0], [2, 2], [1, 0], [3, 0], [1, 2], [3, 2]]], n: [2, 2, [[3, 0], [1, 0], [4, 1], [0, 1]]], p: [2, 2, [[2, 1], [2, 0]]], s: [1, 2, [[3, 2]]]};
function scene(c) {
  const [x, y, D] = DOTS[c], man = (n, x, y) => h('span', {class: 'x ' + n[1], style: `left:calc(var(--s)*${x});bottom:calc(var(--s)*${2 - y})`}, vim(n)), L = 'M2.5 1.42V.5H3.1', dash = (a, w) => `<path d="${L}" fill="none" stroke="${a}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=".001 .24"/>`;
  return h('div', {class: 'hero'}, h('img', {class: 'bd', src: 'board-plain.svg', alt: ''}), man(c === 's' ? 'wk' : 'w' + c, x, y), c === 's' && man('wr', 4, y), h('span', {class: 'pts', html: `<svg viewBox="0 0 5 3" aria-hidden="true">${c === 'n' ? dash('#fff4dc', .15) + dash('#1f5341', .09) : ''}${D.map(([a, b], i) => `<circle cx="${a + .5}" cy="${b + .5}" r="${c === 'n' && !i ? .2 : .14}" fill="#1f5341" stroke="#fff4dc" stroke-width=".035"/>`).join('')}</svg>`}));
}
let shown = null;
function learnList(c = shown) {
  fresh({kind: 'list'}); const nx = LEARN.find(L => !done.l.includes(L.id)); shown = c ||= nx?.c || 'r'; const A = ofPiece(c), first = A.find(([L]) => !done.l.includes(L.id)) || A[0], face = c === 's' ? 'wk' : 'w' + c;
  const tab = ([k, P]) => { const B = ofPiece(k), n = B.filter(([L]) => done.l.includes(L.id)).length; return h('button', {type: 'button', class: 'key' + (k === c ? ' on' : ''), 'aria-label': `${P.n}, ${B.length}단계 가운데 ${n}단계 끝냈어요`, on: act(() => learnList(k))}, k === 's' ? h('span', {class: 'duo'}, im('wk'), im('wr')) : im('w' + k), h('span', {text: k === 's' ? '규칙' : P.n}), h('span', {class: 'pbar'}, h('i', {style: `width:${n / B.length * 100}%`}))) };
  page('말 배우기', home, h('div', {class: 'lesson'}, scene(c), h('div', {class: 'pickup'}, h('div', {class: 'name'}, h('div', {}, h('b', {class: 'd', text: c === 's' ? '체크와 규칙' : PIECES[c].n}), h('span', {text: PIECES[c].v})), key('g', () => learn(first[1]), svgi('play'), disp('시작'))), h('div', {class: 'track', style: `--n:${A.length}`}, A.map(([L, i], j) => { const ok = done.l.includes(L.id), now = L === first[0]; return h('button', {type: 'button', class: now ? 'nowp' : '', 'aria-label': `${j + 1}단계, ${L.t}${ok ? ', 끝냈어요' : ''}`, on: act(() => learn(i))}, now ? im(face) : ok ? h('img', {class: 'star', src: 'star.svg', alt: ''}) : String(j + 1)) }))), h('div', {class: 'tray'}, Object.entries(PIECES).map(tab))));
}
const nextLearn = i => i + 1 < LEARN.length ? [LEARN[i + 1].c === LEARN[i].c ? '다음' : `다음: ${PIECES[LEARN[i + 1].c].n}`, () => learn(i + 1), 'go'] : ['대국하기', matchSetup, 'go'];
// 폰을 다 배우면 배운 것만으로 바로 한 판: 폰 싸움
const after = i => { const N = nextLearn(i), p = LEARN[i].c === 'p' && LEARN[i + 1]?.c !== 'p'; return [['한 번 더', () => learn(i)], ...(p ? [[N[0], N[1]], ['폰 싸움', pawnWar, 'go']] : [N])] };
const pawnWar = () => match({o: {mode: 'cpu', lv: opt.lv, side: 'w', hand: '', pawn: true, coach: true}, start: PAWNS, mv: []});
function learn(i) {
  const L = LEARN[i], P = PIECES[L.c]; V.look('w', 'play'); V.setStars([]); const top = `${P.n} ${LEARN.filter(x => x.c === L.c).indexOf(L) + 1} / ${LEARN.filter(x => x.c === L.c).length}`; if (L.k) return ({see, pick: quiz, foot, ring, rule})[L.k](i, L, top);
  let u = R.start(L), log = [], n = 0, seeRed = !!L.g; const id = fresh({kind: 'learn', keep: true, view: 'w', at: ['learn', i], own: s => u.he.some(x => R.name(x[0]) === s), to: s => { const g = L.c === 'k' ? c => !R.move(u, R.num(s), c).hit : () => true; return R.reach(u, R.num(s)).filter(g).map(R.name) }, red: () => seeRed ? [...R.guards(u).keys()].map(R.name) : [], go, help: () => { const m = R.solve(u, L.goal); return m && [R.name(m[0]), R.name(m[1])] }});
  const one = () => { if (u.he.length === 1) sel = R.name(u.he[0][0]) }, put = () => { V.lay([...u.he.map(([s, t]) => [R.name(s), t, 'w']), ...u.en.map(([s, t]) => [R.name(s), t, 'b']), ...[...u.bl].map(s => [R.name(s), 'p', 'w'])]); V.setStars(u.st.map(R.name)); one(); paint() };
  const count = () => sub(`${L.d} ${n ? `${n}번 움직였어요.` : ''}`.trim());
  const acts = () => setActs([['되돌리기', () => { if (busy || !log.length) return; [u, n] = log.pop(); G.last = null; V.noArrows(); put(); count() }], ['힌트', () => { if (busy) return; const m = R.solve(u, L.goal); V.noArrows(); if (m) V.arrow(R.name(m[0]), R.name(m[1])); else read('이 길로는 못 끝내요', '되돌리기를 눌러보세요.') }], u.en.length && L.c !== 'k' && [seeRed ? '지키는 칸 숨기기' : '지키는 칸 보기', () => { seeRed = !seeRed; acts(); paint() }]]);
  async function go(a, b, dragged) {
    busy = true; idle(); V.noArrows(); const A = R.num(a), B = R.num(b), e = u.en.find(x => x[0] === B), w = R.move(u, A, B), old = u, was = u.he.find(x => x[0] === A)[1]; V.clearMarks(); if (old.st.includes(B)) setTimeout(() => { if (live(id)) { V.takeStar(b); S.pluck(old.st.length > 3 ? 4 : 5) } }, dragged ? 60 : was === 'n' ? 600 : 320);
    await V.animate({from: a, to: b, eat: e ? b : null, promo: was === 'p' && B > 55 ? 'q' : null}, dragged); if (!live(id)) return;
    if (w.hit) { const g = R.name(w.hit[0]), t = old.en.find(x => x[0] === w.hit[0])[1]; await V.ambush(g, R.name(w.hit[1])); if (!live(id)) return; oops(); busy = false; read('앗, 잡혔어요', `${josa(NAME[t], '이', '가')} 지키는 칸이었어요. 화면을 누르면 되돌아가요.`); G.tapAny = () => { G.tapAny = null; put(); say(L.t); acts(); count() }; setActs([['다시 해보기', () => G.tapAny?.(), 'go']]); return }
    log.push([u, n]); u = w; n++; G.last = [a, b]; one(); paint(); busy = false; if (!R.won(u, L.goal)) return count(); G.own = null; sel = null; G.last = null; paint(); good(); tick('l', L.id); tell(n <= L.par ? '가장 짧은 길이에요!' : cheer(), L.par === 1 ? '' : n <= L.par ? `${n}번 만에 끝냈어요.` : `${n}번 만에 끝냈어요. 가장 짧은 길은 ${L.par}번이에요.`); setActs(after(i)) }
  panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); put(); acts(); read(L.t, L.d); const arm = () => idle(() => { if (!G.own) return; const m = R.solve(u, L.goal); return m && [R.name(m[0]), R.name(m[1])] }, L.par <= 3 && !/^[srbqknp]\d/.test(L.id) ? 9000 : 20000); G.poke = arm; arm();
}
const finish = (i, a, b = '', v = a) => { G.own = G.tap = null; sel = null; idle(); good(); tick('l', LEARN[i].id); tell(a, b, v); setActs(after(i)) };
// 움직임 보기: 말이 먼저 한 바퀴 돌고, 그다음 직접 세 번 움직인다
async function see(i, L, top) {
  let u = R.start(L), n = 0; const at0 = L.way[0], t = V.look, put = () => { V.lay(u.he.map(([s, t]) => [R.name(s), t, 'w'])) }, reach = () => R.reach(u, u.he[0][0]).map(R.name), id = fresh({kind: 'learn', keep: true, view: 'w', at: ['learn', i], own: null, to: () => reach(), go, help: () => [R.name(u.he[0][0]), reach()[0]]}); const help = () => idle(() => { const T = reach(); return [R.name(u.he[0][0]), T[Math.min(2, T.length - 1)]] }, 6000); let show = true; panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); put(); read(L.t, L.d); setActs([['건너뛰기', () => mine()]]);
  await wait(700); if (!live(id) || !show) return; sel = at0; paint(); await wait(1900); if (!live(id) || !show) return;
  for (let k = 1; k < L.way.length; k++) { V.clearMarks(); const a = L.way[k - 1], b = L.way[k]; await V.animate({from: a, to: b}); if (!live(id) || !show) return; u = R.move(u, R.num(a), R.num(b)); sel = b; paint(); await wait(620); if (!live(id) || !show) return } mine();
  function mine() { if (!show) return; show = false; u = R.start(L); put(); G.own = s => s === R.name(u.he[0][0]); sel = at0; paint(); setPips(3, 0); read('이제 직접 움직여 보세요', '초록 점이 갈 수 있는 칸이에요. 세 번 움직여 보세요.'); setActs([['다시 보기', () => learn(i)]]); help() }
  async function go(a, b, dragged) { busy = true; idle(); V.clearMarks(); await V.animate({from: a, to: b}, dragged); if (!live(id)) return; u = R.move(u, R.num(a), R.num(b)); n++; setPips(3, n); S.pluck(n + 1); busy = false; if (n >= 3) { sel = null; paint(); return finish(i, cheer(), `${josa(PIECES[L.c].n, '이', '가')} 어떻게 움직이는지 알았어요.`) } if (!reach().length) { u = R.start(L); put() } sel = R.name(u.he[0][0]); paint(); help() }
}
// 고르기: 셋 가운데 한 번에 갈 수 있는 곳
function quiz(i, L, top) {
  let k = 0, r, u, me, slip = 0; const id = fresh({kind: 'learn', keep: true, quiz: true, view: 'w', at: ['learn', i], own: s => s === me, to: () => [...r.s], go: (a, b, d) => choose(b, d), help: () => [me, r.s[0]]}); panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); G.poke = () => idle();
  const next = () => { r = L.r[k]; u = R.start(r); me = R.name(u.he[0][0]); V.lay([[me, L.c, 'w'], ...[...u.bl].map(s => [R.name(s), 'p', 'w']), ...u.en.map(([s, t]) => [R.name(s), t, 'b'])]); V.setStars(r.s.filter(s => !V.men[s])); G.aim = [...r.s]; sel = me; G.quiz = true; busy = false; paint(); setPips(L.r.length, k); setActs([['힌트', hint]]) }, hint = () => { if (busy) return; sel = me; G.quiz = false; paint(); setTimeout(() => { if (live(id) && !busy) { G.quiz = true; paint() } }, 1900) };
  async function choose(b, dragged) {
    busy = true; if (b === r.s[0]) { G.aim = null; V.clearMarks(); if (L.c === 'n') V.lpath(me, b, true); const e = !!V.men[b]; if (!e) setTimeout(() => { if (live(id)) V.takeStar(b) }, dragged ? 60 : L.c === 'n' ? 1200 : 320); await V.animate({from: me, to: b, eat: e ? b : null}, dragged, {count: true}); if (!live(id)) return; S.pluck(3 + k); k++; setPips(L.r.length, k); if (k >= L.r.length) { V.clearMarks(); return finish(i, cheer(), slip ? '한 번 더 하면 더 쉬워져요.' : '모두 한 번에 맞혔어요.') } say(cheer(), L.d); talk(CHEER[(cheers - 1) % 4]); await wait(900); if (live(id)) next(); return }
    slip++; oops(); sel = me; V.drop(me); V.nudge(me); read('거기는 한 번에 못 가요', '초록 점이 갈 수 있는 칸이에요.'); G.quiz = false; paint(); await wait(2300); if (!live(id)) return; G.quiz = true; busy = false; paint(); say(L.t, L.d);
  }
  next(); read(L.t, L.d);
}
// 나이트 걸음: 하나, 둘, 꺾어서 콩
function foot(i, L, top) {
  let k = 0, j = 0, A, W; const id = fresh({kind: 'learn', view: 'w', at: ['learn', i], own: null, to: () => [], tap: s => { if (s === W[j]) go(); else { S.tock(.6); V.nudge(j ? W[j - 1] : A) } }, help: () => [W[j]]}); panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); setActs([]);
  const TX = ['1', '2', '콩'], draw = () => { V.clearMarks(); V.lpath(A, W[2], true); W.forEach((s, q) => { if (q >= j) V.mark('tag', 'foot' + (q === j ? ' on' : '') + (q === 2 ? ' end' : ''), s, `<b>${TX[q]}</b>`) }) }, help = () => idle(() => [W[j]], 4500);
  const next = () => { const [a, b] = L.r[k]; A = a; W = V.legs(a, b); j = 0; V.lay([[a, 'n', 'w']]); setPips(L.r.length, k); draw(); busy = false; help() };
  async function go() {
    busy = true; idle(); const from = j ? W[j - 1] : A, to = W[j]; S.count(j); S.hoof(j); await V.animate({from, to}, false, {}); if (!live(id)) return; j++; busy = false; if (j < 3) { draw(); return help() }
    V.clearMarks(); V.lpath(A, W[2], true); S.pluck(4 + k); k++; setPips(L.r.length, k); busy = true; await wait(900); if (!live(id)) return; if (k >= L.r.length) { V.clearMarks(); return finish(i, cheer(), L.e, L.e) } next();
  } next(); read(L.t, L.d);
}
// 여덟 칸: 한 곳씩 다녀온다
function ring(i, L, top) {
  const me = R.name(R.start(L).he[0][0]); let left = [...L.s]; const id = fresh({kind: 'learn', keep: true, view: 'w', at: ['learn', i], own: s => s === me, to: () => [...left], go, help: () => [me, left[0]]}); panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); V.lay([[me, 'n', 'w']]); V.setStars(left); sel = me; paint(); setPips(8, 0); setActs([]); read(L.t, L.d); const help = () => idle(() => [me, left[0]], 7000); help();
  async function go(a, b, dragged) { busy = true; idle(); V.clearMarks(); V.lpath(me, b, true); setTimeout(() => { if (live(id)) V.takeStar(b) }, dragged ? 60 : left.length > 5 ? 1200 : 600); await V.animate({from: a, to: b}, dragged, {count: left.length > 5}); if (!live(id)) return; left = left.filter(s => s !== b); setPips(8, 8 - left.length); S.pluck(7 - left.length); await wait(160); if (!live(id)) return; await V.animate({from: b, to: me}); if (!live(id)) return; busy = false; if (!left.length) { V.clearMarks(); return finish(i, cheer(), L.e, L.e) } sel = me; paint(); help() }
}
// 체크, 체크메이트, 캐슬링처럼 정해진 수를 직접 해보는 단계
function rule(i, L, top) {
  let c = new Chess(L.f); const id = fresh({kind: 'learn', view: 'w', at: ['learn', i], own: s => c.get(s)?.color === 'w', to: s => [...new Set(c.moves({square: s, verbose: true}).map(m => m.to))], chk: () => kingIn(c), last: L.last, go, help: () => { const m = L.m || L.h; return [m.slice(0, 2), m.slice(2, 4), m[4]] }});
  const reset = first => { c = new Chess(L.f); G.last = L.last; show(c); first ? read(L.t, L.d) : say(L.t, L.d); const m = L.m || L.h; setActs([['힌트', () => { V.noArrows(); V.arrow(m.slice(0, 2), m.slice(2, 4)) }]]); paint() };
  async function go(a, b, dragged) { busy = true; V.noArrows(); let p; if (c.moves({square: a, verbose: true}).some(m => m.to === b && m.promotion)) p = await askPromo(); const m = c.move({from: a, to: b, promotion: p}); G.last = [a, b]; V.clearMarks(); await step(m, dragged); if (!live(id)) return; busy = false; paint();
    if (L.any || (L.mate ? c.isCheckmate() : uci(m) === L.m)) { if (c.isCheckmate()) V.burn(kingIn(c)); G.last = null; finish(i, cheer(), L.e, L.e) } else { oops(); read(c.isStalemate() ? '앗, 비겼어요' : '다른 수예요', c.isStalemate() ? '체크가 아닌데 둘 곳이 없어졌어요. 화면을 누르면 되돌아가요.' : '화면을 누르면 되돌아가요.'); G.tapAny = () => { G.tapAny = null; reset() }; setActs([['다시 해보기', () => G.tapAny?.(), 'go']]) } }
  panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); reset(true);
}

/* ---------- 전략 배우기 ---------- */
const did = t => t.p.filter(p => done.s.includes(p.id)).length;
// 실제 국면을 작은 판으로 그린다: 말 그림을 한 장의 캔버스에
const PIC = {}, pieceImg = n => PIC[n] ||= (() => { const m = new Image(); m.src = n + '.webp'; return m.decode().then(() => m, () => null) })();
function mini(fen, m, side = 'w') {
  const cv = h('canvas', {class: 'mini', width: 528, height: 528, 'aria-hidden': 'true'}), g = cv.getContext('2d'), q = 50, at = s => { const x = s.charCodeAt(0) - 97, y = 8 - s[1]; return side === 'b' ? [7 - x, 7 - y] : [x, y] }, hot = m ? [m.slice(0, 2), m.slice(2, 4)] : [], C = new Chess(fen); g.scale(1.32, 1.32);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#a8734a' : '#f0dfbd'; g.fillRect(x * q, y * q, q, q) } for (const s of hot) { const [x, y] = at(s); g.fillStyle = (x + y) % 2 ? '#cb9843' : '#efc871'; g.fillRect(x * q, y * q, q, q) }
  const P = scan(C).map(([s, t, c]) => [...at(s), t, c]).sort((a, b) => a[1] - b[1]); Promise.all(P.map(p => pieceImg(p[3] + p[2]))).then(I => {
    g.imageSmoothingQuality = 'high'; g.shadowColor = '#3a2113'; g.shadowBlur = 2.6; P.forEach(([x, y, t], i) => { const w = q * ({k: .86, n: .86, p: .84}[t] || .88), k = w * 1.15; if (I[i]) g.drawImage(I[i], (x + .5) * q - w / 2, (y + .97) * q - k, w, k) }); g.shadowBlur = 0; g.shadowColor = 'transparent'; if (!m) return;
    const [a, b] = hot.map(at).map(([x, y]) => [(x + .5) * q, (y + .5) * q]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, k = (t, n) => [a[0] + u * t - v * n, a[1] + v * t + u * n], e = d - 3, hd = d - 27; g.beginPath(); [[17, -5], [hd, -5], [hd, -14], [e, 0], [hd, 14], [hd, 5], [17, 5]].forEach((z, i) => g[i ? 'lineTo' : 'moveTo'](...k(...z))); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff4dc'; g.stroke(); g.fillStyle = '#1f5341'; g.fill() }); return cv;
}
const TAB = {open: 'wp', tact: 'wn', mate: 'wk', mid: 'wr', end: 'wq'}; let tabNow = null;
function planList(k = tabNow) {
  fresh({kind: 'list'}); const all = C => [...C.t.map(t => ({n: t.n, k: did(t), of: t.p.length, ok: did(t) === t.p.length, go: () => topic(t), pic: () => mini(t.x.f, t.x.m, t.x.f.split(' ')[1])})), ...(C.o || []).map(o => ({n: o.n, s: o.s, ok: done.o.includes(o.id), go: () => opening(o), pic: () => { const c = new Chess(); let m; for (const x of o.m) m = c.move(x[0]); return mini(c.fen(), uci(m), o.s) }}))];
  const C = PLAN.find(c => c.id === k) || PLAN.find(c => all(c).some(x => !x.ok)) || PLAN[0]; tabNow = C.id; const A = all(C), F = A.find(x => !x.ok) || A[0], pips = x => x.of && h('span', {class: 'pips', 'aria-label': `${x.of}문제 가운데 ${x.k}문제 풀었어요`}, Array.from({length: x.of}, (_, i) => h('i', {class: i < x.k ? 'on' : ''})));
  const cell = x => h('button', {type: 'button', class: 'card', on: act(x.go)}, x.pic(), h('span', {class: 'cn'}, h('b', {text: x.n}), pips(x)), x.ok && h('i', {class: 'seal'})), R = A.filter(x => x !== F), group = (t, n, L) => L.length > 0 && [t && h('h2', {}, im(n), h('span', {text: t})), h('div', {class: 'cards'}, L.map(cell))];
  page('전략 배우기', home, h('div', {class: 'tabs'}, PLAN.map(c => h('button', {type: 'button', class: 'key' + (c === C ? ' on' : ''), on: act(() => planList(c.id))}, im(TAB[c.id]), h('span', {text: c.n})))), key('mixk', () => mix(), svgi('mix'), h('span', {text: '섞어 풀기'}), miss.length > 0 && h('em', {text: `다시 풀 문제 ${miss.length}`})), h('div', {class: 'feat'}, F.pic(), h('div', {class: 'tx'}, h('b', {class: 'd', text: F.n}), pips(F), key('g', F.go, svgi('play'), disp('시작')))), group('', '', R.filter(x => !x.s)), group('흰색으로 두는 오프닝', 'wp', R.filter(x => x.s === 'w')), group('검은색으로 두는 오프닝', 'bp', R.filter(x => x.s === 'b')));
}
/* 오프닝: 한 수씩 까닭을 보고, 직접 두고, 이어서 대국한다 */
function opening(O, mode = 'watch') {
  const c = new Chess(), M = O.m, mine = k => (k % 2 ? 'b' : 'w') === O.s, side = O.s === 'w' ? '흰색' : '검은색'; let slip = 0, at = 0; const list = h('div', {id: 'moves', 'aria-label': '둔 수'});
  const id = fresh({kind: 'open', view: O.s, at: ['open', O.id], own: null, to: s => [...new Set(c.moves({square: s, verbose: true}).map(m => m.to))], chk: () => kingIn(c), go, help: () => { const m = new Chess(c.fen()).move(M[at][0]); return [m.from, m.to] }}); V.look(O.s, 'play'); V.setStars([]); show(c); panel({top: O.n, back: () => planList('open'), who: O.s + 'p'}); paint();
  const rows = () => { list.replaceChildren(...Array.from({length: Math.ceil(at / 2)}, (_, i) => h('span', {}, `${i + 1}. `, ...[2 * i, 2 * i + 1].filter(j => j < at).map(j => h(j === at - 1 ? 'b' : 'span', {text: M[j][0] + ' '}))))); list.scrollTop = 1e6 }, no = (k, m) => `${(k >> 1) + 1}수 ${k % 2 ? '검은색' : '흰색'}: ${word(m)}`;
  async function put(m, dragged) { busy = true; V.noArrows(); V.clearMarks(); const r = c.move(m); G.last = [r.from, r.to]; await step(r, dragged); if (!live(id)) return null; busy = false; at++; rows(); paint(); return r }
  const nx = () => { const L = OPEN.filter(o => !done.o.includes(o.id) && o !== O); return L.length ? ['다음 오프닝', () => opening(L[0])] : ['목록', () => planList()] };
  /* 따라 보기 */
  const watch = () => setActs([at > 0 && ['이전', back], ['직접 두기', () => opening(O, 'play'), at < M.length ? '' : 'go'], at < M.length && ['다음', next, 'go']]);
  async function next() { if (busy || at >= M.length) return; const k = at, r = await put(M[k][0]); if (!r) return; if (at < M.length) tell(no(k, r), M[k][1], M[k][1]); else { tell(no(k, r), `${M[k][1]} ${O.p}`, M[k][1]); S.done(12000).then(() => { if (live(id) && at === M.length) talk(O.p) }) } watch() }
  function back() { if (busy || !at) return; c.undo(); at--; const L = c.history({verbose: true}), m = L[L.length - 1]; G.last = m ? [m.from, m.to] : null; show(c); V.noArrows(); paint(); rows(); at ? tell(no(at - 1, m), M[at - 1][1], M[at - 1][1]) : read(O.n, O.d); watch() }
  /* 직접 두기 */
  const ask = () => { G.own = s => c.get(s)?.color === O.s; say('내 차례', at < 2 ? `${side}으로 두어보세요. ${O.n}의 수를 떠올려 보세요.` : `${M[at - 1][1]} 이제 어떻게 둘까요?`); if (at) talk(M[at - 1][1]); else talk('내 차례예요. 첫 수를 두어보세요.'); setActs([['힌트', hint], ['다시 보기', () => opening(O)]]) }, hint = () => { if (busy) return; const m = new Chess(c.fen()).move(M[at][0]); V.noArrows(); V.arrow(m.from, m.to); sub(M[at][1]); talk(M[at][1]) };
  async function reply() { busy = true; await wait(450); if (!live(id)) return; await put(M[at][0]); if (live(id)) ask() }
  async function go(a, b, dragged) {
    const m = new Chess(c.fen()).move(M[at][0]); if (m.from !== a || m.to !== b) { slip++; oops(); V.drop(a); sel = null; V.noArrows(); paint(); const x = new Chess(c.fen()).move({from: a, to: b, promotion: 'q'}); tell('이 오프닝의 수가 아니에요', slip % 2 ? `${josa(NAME[x.piece], '을', '를')} 거기 두는 대신 다른 수를 찾아보세요.` : '초록 화살표를 따라 두어보세요.', '이 오프닝의 수가 아니에요.'); if (slip % 2 === 0) V.arrow(m.from, m.to); return }
    G.own = null; const k = at; if (!await put(M[k][0], dragged)) return; if (at >= M.length) return end(); say(cheer(), M[k][1]); await reply();
  }
  function end() { G.own = null; good(); tick('o', O.id); tell('오프닝 완성!', O.p, `오프닝 완성! ${O.p}`); setActs([['한 번 더', () => opening(O, 'play')], nx(), ['이어서 대국', () => fight(), 'go']]) }
  const fight = () => match({o: {mode: 'cpu', lv: opt.lv, side: O.s, hand: '', pawn: false, coach: true}, start: new Chess().fen(), mv: c.history({verbose: true}).map(uci)});
  rows(); if (mode === 'watch') { read(O.n, O.d); watch() } else if (O.s === 'w') ask(); else { say(O.n, '흰색이 먼저 둬요.'); reply() }
}
function topic(t) {
  const first = t.p.findIndex(p => !done.s.includes(p.id)), go = () => task(t, first < 0 ? 0 : first), x = t.x, c = new Chess(x.f), a = x.m.slice(0, 2), b = x.m.slice(2, 4); let n = 0;
  fresh({kind: 'topic', at: ['topic', t.id]}); V.setStars([]); V.look(c.turn(), 'play'); show(c);
  const play = async () => { const id = ++n, now = turnId, ok = () => id === n && live(now); V.rush(); c.load(x.f); show(c); G.last = null; paint(); V.noArrows(); V.arrow(a, b); await wait(1300); if (!ok()) return; V.noArrows(); const m = c.move(mv(x.m)); await step(m); if (!ok()) return; G.last = [a, b]; paint(); if (c.isCheckmate()) V.burn(kingIn(c)); sub(x.e) };
  panel({top: t.n, back: () => planList(chapter(t)), who: c.turn() + 'k', acts: [['다시 보기', play], ['문제 풀기', go, 'go']]}); read(t.n, t.d); play();
}
// 섞어 풀기: 틀렸던 문제부터 다섯 개. 주제 이름은 풀고 난 뒤에 알려준다
const POOL = () => PLAN.flatMap(c => c.t).flatMap(t => t.p.map((p, k) => [t, k])).filter(([t, k]) => !t.p[k].play), mixed = L => L.map(x => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
function mix() {
  const A = POOL(), id = ([t, k]) => t.p[k].id, bad = mixed(A.filter(x => miss.includes(id(x)))), old = mixed(A.filter(x => done.s.includes(id(x)) && !miss.includes(id(x)))), more = mixed(PLAN.flatMap(c => c.t).map(t => [t, t.p.findIndex(p => !p.play && !done.s.includes(p.id) && !miss.includes(p.id))]).filter(x => x[1] >= 0).slice(0, 8));
  const L = mixed([...bad, ...old, ...more].slice(0, 5)); task(...L[0], {L, i: 0, ok: 0});
}
const chapter = t => PLAN.find(c => c.t.includes(t)).id;
function task(t, k, mx) {
  const p = t.p[k]; let c = new Chess(p.f), at = 0; const me = c.turn(); const id = fresh({kind: 'task', view: me, at: ['task', t.id, k], own: s => c.get(s)?.color === me && c.turn() === me, to: s => [...new Set(c.moves({square: s, verbose: true}).map(m => m.to))], chk: () => kingIn(c), last: p.last, go, fen: () => c.fen(), help: async () => { let m = p.m?.[at]; if (p.play || p.mate && at) m = (await judge(c.fen()))?.best; return m && [m.slice(0, 2), m.slice(2, 4), m[4]] }});
  const ask = mx ? '가장 좋은 수를 찾아보세요.' : p.play ? p.q : p.q || t.q, me1 = me === 'w' ? '흰색' : '검은색'; let helped = false; let keep = p.f, keepLast = p.last, keepAt = 0;
  const on = d => { const j = mx.i + 1; j < mx.L.length ? task(...mx.L[j], {...mx, i: j, ok: mx.ok + d}) : mixEnd(mx.L.length, mx.ok + d) };
  const nx = d => mx ? [mx.i + 1 < mx.L.length ? '다음' : '다음: 결과', () => on(d), 'go'] : k + 1 < t.p.length ? ['다음', () => task(t, k + 1), 'go'] : ['목록', () => planList(), 'go'];
  const std = () => setActs([['힌트', hint], mx ? ['건너뛰기', () => { flub(p.id, true); on(0) }] : k + 1 < t.p.length && ['건너뛰기', () => task(t, k + 1)]]);
  const prompt = () => { say(at && !p.play ? '이어서 한 수 더' : mx ? `${me1} 차례` : p.t || `${me1} 차례`, ask); std(); if (!at) talk(ask) };
  const set = f => { c = new Chess(f); show(c); paint() };
  let hk = 0; async function hint() { if (busy) return; let m = p.m?.[at]; if (p.play || p.mate && at) { const r = await judge(c.fen()); if (!live(id)) return; m = r?.best } if (!m) return; helped = true; if (!p.play) flub(p.id, true); V.noArrows(); if (hk++ % 2 === 0 && !p.play) { V.mark('sq', 'aim', m.slice(0, 2)); sub('표시한 말을 움직여보세요. 한 번 더 누르면 갈 곳도 보여요.') } else { V.arrow(m.slice(0, 2), m.slice(2, 4)); sub('화살표를 따라 두어보세요.') } }
  const solved = e => { G.own = null; good(); tick('s', p.id); if (!helped && !p.play) flub(p.id, false); if (mx) setPips(mx.L.length, mx.i + 1); say('정답이에요!', mx ? `${t.n}. ${p.e}` : e || p.e); talk('정답이에요!'); setActs([!mx && ['한 번 더', () => task(t, k)], nx(helped ? 0 : 1)]) };
  const wrong = async (m, before) => {
    oops(); helped = true; if (!p.play) flub(p.id, true); const back = () => { G.tapAny = null; V.noArrows(); at = keepAt; G.last = keepLast; set(keep); prompt() }; G.tapAny = back; say('다른 수를 찾아봐요', '살펴보고 있어요.'); setActs([['다시 해보기', back, 'go']]); if (c.isGameOver()) return sub(c.isStalemate() ? '상대가 둘 곳이 없는데 체크가 아니라 비겨요.' : '이렇게 두면 비겨요.');
    const [A, B] = [await judge(before), await judge(c.fen())]; if (!live(id) || !G.tapAny) return; if (!A || !B) return sub('더 좋은 수가 있어요.'); const s = me === 'w' ? 1 : -1, d = (A.w - B.w) * s, r = B.best, x = new Chess(c.fen()).move(mv(r)); V.arrow(r.slice(0, 2), r.slice(2, 4), '#a5301c');
    sub(B.mate > 0 ? `상대가 ${B.mate}수 안에 체크메이트할 수 있어요.` : x.captured && d > 120 ? `상대 ${josa(NAME[x.piece], '이', '가')} ${josa(NAME[x.captured], '을', '를')} 잡아요. 빨간 화살표를 보세요.` : d < 90 ? '나쁜 수는 아니지만 더 좋은 수가 있어요.' : '상대가 빨간 화살표처럼 받으면 기회가 사라져요.');
  };
  async function reply(u) { busy = true; const g = c.move(mv(u)); G.last = [g.from, g.to]; await step(g); if (!live(id)) return false; busy = false; paint(); return true }
  async function go(a, b, dragged) {
    busy = true; hk = 0; V.noArrows(); let q; if (c.moves({square: a, verbose: true}).some(m => m.to === b && m.promotion)) q = await askPromo(); const before = c.fen(), m = c.move({from: a, to: b, promotion: q}); G.last = [a, b]; V.clearMarks(); await step(m, dragged); if (!live(id)) return; busy = false; paint();
    if (c.isCheckmate()) { V.burn(scan(c).find(x => x[1] === 'k' && x[2] !== me)[0]); return solved() }
    if (p.play) return mission(m, before);
    if (p.mate && at) return wrong(m, before);
    if (uci(m) !== p.m[at] && !(at === 0 && p.ok?.includes(uci(m)))) return wrong(m, before);
    if (at + 1 >= p.m.length) return solved();
    busy = true; say('좋아요', '상대가 두고 있어요.'); await wait(420); if (!live(id)) return; let r = p.m[at + 1]; if (p.mate && uci(m) !== p.m[at]) r = uci(c.moves({verbose: true})[0]); if (!await reply(r)) return; at += 2; keep = c.fen(); keepLast = G.last; keepAt = at; prompt();
  }
  // 직접 끝까지 두는 문제: 상대는 엔진이 가장 끈질기게 받는다
  async function mission(m, before) {
    if (m.promotion && (await safe())) return solved(p.e); if (c.isGameOver()) return wrong(m, before); busy = true; sub('상대가 두고 있어요.'); const r = await judge(c.fen()); if (!live(id)) return;
    const now = r ? r.w * (me === 'w' ? 1 : -1) : 999; if (r && now < 250) { busy = false; oops(); V.noArrows(); V.arrow(r.best.slice(0, 2), r.best.slice(2, 4), '#a5301c'); say('이제 비기는 모양이에요', p.w || '상대 킹이 길을 막을 수 있게 됐어요.'); G.tapAny = () => { G.tapAny = null; V.noArrows(); G.last = keepLast; set(keep); prompt() }; return setActs([['되돌리기', () => G.tapAny?.(), 'go'], ['처음부터', () => task(t, k)]]) }
    if (!await reply(r?.best || simple(c.fen()))) return; keep = c.fen(); keepLast = G.last; if (!c.get || !scan(c).some(x => x[2] === me && x[1] !== 'k')) return wrong(m, before); prompt();
  }
  const safe = async () => { const to = lastOf(c)[1]; return !c.moves({verbose: true}).some(x => x.to === to) };
  panel({top: mx ? '섞어 풀기' : `${t.n} ${k + 1} / ${t.p.length}`, back: () => planList(mx ? tabNow : chapter(t)), who: me + 'k'}); if (mx) setPips(mx.L.length, mx.i); V.setStars([]); V.look(me, 'play'); set(p.f); prompt(); engine();
}
// 다섯 문제를 마치면 몇 개를 혼자 풀었는지 알려준다
function mixEnd(n, ok) {
  fresh({kind: 'task'}); good(); setPips(n, n); panel({top: '섞어 풀기', back: () => planList(), who: 'wk'}); setPips(n, n); tell(ok === n ? '모두 혼자 풀었어요!' : '다 풀었어요!', ok === n ? '한 번도 틀리지 않았어요.' : `${n}문제 가운데 ${ok}문제를 혼자 풀었어요. 나머지는 다음에 다시 나와요.`); setActs([['목록', () => planList()], ['한 번 더', mix, 'go']]);
}

/* ---------- 컴퓨터와 대국 ---------- */
const FIRST = new Chess().fen(), PAWNS = '4k3/pppppppp/8/8/8/8/PPPPPPPP/4K3 w - - 0 1', CO = {w: '흰색', b: '검은색'}, flip = s => s === 'w' ? 'b' : 'w';
const STAIR = 'ppnnbbrrqk', HAND = [['', '없음', () => svgi('ok')], ['n', '나이트', () => im('bn')], ['r', '룩', () => im('br')], ['q', '퀸', () => im('bq')], ['qr', '퀸+룩', () => h('span', {class: 'duo'}, im('bq'), im('br'))]];
function matchSetup() {
  fresh({kind: 'list'}); const box = h('div', {class: 'wrap setup'}), pick = (on, f, ...x) => h('button', {type: 'button', class: 'key' + (on ? ' on' : ''), 'aria-pressed': String(on), on: act(() => { f(); store(); form() })}, ...x), T = t => h('span', {text: t}), duoI = (a, b) => h('span', {class: 'duo'}, im(a), im(b));
  const form = () => { const c = opt.mode === 'cpu', hd = HAND.find(x => x[0] === opt.hand) || HAND[0];
    const stairs = c ? h('div', {class: 'stairs', role: 'radiogroup', 'aria-label': '난이도'}, [...STAIR].map((p, i) => h('button', {type: 'button', role: 'radio', class: 'st' + (opt.lv === i + 1 ? ' on' : '') + (won[i + 1] ? ' won' : ''), style: `--i:${i}`, 'aria-checked': String(opt.lv === i + 1), 'aria-label': `${i + 1}단계, ${LV[i + 1].n}${won[i + 1] ? ', 이겼어요' : ''}`, on: act(() => { opt.lv = i + 1; store(); form() })}, im('b' + p), h('b', {text: String(i + 1)})))) : h('div', {class: 'stairs vs'}, vim('wk'), vim('bk'));
    box.replaceChildren(h('div', {class: 'left'}, stairs, h('div', {class: 'lv'}, h('b', {class: 'd', text: c ? `${opt.lv}단계` : '둘이서'}), T(opt.pawn ? '먼저 퀸을 만들면 이겨요' : c ? LV[opt.lv].n : '한 판에서 번갈아 둬요'))), h('div', {class: 'right'}, h('div', {class: 'pick'}, h('div', {class: 'grp'}, pick(c, () => { opt.mode = 'cpu' }, svgi('pad'), T('컴퓨터와')), pick(!c, () => { opt.mode = 'two' }, duoI('wp', 'bp'), T('둘이서'))), c && h('div', {class: 'grp'}, pick(opt.side === 'w', () => { opt.side = 'w' }, im('wk'), T('흰색')), pick(opt.side === 'b', () => { opt.side = 'b' }, im('bk'), T('검은색')))),
      h('div', {class: 'more'}, pick(opt.pawn, () => { opt.pawn = !opt.pawn; if (opt.pawn) opt.hand = '' }, im('wp'), T('폰 싸움'), won.p && h('span', {class: 'mk1'}, vim('star'))), h('button', {type: 'button', class: 'key' + (opt.hand ? ' on' : ''), on: act(() => { const shut = card(c ? '컴퓨터가 빼고 둘 말' : '검은색이 빼고 둘 말', seg('', HAND, () => opt.hand, v => { opt.hand = v; if (v) opt.pawn = false; store(); form(); shut() }, 'pics')) })}, opt.hand ? hd[2]() : im('bq'), T(opt.hand ? `${hd[1]} 빼고` : '빼고 두기')), c && pick(opt.coach, () => { opt.coach = !opt.coach }, svgi('hint'), T('실수 알림'))),
      h('div', {class: 'startr'}, saved?.mv.length > 0 && key('m big', () => match(saved), svgi('next'), disp('이어서')), key('g big', () => { store(); match() }, svgi('play'), disp('시작'))))) }; form(); page('대국하기', home, box);
}
function setup(hand, side) { const c = new Chess(), r = side === 'w' ? '1' : '8'; for (const p of hand) c.remove({n: 'b', r: 'a', q: 'd'}[p] + r); const f = c.fen().split(' '); if (hand.includes('r')) f[2] = f[2].replace(side === 'w' ? 'Q' : 'q', ''); return f.join(' ') }
// 끝났는지, 누가 이겼는지. 폰 싸움은 먼저 퀸을 만든 쪽이 이긴다
const WHY = {stale: '체크가 아닌데 둘 곳이 없으면 비겨요.', few: '남은 말로는 체크메이트할 수 없어요.', none: '퀸이 될 폰이 남지 않았어요.', three: '같은 모양이 세 번 나왔어요.', fifty: '오랫동안 아무 말도 잡지 않았어요.'};
function ending(c, pawn) {
  if (c.isCheckmate()) return {w: flip(c.turn()), k: 'mate'}; if (pawn) { const L = c.history({verbose: true}), m = L[L.length - 1]; if (m?.promotion) return {w: m.color, k: 'queen'} }
  return c.isGameOver() ? {w: null, k: c.isStalemate() ? 'stale' : c.isThreefoldRepetition() ? 'three' : c.isInsufficientMaterial() ? pawn ? 'none' : 'few' : 'fifty'} : null;
}
// 왜 나쁜 수인지: 그 수 다음에 상대가 바로 할 수 있는 일. B는 그 자리의 형세
const threat = (f, B, name, can = '있어요') => { if (!B?.best) return ''; if (B.mate > 0) return `${josa(name, '이', '가')} ${B.mate}수 안에 체크메이트할 수 ${can}.`; const x = new Chess(f).move(mv(B.best)); return x.captured ? `${name} ${josa(NAME[x.piece], '이', '가')} ${x.to} 칸의 ${josa(NAME[x.captured], '을', '를')} 잡을 수 ${can}.` : '' };
function match(g, look) {
  if (g) Object.assign(opt, {pawn: false}, g.o); const two = opt.mode === 'two', me = opt.side, pawn = opt.pawn, s1 = me === 'w' ? 1 : -1, start = g ? g.start : pawn ? PAWNS : setup(opt.hand, two || me === 'w' ? 'b' : 'w'), c = new Chess(start); try { g?.mv.forEach(u => c.move(mv(u))) } catch {}
  let rev = null, memo = [], counted = !!g?.counted, shown = 0, told = '', safe = []; forget(); const o = {mode: opt.mode, lv: opt.lv, side: me, hand: opt.hand, pawn, coach: opt.coach}, over = () => { const f = c.fen(); if (memo[0] !== f) memo = [f, ending(c, pawn)]; return memo[1] }, all = () => ({o, start, mv: c.history({verbose: true}).map(uci)});
  let id = fresh({kind: 'match', view: two ? 'w' : me, own: s => !rev && !over() && (two || c.turn() === me) && c.get(s)?.color === c.turn(), to: s => [...new Set(c.moves({square: s, verbose: true}).map(m => m.to))], chk: () => rev ? null : kingIn(c), go, fen: () => c.fen(), snap: () => over() ? null : all()}); G.at = ['match']; G.last = lastOf(c);
  const again = () => { id = ++turnId; hush(); busy = false; sel = null; G.tapAny = G.aim = G.tips = null; idle(); V.noArrows(); G.last = lastOf(c); show(c); paint(); store(); next() }, moves = h('div', {id: 'moves', 'aria-label': '둔 수'}), graphBox = h('div', {class: 'graph', hidden: true}), opn = h('p', {class: 'opn'});
  const list = () => { const L = rev ? rev.all : c.history(), i0 = rev ? rev.i : L.length, nm = start === FIRST ? nameOf(L.slice(0, 16)) : ''; opn.textContent = nm; opn.hidden = !nm; if (!rev) taken(); moves.replaceChildren(...Array.from({length: Math.ceil(L.length / 2)}, (_, i) => h('span', {}, `${i + 1}. `, ...[2 * i, 2 * i + 1].filter(j => L[j]).map(j => h(j === i0 - 1 ? 'b' : 'span', {text: L[j] + ' '}))))); const b = moves.querySelector('b'); moves.scrollTop = b ? b.offsetTop - moves.clientHeight + b.offsetHeight + 4 : 0 };
  const taken = () => { const H = c.history({verbose: true}).filter(m => m.captured), V0 = {q: 9, r: 5, b: 3, n: 3, p: 1}, row = k => H.filter(m => m.color !== k).map(m => m.captured).sort((a, b) => V0[b] - V0[a]).map(t => V.sprite(t, k)).join(''), low = two ? 'w' : me; $('#head .cap').innerHTML = row(flip(low)); $('#opp .cap').innerHTML = row(low) };
  const acts = () => setActs(rev ? [['이전', () => goto(rev.i - 1)], ['다음', () => goto(rev.i + 1)], rev.bad?.length > 0 && ['실수 고치기', () => redo(rev.g, rev.bad, 0), 'go'], ['닫기', shut]] : over() ? [['무르기', undo], ['복기', review]] : [['무르기', undo], ['힌트', hint], ['복기', review]]);
  function status() {
    const e = over(); if (e) { turn(two ? e.w !== 'b' : e.w === me); return say(e.k === 'mate' ? '체크메이트!' : e.k === 'queen' ? '퀸이 됐어요!' : '비겼어요', e.w ? '' : WHY[e.k]) }
    const t = c.turn(), mine = t === (two ? 'w' : me); turn(mine); $('#opp b').textContent = two ? `검은색${mine ? '' : ' 차례'}` : mine ? `컴퓨터 ${opt.lv}단계` : '생각 중이에요'; say(two ? (mine ? '흰색 차례' : '흰색') : mine ? '내 차례' : '나', c.inCheck() && (mine || two) ? '체크! 킹을 지켜야 해요.' : '');
  }
  async function next() {
    const n = id, e = over(); G.aim = G.tips = null; status(); acts(); list(); paint(); if (e) return finale(e, n);
    if (!two && c.turn() !== me) { busy = true; const L = LV[opt.lv], t0 = performance.now(); let u; if (L.wild && Math.random() < L.wild) { const a = c.moves({verbose: true}); u = uci(a[Math.random() * a.length | 0]) } else u = (await think(c.fen(), L))?.best || simple(c.fen()); await new Promise(r => setTimeout(r, Math.max(0, 500 - performance.now() + t0))); if (!live(n)) return; await play(mv(u)); if (!live(n)) return; busy = false; next() } else if (!two) { const f = c.fen(); if (pawn) nearly(null, f); judge(f, opt.tips ? 3 : 1).then(r => { if (!live(n) || !r) return; if (opt.tips) advise(r, f); if (!pawn) nearly(r, f) }) }
  }
  // 좋은 수를 셋까지 보여준다. 첫째보다 많이 나쁜 수와, 체크메이트가 보일 때 그것을 놓치는 수는 뺀다(따라 두었는데 위험하다고 하면 안 되니까)
  function advise(r, f) {
    if (rev || busy || c.fen() !== f || c.turn() !== me) return; const b = r.top[0].cp, L = r.top.filter(t => b > 9000 ? t.cp > 9000 : b - t.cp < 200 || t.cp >= 500).map(t => t.u); if (pawn) { const q = c.moves({verbose: true}).find(m => m.promotion === 'q'); if (q) L.unshift(uci(q)) }
    const U = L.filter((u, i) => L.findIndex(x => x.slice(0, 4) === u.slice(0, 4)) === i).slice(0, 3); if (!U.length) return; G.tips = U.map((u, i) => [u, i]); safe = [f, U]; if (!$('#sub').textContent) sub(U.length > 1 ? `${U.length > 2 ? '1, 2, 3' : '1, 2'} 가운데 골라보세요.` : '초록 화살표가 좋은 수예요.'); paint();
  }
  // 1~3단계에서 실수 알림이 켜져 있으면, 이길 기회가 왔을 때 알려준다. 잠시 기다려도 못 찾으면 손가락이 보여준다
  function nearly(r, f) {
    if (rev || busy || !o.coach || o.lv > 3 || c.fen() !== f || c.turn() !== me) return; let u = null, t = '', aim = null;
    if (pawn) { const m = c.moves({verbose: true}).find(m => m.promotion === 'q'); if (m) { u = uci(m); t = '지금 퀸이 될 수 있어요!'; aim = [m.to] } }
    else if (r.mate > 0 && r.mate <= 3) { u = r.best; t = r.mate === 1 ? '지금 체크메이트할 수 있어요!' : '곧 체크메이트할 수 있어요.'; aim = [scan(c).find(x => x[1] === 'k' && x[2] !== me)[0]] }
    if (!u) { told = ''; return } G.aim = aim; sub(t); paint(); if (told !== t || r?.mate === 1 || pawn) talk(t); told = t; const arm = () => idle(() => [u.slice(0, 2), u.slice(2, 4)], r && r.mate > 1 ? 6000 : 9000); G.poke = () => { if (!busy) arm() }; arm();
  }
  async function play(m, dragged) { const r = c.move(m); G.last = [r.from, r.to]; G.aim = G.poke = G.tips = null; idle(); V.noArrows(); V.clearMarks(); list(); store(); await step(r, dragged); if (id === turnId) { if (c.inCheck() && !c.isCheckmate()) { bell(); talk('체크!') } paint() } return r }
  async function go(a, b, dragged) {
    const n = id, before = c.fen(); busy = true; let p; if (c.moves({square: a, verbose: true}).some(m => m.to === b && m.promotion)) p = pawn ? 'q' : await askPromo(); const r = await play({from: a, to: b, promotion: p}, dragged); if (!live(n)) return; const e = over();
    if (!two && opt.coach && !e?.w && await engine()) { const A = await judge(before), B = e ? {w: 0} : await judge(c.fen()); if (!live(n)) return; if (A && B && A.best !== uci(r) && (e || safe[0] !== before || !safe[1].includes(uci(r)))) { const was = A.w * s1, now = B.w * s1; if (e ? was >= 250 : was - now >= 250 && now < 500 && was > -900) return e ? warnDraw(e) : warn(B, A) } }
    busy = false; next();
  }
  const twice = () => setActs([['그대로 두기', () => { busy = false; V.noArrows(); next() }], ['다시 두기', () => { c.undo(); again() }, 'go']]);
  function warn(B, A) {
    const t = threat(c.fen(), B, '상대'), u = t ? B.best : A.best; V.arrow(u.slice(0, 2), u.slice(2, 4), t ? '#a5301c' : undefined); talk('잠깐, 이 수는 위험해요.'); say('잠깐, 이 수는 위험해요', t || '당장 잡히지는 않지만 형세가 많이 나빠져요. 초록 화살표가 더 좋아요.'); twice();
  }
  // 이기고 있는데 비기게 되는 수: 왜 비기는지 보여주고 되묻는다
  function warnDraw(e) { oops(); if (e.k === 'stale') V.mark('sq', 'aim', scan(c).find(x => x[1] === 'k' && x[2] !== me)[0]); talk('잠깐, 이렇게 두면 비겨요.'); say('잠깐, 이렇게 두면 비겨요', e.k === 'stale' ? '상대가 둘 곳이 없는데 체크가 아니에요.' : WHY[e.k]); twice() }
  // 판이 끝나는 순간: 체크메이트면 킹이 불타고, 조금 본 뒤에는 화면을 눌러 넘길 수 있다
  function finale(e, n) {
    store(); const go = () => { if (!live(n) || rev || shown === n) return; shown = n; G.tapAny = null; result(e) }, win = e.w && (two || e.w === me), mate = e.k === 'mate'; e.w ? win ? good() : oops() : S.even(); if (mate) talk('체크메이트!');
    wait(mate ? 1900 : 900).then(() => { if (live(n) && !rev) G.tapAny = go }); (mate ? Promise.all([V.burn(kingIn(c)), wait(1900)]) : wait(1500)).then(() => wait(mate ? 450 : 200)).then(go);
  }
  /* 결과: 이김, 짐, 비김이 서로 다른 화면 */
  function result(e, quiet) {
    const win = !!e.w && (two || e.w === me), kind = !e.w ? 'draw' : win ? 'win' : 'lose', K = pawn ? 'p' : o.lv; let first = false; if (!counted) { counted = true; if (two) { if (e.w) duo[e.w]++ } else if (win) { first = !won[K]; won[K] = (won[K] || 0) + 1 } store() }
    const T = kind === 'draw' ? ['비겼어요', WHY[e.k]] : kind === 'lose' ? ['이번엔 졌어요', '한 번 더 해볼까요?'] : [two ? `${CO[e.w]} 승리!` : '이겼어요!', e.k === 'mate' ? '체크메이트!' : '먼저 퀸을 만들었어요!'], man = (cl, n) => h('img', {class: cl, src: n + '.svg', alt: ''}), hero = e.k === 'queen' ? 'q' : 'k', foe = e.k === 'queen' ? 'p' : 'k';
    const row = two ? h('div', {class: 'plaque score'}, im('wk'), h('b', {class: 'd', text: `${duo.w} : ${duo.b}`}), im('bk')) : kind === 'win' && h('div', {class: 'plaque', 'aria-label': pawn ? '폰 싸움 별을 받았어요' : `별 ${Object.keys(won).filter(k => k !== 'p').length}개`}, pawn ? h('i', {class: 'got' + (first ? ' new' : '')}, vim('star'), im('wp')) : LV.slice(1).map((_, i) => h('i', {class: (won[i + 1] ? 'got' : '') + (first && i + 1 === o.lv ? ' new' : '')}, won[i + 1] && vim('star'), h('b', {text: String(i + 1)}))));
    const replay = x => () => { Object.assign(opt, o, x); match() }, B = (t, f, k) => key('', f, svgi(k), h('span', {text: t})), big = (t, f, k) => key('g', f, svgi(k), disp(t)), A = [kind === 'win' && !two && pawn ? big('모든 말로 두기', replay({pawn: false}), 'play') : kind === 'win' && !two && o.lv < 10 ? big('다음 단계', replay({lv: o.lv + 1}), 'next') : big('다시 두기', replay({}), 'again')];
    if (kind === 'win' && !two && (pawn || o.lv < 10)) A.push(B('다시 두기', replay({}), 'again')); if (kind === 'lose' && o.lv > 1) A.push(B('쉬운 단계', replay({lv: o.lv - 1}), 'back')); A.push(B('복기', review, 'rev'), B('처음', home, 'home'));
    $('#win').className = kind; $('#win').replaceChildren(h('div', {class: 'top'}, h('h1', {class: 'd', text: T[0]}), h('p', {class: 'd', text: T[1]}), row), h('div', {class: 'stage'}, h('div', {class: 'rank'}), kind === 'draw' ? [man('l', 'wk'), man('r', 'bk')] : kind === 'lose' ? [man('far', e.w + hero), man('down', me + foe)] : [man('b', flip(e.w) + foe), man('w', e.w + hero)]), h('div', {class: `after n${A.length}`}, A)); V.look(G.view, 'win');
    if (!quiet) { talk(kind === 'draw' ? `비겼어요. ${WHY[e.k]}` : kind === 'lose' ? '이번엔 졌어요. 한 번 더 해볼까요?' : two ? `${josa(CO[e.w], '이', '가')} 이겼어요!` : first ? '이겼어요! 별을 받았어요.' : '이겼어요!'); if (first) setTimeout(() => { if (document.body.dataset.v === 'win') S.chime([784, 988, 1175, 1568], .08, .13) }, 650) }
  }
  function undo() { if (!c.history().length) return; V.rush(); c.undo(); if (!two && c.turn() !== me && c.history().length) c.undo(); again() }
  async function hint() { if (busy || over() || (!two && c.turn() !== me)) return; const n = id, f = c.fen(), pm = pawn && c.moves({verbose: true}).find(m => m.promotion === 'q'); idle(); sub('좋은 수를 찾고 있어요.'); const r = pm ? {best: uci(pm)} : await judge(f); if (!live(n) || c.fen() !== f || rev) return; const u = r?.best || simple(f), p = c.get(u.slice(0, 2)); G.tips = null; paint(); V.noArrows(); V.arrow(u.slice(0, 2), u.slice(2, 4)); sub(`${josa(NAME[p.type], '을', '를')} ${u.slice(2, 4)} 칸으로 옮겨보세요.`); talk('초록 화살표를 보세요.') }
  /* 복기: 한 수씩 되짚고, 내 큰 실수 셋을 골라 다시 두어본다 */
  const pc = w => 50 - 50 * (2 / (1 + Math.exp(-.004 * w)) - 1), slip = i => { const a = rev.w[i - 1], b = rev.w[i]; return a && b ? (pc(b.w) - pc(a.w)) * (rev.f[i - 1].split(' ')[1] === 'w' ? 1 : -1) : 0 };
  async function review() {
    const H = c.history({verbose: true}); if (!H.length || rev || busy) return; id = ++turnId; hush(); const n = id; idle(); G.tapAny = G.aim = G.poke = G.tips = null; V.look(G.view, 'play'); turn(true); $('#list').hidden = $('#opp').hidden = true; $('#place').hidden = false; $('#place').textContent = '복기';
    rev = {all: H.map(m => m.san), v: H, mv: H.map(uci), f: [start, ...H.map(m => m.after)], i: H.length, w: [], g: {...all(), counted}}; graphBox.hidden = false; goto(H.length); const last = over(); for (let i = 0; i < rev.f.length; i++) { const x = new Chess(rev.f[i]), r = i === rev.f.length - 1 && last ? {w: last.w ? last.w === 'w' ? 1e4 : -1e4 : 0} : x.isGameOver() ? {w: 0} : await judge(rev.f[i]); if (!live(n) || !rev) return; if (!r) return sub('이 기기에서는 형세 분석을 쓸 수 없어요.'); rev.w[i] = r; graph(); if (i === rev.i || i === rev.i - 1) tell() }
    rev.bad = rev.v.map((m, j) => [j + 1, slip(j + 1), m]).filter(([i, d, m]) => d > (i > 10 ? 12 : 20) && rev.w[i - 1].best && rev.w[i - 1].best !== rev.mv[i - 1] && (two || m.color === me)).sort((a, b) => b[1] - a[1]).slice(0, 3).sort((a, b) => a[0] - b[0]).map(([i, d, m]) => ({f: rev.f[i - 1], m, no: Math.ceil(i / 2), best: rev.w[i - 1].best, w: rev.w[i - 1].w, last: i > 1 ? [rev.v[i - 2].from, rev.v[i - 2].to] : null, why: threat(rev.f[i], rev.w[i], CO[flip(m.color)], '있었어요')})); acts(); if (rev.i === rev.f.length - 1) tell();
  }
  function graph() { if (!rev.w.length) return; const n = Math.max(1, rev.f.length - 1), p = rev.w.map((r, i) => `${(i / n * 100).toFixed(2)},${pc(r.w).toFixed(1)}`), v = (x, col, w) => `<path d="M${x} 0V100" stroke="${col}" stroke-width="${w}" vector-effect="non-scaling-stroke"/>`; graphBox.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="형세 그래프. 흰 부분이 클수록 흰색이 유리"><path d="M0,100 L${p.join(' L')} L${(rev.w.length - 1) / n * 100},100Z" fill="#fff4dc"/><path d="M0 50H100" stroke="#a8752a" vector-effect="non-scaling-stroke"/>${rev.w.map((r, i) => i && slip(i) > 16 ? v(i / n * 100, '#a5301c', 3) : '').join('')}${v(rev.i / n * 100, '#dcae55', 2)}</svg>` }
  graphBox.onpointerdown = graphBox.onpointermove = e => { if (!rev || (e.type === 'pointermove' && !e.buttons)) return; const r = graphBox.getBoundingClientRect(); goto(Math.round((e.clientX - r.left) / r.width * (rev.f.length - 1))) };
  function goto(i) { if (!rev) return; i = Math.max(0, Math.min(rev.f.length - 1, i)); rev.i = i; const x = new Chess(start); for (const u of rev.mv.slice(0, i)) x.move(mv(u)); show(x); G.last = lastOf(x); paint(); list(); acts(); graph(); tell() }
  function tell() {
    const i = rev.i, r = rev.w[i - 1]; V.noArrows(); if (!i) return say('첫 모양', '다음을 눌러 한 수씩 따라가 보세요.'); const col = rev.f[i - 1].split(' ')[1], T = `${Math.ceil(i / 2)}수 ${CO[col]}: ${word(rev.v[i - 1])}`; if (!r || !rev.w[i]) return say(T, `분석하고 있어요 (${rev.w.length}/${rev.f.length}).`); const d = slip(i);
    if (r.best && d > (i > 10 ? 8 : 16) && r.best !== rev.mv[i - 1]) { V.arrow(r.best.slice(0, 2), r.best.slice(2, 4)); const w = threat(rev.f[i], rev.w[i], CO[flip(col)]); say(T, `${d > 16 ? '큰 실수예요.' : '조금 아쉬운 수예요.'} ${w || '초록 화살표가 더 좋았어요.'}`) } else say(T, r.best === rev.mv[i - 1] ? '엔진이 고른 가장 좋은 수와 같아요.' : '괜찮은 수예요.')
  }
  function shut() { rev = null; id = ++turnId; hush(); $('#list').hidden = $('#opp').hidden = false; $('#place').hidden = true; graphBox.hidden = true; const e = over(); if (e) { G.last = lastOf(c); show(c); paint(); status(); acts(); list(); return result(e, true) } again() }
  panel({cls: 'match', back: home, body: graphBox, who: (two ? 'w' : me) + 'k'}); $('#opp .av').innerHTML = V.sprite('k', two || me === 'w' ? 'b' : 'w'); $('#list').onclick = act(() => { card('둔 수', opn, moves); list() }); V.setStars([]); V.look(G.view, 'play'); show(c); store(); engine();
  if (look) { status(); acts(); list(); return review() } if (pawn && !c.history().length) { tell0() } next();
  function tell0() { talk('폰 싸움이에요. 먼저 퀸을 만들면 이겨요.') }
}
// 내 실수 다시 두기: 실수한 자리로 돌아가 더 좋은 수를 찾는다
function redo(g, L, k) {
  const p = L[k]; let c = new Chess(p.f), slipN = 0; const me = c.turn(), s = me === 'w' ? 1 : -1, back = () => match(g, true), id = fresh({kind: 'redo', view: g.o.mode === 'two' ? 'w' : g.o.side, own: q => c.get(q)?.color === me && c.turn() === me, to: q => [...new Set(c.moves({square: q, verbose: true}).map(m => m.to))], chk: () => kingIn(c), last: p.last, go, fen: () => c.fen(), help: () => [p.best.slice(0, 2), p.best.slice(2, 4), p.best[4]]});
  V.setStars([]); V.look(G.view, 'play'); panel({top: '내 실수', back, who: me + 'k'}); setPips(L.length, k); const first = `${p.no}수에 ${josa(word(p.m), '을', '를')} 두었어요. 더 좋은 수를 찾아보세요.`;
  const ask = v => { c = new Chess(p.f); G.last = p.last; G.tapAny = null; busy = false; sel = null; V.noArrows(); show(c); paint(); say('다시 두어보세요', first); if (v) talk('여기서 더 좋은 수를 찾아보세요.'); setActs([['힌트', () => { if (busy) return; V.noArrows(); V.arrow(p.best.slice(0, 2), p.best.slice(2, 4)); sub('초록 화살표를 따라 두어보세요.') }], ['건너뛰기', next]]) };
  const next = () => k + 1 < L.length ? redo(g, L, k + 1) : back();
  async function go(a, b, dragged) {
    busy = true; V.noArrows(); let q; if (c.moves({square: a, verbose: true}).some(m => m.to === b && m.promotion)) q = await askPromo(); const m = c.move({from: a, to: b, promotion: q}); G.last = [a, b]; V.clearMarks(); await step(m, dragged); if (!live(id)) return; paint(); const u = uci(m), B = u === p.best || c.isCheckmate() ? null : c.isGameOver() ? {w: 0} : await judge(c.fen()); if (!live(id)) return; busy = false;
    if (!B || (p.w - B.w) * s <= 70) { G.own = null; good(); setPips(L.length, k + 1); say(cheer(), u === p.best || !B ? `이 수가 더 좋아요. ${p.why ? `아까는 ${p.why}` : ''}`.trim() : '이 수도 좋아요.'); talk('좋아요! 이 수가 더 좋아요.'); return setActs(k + 1 < L.length ? [['다음', next, 'go']] : [['처음', home], ['복기', back], ['새로 한 판', () => { Object.assign(opt, g.o); match() }, 'go']]) }
    oops(); slipN++; const t = threat(c.fen(), B, '상대'); if (B.best) V.arrow(B.best.slice(0, 2), B.best.slice(2, 4), '#a5301c'); read('다른 수를 찾아봐요', ''); sub(`${t || '아까처럼 형세가 나빠져요.'} ${slipN > 1 ? '힌트를 눌러도 좋아요.' : ''}`.trim()); G.tapAny = () => ask(); setActs([['다시 해보기', () => ask(), 'go']]);
  }
  ask(true); engine();
}

/* ---------- 시작 ---------- */
$('#back').innerHTML = ico('back'); $('#gear').innerHTML = ico('gear'); $('#hear').innerHTML = ico('say'); $('#list').innerHTML = ico('list'); drawHome(); $('#gear').onclick = () => { S.wake(); S.tap(); settings() }; $('#hear').onclick = () => { S.wake(); S.again() };
// 보던 곳을 다시 연다
function goAt(a) {
  const t = a && PLAN.flatMap(c => c.t).find(t => t.id === a[1]), O = a?.[0] === 'open' && OPEN.find(o => o.id === a[1]); if (a?.[0] === 'learn') learn(a[1]); else if (O) opening(O); else if (t) a[0] === 'task' ? task(t, a[2]) : topic(t); else return false; return true;
}
async function boot(d) {
  try {
    V.init(bd); const im = ['board.svg', 'star.svg', 'cut.svg', 'hand.svg', 'king-split.svg', 'rays-title.svg', 'wood-walnut.svg', 'wood-maple.svg', 'wn.svg', 'bn.svg', ...'prnbqk'.split('').flatMap(t => [`w${t}.webp`, `b${t}.webp`])]; await Promise.race([Promise.all(im.map(u => { const m = new Image(); m.src = u; return m.decode().catch(() => {}) })), wait(6000)]); $('#load').hidden = true;
    if (d?.game) match(d.game); else if (!goAt(d?.at)) home(); S.loadVoice(); engine();
  } catch (e) { console.error(e); $('#lt').textContent = '체스판을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고쳐주세요.' }
}
try { window.claude?.hot?.snapshot?.(() => G.kind === 'match' ? {game: G.snap()} : {at: G.at}) } catch {}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
if (/^(localhost|127)/.test(location.hostname)) window.dbg = {V, S, get G() { return G }, get busy() { return busy }, get sel() { return sel }, get opt() { return opt }, fen: () => G.fen?.(), home, learn, learnList: () => learnList(), planList: k => planList(k), matchSetup, mix, pawnWar, redo, seat, store, task, topic, opening, match, settings, LEARN, PLAN, OPEN, R, judge, Chess, seats, duo, get done() { return done }, get won() { return won }, get miss() { return miss }, get who() { return who }, get saved() { return saved }};
