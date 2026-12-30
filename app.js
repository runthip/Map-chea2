// CRN2 MAP: กล้อง การเลือกวัตถุ ป้ายชื่อ แก้ผัง สลับโหมด และตัวคุมความละเอียด
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { ITEMS, CATS, VIEWS, wx, wz } from './layout.js';
import { plantList } from './plants.js';
import { BasicView } from './basic.js';
import { NET, SURF, GATES, road, roadAt, route, snap } from './roads.js';
import { signTexture } from './signs.js';
import { Guide } from './guide.js';
import { buildModel } from './models.js';

const $ = id => document.getElementById(id), KEY = 'crn2-map-v1', qs = new URLSearchParams(location.search);
const touch = qs.has('touch') || matchMedia('(pointer:coarse)').matches, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const saved = load();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ real: S.real, hour: S.hour, labels: S.labels, wind: S.wind, hiddenCats: [...S.hiddenCats], edits: edits(), roads: S.roads, guide: S.guide })); } catch { /* เปิดแบบไม่เก็บค่าได้ */ } };

// ---------- สถานะร่วมของทั้งสองโหมด ----------
const orig = new Map(ITEMS.map(i => [i.id, { ...i }]));
const S = {
  items: ITEMS.map(i => ({ ...i, hidden: !!i.hidden, ...(saved.edits?.[i.id] || {}) })), hiddenCats: new Set(saved.hiddenCats || []),
  real: saved.real ?? true, hour: saved.hour ?? 9.5, labels: saved.labels ?? true, wind: saved.wind ?? (!touch && !calm), edit: false, sel: null, undo: [], roads: saved.roads || {}, guide: saved.guide ?? true, nav: null,
  surf(r) { return SURF[this.roads[r.id]] ? this.roads[r.id] : r.surf; },
  get(id) { return this.items.find(i => i.id === id); }, visible(it) { return !it.hidden && !this.hiddenCats.has(it.cat); },
};
function edits() { const o = {}; for (const i of S.items) { const b = orig.get(i.id), e = {}; for (const k of ['x', 'z', 'ry', 'name']) if (i[k] !== b[k]) e[k] = i[k]; if (i.hidden !== !!b.hidden) e.hidden = i.hidden; if (Object.keys(e).length) o[i.id] = e; } return o; }

// ---------- renderer ----------
const canvas = $('c');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { $('load').textContent = 'เบราว์เซอร์นี้เปิดภาพ 3 มิติไม่ได้ ลองเปิดด้วย Chrome, Edge หรือ Safari รุ่นใหม่'; throw new Error('no webgl'); }
renderer.info.autoReset = false;
const scene = new THREE.Scene(); scene.background = new THREE.Color('#dfe9ea');
const camera = new THREE.PerspectiveCamera(46, 1, .5, 2600), ctl = new OrbitControls(camera, canvas);
Object.assign(ctl, { enableDamping: !calm, dampingFactor: .09, maxPolarAngle: 1.545, minDistance: 6, maxDistance: 420, screenSpacePanning: false, zoomToCursor: !touch });
const plants = plantList(), basic = new BasicView(S, plants); scene.add(basic.root);
let real = null, Real = null, view = basic, need = 3, hl = null;
signTexture(() => dirty(4)); const guide = new Guide(); scene.add(guide.root); guide.root.visible = S.guide;
const dirty = (n = 2) => { need = Math.max(need, n); };
ctl.addEventListener('change', () => { ctl.target.y = Math.max(0, ctl.target.y); dirty(3); });

