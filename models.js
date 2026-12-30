// แบบจำลองวัตถุทุกชนิด: buildModel(item, detail) detail=false ใช้ในโหมดปกติ, true ใช้ในโหมดสมจริง
import { Kit, rng } from './kit.js';
import { SCHOOL } from './models_school.js';

export function buildModel(it, detail) {
  const k = new Kit();
  (M[it.model] || SCHOOL[it.model])(k, it, detail);
  return k;
}

const FRAME = '#eef0ec', STEEL = '#9aa3a3', CONC = '#b3aca0';

// หน้าต่างบานเกล็ด/เลื่อน: กรอบ กระจก ขอบล่าง (หันไปทาง +z)
export function windowUnit(k, x, y, z, w, h, lit) {
  k.poly('glass', lit ? '#ffffff' : '#000000', [[x - w / 2, y, z + .02], [x + w / 2, y, z + .02], [x + w / 2, y + h, z + .02], [x - w / 2, y + h, z + .02]]);
  const t = .07;
  k.box('plain', FRAME, x, y - .06, z + .05, w + .24, .08, .16);
  k.box('plain', FRAME, x, y + h, z + .04, w + .14, .07, .08);
  const n = Math.max(1, Math.round(w / .8));
  for (let i = 0; i <= n; i++) k.box('plain', FRAME, x - w / 2 + w * i / n, y, z + .04, t, h, .08);
}
export function door(k, x, y, z, w = 1, h = 2.1, col = '#6f8f86') {
  k.box('plain', FRAME, x, y, z + .02, w + .16, h + .08, .06);
  k.box('plain', col, x, y, z + .05, w, h, .05);
}
// แถวหน้าต่าง/ประตูบนผนังยาว L ที่ระยะ z
function openings(k, L, y, z, wallH, r, o = {}) {
  const n = Math.max(1, Math.floor(L / (o.bay || 3))), s = L / n;
  for (let i = 0; i < n; i++) {
    const x = -L / 2 + s * (i + .5);
    if (o.doors && i % o.doors === 0) { door(k, x - s * .28, y, z); windowUnit(k, x + s * .16, y + 1, z, s * .4, Math.min(1.2, wallH - 1.6), r() < .45); }
    else windowUnit(k, x, y + 1, z, Math.min(1.9, s * .62), Math.min(1.25, wallH - 1.5), r() < .45);
  }
}

