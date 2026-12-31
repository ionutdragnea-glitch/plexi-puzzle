// Generates the levels: cuts each silhouette into plates, then solves every cut to count its solutions.
// Usage: node tools/gen-levels.mjs   -> writes levels.json
//
// A cell is an elementary triangle, named by an integer point (3x its centroid for "tri", 6x for "sq").
//   tri: triangular lattice, vertex (a,b) drawn at x=a+b/2, y=b*sqrt(3)/2; symmetry group of 12.
//   sq : each unit square cut by both diagonals into 4 triangles; symmetry group of 8.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

let seed = 20261231;
const rnd = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const pick = a => a[Math.floor(rnd() * a.length)];
const mod = (n, m) => ((n % m) + m) % m;

const FAM = {
  tri: {
    M: 3, order: 6, rot: ([x, y]) => [-y, x + y], mir: ([x, y]) => [y, x], area: 1,
    verts: ([x, y]) => { const a = Math.floor(x / 3), b = Math.floor(y / 3); return mod(x, 3) === 1 ? [[a, b], [a + 1, b], [a, b + 1]] : [[a + 1, b], [a + 1, b + 1], [a, b + 1]]; },
    cellsIn: (x0, y0, x1, y1) => { const o = []; for (let a = x0; a < x1; a++) for (let b = y0; b < y1; b++) o.push([3 * a + 1, 3 * b + 1], [3 * a + 2, 3 * b + 2]); return o; },
  },
  sq: {
    M: 6, order: 4, rot: ([x, y]) => [-y, x], mir: ([x, y]) => [-x, y], area: 0.25,
    verts: ([x, y]) => { const i = Math.floor(x / 6), j = Math.floor(y / 6), u = mod(x, 6), v = mod(y, 6), c = [i + .5, j + .5]; return v === 1 ? [[i, j], [i + 1, j], c] : v === 5 ? [[i + 1, j + 1], [i, j + 1], c] : u === 1 ? [[i, j + 1], [i, j], c] : [[i + 1, j], [i + 1, j + 1], c]; },
    cellsIn: (x0, y0, x1, y1) => { const o = []; for (let i = x0; i < x1; i++) for (let j = y0; j < y1; j++) o.push([6 * i + 3, 6 * j + 1], [6 * i + 5, 6 * j + 3], [6 * i + 3, 6 * j + 5], [6 * i + 1, 6 * j + 3]); return o; },
  },
};

const inside = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > p[1]) !== (yj > p[1]) && p[0] < (xj - xi) * (p[1] - yi) / (yj - yi) + xi) c = !c; } return c; };

