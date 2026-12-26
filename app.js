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

/* ---------- 저장 ---------- */
const KEY = 'chess2d-1', get = k => { try { return JSON.parse(localStorage.getItem(k) || 'null') || {} } catch { return {} } };
let opt = {mode: 'cpu', lv: 2, side: 'w', hand: '', coach: true, snd: true, talk: true, cine: 'on', path: true}, done = {l: [], s: [], o: []}, saved = null;
{ const d = get(KEY), a = get('chess3d-1'), b = get('chesskid-1'); if (d.opt) { Object.assign(opt, d.opt); Object.assign(done, d.done); saved = d.game || null } else { done.l = a.done?.l || []; done.s = [...new Set([...(a.done?.s || []), ...(b.book || [])])]; if (a.opt) for (const k of ['mode', 'lv', 'side', 'hand', 'coach']) if (a.opt[k] != null) opt[k] = a.opt[k]; saved = a.game || b.old || null; if (saved && !saved.o) saved = null } }
// 8단계이던 때 고른 난이도를 10단계에 맞춘다
if (!opt.ten) { const up = v => [0, 1, 2, 4, 5, 6, 7, 9, 10][v] || 2; opt.lv = up(opt.lv); if (saved?.o) saved.o.lv = up(saved.o.lv); opt.ten = true }
const store = () => { try { localStorage.setItem(KEY, JSON.stringify({opt, done, game: G.kind === 'match' ? G.snap() : saved})) } catch {} };
const tick = (k, id) => { if (!done[k].includes(id)) { done[k].push(id); store() } };

/* ---------- 소리 ---------- */
const sound = () => { S.conf.fx = opt.snd; S.conf.talk = opt.talk; V.conf.cine = opt.cine }, bell = () => S.pluck(6), good = () => S.hooray(), oops = () => S.oops(); sound();
const CHEER = ['잘했어요!', '맞았어요!', '멋져요!', '바로 그거예요!']; let cheers = 0; const cheer = () => CHEER[cheers++ % CHEER.length];

