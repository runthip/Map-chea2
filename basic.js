// โหมดปกติ: วัตถุละหนึ่ง mesh สีเรียบ ต้นไม้เป็นทรงกลม
import * as THREE from 'three';
import { MAP, M, wx, wz } from './layout.js';
import { buildModel } from './models.js';
import { paintGround, PLAIN } from './ground.js';
import { plainRoadGeometry } from './roads.js';
import { signTexture } from './signs.js';
import { SPECIES } from './plants.js';

export class BasicView {
  constructor(state, plants) {
    this.state = state; this.root = new THREE.Group(); this.items = new Map(); this.pickables = [];
    this.root.add(new THREE.HemisphereLight('#ffffff', '#b8c4a6', 2.1)); const sun = new THREE.DirectionalLight('#fff4e0', 1.9); sun.position.set(-60, 120, 70); this.root.add(sun);
    this.mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const tex = new THREE.CanvasTexture(paintGround(1024, PLAIN)); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const S = MAP.size * M, gm = new THREE.Mesh(new THREE.PlaneGeometry(S, S).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex })); gm.position.set(wx(MAP.x0) + S / 2, 0, wz(MAP.y0) + S / 2); this.root.add(gm);
    this.signMat = new THREE.MeshLambertMaterial({ map: signTexture(), vertexColors: true });
    for (const it of state.items) { const k = buildModel(it, false), sg = k.geometries().sign; delete k.mats.sign; const m = new THREE.Mesh(k.merged(), this.mat); if (sg) m.add(new THREE.Mesh(sg, this.signMat)); m.userData.id = it.id; this.items.set(it.id, m); this.pickables.push(m); this.root.add(m); }
    this.syncRoads();
    const by = {}; for (const p of plants) (by[p.s] ??= []).push(p);
    this.trees = new THREE.Group(); this.root.add(this.trees);
    const ball = new THREE.IcosahedronGeometry(1, 1), stem = new THREE.CylinderGeometry(.7, 1, 1, 6).translate(0, .5, 0), tm = new THREE.MeshLambertMaterial(), o = new THREE.Object3D(), c = new THREE.Color();
    for (const [s, list] of Object.entries(by)) {
      const K = SPECIES[s], a = new THREE.InstancedMesh(ball, tm, list.length), b = new THREE.InstancedMesh(stem, tm, list.length);
      list.forEach((p, i) => {
        o.rotation.set(0, p.a, 0); o.position.set(p.x, (K.trunk + K.up * .95) * p.k, p.z); o.scale.set(K.R * p.k, K.H * p.k * 1.05, K.R * p.k); o.updateMatrix(); a.setMatrixAt(i, o.matrix); a.setColorAt(i, c.set(K.ball).multiplyScalar(.88 + p.t * .26));
        o.position.y = 0; o.scale.set(K.girth * p.k, (K.trunk + K.up * .4) * p.k, K.girth * p.k); o.updateMatrix(); b.setMatrixAt(i, o.matrix); b.setColorAt(i, c.set(K.bark));
      });
      this.trees.add(a, b);
    }
    this.syncAll();
  }
  syncRoads() { if (this.roads) { this.roads.geometry.dispose(); this.roads.removeFromParent(); } this.roads = new THREE.Mesh(plainRoadGeometry(r => this.state.surf(r)), this.mat); this.root.add(this.roads); }
  syncAll() { for (const it of this.state.items) this.sync(it.id); this.trees.visible = !this.state.hiddenCats.has('tree'); }
  sync(id) { const it = this.state.get(id), m = this.items.get(id); m.position.set(it.x, 0, it.z); m.rotation.y = it.ry; m.visible = this.state.visible(it); m.updateMatrixWorld(); }
  pick(ray) { return ray.intersectObjects(this.pickables.filter(m => m.visible), false)[0]?.object.userData.id; }
  highlightGeometry(id) { return [this.items.get(id).geometry]; }
}
