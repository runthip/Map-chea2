// ตำแหน่งต้นไม้ (ใช้ร่วมสองโหมด) และรูปทรงต้นไม้ของโหมดสมจริง
import * as THREE from 'three';
import { TREE_ZONES, TREE_ROWS, TREES, ORCHARDS, HEDGES, ROADS, ITEMS, LEGACY, CLEAR, DECOR, DRY, wx, wz, M } from './layout.js';
import { distToNet } from './roads.js';
import { rng } from './kit.js';
import { CELL } from './textures.js';

const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const segD = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t); };

export function plantList() {
  const r = rng(2569), out = [], add = (s, px, py, k = 1) => out.push({ s, x: wx(px), z: wz(py), k: k * (.82 + r() * .36), a: r() * 6.283, t: r() });
  const free = (px, py, m) => {
    if (inPoly(px, py, DRY)) return false;
    for (const R of ROADS) for (let i = 0; i < R.p.length - 1; i++) if (segD(px, py, R.p[i], R.p[i + 1]) < R.w / 2 + m) return false;
    const x = wx(px), z = wz(py);
    for (const it of [...ITEMS, ...LEGACY]) {
      if (it.nu) continue;
      if (it.pts) { for (let i = 0; i < it.pts.length - 1; i++) if (segD(x - it.x, z - it.z, it.pts[i], it.pts[i + 1]) < 1.6 + m * M) return false; continue; }
      const c = Math.cos(it.ry), s = Math.sin(it.ry), dx = x - (it.gx ? wx(it.gx) : it.x), dz = z - (it.gy ? wz(it.gy) : it.z), u = c * dx - s * dz, v = s * dx + c * dz;
      if (Math.abs(u) < it.w / 2 + m * M && Math.abs(v) < it.d / 2 + m * M) return false;
    }
    return true;
  };
  for (const Z of TREE_ZONES) {
    const xs = Z.p.map(q => q[0]), ys = Z.p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    let row = 0;
    for (let y = y0; y < y1; y += Z.gap * .87, row++) for (let x = x0 + (row & 1) * Z.gap / 2; x < x1; x += Z.gap) {
      const px = x + (r() - .5) * Z.gap * .75, py = y + (r() - .5) * Z.gap * .75, s = Z.mix[r() * Z.mix.length | 0];
      if (inPoly(px, py, Z.p) && free(px, py, s === 'shrub' ? 3 : 7)) add(s, px, py);
    }
  }
  for (const R of TREE_ROWS) for (let i = 0; i < R.p.length - 1; i++) { const [a, b] = [R.p[i], R.p[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / R.gap)); for (let j = 0; j < n; j++) { const t = (j + r() * .5) / n, px = a[0] + (b[0] - a[0]) * t + (r() - .5) * 5, py = a[1] + (b[1] - a[1]) * t + (r() - .5) * 5; if (free(px, py, 3)) add(R.s, px, py, R.k || .9); } }
  for (const [s, x, y, k] of TREES) add(s, x, y, k);
  for (const o of ORCHARDS) for (let i = 0; i < o.nu; i++) for (let j = 0; j < o.nv; j++) { const px = o.o[0] + o.u[0] * i + o.v[0] * j, py = o.o[1] + o.u[1] * i + o.v[1] * j; if (free(px, py, 0)) add(o.s, px, py, o.k); }
  for (const h of HEDGES) { const n = Math.round(Math.hypot(h[1][0] - h[0][0], h[1][1] - h[0][1]) / 4.6); for (let i = 0; i <= n; i++) add('bush', h[0][0] + (h[1][0] - h[0][0]) * i / n, h[0][1] + (h[1][1] - h[0][1]) * i / n, 1); }
  // เรียงสุ่มเพื่อให้ลดจำนวนบนมือถือแล้วยังกระจายทั่ว (ต้นที่วางเองอยู่ครบเสมอ)
  const keep = new Set(['gold', 'fan', 'flame', 'bush']);
  // พื้นที่ของสิ่งที่เพิ่มใหม่: ตัดต้นไม้ที่ทับออก แล้วลงไม้ประดับตามภาพ
  const item = id => ITEMS.find(i => i.id === id), boxes = CLEAR.map(([id, x, z, w, d]) => ({ it: item(id), x, z, w: w / 2, d: d / 2 }));
  const blocked = o => boxes.some(b => { const c = Math.cos(b.it.ry), s = Math.sin(b.it.ry), dx = o.x - b.it.x, dz = o.z - b.it.z, m = /rain|mango|tall|gold/.test(o.s) ? 1.2 : 0; return Math.abs(c * dx - s * dz - b.x) < b.w + m && Math.abs(s * dx + c * dz - b.z) < b.d + m; });
  const rd = rng(33), decor = DECOR.map(([id, s, x, z, k]) => { const i = item(id), c = Math.cos(i.ry), n = Math.sin(i.ry); return { s, x: i.x + c * x + n * z, z: i.z - n * x + c * z, k, a: rd() * 6.283, t: rd(), q: 0 }; });
  return out.map(o => ({ ...o, q: keep.has(o.s) ? 0 : r() })).filter(o => distToNet(o.x, o.z) > (o.s === 'shrub' || o.s === 'bush' ? .75 : .45) && !blocked(o) && !(o.s === 'flame' && o.x < -15)).concat(decor);
}