/* ---------- 화면 조각 ---------- */
const I = {play: '<path d="M12 6v18h30z"/><path class="f" d="M12 24v18l30-18z"/>', back: '<path d="M23 7 5 24h18z"/><path class="f" d="M23 41 5 24h18z"/><path d="M23 18h20v6H23z"/><path class="f" d="M23 24h20v6H23z"/>', undo: '<path d="M20 5v28L4 19z"/><path class="l f" d="M18 19h12a10 10 0 0 1 0 20H12"/>', hint: '<path d="M24 4C14 4 9 11 9 18c0 7 7 9 7 16h8z"/><path class="f" d="M24 4c10 0 15 7 15 14 0 7-7 9-7 16h-8z"/><path d="M16 37h16v6l-4 3h-8l-4-3z"/>', rev: '<path d="M23 8v32L5 24z"/><path class="f" d="M43 8v32L25 24z"/>', list: '<path d="M6 8h9v8H6zM6 20h9v8H6zM6 32h9v8H6z"/><path class="f" d="M19 8h23v8H19zM19 20h23v8H19zM19 32h23v8H19z"/>', home: '<path d="M24 5 3 24h7v18h10V30h4z"/><path class="f" d="m24 5 21 19h-7v18H28V30h-4z"/>', again: '<path class="l" d="M38 27a14 14 0 1 1-5-14"/><path class="f" d="M41 3v18H23z"/>', pad: '<path fill-rule="evenodd" d="M4 8h40v26H4zm5 5v16h30V13z"/><path class="f" d="M9 13h30v16H9z"/><path d="M16 37h16l3 6H13z"/>', gear: '<path fill-rule="evenodd" d="M38.6 20.5L44.7 20.7L44.7 27.3L38.6 27.5L36.8 31.8L41.0 36.3L36.3 41.0L31.8 36.8L27.5 38.6L27.3 44.7L20.7 44.7L20.5 38.6L16.2 36.8L11.7 41.0L7.0 36.3L11.2 31.8L9.4 27.5L3.3 27.3L3.3 20.7L9.4 20.5L11.2 16.2L7.0 11.7L11.7 7.0L16.2 11.2L20.5 9.4L20.7 3.3L27.3 3.3L27.5 9.4L31.8 11.2L36.3 7.0L41.0 11.7L36.8 16.2ZM24 17a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/><path class="f" d=""/>', say: '<path d="M5 17h9L26 7v34L14 31H5z"/><path class="l f" d="M32 16a11 11 0 0 1 0 16M37 9a20 20 0 0 1 0 30"/>', next: '<path class="f" d="M5 8v32l18-16z"/><path d="M25 8v32l18-16z"/>', eye: '<path fill-rule="evenodd" d="M2 24C8 14 16 9 24 9s16 5 22 15c-6 10-14 15-22 15S8 34 2 24zm22-9a9 9 0 1 0 0 18 9 9 0 0 0 0-18z"/><circle class="f" cx="24" cy="24" r="5"/>', ok: '<path class="l" d="M8 25l11 11L40 12"/>', x: '<path class="l" d="M10 10l28 28M38 10L10 38"/>', hand: '<path d="M18 4c3 0 5 2 5 5v14l4 1v20H18L8 30c-2-4 1-7 5-5z"/><path class="f" d="M27 24l11 3c2 1 3 2 3 5l-2 12H27z"/>'}, ico = k => `<svg class="i" viewBox="0 0 48 48" aria-hidden="true">${I[k]}</svg>`;
function h(tag, a = {}, ...kids) { const e = document.createElement(tag); for (const [k, v] of Object.entries(a)) if (v != null && v !== false) k === 'on' ? e.onclick = v : k === 'text' ? e.textContent = v : k === 'html' ? e.innerHTML = v : e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat(Infinity).filter(x => x != null && x !== false)); return e }
// 나무 단추: 그림이 먼저, 짧은 말이 다음. go는 화면마다 하나뿐인 놋쇠 단추
const KEYS = {무르기: 'undo', 되돌리기: 'undo', 힌트: 'hint', 복기: 'rev', 이전: 'rev', 다음: 'next', 건너뛰기: 'next', '한 번 더': 'again', '다시 보기': 'again', '다시 해보기': 'again', '다시 두기': 'again', 처음부터: 'again', '직접 두기': 'hand', '이어서 대국': 'play', '문제 풀기': 'play', 닫기: 'x', 처음: 'home', 목록: 'list', '그대로 두기': 'ok', '지키는 칸 보기': 'eye', '지키는 칸 숨기기': 'eye', '다음 오프닝': 'next', '전략 배우기': 'next'};
const act = f => () => { S.wake(); S.tap(); f() }, key = (c, f, ...x) => h('button', {type: 'button', class: 'key ' + (c || ''), on: act(f)}, ...x), svgi = k => h('span', {class: 'ic', html: ico(k)}), im = n => h('img', {src: n + '.webp', alt: '', draggable: 'false'}), vim = n => h('img', {src: n + '.svg', alt: '', draggable: 'false'}), disp = t => h('span', {class: 'd', text: t});
const btn = (t, f, c) => { const k = KEYS[t] || (t.startsWith('다음') ? 'next' : ''); return key(c === 'go' ? 'g' : c, f, k && svgi(k), h('span', {text: t})) }, pic = (t, c) => h('span', {class: 'pc', html: V.sprite(t, c)});
const sub = b => { $('#sub').textContent = b; $('#head').classList.toggle('long', !!b) }, say = (a, b = '') => { $('#stat').textContent = a; sub(b) };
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
let G = {kind: 'home'}, busy = false, sel = null, turnId = 0, cur = null, idleT = 0;
const fresh = g => { turnId++; hush(); clearTimeout(idleT); S.quiet(); busy = false; sel = null; cur = null; V.rush(); V.noArrows(); setPips(0, 0); $('#card').hidden = true; G = g; return turnId };
const live = id => id === turnId, wait = ms => new Promise(r => setTimeout(r, ms));
// 손을 멈추고 있으면 손가락이 나와 한 번 보여준다(튜토리얼의 첫 단계들)
const idle = (f, ms = 7000) => { clearTimeout(idleT); V.hideHand(); if (!f) return; const id = turnId; idleT = setTimeout(() => { if (live(id) && !busy) { const r = f(); if (r) V.point(...r) } }, ms) };
function paint() {
  V.clearMarks(); if (G.last) for (const s of G.last) V.mark('sq', 'last', s); for (const s of G.red?.() || []) V.mark('sq', 'red', s); for (const s of G.aim || []) V.mark('sq', 'aim', s); const k = G.chk?.(); if (k) V.mark('sq', 'chk', k);
  if (sel) { V.mark('sq', 'sel', sel); if (!G.quiz) { const T = new Set(G.to(sel)); if (V.men[sel]?.userData.type === 'n' && (opt.path || G.kind === 'learn')) for (const t of T) V.lpath(sel, t); for (const t of T) V.mark('sq', V.men[t] ? 'eat' : 'dot', t) } } if (cur) V.mark('sq', 'cur', cur);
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
  $('#home').replaceChildren(art, h('div', {class: 'shelf'}, h('nav', {class: 'menu', 'aria-label': '메뉴'}, key('m p', matchSetup, svgi('play'), disp('대국하기')), key('s', () => learnList(), vim('wn'), h('span', {text: '말 배우기'})), key('s', () => planList(), h('span', {class: 'ic', html: frag}), h('span', {text: '전략 배우기'})))), h('button', {type: 'button', class: 'key r set', 'aria-label': '설정', html: ico('gear'), on: act(settings)}));
}
function home() { if (G.kind === 'match') saved = G.snap(); fresh({kind: 'home'}); say(''); panel({}); V.lay([]); V.look('w', 'home') }
// 인터넷 없이 쓸 준비가 끝났는지 설정 화면에 알려준다
const offline = async () => { const e = () => $('#off'), sw = navigator.serviceWorker; if (!e()) return; if (!sw) { e().textContent = '이 브라우저에는 게임을 저장할 수 없어서 인터넷이 필요해요.'; return } e().textContent = '게임을 기기에 저장하고 있어요. 잠시만 켜 두세요.'; try { await sw.ready; if (e()) e().textContent = '게임이 기기에 저장됐어요. 인터넷 없이도 쓸 수 있어요.' } catch {} };
function settings() {
  setTimeout(offline);
  fresh({kind: 'set'}); page('설정', home, h('div', {class: 'wrap narrow'}, seg('읽어주기', [[true, '켜기'], [false, '끄기']], () => opt.talk, v => { opt.talk = v; sound(); store(); if (v) talk('잘했어요!') }), seg('효과음', [[true, '켜기'], [false, '끄기']], () => opt.snd, v => { opt.snd = v; sound(); store(); S.tock() }), seg('말을 잡는 장면', [['on', '크게'], ['quick', '짧게'], ['off', '없이']], () => opt.cine, v => { opt.cine = v; sound(); store() }), seg('나이트 길 보여주기', [[true, '켜기'], [false, '끄기']], () => opt.path, v => { opt.path = v; store() }),
    h('p', {class: 'lab', id: 'off'}), h('p', {class: 'credit'}, '말과 판은 이 게임을 위해 새로 그렸어요. 목소리: ', h('a', {href: 'https://github.com/supertone-inc/supertonic', text: 'Supertonic'}), '으로 만든 소리. 엔진: ', h('a', {href: 'https://github.com/niklasf/stockfish.js', text: 'Stockfish.js'}), ' (GPL v3). 전술과 전략 문제: ', h('a', {href: 'https://database.lichess.org/', text: 'Lichess'}), ' 공개 자료(CC0). 규칙: chess.js.')));
  document.body.className = 'set';
}

