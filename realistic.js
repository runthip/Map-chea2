// โหมดสมจริง: โมดูลแยก โหลดเมื่อเปิดครั้งแรก สร้างทุกอย่างใน constructor และคืนทุกอย่างใน dispose()
import * as THREE from 'three';
import { signTexture } from './signs.js';
import { MAP, M, wx, wz, LAMPS, GLOWS, AREAS } from './layout.js';
import { buildModel } from './models.js';
import { Kit, rng } from './kit.js';
import { paintGround, MASK } from './ground.js';
import { makeNoise, makeLeaves } from './textures.js';
import { treeGeometry, grassGeometry, SPECIES, inPoly } from './plants.js';
import { NET, roadGeometry, distToNet } from './roads.js';
import { makeMaterials, groundMaterial, roadMaterial, leafMaterial, barkMaterial } from './materials.js';
import { StaticBatch } from './batch.js';
import { makeSky, applySky, skyState } from './sky.js';
import { Post } from './post.js';

const hill = (x, z) => { const r = Math.hypot(x, z), q = Math.max(0, Math.min(1, (r - 215) / 700)), k = q * q * (3 - 2 * q); return k * (34 + 30 * Math.sin(x * .0052 + 1.2) * Math.cos(z * .0044) + 16 * Math.sin(x * .013 + z * .011)); };

export class Realistic {
  constructor({ renderer, scene, camera, state, plants, touch, hour }) {
    Object.assign(this, { r: renderer, scene, camera, state, touch }); this.trash = []; this.frame = 0; this.lastShadow = -99;
    // จำค่าเดิมของ renderer และฉากไว้คืนตอนปิดโหมด
    this.saved = { fog: scene.fog, env: scene.environment, bg: scene.background, tm: renderer.toneMapping, ex: renderer.toneMappingExposure, sh: renderer.shadowMap.enabled, st: renderer.shadowMap.type, au: renderer.shadowMap.autoUpdate };
    this.root = new THREE.Group(); scene.add(this.root);
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false;
    const noise = this.keep(makeNoise(256));
    this.U = { uNoise: { value: noise }, uNight: { value: 0 }, uTime: { value: 0 }, uLamps: { value: [...LAMPS.map(([a, b]) => new THREE.Vector3(wx(a), 4.4, wz(b))), ...GLOWS.map(([a, b, y]) => new THREE.Vector3(wx(a), y, wz(b)))] }, uSunV: { value: new THREE.Vector3() }, uSunC: { value: new THREE.Color() } };
    this.buildGround(); this.buildBatch(); this.buildTrees(plants); this.buildLight();
    this.post = touch ? null : new Post(renderer);
    this.syncAll(); this.setHour(hour); this.applyLight();
  }
  keep(o) { this.trash.push(o); return o; }

