// Efeitos de imagem: névoa dourada, poças com reflexo, brilho, raios de sol, cor de cinema, poeira, grama e pássaros.
import { altura } from './relevo.js';
import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { sorteio } from './texturas.js';
import { TIRO_V, TIRO_V2, TIRO_F, TIRO_F2, ligaTextura } from './estrago.js';

export const relogio = { value: 0 }, clima = { noite: { value: 0 }, aceso: { value: 1 } }; // noite 0 a 1; aceso = força das janelas e lâmpadas
const v3 = c => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)},${k.g.toFixed(4)},${k.b.toFixed(4)})`; };

// Luz volumétrica barata: a névoa fica dourada e clara na direção do sol.
export function nevoaDourada(dir) {
  const S = THREE.ShaderChunk, a = new THREE.Color(C.luz.sol), b = new THREE.Color(C.luz.neblina), razao = `vec3(${(a.r / b.r).toFixed(4)},${(a.g / b.g).toFixed(4)},${(a.b / b.b).toFixed(4)})`;
  S.fog_pars_vertex = `#ifdef USE_FOG\nvarying float vFogDepth;\nvarying vec3 vFogDir;\n#endif`;
  S.fog_vertex = `#ifdef USE_FOG\nvFogDepth = -mvPosition.z;\nvFogDir = mvPosition.xyz * mat3(viewMatrix);\n#endif`;
  S.fog_pars_fragment = `#ifdef USE_FOG\nuniform vec3 fogColor;\nvarying float vFogDepth;\nvarying vec3 vFogDir;\nuniform float fogNear;\nuniform float fogFar;\n#endif`;
  S.fog_fragment = `#ifdef USE_FOG\n{ float fs = max(dot(normalize(vFogDir), vec3(${dir.x.toFixed(4)},${dir.y.toFixed(4)},${dir.z.toFixed(4)})), 0.);
    float d = max(vFogDepth - fogNear, 0.) / (fogFar - fogNear); float f = 1. - exp(-d * (2.2 + 2.6 * pow(fs, 5.)));
    vec3 cor = fogColor * (1. + ${razao} * (pow(fs, 5.) * .55 + pow(fs, 40.) * .7)); // o clarão acompanha a cor da hora
    gl_FragColor.rgb = mix(gl_FragColor.rgb, cor, min(f, .96)); }\n#endif`;
}

// Mesmo ruído na placa de vídeo e aqui: assim o carro sabe onde a poça está de verdade.
const RUIDO = `float hh(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); }
      float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }`;
const fr = v => v - Math.floor(v), hh = (x, y) => { x = fr(x * .1031); y = fr(y * .1030); const d = x * (y + 33.33) + y * (x + 33.33); x += d; y += d; return fr((x + y) * y); };
export const ruido = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hh(a, b) * (1 - u) + hh(a + 1, b) * u) * (1 - v) + (hh(a, b + 1) * (1 - u) + hh(a + 1, b + 1) * u) * v; };
export const pocaEm = (x, z) => ruido(x * .16 + 100, z * .16 + 100) * .62 + ruido(x * .55 + 40, z * .55 + 40) * .26 + ruido(x * 2.3, z * 2.3) * .12 > .62;

