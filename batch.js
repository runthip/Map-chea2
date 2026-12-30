// รวม mesh นิ่งที่ใช้วัสดุเดียวกันเป็นชิ้นเดียว แต่ยังรู้ว่าสามเหลี่ยมไหนเป็นของวัตถุใด
// ชิ้นที่ขยับ ซ่อน หรือถูกเลือกให้เปลี่ยนวัสดุ จะถูกดึงออกจากชุดรวมด้วย extract()
import * as THREE from 'three';
const m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3(), v = new THREE.Vector3();

export class StaticBatch {
  // parts: Map(id -> { geos:{mat:geometry}, matrix })
  constructor(parts, materials) {
    this.parts = parts; this.materials = materials; this.group = new THREE.Group(); this.meshes = []; this.loose = new Map();
    const byMat = {};
    for (const [id, p] of parts) for (const [m, g] of Object.entries(p.geos)) (byMat[m] ??= []).push([id, g, p.matrix]);
    for (const [m, list] of Object.entries(byMat)) {
      const nv = list.reduce((s, [, g]) => s + g.attributes.position.count, 0), ni = list.reduce((s, [, g]) => s + g.index.count, 0);
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), ranges = [];
      let a = 0, i = 0;
      for (const [id, g, mx] of list) {
        n3.getNormalMatrix(mx); const P = g.attributes.position, N = g.attributes.normal;
        for (let j = 0; j < P.count; j++) { v.fromBufferAttribute(P, j).applyMatrix4(mx).toArray(pos, (a + j) * 3); v.fromBufferAttribute(N, j).applyMatrix3(n3).normalize().toArray(nor, (a + j) * 3); }
        uv.set(g.attributes.uv.array, a * 2); col.set(g.attributes.color.array, a * 3);
        for (let j = 0; j < g.index.count; j++) idx[i + j] = g.index.array[j] + a;
        ranges.push({ id, start: i, count: g.index.count }); a += P.count; i += g.index.count;
      }
      const G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); G.setAttribute('color', new THREE.BufferAttribute(col, 3));
      G.setIndex(new THREE.BufferAttribute(idx.slice(), 1)); G.computeBoundingSphere();
      const mesh = new THREE.Mesh(G, materials[m]); mesh.castShadow = m !== 'court' && m !== 'clear' && m !== 'sign'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.userData = { full: idx, ranges, live: ranges }; mesh.name = 'batch:' + m;
      this.meshes.push(mesh); this.group.add(mesh);
    }
  }
  // เขียนดัชนีใหม่เฉพาะชิ้นที่ยังอยู่ในชุดรวม
  _reindex() {
    for (const mesh of this.meshes) {
      const u = mesh.userData, ix = mesh.geometry.index; let o = 0; const live = [];
      for (const r of u.ranges) if (!this.loose.has(r.id)) { ix.array.set(u.full.subarray(r.start, r.start + r.count), o); live.push({ id: r.id, start: o, count: r.count }); o += r.count; }
      const was = u.live.reduce((s, r) => s + r.count, 0); u.live = live;
      if (o !== was) { ix.needsUpdate = true; mesh.geometry.setDrawRange(0, o); mesh.visible = o > 0; }
    }
  }
  extract(id) {
    let g = this.loose.get(id); if (g) return g;
    const p = this.parts.get(id); g = new THREE.Group(); g.userData.id = id;
    for (const [m, geo] of Object.entries(p.geos)) { const mesh = new THREE.Mesh(geo, this.materials[m]); mesh.castShadow = m !== 'clear'; mesh.receiveShadow = true; mesh.userData.id = id; g.add(mesh); }
    this.loose.set(id, g); this.group.add(g); this._reindex(); return g;
  }
  restore(id) { const g = this.loose.get(id); if (!g) return; this.group.remove(g); this.loose.delete(id); this._reindex(); }
  idOf(hit) {
    if (hit.object.userData.id) return hit.object.userData.id;
    const i = hit.faceIndex * 3; return hit.object.userData.live?.find(r => i >= r.start && i < r.start + r.count)?.id;
  }
  dispose() { for (const m of this.meshes) m.geometry.dispose(); for (const [, p] of this.parts) for (const g of Object.values(p.geos)) g.dispose(); this.group.removeFromParent(); this.group.clear(); this.loose.clear(); }
}