// ชนิด: สูงลำต้น, รัศมีพุ่ม, ความแบน, ช่องใบ, จำนวนกิ่ง, สีใบ
export const SPECIES = {
  rain:  { trunk: 3.4, R: 5.2, H: 2.6, up: 3.2, cell: 1, limbs: 7, puffs: 17, card: 2.7, tint: '#a4b880', bark: '#6d6154', girth: .38, ball: '#5f8a45' },
  mango: { trunk: 2.3, R: 3.3, H: 3.3, up: 2.9, cell: 0, limbs: 6, puffs: 15, card: 2.3, tint: '#8aa678', bark: '#5d5146', girth: .28, ball: '#4c7a40' },
  tall:  { trunk: 3.6, R: 2.1, H: 5, up: 4.6, cell: 1, limbs: 7, puffs: 14, card: 1.9, tint: '#84a072', bark: '#75695c', girth: .2, ball: '#557f49' },
  gold:  { trunk: 2.8, R: 4.3, H: 4.1, up: 3.6, cell: 1, limbs: 7, puffs: 18, card: 2.4, tint: '#d9cf7a', bark: '#6b5f4e', girth: .32, ball: '#a7a843' },
  flame: { trunk: 2.6, R: 3.9, H: 2, up: 2.4, cell: 2, limbs: 6, puffs: 13, card: 2.4, tint: '#d2a98e', bark: '#75675a', girth: .28, ball: '#a8694a' },
  shrub: { trunk: .25, R: 1.45, H: 1.15, up: .75, cell: 0, limbs: 0, puffs: 7, card: 1.25, tint: '#b9d483', bark: '#5d5146', girth: .05, ball: '#7faa58' },
  bush:  { trunk: .1, R: .5, H: .5, up: .35, cell: 1, limbs: 0, puffs: 4, card: .62, tint: '#93b375', bark: '#5d5146', girth: .03, ball: '#5f8f4a' },
  topiary: { trunk: 1.35, R: .72, H: .66, up: .5, cell: 1, limbs: 2, puffs: 11, card: .6, tint: '#7f9f62', bark: '#6d6154', girth: .07, ball: '#4f7d3f' },
  fan:   { trunk: 5.4, R: 2.9, H: 2.9, up: 0, cell: 3, limbs: 0, puffs: 0, card: 2.25, tint: '#c6d2b4', bark: '#7c7164', girth: .3, ball: '#8ba67c' },
};

function buffers() { return { p: [], n: [], u: [], c: [], i: [] }; }
function geo(b, col) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); return g; }
const V = (x, y, z) => new THREE.Vector3(x, y, z);

function limb(b, pts, r0, r1, seg) {               // กิ่งโค้งสอบปลาย
  const base = b.p.length / 3, up = V(0, 1, 0);
  pts.forEach((p, j) => {
    const d = (pts[j + 1] || p).clone().sub(pts[j - 1] || p).normalize(), u = V(1, .01, .02).cross(d).normalize(), w = d.clone().cross(u), r = r0 + (r1 - r0) * j / (pts.length - 1);
    for (let i = 0; i <= seg; i++) { const a = i / seg * 6.283, n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); b.p.push(p.x + n.x * r, p.y + n.y * r, p.z + n.z * r); b.n.push(n.x, n.y, n.z); b.u.push(i / seg, p.y); const s = .75 + .25 * Math.min(1, p.y); b.c.push(s, s, s); }
  });
  for (let j = 0; j < pts.length - 1; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, c = a + seg + 1; b.i.push(a, c, a + 1, a + 1, c, c + 1); }
}
function card(b, c, x, y, n, w, h, cell, shade, foot) {
  const [u0, v0, u1, v1] = CELL(cell), o = b.p.length / 3, q = [[-1, foot ? 0 : -1, u0, v1], [1, foot ? 0 : -1, u1, v1], [1, foot ? 2 : 1, u1, v0], [-1, foot ? 2 : 1, u0, v0]];
  for (const [a, e, u, v] of q) { b.p.push(c.x + x.x * a * w / 2 + y.x * e * h / 2, c.y + x.y * a * w / 2 + y.y * e * h / 2, c.z + x.z * a * w / 2 + y.z * e * h / 2); b.n.push(n.x, n.y, n.z); b.u.push(u, v); b.c.push(shade, shade, shade); }
  b.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}