// silhouettes: add = polygons to unite, cut = polygons to remove
const SHAPES = [
  { id: 'casa', name: 'Casă', f: 'sq', add: [[[3, 0], [6, 3], [5, 3], [5, 7], [1, 7], [1, 3], [0, 3]], [[4, 0], [5, 0], [5, 2], [4, 2]]], cut: [[[2, 5], [3, 5], [3, 7], [2, 7]]] },
  { id: 'inima', name: 'Inimă', f: 'sq', add: [[[1, 0], [2, 0], [3, 1], [4, 0], [5, 0], [6, 1], [6, 3], [3, 6], [0, 3], [0, 1]]] },
  { id: 'hexagon', name: 'Hexagon', f: 'tri', add: [[[3, 0], [0, 3], [-3, 3], [-3, 0], [0, -3], [3, -3]]] },
  { id: 'peste', name: 'Pește', f: 'sq', add: [[[0, 3], [2, 1], [5, 1], [6, 2], [8, 0], [8, 6], [6, 4], [5, 5], [2, 5]]] },
  { id: 'brad', name: 'Brad', f: 'sq', add: [[[4, 0], [6, 2], [5, 2], [7, 4], [6, 4], [8, 6], [5, 6], [5, 7], [3, 7], [3, 6], [0, 6], [2, 4], [1, 4], [3, 2], [2, 2]]] },
  { id: 'triunghi', name: 'Triunghi', f: 'tri', add: [[[7, 0], [7, 7], [0, 7]]] },
  { id: 'pisica', name: 'Pisică', f: 'sq', add: [[[0, 0], [2, 2], [4, 2], [6, 0], [6, 4], [4, 6], [2, 6], [0, 4]]] },
  { id: 'cana', name: 'Cană', f: 'sq', add: [[[0, 0], [4, 0], [4, 1], [5, 1], [6, 2], [6, 4], [5, 5], [4, 5], [4, 6], [0, 6]]], cut: [[[4, 2], [5, 2], [5, 4], [4, 4]]] },
  { id: 'stea', name: 'Stea', f: 'tri', add: [[[4, -2], [-2, 4], [-2, -2]], [[-4, 2], [2, -4], [2, 2]]] },
  { id: 'avion', name: 'Avion', f: 'sq', add: [[[3, 0], [4, 1], [4, 2], [6, 4], [6, 5], [4, 5], [4, 6], [5, 7], [1, 7], [2, 6], [2, 5], [0, 5], [0, 4], [2, 2], [2, 1]]] },
  { id: 'barca', name: 'Barcă', f: 'sq', add: [[[3, 0], [7, 4], [4, 4], [4, 5], [7, 5], [5, 7], [2, 7], [0, 5], [3, 5], [3, 4], [0, 4], [3, 1]]] },
  { id: 'clepsidra', name: 'Clepsidră', f: 'tri', add: [[[0, 0], [5, 0], [2, 3], [2, 6], [-3, 6], [0, 3]]] },
  { id: 'diamant', name: 'Diamant', f: 'sq', add: [[[2, 0], [6, 0], [8, 2], [4, 6], [0, 2]]] },
  { id: 'racheta', name: 'Rachetă', f: 'sq', add: [[[3, 0], [5, 2], [5, 5], [6, 6], [6, 8], [5, 7], [1, 7], [0, 8], [0, 6], [1, 5], [1, 2]]], cut: [[[3, 2], [4, 3], [3, 4], [2, 3]]] },
  { id: 'munti', name: 'Munți', f: 'tri', add: [[[4, 0], [4, 6], [-2, 6]], [[0, 2], [0, 6], [-4, 6]]] },
  { id: 'rata', name: 'Rață', f: 'sq', add: [[[1, 0], [3, 0], [3, 3], [5, 3], [7, 1], [7, 4], [5, 6], [2, 6], [1, 5], [1, 2], [0, 2], [1, 1]]] },
  { id: 'coroana', name: 'Coroană', f: 'sq', add: [[[0, 0], [2, 2], [4, 0], [6, 2], [8, 0], [8, 4], [0, 4]]] },
  { id: 'cristal', name: 'Cristal', f: 'tri', add: [[[0, 0], [0, 5], [-5, 10], [-5, 5]]] },
  { id: 'fluture', name: 'Fluture', f: 'sq', add: [[[0, 0], [1, 0], [3, 2], [4, 2], [6, 0], [7, 0], [7, 3], [6, 4], [7, 5], [7, 6], [6, 7], [5, 7], [4, 6], [3, 6], [2, 7], [1, 7], [0, 6], [0, 5], [1, 4], [0, 3]]] },
  { id: 'romb', name: 'Romb', f: 'tri', add: [[[0, 0], [5, 0], [5, 5], [0, 5]]] },
];

const key = c => c[0] + ',' + c[1];
function silhouette(s) {
  const F = FAM[s.f], all = F.cellsIn(-8, -8, 12, 12);
  return all.filter(c => { const p = [c[0] / F.M, c[1] / F.M]; return s.add.some(g => inside(p, g)) && !(s.cut || []).some(g => inside(p, g)); })
    .sort((a, b) => a[1] - b[1] || a[0] - b[0]);
}

const edgesOf = (F, c) => { const v = F.verts(c); return v.map((p, i) => [p, v[(i + 1) % 3]]); };
const ek = ([p, q]) => { const a = key(p), b = key(q); return a < b ? a + '|' + b : b + '|' + a; };

// one closed outline, no hole, no two parts touching in a corner only
function simple(F, cells) {
  const e = new Map(); for (const c of cells) for (const g of edgesOf(F, c)) { const k = ek(g); e.has(k) ? e.delete(k) : e.set(k, g); }
  const deg = new Map(), adj = new Map();
  for (const [p, q] of e.values()) for (const [a, b] of [[p, q], [q, p]]) { const k = key(a); deg.set(k, (deg.get(k) || 0) + 1); (adj.get(k) || adj.set(k, []).get(k)).push(key(b)); }
  if ([...deg.values()].some(d => d !== 2)) return false;
  const st = [adj.keys().next().value], seen = new Set(st); while (st.length) for (const n of adj.get(st.pop())) if (!seen.has(n)) { seen.add(n); st.push(n); }
  return seen.size === adj.size;
}

