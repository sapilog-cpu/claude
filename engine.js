// 체스 엔진(스톡피시)과 대화하기
import {Chess} from './chess.js';
const eng = {w: null, ok: null, q: [], cur: null};
export function engine() {
  if (eng.ok) return eng.ok;
  return eng.ok = new Promise(res => {
    const bad = () => { eng.w = null; res(false); if (eng.cur) { const c = eng.cur; eng.cur = null; c.res(null) } eng.q.splice(0).forEach(j => j.res(null)) }, t = setTimeout(bad, 25000);
    try {
      eng.w = new Worker('stockfish.js');
      eng.w.onerror = () => { clearTimeout(t); bad() };
      eng.w.onmessage = e => { const s = String(e.data);
        if (s === 'uciok') { clearTimeout(t); res(true); return }
        const c = eng.cur; if (!c) return;
        if (s.startsWith('info') && / pv /.test(s) && !/bound/.test(s)) { const m = s.match(/score (cp|mate) (-?\d+)/), k = +(s.match(/ multipv (\d+)/)?.[1] || 1); if (m) { const cp = m[1] === 'cp' ? +m[2] : (m[2] > 0 ? 1 : -1) * (10000 - Math.abs(+m[2]) * 10), pv = s.split(' pv ')[1].split(' '); (c.top ||= [])[k - 1] = {u: pv[0], cp}; if (k === 1) { c.cp = cp; c.mate = m[1] === 'mate' ? +m[2] : null; c.pv = pv } } }
        else if (s.startsWith('bestmove')) { eng.cur = null; c.res(c.drop ? null : {best: s.split(' ')[1], cp: c.cp ?? 0, mate: c.mate ?? null, pv: c.pv || [], top: (c.top || []).filter(Boolean)}); pump() } };
      eng.w.postMessage('uci');
    } catch { clearTimeout(t); bad() }
  });
}
function pump() { if (eng.cur || !eng.q.length || !eng.w) return; const j = eng.cur = eng.q.shift(); for (const c of [`setoption name MultiPV value ${j.multi || 1}`, `setoption name Skill Level value ${j.skill}`, `position fen ${j.fen}`, j.ms ? `go movetime ${j.ms}` : `go depth ${j.depth}`]) eng.w.postMessage(c) }
export async function think(fen, o = {}) { if (!await engine()) return null; return new Promise(res => { eng.q.push({fen, skill: 20, depth: 11, ...o, res}); pump() }) }
export function hush() { doing = null; eng.q.splice(0).forEach(j => j.res(null)); if (eng.cur) { eng.cur.drop = true; eng.w?.postMessage('stop') } }
const evals = new Map(); let doing = null;
export const forget = () => evals.clear();
// multi를 주면 좋은 수를 여러 개 함께 찾는다(top). 같은 자리를 이미 보고 있으면 그 답을 기다린다
export function judge(fen, multi = 1) {
  const old = evals.get(fen); if (old && old.multi >= multi) return Promise.resolve(old); if (doing?.fen === fen && doing.multi >= multi) return doing.p;
  const p = think(fen, {multi}).then(r => { if (doing?.p === p) doing = null; if (r) { r.multi = multi; r.w = r.cp * (fen.split(' ')[1] === 'w' ? 1 : -1); evals.set(fen, r) } return r }); doing = {fen, multi, p}; return p;
}
// 엔진을 못 쓰는 환경을 위한 간단한 상대
const VAL = {p: 1, n: 3, b: 3, r: 5, q: 9, k: 0};
export function simple(fen) { const c = new Chess(fen); let best = null, bs = -1e9; for (const m of c.moves({verbose: true})) { c.move(m); let s = c.isCheckmate() ? 1e4 : (m.captured ? VAL[m.captured] : 0) + (m.promotion ? 8 : 0); if (s < 1e4) { let w = 0; for (const r of c.moves({verbose: true})) if (r.captured) w = Math.max(w, VAL[r.captured]); s -= w * .9 } c.undo(); s += Math.random() * .5; if (s > bs) { bs = s; best = m } } return best && best.from + best.to + (best.promotion || '') }
