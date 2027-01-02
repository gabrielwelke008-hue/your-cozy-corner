// Lanterna de LED: vermelho de verdade (sem virar laranja), linha acesa na ponta do aerofólio e a luz vermelha batendo na lataria e no chão em volta.
import * as THREE from 'three';
export const LED = { noite: null, luz: {} }; // noite: quem diz se está escuro (acende.js); luz: onde fica a lanterna de cada carro (carros.js)
// ponta do aerofólio de cada carro, de meio a canto [x, y, z]; quem já tem barra de luz ou é clássico fica sem
const LINHA = {
  golf: [[0, 1.383, -1.75], [.14, 1.383, -1.745], [.28, 1.379, -1.736], [.42, 1.369, -1.712], [.50, 1.352, -1.675]],
  cupe: [[0, 1.274, -1.717], [.14, 1.271, -1.715], [.28, 1.265, -1.704], [.42, 1.251, -1.68], [.55, 1.232, -1.634]],
  integra: [[0, 1.074, -2.511], [.165, 1.072, -2.488], [.33, 1.068, -2.448], [.413, 1.066, -2.432], [.50, 1.058, -2.396]],
  nsx: [[0, 1.203, -2.252], [.165, 1.201, -2.25], [.33, 1.199, -2.236], [.495, 1.194, -2.212], [.66, 1.185, -2.183]] };
export const VERMELHO = new THREE.Color(1, .035, .045);
// peça da linha: uma régua fina e arredondada que acompanha a curva
export function linhaLed(tipo) {
  const L = LINHA[tipo]; if (!L) return null; const V = THREE.Vector3, c = new THREE.CatmullRomCurve3([...L.slice(1).reverse().map(([x, y, z]) => new V(-x, y, z - .006)), ...L.map(([x, y, z]) => new V(x, y, z - .006))]), g = new THREE.TubeGeometry(c, 48, .0095, 8, false);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x3a0605, roughness: .2, emissive: VERMELHO, emissiveIntensity: 0 })); m.name = 'led'; return m;
}
// a lataria perto da lanterna e embaixo da linha fica vermelha. uF: x = força da lanterna, y = força da linha
export function banhaLata(m, tipo, r, desl, uF) {
  const L = LINHA[tipo], a = m.onBeforeCompile, ck = m.customProgramCacheKey(), V4 = THREE.Vector4, U = { ledF: uF, ledD: { value: new THREE.Vector3(...desl) }, ledA: { value: new V4((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2) }, ledZ: { value: new THREE.Vector2(r[4], L ? L[4][2] : 0) }, ledL: { value: L ? new V4(L[4][0], L[0][1], L[4][1], L[0][2]) : new V4(0, 0, 0, 0) } }; // tudo por uniforme: um programa só serve a todos os carros
  m.onBeforeCompile = (s, k) => { a.call(m, s, k); Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLed; uniform vec3 ledD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLed=position+ledD;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLed; uniform vec2 ledF, ledZ; uniform vec4 ledA, ledL; float ledB=0.;').replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      if(ledF.x>.001&&vLed.z<ledZ.x+1.5){ vec3 q=vec3(max(abs(abs(vLed.x)-ledA.x)-ledA.z,0.),max(abs(vLed.y-ledA.y)-ledA.w,0.),max(vLed.z-ledZ.x-.22,0.)*1.3); float b=ledF.x*exp(-length(q)*7.);
      if(ledL.x>0.){ float xl=min(abs(vLed.x)/ledL.x,1.); vec3 p=vec3(max(abs(vLed.x)-ledL.x,0.),vLed.y-mix(ledL.y,ledL.z,xl*xl),vLed.z-mix(ledL.w,ledZ.y,xl*xl)); b+=ledF.y*exp(-length(p)*(p.y>.01?16.:5.)); }
      ledB=b; }`).replace('#include <opaque_fragment>', `#include <opaque_fragment>
      if(ledB>.002){ float q=1.-exp(-ledB*2.2); gl_FragColor.rgb=gl_FragColor.rgb*mix(vec3(1.),vec3(.9,.10,.10),q)+(diffuseColor.rgb*vec3(.34,.004,.005)+vec3(.018,0.,0.))*q; }`); };
  m.customProgramCacheKey = () => ck + 'led';
}
// vermelho no asfalto atrás do carro: uma mancha por carro
export function chaoVermelho(cena, N) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) { const u = x / 63.5 - 1, v = y / 127; let a = 0; for (const k of [-.3, .3]) { const q = (u - k) / (.24 + .42 * v); a += Math.exp(-q * q) * .6; } a *= Math.min(1, v * 7) * (1 - v) ** 1.8 * (1 - Math.abs(u)) ** .6; const i = (y * 128 + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = 255; d.data[i + 3] = Math.min(255, a * 255); } g.putImageData(d, 0, 0);
  const G = new THREE.PlaneGeometry(3.6, 4.6, 1, 2).rotateX(-Math.PI / 2).translate(0, .05, -2.3), t = new THREE.CanvasTexture(c), m = new THREE.InstancedMesh(G, new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(1, .03, .04), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, fog: false }), N); { const u = G.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - (-G.attributes.position.getZ(i)) / 4.6); }
  m.setColorAt(0, new THREE.Color(1, 1, 1)); m.frustumCulled = false; m.renderOrder = 5; m.count = 0; m.name = 'chaoV'; cena.add(m); return m;
}