function norm(F, cells) { let mx = Infinity, my = Infinity; for (const [x, y] of cells) { mx = Math.min(mx, Math.floor(x / F.M)); my = Math.min(my, Math.floor(y / F.M)); } return cells.map(([x, y]) => [x - mx * F.M, y - my * F.M]).sort((a, b) => a[1] - b[1] || a[0] - b[0]); }
function orients(F, cells) { const out = new Map(); let c = cells; for (let m = 0; m < 2; m++) { for (let r = 0; r < F.order; r++) { const n = norm(F, c); out.set(n.map(key).join(' '), n); c = c.map(F.rot); } c = c.map(F.mir); } return out; }

function atomsOf(s, cells, pSplit) {
  if (s.f === 'tri') return cells.map(c => [c]);
  const by = new Map(); for (const c of cells) { const k = Math.floor(c[0] / 6) + ',' + Math.floor(c[1] / 6); (by.get(k) || by.set(k, []).get(k)).push(c); }
  const out = [];
  for (const q of by.values()) {
    if (q.length < 4 || rnd() > pSplit) { out.push(q); continue; }
    const side = c => mod(c[1], 6) === 1 ? 0 : mod(c[0], 6) === 5 ? 1 : mod(c[1], 6) === 5 ? 2 : 3, t = rnd() < .5 ? [0, 1] : [0, 3];
    out.push(q.filter(c => t.includes(side(c))), q.filter(c => !t.includes(side(c))));
  }
  return out;
}

function cut(s, cells, n, minA) {
  const F = FAM[s.f], atoms = atomsOf(s, cells, .5), own = new Map(), nb = atoms.map(() => new Set());
  atoms.forEach((a, i) => a.forEach(c => edgesOf(F, c).forEach(g => { const k = ek(g); if (own.has(k) && own.get(k) !== i) { nb[i].add(own.get(k)); nb[own.get(k)].add(i); } else own.set(k, i); })));
  const reg = atoms.map(() => -1), size = Array(n).fill(0), goal = size.map(() => .7 + rnd() * .6);
  for (let r = 0; r < n; r++) { let i, t = 0; do i = Math.floor(rnd() * atoms.length); while (reg[i] >= 0 && t++ < 99); if (reg[i] >= 0) return null; reg[i] = r; size[r] = atoms[i].length; }
  for (;;) {
    const open = []; reg.forEach((r, i) => { if (r < 0) for (const j of nb[i]) if (reg[j] >= 0) open.push([i, reg[j]]); });
    if (!open.length) break;
    const best = Math.min(...open.map(o => size[o[1]] / goal[o[1]])), [i, r] = pick(open.filter(o => size[o[1]] / goal[o[1]] <= best + 1e-9));
    reg[i] = r; size[r] += atoms[i].length;
  }
  if (reg.includes(-1) || size.some(z => z * F.area < minA)) return null;
  const pcs = size.map((_, r) => atoms.filter((_, i) => reg[i] === r).flat());
  if (!pcs.every(p => simple(F, p))) return null;
  const canon = pcs.map(p => [...orients(F, p).keys()].sort()[0]);
  return new Set(canon).size === n ? pcs : null;      // every plate is different
}