// Gramado natural: manchas grandes e terra batida quebram a repetição da textura.
export function gramado(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;\n' + RUIDO).replace('#include <map_fragment>', `#include <map_fragment>
      float g1 = rn(vMundo.xz * .045 + 7.), g2 = rn(vMundo.xz * .21 + 31.), g3 = rn(vMundo.xz * 1.7);
      diffuseColor.rgb *= mix(vec3(.78, .86, .7), vec3(1.2, 1.08, .86), g1) * (.86 + .28 * g2);
      float te = smoothstep(.6, .74, g1 * .45 + g2 * .4 + g3 * .15); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .125, .07) * (.7 + .6 * g3), te * .85);`);
  };
}
// Batida: até 3 pontos de pancada por carro, cada um [x, z, força 0 a 1, rumo do empurrão]. A lataria só afunda e enruga em volta do ponto.
const AMASSA = `
attribute vec4 amassa, amassa2, amassa3; varying float vDan;
float ha(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float na(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(ha(i), ha(i + vec3(1,0,0)), f.x), mix(ha(i + vec3(0,1,0)), ha(i + vec3(1,1,0)), f.x), f.y), mix(mix(ha(i + vec3(0,0,1)), ha(i + vec3(1,0,1)), f.x), mix(ha(i + vec3(0,1,1)), ha(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 zonaA(vec4 a, vec3 p){ if (a.z < .01) return vec3(0.); float r = .35 + .95 * a.z, w = a.z * (1. - smoothstep(r * .25, r, length(p.xz - a.xy))); return vec3(sin(a.w), cos(a.w), 1.) * w; }
vec3 zonas(vec3 p){ return zonaA(amassa, p) + zonaA(amassa2, p) + zonaA(amassa3, p); }
vec3 entorta(vec3 p){ vec3 w = zonas(p); vDan = clamp(w.z, 0., 1.); if (vDan < .005) return vec3(0.); float n = na(p * 3.3 + 7.), m = na(p * 7.1), f = .14 + .46 * n; vec2 e = clamp(w.xy, -1., 1.); return vec3(e.x * f * .75 + (m - .5) * .12 * vDan, vDan * (n - .38) * .3 * smoothstep(.35, .8, p.y) - vDan * m * .06, e.y * f); }
vec3 entortaN(vec3 p){ float d = min(1., zonas(p).z); return d < .005 ? vec3(0.) : (vec3(na(p * 5.), na(p * 5. + 31.), na(p * 5. + 63.)) - .5) * d * 1.7; }
`;
export function entortar(m) { m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + AMASSA).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += entorta(position);'); }; }
// Sujeira na lataria: sobe da saia para cima, em manchas, conforme o carro roda na terra.
export function sujar(m) {
  m.onBeforeCompile = s => {
    ligaTextura(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float sujo; varying float vSujo; varying vec3 vLoc;' + TIRO_V + AMASSA).replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + entortaN(position));').replace('#include <begin_vertex>', '#include <begin_vertex>\nvSujo = sujo; vLoc = position;' + TIRO_V2 + ' transformed += entorta(position);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vSujo, vDan; varying vec3 vLoc;\n' + RUIDO + TIRO_F).replace('#include <color_fragment>', `#include <color_fragment>
      if (vDan > .02) { float a = rn(vec2(vLoc.z * 5. + vLoc.x * 3., vLoc.y * 9.)) * .6 + rn(vec2(vLoc.z * 21., vLoc.y * 25. + vLoc.x * 17.)) * .4; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.075, .072, .07), smoothstep(.62, .5, a + .28 - vDan * .42) * min(1., vDan * 1.6)); } // tinta raspada
      float lama = 0.; if (vSujo > .01) { vec2 q = vec2(vLoc.z + vLoc.x * .7, vLoc.y + vLoc.x * .4); float n = rn(q * 3.1 + 50.) * .5 + rn(q * 9. + 20.) * .32 + rn(q * 27.) * .18;
        float alto = vSujo * 1.25 + .12 + smoothstep(-.6, -2.2, vLoc.z) * vSujo * .3; lama = smoothstep(.02, .16, n * .75 - .3 + (alto - vLoc.y) * .62) * min(1., vSujo * 3.); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .125, .068) * (.65 + .7 * n), lama * .94); }` + TIRO_F2)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .97, max(lama, trinca * .7)); roughnessFactor = mix(roughnessFactor, .55, lataNua * .6);').replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - lama;');
  };
}

// Asfalto com poças: escurece, alisa e reflete a rua de verdade (espelho) ou só o céu.
export const espelho = { tex: { value: null }, mat: { value: new THREE.Matrix4() }, liga: { value: 0 } };
export function molhar(m) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { eT: espelho.tex, eM: espelho.mat, eL: espelho.liga, tempo: relogio, noite: clima.noite });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMundo; uniform sampler2D eT; uniform mat4 eM; uniform float eL; uniform float tempo; uniform float noite;
      ` + RUIDO)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float nP = rn(vMundo.xz * .16 + 100.) * .62 + rn(vMundo.xz * .55 + 40.) * .26 + rn(vMundo.xz * 2.3) * .12;
      float umido = smoothstep(.44 - noite * .14, .58 - noite * .1, nP), poca = smoothstep(.605, .65, nP); diffuseColor.rgb *= mix(1., .62, umido) * mix(1., .6, poca);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(mix(roughnessFactor, .55, umido), .2, poca);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, nonPerturbedNormal, max(poca, umido * .5)));')
      .replace('#include <opaque_fragment>', `if (eL > .5 && umido > .01) {
        vec4 q = eM * vec4(vMundo, 1.); vec2 uvE = q.xy / q.w + (vec2(rn(vMundo.xz * 5. + tempo * .5), rn(vMundo.xz * 5. - tempo * .4)) - .5) * mix(.03, .006, poca);
        float fr = pow(clamp(1. - dot(normalize(cameraPosition - vMundo), vec3(0, 1, 0)), 0., 1.), 3.); vec3 re = texture2D(eT, uvE).rgb;
        outgoingLight = mix(outgoingLight, re, poca * (.14 + .72 * fr) * (.55 + .45 * noite)); outgoingLight = mix(outgoingLight, re, umido * (1. - poca) * fr * .3); }
      #include <opaque_fragment>`);
  };
}