// near: กิ่งจริงและใบหนาแน่น, far: ลำต้นเดียวและแผ่นใบใหญ่ไม่กี่แผ่น
export function treeGeometry(name, near) {
  const S = SPECIES[name], r = rng(name.length * 131 + name.charCodeAt(0)), W = buffers(), L = buffers(), seg = near ? 6 : 4;
  if (name === 'fan') {
    const top = V(.15, S.trunk, 0); limb(W, [V(0, 0, 0), V(.08, S.trunk * .5, .03), top], S.girth * 1.15, S.girth * .85, near ? 8 : 5);
    const n = near ? 34 : 15;
    for (let i = 0; i < n; i++) {
      const el = 1.35 - i / n * 1.95, a = i * 2.4, d = V(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)), s = top.clone().addScaledVector(d, .95), x = V(-Math.sin(a), .12, Math.cos(a)).normalize(), k = S.card * (near ? 1 : 1.35);
      if (near) limb(W, [top.clone(), s], .035, .02, 3);
      const y = d.clone().add(V(0, -.18, 0)).normalize(), nn = d.clone().multiplyScalar(.7).add(V(0, .6, 0)).normalize();
      card(L, s, x, y, nn, k, k * .92, 3, .62 + .38 * (el + .6) / 1.95, true);
    }
    return { wood: geo(W), leaf: geo(L) };
  }
  const cy = S.trunk + S.up, center = V(0, cy, 0), puffs = [];
  // ชั้นพุ่ม: วางกลุ่มใบบนผิวทรงรีเป็นชั้น ๆ
  for (let i = 0; i < S.puffs; i++) {
    const t = (i + .5) / S.puffs, el = Math.asin(1 - 1.55 * t), a = i * 2.39996 + r() * .5, q = .66 + r() * .2;
    puffs.push({ c: V(Math.cos(a) * Math.cos(el) * S.R * q, cy + Math.sin(el) * S.H * q, Math.sin(a) * Math.cos(el) * S.R * q), r: S.R * (.34 + r() * .12) });
  }
  if (S.limbs || !near) limb(W, [V(0, -.1, 0), V(.06 * S.trunk, S.trunk * .5, .03), V(.02, S.trunk + S.up * .45, .05)], S.girth, S.girth * .5, near ? 8 : 4);
  if (near) for (let i = 0; i < S.limbs; i++) {
    const p = puffs[(i * 2) % puffs.length].c, s = V(.03, S.trunk * (.72 + .3 * i / S.limbs), .03), mid = s.clone().lerp(p, .5).add(V(0, -S.H * .08, 0));
    limb(W, [s, mid, p.clone()], S.girth * .5, S.girth * .1, 5);
    for (let j = 1; j < 3; j++) { const e = puffs[(i * 2 + j * 3) % puffs.length].c; if (e.distanceTo(mid) < S.R * 1.05) limb(W, [mid.clone(), mid.clone().lerp(e, .55).add(V(0, -.12, 0)), e.clone()], S.girth * .22, S.girth * .05, 4); }
  }
  const per = near ? (S.limbs ? 11 : 7) : 3, big = near ? 1 : 1.55;
  for (const P of puffs) for (let j = 0; j < per; j++) {
    const d = V(r() * 2 - 1, r() * 1.7 - .7, r() * 2 - 1).normalize(), c = P.c.clone().addScaledVector(d, P.r * (.45 + r() * .5));
    const out = c.clone().sub(center); out.y *= S.R / S.H; out.normalize();
    const n = d.clone().multiplyScalar(.55).add(out).add(V(0, .3, 0)).normalize();
    const f = n.clone().add(V(r() - .5, r() - .5, r() - .5).multiplyScalar(1.3)).normalize(), x = V(0, 1, .01).cross(f).normalize(), y = f.clone().cross(x), g = r() * 6.283, x2 = x.clone().multiplyScalar(Math.cos(g)).addScaledVector(y, Math.sin(g)), y2 = f.clone().cross(x2);
    const dep = Math.min(1, Math.hypot((c.x) / S.R, (c.y - cy) / S.H, c.z / S.R)), sh = (.42 + .58 * dep) * (.72 + .28 * Math.min(1, Math.max(0, (c.y - cy) / S.H * .5 + .6)));
    card(L, c, x2, y2, n, S.card * big * (.8 + r() * .4), S.card * big * (.8 + r() * .4), S.cell, sh);
  }
  return { wood: W.i.length ? geo(W) : null, leaf: geo(L) };
}
export function grassGeometry() { const L = buffers(); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI; card(L, V(0, -.02, 0), V(Math.cos(a), 0, Math.sin(a)), V(0, 1, 0), V(0, 1, 0), .8, .38, 4, .9, true); } return geo(L); }
export { inPoly };