// ---------- ความละเอียดอัตโนมัติ ----------
const Q = { max: Math.min(devicePixelRatio || 1, touch ? 1.5 : 2), k: 1, slow: 0, fast: 0, hold: 0, ema: 16 };
function pixelCap() { const px = innerWidth * innerHeight, cap = touch ? 1.6e6 : 3.2e6; return Math.min(Q.max, Math.sqrt(cap / px)); }        // จอ 4K/โปรเจกเตอร์ไม่เกิน ~3.2 ล้านพิกเซล
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(pixelCap() * Q.k); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); const b = renderer.getDrawingBufferSize(new THREE.Vector2()); real?.resize(b.x, b.y); dirty(3); }
addEventListener('resize', resize);
function autoRes(dt, now) {
  if (dt > 1500 || qs.has('fixed')) return; Q.ema += (Math.min(dt, 120) - Q.ema) * .08;
  if (Q.ema > 29) { Q.slow += dt; Q.fast = 0; } else if (Q.ema < 19) { Q.fast += dt; Q.slow = 0; } else Q.slow = Q.fast = 0;
  if (Q.slow > 1200 && Q.k > .5) { Q.k = Math.max(.5, Q.k * .84); Q.slow = 0; Q.hold = now + 15000; Q.ema = 22; resize(); }
  else if (Q.slow > 3000 && Q.k <= .5 && real?.post) { real.lite(); Q.slow = 0; Q.ema = 22; toast('เครื่องทำงานหนัก จึงปิดเอฟเฟกต์ภาพบางส่วน'); }
  else if (Q.fast > 3500 && Q.k < 1 && now > Q.hold) { Q.k = Math.min(1, Q.k * 1.12); Q.fast = 0; resize(); }
}

// ---------- สลับโหมด ----------
let switching = false;
async function setReal(on) {
  if (switching) return; switching = true; stopDrive(); S.real = on; paintMode();
  if (on && !real) {
    $('load').hidden = false; $('load').textContent = 'กำลังสร้างฉากสมจริง'; await new Promise(r => setTimeout(r, 40));
    try { Real ??= (await import('./realistic.js')).Realistic; basic.root.visible = false; real = new Real({ renderer, scene, camera, state: S, plants, touch, hour: S.hour }); view = real; }
    catch (e) { console.error(e); real?.dispose(); real = null; view = basic; basic.root.visible = true; S.real = false; toast('เปิดโหมดสมจริงไม่ได้บนเครื่องนี้ ใช้โหมดปกติแทน'); }
    $('load').hidden = true;
  } else if (!on && real) { real.dispose(); real = null; view = basic; basic.root.visible = true; basic.syncAll(); }
  Q.k = 1; Q.slow = Q.fast = 0; switching = false; paintMode(); mark(); resize(); save(); dirty(12);
}
function paintMode() { $('mReal').setAttribute('aria-pressed', S.real); $('mBase').setAttribute('aria-pressed', !S.real); $('timeRow').hidden = !S.real; $('windRow').hidden = !S.real; document.body.classList.toggle('night', false); }

