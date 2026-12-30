// วาดผังพื้นลง canvas: โหมดปกติใช้เป็นสีตรง ๆ โหมดสมจริงใช้เป็น mask (แดง=ดิน เขียว=คอนกรีต น้ำเงิน=แปลงพืช)
import { NET } from './roads.js';
import { PATHS, ROADS, AREAS, ITEMS, MAP, M, CX, CY } from './layout.js';
export const PLAIN = { bg: '#86ab6b', dirt: '#c79a77', mix: '#cbbba3', conc: '#d8c9ae', crop: '#a3bd6c', lawn: '#94bd74', grass: '#86ab6b', dry: '#b9a470' };
export const MASK = { bg: '#000', dirt: '#f00', mix: '#c60', conc: '#0f0', crop: '#00f', lawn: '#002', grass: '#000', dry: '#700' };
export function paintGround(size, pal, soft) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), k = size / MAP.size;
  g.fillStyle = pal.bg; g.fillRect(0, 0, size, size);
  g.setTransform(k, 0, 0, k, -MAP.x0 * k, -MAP.y0 * k); g.lineCap = g.lineJoin = 'round';
  const area = a => { g.fillStyle = pal[a.k]; g.beginPath(); a.p.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); };
  AREAS.filter(a => a.k === 'crop' || a.k === 'lawn').forEach(area);
  for (const r of [...ROADS, ...PATHS]) { if (r.re) continue;
    g.strokeStyle = pal[r.k]; g.lineWidth = r.w; g.beginPath(); g.moveTo(...r.p[0]);
    for (let i = 1; i < r.p.length - 1; i++) g.quadraticCurveTo(...r.p[i], (r.p[i][0] + r.p[i + 1][0]) / 2, (r.p[i][1] + r.p[i + 1][1]) / 2);
    g.lineTo(...r.p.at(-1)); g.stroke();
  }
  for (const r of NET) {                       // ไหล่ทางดินใต้ผิวถนนใหม่
    g.strokeStyle = pal.dirt; g.lineWidth = (r.w + (r.main ? 1.7 : .8)) / M; g.beginPath(); r.pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p[0] / M + CX, p[1] / M + CY)); g.stroke();
  }
  AREAS.filter(a => a.k !== 'crop' && a.k !== 'lawn').forEach(area);
  if (soft) for (const it of ITEMS) {             // ดินรอบฐานอาคาร
    if (!/block|long|hall|front|carport|quonset|wc|thai|gen|kinder|sit|play/.test(it.model)) continue;
    g.save(); g.translate(it.x / M + CX, it.z / M + CY); g.rotate(-it.ry); g.fillStyle = 'rgba(255,0,0,.55)'; g.fillRect(-it.w / M / 2 - 2, -it.d / M / 2 - 2, it.w / M + 4, it.d / M + 4); g.restore();
  }
  return c;
}
