// ถนนที่ใช้เดินรถตามเส้นแดง: แนวถนน ผิวถนน เรขาคณิต โครงข่าย และการหาเส้นทาง
import * as THREE from 'three';
import { ROADS, wx, wz } from './layout.js';

export const SURF = { asphalt: 'ลาดยาง', concrete: 'คอนกรีต', dirt: 'ลูกรัง' };
const FRONT = ROADS[0].p, EAST = ROADS[1].p;
// p เป็นพิกเซลของภาพดาวเทียม, w กว้าง (ม.), from/to ช่วงที่อยู่ในเส้นแดง
export const NET = [
  { id: 'front', name: 'ถนนหน้าโรงเรียน', surf: 'asphalt', w: 5, main: true, p: FRONT, from: [-147, 600], to: [606, 61], at: [205, 293] },
  { id: 'east', name: 'ถนนรอบโรงเรียนฝั่งตะวันออก', surf: 'asphalt', w: 5, main: true, p: EAST, from: [606, 61], to: [1204, 543], at: [900, 326] },
  { id: 'entry', name: 'ถนนทางเข้าโรงเรียน', surf: 'concrete', w: 3.6, p: [[479, 113], [500, 127], [517, 152], [537, 190], [558, 229], [579, 265], [607, 291], [648, 316], [687, 339], [711, 378], [720, 430], [724, 495], [728, 535], [734, 560], [742, 600], [749, 632], [754, 664], [755, 697]], at: [607, 291] },
  { id: 'inner', name: 'ถนนภายในโรงเรียน', surf: 'concrete', w: 3.6, p: [[731, 551], [680, 552], [620, 552], [570, 549], [535, 547.5], [515, 551], [495, 557.5], [440, 557], [394, 560], [377, 569], [375, 592], [352, 617], [328, 646], [264, 701], [212, 750], [148, 782], [103, 780]], at: [300, 668] },
  { id: 'west', name: 'ถนนฝั่งตะวันตก', surf: 'concrete', w: 3.4, p: [[14, 474], [30, 500], [60, 540], [88, 640], [103, 780], [107, 812]], at: [84, 640] },
];
const JOIN = [['front', 'east', 606, 61], ['entry', 'front', 479, 113], ['west', 'front', 14, 474], ['inner', 'entry', 731, 551], ['inner', 'west', 103, 780]];