// exact cover (dancing links); returns {sol, nodes}, sol capped
function solve(F, cells, pcs, cap, maxNodes) {
  const idx = new Map(cells.map((c, i) => [key(c), i])), nc = cells.length + pcs.length;
  const L = [], R = [], U = [], D = [], C = [], S = Array(nc + 1).fill(0);
  for (let i = 0; i <= nc; i++) { L[i] = i ? i - 1 : nc; R[i] = i < nc ? i + 1 : 0; U[i] = D[i] = i; C[i] = i; }
  const lo = [Infinity, Infinity], hi = [-Infinity, -Infinity]; for (const c of cells) for (const k of [0, 1]) { const v = Math.floor(c[k] / F.M); lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v); }
  pcs.forEach((p, pi) => { for (const o of orients(F, p).values()) for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) {
    const row = []; let ok = true; for (const [x, y] of o) { const t = idx.get((x + i * F.M) + ',' + (y + j * F.M)); if (t === undefined) { ok = false; break; } row.push(t + 1); }
    if (!ok) continue; row.push(cells.length + pi + 1); let first = -1;
    for (const c of row) { const n = C.length; C[n] = c; U[n] = U[c]; D[n] = c; D[U[c]] = n; U[c] = n; S[c]++; if (first < 0) { first = n; L[n] = R[n] = n; } else { L[n] = L[first]; R[n] = first; R[L[first]] = n; L[first] = n; } }
  } });
  const cover = c => { R[L[c]] = R[c]; L[R[c]] = L[c]; for (let i = D[c]; i !== c; i = D[i]) for (let j = R[i]; j !== i; j = R[j]) { D[U[j]] = D[j]; U[D[j]] = U[j]; S[C[j]]--; } };
  const uncover = c => { for (let i = U[c]; i !== c; i = U[i]) for (let j = L[i]; j !== i; j = L[j]) { S[C[j]]++; D[U[j]] = j; U[D[j]] = j; } R[L[c]] = c; L[R[c]] = c; };
  let sol = 0, nodes = 0;
  const go = () => {
    if (!R[0]) { sol++; return; }
    if (++nodes > maxNodes || sol >= cap) return;
    let c = R[0]; for (let i = R[c]; i; i = R[i]) if (S[i] < S[c]) c = i;
    if (!S[c]) return; cover(c);
    for (let r = D[c]; r !== c; r = D[r]) { for (let j = R[r]; j !== r; j = R[j]) cover(C[j]); go(); for (let j = L[r]; j !== r; j = L[j]) uncover(C[j]); if (sol >= cap || nodes > maxNodes) break; }
    uncover(c);
  };
  go(); return { sol, nodes };
}

const selfSym = (F, cells) => { let c = cells, n = 0; const base = norm(F, cells).map(key).join(' '); for (let m = 0; m < 2; m++) { for (let r = 0; r < F.order; r++) { if (norm(F, c).map(key).join(' ') === base) n++; c = c.map(F.rot); } c = c.map(F.mir); } return n; };

// few different small plates exist on the triangular lattice, so it gets fewer plates in the hard tiers
const TIERS = [{ n: 4, tri: 4, frac: .55 }, { n: 6, tri: 6, frac: .5 }, { n: 7, tri: 7, frac: .5 }, { n: 9, tri: 8, frac: .45 }, { n: 11, tri: 9, frac: .4 }];
const out = [];
for (const s of SHAPES) {
  const F = FAM[s.f], cells = silhouette(s), area = cells.length * F.area, sym = selfSym(F, cells), levels = [];
  if (!simple(F, cells) && !s.cut) throw new Error('bad outline ' + s.id);
  TIERS.forEach((t, ti) => {
    let best = null; const t0 = Date.now(), n = t[s.f] || t.n, ms = s.f === 'tri' && ti > 2 ? 25000 : 6000, lim = s.f === 'tri' ? 150000 : 60000;
    for (let k = 0; Date.now() - t0 < ms && k < 20000; k++) {
      const p = cut(s, cells, n, area / n * t.frac); if (!p) continue;
      const r = solve(F, cells, p, best ? Math.min(best.sol, 400) + 1 : 400, lim);
      if (r.nodes > lim) continue;
      if (!best || r.sol < best.sol || (r.sol === best.sol && ti > 1 && r.nodes > best.nodes)) best = { p, ...r };
      if (best.sol <= sym && k > (ti > 1 ? 250 : 20)) break;
    }
    if (!best) throw new Error(`no cut for ${s.id} ${ti + 1}`);
    const at = new Map(); best.p.forEach((pc, i) => pc.forEach(c => at.set(key(c), i)));
    levels.push(cells.map(c => String.fromCharCode(97 + at.get(key(c)))).join(''));
    console.log(s.id.padEnd(10), 'tier', ti + 1, 'plates', n, 'solutions', best.sol, '(silhouette symmetry', sym + ')', 'nodes', best.nodes);
  });
  out.push({ id: s.id, name: s.name, f: s.f, cells: cells.flat(), levels });
}
const file = fileURLToPath(new URL('../levels.json', import.meta.url));
writeFileSync(file, JSON.stringify(out));
console.log('written', out.length * TIERS.length, 'levels', JSON.stringify(out).length, 'bytes');