// Luz de dentro da loja: a sala fica na sombra do prédio, então ela traz a própria luz (forca 0 a 1).
// Luz, sombra e mancha pintadas no chão: desenham logo depois do chão e antes de todo o resto.
// Assim pneu, pé e poste ficam por cima, e nada parece enterrado.
export const ORDEM = { chao: -9, luz: -7, sombra: -6, mancha: -5 };
export function noChao(malha, ordem) { const m = malha.material; m.transparent = false; m.depthWrite = false; m.polygonOffset = false; if (m.blending === THREE.NormalBlending) { m.blending = THREE.CustomBlending; m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneMinusSrcAlphaFactor; } malha.renderOrder = ordem; return malha; }
export function luzInterna(m, forca = { value: 1 }) {
  m.onBeforeCompile = s => { s.uniforms.forcaI = forca; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float forcaI;').replace('#include <opaque_fragment>', 'outgoingLight += diffuseColor.rgb * vec3(.98, .88, .72) * forcaI * (.5 + .38 * max(0., dot(normal, normalize(mat3(viewMatrix) * vec3(.25, .9, .35)))) + .16 * dot(normal, normalize(mat3(viewMatrix) * vec3(.8, 0., .5))));\n#include <opaque_fragment>'); }; return m;
}

// Folha contra o sol: a luz atravessa.
export function translucida(m, dir) {
  m.onBeforeCompile = s => {
    s.uniforms.tempo = relogio; s.uniforms.noite = clima.noite; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float noite;');
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tempo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = length(position.xz) * .035; transformed.x += sin(tempo * 1.3 + instanceMatrix[3].x + position.z) * fl; transformed.y += sin(tempo * 1.7 + instanceMatrix[3].z + position.x) * fl;');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `vec3 solV = normalize((viewMatrix * vec4(${dir.x.toFixed(4)},${dir.y.toFixed(4)},${dir.z.toFixed(4)},0.)).xyz);
      outgoingLight += diffuseColor.rgb * vec3(1.5, 1.25, .35) * (1. - noite * .96) * (pow(max(dot(-normalize(vViewPosition), solV), 0.), 3.) * 1.5 + .12);\n#include <opaque_fragment>`);
  };
}

export function grama(cena, areas) {
  const R = sorteio(3), N = C.qualidade.grama, p = [], g = new THREE.BufferGeometry();
  for (let i = 0; i < 4; i++) { const a = i * 1.7, x = Math.cos(a) * .05, z = Math.sin(a) * .05, w = .014, dx = Math.cos(a + 1) * w, dz = Math.sin(a + 1) * w, h = .11 + i * .025; p.push(x - dx, 0, z - dz, x + dx, 0, z + dz, x * 2.6, h, z * 2.6); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => i % 3 === 1 ? 1 : 0), 3));
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.tempo = relogio; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tempo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat v = sin(tempo * 2. + instanceMatrix[3].x * .8 + instanceMatrix[3].z * .5) * position.y * .3; transformed.x += v; transformed.z += v * .5;'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  const I = new THREE.InstancedMesh(g, m, N), o = new THREE.Object3D(), c = new THREE.Color(), tot = areas.reduce((s, a) => s + a[2] * a[3], 0); let k = 0;
  for (const [x, z, w, d] of areas) { const n = Math.floor(N * w * d / tot); for (let i = 0; i < n; i++, k++) { o.position.set(x + (R() - .5) * w, .16, z + (R() - .5) * d); o.rotation.y = R() * 6.3; o.scale.setScalar(.7 + R() * .9); o.updateMatrix(); I.setMatrixAt(k, o.matrix); I.setColorAt(k, c.setHSL(.17 + R() * .06, .45, .34 + R() * .16)); } }
  I.count = k; I.receiveShadow = true; I.frustumCulled = false; cena.add(I); return I;
}

