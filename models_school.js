// โมเดลตามภาพถ่ายจริง: ป้ายโรงเรียน ประตูและรั้ว อาคารทรงไทย อาคาร 3 สามชั้น ห้องน้ำ สนามบาส Learning Center
import { ring, windowUnit, door, roof, crossGable } from './models.js';
const WHITE = '#f1f2ee', TEAL = '#3d9a8d', DEEP = '#1f6b60', CREAM = '#eef2df', IRON = '#23272a', WOOD = '#8b5e3f', STONE = '#a89788', CONC = '#b3aca0';

// แผ่นหลายเหลี่ยมนูนในระนาบ xy ยืดหนาตามแกน z
function ext(k, m, col, pts, z0, z1) { k.poly(m, col, pts.map(p => [p[0], p[1], z1])); k.poly(m, col, [...pts].reverse().map(p => [p[0], p[1], z0])); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; k.poly(m, col, [[p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]]); }); }
const arc = (x, y, r, n = 16, a0 = 0, a1 = Math.PI) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; });
const quad = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// หน้าต่างกรอบดำ
function bwin(k, x, y, z, w, h, n) { k.poly('glass', '#ffffff', [[x - w / 2, y, z + .02], [x + w / 2, y, z + .02], [x + w / 2, y + h, z + .02], [x - w / 2, y + h, z + .02]]); for (const [a, b, c, d] of [[x, y - .04, w + .14, .08], [x, y + h - .04, w + .14, .08]]) k.box('plain', IRON, a, b, z + .04, c, d, .09); for (let i = 0; i <= n; i++) k.box('plain', IRON, x - w / 2 + w * i / n, y, z + .04, .07, h, .08); }
const pillar = (k, x, z, h, w = .46, globe) => { k.box('wall', WHITE, x, 0, z, w, h, w); k.box('plain', WHITE, x, h, z, w + .14, .1, w + .14); k.box('plain', WHITE, x, h + .1, z, w + .24, .08, w + .24); if (globe) { k.tube('metal', IRON, [x, h + .18, z], [x, h + .3, z], .05); k.ball('lamp', '#f7f6ee', x, h + .47, z, .19, 14); } };

const RED = '#d6503f', YEL = '#f0c23c', BLU = '#3f86c4', GRN = '#58a65c';