// ---------- เลือกวัตถุ ----------
const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
const hlMat = new THREE.MeshBasicMaterial({ color: '#ffd23e', transparent: true, opacity: .34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const aim = e => { const r = canvas.getBoundingClientRect(); mouse.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(mouse, camera); };
function mark() {                              // ชั้นเน้นสีของชิ้นที่เลือก ใช้ geometry เดิม ไม่แตะวัสดุ
  if (hl) { hl.removeFromParent(); hl = null; } const it = S.sel && S.get(S.sel);
  if (it && S.visible(it)) { hl = new THREE.Group(); for (const g of view.highlightGeometry(it.id)) hl.add(new THREE.Mesh(g, hlMat)); hl.position.set(it.x, 0, it.z); hl.rotation.y = it.ry; scene.add(hl); } dirty();
}
function select(id) { S.sel = id || null; mark(); info(); list(); }
let down = null, drag = null;
canvas.addEventListener('pointerdown', e => {
  down = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  if (S.edit && e.isPrimary && e.button === 0) { aim(e); const id = view.pick(ray); if (id && id === S.sel && ray.ray.intersectPlane(plane, hit)) { const it = S.get(id); drag = { it, dx: it.x - hit.x, dz: it.z - hit.z, from: { x: it.x, z: it.z, ry: it.ry } }; ctl.enabled = false; canvas.setPointerCapture(e.pointerId); } }
}, true);
canvas.addEventListener('pointermove', e => { if (!drag) return; aim(e); if (ray.ray.intersectPlane(plane, hit)) { drag.it.x = +(hit.x + drag.dx).toFixed(2); drag.it.z = +(hit.z + drag.dz).toFixed(2); drag.moved = true; place(drag.it); } });
const up = e => {
  if (drag) { if (drag.moved) commit(drag.it, drag.from); drag = null; ctl.enabled = true; down = null; return; }
  if (down && e.type === 'pointerup' && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) < (touch ? 10 : 5) && performance.now() - down.t < 600) { aim(e); const id = view.pick(ray); select(id); if (!id && !S.edit && ray.ray.intersectPlane(plane, hit)) { const r = roadAt(hit.x, hit.z); if (r) showRoad(r.id); } } down = null;
};
canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

// ---------- แก้ผัง ----------
function place(it) { view.sync(it.id, true); if (hl) { hl.position.set(it.x, 0, it.z); hl.rotation.y = it.ry; } dirty(4); }
function commit(it, from) { S.undo.push({ id: it.id, ...from }); if (S.undo.length > 50) S.undo.shift(); view.sync(it.id); save(); info(); dirty(4); }
function turn(deg) { const it = S.get(S.sel); if (!it) return; const f = { x: it.x, z: it.z, ry: it.ry }; it.ry += deg * Math.PI / 180; commit(it, f); mark(); }
function undo() { const u = S.undo.pop(); if (!u) return toast('ไม่มีรายการให้ย้อน'); const it = S.get(u.id); Object.assign(it, { x: u.x, z: u.z, ry: u.ry }); view.sync(u.id); save(); mark(); info(); }
function resetItem() { const it = S.get(S.sel), o = orig.get(it.id), f = { x: it.x, z: it.z, ry: it.ry }; Object.assign(it, { x: o.x, z: o.z, ry: o.ry }); commit(it, f); mark(); }

// ---------- มุมกล้อง ----------
let tween = null;
function fly(p, t, ms = 900) { if (calm || !ms) { camera.position.copy(p); ctl.target.copy(t); ctl.update(); tween = null; return dirty(6); } tween = { p0: camera.position.clone(), t0: ctl.target.clone(), p, t, s: performance.now(), ms }; dirty(); }
function goView(k, ms) { const v = VIEWS[k], t = new THREE.Vector3(wx(v.t[0]), v.t[2], wz(v.t[1])), p = new THREE.Vector3(wx(v.p[0]), v.p[2], wz(v.p[1])), a = innerWidth / innerHeight; if (v.tall && a < .9) { t.set(wx(v.tall.t[0]), v.tall.t[2], wz(v.tall.t[1])); p.set(wx(v.tall.p[0]), v.tall.p[2], wz(v.tall.p[1])); } else if (a < 1.25 && v.p[2] > 10) p.sub(t).multiplyScalar(1 + (1.25 - a) * .72).add(t); fly(p, t, ms); document.querySelectorAll('#views button').forEach(b => { const on = b.dataset.v === k; b.setAttribute('aria-pressed', on); if (on) $('views').scrollLeft = b.offsetLeft - $('views').offsetLeft - 60; }); }
function focus(it) { const r = Math.max(it.w, it.d, 8), d = camera.position.clone().sub(ctl.target).setY(0).normalize(), t = new THREE.Vector3(it.x, Math.min(it.h * .4, 6), it.z); fly(t.clone().addScaledVector(d, r * 1.25 + 9).setY(r * .62 + 7), t); }

// ---------- ป้ายชื่อ (HTML จึงคมเสมอ ไม่ผ่าน post-processing) ----------
const roadTags = NET.map(r => ({ id: 'r:' + r.id, name: `${r.name} (${SURF[S.surf(r)]})`, cat: 'road', road: r, x: r.mid[0], z: r.mid[1], h: 0, label: r.main || r.id === 'entry' ? 3 : 2 }));
const lab = $('labels'), labels = [...S.items, ...roadTags].map(it => { const b = document.createElement('button'); b.textContent = it.name; b.tabIndex = -1; b.onclick = () => it.road ? showRoad(it.road.id) : select(it.id); if (it.road) b.className = 'rd'; lab.append(b); return { it, b, v: new THREE.Vector3(), on: false }; });
labels.sort((a, b) => b.it.label - a.it.label || !!a.it.road - !!b.it.road);
function drawLabels() {
  const w = innerWidth, h = innerHeight, used = [];
  for (const L of labels) {
    const it = L.it, sel = it.id === S.sel; let on = !ride && (S.labels || sel) && S.visible(it) && (it.label > 0 || sel);
    if (on) { L.v.set(it.x, it.h + 1.2, it.z); const d = L.v.distanceTo(camera.position); on = sel || d < (camera.position.y < 14 ? [0, 45, 70, 105] : [0, 95, 190, 420])[it.label]; L.v.project(camera); on &&= L.v.z < 1 && Math.abs(L.v.x) < 1.02 && Math.abs(L.v.y) < 1.02; }
    if (on) { const x = (L.v.x + 1) / 2 * w, y = (1 - L.v.y) / 2 * h, W = L.W ??= it.name.length * 7.4 + 22; const box = [x - W / 2, y - 30, x + W / 2, y]; if (!sel && used.some(u => box[0] < u[2] && box[2] > u[0] && box[1] < u[3] && box[3] > u[1])) on = false; else { used.push(box); L.b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; } }
    if (on !== L.on) { L.b.classList.toggle('on', on); L.on = on; } if (L.sel !== sel) { L.b.classList.toggle('sel', sel); L.sel = sel; }
  }
}

// ---------- แผงควบคุม ----------
let tt; function toast(m) { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 2600); }
function info() {
  const it = S.sel && S.get(S.sel); $('info').hidden = !it; if (!it) return; if (document.activeElement !== $('iName')) $('iName').value = it.name;
  $('iMeta').textContent = `${CATS[it.cat]} ราว ${Math.round(it.w)} x ${Math.round(it.d)} ม.`; $('iHide').textContent = it.hidden ? 'แสดง' : 'ซ่อน'; $('iEdit').hidden = !S.edit;
}
function list() {
  const rows = []; for (const [c, n] of [...Object.entries(CATS), ['tree', 'ต้นไม้']]) { const its = S.items.filter(i => i.cat === c); rows.push({ c, n, its }); }
  const box = $('cats'); box.textContent = '';
  for (const { c, n, its } of rows) {
    const l = document.createElement('label'); l.className = 'sw'; const s = document.createElement('span'); s.textContent = its.length ? `${n} (${its.length})` : n; const i = document.createElement('input'); i.type = 'checkbox'; i.id = 'cat-' + c; i.checked = !S.hiddenCats.has(c); i.onchange = () => { i.checked ? S.hiddenCats.delete(c) : S.hiddenCats.add(c); view.syncAll(); mark(); save(); dirty(4); }; l.append(s, i); box.append(l);
    if (!its.length) continue; const ul = document.createElement('div'); ul.className = 'its';
    for (const it of its) { const b = document.createElement('button'); b.textContent = it.name + (it.hidden ? ' (ซ่อนอยู่)' : ''); b.setAttribute('aria-pressed', it.id === S.sel); b.onclick = () => { select(it.id); focus(it); if (innerWidth < 760) panel(null); }; ul.append(b); } box.append(ul);
  }
}
function panel(id) { if (id && innerWidth < 760 && $(id).hidden) select(null); for (const p of ['pList', 'pStat', 'pNav']) $(p).hidden = p !== id || !$(p).hidden; for (const [b, p] of [['bList', 'pList'], ['bStat', 'pStat'], ['bNav', 'pNav']]) $(b).setAttribute('aria-expanded', !$(p).hidden); if (!$('pList').hidden) list(); }
$('views').innerHTML = Object.entries(VIEWS).map(([k, v]) => `<button data-v="${k}" aria-pressed="false">${v.name}</button>`).join(''); $('views').onclick = e => e.target.dataset.v && goView(e.target.dataset.v);
$('mReal').onclick = () => setReal(true); $('mBase').onclick = () => setReal(false);
$('bNav').onclick = () => panel('pNav'); $('bList').onclick = () => panel('pList'); $('bStat').onclick = () => panel('pStat');
$('bEdit').onclick = () => { S.edit = !S.edit; $('bEdit').setAttribute('aria-pressed', S.edit); info(); toast(S.edit ? 'แตะเลือกอาคาร แล้วลากเพื่อย้าย' : 'ปิดการแก้ผังแล้ว'); };
$('lab').checked = S.labels; $('lab').onchange = e => { S.labels = e.target.checked; save(); dirty(); };
$('wind').checked = S.wind; $('wind').onchange = e => { S.wind = e.target.checked; save(); dirty(); };
const hhmm = h => `${String(Math.floor(h) % 24).padStart(2, '0')}:${String(Math.round(h % 1 * 60) % 60).padStart(2, '0')}`;
function showHour() { $('hour').value = S.hour; $('hourV').textContent = hhmm(S.hour) + ' น.'; }
$('hour').oninput = e => { S.hour = +e.target.value; $('hourV').textContent = hhmm(S.hour) + ' น.'; real?.setHour(S.hour); dirty(3); }; $('hour').onchange = save;
document.querySelectorAll('[data-h]').forEach(b => b.onclick = () => { S.hour = +b.dataset.h; showHour(); real?.setHour(S.hour); save(); dirty(14); });
$('iClose').onclick = () => select(null); $('iFocus').onclick = () => focus(S.get(S.sel)); $('iHide').onclick = () => { const it = S.get(S.sel); it.hidden = !it.hidden; view.sync(it.id); mark(); info(); list(); save(); dirty(4); };
$('iName').onchange = e => { const it = S.get(S.sel); it.name = e.target.value.trim() || orig.get(it.id).name; e.target.value = it.name; const L = labels.find(l => l.it === it); L.b.textContent = it.name; L.W = null; places(); save(); list(); dirty(); };
$('rL').onclick = () => turn(5); $('rR').onclick = () => turn(-5); $('iReset').onclick = resetItem; $('iUndo').onclick = undo;
$('all').onclick = () => { S.items.forEach(i => i.hidden = false); S.hiddenCats.clear(); view.syncAll(); mark(); list(); info(); save(); dirty(4); };
$('copy').onclick = async () => { const t = JSON.stringify(edits(), null, 1); try { await navigator.clipboard.writeText(t); toast('คัดลอกข้อมูลผังที่แก้แล้ว'); } catch { toast('เบราว์เซอร์ไม่อนุญาตให้คัดลอก'); } };
addEventListener('keydown', e => { if (e.target.matches('input')) return; if (e.key === 'Escape') { select(null); panel(null); } if (S.edit && S.sel && e.key === '[') turn(5); if (S.edit && S.sel && e.key === ']') turn(-5); if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); } });

