// ท้องฟ้ามีเมฆ ดาว ดวงอาทิตย์/จันทร์ และสีแสงตามเวลา
import * as THREE from 'three';
const C = h => new THREE.Color(h);
// s = sin(มุมเงยดวงอาทิตย์)
const KEYS = [
  { s: -.30, zen: C('#1a2a58'), hor: C('#33466e'), k: .42, gnd: C('#0b0f12') },
  { s: -.07, zen: C('#22386a'), hor: C('#a07c84'), k: .62, gnd: C('#2a2524') },
  { s: .06, zen: C('#5f8cc4'), hor: C('#f3cba4'), k: 1.0, gnd: C('#6a5f50') },
  { s: .30, zen: C('#3d7fca'), hor: C('#c6dcec'), k: 1.0, gnd: C('#67704a') },
  { s: 1.0, zen: C('#2f73c6'), hor: C('#bfd9ec'), k: 1.08, gnd: C('#6d774e') },
];
export function skyState(hour) {
  const a = (hour - 6.15) / 11.9 * Math.PI, s = Math.sin(a) * .88;         // ฤดูหนาวละติจูด ~17 องศาเหนือ
  let i = 0; while (i < KEYS.length - 2 && s > KEYS[i + 1].s) i++;
  const A = KEYS[i], B = KEYS[i + 1], t = Math.max(0, Math.min(1, (s - A.s) / (B.s - A.s)));
  const day = s > -.03, el = Math.asin(day ? Math.max(s, .035) : .62), az = Math.cos(a);
  const h = Math.cos(el), dir = day ? new THREE.Vector3(az * h, Math.sin(el), Math.sqrt(Math.max(.05, 1 - az * az)) * h * .9 + .12 * h) : new THREE.Vector3(-.45, .72, .4);
  dir.normalize();
  const sm = (x, a, b) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  const warm = sm(s, .02, .42), sun = day ? C('#ff9a55').lerp(C('#fff1dc'), warm) : C('#9db6e6');
  return { s, dir, sunDir: new THREE.Vector3(az * Math.cos(Math.asin(s)), s, Math.sqrt(Math.max(.05, 1 - az * az)) * .9).normalize(), day,
    zen: A.zen.clone().lerp(B.zen, t), hor: A.hor.clone().lerp(B.hor, t), gnd: A.gnd.clone().lerp(B.gnd, t), k: A.k + (B.k - A.k) * t,
    sun, sunI: day ? 3.5 * sm(s, -.03, .22) : (.75) * sm(-s, .03, .2), night: 1 - sm(s, -.08, .10) };
}
export function makeSky(U) {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: true,
    uniforms: { uNoise: U.uNoise, uTime: U.uTime, uZ: { value: C('#fff') }, uH: { value: C('#fff') }, uG: { value: C('#fff') }, uSun: { value: new THREE.Vector3() }, uSC: { value: C('#fff') }, uDisc: { value: 1 }, uNight: U.uNight },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform sampler2D uNoise; uniform float uTime,uDisc,uNight; uniform vec3 uZ,uH,uG,uSun,uSC;
      float cl(vec2 p){ return texture2D(uNoise,p).a*.55+texture2D(uNoise,p*2.3+.4).a*.27+texture2D(uNoise,p*1.9+.1).b*.18; }
      void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(uH,uZ,pow(smoothstep(0.,.75,y),.62));
        float mu=max(dot(d,uSun),0.); c+=uSC*(pow(mu,8.)*.10+pow(mu,64.)*.22);
        if(d.y>.005){ vec2 p=d.xz/(d.y+.14)*.105+uTime*.00035; float n=cl(p), m=smoothstep(.50,.72,n), sh=cl(p+uSun.xz*.022);
          vec3 lit=uH*.55+uSC*.42+uZ*.12, dk=uH*.50+uZ*.18; vec3 cc=mix(lit,dk,smoothstep(.45,.80,sh)*.85); c=mix(c,cc,m*smoothstep(.015,.16,d.y)*.92);
          if(uNight>.3){ vec2 g=d.xz/(d.y+.4)*95.; vec2 id=floor(g); float h=fract(sin(dot(id,vec2(41.3,289.1)))*43758.5); float st=smoothstep(.985,1.,h)*smoothstep(.35,.0,length(fract(g)-.5)); c+=vec3(.8,.88,1.)*st*(1.-m)*(uNight-.3)*1.1*smoothstep(.05,.3,d.y); } }
        c+=uSC*uDisc*smoothstep(.99965,.99985,dot(d,uSun))*9.;
        c=mix(c,uG,smoothstep(.0,-.10,d.y)); gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m); mesh.frustumCulled = false; mesh.renderOrder = -5;
  return mesh;
}
export function applySky(mesh, st) { const u = mesh.material.uniforms; u.uZ.value.copy(st.zen).multiplyScalar(st.k); u.uH.value.copy(st.hor).multiplyScalar(st.k); u.uG.value.copy(st.gnd).multiplyScalar(st.k * .55); u.uSun.value.copy(st.day ? st.sunDir : st.dir); u.uSC.value.copy(st.sun).multiplyScalar(st.day ? Math.min(1, st.sunI / 3) : .16); }