/* ---------- 말 움직임 배우기 ---------- */
const ofPiece = c => LEARN.map((L, i) => [L, i]).filter(([L]) => L.c === c);
const DOTS = {r: [2, 1, [[0, 1], [1, 1], [3, 1], [4, 1], [2, 0], [2, 2]]], b: [2, 1, [[1, 0], [3, 0], [1, 2], [3, 2]]], q: [2, 1, [[0, 1], [1, 1], [3, 1], [4, 1], [2, 0], [2, 2], [1, 0], [3, 0], [1, 2], [3, 2]]], k: [2, 1, [[1, 1], [3, 1], [2, 0], [2, 2], [1, 0], [3, 0], [1, 2], [3, 2]]], n: [2, 2, [[3, 0], [1, 0], [4, 1], [0, 1]]], p: [2, 2, [[2, 1], [2, 0]]], s: [1, 2, [[3, 2]]]};
function scene(c) {
  const [x, y, D] = DOTS[c], man = (n, x, y) => h('span', {class: 'x', style: `left:calc(var(--s)*${x});bottom:calc(var(--s)*${2 - y})`}, vim(n)), L = 'M2.5 1.42V.5H3.1', dash = (a, w) => `<path d="${L}" fill="none" stroke="${a}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray=".001 .24"/>`;
  return h('div', {class: 'hero'}, h('img', {class: 'bd', src: 'board-plain.svg', alt: ''}), man(c === 's' ? 'wk' : 'w' + c, x, y), c === 's' && man('wr', 4, y), h('span', {class: 'pts', html: `<svg viewBox="0 0 5 3" aria-hidden="true">${c === 'n' ? dash('#fff4dc', .15) + dash('#1f5341', .09) : ''}${D.map(([a, b], i) => `<circle cx="${a + .5}" cy="${b + .5}" r="${c === 'n' && !i ? .2 : .14}" fill="#1f5341" stroke="#fff4dc" stroke-width=".035"/>`).join('')}</svg>`}));
}
let shown = null;
function learnList(c = shown) {
  fresh({kind: 'list'}); const nx = LEARN.find(L => !done.l.includes(L.id)); shown = c ||= nx?.c || 'r'; const A = ofPiece(c), first = A.find(([L]) => !done.l.includes(L.id)) || A[0], face = c === 's' ? 'wk' : 'w' + c;
  const tab = ([k, P]) => { const B = ofPiece(k), n = B.filter(([L]) => done.l.includes(L.id)).length; return h('button', {type: 'button', class: 'key' + (k === c ? ' on' : ''), 'aria-label': `${P.n}, ${B.length}단계 가운데 ${n}단계 끝냈어요`, on: act(() => learnList(k))}, k === 's' ? h('span', {class: 'duo'}, im('wk'), im('wr')) : im('w' + k), h('span', {text: k === 's' ? '규칙' : P.n}), h('span', {class: 'pbar'}, h('i', {style: `width:${n / B.length * 100}%`}))) };
  page('말 배우기', home, h('div', {class: 'lesson'}, scene(c), h('div', {class: 'pickup'}, h('div', {class: 'name'}, h('div', {}, h('b', {class: 'd', text: c === 's' ? '체크와 규칙' : PIECES[c].n}), h('span', {text: PIECES[c].v})), key('g', () => learn(first[1]), svgi('play'), disp('시작'))), h('div', {class: 'track', style: `--n:${A.length}`}, A.map(([L, i], j) => { const ok = done.l.includes(L.id), now = L === first[0]; return h('button', {type: 'button', class: now ? 'nowp' : '', 'aria-label': `${j + 1}단계, ${L.t}${ok ? ', 끝냈어요' : ''}`, on: act(() => learn(i))}, now ? im(face) : ok ? h('img', {class: 'star', src: 'star.svg', alt: ''}) : String(j + 1)) }))), h('div', {class: 'tray'}, Object.entries(PIECES).map(tab))));
}
const nextLearn = i => i + 1 < LEARN.length ? [LEARN[i + 1].c === LEARN[i].c ? '다음' : `다음: ${PIECES[LEARN[i + 1].c].n}`, () => learn(i + 1), 'go'] : ['전략 배우기', () => planList(), 'go'];
function learn(i) {
  const L = LEARN[i], P = PIECES[L.c]; V.look('w', 'play'); V.setStars([]); const top = `${P.n} ${LEARN.filter(x => x.c === L.c).indexOf(L) + 1} / ${LEARN.filter(x => x.c === L.c).length}`; if (L.k) return ({see, pick: quiz, foot, ring, rule})[L.k](i, L, top);
  let u = R.start(L), log = [], n = 0, seeRed = !!L.g; const id = fresh({kind: 'learn', keep: true, view: 'w', at: ['learn', i], own: s => u.he.some(x => R.name(x[0]) === s), to: s => { const g = L.c === 'k' ? c => !R.move(u, R.num(s), c).hit : () => true; return R.reach(u, R.num(s)).filter(g).map(R.name) }, red: () => seeRed ? [...R.guards(u).keys()].map(R.name) : [], go, help: () => { const m = R.solve(u, L.goal); return m && [R.name(m[0]), R.name(m[1])] }});
  const one = () => { if (u.he.length === 1) sel = R.name(u.he[0][0]) }, put = () => { V.lay([...u.he.map(([s, t]) => [R.name(s), t, 'w']), ...u.en.map(([s, t]) => [R.name(s), t, 'b']), ...[...u.bl].map(s => [R.name(s), 'p', 'w'])]); V.setStars(u.st.map(R.name)); one(); paint() };
  const count = () => sub(`${L.d} ${n ? `${n}번 움직였어요.` : ''}`.trim());
  const acts = () => setActs([['되돌리기', () => { if (busy || !log.length) return; [u, n] = log.pop(); G.last = null; V.noArrows(); put(); count() }], ['힌트', () => { if (busy) return; const m = R.solve(u, L.goal); V.noArrows(); if (m) V.arrow(R.name(m[0]), R.name(m[1])); else read('이 길로는 못 끝내요', '되돌리기를 눌러보세요.') }], u.en.length && L.c !== 'k' && [seeRed ? '지키는 칸 숨기기' : '지키는 칸 보기', () => { seeRed = !seeRed; acts(); paint() }]]);
  async function go(a, b, dragged) {
    busy = true; idle(); V.noArrows(); const A = R.num(a), B = R.num(b), e = u.en.find(x => x[0] === B), w = R.move(u, A, B), old = u, was = u.he.find(x => x[0] === A)[1]; V.clearMarks(); if (old.st.includes(B)) setTimeout(() => { if (live(id)) { V.takeStar(b); S.pluck(old.st.length > 3 ? 4 : 5) } }, dragged ? 60 : was === 'n' ? 560 : 320);
    await V.animate({from: a, to: b, eat: e ? b : null, promo: was === 'p' && B > 55 ? 'q' : null}, dragged); if (!live(id)) return;
    if (w.hit) { const g = R.name(w.hit[0]), t = old.en.find(x => x[0] === w.hit[0])[1]; await V.ambush(g, R.name(w.hit[1])); if (!live(id)) return; oops(); busy = false; read('앗, 잡혔어요', `${josa(NAME[t], '이', '가')} 지키는 칸이었어요. 화면을 누르면 되돌아가요.`); G.tapAny = () => { G.tapAny = null; put(); say(L.t); acts(); count() }; setActs([['다시 해보기', () => G.tapAny?.(), 'go']]); return }
    log.push([u, n]); u = w; n++; G.last = [a, b]; one(); paint(); busy = false; if (!R.won(u, L.goal)) return count(); G.own = null; sel = null; G.last = null; paint(); good(); tick('l', L.id); tell(n <= L.par ? '가장 짧은 길이에요!' : cheer(), L.par === 1 ? '' : n <= L.par ? `${n}번 만에 끝냈어요.` : `${n}번 만에 끝냈어요. 가장 짧은 길은 ${L.par}번이에요.`); setActs([['한 번 더', () => learn(i)], nextLearn(i)]) }
  panel({top, back: () => learnList(L.c), who: L.c === 's' ? 'wk' : 'w' + L.c}); put(); acts(); read(L.t, L.d); if (L.par <= 3 && !/^[srbqknp]\d/.test(L.id)) idle(() => { const m = R.solve(u, L.goal); return m && [R.name(m[0]), R.name(m[1])] }, 9000);
}
const finish = (i, a, b = '', v = a) => { G.own = G.tap = null; sel = null; idle(); good(); tick('l', LEARN[i].id); tell(a, b, v); setActs([['한 번 더', () => learn(i)], nextLearn(i)]) };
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
  const next = () => { r = L.r[k]; u = R.start(r); me = R.name(u.he[0][0]); V.lay([[me, L.c, 'w'], ...[...u.bl].map(s => [R.name(s), 'p', 'w']), ...u.en.map(([s, t]) => [R.name(s), t, 'b'])]); V.setStars(r.s.filter(s => !V.men[s])); G.aim = [...r.s]; sel = me; G.quiz = true; busy = false; paint(); setPips(L.r.length, k); setActs([['힌트', hint]]) }, hint = () => { if (busy) return; G.quiz = false; paint(); setTimeout(() => { if (live(id) && !busy) { G.quiz = true; paint() } }, 1900) };
  async function choose(b, dragged) {
    busy = true; if (b === r.s[0]) { G.aim = null; V.clearMarks(); if (L.c === 'n') V.lpath(me, b, true); const e = !!V.men[b]; if (!e) setTimeout(() => { if (live(id)) V.takeStar(b) }, dragged ? 60 : L.c === 'n' ? 1200 : 320); await V.animate({from: me, to: b, eat: e ? b : null}, dragged, {count: true}); if (!live(id)) return; S.pluck(3 + k); k++; setPips(L.r.length, k); if (k >= L.r.length) { V.clearMarks(); return finish(i, cheer(), slip ? '한 번 더 하면 더 쉬워져요.' : '모두 한 번에 맞혔어요.') } say(cheer(), L.d); talk(CHEER[(cheers - 1) % 4]); await wait(900); if (live(id)) next(); return }
    slip++; oops(); V.drop(me); V.nudge(me); read('거기는 한 번에 못 가요', '초록 점이 갈 수 있는 칸이에요.'); G.quiz = false; paint(); await wait(2300); if (!live(id)) return; G.quiz = true; busy = false; paint(); say(L.t, L.d);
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
  async function go(a, b, dragged) { busy = true; idle(); V.clearMarks(); V.lpath(me, b, true); setTimeout(() => { if (live(id)) V.takeStar(b) }, dragged ? 60 : left.length > 5 ? 1200 : 560); await V.animate({from: a, to: b}, dragged, {count: left.length > 5}); if (!live(id)) return; left = left.filter(s => s !== b); setPips(8, 8 - left.length); S.pluck(7 - left.length); await wait(160); if (!live(id)) return; await V.animate({from: b, to: me}); if (!live(id)) return; busy = false; if (!left.length) { V.clearMarks(); return finish(i, cheer(), L.e, L.e) } sel = me; paint(); help() }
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
  const cv = h('canvas', {class: 'mini', width: 400, height: 400, 'aria-hidden': 'true'}), g = cv.getContext('2d'), q = 50, at = s => { const x = s.charCodeAt(0) - 97, y = 8 - s[1]; return side === 'b' ? [7 - x, 7 - y] : [x, y] }, hot = m ? [m.slice(0, 2), m.slice(2, 4)] : [], C = new Chess(fen);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#a8734a' : '#f0dfbd'; g.fillRect(x * q, y * q, q, q) } for (const s of hot) { const [x, y] = at(s); g.fillStyle = (x + y) % 2 ? '#cb9843' : '#efc871'; g.fillRect(x * q, y * q, q, q) }
  const P = scan(C).map(([s, t, c]) => [...at(s), t, c]).sort((a, b) => a[1] - b[1]); Promise.all(P.map(p => pieceImg(p[3] + p[2]))).then(I => {
    g.imageSmoothingQuality = 'high'; P.forEach(([x, y, t], i) => { const w = q * ({k: .86, p: .84}[t] || .88), k = w * 1.15; if (I[i]) g.drawImage(I[i], (x + .5) * q - w / 2, (y + .97) * q - k, w, k) }); if (!m) return;
    const [a, b] = hot.map(at).map(([x, y]) => [(x + .5) * q, (y + .5) * q]), d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (b[0] - a[0]) / d, v = (b[1] - a[1]) / d, k = (t, n) => [a[0] + u * t - v * n, a[1] + v * t + u * n], e = d - 3, hd = d - 27; g.beginPath(); [[17, -5], [hd, -5], [hd, -14], [e, 0], [hd, 14], [hd, 5], [17, 5]].forEach((z, i) => g[i ? 'lineTo' : 'moveTo'](...k(...z))); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 7; g.strokeStyle = '#fff4dc'; g.stroke(); g.fillStyle = '#1f5341'; g.fill() }); return cv;
}
const TAB = {open: 'wp', tact: 'wn', mate: 'wk', mid: 'wr', end: 'wq'}; let tabNow = null;
function planList(k = tabNow) {
  fresh({kind: 'list'}); const all = C => [...C.t.map(t => ({n: t.n, k: did(t), of: t.p.length, ok: did(t) === t.p.length, go: () => topic(t), pic: () => mini(t.x.f, t.x.m, t.x.f.split(' ')[1])})), ...(C.o || []).map(o => ({n: o.n, s: o.s, ok: done.o.includes(o.id), go: () => opening(o), pic: () => { const c = new Chess(); let m; for (const x of o.m) m = c.move(x[0]); return mini(c.fen(), uci(m), o.s) }}))];
  const C = PLAN.find(c => c.id === k) || PLAN.find(c => all(c).some(x => !x.ok)) || PLAN[0]; tabNow = C.id; const A = all(C), F = A.find(x => !x.ok) || A[0], pips = x => x.of && h('span', {class: 'pips', 'aria-label': `${x.of}문제 가운데 ${x.k}문제 풀었어요`}, Array.from({length: x.of}, (_, i) => h('i', {class: i < x.k ? 'on' : ''})));
  const cell = x => h('button', {type: 'button', class: 'card', on: act(x.go)}, x.pic(), h('span', {class: 'cn'}, h('b', {text: x.n}), pips(x)), x.ok && h('i', {class: 'seal'})), R = A.filter(x => x !== F), group = (t, n, L) => L.length > 0 && [t && h('h2', {}, im(n), h('span', {text: t})), h('div', {class: 'cards'}, L.map(cell))];
  page('전략 배우기', home, h('div', {class: 'tabs'}, PLAN.map(c => h('button', {type: 'button', class: 'key' + (c === C ? ' on' : ''), on: act(() => planList(c.id))}, im(TAB[c.id]), h('span', {text: c.n})))), h('div', {class: 'feat'}, F.pic(), h('div', {class: 'tx'}, h('b', {class: 'd', text: F.n}), pips(F), key('g', F.go, svgi('play'), disp('시작')))), group('', '', R.filter(x => !x.s)), group('흰색으로 두는 오프닝', 'wp', R.filter(x => x.s === 'w')), group('검은색으로 두는 오프닝', 'bp', R.filter(x => x.s === 'b')));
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
  const fight = () => match({o: {mode: 'cpu', lv: opt.lv, side: O.s, hand: '', coach: true}, start: new Chess().fen(), mv: c.history({verbose: true}).map(uci)});
  rows(); if (mode === 'watch') { read(O.n, O.d); watch() } else if (O.s === 'w') ask(); else { say(O.n, '흰색이 먼저 둬요.'); reply() }
}
function topic(t) {
  const first = t.p.findIndex(p => !done.s.includes(p.id)), go = () => task(t, first < 0 ? 0 : first), x = t.x, c = new Chess(x.f), a = x.m.slice(0, 2), b = x.m.slice(2, 4); let n = 0;
  fresh({kind: 'topic', at: ['topic', t.id]}); V.setStars([]); V.look(c.turn(), 'play'); show(c);
  const play = async () => { const id = ++n, now = turnId, ok = () => id === n && live(now); V.rush(); c.load(x.f); show(c); G.last = null; paint(); V.noArrows(); V.arrow(a, b); await wait(1300); if (!ok()) return; V.noArrows(); const m = c.move(mv(x.m)); await step(m); if (!ok()) return; G.last = [a, b]; paint(); if (c.isCheckmate()) V.burn(kingIn(c)); sub(x.e) };
  panel({top: t.n, back: () => planList(PLAN.find(c => c.t.includes(t)).id), who: c.turn() + 'k', acts: [['다시 보기', play], ['문제 풀기', go, 'go']]}); read(t.n, t.d); play();
}
function task(t, k) {
  const p = t.p[k]; let c = new Chess(p.f), at = 0; const me = c.turn(); const id = fresh({kind: 'task', view: me, at: ['task', t.id, k], own: s => c.get(s)?.color === me && c.turn() === me, to: s => [...new Set(c.moves({square: s, verbose: true}).map(m => m.to))], chk: () => kingIn(c), last: p.last, go, fen: () => c.fen(), help: async () => { let m = p.m?.[at]; if (p.play || p.mate && at) m = (await judge(c.fen()))?.best; return m && [m.slice(0, 2), m.slice(2, 4), m[4]] }});
  const ask = p.play ? p.q : p.q || t.q, who = me === 'w' ? '흰색' : '검은색'; let keep = p.f, keepLast = p.last, keepAt = 0;
  const nx = () => { const L = t.p.map((x, j) => j).filter(j => j > k); return L.length ? ['다음', () => task(t, k + 1), 'go'] : ['목록', () => planList(), 'go'] };
  const std = () => setActs([['힌트', hint], k + 1 < t.p.length && ['건너뛰기', () => task(t, k + 1)]]);
  const prompt = () => { say(at && !p.play ? '이어서 한 수 더' : p.t || `${who} 차례`, ask); std(); if (!at) talk(ask) };
  const set = f => { c = new Chess(f); show(c); paint() };
  let hk = 0; async function hint() { if (busy) return; let m = p.m?.[at]; if (p.play || p.mate && at) { const r = await judge(c.fen()); if (!live(id)) return; m = r?.best } if (!m) return; V.noArrows(); if (hk++ % 2 === 0 && !p.play) { V.mark('sq', 'aim', m.slice(0, 2)); sub('표시한 말을 움직여보세요. 한 번 더 누르면 갈 곳도 보여요.') } else { V.arrow(m.slice(0, 2), m.slice(2, 4)); sub('화살표를 따라 두어보세요.') } }
  const solved = e => { G.own = null; good(); tick('s', p.id); say('정답이에요!', e || p.e); talk('정답이에요!'); setActs([['한 번 더', () => task(t, k)], nx()]) };
  const wrong = async (m, before) => {
    oops(); const back = () => { G.tapAny = null; V.noArrows(); at = keepAt; G.last = keepLast; set(keep); prompt() }; G.tapAny = back; say('다른 수를 찾아봐요', '살펴보고 있어요.'); setActs([['다시 해보기', back, 'go']]); if (c.isGameOver()) return sub(c.isStalemate() ? '상대가 둘 곳이 없는데 체크가 아니라 비겨요.' : '이렇게 두면 비겨요.');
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
  panel({top: `${t.n} ${k + 1} / ${t.p.length}`, back: () => planList(PLAN.find(c => c.t.includes(t)).id), who: me + 'k'}); V.setStars([]); V.look(me, 'play'); set(p.f); prompt(); engine();
}

/* ---------- 컴퓨터와 대국 ---------- */
const FIRST = new Chess().fen();
const STAIR = 'ppnnbbrrqk', HAND = [['', '없음', () => svgi('ok')], ['n', '나이트', () => im('bn')], ['r', '룩', () => im('br')], ['q', '퀸', () => im('bq')], ['qr', '퀸+룩', () => h('span', {class: 'duo'}, im('bq'), im('br'))]];
function matchSetup() {
  fresh({kind: 'list'}); const box = h('div', {class: 'wrap setup'}), pick = (on, f, ...x) => h('button', {type: 'button', class: 'key' + (on ? ' on' : ''), 'aria-pressed': String(on), on: act(() => { f(); store(); form() })}, ...x), T = t => h('span', {text: t}), duo = (a, b) => h('span', {class: 'duo'}, im(a), im(b));
  const form = () => { const c = opt.mode === 'cpu', hd = HAND.find(x => x[0] === opt.hand) || HAND[0];
    const stairs = c ? h('div', {class: 'stairs', role: 'radiogroup', 'aria-label': '난이도'}, [...STAIR].map((p, i) => h('button', {type: 'button', role: 'radio', class: 'st' + (opt.lv === i + 1 ? ' on' : ''), style: `--i:${i}`, 'aria-checked': String(opt.lv === i + 1), 'aria-label': `${i + 1}단계, ${LV[i + 1].n}`, on: act(() => { opt.lv = i + 1; store(); form() })}, im('b' + p), String(i + 1)))) : h('div', {class: 'stairs vs'}, vim('wk'), vim('bk'));
    box.replaceChildren(h('div', {class: 'left'}, stairs, h('div', {class: 'lv'}, h('b', {class: 'd', text: c ? `${opt.lv}단계` : '둘이서'}), T(c ? LV[opt.lv].n : '한 판에서 번갈아 둬요'))), h('div', {class: 'right'}, h('div', {class: 'pick'}, h('div', {class: 'grp'}, pick(c, () => { opt.mode = 'cpu' }, svgi('pad'), T('컴퓨터와')), pick(!c, () => { opt.mode = 'two' }, duo('wp', 'bp'), T('둘이서'))), c && h('div', {class: 'grp'}, pick(opt.side === 'w', () => { opt.side = 'w' }, im('wk'), T('흰색')), pick(opt.side === 'b', () => { opt.side = 'b' }, im('bk'), T('검은색')))),
      h('div', {class: 'more'}, h('button', {type: 'button', class: 'key' + (opt.hand ? ' on' : ''), on: act(() => { const shut = card(c ? '컴퓨터가 빼고 둘 말' : '검은색이 빼고 둘 말', seg('', HAND, () => opt.hand, v => { opt.hand = v; store(); form(); shut() }, 'pics')) })}, opt.hand ? hd[2]() : im('bq'), T(opt.hand ? `${hd[1]} 빼고` : '빼고 두기')), c && pick(opt.coach, () => { opt.coach = !opt.coach }, svgi('hint'), T('실수 알림'))),
      h('div', {class: 'startr'}, saved?.mv.length > 0 && key('m big', () => match(saved), svgi('next'), disp('이어서')), key('g big', () => { store(); match() }, svgi('play'), disp('시작'))))) }; form(); page('대국하기', home, box);
}
function setup(hand, side) { const c = new Chess(), r = side === 'w' ? '1' : '8'; for (const p of hand) c.remove({n: 'b', r: 'a', q: 'd'}[p] + r); const f = c.fen().split(' '); if (hand.includes('r')) f[2] = f[2].replace(side === 'w' ? 'Q' : 'q', ''); return f.join(' ') }
function match(g) {
  if (g) Object.assign(opt, g.o); const two = opt.mode === 'two', me = opt.side, start = g ? g.start : setup(opt.hand, two || me === 'w' ? 'b' : 'w'), c = new Chess(start); try { g?.mv.forEach(u => c.move(mv(u))) } catch {}
  let rev = null; forget(); const o = {mode: opt.mode, lv: opt.lv, side: me, hand: opt.hand, coach: opt.coach};
  let id = fresh({kind: 'match', view: two ? 'w' : me, own: s => !rev && !c.isGameOver() && (two || c.turn() === me) && c.get(s)?.color === c.turn(), to: s => [...new Set(c.moves({square: s, verbose: true}).map(m => m.to))], chk: () => rev ? null : kingIn(c), go, fen: () => c.fen(), snap: () => ({o, start, mv: c.history({verbose: true}).map(uci)})}); G.at = ['match']; G.last = lastOf(c);
  const again = () => { id = ++turnId; hush(); busy = false; sel = null; V.noArrows(); G.last = lastOf(c); show(c); paint(); store(); next() }, moves = h('div', {id: 'moves', 'aria-label': '둔 수'}), graphBox = h('div', {class: 'graph', hidden: true}), opn = h('p', {class: 'opn'}), took = {};
  const list = () => { const L = rev ? rev.all : c.history(), i0 = rev ? rev.i : L.length, nm = start === FIRST ? nameOf(L.slice(0, 16)) : ''; opn.textContent = nm; opn.hidden = !nm; if (!rev) taken(); moves.replaceChildren(...Array.from({length: Math.ceil(L.length / 2)}, (_, i) => h('span', {}, `${i + 1}. `, ...[2 * i, 2 * i + 1].filter(j => L[j]).map(j => h(j === i0 - 1 ? 'b' : 'span', {text: L[j] + ' '}))))); const b = moves.querySelector('b'); moves.scrollTop = b ? b.offsetTop - moves.clientHeight + b.offsetHeight + 4 : 0 };
  const taken = () => { const H = c.history({verbose: true}).filter(m => m.captured), V0 = {q: 9, r: 5, b: 3, n: 3, p: 1}, row = k => H.filter(m => m.color !== k).map(m => m.captured).sort((a, b) => V0[b] - V0[a]).map(t => V.sprite(t, k)).join(''), low = two ? 'w' : me; $('#head .cap').innerHTML = row(low === 'w' ? 'b' : 'w'); $('#opp .cap').innerHTML = row(low) };
  const acts = () => setActs(rev ? [['처음', () => goto(0)], ['이전', () => goto(rev.i - 1)], ['다음', () => goto(rev.i + 1)], ['닫기', shut]] : [['무르기', undo], ['힌트', hint], ['복기', review]]);
  const who = s => two ? (s === 'w' ? '흰색' : '검은색') : s === me ? '나' : '컴퓨터';
  function status() {
    if (c.isCheckmate()) { const w = c.turn() === 'w' ? 'b' : 'w'; talk('체크메이트!'); return say('체크메이트!', two ? `${who(w)} 승리` : w === me ? '이겼어요' : '컴퓨터가 이겼어요') }
    if (c.isGameOver()) return say('무승부', c.isStalemate() ? '둘 곳이 없는데 체크가 아니라 비겼어요(스테일메이트).' : c.isThreefoldRepetition() ? '같은 모양이 세 번 나왔어요.' : c.isInsufficientMaterial() ? '남은 말로는 체크메이트할 수 없어요.' : '50수 동안 폰도 안 움직이고 잡은 말도 없어요.');
    const t = c.turn(), mine = t === (two ? 'w' : me); turn(mine); $('#opp b').textContent = two ? `검은색${mine ? '' : ' 차례'}` : mine ? `컴퓨터 ${opt.lv}단계` : '생각 중이에요'; say(two ? (mine ? '흰색 차례' : '흰색') : mine ? '내 차례' : '나', c.inCheck() && (mine || two) ? '체크! 킹을 지켜야 해요.' : '');
  }
  async function next() {
    const n = id; status(); acts(); list(); paint(); if (c.isGameOver()) { store(); if (c.isCheckmate()) { const F = V.burn(kingIn(c)); two || c.turn() !== me ? good() : oops(); Promise.all([F, wait(1800)]).then(() => wait(500)).then(() => { if (live(n) && !rev) won() }) } return }
    if (!two && c.turn() !== me) { busy = true; const L = LV[opt.lv], t0 = performance.now(); let u; if (L.wild && Math.random() < L.wild) { const a = c.moves({verbose: true}); u = uci(a[Math.random() * a.length | 0]) } else u = (await think(c.fen(), L))?.best || simple(c.fen()); await new Promise(r => setTimeout(r, Math.max(0, 500 - performance.now() + t0))); if (!live(n)) return; await play(mv(u)); if (!live(n)) return; busy = false; next() } else if (!two) judge(c.fen());
  }
  async function play(m, dragged) { const r = c.move(m); G.last = [r.from, r.to]; V.noArrows(); V.clearMarks(); list(); store(); await step(r, dragged); if (id === turnId) { if (c.inCheck() && !c.isCheckmate()) { bell(); talk('체크!') } paint() } return r }
  async function go(a, b, dragged) {
    const n = id, before = c.fen(); busy = true; let p; if (c.moves({square: a, verbose: true}).some(m => m.to === b && m.promotion)) p = await askPromo(); const r = await play({from: a, to: b, promotion: p}, dragged); if (!live(n)) return;
    if (!two && opt.coach && !c.isGameOver() && await engine()) { const A = await judge(before), B = await judge(c.fen()); if (!live(n)) return; if (A && B) { const s = me === 'w' ? 1 : -1, was = A.w * s, now = B.w * s; if (was - now >= 250 && now < 500 && was > -900 && A.best !== uci(r)) return warn(B, A) } }
    busy = false; next();
  }
  function warn(B, A) {
    const x = new Chess(c.fen()).move(mv(B.best)), clear = B.mate > 0 || x.captured, u = clear ? B.best : A.best; V.arrow(u.slice(0, 2), u.slice(2, 4), clear ? '#a5301c' : undefined); talk('잠깐, 이 수는 위험해요.'); say('잠깐, 이 수는 위험해요', B.mate > 0 ? `상대가 ${B.mate}수 안에 체크메이트할 수 있어요.` : x.captured ? `상대 ${josa(NAME[x.piece], '이', '가')} ${x.to} 칸의 ${josa(NAME[x.captured], '을', '를')} 잡을 수 있어요.` : '당장 잡히는 말은 없지만 형세가 많이 나빠져요. 초록 화살표가 더 좋은 수예요.');
    setActs([['그대로 두기', () => { busy = false; V.noArrows(); next() }], ['다시 두기', () => { c.undo(); again() }, 'go']]);
  }
  // 체크메이트 뒤의 승리 화면
  function won() { const w = c.turn() === 'w' ? 'b' : 'w', l = c.turn(), t = two ? `${who(w)}이 이겼어요` : w === me ? '이겼어요' : '컴퓨터가 이겼어요'; $('#win').replaceChildren(h('h1', {class: 'd', text: '체크메이트!'}), h('p', {class: 'you d', text: t}), h('div', {class: 'stage'}, h('div', {class: 'rank'}), h('img', {class: 'b', src: l + 'k.svg', alt: ''}), h('img', {class: 'w', src: w + 'k.svg', alt: ''})), h('div', {class: 'after'}, key('g', () => { Object.assign(opt, o); match() }, svgi('again'), disp('다시 두기')), key('', () => { V.look(G.view, 'play'); review() }, svgi('rev'), h('span', {text: '복기'})), key('', home, svgi('home'), h('span', {text: '처음'})))); V.look(G.view, 'win') }
  function undo() { if (!c.history().length) return; V.rush(); c.undo(); if (!two && c.turn() !== me && c.history().length) c.undo(); again() }
  async function hint() { if (busy || c.isGameOver() || (!two && c.turn() !== me)) return; const n = id, f = c.fen(); sub('좋은 수를 찾고 있어요.'); const r = await judge(f); if (!live(n) || c.fen() !== f || rev) return; const u = r?.best || simple(f), p = c.get(u.slice(0, 2)); V.noArrows(); V.arrow(u.slice(0, 2), u.slice(2, 4)); sub(`${josa(NAME[p.type], '을', '를')} ${u.slice(2, 4)} 칸으로 옮겨보세요.`); talk('초록 화살표를 보세요.') }
  /* 복기 */
  const pc = w => 50 - 50 * (2 / (1 + Math.exp(-.004 * w)) - 1), slip = i => { const a = rev.w[i - 1], b = rev.w[i]; return a && b ? (pc(b.w) - pc(a.w)) * (rev.f[i - 1].split(' ')[1] === 'w' ? 1 : -1) : 0 };
  async function review() { const all = c.history({verbose: true}); if (!all.length || rev || busy) return; id = ++turnId; hush(); const n = id; turn(true); $('#list').hidden = $('#opp').hidden = true; $('#place').hidden = false; $('#place').textContent = '복기'; rev = {all: all.map(m => m.san), v: all, mv: all.map(uci), f: [start, ...all.map(m => m.after)], i: all.length, w: []}; graphBox.hidden = false; goto(all.length); for (let i = 0; i < rev.f.length; i++) { const x = new Chess(rev.f[i]), r = x.isCheckmate() ? {w: x.turn() === 'w' ? -1e4 : 1e4} : x.isGameOver() ? {w: 0} : await judge(rev.f[i]); if (!live(n) || !rev) return; if (!r) return sub('이 기기에서는 형세 분석을 쓸 수 없어요.'); rev.w[i] = r; graph(); if (i === rev.i || i === rev.i - 1) tell() } }
  function graph() { if (!rev.w.length) return; const n = Math.max(1, rev.f.length - 1), p = rev.w.map((r, i) => `${(i / n * 100).toFixed(2)},${pc(r.w).toFixed(1)}`), v = (x, col, w) => `<path d="M${x} 0V100" stroke="${col}" stroke-width="${w}" vector-effect="non-scaling-stroke"/>`; graphBox.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="형세 그래프. 흰 부분이 클수록 흰색이 유리"><path d="M0,100 L${p.join(' L')} L${(rev.w.length - 1) / n * 100},100Z" fill="#fff4dc"/><path d="M0 50H100" stroke="#a8752a" vector-effect="non-scaling-stroke"/>${rev.w.map((r, i) => i && slip(i) > 16 ? v(i / n * 100, '#a5301c', 3) : '').join('')}${v(rev.i / n * 100, '#dcae55', 2)}</svg>` }
  graphBox.onpointerdown = graphBox.onpointermove = e => { if (!rev || (e.type === 'pointermove' && !e.buttons)) return; const r = graphBox.getBoundingClientRect(); goto(Math.round((e.clientX - r.left) / r.width * (rev.f.length - 1))) };
  function goto(i) { if (!rev) return; i = Math.max(0, Math.min(rev.f.length - 1, i)); rev.i = i; const x = new Chess(start); for (const u of rev.mv.slice(0, i)) x.move(mv(u)); show(x); G.last = lastOf(x); paint(); list(); acts(); graph(); tell() }
  function tell() { const i = rev.i, r = rev.w[i - 1]; V.noArrows(); if (!i) return say('첫 모양', '다음을 눌러 한 수씩 따라가 보세요.'); const T = `${Math.ceil(i / 2)}수 ${rev.f[i - 1].split(' ')[1] === 'w' ? '흰색' : '검은색'}: ${word(rev.v[i - 1])}`; if (!r || !rev.w[i]) return say(T, `분석하고 있어요 (${rev.w.length}/${rev.f.length}).`); const d = slip(i); if (r.best && d > 8 && r.best !== rev.mv[i - 1]) { V.arrow(r.best.slice(0, 2), r.best.slice(2, 4)); say(T, `${d > 16 ? '큰 실수예요.' : '조금 아쉬운 수예요.'} 초록 화살표가 더 좋았어요.`) } else say(T, r.best === rev.mv[i - 1] ? '엔진이 고른 가장 좋은 수와 같아요.' : '괜찮은 수예요.') }
  function shut() { rev = null; $('#list').hidden = $('#opp').hidden = false; $('#place').hidden = true; graphBox.hidden = true; again() }
  panel({cls: 'match', back: home, body: graphBox, who: (two ? 'w' : me) + 'k'}); $('#opp .av').innerHTML = V.sprite('k', two || me === 'w' ? 'b' : 'w'); $('#list').onclick = act(() => { card('둔 수', opn, moves); list() }); V.setStars([]); V.look(G.view, 'play'); show(c); store(); next(); engine();
}

/* ---------- 시작 ---------- */
$('#back').innerHTML = ico('back'); $('#gear').innerHTML = ico('gear'); $('#hear').innerHTML = ico('say'); $('#list').innerHTML = ico('list'); drawHome(); $('#gear').onclick = () => { S.wake(); S.tap(); settings() }; $('#hear').onclick = () => { S.wake(); S.again() };
async function boot(d) {
  try {
    V.init(bd); const im = ['board.svg', 'star.svg', 'cut.svg', 'hand.svg', 'king-split.svg', 'rays-title.svg', 'wood-walnut.svg', 'wood-maple.svg', 'wn.svg', 'bn.svg', ...'prnbqk'.split('').flatMap(t => [`w${t}.webp`, `b${t}.webp`])]; await Promise.race([Promise.all(im.map(u => { const m = new Image(); m.src = u; return m.decode().catch(() => {}) })), wait(6000)]); $('#load').hidden = true;
    const a = d?.at, t = a && PLAN.flatMap(c => c.t).find(t => t.id === a[1]); if (a?.[0] === 'learn') learn(a[1]); else if (a?.[0] === 'open') opening(OPEN.find(o => o.id === a[1])); else if (t) a[0] === 'task' ? task(t, a[2]) : topic(t); else if (d?.game) match(d.game); else home(); S.loadVoice(); engine();
  } catch (e) { console.error(e); $('#lt').textContent = '체스판을 불러오지 못했어요. 인터넷 연결을 확인하고 새로 고쳐주세요.' }
}
try { window.claude?.hot?.snapshot?.(() => G.kind === 'match' ? {game: G.snap()} : {at: G.at}) } catch {}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data);
if (/^(localhost|127)/.test(location.hostname)) window.dbg = {V, S, get G() { return G }, get busy() { return busy }, get sel() { return sel }, get opt() { return opt }, fen: () => G.fen?.(), home, learn, learnList: () => learnList(), planList: k => planList(k), matchSetup, task, topic, opening, match, settings, LEARN, PLAN, OPEN, R, judge, Chess, done};