export function roof(k, it, w, d, y, D, ov = .75) {
  const rise = it.rise, col = it.roof, W = w / 2 + ov, Z = d / 2 + ov;
  if (it.type === 'gable') {
    const zAxis = it.axis === 'z';
    const draw = q => {
      const a = zAxis ? Z : W, b = zAxis ? W : Z, half = (zAxis ? w : d) / 2, s = rise / half, lo = y - ov * s, hi = y + rise;
      q.slab('roof', col, [[-a, lo, b], [a, lo, b], [a, hi, 0], [-a, hi, 0]], [1, 0, 0]);
      q.slab('roof', col, [[a, lo, -b], [-a, lo, -b], [-a, hi, 0], [a, hi, 0]], [1, 0, 0]);
      const e = (zAxis ? d : w) / 2;
      q.poly('wall', it.wall, [[e, y, half], [e, y, -half], [e, hi - .05, 0]]); q.poly('wall', it.wall, [[-e, y, -half], [-e, y, half], [-e, hi - .05, 0]]);
      if (D) { q.box('plain', col, 0, hi - .04, 0, a * 2, .12, .34); q.tube('plain', '#dfe4de', [-a, lo - .06, b + .06], [a, lo - .06, b + .06], .07, .07, 5); }
    };
    zAxis ? k.at(0, 0, 0, Math.PI / 2, draw) : draw(k);
  } else if (it.type === 'hip') {
    const long = w >= d, A = long ? W : Z, B = long ? Z : W, r = Math.max(0, A - B), s = rise / (B - ov), lo = y - ov * s, hi = y + rise;
    const draw = q => {
      q.slab('roof', col, [[-A, lo, B], [A, lo, B], [r, hi, 0], ...(r > .01 ? [[-r, hi, 0]] : [])], [1, 0, 0]);
      q.slab('roof', col, [[A, lo, -B], [-A, lo, -B], [-r, hi, 0], ...(r > .01 ? [[r, hi, 0]] : [])], [-1, 0, 0]);
      q.slab('roof', col, [[A, lo, B], [A, lo, -B], [r, hi, 0]], [0, 0, -1]);
      q.slab('roof', col, [[-A, lo, -B], [-A, lo, B], [-r, hi, 0]], [0, 0, 1]);
      if (D) for (const [sx, sz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) q.tube('plain', col, [A * sx, lo + .03, B * sz], [r * sx, hi + .03, 0], .09, .09, 5);
    };
    long ? draw(k) : k.at(0, 0, 0, Math.PI / 2, draw);
  } else {
    // เพิงหมาแหงน
    const split = it.roof2 ? 0 : Z;
    const h = z => y + rise * (.5 - z / (2 * Z));
    if (it.roof2) k.slab('roof', it.roof2, [[-W, h(split), split], [W, h(split), split], [W, h(-Z), -Z], [-W, h(-Z), -Z]], [1, 0, 0]);
    k.slab('roof', col, [[-W, h(Z), Z], [W, h(Z), Z], [W, h(it.roof2 ? split : -Z), it.roof2 ? split : -Z], [-W, h(it.roof2 ? split : -Z), it.roof2 ? split : -Z]], [1, 0, 0]);
  }
}

// มุขจั่วขวางฝั่งตะวันตกตามภาพโดรน
export function crossGable(k, it, w, d, H, ov) {
      const y = H + .18, hi = y + it.rise * .92, a = w / 2 + ov;
      k.at(0, 0, -d * .24, 0, q => {
        q.slab('roof', it.roof, [[0, hi, 0], [-a, hi, 0], [-a, y - .3, 3.6], [-.6, y + it.rise * .7, .9]], [1, 0, 0]);
        q.slab('roof', it.roof, [[-a, hi, 0], [0, hi, 0], [-.6, y + it.rise * .7, -.9], [-a, y - .3, -3.6]], [1, 0, 0]);
        q.poly('wall', it.wall, [[-w / 2 - .3, y - .2, -3.3], [-w / 2 - .3, y - .2, 3.3], [-w / 2 - .3, hi - .1, 0]]);
      });
}

const M = {
  block(k, it, D) {
    const ov = it.model === 'block' && it.w < 8 ? .5 : .8, w = it.w - ov * 2, d = it.d - ov * 2, H = it.wallH, r = rng(it.id.length * 97 + it.id.charCodeAt(0) * 13 + it.id.charCodeAt(1));
    k.box('concrete', CONC, 0, 0, 0, w + .5, .18, d + .5);
    if (it.open) {
      const nx = Math.max(2, Math.round(w / 4)), nz = Math.max(2, Math.round(d / 4));
      for (let i = 0; i <= nx; i++) for (const z of [-d / 2, d / 2]) k.box('plain', '#c8cfca', -w / 2 + w * i / nx, .18, z, .16, H, .16);
      for (let i = 1; i < nz; i++) for (const x of [-w / 2, w / 2]) k.box('plain', '#c8cfca', x, .18, -d / 2 + d * i / nz, .16, H, .16);
      k.box('wall', it.wall, 0, .18, -d / 2 + .1, w, H * .8, .16);
      k.box('wall', it.wall, -w / 2 + .1, .18, 0, .16, H * .8, d);
      if (D) { k.box('plain', '#7d6a52', w * .1, .18, -d * .2, w * .4, .75, .8); k.box('plain', '#5d7f86', -w * .25, .18, d * .1, 1.2, 1.1, .7); }
    } else {
      const bd = it.veranda ? d - 2.4 : d, bz = it.veranda ? -1.2 : 0;
      k.box('wall', it.wall, 0, .18, bz, w, H, bd);
      if (it.veranda) {
        const n = Math.round(w / 3.4);
        for (let i = 0; i <= n; i++) k.box('wall', '#e8ede6', -w / 2 + .12 + (w - .24) * i / n, .18, d / 2 - .15, .24, H, .24);
        if (D) for (let i = 0; i < n; i++) if (i !== (n >> 1)) k.box('wall', it.wall, -w / 2 + w * (i + .5) / n, .18, d / 2 - .15, w / n - .3, .75, .1);
      }
      if (D) {
        const fl = it.two ? 2 : 1;
        for (let f = 0; f < fl; f++) {
          const y = .18 + f * (H / fl), hh = H / fl;
          k.at(0, 0, bz, 0, q => { openings(q, w - .8, y, bd / 2, hh, r, { doors: f ? 0 : (w > 14 ? 3 : 2) }); });
          k.at(0, 0, bz, Math.PI, q => openings(q, w - .8, y, bd / 2, hh, r));
          k.at(0, 0, bz, Math.PI / 2, q => openings(q, bd - .8, y, w / 2, hh, r));
          k.at(0, 0, bz, -Math.PI / 2, q => openings(q, bd - .8, y, w / 2, hh, r));
        }
        if (it.two) k.box('plain', '#cfd8d2', 0, H / 2 + .1, 0, w + .16, .16, d + .16);
        k.box('plain', '#7a8a80', 0, .18, bz, w + .05, .28, bd + .05);
      }
    }
    roof(k, it, w, d, H + .18, D, ov);
    if (it.cross) crossGable(k, it, w, d, H, ov);
  },

  // อาคารเรียน 2 ชั้น: บันไดหัวท้ายทึบ ใต้ถุนโปร่ง ระเบียงหน้า หลังคากระเบื้องสีเทา
  long(k, it, D) {
    const w = it.w - 1.6, d = it.d - 1.8, F = 3.2, r = rng(77), T = '#8ccdb6', L = it.wall, end = 4.6, mid = w - end * 2, n = 8, s = mid / n;
    k.box('concrete', CONC, 0, 0, 0, w + 1, .22, d + 1);
    const cor = 2.3, rd = d - cor, rz = -cor / 2, y1 = .22, y2 = y1 + F;
    for (const e of [-1, 1]) k.box('wall', T, e * (w / 2 - end / 2), y1, 0, end, F * 2, d);
    k.box('wall', L, 0, y1, rz - rd * .2, mid, F, rd * .6);
    k.box('wall', L, 0, y2, rz, mid, F, rd);
    k.box('concrete', '#c4c4ba', 0, y2 - .16, 0, mid, .18, d, true);
    k.box('wall', T, 0, y2, d / 2 - .06, mid, .95, .12);
    for (let i = 0; i <= n; i++) { const x = -mid / 2 + s * i; k.box('wall', '#b4e3d2', x, y1, d / 2 - .16, .3, F * 2, .3); if (i % 2) k.box('wall', T, x, y1, d / 2 - 1.3, .22, F, 1.9); }
    if (D) {
      for (let i = 0; i < n; i++) {
        const x = -mid / 2 + s * (i + .5), z = rz + rd / 2;
        door(k, x - s * .3, y2, z, .95, 2.1, i % 2 ? '#4f8f7c' : '#5a9a86'); windowUnit(k, x + s * .17, y2 + .95, z, s * .46, 1.3, r() < .5);
        if (i % 2 === 0) windowUnit(k, x, y1 + 1, rz - rd * .2 + rd * .3, s * .6, 1.3, r() < .4);
        k.at(0, 0, 0, Math.PI, q => { windowUnit(q, x, y2 + .95, d / 2, s * .66, 1.35, r() < .4); windowUnit(q, x, y1 + 1, d / 2, s * .66, 1.35, false); });
        if (i % 3 === 1) k.box('plain', '#3d6fb0', x, y2 + .15, d / 2 + .02, 1.7, .6, .05);     // ป้ายน้ำเงินที่ระเบียง
        for (let j = 1; j < 6; j++) k.box('plain', '#e6efe9', -mid / 2 + s * (i + j / 6), y2 + .95, d / 2 - .06, .05, .16, .05);
      }
      k.box('plain', '#e6efe9', 0, y2 + 1.1, d / 2 - .06, mid, .06, .09);
      for (const e of [-1, 1]) { const x = e * (w / 2 - end / 2); for (const y of [y1 + 1.2, y2 + 1.2]) windowUnit(k, x, y, d / 2, 1.6, 1, r() < .5); door(k, x + e * 1.4, y1, d / 2, 1.1, 2.2, '#467f6e'); }
    }
    roof(k, { ...it, type: 'gable', axis: 'x', rise: 1.9 }, w, d, y2 + F, D, .95);
  },

  // อาคารใหญ่หลังคาเมทัลชีตสีขาวเทา มีปีกหลังคาด้านตะวันออก
  hall(k, it, D) {
    const w = it.w - 1.4, d = it.d - 1.4, H = 5, r = rng(12);
    k.box('concrete', CONC, 0, 0, 0, w + 1, .2, d + 1);
    k.box('wall', it.wall, 0, .2, 0, w, H, d);
    if (D) {
      for (const a of [Math.PI / 2, -Math.PI / 2]) k.at(0, 0, 0, a, q => { const n = 9; for (let i = 0; i < n; i++) { const x = -d / 2 + d * (i + .5) / n; windowUnit(q, x, 1.3, w / 2, 2.2, 1.3, r() < .4); q.box('wall', '#a8d3bf', x + d / n / 2, .2, w / 2 + .1, .35, H, .2); } });
      k.at(0, 0, 0, Math.PI, q => { for (const x of [-4, 0, 4]) door(q, x, .2, d / 2, 2.2, 2.6, '#5e8f7d'); q.box('wall', '#8fc9b0', 0, 3.4, d / 2 + .7, w * .8, .14, 1.6, true); });
      for (const x of [-4.5, 0, 4.5]) windowUnit(k, x, 1.3, d / 2, 2, 1.3, r() < .4);
    }
    roof(k, { ...it, type: 'gable', axis: 'z', rise: 2.5 }, w, d, H + .2, D, .9);
    // ปีกหลังคา
    const a = w / 2 + .5, b = a + 4.2, z0 = -d * .36, z1 = d * .42;
    k.slab('roof', '#e6e8e8', [[b, 3.3, z1], [b, 3.3, z0], [a, 4.3, z0], [a, 4.3, z1]], [0, 0, -1]);
    for (let i = 0; i <= 6; i++) k.tube('metal', STEEL, [b - .25, 0, z0 + (z1 - z0) * i / 6], [b - .25, 3.35, z0 + (z1 - z0) * i / 6], .06);
  },

  // ลานกีฬาหลังคาโค้ง: เสาเขียว โครงถักขาว พื้นสนามน้ำเงินเขียว
  dome(k, it, D) {
    const w = it.w, l = it.d, y = 6, rise = 3.3, n = 6;
    const pt = k.arch('roof', '#e3ebf0', w + 1.2, l + 1, y, rise, D ? 22 : 12);
    for (const s of [1, -1]) {       // หน้าจั่วโค้ง
      const z = s * (l / 2 + .35), a = pt.map(p => [p[0], p[1] - .1, z]);
      for (let i = 0; i < a.length - 1; i++) { const q = [[a[i][0], y - .35, z], [a[i + 1][0], y - .35, z], a[i + 1], a[i]]; k.poly('roof', '#cfdde8', s > 0 ? q : q.reverse(), [0, 1, 0]); k.poly('plain', '#b9c7d2', (s > 0 ? [...q].reverse() : [...q].reverse()).map(p => [p[0], p[1], p[2] - s * .06])); }
      k.box('plain', '#3f6fa8', 0, y - .5, z, w + 1.2, .3, .14, true);
    }
    for (let i = 0; i <= n; i++) {
      const z = -l / 2 + l * i / n;
      for (const s of [-1, 1]) {
        k.box('wall', '#e9eeea', s * w / 2, 1.5, z, .42, y - 1.5, .42); k.box('wall', '#2f8f63', s * w / 2, 0, z, .66, 1.5, .66);
      }
      if (D) {                        // โครงถัก
        const P = pt.filter((_, j) => j % 2 === 0);
        for (let j = 0; j < P.length - 1; j++) {
          const a = P[j], b = P[j + 1], q = .75;
          k.tube('metal', '#d6dbde', [a[0], a[1] - .2, z], [b[0], b[1] - .2, z], .06, .06, 4);
          k.tube('metal', '#d6dbde', [a[0], a[1] - .2 - q, z], [b[0], b[1] - .2 - q, z], .05, .05, 4);
          k.tube('metal', '#d6dbde', [a[0], a[1] - .2 - q, z], [b[0], b[1] - .2, z], .035, .035, 3);
        }
        k.tube('metal', '#d6dbde', [-w / 2, y - .1, z], [w / 2, y - .1, z], .05, .05, 4);
      }
    }
    for (const s of [-1, 1]) k.box('plain', '#c9d3d8', s * w / 2, y - .2, 0, .24, .26, l, true);
    // พื้นสนาม
    k.box('court', '#3d6a9e', 0, 0, 0, w - 1.2, .06, l - 1.2);
    k.box('court', '#3f8a68', 0, .06, 0, w - 4.4, .012, l - 5);
    const W = w - 4.4, L = l - 5, Y = .078, ln = (x, z, a, b) => k.box('plain', '#eef1ee', x, Y, z, a, .006, b);
    ln(0, 0, W, .1); for (const s of [-1, 1]) { ln(s * W / 2, 0, .1, L); ln(0, s * L / 2, W, .1); }
    ring(k, 0, Y, 0, 2.4, .1, 0, Math.PI * 2);
    for (const s of [-1, 1]) { ring(k, 0, Y, s * L / 2, 5, .1, s > 0 ? Math.PI : 0, Math.PI); goal(k, 0, .07, s * L / 2, 3, 2, s, D); }
  },

  stage(k, it, D) {
    const w = it.w, d = it.d;
    for (const s of [-1, 1]) { k.box('plain', '#eceee8', 0, 0, s * d / 2, w, .28, .16); k.box('plain', '#eceee8', s * w / 2, 0, 0, .16, .28, d); }
    k.box('concrete', '#a9b6cc', 0, 0, -d / 2 + .9, 5.2, .55, 2.6); k.box('concrete', '#a9b6cc', 0, 0, .6, 2.6, .55, 3);
    k.box('concrete', '#c3cad6', 0, .55, -d / 2 + .9, 4.6, .12, 2); k.box('concrete', CONC, 0, 0, 1.6, 3.6, .1, 2.6);
    k.tube('metal', '#eef0f0', [0, .5, .5], [0, 9, .5], .07, .045, 8); k.ball('metal', '#d6b04c', 0, 9.05, .5, .1, 8);
    const f = [['#a83238', 0], ['#eeeeea', 1], ['#2d3f73', 2], ['#2d3f73', 3], ['#eeeeea', 4], ['#a83238', 5]], hh = .25;
    for (const [c, i] of f) for (let j = 0; j < 6; j++) {
      const x0 = .05 + j * .38, x1 = x0 + .38, y = 8.75 - i * hh, wav = x => Math.sin(x * 2.6) * .14 * (x / 2) - x * .05;
      const q = [[x0, y - hh + wav(x0) * .4, .5 + wav(x0)], [x1, y - hh + wav(x1) * .4, .5 + wav(x1)], [x1, y + wav(x1) * .4, .5 + wav(x1)], [x0, y + wav(x0) * .4, .5 + wav(x0)]];
      k.poly('plain', c, q); k.poly('plain', c, [...q].reverse());
    }
    if (D) for (const x of [-4.4, 4.4]) { k.box('plain', '#e7e9ea', x, .5, -1.2, 1.3, .9, .5); k.tube('plain', '#8d938f', [x, 0, -1.2], [x, .5, -1.2], .05); }
  },

  field(k, it, D) {
    const L = 46, W = 21, Y = .03, ln = (x, z, a, b) => k.box('plain', '#dfe6d6', x, Y, z, a, .008, b);
    for (const s of [-1, 1]) {
      ln(s * L / 2, 0, .1, W); ln(0, s * W / 2, L, .1); ln(s * (L / 2 - 6), 0, .1, 11); ln(s * (L / 2 - 3), 5.5, 6, .1); ln(s * (L / 2 - 3), -5.5, 6, .1);
      k.at(s * L / 2, 0, 0, s * Math.PI / 2, q => goal(q, 0, 0, 0, 5, 2.1, 1, D));
    }
    ln(0, 0, .1, W); ring(k, 0, Y, 0, 3.5, .1, 0, Math.PI * 2);
    for (let i = 0; i < 4; i++) { const x = 2 + i * 6; k.box('plain', '#cfd4d2', x, .42, W / 2 + 2.6, 2.2, .07, .45, true); for (const e of [-.9, .9]) k.box('plain', '#a9aeac', x + e, 0, W / 2 + 2.6, .1, .42, .4); }
  },


  quonset(k, it, D) {
    const w = it.w - .6, l = it.d - .6, y = it.open ? .5 : 3, bays = it.open ? 3 : 1, bw = w / bays;
    k.box('concrete', CONC, 0, 0, 0, w + .4, .12, l + .4);
    for (let b = 0; b < bays; b++) k.at(-w / 2 + bw * (b + .5), 0, 0, 0, q => {
      const pt = q.arch('roof', it.roof, bw + (bays > 1 ? 0 : .8), l + .6, y, bays > 1 ? 3 : 2.4, D ? 14 : 8);
      for (const s of [1, -1]) { const z = s * l / 2; for (let i = 0; i < pt.length - 1; i++) { const c = [[pt[i][0], y - .2, z], [pt[i + 1][0], y - .2, z], [pt[i + 1][0], pt[i + 1][1] - .1, z], [pt[i][0], pt[i][1] - .1, z]]; q.poly('roof', it.wall, s > 0 ? c : c.reverse(), [0, 1, 0]); } }
    });
    if (!it.open) { k.box('wall', it.wall, 0, .12, 0, w, y - .1, l); if (D) { k.at(0, 0, 0, Math.PI, q => { q.box('plain', '#4a4f52', 0, .12, l / 2 + .02, 3.2, 2.5, .06); q.box('plain', '#e3e8ea', 0, 2.6, l / 2 + .04, 3.5, .16, .1); }); } }
    else for (const s of [-1, 1]) k.box('wall', it.wall, s * w / 2, 0, 0, .1, y + .2, l);
  },

  carport(k, it, D) {
    const w = it.w, d = it.d, r = rng(it.id.charCodeAt(1) * 7), n = Math.max(2, Math.round(w / 3.6));
    k.at(0, 0, 0, Math.PI / 2, q => q.arch('roof', it.roof, d, w, 2.7, .55, D ? 8 : 4));
    for (let i = 0; i <= n; i++) { const x = -w / 2 + .5 + (w - 1) * i / n; for (const z of [-d / 2 + .7, d / 2 - .7]) { k.tube('metal', STEEL, [x, 0, z], [x, 2.85, z], .055); } if (D) k.tube('metal', STEEL, [x, 2.72, -d / 2 + .3], [x, 2.72, d / 2 - .3], .045, .045, 4); }
    const cols = ['#e8eaeb', '#2b2f33', '#8f2f2f', '#9fa5a8', '#33506f'];
    for (let i = 0; i < (it.cars || 0); i++) k.at(-w / 2 + (i + .7) * (w / (it.cars + .4)), 0, 0, 0, q => car(q, r() < .5 ? 'pickup' : 'sedan', cols[r() * 5 | 0], D));
    if (D) for (let i = 0; i < 5; i++) moto(k, -w / 2 + 1 + r() * (w - 2), d / 2 - .9, cols[r() * 5 | 0]);
  },

  walk(k, it, D) {
    const P = it.pts, W = 1.25;
    for (let i = 0; i < P.length - 1; i++) {
      const [a, b] = [P[i], P[i + 1]], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
      k.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, Math.atan2(-dz, dx), q => {
        const l = L / 2 + .35;
        q.box('concrete', '#c9c3b8', 0, 0, 0, l * 2, .12, W * 2 - .3);
        for (const s of [-1, 1]) q.slab('roof', '#eceeea', s > 0 ? [[-l, 2.62, W], [l, 2.62, W], [l, 2.92, 0], [-l, 2.92, 0]] : [[l, 2.62, -W], [-l, 2.62, -W], [-l, 2.92, 0], [l, 2.92, 0]], [1, 0, 0], .06, '#c4cbc6');
        const n = Math.max(1, Math.round(L / 3.4));
        for (let j = 0; j <= n; j++) { const x = -L / 2 + L * j / n; for (const s of [-1, 1]) q.tube('metal', '#e3e6e2', [x, .1, s * (W - .25)], [x, 2.68, s * (W - .25)], .05, .05, 5); if (D) q.tube('metal', '#d5d9d5', [x, 2.6, -W + .2], [x, 2.6, W - .2], .04, .04, 4); }
      });
    }
  },

  sala(k, it, D) {
    const R = it.w / 2, n = 8, p = (r, y, i) => [Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r];
    for (let i = 0; i < n; i++) {
      k.poly('concrete', CONC, [p(R - .4, .3, i + 1), p(R - .4, .3, i), [0, .3, 0]]); k.poly('concrete', CONC, [p(R - .4, 0, i + 1), p(R - .4, 0, i), p(R - .4, .3, i), p(R - .4, .3, i + 1)]);
      const e = p(R, 2.6, i), f = p(R, 2.6, i + 1); k.slab('roof', it.roof, [f, e, [0, 4.3, 0]]);
      k.tube('plain', '#eceee9', p(R - .6, .3, i), p(R - .6, 2.75, i), .09, .09, 8);
      if (D && i !== 2) { const a = p(R - .75, .7, i), b = p(R - .75, .7, i + 1); k.tube('plain', '#8a6a4c', a, b, .12, .12, 4); }
      if (D) k.tube('plain', it.roof, p(R, 2.64, i), [0, 4.34, 0], .06, .06, 4);
    }
    k.ball('plain', it.roof, 0, 4.4, 0, .2, 8);
  },

  tank(k, it, D) {
    const h = it.h - 2.4;
    k.box('concrete', CONC, 0, 0, 0, 2.4, .3, 2.4);
    k.tube('wall', it.col, [0, .3, 0], [0, h, 0], .62, .5, D ? 18 : 10); k.tube('plain', it.col, [0, h - .8, 0], [0, h + .5, 0], .5, 1.1, D ? 18 : 10);
    k.ball('plain', it.ball, 0, h + 1.1, 0, 1.55, D ? 22 : 12, .9);
    if (D) { for (const x of [-.18, .18]) k.tube('metal', STEEL, [x, .3, .78], [x, h + .4, .72], .025, .025, 4); for (let y = .7; y < h; y += .45) k.tube('metal', STEEL, [-.18, y, .77], [.18, y, .77], .018, .018, 3); }
  },

  mast(k, it, D) {
    const H = it.h - 1, a = 1.7, b = .5, n = 15, cr = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    const P = (c, t) => { const r = a + (b - a) * t; return [c[0] * r, H * t, c[1] * r]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) {
      const c = cr[j], d = cr[(j + 1) % 4], u = i / n, v = (i + 1) / n, col = i % 4 < 2 ? '#c4574d' : '#e6e8e8';
      k.tube('metal', col, P(c, u), P(c, v), .07, .07, D ? 5 : 3); k.tube('metal', col, P(c, v), P(d, v), .035, .035, 3); k.tube('metal', col, P(i % 2 ? c : d, u), P(i % 2 ? d : c, v), .035, .035, 3);
    }
    k.tube('metal', '#e6e8e8', [0, H, 0], [0, H + 2.5, 0], .04);
    for (const [y, g] of [[H - 2, 0], [H - 2, 2.1], [H - 2, 4.2], [H - 6, 1], [H - 6, 3.1]]) k.at(0, 0, 0, g, q => q.box('plain', '#eef0f1', 0, y, .95, .32, 1.7, .16, true));
    k.box('concrete', CONC, 0, 0, 0, 4.4, .25, 4.4);
  },

  cars(k, it, D) { for (const [x, z, r, t, c] of it.list) k.at(x, 0, z, r, q => car(q, t, c, D)); },
};