// ---------- เส้นทางเดินรถ ----------
const fromM = m => m < 1000 ? `${Math.max(5, Math.round(m / 5) * 5)} ม.` : `${(m / 1000).toFixed(1)} กม.`;
function setSurf(id, s) { S.roads[id] = s; basic.syncRoads(); real?.syncRoads(); const r = road(id), L = labels.find(l => l.it.road === r); L.it.name = `${r.name} (${SURF[s]})`; L.b.textContent = L.it.name; L.W = null; save(); dirty(4); if (S.nav) planRoute(); }
function roadList() {
  const box = $('roads'); box.textContent = '';
  for (const r of NET) { const d = document.createElement('div'), t = document.createElement('label'), s = document.createElement('select'); d.className = 'rdr'; d.id = 'row-' + r.id; t.htmlFor = s.id = 'surf-' + r.id; t.textContent = r.name; const m = document.createElement('small'); m.textContent = `ในเส้นทางราว ${fromM(r.len)}`; t.append(m); for (const [k, n] of Object.entries(SURF)) s.add(new Option(n, k)); s.value = S.surf(r); s.onchange = () => setSurf(r.id, s.value); d.append(t, s); box.append(d); }
}
function showRoad(id) { if ($('pNav').hidden) panel('pNav'); const e = $('row-' + id); e.scrollIntoView({ block: 'center' }); document.querySelectorAll('.rdr').forEach(x => x.classList.toggle('hit', x === e)); }
const spots = S.items.filter(i => !i.hidden && i.label >= 1 && ['school', 'open', 'shed'].includes(i.cat) && !i.pts);
function places() {
  const at = [$('nFrom').value || 'g:w', $('nTo').value || 'dome'];
  for (const [k, id] of [['nFrom', at[0]], ['nTo', at[1]]]) { const e = $(k); e.textContent = ''; const a = document.createElement('optgroup'), b = document.createElement('optgroup'); a.label = 'จุดบนถนน'; b.label = 'อาคารและสถานที่'; for (const g of GATES) a.append(new Option(g.name, g.id)); for (const i of spots) b.append(new Option(S.get(i.id).name, i.id)); k === 'nFrom' ? e.append(a, b) : e.append(b, a); e.value = id; }
}
function spot(id) { const g = GATES.find(g => g.id === id); if (g) return { name: g.name, node: g.node, walk: 0 }; const i = S.get(id), q = snap(i.x, i.z); return { name: i.name, node: q.node, walk: Math.max(0, q.d - Math.min(i.w, i.d) / 2) }; }
const gap = n => /^[A-Za-z]/.test(n) ? ' ' + n : n;
function planRoute() {
  const a = spot($('nFrom').value), b = spot($('nTo').value), q = route(a.node, b.node), ol = $('nSteps'); ol.textContent = ''; stopDrive();
  if (!q || q.pts.length < 6) { S.nav = null; guide.setPath(null); $('nSum').textContent = 'สองจุดนี้อยู่ติดกัน ไม่ต้องขับรถ'; $('nGo').hidden = true; return dirty(4); }
  S.nav = q; const add = t => { const l = document.createElement('li'); l.textContent = t; ol.append(l); };
  q.steps.forEach((s, i) => { const r = road(s.road), n = `${r.name} (${SURF[S.surf(r)]})`; add(!i ? `ขับไปตาม${n} ${fromM(s.len)}` : s.turn === 'ตรงต่อไป' ? `ตรงต่อไปเข้า${n} ${fromM(s.len)}` : `${s.turn}เข้า${n} ${fromM(s.len)}`); });
  add(b.walk > 6 ? `จอดแล้วเดินต่ออีกราว ${fromM(b.walk)} ถึง${gap(b.name)}` : `ถึง${gap(b.name)}`);
  $('nSum').textContent = `ระยะขับรถราว ${fromM(q.len)}`; $('nGo').hidden = $('nClr').hidden = false; guide.setPath(q.pts); if (!S.guide) { S.guide = $('gd').checked = guide.root.visible = true; save(); } dirty(4);
}
function overview() { const X = S.nav.pts.map(p => p[0]), Z = S.nav.pts.map(p => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), z0 = Math.min(...Z), z1 = Math.max(...Z), t = new THREE.Vector3((x0 + x1) / 2, 0, (z0 + z1) / 2), a = innerWidth / innerHeight, h = Math.max(70, (z1 - z0) * 1.55, (x1 - x0) * 1.35 / a); fly(new THREE.Vector3(t.x, Math.min(380, h), t.z + h * .22), t); }
$('nForm').onsubmit = e => { e.preventDefault(); planRoute(); if (S.nav) { overview(); if (innerWidth < 760) $('nSum').scrollIntoView({ block: 'start' }); } };
$('nSwap').onclick = () => { const a = $('nFrom').value; $('nFrom').value = $('nTo').value; $('nTo').value = a; if (S.nav) planRoute(); };
$('nClr').onclick = () => { stopDrive(); S.nav = null; guide.setPath(null); $('nSteps').textContent = $('nSum').textContent = ''; $('nGo').hidden = $('nClr').hidden = true; dirty(4); };
$('gd').checked = S.guide; $('gd').onchange = e => { S.guide = guide.root.visible = e.target.checked; save(); dirty(4); };
// จำลองการขับ: รถวิ่งตามเส้นทาง กล้องตามหลัง
let ride = null;
function startDrive() {
  stopDrive(); const g = buildModel({ model: 'cars', list: [[0, 0, 0, 'sedan', '#d63a2c']] }, true).merged(), m = real ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35 }) : new THREE.MeshLambertMaterial({ vertexColors: true }), car = new THREE.Mesh(g, m); car.castShadow = car.receiveShadow = true; scene.add(car);
  const p = S.nav.pts, L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); ride = { car, p, L, s: 0, i: 0, y: null }; ctl.enabled = false; tween = null; $('nGo').textContent = 'หยุดขับ'; $('hud').hidden = false; document.body.classList.add('drive'); select(null); panel(null); guide.driving(true);
  let c = 0; ride.turns = S.nav.steps.map(s => { const o = { at: c, s }; c += s.len; return o; }); dirty();
}
function stopDrive() { if (!ride) return; ride.car.removeFromParent(); ride.car.geometry.dispose(); ride.car.material.dispose(); ride = null; ctl.enabled = true; $('nGo').textContent = 'จำลองขับรถ'; $('hud').hidden = true; document.body.classList.remove('drive'); guide.driving(false); dirty(6); }
const at = s => { const R = ride, k = R.L.at(-1); s = Math.max(0, Math.min(k, s)); let i = 0; while (i < R.L.length - 2 && R.L[i + 1] < s) i++; const t = (s - R.L[i]) / (R.L[i + 1] - R.L[i] || 1); return [R.p[i][0] + (R.p[i + 1][0] - R.p[i][0]) * t, R.p[i][1] + (R.p[i + 1][1] - R.p[i][1]) * t]; };
function driveStep(dt) {
  const R = ride, end = R.L.at(-1); R.s += 7 * Math.min(dt, 100) / 1000; if (R.s >= end + 4) { stopDrive(); return toast('ถึงปลายทางแล้ว'); }
  const a = at(R.s - 2), b = at(R.s + 2), c = at(R.s), y = Math.atan2(b[0] - a[0], b[1] - a[1]); if (R.y === null) R.y = y; let d = y - R.y; d = Math.atan2(Math.sin(d), Math.cos(d)); R.y += d * Math.min(1, dt / 420);
  const nx = R.turns.find(q => q.at > R.s + 1), cur = R.turns.findLast(q => q.at <= R.s + 1), txt = nx ? `อีก ${fromM(nx.at - R.s)} ${nx.s.turn}เข้า${road(nx.s.road).name}` : `อีก ${fromM(Math.max(0, end - R.s))} ถึงที่หมาย`, sub = cur ? `กำลังอยู่บน${road(cur.s.road).name}` : ''; if ($('hudT').textContent !== txt) $('hudT').textContent = txt; if ($('hudS').textContent !== sub) $('hudS').textContent = sub;
  // ชิดซ้ายตามกฎจราจรไทยบนถนนลาดยางที่กว้างพอ
  const w = roadAt(c[0], c[1]), off = w?.main ? 1.1 : 0; R.o = (R.o || 0) + (off - (R.o || 0)) * Math.min(1, dt / 700); R.car.position.set(c[0] + Math.cos(y) * R.o, .06, c[1] - Math.sin(y) * R.o); R.car.rotation.y = y;
  const f = new THREE.Vector3(Math.sin(R.y), 0, Math.cos(R.y)); camera.position.copy(R.car.position).addScaledVector(f, -9.5).setY(3.7); ctl.target.copy(R.car.position).addScaledVector(f, 7).setY(1); camera.lookAt(ctl.target); dirty(2);
}
$('nGo').onclick = () => ride ? stopDrive() : startDrive(); $('stop').onclick = stopDrive;

