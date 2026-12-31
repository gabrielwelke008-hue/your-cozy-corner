// Sol, céu, materiais e sombras. A cidade parada projeta sombra uma vez só, num mapa grande; quem se mexe usa outro, pequeno e perto do jogador.
import * as THREE from 'three';
import * as L from './letreiros.js';
export const SOL = new THREE.Vector3(-.56, .74, .40).normalize(), NEVOA = 0xc3d3de;
export const tempo = { value: 0 }, mapaAO = { value: null }, areaAO = { value: new THREE.Vector4(-170, -170, 340, 340) }, macro = { value: null };
// a luz 0 é o sol; a luz 1 é preta e só empresta a sombra dos que se mexem
{ const k = 'lights_fragment_begin', a = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;', s = THREE.ShaderChunk[k]; if (!s.includes(a)) console.error('sombra dupla: o three mudou'); THREE.ShaderChunk[k] = s.replace(a, a + `
		#if UNROLLED_LOOP_INDEX == 0 && NUM_DIR_LIGHT_SHADOWS > 1
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias, directionalLightShadows[ 1 ].shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
		#endif`); }
const CEU = `
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); } float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
  float fb(vec2 p){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*vn(p); p=p*2.03+vec2(17.3,9.1); a*=.5; } return s; }
  vec3 ceu(vec3 d, vec3 sol){ float y=max(d.y,0.); vec3 c=mix(vec3(.62,.80,.96),vec3(.13,.36,.80),pow(y,.55))*1.25; c=mix(c,vec3(.98,.98,.94),exp(-y*8.)*.8); float s=max(dot(d,sol),0.); c+=vec3(1.,.82,.55)*(pow(s,6.)*.16+pow(s,60.)*.35+pow(s,900.)*4.);
    if(d.y>.02){ vec2 p=d.xz/(d.y+.16)*1.15+3.; float n=fb(p+fb(p*1.7)*.5), m=smoothstep(.46,.74,n)*smoothstep(.02,.22,d.y), l=fb(p+sol.xz*.12+fb(p*1.7)*.5); vec3 nu=mix(vec3(1.0,.98,.95),vec3(.66,.72,.80),smoothstep(-.05,.22,l-.45)); c=mix(c,nu*1.7,m*.88); } return c; }`;
export function criarCeu(cena, r) {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { sol: { value: SOL }, k: { value: 1 } }, vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }', fragmentShader: `varying vec3 d; uniform vec3 sol; uniform float k; ${CEU} void main(){ vec3 q=normalize(d); vec3 c=ceu(q,sol); if(q.y<0.) c=mix(vec3(.72,.77,.79),vec3(.30,.29,.26),smoothstep(0.,-.25,q.y)); gl_FragColor=vec4(c*k,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }), o = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; cena.add(o);
  const so = new THREE.Scene(), o2 = o.clone(); so.add(o2); const p = new THREE.PMREMGenerator(r); cena.environment = p.fromScene(so, 0, .1, 100).texture; cena.environmentIntensity = .8; cena.add(new THREE.HemisphereLight(0xf4efe6, 0xc9b190, .95)); return { malha: o, pmrem: p };
}
export function criarSol(cena, alto) {
  const s = new THREE.DirectionalLight(0xffe6bd, 4.3), q = new THREE.DirectionalLight(0x000000, 0); for (const l of [s, q]) { l.castShadow = true; cena.add(l, l.target); }
  s.shadow.mapSize.setScalar(alto ? 8192 : 3072); Object.assign(s.shadow.camera, { left: -178, right: 178, top: 160, bottom: -160, near: 1, far: 520 }); s.position.copy(SOL).multiplyScalar(260); s.shadow.bias = -.0004; s.shadow.normalBias = alto ? .07 : .16; s.shadow.radius = alto ? 1.4 : 1.2; s.shadow.autoUpdate = false; s.shadow.needsUpdate = false;
  q.shadow.mapSize.setScalar(alto ? 2048 : 1024); const R = 13; Object.assign(q.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 1, far: 80 }); q.shadow.bias = -.0005; q.shadow.normalBias = .02;
  return { sol: s, perto: q, assa(r) { const mex = []; cena.traverse(o => { if (o.isMesh) { if (o.userData.projeta) o.castShadow = true; else if (o.castShadow) { mex.push(o); o.castShadow = false; } } }); s.shadow.needsUpdate = true; const v = r.getRenderTarget(), c = new THREE.PerspectiveCamera(10, 1, .1, 1); c.position.y = 300; c.lookAt(0, 400, 1); const t = new THREE.WebGLRenderTarget(4, 4); r.setRenderTarget(t); r.render(cena, c); r.setRenderTarget(v); t.dispose(); cena.traverse(o => { if (o.isMesh && o.userData.projeta) o.castShadow = false; }); for (const o of mex) o.castShadow = true; }, segue(p) { q.target.position.copy(p); q.position.copy(p).addScaledVector(SOL, 40); } };
}
export async function criarMateriais(base, alto) {
  const TL = new THREE.TextureLoader(), an = alto ? 12 : 4, T = async (n, cor = true) => { const t = await TL.loadAsync(`${base}tex/${n}.webp`); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; }, pares = ['asfalto', 'calcada', 'paulista', 'reboco', 'telha', 'tijolo', 'bloco', 'aco', 'casca'], um = ['concreto', 'grama', 'cerca', 'terra', 'escorrido', 'folhas', 'macro'], R = {}; await Promise.all([...pares.flatMap(n => [T(n).then(t => { R[n] = t; }), alto && T(n + '_n', false).then(t => { R[n + '_n'] = t; })]), ...um.map(n => T(n, n !== 'macro').then(t => { R[n] = t; }))]); macro.value = R.macro;
  const S = (o, f) => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, ...o }); if (f) f(m); return m; };
  // chão: escurece perto das construções e varia de tom em manchas grandes, para a textura não parecer carimbo
  const chao = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, { mapaAO, areaAO, macro }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vChao;').replace('#include <project_vertex>', '#include <project_vertex>\nvChao=(modelMatrix*vec4(transformed,1.)).xz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vChao; uniform sampler2D mapaAO, macro; uniform vec4 areaAO;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat mc=texture2D(macro,vChao/31.).g*.6+texture2D(macro,vChao/11.3+.37).g*.4; diffuseColor.rgb*=.72+.56*mc;').replace('#include <aomap_fragment>', '#include <aomap_fragment>\nfloat aoC=texture2D(mapaAO,(vChao-areaAO.xy)/areaAO.zw).r; reflectedLight.indirectDiffuse*=aoC; reflectedLight.indirectSpecular*=aoC; reflectedLight.directDiffuse*=.55+.45*aoC;'); }; };
  const N = (n, k) => alto ? { map: R[n], normalMap: R[n + '_n'], normalScale: new THREE.Vector2(k, k) } : { map: R[n] };
  const M = {
    asfalto: S({ ...N('asfalto', .8), roughness: .93 }, chao), calcada: S({ ...N('calcada', .8), roughness: .88 }, chao), paulista: S({ ...N('paulista', .7), roughness: .8 }, chao), grama: S({ map: R.grama, roughness: 1 }, chao), terra: S({ map: R.terra, roughness: 1, color: 0xffffff }, chao), concreto: S({ map: R.concreto, roughness: .92 }),
    reboco: S({ ...N('reboco', .7), roughness: .92 }), tijolo: S({ ...N('tijolo', .9), roughness: .95 }), bloco: S({ ...N('bloco', .9), roughness: .95 }), telha: S({ ...N('telha', 1), roughness: .85 }), aco: S({ ...N('aco', 1), roughness: .55, metalness: .35 }), cerca: S({ map: R.cerca, roughness: .9 }), liso: S({ roughness: .55 }), metal: S({ roughness: .45, metalness: .55 }),
    vidro: S({ roughness: .06, metalness: .55, envMapIntensity: 1.7 }), vitrine: new THREE.MeshStandardMaterial({ color: 0x9fb4b8, roughness: .04, metalness: .3, transparent: true, opacity: .26, envMapIntensity: 2, depthWrite: false }), guarda: new THREE.MeshStandardMaterial({ color: 0x9cc0c4, roughness: .05, metalness: .3, transparent: true, opacity: .34, envMapIntensity: 1.6, depthWrite: false, side: 2 }), luz: S({ roughness: .9, emissive: 0xfff2d8, emissiveIntensity: .28 }),
    letra: S({ map: L.letras(), roughness: .5 }), interior: S({ map: L.interiores(), roughness: .9, emissive: 0xffffff, emissiveIntensity: .22 }), pixo: new THREE.MeshStandardMaterial({ map: L.pixo(), transparent: true, roughness: .8, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, depthWrite: false }), preco: S({ map: L.preco(), roughness: .5, emissive: 0xffffff, emissiveIntensity: .12 }), placa: null,
    pintura: S({ map: L.tinta(), transparent: true, roughness: .75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, depthWrite: false }, chao), escorrido: S({ map: R.escorrido, transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2, depthWrite: false }),
    casca: S({ ...N('casca', 1), vertexColors: false, roughness: 1, color: 0xe8ddd0 }), folha: new THREE.MeshStandardMaterial({ map: R.folhas, alphaTest: .42, side: THREE.DoubleSide, vertexColors: true, roughness: .72, envMapIntensity: .8, color: 0xf4ffe0, alphaToCoverage: alto }),
  }; M.interior.emissiveMap = M.interior.map; M.preco.emissiveMap = M.preco.map; for (const n of ['pintura', 'escorrido', 'letra']) if (M[n].map) M[n].map.wrapS = M[n].map.wrapT = THREE.RepeatWrapping; R.escorrido.wrapT = THREE.ClampToEdgeWrapping;
  M.folha.onBeforeCompile = s => { s.uniforms.tempo = tempo; s.uniforms.solV = { value: SOL }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tempo; varying vec3 vMundo;').replace('#include <begin_vertex>', `#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec3 oI=instanceMatrix[3].xyz; float f=oI.x*.7+oI.z*.9, al=clamp(position.y/9.,0.,1.); transformed.xz+=al*al*vec2(sin(tempo*.9+f),cos(tempo*.7+f*1.3))*.13; transformed+=normal*sin(tempo*2.6+dot(position,vec3(1.7,2.3,1.9))+f)*.035;
    #endif`).replace('#include <project_vertex>', '#include <project_vertex>\nvec4 wM=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwM=instanceMatrix*wM;\n#endif\nvMundo=(modelMatrix*wM).xyz;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 solV; varying vec3 vMundo;')
.replace('#include <alphatest_fragment>', 'vec3 gN=cross(dFdx(vMundo),dFdy(vMundo)); gN/=max(length(gN),1e-12); diffuseColor.a*=smoothstep(.12,.52,abs(dot(gN,normalize(vMundo-cameraPosition))))*smoothstep(.5,1.6,distance(vMundo,cameraPosition)); \n#include <alphatest_fragment>').replace('#include <normal_fragment_begin>', 'vec3 normal=vNormal/max(length(vNormal),1e-6); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
    #if NUM_DIR_LIGHTS > 0
    { float tr=max(dot(normalize(vMundo-cameraPosition),solV),0.); float so=1.;
      #if NUM_DIR_LIGHT_SHADOWS > 0
      so=receiveShadow?getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]):1.;
      #endif
      reflectedLight.directDiffuse+=diffuseColor.rgb*vec3(1.05,1.1,.35)*directionalLights[0].color*(.10+.30*pow(tr,3.))*(.3+.7*so)*.318; }
    #endif`); };
  return M;
}