export function ring(k, x, y, z, r, t, a0, len) {
  const n = 28; for (let i = 0; i < n; i++) { const a = a0 + len * i / n, b = a0 + len * (i + 1) / n, p = (q, g) => [x + Math.cos(g) * q, y + .008, z + Math.sin(g) * q]; k.poly('plain', '#eef1ee', [p(r + t, b), p(r + t, a), p(r, a), p(r, b)]); }
}
function goal(k, x, y, z, w, h, s, D) {
  for (const e of [-1, 1]) { k.tube('metal', '#f0f1ef', [x + e * w / 2, y, z], [x + e * w / 2, y + h, z], .05); if (D) { k.tube('metal', '#e0e2e0', [x + e * w / 2, y + h, z], [x + e * w / 2, y, z + s * 1.1], .025, .025, 4); } }
  k.tube('metal', '#f0f1ef', [x - w / 2, y + h, z], [x + w / 2, y + h, z], .05);
}
// รถยาวตามแกน z
function car(k, type, col, D) {
  const g = '#1c2227', wh = (x, z) => k.tube('plain', '#23262a', [x - .11, .33, z], [x + .11, .33, z], .33, .33, D ? 12 : 6);
  const cab = (z0, z1, y0, y1, w, sf, sb) => {      // ห้องโดยสารสอบ
    const a = w / 2, b = a - .16, F = z1 - sf, B = z0 + sb;
    k.poly('glass', '#000000', [[-a, y0, z1], [a, y0, z1], [b, y1, F], [-b, y1, F]]); k.poly('glass', '#000000', [[a, y0, z0], [-a, y0, z0], [-b, y1, B], [b, y1, B]]);
    k.poly('glass', '#000000', [[a, y0, z1], [a, y0, z0], [b, y1, B], [b, y1, F]]); k.poly('glass', '#000000', [[-a, y0, z0], [-a, y0, z1], [-b, y1, F], [-b, y1, B]]);
    k.box('paint', col, 0, y1 - .02, (F + B) / 2, b * 2 + .04, .07, F - B + .04);
  };
  if (type === 'truck') {
    k.box('paint', col, 0, .55, -1, 2.1, 2.5, 4.6); k.box('paint', '#e9ecee', 0, .45, 2.3, 1.95, 1, 1.7); cab(1.45, 3.15, 1.45, 2.25, 1.95, .35, .05);
    for (const x of [-.9, .9]) for (const z of [-2.2, 2.3]) wh(x, z); return;
  }
  const L = type === 'pickup' ? 5.1 : 4.4;
  k.box('paint', col, 0, .36, 0, 1.78, type === 'pickup' ? .62 : .5, L);
  if (type === 'pickup') { cab(-.6, 1.35, .98, 1.72, 1.7, .6, .15); if (D) k.box('plain', '#3a3f43', 0, .97, -1.65, 1.5, .02, 1.7); }
  else cab(-1.5, 1.2, .86, 1.42, 1.66, .75, .7);
  for (const x of [-.84, .84]) for (const z of [-L * .31, L * .31]) wh(x, z);
  if (D) { for (const x of [-.62, .62]) { k.box('plain', '#f4f4ee', x, .62, L / 2, .36, .16, .04); k.box('plain', '#a02a2a', x, .62, -L / 2, .3, .18, .04); } k.box('plain', g, 0, .36, L / 2, 1.5, .18, .05); }
}
function moto(k, x, z, col) {
  k.at(x, 0, z, 0, q => { for (const e of [-.6, .6]) q.tube('plain', '#202326', [-.05, .3, e], [.05, .3, e], .3, .3, 8); q.box('paint', col, 0, .4, 0, .26, .36, .9); q.box('plain', '#2a2d30', 0, .76, -.2, .26, .1, .7); q.tube('plain', '#2a2d30', [-.3, 1.02, .42], [.3, 1.02, .42], .025, .025, 4); });
}
