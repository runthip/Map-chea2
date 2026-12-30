// post-processing: วาดฉากลง render target -> ambient occlusion จาก depth (ครึ่งความละเอียด) -> bloom เบา ๆ -> รวมภาพ
// ป้ายชื่อเป็น HTML อยู่นอกชุดนี้ จึงไม่มืดหรือเบลอตาม
import * as THREE from 'three';
const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const VP = `uniform sampler2D tDepth; uniform mat4 uInv; uniform vec2 uRes;
vec3 vp(vec2 u){ float d=texture2D(tDepth,u).x; vec4 p=uInv*vec4(vec3(u,d)*2.-1.,1.); return p.xyz/p.w; }`;

export class Post {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const H = THREE.HalfFloatType, rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false, ...o });
    this.main = rt({ depthBuffer: true, samples: 4 }); this.main.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.ao = rt({ type: THREE.UnsignedByteType }); this.ao2 = rt({ type: THREE.UnsignedByteType }); this.b = [rt(), rt(), rt(), rt()];
    const mk = (fragmentShader, u) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms: Object.fromEntries(Object.entries(u).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false });
    this.mAO = mk(`varying vec2 vUv; ${VP} uniform float uProj; uniform float uFar;
      float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
      void main(){ vec3 p=vp(vUv); if(-p.z>uFar){ gl_FragColor=vec4(1.); return; }
        vec2 t=1./uRes; vec3 l=vp(vUv-vec2(t.x,0.)),r=vp(vUv+vec2(t.x,0.)),d=vp(vUv-vec2(0.,t.y)),u=vp(vUv+vec2(0.,t.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, dy=abs(d.z-p.z)<abs(u.z-p.z)?p-d:u-p; vec3 n=normalize(cross(dx,dy));
        float R=1.7, pr=clamp(uProj*R/-p.z,3.,uRes.y*.12), a0=ign(gl_FragCoord.xy)*6.2832, o=0.;
        for(int i=0;i<10;i++){ float k=(float(i)+.5)/10., a=a0+float(i)*2.39996; vec2 s=vUv+vec2(cos(a),sin(a))*pr*k*t; vec3 v=vp(s)-p; float vv=dot(v,v); o+=max(dot(v,n)-.02-.0012*-p.z,0.)/(vv+.12)*smoothstep(R*R*2.2,0.,vv); }
        float A=clamp(1.-o*.21,0.,1.); gl_FragColor=vec4(vec3(mix(A,1.,smoothstep(uFar*.55,uFar,-p.z))),1.); }`, { tDepth: null, uInv: new THREE.Matrix4(), uRes: new THREE.Vector2(), uProj: 1, uFar: 260 });
    this.mBlur = mk(`varying vec2 vUv; ${VP} uniform sampler2D tAO; void main(){ float z=vp(vUv).z,s=0.,w=0.; for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){ vec2 u=vUv+(vec2(x,y)+.5)/uRes; float k=exp(-abs(vp(u).z-z)*2./(1.-z*.02)); s+=texture2D(tAO,u).r*k; w+=k; } gl_FragColor=vec4(vec3(w>0.?s/w:1.),1.); }`, { tAO: null, tDepth: null, uInv: this.mAO.uniforms.uInv.value, uRes: new THREE.Vector2() });
    this.mBright = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 uT; uniform float uTh; void main(){ vec3 c=vec3(0.); for(int y=0;y<2;y++)for(int x=0;x<2;x++) c+=min(texture2D(t,vUv+(vec2(x,y)-.5)*uT*2.).rgb,vec3(12.)); c*=.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*max(0.,l-uTh)/max(l,1e-4),1.); }`, { t: null, uT: new THREE.Vector2(), uTh: 1.5 });
    this.mGauss = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 uD; void main(){ vec3 c=texture2D(t,vUv).rgb*.227; c+=(texture2D(t,vUv+uD*1.385).rgb+texture2D(t,vUv-uD*1.385).rgb)*.316; c+=(texture2D(t,vUv+uD*3.231).rgb+texture2D(t,vUv-uD*3.231).rgb)*.0703; gl_FragColor=vec4(c,1.); }`, { t: null, uD: new THREE.Vector2() });
    this.mOut = mk(`varying vec2 vUv; uniform sampler2D t; uniform sampler2D tAO; uniform sampler2D b0; uniform sampler2D b1; uniform float uB;
      void main(){ vec3 c=texture2D(t,vUv).rgb; float a=texture2D(tAO,vUv).r; c*=mix(vec3(a),vec3(1.),.12*(1.-a)); c+=(texture2D(b0,vUv).rgb*.55+texture2D(b1,vUv).rgb*.45)*uB;
        vec2 q=vUv-.5; c*=1.-dot(q,q)*.28; gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))-.5)/255.; }`, { t: null, tAO: null, b0: null, b1: null, uB: .22 });
    this.mOut.toneMapped = true;
  }
  resize(w, h) {
    const f = (t, k) => t.setSize(Math.max(2, w / k | 0), Math.max(2, h / k | 0));
    f(this.main, 1); f(this.ao, 2); f(this.ao2, 2); f(this.b[0], 4); f(this.b[1], 4); f(this.b[2], 10); f(this.b[3], 10); this.w = w; this.h = h;
  }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r, D = this.main.depthTexture, A = this.mAO.uniforms, B = this.mBlur.uniforms;
    r.setRenderTarget(this.main); r.render(scene, camera);
    A.tDepth.value = B.tDepth.value = D; A.uInv.value.copy(camera.projectionMatrixInverse); A.uRes.value.set(this.ao.width, this.ao.height); B.uRes.value.copy(A.uRes.value); A.uProj.value = camera.projectionMatrix.elements[5] * this.ao.height / 2;
    this.pass(this.mAO, this.ao); B.tAO.value = this.ao.texture; this.pass(this.mBlur, this.ao2);
    this.mBright.uniforms.t.value = this.main.texture; this.mBright.uniforms.uT.value.set(1 / this.w, 1 / this.h); this.pass(this.mBright, this.b[0]);
    const g = (s, t, x, y) => { this.mGauss.uniforms.t.value = s.texture; this.mGauss.uniforms.uD.value.set(x / t.width, y / t.height); this.pass(this.mGauss, t); };
    g(this.b[0], this.b[1], 1, 0); g(this.b[1], this.b[0], 0, 1); g(this.b[0], this.b[2], 1, 0); g(this.b[2], this.b[3], 0, 1);
    const O = this.mOut.uniforms; O.t.value = this.main.texture; O.tAO.value = this.ao2.texture; O.b0.value = this.b[0].texture; O.b1.value = this.b[3].texture;
    this.pass(this.mOut, null);
  }
  dispose() { this.main.depthTexture.dispose(); for (const t of [this.main, this.ao, this.ao2, ...this.b]) t.dispose(); for (const m of [this.mAO, this.mBlur, this.mBright, this.mGauss, this.mOut]) m.dispose(); this.quad.geometry.dispose(); }
}