  buildGround() {
    const tex = this.keep(new THREE.CanvasTexture(paintGround(this.touch ? 1024 : 2048, MASK, true))); tex.flipY = false; tex.anisotropy = 4; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    const g = this.keep(new THREE.PlaneGeometry(2600, 2600, 72, 72).rotateX(-Math.PI / 2)), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hill(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    const m = this.keep(groundMaterial(this.U, { uSplat: { value: tex }, uMap: { value: new THREE.Vector3(wx(MAP.x0), wz(MAP.y0), MAP.size * M) } }));
    const mesh = new THREE.Mesh(g, m); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; this.root.add(mesh); this.ground = mesh;
    this.roadMat = this.keep(roadMaterial(this.U)); this.syncRoads();
  }
  syncRoads() { if (this.roads) { this.roads.geometry.dispose(); this.roads.removeFromParent(); } this.roads = new THREE.Mesh(roadGeometry(r => this.state.surf(r)), this.roadMat); this.roads.receiveShadow = true; this.root.add(this.roads); }
  buildBatch() {
    this.mats = makeMaterials(this.U, this.touch, signTexture()); Object.values(this.mats).forEach(m => this.keep(m));
    const parts = new Map(), o = new THREE.Object3D();
    for (const it of this.state.items) { o.position.set(it.x, 0, it.z); o.rotation.set(0, it.ry, 0); o.updateMatrix(); parts.set(it.id, { geos: buildModel(it, true).geometries(), matrix: o.matrix.clone(), x: it.x, z: it.z, ry: it.ry }); }
    const k = new Kit();                     // เสาไฟและหลักขอบทาง (ไม่ใช่วัตถุที่เลือกได้)
    for (const [a, b] of LAMPS) { const x = wx(a), z = wz(b); k.tube('metal', '#dfe2df', [x, 0, z], [x, 4.7, z], .055, .04, 6); k.tube('metal', '#dfe2df', [x, 4.6, z], [x + .7, 4.75, z], .03, .03, 4); k.box('lamp', '#f3f1e6', x + .75, 4.66, z, .5, .08, .2, true); }
    // ขอบทางขาวดำริมถนนทางเข้า ตามภาพโดรน
    const E = NET.find(r => r.id === 'entry'); for (let i = 13; i < 88; i++) { const p = E.pts[i], n = E.nor[i], a = Math.atan2(-n[0], -n[1]) ; const s = -(E.half + .16); k.at(p[0] + n[0] * s, 0, p[1] + n[1] * s, a, q => q.box('plain', i % 2 ? '#eceee9' : '#2c3032', 0, 0, 0, .98, .17, .2)); }
    parts.set('_fix', { geos: k.geometries(), matrix: new THREE.Matrix4() });
    this.batch = new StaticBatch(parts, this.mats); this.root.add(this.batch.group);
  }
  buildTrees(plants) {
    const atlas = this.keep(makeLeaves(this.touch ? 128 : 256)), leaf = this.keep(leafMaterial(this.U, atlas, !this.touch)), bark = this.keep(barkMaterial(this.U));
    const cut = this.touch ? .5 : 1, by = {}; this.trees = new THREE.Group(); this.root.add(this.trees); this.sets = [];
    for (const p of plants) if (p.q <= cut) (by[p.s] ??= []).push({ ...p, y: 0 });
    const r = rng(99);                        // แนวไม้ไกลตามเนินรอบโรงเรียน
    for (let i = 0; i < (this.touch ? 160 : 420); i++) { const a = r() * 6.283, d = 235 + Math.pow(r(), 1.5) * 620, x = Math.cos(a) * d, z = Math.sin(a) * d; const row = Math.round(z / 78) * 78 + (r() - .5) * 9; const Z = r() < .6 ? row : z; if (Math.hypot(x, Z) > 230) by[r() < .5 ? 'mango' : 'rain'].push({ x, z: Z, y: hill(x, Z) - .3, k: 1 + r() * .7, a: r() * 6.283, t: r() }); }
    const o = new THREE.Object3D(), c = new THREE.Color(); this.count = 0;
    for (const [s, list] of Object.entries(by)) {
      const K = SPECIES[s], N = list.length, mx = new Float32Array(N * 16), tint = new Float32Array(N * 3), wood = new Float32Array(N * 3); this.count += N;
      list.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set(0, p.a, 0); o.scale.set(p.k, p.k * (.9 + p.t * .22), p.k); o.updateMatrix(); o.matrix.toArray(mx, i * 16); c.set(K.tint); c.offsetHSL((p.t - .5) * .045, 0, (p.t - .5) * .10); c.multiplyScalar(1.75).toArray(tint, i * 3); c.set(K.bark).multiplyScalar(.8 + p.t * .4).toArray(wood, i * 3); });
      const mk = (g, m, shadow) => { const q = new THREE.InstancedMesh(this.keep(g), m, N); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.setColorAt(0, c); q.instanceColor.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = shadow; q.receiveShadow = true; this.trees.add(q); this.keep(q); return q; };
      const n = treeGeometry(s, true), f = treeGeometry(s, false);
      this.sets.push({ list, mx, tint, wood, small: s === 'shrub' || s === 'bush', near: [mk(n.leaf, leaf, true), n.wood && mk(n.wood, bark, true)], far: [mk(f.leaf, leaf, true), f.wood && mk(f.wood, bark, false)] });
    }
    // กอหญ้าในสนามและสวน เฉพาะเมื่อกล้องอยู่ต่ำ
    if (!this.touch) {
      const lawns = [AREAS.find(a => a.k === 'lawn').p, [[558, 558], [634, 558], [634, 620], [558, 620]], [[480, 568], [512, 568], [512, 620], [480, 620]], [[748, 562], [800, 547], [812, 572], [748, 578]], [[536, 294], [562, 285], [600, 322], [508, 322]]], n = [900, 520, 260, 420, 420], pts = [];
      lawns.forEach((L, i) => { const X = L.map(q => q[0]), Y = L.map(q => q[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); for (let j = 0; j < n[i]; j++) { const x = x0 + r() * (x1 - x0), y = y0 + r() * (y1 - y0); if (inPoly(x, y, L) && distToNet(wx(x), wz(y)) > .4) pts.push([x, y]); } });
      const q = new THREE.InstancedMesh(this.keep(grassGeometry()), leaf, pts.length); pts.forEach(([x, y], i) => { const k = .5 + r() * .6; o.position.set(wx(x), 0, wz(y)); o.rotation.set(0, r() * 6.28, 0); o.scale.set(k, k * .7, k); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.setColorAt(i, c.set('#c4d68f').multiplyScalar(1.2 + r() * .4)); });
      q.receiveShadow = true; this.grass = q; this.keep(q); this.trees.add(q);
    }
    this.lodAt = new THREE.Vector3(1e9, 0, 0);
  }
  // แบ่งต้นไม้ใกล้/ไกลตามกล้อง เรียกใหม่เมื่อกล้องขยับพอสมควรเท่านั้น
  updateLOD() {
    const p = this.camera.position; if (p.distanceToSquared(this.lodAt) < 25) return false; this.lodAt.copy(p);
    const D = this.touch ? 42 : 95;
    for (const S of this.sets) {
      const lim = (S.small ? D * .55 : D) ** 2; let a = 0, b = 0;
      S.list.forEach((t, i) => {
        const dx = t.x - p.x, dy = t.y + 3 - p.y, dz = t.z - p.z, near = dx * dx + dy * dy + dz * dz < lim, set = near ? S.near : S.far, k = near ? a++ : b++;
        const m = S.mx.subarray(i * 16, i * 16 + 16); set[0].instanceMatrix.array.set(m, k * 16); set[0].instanceColor.array.set(S.tint.subarray(i * 3, i * 3 + 3), k * 3);
        if (set[1]) { set[1].instanceMatrix.array.set(m, k * 16); set[1].instanceColor.array.set(S.wood.subarray(i * 3, i * 3 + 3), k * 3); }
      });
      for (const [set, n] of [[S.near, a], [S.far, b]]) for (const q of set) if (q) { q.count = n; q.visible = n > 0; q.instanceMatrix.needsUpdate = q.instanceColor.needsUpdate = true; }
    }
    if (this.grass) this.grass.visible = p.y < 40;
    return true;
  }
  buildLight() {
    this.sun = new THREE.DirectionalLight('#fff', 3); this.sun.castShadow = true; const s = this.sun.shadow; s.mapSize.setScalar(this.touch ? 1024 : 2048); s.bias = -.0004; s.normalBias = this.touch ? .16 : .07; s.radius = this.touch ? 1.4 : 1.8;
    this.root.add(this.sun, this.sun.target);
    this.sky = makeSky(this.U); this.keep(this.sky.geometry); this.keep(this.sky.material); this.root.add(this.sky);
    this.envSky = new THREE.Mesh(this.sky.geometry, this.keep(this.sky.material.clone())); this.envSky.material.uniforms.uNoise.value = this.U.uNoise.value; this.envSky.material.uniforms.uDisc.value = 0; this.envSky.material.toneMapped = false;
    this.envScene = new THREE.Scene(); this.envScene.add(this.envSky); this.pmrem = new THREE.PMREMGenerator(this.r); this.scene.fog = new THREE.FogExp2('#fff', .00135);
  }
  // แถบเวลาเรียก setHour ได้ถี่เท่าไรก็ได้ แต่แสงถูกคำนวณจริงไม่เกินเฟรมละครั้งใน render()
  setHour(h) { this.hour = h; this.lightDirty = true; }
  applyLight() {
    const st = this.st = skyState(this.hour); this.lightDirty = false; applySky(this.sky, st); applySky(this.envSky, st); this.U.uNight.value = this.envSky.material.uniforms.uNight.value = st.night;
    this.sun.color.copy(st.sun); this.sun.intensity = st.sunI; this.U.uSunC.value.copy(st.sun).multiplyScalar(st.sunI);
    this.scene.fog.color.copy(st.hor).multiplyScalar(st.k * .82); this.scene.fog.density = .0011 + .0002 * (1 - Math.min(1, Math.max(0, st.s * 3)));
    this.r.toneMappingExposure = .80 + .42 * (1 - Math.min(1, Math.max(0, (st.s + .02) / .34))) + .10 * st.night; this.scene.environmentIntensity = .95 + st.night * .5; this.envDirty = true; this.shadowDirty = true;
  }
  updateEnv(now) {                            // bake แสงท้องฟ้า เว้นระยะระหว่างลากแถบเวลา
    if (!this.envDirty || now - (this.envAt || -1e9) < 130) return; this.envAt = now; this.envDirty = false;
    const t = this.pmrem.fromScene(this.envScene, 0, .1, 50, { size: this.touch ? 64 : 128 }); this.envRT?.dispose(); this.envRT = t; this.scene.environment = t.texture;
  }
  // กรอบเงาพอดีกับพื้นที่ที่กล้องเห็น เพื่อให้เงาคมที่สุดเท่าที่ขนาด shadow map ให้ได้
  fitShadow() {
    const c = this.camera, v = this._v ??= new THREE.Vector3(), far = Math.min(230, Math.max(48, c.position.y * 3.2 + 30)), pts = [];
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, .2]]) { v.set(x, y, .5).unproject(c).sub(c.position).normalize(); const t = v.y < -.01 ? Math.min(far, -c.position.y / v.y) : far; pts.push([c.position.x + v.x * t, c.position.z + v.z * t]); }
    const x0 = Math.min(...pts.map(p => p[0])), x1 = Math.max(...pts.map(p => p[0])), z0 = Math.min(...pts.map(p => p[1])), z1 = Math.max(...pts.map(p => p[1]));
    let R = Math.min(135, Math.max(20, Math.hypot(x1 - x0, z1 - z0) / 2)); R = Math.ceil(R / 6) * 6; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, L = this.sun, s = L.shadow, S = s.camera, d = this.st.dir;
    // ปัดศูนย์กลางให้ลงช่อง texel กันขอบเงาสั่น
    const right = new THREE.Vector3(0, 1, 0).cross(d).normalize(), up = d.clone().cross(right), tx = 2 * R / s.mapSize.x, o = new THREE.Vector3(cx, 0, cz), a = Math.round(o.dot(right) / tx) * tx, b = Math.round(o.dot(up) / tx) * tx, e = o.dot(d);
    L.target.position.copy(right.multiplyScalar(a)).addScaledVector(up, b).addScaledVector(d, e); L.position.copy(L.target.position).addScaledVector(d, 260); L.updateMatrixWorld(); L.target.updateMatrixWorld();
    if (S.right !== R) { S.left = S.bottom = -R; S.right = S.top = R; S.near = 20; S.far = 480; S.updateProjectionMatrix(); }
    this.shadowR = R;
  }
  syncAll() { for (const it of this.state.items) this.sync(it.id); this.trees.visible = !this.state.hiddenCats.has('tree'); this.shadowDirty = true; }
  sync(id, held) {
    const it = this.state.get(id), p = this.batch.parts.get(id), moved = Math.abs(it.x - p.x) > 1e-4 || Math.abs(it.z - p.z) > 1e-4 || Math.abs(it.ry - p.ry) > 1e-5, vis = this.state.visible(it);
    if (moved || !vis || held) { const g = this.batch.extract(id); g.position.set(it.x, 0, it.z); g.rotation.y = it.ry; g.visible = vis; g.updateMatrixWorld(true); } else this.batch.restore(id);
    this.shadowDirty = true;
  }
  pick(ray) { const L = []; for (const m of this.batch.meshes) if (m.visible) L.push(m); for (const g of this.batch.loose.values()) if (g.visible) L.push(...g.children); const h = ray.intersectObjects(L, false); for (const q of h) { const id = this.batch.idOf(q); if (id && id !== '_fix') return id; } }
  highlightGeometry(id) { return Object.values(this.batch.parts.get(id).geos); }
  lite() { this.post?.dispose(); this.post = null; this.r.setRenderTarget(null); }       // เครื่องช้ามาก: วาดตรงลงจอ
  resize(w, h) { this.post?.resize(w, h); }
  render(now, wind) {
    this.frame++; if (wind) this.U.uTime.value = now / 1000;
    if (this.lightDirty) this.applyLight(); this.updateEnv(now);
    if (this.updateLOD()) this.shadowDirty = true;
    const c = this.camera; (this._pm ??= new THREE.Matrix4()); if (!this._pm.equals(c.matrixWorld)) { this._pm.copy(c.matrixWorld); this.shadowDirty = true; }
    if (this.shadowDirty && this.frame - this.lastShadow >= (this.touch ? 6 : 3)) { this.fitShadow(); this.r.shadowMap.needsUpdate = true; this.shadowDirty = false; this.lastShadow = this.frame; }
    this.sky.position.copy(c.position); this.U.uSunV.value.copy(this.st.dir).transformDirection(c.matrixWorldInverse);
    if (this.post) this.post.render(this.scene, c); else this.r.render(this.scene, c);
    return this.lightDirty || this.envDirty || this.shadowDirty;          // ยังมีงานค้าง ให้วาดต่ออีกเฟรม
  }
  dispose() {
    this.roads.geometry.dispose(); this.batch.dispose(); this.post?.dispose(); this.envRT?.dispose(); this.pmrem.dispose(); this.sun.shadow.dispose(); this.sun.dispose(); this.trash.forEach(o => o.dispose()); this.root.removeFromParent();
    const s = this.saved, r = this.r; Object.assign(this.scene, { fog: s.fog, environment: s.env, background: s.bg, environmentIntensity: 1 }); r.toneMapping = s.tm; r.toneMappingExposure = s.ex; r.shadowMap.enabled = s.sh; r.shadowMap.type = s.st; r.shadowMap.autoUpdate = s.au; r.setRenderTarget(null); this.trash.length = 0;
  }
}
