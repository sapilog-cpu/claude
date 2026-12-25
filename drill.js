// 말 배우기의 규칙: 내 말만 움직이고, 상대 말은 제자리에서 칸을 지킨다. 칸 번호 0=a1 … 63=h8
const DG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ST = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const D = {b: DG, r: ST, q: [...DG, ...ST], k: [...DG, ...ST], n: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]};
const at = (x, y) => x < 0 || x > 7 || y < 0 || y > 7 ? -1 : y * 8 + x;
export const num = s => 'abcdefgh'.indexOf(s[0]) + (s[1] - 1) * 8, name = i => 'abcdefgh'[i % 8] + ((i >> 3) + 1);
function rays(t, s, occ) { const x = s % 8, y = s >> 3, o = []; for (const [dx, dy] of D[t]) { let X = x + dx, Y = y + dy, c; while ((c = at(X, Y)) >= 0) { o.push(c); if (occ.has(c) || t === 'n' || t === 'k') break; X += dx; Y += dy } } return o }
export const start = L => { const he = [], en = [], bl = new Set(); L.b.split('/').forEach((r, y) => [...r].forEach((c, x) => { const s = (7 - y) * 8 + x; if (c === 'x') bl.add(s); else if (c !== '.') (c < 'a' ? he : en).push([s, c.toLowerCase()]) })); return {he, en, bl, st: (L.s || []).map(num)} };
const occOf = u => new Set([...u.he.map(h => h[0]), ...u.en.map(h => h[0]), ...u.bl]);
export function guards(u) { const occ = occOf(u), m = new Map(); for (const [s, t] of u.en) for (const c of t === 'p' ? [at(s % 8 - 1, (s >> 3) - 1), at(s % 8 + 1, (s >> 3) - 1)].filter(c => c >= 0) : rays(t, s, occ)) if (!m.has(c)) m.set(c, s); return m }
export function reach(u, s) {
  const h = u.he.find(h => h[0] === s); if (!h) return []; const occ = occOf(u), foe = new Set(u.en.map(e => e[0]));
  if (h[1] !== 'p') return rays(h[1], s, occ).filter(c => !occ.has(c) || foe.has(c));
  const o = [], a = at(s % 8, (s >> 3) + 1); if (a >= 0 && !occ.has(a)) { o.push(a); const b = at(s % 8, (s >> 3) + 2); if (s >> 3 === 1 && !occ.has(b)) o.push(b) }
  return [...o, ...[at(s % 8 - 1, (s >> 3) + 1), at(s % 8 + 1, (s >> 3) + 1)].filter(c => foe.has(c))];
}
export function move(u, a, b) { const n = {he: u.he.map(h => h[0] === a ? [b, h[1] === 'p' && b > 55 ? 'q' : h[1]] : h), en: u.en.filter(e => e[0] !== b), bl: u.bl, st: u.st.filter(s => s !== b)}, g = guards(n), bad = n.he.find(h => g.has(h[0])); n.hit = bad ? [g.get(bad[0]), bad[0]] : null; return n }
export const won = (u, goal) => !u.st.length && (goal !== 'all' || !u.en.length) && (goal !== 'promo' || u.he.some(h => h[1] === 'q'));
const key = u => u.he.map(h => h.join('')).sort() + '|' + u.en.map(e => e[0]) + '|' + u.st;
export function solve(u, goal) { const q = [[u, null]], seen = new Set([key(u)]); for (let i = 0; i < q.length && i < 150000; i++) { const [x, f] = q[i]; for (const [s] of x.he) for (const t of reach(x, s)) { const n = move(x, s, t); if (n.hit) continue; const k = key(n); if (seen.has(k)) continue; seen.add(k); const g = f || [s, t]; if (won(n, goal)) return g; q.push([n, g]) } } return null }