export function ar(cena) { // poeira dourada + pássaros
  const R = sorteio(8), n = 260, p = new Float32Array(n * 3).map(() => R()), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { tempo: relogio, noite: clima.noite, px: { value: 1 } },
    vertexShader: `uniform float tempo, px; varying float a; void main(){ vec3 B = vec3(26., 7., 26.); vec3 q = position * B + vec3(tempo * .35, sin(tempo * .3 + position.x * 40.) * .5, tempo * .2 + position.y * 9.); q = mod(q - cameraPosition, B) - B * .5 + cameraPosition; vec4 mv = viewMatrix * vec4(q, 1.); a = smoothstep(.6, 2.5, -mv.z) * smoothstep(13., 6., -mv.z) * (.4 + .6 * sin(tempo + position.z * 60.)); gl_Position = projectionMatrix * mv; gl_PointSize = px * (14. + position.x * 16.) / max(-mv.z, .5); }`,
    fragmentShader: `varying float a; uniform float noite; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(1.6, 1.05, .55, 1.) * smoothstep(.5, 0., d) * max(a, 0.) * .5 * (1. - noite * .85); }` });
  const P = new THREE.Points(g, m); P.frustumCulled = false; cena.add(P);
  const ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, .28, 0, 0, -.22, 1, 0, -.12, 0, 0, .28, -1, 0, -.12, 0, 0, -.22], 3));
  const av = new THREE.InstancedMesh(ag, new THREE.MeshBasicMaterial({ color: 0x2c2430, side: THREE.DoubleSide }), 14), o = new THREE.Object3D(), D = [...Array(14)].map(() => [18 + R() * 45, 24 + R() * 16, R() * 6.3, .1 + R() * .06, R() * 9]); av.frustumCulled = false; cena.add(av);
  av.geometry = ag; av.material.onBeforeCompile = s => { s.uniforms.tempo = relogio; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tempo;').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y += abs(position.x) * sin(tempo * 7. + instanceMatrix[3].y * 9.) * .55;'); };
  return { esconde: [P, av], atualizar(px) { m.uniforms.px.value = px; D.forEach(([r, h, f, v, s], i) => { const a = f + relogio.value * v; o.position.set(Math.cos(a) * r, h + Math.sin(relogio.value * .4 + s), Math.sin(a) * r - 20); o.rotation.set(0, -a, 0); o.updateMatrix(); av.setMatrixAt(i, o.matrix); }); av.instanceMatrix.needsUpdate = true; } };
}

