// พื้นผิวที่สร้างด้วยโค้ดทั้งหมด: noise ร่วมหนึ่งแผ่น และแผ่นรวมใบไม้หนึ่งแผ่น
import * as THREE from 'three';
import { rng } from './kit.js';

// RG = normal ของ noise, B = ลายละเอียด, A = คราบขนาดใหญ่ ต่อขอบได้ไร้รอย
export function makeNoise(S = 256) {
  const r = rng(7), layer = n => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y) => { const X = x * n, Y = y * n, i = X | 0, j = Y | 0, f = X - i, g = Y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), q = (p, w) => a[(w % n) * n + p % n]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - v) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * v; }; };
  const fbm = o => { const L = o.map(n => layer(n)); let s = 0; o.forEach((_, i) => s += .5 ** i); return (x, y) => { let t = 0; L.forEach((l, i) => t += l(x, y) * .5 ** i); return t / s; }; };
  const fine = fbm([16, 32, 64, 128]), big = fbm([4, 8, 16, 32]), H = new Float32Array(S * S), d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) H[y * S + x] = fine(x / S, y / S);
  const st = v => Math.max(0, Math.min(255, v * 255)), con = v => (v - .5) * 1.9 + .5;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = y * S + x, dx = H[y * S + (x + 1) % S] - H[y * S + (x + S - 1) % S], dy = H[((y + 1) % S) * S + x] - H[((y + S - 1) % S) * S + x];
    d[i * 4] = st(.5 - dx * 2.6); d[i * 4 + 1] = st(.5 - dy * 2.6); d[i * 4 + 2] = st(con(H[i])); d[i * 4 + 3] = st(con(big(x / S, y / S)));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// 4x2 ช่อง: 0 ใบกว้าง 1 ใบเล็ก 2 ดอกแดงปนใบ 3 ใบตาล 4 หญ้า 5 ใบเรียว
export const CELL = i => { const x = i % 4, y = i >> 2; return [x / 4 + .004, y / 2 + .008, (x + 1) / 4 - .004, (y + 1) / 2 - .008]; };
export function makeLeaves(cell = 256) {
  const W = cell * 4, H = cell * 2, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d', { willReadFrequently: true }), r = rng(5);
  const leaf = (x, y, l, w, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = col; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .45, -w, l, 0); g.quadraticCurveTo(l * .45, w, 0, 0); g.fill(); g.strokeStyle = 'rgba(225,240,190,.20)'; g.lineWidth = Math.max(.6, w * .09); g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .9, 0); g.stroke(); g.restore(); };
  const green = (h, s, l) => `hsl(${h + r() * 18 - 9} ${s + r() * 12 - 6}% ${l + r() * 16 - 8}%)`;
  const cluster = (i, n, l, w, cf, spread = .39) => {
    const ox = (i % 4) * cell + cell / 2, oy = (i >> 2) * cell + cell / 2;
    g.save(); g.beginPath(); g.rect(ox - cell / 2 + 3, oy - cell / 2 + 3, cell - 6, cell - 6); g.clip();
    for (let j = 0; j < 9; j++) { const a = j / 9 * 6.283 + r() * .5, R = cell * (.26 + r() * .14); g.strokeStyle = '#5b4c34'; g.lineWidth = cell / 110; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * R, oy + Math.sin(a) * R); g.stroke(); }
    for (let j = 0; j < n; j++) { const a = r() * 6.283, R = Math.sqrt(r()) * cell * spread; leaf(ox + Math.cos(a) * R, oy + Math.sin(a) * R, cell * l * (.7 + r() * .6), cell * w * (.8 + r() * .4), a + (r() - .5) * 1.8, cf(j / n)); }
    g.restore();
  };
  cluster(0, 120, .15, .034, t => green(92, 40, 25 + t * 15));
  cluster(1, 330, .066, .017, t => green(84, 42, 27 + t * 16));
  cluster(2, 230, .078, .026, t => r() < .42 ? `hsl(${6 + r() * 14} 62% ${40 + r() * 14}%)` : green(86, 36, 28 + t * 10));
  { // ใบตาล: พัดจากกลางล่าง
    const ox = 3.5 * cell, oy = cell * .96; for (let j = 0; j < 34; j++) { const a = -Math.PI / 2 + (j / 33 - .5) * 2.75; leaf(ox, oy, cell * (.5 + .4 * Math.cos((j / 33 - .5) * 2.4)), cell * .024, a, green(100, 17, 36 + (j % 2) * 8)); }
  }
  { const ox = 0, oy = cell * 2 - 3; for (let j = 0; j < 62; j++) { const x = ox + cell * (.12 + r() * .76), h = cell * (.3 + r() * .6), b = (r() - .5) * cell * .3; g.fillStyle = green(80, 40, 32); g.beginPath(); g.moveTo(x - 3, oy); g.quadraticCurveTo(x + b * .2, oy - h * .6, x + b, oy - h); g.quadraticCurveTo(x + b * .3, oy - h * .5, x + 3, oy); g.fill(); } }
  cluster(5, 120, .25, .016, t => green(78, 44, 30 + t * 15), .3);
  const im = g.getImageData(0, 0, W, H).data;       // เติมสีใบในจุดโปร่ง กันขอบดำตอนย่อ
  const avg = [[70, 92, 45], [76, 98, 46], [104, 82, 46], [104, 120, 92], [84, 110, 52], [84, 106, 46], [80, 100, 50], [80, 100, 50]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, A = im[i + 3] / 255; if (A < 1) { const a = avg[(x / cell | 0) + (y / cell | 0) * 4]; for (let k = 0; k < 3; k++) im[i + k] = im[i + k] * A + a[k] * (1 - A); } }
  const t = new THREE.DataTexture(new Uint8Array(im.buffer), W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}
