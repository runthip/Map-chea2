// วัสดุโหมดสมจริง: MeshStandardMaterial เติม noise ชุดเดียวกันเป็นคราบ ความหยาบ และ normal ผ่าน onBeforeCompile
import * as THREE from 'three';

const DECL = `
varying vec3 vWp; varying vec3 vWn; varying vec2 vUm;
uniform sampler2D uNoise; uniform float uNight; uniform vec3 uLamps[17]; uniform float uTime; uniform vec3 uSunV; uniform vec3 uSunC;
vec2 planar(vec3 p, vec3 n){ vec3 a=abs(n); return a.y>.62 ? p.xz : (a.x>a.z ? p.zy : p.xy); }
// ดันทิศ normal ด้วยความชันบนระนาบโลก
vec3 bump(vec3 n, vec2 d, vec3 wn){ vec3 a=abs(wn), o = a.y>.62 ? vec3(d.x,0.,d.y) : (a.x>a.z ? vec3(0.,d.y,d.x) : vec3(d.x,d.y,0.)); return normalize(n + mat3(viewMatrix)*o); }
`;

export function inject(mat, key, U, o) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp; varying vec3 vWn; varying vec2 vUm; uniform float uTime;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.vertex || ''))
      .replace('#include <project_vertex>', `vec4 wP=vec4(transformed,1.); vec3 wN=objectNormal;
#ifdef USE_INSTANCING
wP=instanceMatrix*wP; wN=mat3(instanceMatrix)*wN;
#endif
vWp=(modelMatrix*wP).xyz; vWn=normalize(mat3(modelMatrix)*wN); vUm=uv;
#include <project_vertex>`);
    let f = s.fragmentShader.replace('#include <common>', '#include <common>\n' + DECL + (o.decl || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.color || ''))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + (o.rough || ''))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + (o.normal || ''))
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
${o.emissive || ''}
if(uNight>.01){ float gl=0.; for(int i=0;i<17;i++){ vec3 q=vWp-uLamps[i]; float r2=dot(q,q); gl+=smoothstep(196.,0.,r2)/(1.+r2*.07); } totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.70,.40)*gl*uNight*1.5; }`);
    if (o.flat) f = f.replace('#include <normal_fragment_begin>', 'float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;\nvec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;');
    s.fragmentShader = f;
  };
  mat.customProgramCacheKey = () => 'crn2-' + key;
  return mat;
}

export function makeMaterials(U, touch, signs) {
  const S = o => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, metalness: 0, envMapIntensity: 1, ...o });
  const sample = `vec2 tp=planar(vWp,vWn); vec4 nA=texture2D(uNoise,tp*.045), nB=texture2D(uNoise,tp*.37);`;
  return {
    // ผนังทาสี: คราบน้ำไหล คราบใหญ่ และรอยดินกระเซ็นที่โคนผนัง
    wall: inject(S({ roughness: .88 }), 'wall', U, {
      color: sample + `float side=1.-step(.62,abs(vWn.y));
        float drip=texture2D(uNoise,vec2(tp.x*.55,tp.y*.035)).b;
        diffuseColor.rgb*=mix(1.,.80,side*smoothstep(.55,.95,drip)*.75)*(.93+.14*nA.a);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.62,.60,.53),smoothstep(.62,.95,nA.a)*.35);
        float sp=side*smoothstep(1.15,.05,vWp.y+(nB.b-.5)*1.1); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.16,.095),sp*.42);`,
      rough: `roughnessFactor=clamp(roughnessFactor+(nB.b-.5)*.25,.4,1.);`,
      normal: `normal=bump(normal,(texture2D(uNoise,tp*.9).rg-.5)*.16,vWn);`,
    }),
    // หลังคาเมทัลชีต: ลอนตามแนวลาด รอยต่อแผ่น คราบน้ำ และสีซีด
    roof: inject(S({ roughness: .52, metalness: .12 }), 'roof', U, {
      color: sample + `float rf=vUm.x/.32, fw=fwidth(rf), rk=1.-smoothstep(.18,.55,fw);
        float rib=abs(fract(rf)-.5)*2.; diffuseColor.rgb*=1.-rk*.20*smoothstep(.72,1.,rib);
        float run=texture2D(uNoise,vec2(vUm.x*.42,vUm.y*.03)).b;
        diffuseColor.rgb*=mix(1.,.72,smoothstep(.50,.95,run)*.6)*(.90+.2*nA.a);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.45+vec3(.17,.16,.14),smoothstep(.66,.98,nA.a)*.38);
        float sheet=abs(fract(vUm.x/6.1)-.5)*2.; diffuseColor.rgb*=1.-.16*smoothstep(.985,1.,sheet);`,
      rough: `roughnessFactor=clamp(roughnessFactor+(run-.5)*.35+(nB.b-.5)*.12,.25,1.);`,
      normal: `{ vec3 px=dFdx(vWp),py=dFdy(vWp); vec2 ux=dFdx(vUm),uy=dFdy(vUm); float dt=ux.x*uy.y-uy.x*ux.y; vec3 T=normalize((px*uy.y-py*ux.y)*sign(dt)+1e-6);
        float sl=sin(fract(rf)*6.2832); normal=normalize(normal+mat3(viewMatrix)*T*sl*.34*rk); normal=bump(normal,(texture2D(uNoise,tp*.12).rg-.5)*.10,vWn); }`,
    }),
    concrete: inject(S({ roughness: .92 }), 'concrete', U, {
      color: sample + `diffuseColor.rgb*=.72+.42*nA.a*.6+.28*nB.b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.29,.17,.11),smoothstep(.55,.9,nA.a)*.3);`,
      normal: `normal=bump(normal,(nB.rg-.5)*.3,vWn);`,
    }),
    court: inject(S({ roughness: .5 }), 'court', U, {
      color: sample + `diffuseColor.rgb*=.93+.12*nA.a+.05*nB.b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.24,.18),smoothstep(.6,.95,nA.a)*.22);`,
      rough: `roughnessFactor=mix(.46,.66,nA.a);`,
    }),
    plain: inject(S({ roughness: .7 }), 'plain', U, { color: sample + `diffuseColor.rgb*=.88+.2*nA.a;` }),
    metal: inject(S({ roughness: .42, metalness: .45 }), 'metal', U, { color: sample + `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.11,.06),smoothstep(.72,.98,nB.b)*.45);` }),
    paint: inject(S({ roughness: .3, metalness: .15 }), 'paint', U, { color: sample + `diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.22,.14),smoothstep(.95,.35,vWp.y)*.35);` }),
    // กระจก: สีจุดเป็นธงว่าเปิดไฟตอนกลางคืนหรือไม่
    glass: inject(S({ roughness: .12, metalness: .2 }), 'glass', U, {
      color: `float lit=vColor.r; diffuseColor.rgb=vec3(.045,.062,.07);`,
      normal: `normal=bump(normal,(texture2D(uNoise,planar(vWp,vWn)*.25).rg-.5)*.05,vWn);`,
      emissive: `totalEmissiveRadiance+=vec3(1.,.62,.28)*lit*uNight*(.62+.3*texture2D(uNoise,vWp.xz*.05).a);`,
    }),
    // แผ่นข้อความ สว่างเล็กน้อยตอนกลางคืนให้อ่านออก
    sign: inject(S({ roughness: .32, map: signs }), 'sign', U, { emissive: `totalEmissiveRadiance+=diffuseColor.rgb*(.12+uNight*.5);` }),
    // ไม้และผนังตีเกล็ด: ร่องทุก 14 ซม. ลายเสี้ยนตามยาว
    wood: inject(S({ roughness: .68 }), 'wood', U, {
      color: sample + `float pl=vUm.y/.14, pf=fwidth(pl), pk=1.-smoothstep(.25,.7,pf); float gr=texture2D(uNoise,vec2(vUm.x*.12,vUm.y*2.4)).b, id=fract(sin(floor(pl)*17.3)*437.5);
        diffuseColor.rgb*=(.80+.28*gr)*(.92+.14*id*pk); diffuseColor.rgb*=1.-.5*pk*smoothstep(.42,.5,abs(fract(pl)-.5));`,
      normal: `normal=bump(normal,(nB.rg-.5)*.08,vWn);` }),
    // กระจกหลังคาใส
    clear: S({ roughness: .06, metalness: .1, transparent: true, opacity: .22, depthWrite: false, side: THREE.DoubleSide }),
    lamp: inject(S({ roughness: .4 }), 'lamp', U, { emissive: `totalEmissiveRadiance+=vec3(1.,.78,.48)*uNight*9.;` }),
  };
}

// พื้นดิน: mask จากผังเดียวกับโหมดปกติ + noise หลายสเกล มีหญ้า ดินลูกรัง คอนกรีต แปลงพืช และรอยดินชื้น
export function groundMaterial(U, G) {
  return inject(new THREE.MeshStandardMaterial({ roughness: .96 }), 'ground', { ...U, ...G }, {
    decl: `uniform sampler2D uSplat; uniform vec3 uMap; float wet;
      float hash(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5); }`,
    color: `vec2 P=vWp.xz; vec4 a1=texture2D(uNoise,P*.0065), a2=clamp((texture2D(uNoise,P*.041+.3)+texture2D(uNoise,mat2(.8,.6,-.6,.8)*P*.0273)-1.)*.72+.5,0.,1.), a3=texture2D(uNoise,P*.31), a4=texture2D(uNoise,P*1.7);
      vec2 sp=(P-uMap.xy)/uMap.z; vec2 e=min(sp,1.-sp); float inside=smoothstep(0.,.05,min(e.x,e.y));
      vec3 m=texture2D(uSplat,sp+(a3.rg-.5)*.0022).rgb*inside; float br=(a3.b-.5)*.55+(a2.b-.5)*.35;
      float dist=length(vWp-cameraPosition), nearK=smoothstep(90.,12.,dist);
      vec3 grass=mix(vec3(.092,.142,.040),vec3(.178,.225,.066),a2.a); grass=mix(grass,vec3(.27,.25,.11),smoothstep(.55,.95,a1.a*.55+a2.b*.45)*.5);
      grass*=.70+.5*a3.b+(a4.b-.5)*.5*nearK;
      if(m.b>.05&&m.b<.5) grass=mix(grass,vec3(.155,.235,.062),.6)*(1.+.05*sign(sin(P.x*.62+P.y*.05)));
      // แปลงพืช: แถวปลูกกว้าง 1.5 ม.
      float row=sin((P.y+P.x*.21)*4.2), rowK=1.-smoothstep(.5,1.6,fwidth(P.y*4.2)); vec3 crop=mix(vec3(.14,.225,.052),vec3(.21,.28,.08),a1.a)*(.82+.35*a2.b); crop=mix(crop,vec3(.17,.10,.055),rowK*smoothstep(.35,.95,-row)*.6)*(.85+.3*a3.b);
      // นอกผัง: แปลงเกษตรต่อเนื่อง
      vec2 q=mat2(.94,.34,-.34,.94)*P/vec2(120.,78.); q.x+=hash(vec2(floor(q.y),3.))*.7; vec2 id=floor(q), fq=abs(fract(q)-.5); float h=hash(id);
      vec3 far=mix(vec3(.13,.21,.052),vec3(.235,.28,.095),h); far=mix(far,vec3(.21,.13,.075),step(.86,h)); far*=.8+.4*a1.a; far=mix(far,vec3(.035,.062,.018),smoothstep(.455,.49,max(fq.x,fq.y)+(a2.b-.5)*.04));
      vec3 land=mix(far,grass,inside); land=mix(land,crop,smoothstep(.6,.85,m.b));
      vec3 soil=mix(vec3(.34,.185,.108),vec3(.46,.295,.185),a2.a)*(.72+.55*a3.b)*(.88+.24*a4.b);
      vec3 conc=mix(vec3(.30,.262,.215),vec3(.43,.39,.33),a2.a)*(.82+.32*a3.b); conc=mix(conc,soil,smoothstep(.55,.9,a2.b)*.4);
      float D=smoothstep(.30,.62,m.r+br*step(.03,m.r)), K=smoothstep(.42,.55,m.g+br*.18);
      diffuseColor.rgb=mix(land,soil,D); diffuseColor.rgb=mix(diffuseColor.rgb,conc,max(K,smoothstep(.2,.4,m.g)*.55));
      wet=D*(1.-K)*smoothstep(.62,.86,a2.b*.6+a1.b*.4); diffuseColor.rgb*=1.-.5*wet;`,
    rough: `roughnessFactor=mix(.97,.22,wet*wet);`,
    normal: `{ float k=(1.-wet)*nearK; normal=bump(normal,(a3.rg-.5)*.42*(1.-wet)+(a4.rg-.5)*.55*k,vec3(0.,1.,0.)); }`,
  });
}

// ผิวถนน: ลาดยางมีเส้นขอบขาว เส้นประเหลือง รอยปะ / คอนกรีตมีรอยต่อแผ่นทุก 5 ม. / ลูกรัง
export function roadMaterial(U) {
  return inject(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 'road', U, {
    decl: `float rRough; float rBump;
      float mark(float d,float w,float f){ return (1.-smoothstep(w-f*.5,w+f*.5,d))*min(1.,2.2*w/f); }`,
    color: `float ty=vColor.r, hw=vColor.g*10., u=vUm.x, v=vUm.y, au=abs(u), ed=hw-au, fu=fwidth(u)+1e-4, fv=fwidth(v)+1e-4; vec2 P=vWp.xz;
      vec4 a2=texture2D(uNoise,P*.043+.2), a3=texture2D(uNoise,P*.33), a4=texture2D(uNoise,P*2.1); float nk=smoothstep(70.,8.,length(vWp-cameraPosition));
      vec3 soil=mix(vec3(.34,.185,.108),vec3(.46,.295,.185),a2.a)*(.72+.55*a3.b);
      float track=exp(-pow((au-hw*.46)/.34,2.));
      if(ty<.25){
        if(ed<(a3.b-.35)*.22) discard;
        vec3 c=mix(vec3(.078,.080,.084),vec3(.118,.118,.116),a2.a)*(.84+.3*a3.b)+(a4.b-.5)*.055*nk; c=mix(c,mix(vec3(.225,.150,.108),vec3(.315,.225,.168),a2.a)*(.86+.26*a3.b)+(a4.b-.5)*.05*nk,.62); c*=1.-.10*track;      // ฝุ่นดินแดงคลุมผิวตามภาพถนนจริง
        float patchy=smoothstep(.70,.73,texture2D(uNoise,P*vec2(.028,.035)).a); c*=1.-.28*patchy;
        c*=1.-.55*nk*(1.-smoothstep(.0,.022,abs(a3.b-.52)))*smoothstep(.5,.8,a2.b);
        c=mix(c,soil*.8,smoothstep(.62,.0,ed+(a3.b-.5)*.7)*.75);
        float wear=.62+.38*smoothstep(.25,.6,a3.b*.6+a4.b*.4), g=(vColor.b-.5)*2.;
        float eL=mark(abs(ed-.28),.055,fu)*(1.-step(.5,g*sign(u)));
        c=mix(c,vec3(.72,.72,.68),eL*wear);
        float dash=1.-smoothstep(1.5-fv*.5,1.5+fv*.5,abs(mod(v,9.)-1.5)); c=mix(c,vec3(.74,.50,.07),mark(au,.06,fu)*dash*wear);
        diffuseColor.rgb=c; rRough=mix(.92,.74,track); rBump=.30;
      } else if(ty<.75){
        float sl=floor(v/5.), h=fract(sin(sl*12.7+floor(hw*3.))*4375.5);
        vec3 c=mix(vec3(.40,.385,.35),vec3(.51,.495,.455),h*.5+a2.a*.5)*(.86+.24*a3.b)+(a4.b-.5)*.05*nk; c*=1.-.10*track;
        float jt=mark(abs(fract(v/5.+.5)-.5)*5.,.028,fv), jc=mark(au,.018,fu); c*=1.-.62*max(jt,jc*.8);
        c*=1.-.10*nk*smoothstep(.48,.5,fract(v*9.))*1.;
        c=mix(c,soil,smoothstep(.55,.0,ed+(a3.b-.5)*.6)*.45); c=mix(c,soil*.9,smoothstep(.62,.95,a2.b)*.32);
        diffuseColor.rgb=c; rRough=.88; rBump=.16;
      } else {
        if(ed<(a3.b-.3)*.4) discard;
        diffuseColor.rgb=soil*(1.-.18*track)*(.9+.2*a4.b); rRough=.97; rBump=.42;
      }`,
    rough: `roughnessFactor=rRough;`,
    normal: `normal=bump(normal,(a3.rg-.5)*rBump*.5+(a4.rg-.5)*rBump*nk,vec3(0.,1.,0.));`,
  });
}

export function leafMaterial(U, map, msaa) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .78, envMapIntensity: .85 });
  m.alphaToCoverage = msaa; m.shadowSide = THREE.DoubleSide;
  return inject(m, 'leaf' + (msaa ? 1 : 0), U, {
    flat: true,
    vertex: `#ifdef USE_INSTANCING
      { float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5; float s=sin(uTime*1.25+ph)+.5*sin(uTime*2.7+ph*1.7+position.x*2.); transformed.x+=s*.014*position.y; transformed.z+=s*.009*position.y; }
      #endif`,
    // เพิ่มค่า alpha ตามระดับ mipmap ไม่ให้พุ่มโปร่งหายเมื่ออยู่ไกล
    color: `{ vec2 tx=vMapUv*vec2(1024.,512.); float lod=.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx)))+1e-5); diffuseColor.a*=1.+max(0.,lod)*.26; }
      diffuseColor.rgb*=.86+.3*texture2D(uNoise,vWp.xz*.03).a;`,
    // แสงลอดใบเมื่อมองสวนแสง
    emissive: `totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.05,1.15,.55)*uSunC*(.045+.22*pow(max(dot(-normalize(vViewPosition),uSunV),0.),4.));`,
  });
}
export const barkMaterial = U => inject(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }), 'bark', U, {
  color: `float bk=texture2D(uNoise,vec2(vUm.x*.9,vUm.y*.12)).b; diffuseColor.rgb*=.55+.8*bk;`,
});
