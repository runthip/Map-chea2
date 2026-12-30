// เส้นแดงแนะนำการเดินรถ: เส้นโครงข่ายบาง ๆ และเส้นทางที่เลือกซึ่งมีลูกศรเลื่อนตามทิศที่ขับ
import * as THREE from 'three';
import { NET } from './roads.js';

function strip(lines) {
  const P = [], D = [], S = [], I = [];
  for (const pts of lines) {
    const o = P.length / 3; let s = 0;
    pts.forEach((p, i) => { const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); for (const e of [-1, 1]) { P.push(p[0], .14, p[1]); D.push(n[0] * e, n[1] * e); S.push(s, e); } if (i) { const q = o + (i - 1) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dir', new THREE.Float32BufferAttribute(D, 2)); g.setAttribute('sv', new THREE.Float32BufferAttribute(S, 2)); g.setIndex(I); return g;
}
export class Guide {
  constructor() {
    this.root = new THREE.Group(); this.U = { uW: { value: .5 }, uT: { value: 0 } };
    this.net = this.make(strip(NET.map(r => r.pts.slice(r.i0, r.i1 + 1))), false); this.path = null; this.root.add(this.net);
  }
  make(geo, arrows) {
    const g = new THREE.Group();
    for (const through of [false, true]) {       // รอบสองวาดจาง ๆ ให้เห็นแนวเส้นใต้พุ่มไม้และหลังคา
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: !through, side: THREE.DoubleSide, uniforms: { ...this.U, uA: { value: through ? .42 : .92 } },
        vertexShader: `attribute vec2 dir; attribute vec2 sv; uniform float uW; varying vec2 vS; void main(){ vS=sv; vec3 p=position; p.xz+=dir*uW*${arrows ? '1.7' : '1.'}; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: `uniform float uA,uT,uW; varying vec2 vS; void main(){ vec3 c=vec3(.86,.045,.02);
          ${arrows ? 'float L=uW*7., k=abs(fract((vS.x-uT*7.+abs(vS.y)*uW*1.5)/L)-.5)*L; c=mix(c,vec3(1.),(1.-smoothstep(uW*.38,uW*.52,k))*(1.-smoothstep(.70,.80,abs(vS.y))));' : ''}
          gl_FragColor=vec4(c,uA*(1.-smoothstep(.86,1.,abs(vS.y))));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
      const q = new THREE.Mesh(geo, m); q.frustumCulled = false; q.renderOrder = through ? 20 : 21; g.add(q);
    }
    return g;
  }
  setPath(pts) {
    if (this.path) { this.path.removeFromParent(); this.path.children[0].geometry.dispose(); this.path.children.forEach(m => m.material.dispose()); this.path = null; }
    if (pts?.length > 1) { this.path = this.make(strip([pts]), true); this.path.position.y = .05; this.path.children.forEach(m => m.renderOrder += 5); this.root.add(this.path); }
    this.net.children.forEach((m, i) => m.material.uniforms.uA.value = (i ? .42 : .92) * (this.path ? .35 : 1));
  }
  // ระหว่างขับ ไม่วาดเส้นทะลุวัตถุ เพื่อไม่ให้ทับตัวรถ
  driving(on) { for (const g of [this.net, this.path]) if (g) g.children[1].visible = !on; }
  update(camera, now) { this.U.uW.value = .34 * Math.min(2.6, Math.max(.8, camera.position.y / 45)); this.U.uT.value = now / 1000 % 1000; }
}