// ---------- วัด FPS จริงบนเครื่องผู้ใช้ ----------
let bench = null;
$('bench').onclick = () => { if (bench) return; bench = { s: performance.now(), f: [], a: 0 }; $('benchV').textContent = 'กำลังวัด 6 วินาที'; dirty(); };
function benchStep(now, dt) {
  const o = camera.position.clone().sub(ctl.target), a = .006 * Math.min(dt, 40) / 16.7; o.applyAxisAngle(new THREE.Vector3(0, 1, 0), a); camera.position.copy(ctl.target).add(o); if (dt < 1000) bench.f.push(dt);
  if (now - bench.s > 6000 && bench.f.length) { const f = bench.f.slice().sort((x, y) => x - y), avg = f.reduce((x, y) => x + y, 0) / f.length, lo = f[Math.floor(f.length * .95)] || f.at(-1); $('benchV').textContent = `เฉลี่ย ${(1000 / avg).toFixed(0)} FPS ช่วงช้าสุด ${(1000 / lo).toFixed(0)} FPS`; bench = null; }
}

// ---------- render loop: วาดเมื่อมีอะไรเปลี่ยนเท่านั้น ----------
let last = 0, prev = false, fpsN = 0, fpsT = 0;
function draw(now) {
  renderer.info.reset(); let more = false; guide.update(camera, now);
  if (real) more = real.render(now, S.wind || bench); else renderer.render(scene, camera);
  drawLabels(); return more;
}
function loop(now) {
  requestAnimationFrame(loop); const dt = now - last; last = now;
  if (tween) { const k = Math.min(1, (now - tween.s) / tween.ms), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; camera.position.lerpVectors(tween.p0, tween.p, e); ctl.target.lerpVectors(tween.t0, tween.t, e); if (k >= 1) tween = null; dirty(4); }
  if (bench) benchStep(now, dt); if (ride) driveStep(dt); else ctl.update();
  if (need <= 0 && !(real && S.wind) && !bench && !(S.nav && S.guide && !calm)) { prev = false; return; }
  need--; if (prev) autoRes(dt, now); prev = true; if (draw(now)) dirty(1);
  fpsN++; if (now - fpsT > 500) { if (!$('pStat').hidden) stats(prev ? fpsN * 1000 / (now - fpsT) : 0); fpsN = 0; fpsT = now; }
}
function stats(f) { const i = renderer.info, b = renderer.getDrawingBufferSize(new THREE.Vector2()); $('sF').textContent = f.toFixed(0); $('sD').textContent = i.render.calls; $('sT').textContent = i.render.triangles.toLocaleString('en-US'); $('sR').textContent = `${b.x} x ${b.y} (${Math.round(Q.k * 100)}%)`; }
ctl.addEventListener('start', () => { tween = null; document.querySelectorAll('#views button').forEach(b => b.setAttribute('aria-pressed', false)); });
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('load').hidden = false; $('load').textContent = 'การ์ดจอหยุดตอบสนอง โหลดหน้านี้ใหม่เพื่อใช้งานต่อ'; });
addEventListener('pagehide', e => { if (!e.persisted) { real?.dispose(); renderer.dispose(); } });

showHour(); resize(); goView('drone1', 0); paintMode(); list(); info(); places(); roadList(); $('load').hidden = true;
// ช่องทางสำหรับทดสอบอัตโนมัติ
window.CRN2 = { S, THREE, renderer, scene, camera, ctl, goView, setReal, select, draw, resize, Q, get real() { return real; }, get view() { return view; }, guide, planRoute, startDrive, stopDrive, driveStep, setSurf, get ride() { return ride; }, setHour(h) { S.hour = h; showHour(); real?.setHour(h); }, place, commit, undo, dirty };
if (!qs.has('manual')) { requestAnimationFrame(loop); }
if (S.real) await setReal(true);
window.CRN2.ready = true;
