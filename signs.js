// ข้อความบนป้ายทั้งหมดอยู่ในภาพแผ่นเดียว ใช้ร่วมกันทั้งสองโหมด
import * as THREE from 'three';
export const SW = 2048, SH = 1024;
// พื้นที่ในแผ่น: x, y, กว้าง, สูง (พิกเซล)
export const REG = { school: [0, 0, 1536, 456], crest: [1540, 0, 500, 456], motto: [0, 460, 330, 560], slogan: [334, 460, 230, 560], lc: [570, 460, 1200, 180], men: [570, 650, 300, 300], women: [880, 650, 300, 300], door: [1190, 650, 420, 200], teacher: [1190, 860, 420, 110], student: [1620, 860, 420, 110], gen: [1620, 650, 420, 110], kinder: [1780, 460, 260, 90] };
let tex, cv; const waits = [];
function paint() {
  const g = cv.getContext('2d'), F = (w, s) => `${w} ${s}px Anuphan,"Noto Sans Thai",Thonburi,"Leelawadee UI",sans-serif`; g.clearRect(0, 0, SW, SH);
  const box = (r, c) => { const [x, y, w, h] = REG[r]; g.fillStyle = c; g.fillRect(x, y, w, h); return [x, y, w, h]; };
  const text = (t, x, y, f, c, max) => { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(t, x, y, max); };
  { const [x, y, w] = box('school', '#0d0f14'), c = '#d9b75a'; text('โรงเรียนเจียรวนนท์อุทิศ ๒', x + w / 2, y + 188, F(700, 150), c, w - 90); text('CHEARAVANONT-UTIT 2 SCHOOL', x + w / 2, y + 304, F(600, 92), '#e6d3a0', w - 150); text('ตำบลวังหมี  อำเภอวังน้ำเขียว  จังหวัดนครราชสีมา', x + w / 2, y + 408, F(600, 66), c, w - 150); }
  { // ลายดอกบัวกับรัศมีอย่างง่าย (ไม่ใช่ตราจริงของโรงเรียน)
    const [x, y, w, h] = box('crest', '#0d0f14'), cx = x + w / 2, cy = y + h * .60; g.fillStyle = '#ddc27a'; for (let i = -5; i <= 5; i++) { g.save(); g.translate(cx, cy); g.rotate(i * .27); g.beginPath(); g.moveTo(-5, -84); g.lineTo(-11, -205); g.lineTo(0, -222); g.lineTo(11, -205); g.lineTo(5, -84); g.fill(); g.restore(); }
    for (const a of [-.95, .95, -.5, .5, 0]) { g.save(); g.translate(cx, cy + 62); g.rotate(a); g.fillStyle = a ? '#cfae60' : '#ecd79a'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-42, -62, 0, -124); g.quadraticCurveTo(42, -62, 0, 0); g.fill(); g.restore(); } g.fillStyle = '#ddc27a'; g.fillRect(cx - 74, cy + 70, 148, 12); }
  { const [x, y, w] = box('motto', '#0d0f14'), c = '#d9b75a'; text('ปรัชญาโรงเรียน', x + w / 2, y + 120, F(700, 42), c, w - 30); g.fillStyle = c; g.fillRect(x + 90, y + 158, 150, 4); text('ปญฺญาย ปริสุชฺฌติ', x + w / 2, y + 240, F(600, 38), c, w - 30); text('บุคคลย่อมบริสุทธิ์', x + w / 2, y + 330, F(500, 30), c, w - 30); text('ได้ด้วยปัญญา', x + w / 2, y + 374, F(500, 30), c, w - 30); }
  { const [x, y, w] = box('slogan', '#0d0f14'), c = '#d9b75a'; text('คำขวัญโรงเรียน', x + w / 2, y + 120, F(700, 30), c, w - 20); g.fillStyle = c; g.fillRect(x + 65, y + 152, 100, 4); }
  { const [x, y, w] = box('lc', '#f7f8f5'); text('Chearavanont Utit 2', x + w / 2, y + 78, F(700, 72), '#1f4f3d', w - 80); text('Learning Center & Co-working Space', x + w / 2, y + 150, F(600, 58), '#37423d', w - 80); }
  for (const [r, c, t, e] of [['men', '#2f66a3', 'ชาย', 'MEN'], ['women', '#b84a72', 'หญิง', 'WOMEN']]) {
    const [x, y, w] = box(r, c), cx = x + w / 2; g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, y + 42, 20, 0, 7); g.fill();
    g.beginPath(); if (r === 'men') { g.roundRect(cx - 30, y + 68, 60, 62, 12); g.rect(cx - 20, y + 120, 17, 58); g.rect(cx + 3, y + 120, 17, 58); } else { g.moveTo(cx - 17, y + 68); g.lineTo(cx + 17, y + 68); g.lineTo(cx + 44, y + 142); g.lineTo(cx - 44, y + 142); g.rect(cx - 17, y + 138, 13, 40); g.rect(cx + 4, y + 138, 13, 40); } g.fill();
    text(t, cx, y + 236, F(700, 58), '#fff', w - 20); text(e, cx, y + 280, F(600, 34), '#fff', w - 20);
  }
  { const [x, y, w] = box('kinder', '#f6c94a'); text('อาคารอนุบาล', x + w / 2, y + 60, F(700, 42), '#1f4f3d', w - 20); }
  for (const [r, c, t] of [['teacher', '#2f6b52', 'ห้องน้ำครู'], ['student', '#2f6b52', 'ห้องน้ำนักเรียน'], ['gen', '#c9a227', 'โรงปั่นไฟสำรอง']]) { const [x, y, w] = box(r, c); text(t, x + w / 2, y + 74, F(700, 58), r === 'gen' ? '#1c1f20' : '#fff', w - 30); }
  { const [x, y, w, h] = box('door', '#23302b'); g.strokeStyle = '#dfe8df'; g.lineWidth = 3; g.globalAlpha = .8; g.strokeRect(x + 40, y + 50, 90, 90); g.beginPath(); g.moveTo(x + 170, y + 140); g.lineTo(x + 170, y + 40); g.moveTo(x + 170, y + 140); g.lineTo(x + 280, y + 140); g.moveTo(x + 172, y + 130); g.quadraticCurveTo(x + 235, y + 125, x + 270, y + 55); g.stroke(); text('a² + b² = c²', x + w * .78, y + h * .55, F(400, 26), '#e6ede6', 130); g.globalAlpha = 1; }
}
export function signTexture(onReady) {
  if (onReady) waits.push(onReady);
  if (!tex) {
    cv = document.createElement('canvas'); cv.width = SW; cv.height = SH; paint(); tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    if (document.fonts?.load) Promise.all(['700 40px Anuphan', '600 40px Anuphan', '500 40px Anuphan'].flatMap(f => [document.fonts.load(f, 'กขค'), document.fonts.load(f, 'ABC')])).then(() => { paint(); tex.needsUpdate = true; waits.forEach(f => f()); }).catch(() => {});
  }
  return tex;
}