// Pós-processamento próprio e enxuto. nivel 2 = tudo; 1 = sem espelho; 0 = imagem direta.
export function criarImagem(r, cena, cam, dirSol, ocultar) {
  const alvo = (s, amostras = 0) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: amostras, depthBuffer: s });
  const A = alvo(true, C.qualidade.amostras), E = alvo(true), B = [alvo(false), alvo(false), alvo(false)], quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false;
  const vs = 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0., 1.); }', mat = (fs, un) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: 'varying vec2 u; uniform sampler2D t;' + fs, uniforms: { t: { value: null }, ...un }, depthTest: false, depthWrite: false });
  const claro = mat('uniform vec2 p; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, u + p * (vec2(i & 1, i >> 1) * 2. - 1.)).rgb, vec3(6.)); c *= .25; float l = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(.85, 1.7, l), 1.); }', { p: { value: new THREE.Vector2() } });
  const borra = mat('uniform vec2 p; void main(){ vec3 c = texture2D(t, u).rgb * .2; c += (texture2D(t, u + p * 1.4).rgb + texture2D(t, u - p * 1.4).rgb) * .22; c += (texture2D(t, u + p * 3.4).rgb + texture2D(t, u - p * 3.4).rgb) * .13; c += (texture2D(t, u + p * 6.).rgb + texture2D(t, u - p * 6.).rgb) * .05; gl_FragColor = vec4(c, 1.); }', { p: { value: new THREE.Vector2() } });
  const raios = mat('uniform vec2 s; void main(){ vec2 d = (s - u) / 20.; vec2 q = u; vec3 c = vec3(0.); float w = 1.; for (int i = 0; i < 18; i++) { q += d; c += texture2D(t, q).rgb * w; w *= .93; } gl_FragColor = vec4(c / 11., 1.); }', { s: { value: new THREE.Vector2() } });
  const fim = mat(`uniform sampler2D b, g; uniform float fr, corre, noite;
    void main(){ vec3 c = texture2D(t, u).rgb; vec2 dv = u - vec2(.5, .52); float fo = corre * smoothstep(.16, .62, length(dv * vec2(1., .8)));
      if (fo > .004) { for (int i = 1; i < 6; i++) c += texture2D(t, u - dv * fo * float(i) * .032).rgb; c /= 6.; } // borrão de velocidade nas bordas
      c += texture2D(b, u).rgb * ${C.imagem.brilho.toFixed(2)} + texture2D(g, u).rgb * vec3(1., .74, .45) * fr;
      gl_FragColor = vec4(c, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>
      vec3 k = gl_FragColor.rgb; float l = dot(k, vec3(.3, .59, .11)); k = mix(vec3(l), k, ${C.imagem.saturacao.toFixed(2)}); k = mix(k, k * k * (3. - 2. * k), .28);
      k += mix(vec3(-.004, .006, .022), vec3(.03, .012, -.022), smoothstep(.1, .8, l)); k += noite * mix(vec3(-.012, .004, .03), vec3(.035, .008, -.02), smoothstep(.08, .6, l)); vec2 e = u - .5; k *= 1. - dot(e, e) * .55; gl_FragColor.rgb = k; }`, { b: { value: null }, g: { value: null }, fr: { value: 0 }, corre: { value: 0 }, noite: clima.noite });
  const pinta = (m, tex, dest) => { quad.material = m; m.uniforms.t.value = tex; r.setRenderTarget(dest); r.render(quad, qc); };
  const rc = new THREE.PerspectiveCamera(), d = new THREE.Vector3(), sp = new THREE.Vector3(), viés = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1); let w4 = 1, h4 = 1, quadro = 0, conta = 1;
  const o = { sobe: 0, correr: v => fim.uniforms.corre.value = v, nivel: C.qualidade.nivel,
    tamanho() { const q = r.getDrawingBufferSize(new THREE.Vector2()); A.setSize(q.x, q.y); w4 = Math.max(1, q.x >> 2); h4 = Math.max(1, q.y >> 2); B.forEach(x => x.setSize(w4, h4)); E.setSize(Math.max(1, Math.round(q.x * .4)), Math.max(1, Math.round(q.y * .4))); quadro = 0; },
    desenhar() { const y0 = cam.position.y, h = o.dentro ? 0 : altura(cam.position.x, cam.position.z) + o.sobe; cam.position.y += h; o.antes?.(h); pintar(h); cam.position.y = y0; o.depois?.(); } };
  function pintar(h) {
      const usa = o.nivel > 1; espelho.liga.value = 0; r.shadowMap.autoUpdate = false; if (usa || (conta = (conta + 1) % 2) === 0) r.shadowMap.needsUpdate = true; // sombra a cada 2 quadros nos níveis leves
      if (usa && quadro++ % 2 === 0) { // espelho das poças, dia sim dia não
        cam.updateMatrixWorld(); cam.getWorldDirection(d); rc.position.set(cam.position.x, 2 * h - cam.position.y, cam.position.z); rc.up.set(0, -1, 0); rc.lookAt(rc.position.x + d.x, rc.position.y - d.y, rc.position.z + d.z); rc.projectionMatrix.copy(cam.projectionMatrix); rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse); rc.updateMatrixWorld();
        const viu = ocultar.map(x => x.visible); ocultar.forEach(x => x.visible = false); const s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; espelho.tex.value = null; r.setRenderTarget(E); r.render(cena, rc); r.shadowMap.autoUpdate = s; ocultar.forEach((x, i) => x.visible = viu[i]);
        espelho.mat.value.copy(viés).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse);
      }
      espelho.tex.value = E.texture; espelho.liga.value = usa ? 1 : 0;
      if (!o.nivel) { r.setRenderTarget(null); r.render(cena, cam); return; }
      r.setRenderTarget(A); r.render(cena, cam);
      claro.uniforms.p.value.set(1 / (w4 * 4), 1 / (h4 * 4)); pinta(claro, A.texture, B[0]);
      sp.copy(cam.position).addScaledVector(dirSol, 100).project(cam); cam.getWorldDirection(d); const f = Math.max(0, d.dot(dirSol)); fim.uniforms.fr.value = o.dentro ? 0 : Math.pow(f, 3) * C.imagem.raios;
      raios.uniforms.s.value.set(sp.x * .5 + .5, sp.y * .5 + .5); if (f > .1) pinta(raios, B[0].texture, B[2]);
      for (const e of [1, 2.2]) { borra.uniforms.p.value.set(e / w4, 0); pinta(borra, B[0].texture, B[1]); borra.uniforms.p.value.set(0, e / h4); pinta(borra, B[1].texture, B[0]); }
      fim.uniforms.b.value = B[0].texture; fim.uniforms.g.value = B[2].texture; pinta(fim, A.texture, null);
    }
  return o;
}