export const SCHOOL = {
  // อาคารอนุบาล 2 ห้อง: ด้านหน้า (หันเข้าโดม) เป็นกระจกใสทั้งแนว เห็นห้องเรียนข้างใน
  kinder(k, it, D) {
    const ov = .8, w = it.w - 1.6, d = it.d - 1.6, H = it.wallH, B = .3, W = d, E = w / 2, g = E - 2, bk = -E;
    k.box('concrete', CONC, 0, 0, 0, w + .6, B, d + .6);
    k.at(0, 0, 0, Math.PI / 2, q => {
      q.box('wall', it.wall, 0, B, bk + .1, W, H, .2); for (const s of [-1, 1]) q.box('wall', it.wall, s * (W / 2 - .1), B, (g + bk) / 2, .2, H, g - bk); q.box('wall', '#f4efdc', 0, B, (g + bk) / 2, .16, H, g - bk);
      q.box('court', '#d9b98a', 0, B, (g + bk) / 2, W - .4, .02, g - bk - .2); q.box('wall', it.wall, 0, B + 2.75, g, W, H - 2.75, .2);
      const n = 12, u = (W - .4) / n;                                   // กรอบกระจกหน้า
      for (let i = 0; i <= n; i++) q.box('plain', WHITE, -W / 2 + .2 + u * i, B, g, .08, 2.75, .1); for (const y of [0, 2.12, 2.69]) q.box('plain', WHITE, 0, B + y, g, W - .3, .07, .11);
      const G = [[-W / 2 + .2, B, g], [W / 2 - .2, B, g], [W / 2 - .2, B + 2.75, g], [-W / 2 + .2, B + 2.75, g]]; if (D) q.poly('clear', '#cfe6ea', G);
      for (const s of [-1, 1]) for (const e of [-.12, .12]) q.box('metal', '#8a9092', s * W / 4 + e, B + .9, g + .08, .03, .45, .04);
      for (let i = 0; i <= 4; i++) { const x = -W / 2 + .15 + (W - .3) * i / 4; q.box('wall', [RED, YEL, BLU, GRN, RED][i], x, B, E - .15, .26, H, .26); }
      q.box('plain', WHITE, 0, B + 2.42, E - .02, 3.1, 1.12, .06, true); q.panel('kinder', [[-1.48, B + 2.47, E + .02], [1.48, B + 2.47, E + .02], [1.48, B + 3.49, E + .02], [-1.48, B + 3.49, E + .02]], [-1.48, B + 2.47, 1.48, B + 3.49]);
      for (const s of [-1, 1]) {
        const c = s * W / 4, col = s < 0 ? [RED, YEL, BLU] : [GRN, BLU, YEL]; q.box('plain', '#2f5a48', c, B + .8, bk + .24, 3, 1.15, .05, true); q.box('court', s < 0 ? '#5f9fc9' : '#8cbf74', c, B + .02, bk + 1.7, 3.6, .02, 2);
        if (!D) continue;
        q.ball('lamp', '#fff3d8', c, B + 2.9, (g + bk) / 2, .13, 8); q.at(0, 0, 0, Math.PI, r => { windowUnit(r, -c - 2.7, 1.3, -bk, 1.1, 1.3, true); windowUnit(r, -c + 2.7, 1.3, -bk, 1.1, 1.3, true); });
        for (let i = 0; i < 4; i++) { const x = c + (i % 2 ? 1.6 : -1.6), z = g - 1.5 - (i >> 1) * 2.1; q.tube('plain', col[i % 3], [x, B + .46, z], [x, B + .5, z], .55, .55, 12); q.tube('plain', WHITE, [x, B, z], [x, B + .46, z], .06, .06, 5); q.poly('plain', col[i % 3], Array.from({ length: 10 }, (_, j) => [x + Math.cos(-j / 10 * 6.283) * .55, B + .505, z + Math.sin(-j / 10 * 6.283) * .55])); for (let j = 0; j < 4; j++) { const a = j * 1.571 + .78, X = x + Math.cos(a) * .85, Z = z + Math.sin(a) * .85; q.box('plain', col[(i + j) % 3], X, B, Z, .28, .28, .28); } }
        for (let i = 0; i < 6; i++) q.box('plain', [RED, YEL, BLU, GRN][i % 4], s * (W / 2 - .45), B + (i % 2) * .4, bk + 1.4 + (i >> 1) * .7, .4, .38, .66);
      }
    });
    k.box('concrete', '#c9c3b8', E + .5, 0, 0, .7, .15, 6);
    roof(k, it, w, d, H + B, D, ov); crossGable(k, it, w, d, H + B - .18, ov);
  },

  // สนามเด็กเล่นปฐมวัย: ลานโล่ง พื้นยาง ของเล่นสนามทั่วไป
  play(k, it, D) {
    const W = it.w, L = it.d, T = '#8a9092', Y = .13, P = 'plain';
    k.box('concrete', '#b9b4a8', 0, 0, 0, W, .08, L); k.box('court', '#4d9a78', 0, .08, 0, W - .3, .04, L - .3); const spot = (x, z, r, c) => k.poly('court', c, Array.from({ length: 24 }, (_, i) => [x + Math.cos(-i / 24 * 6.283) * r, Y, z + Math.sin(-i / 24 * 6.283) * r])); spot(-2.2, -2, 2.1, '#d98a45'); spot(2.4, 2.4, 1.7, '#5f9fc9'); spot(-2.9, 2.9, 1.2, '#e0bd4a');
    // หลังคาคลุมทรงเดิม ตั้งบนเสา ไม่มีผนัง เว้นเสากลางฝั่งทางเข้า
    const e = W / 2 - .75, H = 4.4; for (const [x, z] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [-1, 1], [0, 1], [1, 1]]) { k.box('wall', '#eef0ea', x * e, .1, z * e, .26, H - .3, .26); k.box(P, [RED, YEL, BLU, GRN][(x + 2 * z + 5) % 4], x * e, .1, z * e, .32, 1.1, .32); }
    for (const s of [-1, 1]) { k.box(P, WHITE, s * e, H - .36, 0, .2, .22, e * 2, true); k.box(P, WHITE, 0, H - .36, s * e, e * 2, .22, .2, true); } k.box(P, WHITE, 0, H - .3, 0, e * 2, .16, .14, true); if (D) k.ball('lamp', '#fff3d8', 0, H - .42, 0, .12, 8);
    roof(k, it, e * 2, e * 2, H, D, .75);
    // หอสไลเดอร์
    for (const x of [-3.6, -2.2]) for (const z of [-3.4, -2]) k.tube('metal', BLU, [x, .1, z], [x, 2.5, z], .06, .06, 8); k.box(P, YEL, -2.9, 1.15, -2.7, 1.5, .1, 1.5, true);
    for (const s of [-1, 1]) k.slab(P, RED, s > 0 ? [[-1.95, 2.45, -1.75], [-1.95, 2.45, -3.65], [-2.9, 3.1, -3.65], [-2.9, 3.1, -1.75]] : [[-3.85, 2.45, -3.65], [-3.85, 2.45, -1.75], [-2.9, 3.1, -1.75], [-2.9, 3.1, -3.65]], undefined, .06, RED);
    k.box(P, GRN, -3.62, 1.25, -2.7, .06, .6, 1.4); k.box(P, GRN, -2.9, 1.25, -3.42, 1.4, .6, .06);
    k.slab(P, YEL, [[.2, .32, -2.35], [.2, .32, -3.05], [-2.15, 1.25, -3.05], [-2.15, 1.25, -2.35]], undefined, .06, YEL); for (const z of [-2.33, -3.07]) k.tube(P, RED, [.25, .42, z], [-2.15, 1.4, z], .06, .06, 6);
    for (let i = 0; i < 4; i++) k.box(P, BLU, -2.9, .1, -1.05 - i * .28, 1, .26 * (i + 1), .28);
    // ชิงช้า
    for (const z of [-3.6, -.6]) for (const e of [-.8, .8]) k.tube('metal', RED, [3 + e, .1, z], [3, 2.2, z], .05, .05, 7); k.tube('metal', RED, [3, 2.2, -3.6], [3, 2.2, -.6], .05, .05, 7);
    for (const z of [-2.8, -1.4]) { for (const e of [-.22, .22]) k.tube('metal', T, [3, 2.2, z + e], [3, .5, z + e], .012, .012, 4); k.box(P, z < -2 ? YEL : BLU, 3, .45, z, .24, .06, .52, true); }
    // ไม้กระดก
    k.box(P, RED, .2, .1, .9, .26, .42, .3); k.at(.2, .55, .9, 0, q => { q.tube(P, GRN, [-1.35, -.18, 0], [1.35, .18, 0], .07, .07, 6); for (const s of [-1, 1]) { q.box(P, YEL, s * 1.2, s * .16 + .06, 0, .32, .05, .3); q.tube('metal', T, [s * .92, s * .13, 0], [s * .92, s * .13 + .3, 0], .02, .02, 5); q.tube('metal', T, [s * .92, s * .13 + .3, -.15], [s * .92, s * .13 + .3, .15], .02, .02, 5); } });
    // ม้าโยกสปริงและเห็ดนั่ง
    [[1.9, 2.1, RED], [3.2, 2.9, BLU]].forEach(([x, z, c]) => { k.tube('metal', T, [x, .1, z], [x, .42, z], .1, .1, 8); k.box(P, c, x, .42, z, .75, .3, .22, true); k.box(P, c, x + .38, .6, z, .24, .4, .2); k.box(P, YEL, x - .05, .72, z, .34, .06, .24); k.tube('metal', T, [x + .25, .86, z - .2], [x + .25, .86, z + .2], .02, .02, 5); });
    [[.3, 3.4, RED], [1.1, 3.8, YEL], [-.5, 2.7, GRN]].forEach(([x, z, c]) => { k.tube(P, '#efeadd', [x, .1, z], [x, .36, z], .1, .12, 7); k.ball(P, c, x, .36, z, .27, 10, .55); });
    // บ่อทราย
    k.box('concrete', '#dcc48e', -2.9, .1, 2.9, 2, .12, 2); for (const s of [-1, 1]) { k.box(P, BLU, -2.9 + s * 1.05, .1, 2.9, .14, .24, 2.24); k.box(P, BLU, -2.9, .1, 2.9 + s * 1.05, 2.24, .24, .14); } if (D) { k.tube(P, RED, [-2.5, .22, 2.6], [-2.5, .4, 2.6], .08, .11, 8); k.ball('concrete', '#dcc48e', -3.2, .2, 3.1, .3, 8, .6); }
    // รั้วเตี้ยหลากสี เว้นทางเข้าทิศตะวันออก
    const C = [RED, YEL, BLU, GRN], n = Math.round(L / .5), m = D ? 1 : 2; for (let i = 0; i <= n; i += m) { const t = -L / 2 + L * i / n; k.box(P, C[i / m % 4], -W / 2, .08, t, .07, .72, .16); k.box(P, C[i / m % 4], t, .08, L / 2, .16, .72, .07); if (Math.abs(t) > .9) k.box(P, C[i / m % 4], W / 2, .08, t, .07, .72, .16); } for (const y of [.3, .58]) { k.box(P, WHITE, -W / 2, y, 0, .04, .06, L); k.box(P, WHITE, 0, y, L / 2, W, .06, .04); for (const s of [-1, 1]) k.box(P, WHITE, W / 2, y, s * (L / 4 + .45), .04, .06, L / 2 - .9); }
  },

  // ลานนั่งเล่น: เหลือเสากับหลังคา โล่งทุกด้าน ม้านั่งใต้อาคาร
  sit(k, it, D) {
    const ov = .5, w = it.w - 1, d = it.d - 1, H = it.wallH, n = 4;
    k.box('concrete', '#c4bdb0', 0, 0, 0, w + .5, .18, d + .5);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) { const z = -d / 2 + .15 + (d - .3) * i / n; k.box('wall', '#eef0ea', s * (w / 2 - .12), .18, z, .24, H, .24); k.box('wall', '#3d9a8d', s * (w / 2 - .12), .18, z, .27, .6, .27); }
    for (const s of [-1, 1]) k.box('plain', WHITE, s * (w / 2 - .12), H, 0, .16, .18, d, true); for (let i = 0; i <= n; i++) k.box('plain', WHITE, 0, H, -d / 2 + .15 + (d - .3) * i / n, w, .16, .14, true);
    const bench = (x, z, r) => k.at(x, .18, z, r, q => { for (const e of [-.14, .02, .18]) q.box('wood', '#a9714a', 0, .42, e, 1.7, .05, .13, true); for (const y of [.62, .8]) q.box('wood', '#a9714a', 0, y, -.24, 1.7, .12, .04, true); for (const e of [-.7, .7]) { q.box('metal', IRON, e, 0, 0, .06, .42, .42); q.box('metal', IRON, e, .42, -.22, .06, .5, .05); } });
    for (let i = 0; i < n; i++) { const z = -d / 2 + d * (i + .5) / n; bench(-w / 2 + .5, z, Math.PI / 2); bench(w / 2 - .5, z, -Math.PI / 2); }
    for (const z of [-d / 4, d / 4]) { k.box('wood', '#8a5a38', 0, .86, z, .8, .07, 2, true); for (const e of [-.7, .7]) k.box('plain', IRON, 0, .18, z + e, .5, .68, .07); for (const s of [-1, 1]) { k.box('wood', '#a9714a', s * .75, .58, z, .32, .06, 1.9, true); for (const e of [-.7, .7]) k.box('plain', IRON, s * .75, .18, z + e, .28, .4, .06); } }
    if (D) for (const z of [-d / 4, d / 4]) k.ball('lamp', '#fff3d8', 0, H - .12, z, .1, 8);
    roof(k, { ...it, wall: '#e9efe6' }, w, d, H + .18, D, ov);
  },

  sign(k, it, D) {
    const T = .28;
    // ผนังหินกรวดล้าง: ปีกซ้าย ตัวกลางยกชั้น โค้งบน ปีกขวา
    ext(k, 'concrete', STONE, [[-4.9, 0], [-3.1, 0], [-3.1, 2.62], [-4.9, 2.18]], -T, T); ext(k, 'concrete', STONE, quad(-3.1, 0, 3.1, 2.62), -T, T); ext(k, 'concrete', STONE, quad(-2.3, 2.62, 2.5, 2.9), -T, T); ext(k, 'concrete', STONE, [[4.5, 0], [4.5, 2.2], [3.1, 2.62], [3.1, 0]], -T, T);
    ext(k, 'concrete', STONE, arc(.35, 2.6, 1.16, D ? 22 : 12), -T, T); k.box('concrete', '#9a8b7d', -.2, 0, 0, 9.8, .16, .9);
    const fr = (p, q) => { ext(k, 'plain', '#e9e7e0', p, T, T + .035); return q; };
    fr(quad(-2.86, .62, 2.86, 2.40)); k.panel('school', quad(-2.76, .70, 2.76, 2.32).map(p => [...p, T + .045]), [-2.76, .70, 2.76, 2.32]);
    fr(arc(.35, 2.40, .90, 18)); k.panel('crest', arc(.35, 2.32, .84, 18).map(p => [...p, T + .046]), [-.49, 2.32, 1.19, 3.16]);
    fr([[-4.66, .5], [-3.32, .5], [-3.32, 2.36], [-4.66, 2.04]]); k.panel('motto', [[-4.58, .56], [-3.4, .56], [-3.4, 2.27], [-4.58, 1.99]].map(p => [...p, T + .045]), [-4.58, .3, -3.4, 2.3]);
    fr([[3.36, .5], [4.28, .5], [4.28, 2.08], [3.36, 2.36]]); k.panel('slogan', [[3.43, .56], [4.21, .56], [4.21, 2.03], [3.43, 2.27]].map(p => [...p, T + .045]), [3.43, .34, 4.21, 2.3]);
    k.box('plain', '#14161b', 0, .26, T + .02, 5.7, .2, .03);
    // เสารั้วขาวต่อจากป้ายไปทางตะวันออก
    for (let i = 0; i < 6; i++) pillar(k, -5.45 - i * .62, -.05, 1.75, .4);
  },

  gate(k, it, D) {
    pillar(k, -2.75, 0, 1.95, .5, true); pillar(k, 2.75, 0, 1.95, .5, true); pillar(k, 4.05, 0, 1.95, .5, true);
    for (let i = 0; i < 4; i++) pillar(k, -3.42 - i * .62, 0, 1.75, .4);
    // ประตูเล็กเหล็กดัดยอดโค้ง และบานใหญ่เปิดพับไว้ข้างทาง
    const bars = (q, x0, x1, h, top) => { const n = Math.round((x1 - x0) / .16); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, u = (x - (x0 + x1) / 2) / ((x1 - x0) / 2); q.tube('metal', IRON, [x, .1, 0], [x, h + top * Math.sqrt(Math.max(0, 1 - u * u)), 0], .016, .016, 4); } for (const y of [.14, h * .55, h]) q.tube('metal', IRON, [x0, y, 0], [x1, y, 0], .024, .024, 4); };
    k.at(0, 0, 0, 0, q => bars(q, 3.05, 3.76, 1.6, .5));
    k.at(2.45, 0, -.35, Math.PI / 2 - .12, q => bars(q, 0, 2.6, 1.55, .55));
    if (D) k.box('metal', '#5a4a40', 0, .05, 0, 5.2, .02, .06);
    // รั้วตาข่ายเขียวริมถนนฝั่งตะวันตก
    const L = 14; k.box('wall', '#b9d3c8', 4.35 + L / 2, 0, -.05, L, .4, .16); for (let i = 0; i <= 7; i++) k.box('plain', TEAL, 4.4 + L * i / 7, .4, -.05, .09, .95, .09); for (const y of [.62, .88, 1.14, 1.3]) k.box('plain', '#6fae9f', 4.35 + L / 2, y, -.05, L, .035, .03);
  },

  thai(k, it, D) {
    const w = 4.2, d = 4.2, B = 1.05, H = 2.7, TILE = '#c4553c', TR = '#7d4a3c';
    k.box('concrete', '#6d6a66', 0, 0, 0, w + .7, B, d + .7);
    for (let i = 0; i < 5; i++) k.box('concrete', '#5d5b58', 0, 0, d / 2 + .5 + i * .32, 2.6, B - .2 * (i + 1), .34);
    k.box('wall', '#e6d29c', 0, B, -.7, w, H, d - 1.4); for (const x of [-w / 2 + .16, w / 2 - .16]) k.box('wall', '#e6d29c', x, B, d / 2 - .16, .32, H, .32); k.box('wall', '#e6d29c', 0, B + H - .45, d / 2 - .16, w, .45, .3);
    if (D) { k.box('plain', '#8a6a3e', 0, B, -.05 + .1, 1.7, .8, .6); k.box('plain', '#d8b24c', 0, B + .8, .05, 1.3, .12, .5); k.at(0, 0, 0, Math.PI / 2, q => windowUnit(q, .4, B + .9, w / 2, 1.5, 1.2, true)); k.at(0, 0, 0, -Math.PI / 2, q => windowUnit(q, -.4, B + .9, w / 2, 1.5, 1.2, true)); for (const x of [-1.45, 1.45]) k.tube('metal', '#4a4f52', [x, B + .5, d / 2 + .2], [x, .7, d / 2 + 1.9], .03, .03, 5); }
    // หลังคาชั้นล่างปีกนก ชั้นบนจั่วชันพร้อมปั้นลม
    const y = B + H, o = 1.0, a = w / 2 + o, b = w / 2 - .1, lo = y - .25, hi = y + .62;
    for (let i = 0; i < 4; i++) k.at(0, 0, 0, i * Math.PI / 2, q => { q.slab('roof', TILE, [[-a, lo, a], [a, lo, a], [b, hi, b], [-b, hi, b]], [1, 0, 0], .1, '#e9e2d2'); q.box('plain', TR, 0, lo - .2, a - .04, a * 2, .2, .08); });
    const g = b + .35, top = hi + 2.5, z = b + .55;
    k.slab('roof', TILE, [[-g, hi - .12, -z], [-g, hi - .12, z], [0, top, z], [0, top, -z]], [0, 0, 1]); k.slab('roof', TILE, [[g, hi - .12, z], [g, hi - .12, -z], [0, top, -z], [0, top, z]], [0, 0, -1]);
    for (const s of [1, -1]) k.at(0, 0, 0, s > 0 ? 0 : Math.PI, q => {
      q.poly('wall', '#efe9dc', [[-b, hi, z - .4], [b, hi, z - .4], [0, top - .25, z - .4]]);
      for (const e of [-1, 1]) { q.tube('plain', TR, [e * (g + .12), hi - .2, z], [0, top + .05, z], .13, .11, 5); q.tube('plain', TR, [e * (g + .1), hi - .2, z], [e * (g + .42), hi + .22, z], .1, .02, 5); }
      q.tube('plain', TR, [0, top, z], [0, top + .55, z + .2], .11, .06, 5); q.tube('plain', TR, [0, top + .55, z + .2], [0, top + 1.05, z + .08], .06, .01, 5);
    });
  },

  // อาคาร 3: สามชั้น ผนังครีม คาน-เสาเขียวน้ำทะเล กันสาดกระเบื้องทุกชั้น จั่วกลาง
  front(k, it, D) {
    const w = it.w - 2.2, d = it.d - 2.2, F = 3.4, b0 = .35, H = F * 3, f2 = d / 2, cor = 2.1, end = 8, mid = 3.4, G = it.roof;
    k.box('concrete', CONC, 0, 0, 0, w + 1.6, b0, d + 1.8); k.box('wall', CREAM, 0, b0, -cor / 2, w, H, d - cor);
    const bays = [[-w / 2, -w / 2 + end, -1], [-mid, mid, 0], [w / 2 - end, w / 2, 1]];
    for (const [a, b] of bays) k.box('wall', CREAM, (a + b) / 2, b0, f2 - cor / 2, b - a, H, cor);
    for (let f = 1; f <= 3; f++) k.box('wall', TEAL, 0, b0 + f * F - .42, 0, w + .1, .42, d + .1, true);
    const post = (x, z) => k.box('wall', DEEP, x, b0, z, .34, H, .34); for (const [a, b] of bays) for (const x of [a + .1, (a + b) / 2, b - .1]) post(x, f2); for (const x of [-w / 2 + .1, w / 2 - .1]) { post(x, -f2); post(x, f2 - cor - .6); } for (let i = 1; i < 8; i++) post(-w / 2 + w * i / 8, -f2);
    const gaps = [[-w / 2 + end, -mid], [mid, w / 2 - end]];
    for (let f = 0; f < 3; f++) {
      const y = b0 + f * F;
      for (const [a, b] of gaps) {                 // ระเบียงทางเดิน
        const c = (a + b) / 2, L = b - a; if (f) { k.box('wall', CREAM, c, y, f2 - .06, L, .5, .12); if (D) { for (const e of [.72, 1.0]) k.box('plain', WHITE, c, y + e, f2 - .06, L, .045, .05); const n = Math.round(L / .5); for (let i = 0; i <= n; i++) k.box('plain', WHITE, a + L * i / n, y + .5, f2 - .06, .035, .52, .04); } }
        if (D) { const z = f2 - cor; door(k, c - 1.1, y, z, .95, 2.1, '#5b7f76'); windowUnit(k, c + .9, y + 1, z, 1.7, 1.3, true); }
      }
      if (D) {
        const unit = (q, x, z, W, lit) => { windowUnit(q, x, y + .95, z, W, 1.25, lit); windowUnit(q, x, y + 2.32, z, W, .5, lit); };
        bays.forEach(([a, b], i) => { const h = (b - a) / 2; unit(k, a + h / 2, f2, h - .6, (f + i) % 2 === 0); unit(k, b - h / 2, f2, h - .6, (f + i) % 3 === 0); });
        k.at(0, 0, 0, Math.PI, q => { for (let i = 0; i < 8; i++) unit(q, -w / 2 + w * (i + .5) / 8, f2, w / 8 - .7, (i + f) % 3 === 0); });
        for (const s of [1, -1]) k.at(0, 0, 0, s * Math.PI / 2, q => unit(q, -s * (f2 - cor / 2 - .15), w / 2, 1.7, f === 1));
      }
      if (f) for (const [a, b, e] of bays) {       // กันสาดกระเบื้องหน้าชุดหน้าต่าง โอบมุมด้านนอก
        const o = 1.5, lo = y - .1, hi = y + .62, L = e < 0 ? a - o : a - .5, R = e > 0 ? b + o : b + .5, sof = '#ece7d8';
        k.slab('roof', G, [[L, lo, f2 + o], [R, lo, f2 + o], [e > 0 ? b : R, hi, f2], [e < 0 ? a : L, hi, f2]], [1, 0, 0], .16, sof);
        if (e) { const X = e * w / 2, Z = f2 - 3; const p = [[X + e * o, lo, f2 + o], [X + e * o, lo, Z], [X, hi, Z], [X, hi, f2]]; k.slab('roof', G, e > 0 ? p : p.reverse(), [0, 0, 1], .16, sof); }
        if (D) { k.tube('plain', '#f4f4f0', [L, lo - .04, f2 + o + .05], [R, lo - .04, f2 + o + .05], .08, .08, 5); if (e) k.tube('plain', '#f4f4f0', [e * (w / 2 + o + .05), lo - .04, f2 + o], [e * (w / 2 + o + .05), lo - .04, f2 - 3], .08, .08, 5); for (const x of [a + .1, b - .1]) { k.tube('plain', '#f4f4f0', [x, lo - .1, f2 + o], [x, lo - .85, f2 + .24], .045, .045, 5); k.tube('plain', '#f4f4f0', [x, lo - .85, f2 + .24], [x, y - F + .1, f2 + .24], .045, .045, 5); } }
      }
    }
    const y = b0 + H; roof(k, { ...it, type: 'hip', rise: 3 }, w, d, y, D, 1.5);
    const z = f2 + 1.3, g = 4.4, hi = y + 2.75, lo = y - .5;
    k.slab('roof', G, [[-g, lo, 2], [0, hi, 0], [0, hi, z], [-g, lo, z]].reverse(), [0, 0, 1]); k.slab('roof', G, [[g, lo, z], [g, lo, 2], [0, hi, 0], [0, hi, z]], [0, 0, 1]);
    k.poly('wall', '#bcd8cf', [[-g + .5, lo + .25, z - .3], [g - .5, lo + .25, z - .3], [0, hi - .18, z - .3]]); for (const e of [-1, 1]) k.tube('plain', '#5a3a30', [e * g, lo - .02, z], [0, hi, z], .1, .1, 5);
  },

  wc(k, it, D) {
    const w = it.w - 1, d = it.d - 1, H = 2.9, men = it.sex === 'men', C = men ? '#4f7fb0' : '#c9788f', f = d / 2;
    k.box('concrete', CONC, 0, 0, .35, w + 1, .2, d + 1.5); k.box('wall', '#eef0ea', 0, .2, 0, w, H, d); k.box('plain', C, 0, .2, 0, w + .06, .95, d + .06);
    for (const x of [-w * .30, w * .30]) { k.box('plain', '#2c3336', x, .2, f + .03, 1.05, 2.15, .04); if (D) for (const e of [-.56, .56]) k.box('plain', WHITE, x + e, .2, f + .05, .08, 2.2, .1); }
    k.box('wall', '#e3e6df', 0, .2, f + .95, w * .42, 1.95, .12);        // กำแพงบังตา
    k.panel(it.sex, [[-.6, .75, f + 1.03], [.6, .75, f + 1.03], [.6, 1.95, f + 1.03], [-.6, 1.95, f + 1.03]], [-.6, .75, .6, 1.95]);
    if (D) { for (const a of [0, Math.PI]) k.at(0, 0, 0, a, q => { for (let i = 0; i < 5; i++) if (a || i !== 2) windowUnit(q, -w / 2 + w * (i + .5) / 5, 2.5, f, w / 5 - .35, .38, true); }); for (const a of [-1, 1]) k.at(0, 0, 0, a * Math.PI / 2, q => windowUnit(q, 0, 2.5, w / 2, 1.6, .38, true)); k.ball('plain', '#5f8fbd', w / 2 + .75, .95, -f + .6, .6, 12, 1.25); }
    roof(k, { ...it, type: 'gable', axis: 'x', rise: 1.35, wall: '#eef0ea' }, w, d, H + .2, D, .6);
  },

  // ห้องน้ำครู: หลังเดียวแบ่งครึ่ง มองจากด้านหน้า ชายอยู่ซ้าย หญิงอยู่ขวา
  wct(k, it, D) {
    const w = it.w - 1, d = it.d - 1, H = 2.8, f = d / 2;
    k.box('concrete', CONC, 0, 0, .35, w + .9, .2, d + 1.4); k.box('wall', '#eef0ea', 0, .2, 0, w, H, d);
    for (const [s, sex, c] of [[-1, 'men', '#4f7fb0'], [1, 'women', '#c9788f']]) {
      k.box('plain', c, s * w / 4, .2, 0, w / 2, .9, d + .05); k.box('plain', c, s * (w / 2 + .01), .2, 0, .04, .9, d + .05);
      const x = s * w * .34; k.box('plain', '#2c3336', x, .2, f + .03, 1, 2.1, .05); if (D) for (const e of [-.54, .56]) k.box('plain', WHITE, x + e, .2, f + .05, .08, 2.15, .1);
      const u = s * w * .14; k.panel(sex, [[u - .42, 1.35, f + .06], [u + .42, 1.35, f + .06], [u + .42, 2.19, f + .06], [u - .42, 2.19, f + .06]], [u - .42, 1.35, u + .42, 2.19]);
      if (D) { k.at(0, 0, 0, Math.PI, q => { for (const e of [.13, .36]) windowUnit(q, s * w * e, 2.25, f, 1, .4, true); }); k.at(0, 0, 0, s * Math.PI / 2, q => windowUnit(q, 0, 2.25, w / 2, 1.5, .4, true)); }
    }
    k.box('wall', '#dfe3db', 0, .2, f + .55, .14, 2.1, 1.1);          // ผนังกั้นกลาง
    k.box('plain', WHITE, 0, 2.93, f + .56, 2.7, .74, .06, true); k.panel('teacher', [[-1.28, 2.97, f + .6], [1.28, 2.97, f + .6], [1.28, 3.63, f + .6], [-1.28, 3.63, f + .6]], [-1.28, 2.97, 1.28, 3.63]);
    roof(k, { ...it, type: 'gable', axis: 'x', rise: 1.2, wall: '#eef0ea' }, w, d, H + .2, D, .5);
  },

  // ห้องน้ำนักเรียน: 6 ห้องเรียงแถว มีอ่างล้างมือหัวแถว
  wcs(k, it, D) {
    const w = it.w - 1, d = it.d - 1.6, H = 2.7, f = d / 2, a = w / 2 - 1.5, b = -w / 2, s = (a - b) / 6;
    k.box('concrete', CONC, 0, 0, .6, w + .8, .2, d + 1.6); k.box('wall', '#eef0ea', (a + b) / 2, .2, 0, a - b, H, d); k.box('plain', '#5fa08a', (a + b) / 2, .2, 0, a - b + .05, .8, d + .05); k.box('wall', '#eef0ea', (a + w / 2) / 2, .2, -f + .08, w / 2 - a, H, .16);
    for (let i = 0; i < 6; i++) { const x = b + s * (i + .5); k.box('plain', '#4f8fae', x, .3, f + .05, .82, 1.95, .06); if (D) { k.box('plain', WHITE, x, 2.27, f + .05, .98, .07, .1); for (const e of [-.46, .46]) k.box('plain', WHITE, x + e, .2, f + .05, .07, 2.1, .1); k.ball('metal', '#d7dadb', x + .3, 1.2, f + .11, .035, 6); for (let j = 0; j < 4; j++) k.box('plain', '#3d7793', x, .5 + j * .09, f + .09, .6, .03, .02); } }
    if (D) k.at(0, 0, 0, Math.PI, q => { for (let i = 0; i < 6; i++) windowUnit(q, -(b + s * (i + .5)), 2.15, f, .9, .4, true); });
    k.box('plain', '#dfe5e4', (a + w / 2) / 2, .85, -f + .42, 1.3, .12, .5, true); if (D) for (const e of [-.35, .35]) k.tube('metal', '#c9cdce', [(a + w / 2) / 2 + e, .97, -f + .24], [(a + w / 2) / 2 + e, 1.2, -f + .3], .02, .02, 5);
    k.box('plain', WHITE, w / 2 - .08, .2, f + .3, .12, H, .12);
    k.box('plain', WHITE, 0, 2.78, f + .76, 3.1, .84, .06, true); k.panel('student', [[-1.48, 2.82, f + .8], [1.48, 2.82, f + .8], [1.48, 3.58, f + .8], [-1.48, 3.58, f + .8]], [-1.48, 2.82, 1.48, 3.58]);
    roof(k, { ...it, type: 'gable', axis: 'x', rise: 1.15, wall: '#eef0ea' }, w, d + .5, H + .2, D, .45);
  },

  // โรงปั่นไฟสำรอง: ประตูบานเกล็ดระบายอากาศ ท่อไอเสีย
  gen(k, it, D) {
    const w = it.w - 1, d = it.d - 1, H = 2.9, f = d / 2;
    k.box('concrete', CONC, 0, 0, 0, w + .6, .2, d + .6); k.box('wall', '#eef1f0', 0, .2, 0, w, H, d);
    k.box('plain', '#8d979b', -w * .18, .2, f + .03, 2.5, 2.2, .06); for (let i = 0; i < (D ? 12 : 4); i++) k.box('plain', '#6d777b', -w * .18, .35 + i * (D ? .17 : .5), f + .07, 2.3, .06, .03);
    k.panel('gen', [[-w * .18 - 1.05, 2.5, f + .06], [-w * .18 + 1.05, 2.5, f + .06], [-w * .18 + 1.05, 3.03, f + .06], [-w * .18 - 1.05, 3.03, f + .06]], [-w * .18 - 1.05, 2.5, -w * .18 + 1.05, 3.03]);
    if (D) { windowUnit(k, w * .32, 1.3, f, 1.1, .9, false); for (const s of [-1, 1]) k.at(0, 0, 0, s * Math.PI / 2, q => { for (let i = 0; i < 6; i++) q.box('plain', '#7d878b', 0, 1.2 + i * .16, w / 2 + .03, 1.6, .07, .05); }); }
    k.tube('metal', '#7a7f80', [w * .3, 3, -f * .5], [w * .3, 4.3, -f * .5], .09, .09, 8); k.tube('metal', '#7a7f80', [w * .3, 4.3, -f * .5], [w * .3 + .35, 4.45, -f * .5], .09, .09, 8);
    roof(k, { ...it, type: 'shed', rise: .45 }, w, d, H + .2, D, .5);
  },

  // สนามวอลเลย์บอล ย่อตามพื้นลานจริง
  vball(k, it, D) {
    const W = it.w, L = it.d, a = W / 2 - .9, b = L / 2 - 1.1, Y = .125, t = .07, ln = (x, z, u, v) => k.box('plain', '#f2f4f0', x, Y, z, u, .006, v);
    k.box('concrete', '#a9aca6', 0, 0, 0, W, .09, L); k.box('court', '#4a6f97', 0, .09, 0, W - .4, .02, L - .4); k.box('court', '#c07a45', 0, .111, 0, a * 2, .006, b * 2);
    for (const s of [-1, 1]) { ln(s * a, 0, t, b * 2); ln(0, s * b, a * 2, t); ln(0, s * b / 3, a * 2, t); } ln(0, 0, a * 2, t);
    const h = 2.35, p = a + .45; for (const s of [-1, 1]) { k.tube('metal', '#e6e8e6', [s * p, .1, 0], [s * p, h + .1, 0], .055, .055, 8); k.box('plain', '#2f5f8f', s * p, .1, 0, .24, 1.3, .24); }
    for (const y of [h - .03, h - .98]) k.box('plain', '#f4f5f2', 0, y, 0, p * 2, .07, .025, true);
    if (D) { const n = Math.round(p * 2 / .2); for (let i = 1; i < n; i++) k.box('plain', '#2b2f31', -p + p * 2 * i / n, h - .95, 0, .016, .95, .012); for (let j = 1; j < 6; j++) k.box('plain', '#2b2f31', 0, h - .95 + j * .16, 0, p * 2, .014, .012, true); for (const s of [-1, 1]) k.tube('plain', '#c0392b', [s * a, h - .98, 0], [s * a, h + .75, 0], .015, .015, 5); }
  },

  bball(k, it, D) {
    const L = it.w, W = it.d, a = L / 2 - .9, b = W / 2 - .9, Y = .125, t = .07;
    k.box('concrete', '#bdb3a4', 0, 0, 0, L, .09, W); k.box('court', '#3f7f63', 0, .09, 0, L - .8, .02, W - .8);
    const ln = (x, z, u, v) => k.box('plain', '#f1f3ef', x, Y, z, u, .006, v);
    for (const s of [-1, 1]) {
      k.box('court', '#a8553f', s * (a - 2.3), .111, 0, 4.6, .006, 3.8); ln(s * a, 0, t, b * 2); ln(0, s * b, a * 2, t); ln(s * (a - 4.6), 0, t, 3.8); for (const e of [-1, 1]) { ln(s * (a - 2.3), e * 1.9, 4.6, t); ln(s * (a - .8), e * 5, 1.6, t); }
      ring(k, s * (a - 4.6), Y, 0, 1.45, t, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI); ring(k, s * (a - 1.25), Y, 0, 5, t, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
      k.at(s * (a + .55), 0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, q => {    // แป้นหันเข้าสนาม
        q.box('concrete', CONC, 0, 0, 0, .8, .25, .8); q.tube('metal', '#2f5f8f', [0, .2, 0], [0, 3.1, 0], .1, .09, 8); q.tube('metal', '#2f5f8f', [0, 3, 0], [0, 3.35, 1.45], .07, .07, 6); q.tube('metal', '#2f5f8f', [0, 2.3, 0], [0, 3.0, 1.45], .045, .045, 5);
        q.box('plain', '#f4f5f2', 0, 2.9, 1.5, 1.8, 1.05, .05, true); for (const [x, y, u, v] of [[0, 2.9, 1.8, .06], [0, 3.89, 1.8, .06], [-.87, 2.9, .06, 1.05], [.87, 2.9, .06, 1.05], [0, 3.1, .6, .05], [0, 3.5, .6, .05], [-.28, 3.1, .05, .45], [.28, 3.1, .05, .45]]) q.box('plain', '#c0392b', x, y, 1.535, u, v, .02, true);
        const n = D ? 14 : 8, p = (i, r, y) => [Math.cos(i / n * 6.2832) * r, y, 1.83 + Math.sin(i / n * 6.2832) * r]; for (let i = 0; i < n; i++) { q.tube('metal', '#d9622b', p(i, .23, 3.05), p(i + 1, .23, 3.05), .02, .02, 4); if (D) q.tube('plain', '#f0f0ec', p(i, .22, 3.04), p(i + 1, .13, 2.62), .007, .007, 3); }
      });
    }
    ln(0, 0, t, b * 2); ring(k, 0, Y, 0, 1.5, t, 0, Math.PI * 2);
  },

  // Learning Center & Co-working Space: ด้านหน้าตามภาพแบบปรับปรุง ด้านหลังเป็นดาดฟ้าไม้หลังคากระจก
  lc(k, it, D) {
    const Y = .5, MINT = '#b9d6c6', DECK = '#a9764b', fr = 5.2, bk = .3;
    // พื้นยก เสาตอม่อ
    k.box('wood', DECK, 0, Y - .14, (fr + bk) / 2, 17, .14, fr - bk, true); for (let i = 0; i <= 6; i++) for (const z of [bk + .3, 2.7, fr - .25]) k.box('concrete', CONC, -8.2 + i * 2.73, 0, z, .24, Y - .14, .24);
    // ปีกซ้าย: ผนังไม้ตีนอนสีเขียวมิ้นต์ หน้าต่างใหญ่
    k.box('wood', MINT, -6.4, Y, (fr + bk) / 2, 4.2, 3.25, fr - bk); bwin(k, -6.4, Y + .75, fr, 2.5, 1.75, 3); k.box('plain', WHITE, -8.45, Y, fr + .02, .16, 3.3, .1); k.box('plain', WHITE, -4.28, Y, fr + .02, .22, 3.5, .14);
    // ห้องกลางหลังระเบียง
    k.box('wood', '#eef0ea', -2.45, Y, 1.75, 3.7, 3.1, 2.9); door(k, -1.2, Y, 3.2, .95, 2.15, '#3a4a45'); bwin(k, -2.6, Y + .7, 3.2, 1.1, 1.5, 2); k.box('plain', '#4f8f93', -3.75, Y, 3.23, .7, 2.6, .04); k.box('wood', WHITE, -2.45, Y + 2.35, fr - .05, 3.7, .95, .1);
    // ทางผ่านกลาง และห้องขวา
    k.box('wood', '#eef0ea', 5.2, Y, 2.15, 6.6, 2.9, 3.7); bwin(k, 3.7, Y + .85, 4, 2.9, 1.4, 4); bwin(k, 7, Y + .85, 4, 2.5, 1.4, 3);
    k.box('plain', MINT, -.2, Y + 2.3, fr + .02, .9, .95, .1); k.box('plain', WHITE, 3.95, Y + 2.12, fr + .02, 7.4, 1.13, .1); k.panel('lc', [[.75, Y + 2.2, fr + .085], [6.4, Y + 2.2, fr + .085], [6.4, Y + 3.02, fr + .085], [.75, Y + 3.02, fr + .085]], [.75, Y + 2.2, 6.4, Y + 3.02]);
    for (let i = 0; i < 6; i++) k.box('plain', '#a9cfc4', 7.75 + i * .14, Y + (D ? 0 : 0), fr + .02, .07, 3.25, .1);
    for (const x of [-.62, 1.92, 8.42]) k.box('plain', WHITE, x, Y, fr - .02, .15, 3, .15);
    // ราวระเบียงไม้
    const rail = (a, b, z) => { for (const y of [.28, .56, .84]) k.box('wood', WOOD, (a + b) / 2, Y + y, z, b - a, .12, .05, true); const n = Math.max(1, Math.round((b - a) / 1.5)); for (let i = 0; i <= n; i++) k.box('wood', WOOD, a + (b - a) * i / n, Y, z, .09, 1, .09); }; rail(-4.15, -.7, fr - .06); rail(2, 7.65, fr - .06);
    // หลังคาเพิงสองระดับ
    const rf = (x0, x1, yf, yb, z0) => { k.slab('roof', '#6a4f44', [[x0, yf, fr + .42], [x1, yf, fr + .42], [x1, yb, z0], [x0, yb, z0]], [1, 0, 0], .1, '#f0efe9'); k.box('plain', '#f3f3ee', (x0 + x1) / 2, yf - .27, fr + .41, x1 - x0, .22, .07); }; rf(-9.1, .15, Y + 3.95, Y + 3.4, -.1); rf(-.1, 9.1, Y + 3.5, Y + 3.12, -.1);
    // บันไดหน้า ทางเดินกระเบื้อง แปลงไม้พุ่ม ขอบทางขาวแดง
    for (let i = 0; i < 3; i++) k.box('wood', WOOD, .65, 0, fr + .16 + i * .3, 2.4, Y - .13 * (i + 1), .3); k.box('concrete', '#d8c9b4', .65, 0, fr + 1.25, 2, .07, 1.1);
    for (let i = 0; i < 17; i++) if (i !== 9) k.box('plain', i % 2 ? '#b5382f' : '#efeee9', -8 + i, 0, fr + 1.85, .98, .17, .22);
    // ดาดฟ้าหลังอาคาร
    const z0 = -5.6, x0 = -8, x1 = 7; k.box('wood', DECK, (x0 + x1) / 2, Y - .14, (z0 + bk) / 2, x1 - x0, .14, bk - z0, true); k.box('wood', '#8a5f3c', (x0 + x1) / 2, .1, z0 + .05, x1 - x0, Y - .24, .06);
    for (let i = 0; i < 2; i++) k.box('wood', DECK, x0 - .2 - i * .34, 0, -2.6, .36, Y - .16 * (i + 1), 2.6);
    const nx = 5, h = z => 3.55 + (z - bk) * .07 + Y; for (let i = 0; i <= nx; i++) { const x = x0 + .1 + (x1 - x0 - .2) * i / nx; k.box('metal', IRON, x, Y, z0 + .1, .12, h(z0) - Y, .12); k.tube('metal', IRON, [x, h(z0) + .02, z0 - .25], [x, h(bk) + .02, bk], .07, .07, 4); }
    for (const z of [z0 + .1, -3.6, -1.7, bk - .1]) k.box('metal', IRON, (x0 + x1) / 2, h(z) - .06, z, x1 - x0, .1, .08, true);
    if (D) k.poly('clear', '#dff0ee', [[x0 - .2, h(z0) + .1, z0 - .3], [x1 + .2, h(z0) + .1, z0 - .3], [x1 + .2, h(bk) + .1, bk], [x0 - .2, h(bk) + .1, bk]].reverse(), [1, 0, 0]);
    // ผนังไม้ด้านใต้พร้อมกระดานดำ
    k.box('wood', '#c08a55', x1 - .05, Y, (z0 + bk) / 2, .12, 3, bk - z0); k.at(x1 - .12, 0, (z0 + bk) / 2, -Math.PI / 2, q => { q.box('plain', '#3b2a1e', 0, Y + .85, .01, 3.8, 1.65, .03, true); q.panel('door', [[-1.8, Y + .93, .04], [1.8, Y + .93, .04], [1.8, Y + 2.42, .04], [-1.8, Y + 2.42, .04]], [-1.8, Y + .93, 1.8, Y + 2.42]); });
    if (D) {
      k.box('wood', '#9a6b42', -5.8, Y, -.05, 3.6, .86, .62); k.box('plain', '#4a4c4d', -5.8, Y + .86, -.05, 3.7, .05, .68); for (const y of [1.55, 2]) k.box('wood', '#7d5535', -5.8, Y + y, .16, 3, .05, .26, true); for (let i = 0; i < 7; i++) k.tube('plain', ['#7fa06a', '#d9d4c6', '#b56b4a'][i % 3], [-7 + i * .4, Y + (i % 2 ? 1.6 : 2.05), .14], [-7 + i * .4, Y + (i % 2 ? 1.78 : 2.24), .14], .07, .06, 7);
      const chair = (x, z, r) => k.at(x, Y, z, r, q => { q.box('wood', '#6d482f', 0, .42, 0, .42, .05, .42, true); q.box('wood', '#6d482f', 0, .47, -.19, .42, .38, .04); for (const a of [-.17, .17]) for (const b of [-.17, .17]) q.box('plain', IRON, a, 0, b, .035, .42, .035); });
      for (const [x, z] of [[-3.2, -3.4], [.3, -3.4], [3.8, -3.4], [-1.4, -1.35], [2.4, -1.35]]) { k.box('wood', '#8a5a38', x, Y + .7, z, 1.9, .06, .85, true); for (const a of [-.8, .8]) k.box('plain', IRON, x + a, Y, z, .06, .7, .6); for (const a of [-.5, .5]) { chair(x + a, z + .72, Math.PI); chair(x + a, z - .72, 0); } }
      for (let i = 0; i < 9; i++) k.box('wood', '#b98a58', (x0 + x1) / 2, Y + 1.75 + i * .15, z0 + .02, x1 - x0 - .3, .05, .03, true);      // มู่ลี่ไม้
      for (let i = 0; i < 6; i++) { const x = -6.5 + i * 2.4, z = i % 2 ? -1.8 : -3.6; k.tube('plain', IRON, [x, h(z), z], [x, h(z) - .55, z], .01, .01, 3); k.ball('lamp', '#fff0cc', x, h(z) - .62, z, .08, 8); }
      for (const [x, z, r] of [[-9, -4.6, .5], [-8.8, -.4, .42], [7.9, -5.2, .45], [-7.6, fr + 1.1, .26], [-1.2, fr + 1.2, .3], [4.6, fr + 1.1, .28], [7.4, fr + 1.2, .24]]) k.ball('concrete', '#8d8880', x, r * .45, z, r, 9, .75);
    }
  },
};