// โค้งเดียวกับที่ใช้วาดผังพื้น แล้วแบ่งช่วงละ ~1 เมตร
function sample(p) {
  const q = p.map(([a, b]) => [wx(a), wz(b)]), raw = [q[0]], mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let c = q[0];
  for (let i = 1; i < q.length - 1; i++) { const e = i === q.length - 2 ? q[i + 1] : mid(q[i], q[i + 1]), k = q[i]; for (let j = 1; j <= 24; j++) { const t = j / 24, u = 1 - t; raw.push([u * u * c[0] + 2 * u * t * k[0] + t * t * e[0], u * u * c[1] + 2 * u * t * k[1] + t * t * e[1]]); } c = e; }
  const out = [raw[0]]; let need = 1; for (let i = 1; i < raw.length; i++) { let a = raw[i - 1]; const b = raw[i]; let L = Math.hypot(b[0] - a[0], b[1] - a[1]); while (L >= need) { const t = need / L; a = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; out.push(a); L -= need; need = 1; } need -= L; }
  out.push(raw.at(-1)); return out;
}
const near = (pts, x, z) => { let k = 0, d = 1e9; pts.forEach((p, i) => { const e = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (e < d) { d = e; k = i; } }); return [k, Math.sqrt(d)]; };
for (const r of NET) {
  r.pts = sample(r.p); r.half = r.w / 2; r.gaps = [];
  r.i0 = r.from ? near(r.pts, wx(r.from[0]), wz(r.from[1]))[0] : 0; r.i1 = r.to ? near(r.pts, wx(r.to[0]), wz(r.to[1]))[0] : r.pts.length - 1;
  r.nor = r.pts.map((p, i) => { const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(r.pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; });
  r.len = r.i1 - r.i0; r.mid = r.pts[near(r.pts, wx(r.at[0]), wz(r.at[1]))[0]];
}
export const road = id => NET.find(r => r.id === id);
// ปลายถนนย่อยจรดกึ่งกลางถนนหลัก และเว้นเส้นขอบทางตรงปากทาง
for (const [a, b, px, py] of JOIN) if (a !== 'front') { const A = road(a), B = road(b), x = wx(px), z = wz(py), [i] = near(B.pts, x, z), atStart = near(A.pts, x, z)[0] < A.pts.length / 2, q = A.pts[atStart ? 6 : A.pts.length - 7], s = Math.sign((q[0] - B.pts[i][0]) * B.nor[i][0] + (q[1] - B.pts[i][1]) * B.nor[i][1]); A.pts[atStart ? 0 : A.pts.length - 1] = [...B.pts[i]]; B.gaps.push([i, s]); A[atStart ? 'flare0' : 'flare1'] = true; }
{ const f = road('front'), e = road('east'); f.gaps.push([f.i1, 1], [f.i1, -1]); e.gaps.push([0, 1], [0, -1]); }

export const distToNet = (x, z) => { let b = 1e9; for (const r of NET) b = Math.min(b, near(r.pts, x, z)[1] - r.half); return b; };
export const roadAt = (x, z) => NET.find(r => near(r.pts, x, z)[1] < r.half);
const halfAt = (r, i) => { const d = Math.min(r.flare0 ? i : 99, r.flare1 ? r.pts.length - 1 - i : 99); return r.half * (1 + (d < 6 ? .95 * (1 - d / 6) ** 2 : 0)); };
const gapAt = (r, i) => { for (const [k, s] of r.gaps) if (Math.abs(i - k) < 5) return s; return 0; };

// ผิวถนนโหมดสมจริง: uv = เมตรตามขวาง/ตามยาว, สีจุดเก็บชนิดผิว ความกว้าง และช่องปากทาง
export function roadGeometry(surf) {
  const P = [], N = [], U = [], C = [], I = [];
  for (const r of NET) {
    const t = { asphalt: 0, concrete: .5, dirt: 1 }[surf(r)], y = r.main ? .05 : r.id === 'inner' ? .03 : .038;
    let o = P.length / 3; const n = r.pts.length;
    r.pts.forEach((p, i) => { const h = halfAt(r, i), g = gapAt(r, i); for (const s of [-1, 0, 1]) { P.push(p[0] + r.nor[i][0] * h * s, y + (s ? 0 : .012), p[1] + r.nor[i][1] * h * s); N.push(0, 1, 0); U.push(h * s, i); C.push(t, h / 10, .5 + g * .5); } });
    for (let i = 0; i < n - 1; i++) for (const k of [0, 1]) { const a = o + i * 3 + k, b = a + 1, c = a + 3, d = a + 4; I.push(a, b, c, b, d, c); }
  }
  // ลำดับจุดด้านบนต้องหันขึ้น
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(up(P, I)); return g;
}
function up(P, I) { const [a, b, c] = I, v = (i, k) => P[i * 3 + k], y = (v(b, 2) - v(a, 2)) * (v(c, 0) - v(a, 0)) - (v(b, 0) - v(a, 0)) * (v(c, 2) - v(a, 2)); if (y < 0) for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; return I; }

// โหมดปกติ: แถบสีเรียบกับเส้นจราจร
export function plainRoadGeometry(surf) {
  const P = [], N = [], C = [], I = [], c = new THREE.Color();
  const strip = (r, i0, i1, a, b, y, col) => { c.set(col); const o = P.length / 3; for (let i = i0; i <= i1; i++) { const k = halfAt(r, i) / r.half, p = r.pts[i], n = r.nor[i]; for (const e of [a, b]) { P.push(p[0] + n[0] * e * k, y, p[1] + n[1] * e * k); N.push(0, 1, 0); C.push(c.r, c.g, c.b); } if (i < i1) { const q = o + (i - i0) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } };
  for (const r of NET) {
    const s = surf(r), y = r.main ? .06 : r.id === 'inner' ? .04 : .05, n = r.pts.length - 1, h = r.half;
    strip(r, 0, n, -h, h, y, { asphalt: '#6d7276', concrete: '#d9d6cd', dirt: '#c08e68' }[s]);
    if (s === 'asphalt') for (const e of [-1, 1]) { let a = 0; for (let i = 0; i <= n; i++) if (gapAt(r, i) === e || i === n) { if (i - a > 1) strip(r, a, i, Math.min(e * (h - .3), e * (h - .16)), Math.max(e * (h - .3), e * (h - .16)), y + .02, '#f4f4ef'); a = i + 1; } }
    if (s === 'asphalt') for (let i = 0; i + 3 <= n; i += 9) strip(r, i, i + 3, -.07, .07, y + .02, '#f0c340');
    if (s === 'concrete') for (let i = 5; i < n - 1; i += 5) { c.set('#b9b5aa'); const o = P.length / 3, p = r.pts[i], q = r.nor[i], d = [q[1], -q[0]]; for (const [a, b] of [[-h, -.05], [h, -.05], [-h, .05], [h, .05]]) { P.push(p[0] + q[0] * a + d[0] * b, y + .02, p[1] + q[1] * a + d[1] * b); N.push(0, 1, 0); C.push(c.r, c.g, c.b); } I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g;
}

// ---------- โครงข่ายและการหาเส้นทาง ----------
const nodes = [], adj = [];
for (const r of NET) { r.n0 = nodes.length; for (let i = r.i0; i <= r.i1; i++) { nodes.push({ x: r.pts[i][0], z: r.pts[i][1], r: r.id }); adj.push([]); const k = nodes.length - 1; if (i > r.i0) link(k - 1, k); } r.n1 = nodes.length - 1; }
function link(a, b) { const d = Math.hypot(nodes[a].x - nodes[b].x, nodes[a].z - nodes[b].z); adj[a].push([b, d]); adj[b].push([a, d]); }
const snapR = (id, x, z) => { const r = road(id); let k = r.n0, d = 1e9; for (let i = r.n0; i <= r.n1; i++) { const e = Math.hypot(nodes[i].x - x, nodes[i].z - z); if (e < d) { d = e; k = i; } } return k; };
for (const [a, b, px, py] of JOIN) link(snapR(a, wx(px), wz(py)), snapR(b, wx(px), wz(py)));
export function snap(x, z) { let k = 0, d = 1e9; nodes.forEach((n, i) => { const e = Math.hypot(n.x - x, n.z - z); if (e < d) { d = e; k = i; } }); return { node: k, d }; }
export const GATES = [
  { id: 'g:w', name: 'ถนนหน้าโรงเรียน ฝั่งตะวันตก', node: road('front').n0 }, { id: 'g:e', name: 'ถนนรอบโรงเรียน ฝั่งตะวันออก', node: road('east').n1 },
  { id: 'g:gate', name: 'ปากทางเข้าโรงเรียน', node: snapR('front', wx(479), wz(113)) }, { id: 'g:end', name: 'ทางลงสนามฟุตบอล', node: road('entry').n1 },
];
export function route(a, b) {
  const D = nodes.map(() => 1e9), prev = [], open = new Set([a]); D[a] = 0;
  while (open.size) { let u = -1; for (const i of open) if (u < 0 || D[i] < D[u]) u = i; if (u === b) break; open.delete(u); for (const [v, w] of adj[u]) if (D[u] + w < D[v]) { D[v] = D[u] + w; prev[v] = u; open.add(v); } }
  if (D[b] > 1e8) return null; const ids = [b]; while (ids[0] !== a) ids.unshift(prev[ids[0]]);
  // แบ่งเป็นช่วงตามถนน ตัดช่วงสั้นที่เกิดจากจุดเชื่อม
  const pts = ids.map(i => [nodes[i].x, nodes[i].z]), seg = []; ids.forEach((id, i) => { const r = nodes[id].r; if (!seg.length || seg.at(-1).r !== r) seg.push({ r, a: i, b: i }); else seg.at(-1).b = i; });
  const S = seg.filter(s => s.b - s.a > 2 || seg.length === 1), steps = [];
  S.forEach((s, i) => { let len = 0; const e = S[i + 1] ? S[i + 1].a : pts.length - 1; for (let k = s.a; k < e; k++) len += Math.hypot(pts[k + 1][0] - pts[k][0], pts[k + 1][1] - pts[k][1]);
    let turn = null; if (i) { const p = pts[Math.max(0, s.a - 9)], q = pts[Math.max(0, s.a - 1)], m = pts[Math.min(pts.length - 1, s.a + 2)], n = pts[Math.min(pts.length - 1, s.a + 10)], u = [q[0] - p[0], q[1] - p[1]], v = [n[0] - m[0], n[1] - m[1]], g = Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]) * 57.3; turn = Math.abs(g) < 28 ? 'ตรงต่อไป' : g > 0 ? 'เลี้ยวขวา' : 'เลี้ยวซ้าย'; }
    steps.push({ road: s.r, turn, len }); });
  return { pts, len: D[b], steps };
}
