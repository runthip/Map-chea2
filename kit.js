// ตัวช่วยสร้างรูปทรงอาคาร เก็บจุดแยกตามวัสดุ uv เป็นเมตร สีอยู่ที่จุด
import * as THREE from 'three';
import { REG, SW, SH } from './signs.js';
const C = new THREE.Color();
const cache = new Map();
const lin = c => { let v = cache.get(c); if (!v) { C.set(c); v = [C.r, C.g, C.b]; cache.set(c, v); } return v; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export class Kit {
  constructor() { this.mats = {}; this.f = { c: 1, s: 0, x: 0, y: 0, z: 0 }; }
  buf(m) { return this.mats[m] ??= { pos: [], nor: [], uv: [], col: [], idx: [] }; }
  // ย้ายและหมุนกรอบอ้างอิงชั่วคราว
  at(x, y, z, r, fn) {
    const o = this.f, c = Math.cos(r), s = Math.sin(r);
    this.f = { c: o.c * c - o.s * s, s: o.s * c + o.c * s, x: o.x + o.c * x + o.s * z, y: o.y + y, z: o.z - o.s * x + o.c * z };
    fn(this); this.f = o;
  }
  v(b, p, n, u, w, c) {
    const f = this.f;
    b.pos.push(f.x + f.c * p[0] + f.s * p[2], f.y + p[1], f.z - f.s * p[0] + f.c * p[2]);
    b.nor.push(f.c * n[0] + f.s * n[2], n[1], -f.s * n[0] + f.c * n[2]);
    b.uv.push(u, w); b.col.push(c[0], c[1], c[2]);
    return b.pos.length / 3 - 1;
  }
  // หลายเหลี่ยมนูน เรียงทวนเข็มเมื่อมองจากด้านนอก
  poly(m, col, pts, uAxis) {
    const b = this.buf(m), c = lin(col), n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])));
    const U = uAxis || norm(sub(pts[1], pts[0])), V = cross(n, U), o = pts[0];
    const ids = pts.map(p => this.v(b, p, n, dot(sub(p, o), U), dot(sub(p, o), V), c));
    for (let i = 1; i < ids.length - 1; i++) b.idx.push(ids[0], ids[i], ids[i + 1]);
  }
  // แผ่นป้ายหันไปทาง +z: b = กรอบ [x0,y0,x1,y1] ที่ตรงกับพื้นที่ r ในแผ่นข้อความ
  panel(r, pts, b) { const B = this.buf('sign'), [x, y, w, h] = REG[r], ids = pts.map(p => this.v(B, p, [0, 0, 1], (x + 1 + (p[0] - b[0]) / (b[2] - b[0]) * (w - 2)) / SW, 1 - (y + h - 1 - (p[1] - b[1]) / (b[3] - b[1]) * (h - 2)) / SH, [1, 1, 1])); for (let i = 1; i < ids.length - 1; i++) B.idx.push(ids[0], ids[i], ids[i + 1]); }
  box(m, col, x, y, z, w, h, d, bottom) {
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h;
    this.poly(m, col, [[a, y, f], [b, y, f], [b, t, f], [a, t, f]]);
    this.poly(m, col, [[b, y, e], [a, y, e], [a, t, e], [b, t, e]]);
    this.poly(m, col, [[b, y, f], [b, y, e], [b, t, e], [b, t, f]]);
    this.poly(m, col, [[a, y, e], [a, y, f], [a, t, f], [a, t, e]]);
    this.poly(m, col, [[a, t, f], [b, t, f], [b, t, e], [a, t, e]]);
    if (bottom) this.poly(m, col, [[a, y, e], [b, y, e], [b, y, f], [a, y, f]]);
  }
  // แผ่นมีความหนา (หลังคา): ผิวบน ผิวล่าง และขอบ
  slab(m, col, pts, u, th = .1, under = '#8b9088') {
    this.poly(m, col, pts, u);
    const lo = pts.map(p => [p[0], p[1] - th, p[2]]);
    this.poly('plain', under, [...lo].reverse());
    for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; this.poly('plain', col, [lo[i], lo[j], pts[j], pts[i]]); }
  }
  tube(m, col, a, b, r0, r1 = r0, seg = 6) {
    const B = this.buf(m), c = lin(col), d = norm(sub(b, a)), t = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0];
    const u = norm(cross(t, d)), w = cross(d, u), L = Math.hypot(...sub(b, a)), row = [];
    for (let i = 0; i <= seg; i++) {
      const g = i / seg * Math.PI * 2, n = [0, 1, 2].map(k => u[k] * Math.cos(g) + w[k] * Math.sin(g));
      row.push([this.v(B, [0, 1, 2].map(k => a[k] + n[k] * r0), n, g * r0, 0, c), this.v(B, [0, 1, 2].map(k => b[k] + n[k] * r1), n, g * r0, L, c)]);
    }
    for (let i = 0; i < seg; i++) { const [p, q] = row[i], [r, s] = row[i + 1]; B.idx.push(p, r, s, p, s, q); }
  }
  ball(m, col, x, y, z, r, seg = 14, sy = 1) {
    const B = this.buf(m), c = lin(col), h = seg / 2 | 0, g = [];
    for (let j = 0; j <= h; j++) for (let i = 0; i <= seg; i++) {
      const a = j / h * Math.PI, b = i / seg * Math.PI * 2, n = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)];
      g.push(this.v(B, [x + n[0] * r, y + n[1] * r * sy, z + n[2] * r], n, b * r, a * r, c));
    }
    for (let j = 0; j < h; j++) for (let i = 0; i < seg; i++) { const p = j * (seg + 1) + i, q = p + seg + 1; B.idx.push(g[p], g[p + 1], g[q + 1], g[p], g[q + 1], g[q]); }
  }
  // หลังคาโค้ง สันตามแกน z
  arch(m, col, w, l, y, rise, seg, under = '#e6edf0') {
    const R = (w * w / 4 + rise * rise) / (2 * rise), A = Math.asin(Math.min(1, w / 2 / R)) * (rise > w / 2 ? 2 : 1), pt = [];
    for (let i = 0; i <= seg; i++) { const a = -A + 2 * A * i / seg; pt.push([Math.sin(a) * R, y + rise - R + Math.cos(a) * R, a]); }
    const B = this.buf(m), U = this.buf('plain'), c = lin(col), cu = lin(under);
    for (let i = 0; i < seg; i++) {
      const [p, q] = [pt[i], pt[i + 1]], np = [Math.sin(p[2]), Math.cos(p[2]), 0], nq = [Math.sin(q[2]), Math.cos(q[2]), 0], f = l / 2;
      const a = this.v(B, [p[0], p[1], f], np, l, p[2] * R, c), b = this.v(B, [q[0], q[1], f], nq, l, q[2] * R, c), d = this.v(B, [q[0], q[1], -f], nq, 0, q[2] * R, c), e = this.v(B, [p[0], p[1], -f], np, 0, p[2] * R, c);
      B.idx.push(a, b, d, a, d, e);
      const k = .12, m1 = np.map(v => -v), m2 = nq.map(v => -v);
      const a2 = this.v(U, [p[0], p[1] - k, f], m1, 0, 0, cu), b2 = this.v(U, [q[0], q[1] - k, f], m2, 0, 0, cu), d2 = this.v(U, [q[0], q[1] - k, -f], m2, 0, 0, cu), e2 = this.v(U, [p[0], p[1] - k, -f], m1, 0, 0, cu);
      U.idx.push(a2, d2, b2, a2, e2, d2);
      for (const [zz, s] of [[f, 1], [-f, -1]]) { const r = [[p[0], p[1] - k, zz], [q[0], q[1] - k, zz], [q[0], q[1], zz], [p[0], p[1], zz]]; this.poly('plain', col, s > 0 ? r : r.reverse()); }
    }
    return pt;
  }
  // แปลงเป็น BufferGeometry ต่อวัสดุ
  geometries() {
    const out = {};
    for (const [k, b] of Object.entries(this.mats)) if (b.idx.length) out[k] = toGeo(b);
    return out;
  }
  merged() {
    const a = { pos: [], nor: [], uv: [], col: [], idx: [] };
    for (const b of Object.values(this.mats)) {
      const o = a.pos.length / 3;
      for (const k of ['pos', 'nor', 'uv', 'col']) for (const v of b[k]) a[k].push(v);
      for (const i of b.idx) a.idx.push(i + o);
    }
    return toGeo(a);
  }
}
export function toGeo(b) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
  g.setIndex(b.idx);
  return g;
}
export function rng(seed) { let s = seed >>> 0; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
