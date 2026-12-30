// Peças que vão por cima do corpo do jogador: máscara, moletom com capuz e colete.
// Cada peça é uma casca feita do próprio corpo, um pouco maior, presa nos mesmos ossos.
import * as THREE from 'three';
import { luzInterna } from './efeitos.js';
import { tela } from './texturas.js';

const lim = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep;
const caveira = () => tela(256, 256, g => {
  g.fillStyle = '#17181b'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#e9e4d6'; g.beginPath(); g.ellipse(128, 176, 60, 62, 0, 0, 7); g.fill(); g.fillStyle = '#17181b';
  g.beginPath(); g.moveTo(128, 112); g.lineTo(112, 146); g.lineTo(125, 142); g.lineTo(128, 150); g.lineTo(131, 142); g.lineTo(144, 146); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(128 + s * 52, 170, 17, 30, s * .3, 0, 7); g.fill(); }
  g.fillRect(84, 183, 88, 4); for (let i = 0; i < 8; i++) g.fillRect(87 + i * 11.5, 168, 3, 34); g.beginPath(); g.ellipse(128, 240, 22, 10, 0, 0, 7); g.fill();
});

// Roupa salva que não existe mais (ou veio estragada) volta para a primeira da lista, em vez de travar o jogo
export function arrumarTraje(t, C) {
  for (const [k, l, vazio] of [['camisa', 'roupas', 0], ['calca', 'calcas', 0], ['sapato', 'sapatos', 0], ['cabelo', 'cabelos', 0], ['corCabelo', 'coresCabelo', 0], ['pele', 'peles', 0], ['mascara', 'mascaras', null], ['moletom', 'moletons', null]]) if (!(t[k] === null && vazio === null) && !(Number.isInteger(t[k]) && C[l][t[k]])) t[k] = vazio;
  if (t.tem !== undefined && !Array.isArray(t.tem)) delete t.tem; return t;
}

export function criarVestir(heroi, luzI) {
  const m = heroi.malha, nomes = m.skeleton.bones.map(b => b.name), C = heroi.corpo.pecas, fontes = [C.corpo, C.camiseta], N0 = C.corpo.geometry.attributes.position.count, N = N0 + C.camiseta.geometry.attributes.position.count, dono = new Array(N), parte = new Uint8Array(N), E = .9716, D = [0, .9086, .0687];
  // molde: pele (parte 0) e camiseta (parte 1) juntas, na medida em que as peças foram desenhadas
  const a = { position: new THREE.BufferAttribute(new Float32Array(N * 3), 3), normal: new THREE.BufferAttribute(new Float32Array(N * 3), 3), skinIndex: new THREE.BufferAttribute(new Uint16Array(N * 4), 4), skinWeight: new THREE.BufferAttribute(new Float32Array(N * 4), 4) }, lista = []; let q0 = 0;
  fontes.forEach((f, p) => { const g = f.geometry, t = g.attributes, [si, sw] = g.userData.de; for (let i = 0; i < t.position.count; i++) { const o = q0 + i; a.position.setXYZ(o, (t.position.getX(i) - D[0]) / E, (t.position.getY(i) - D[1]) / E, (t.position.getZ(i) - D[2]) / E); a.normal.setXYZ(o, t.normal.getX(i), t.normal.getY(i), t.normal.getZ(i)); let k = 0; for (let j = 0; j < 4; j++) { a.skinIndex.setComponent(o, j, t.skinIndex.getComponent(i, j)); a.skinWeight.setComponent(o, j, t.skinWeight.getComponent(i, j)); if (sw.getComponent(i, j) > sw.getComponent(i, k)) k = j; } dono[o] = nomes[si.getComponent(i, k)]; parte[o] = p; } for (let i = 0; i < g.index.count; i++) lista.push(q0 + g.index.getX(i)); q0 += t.position.count; });
  const idx = { count: lista.length, getX: i => lista[i] };
  const osso = n => nomes.indexOf(n), braco = i => parte[i] === 0 && /^(Upper|Lower)Arm/.test(dono[i]) && Math.abs(a.position.getX(i)) < .772;

  // copia os triângulos escolhidos, empurrando cada ponto para fora
  function casca(usa, move) {
    const de = new Int32Array(N).fill(-1), P = [], I = []; for (let t = 0; t < idx.count; t += 3) { const q = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]; if (!q.every(usa)) continue; for (const i of q) { if (de[i] < 0) { de[i] = P.length; P.push(i); } I.push(de[i]); } }
    const p = new Float32Array(P.length * 3), n = new Float32Array(P.length * 3), si = new Uint16Array(P.length * 4), sw = new Float32Array(P.length * 4), v = new THREE.Vector3(), w = new THREE.Vector3();
    P.forEach((i, k) => { v.fromBufferAttribute(a.position, i); w.fromBufferAttribute(a.normal, i).normalize(); move(v, w, i); p.set([v.x, v.y, v.z], k * 3); n.set([w.x, w.y, w.z], k * 3); for (let j = 0; j < 4; j++) { si[k * 4 + j] = a.skinIndex.getComponent(i, j); sw[k * 4 + j] = a.skinWeight.getComponent(i, j); } });
    return geo(p, n, si, sw, I);
  }
  const geo = (p, n, si, sw, I) => { const g = new THREE.BufferGeometry(); for (let i = 0; i < p.length; i++) p[i] = p[i] * E + D[i % 3]; g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setIndex(I); return g; };
  // tecido: o desenho (furos, costuras, bolso) sai da posição do ponto no corpo em pé
  function tecido(corte, uni = {}) {
    const q = new THREE.MeshStandardMaterial({ roughness: .94, envMapIntensity: .55, side: THREE.DoubleSide });
    luzInterna(q, luzI); const antes = q.onBeforeCompile;
    q.onBeforeCompile = (s, r) => { antes.call(q, s, r); Object.assign(s.uniforms, uni); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vB;' + (uni.folga ? ' uniform float folga;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = (position - vec3(0., .9086, .0687)) / .9716;' + (uni.folga ? '\ntransformed += normal * folga;' : '')); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; uniform sampler2D pano; uniform float usaPano;\nfloat risco(float d, float l) { return 1. - smoothstep(l * .4, l, abs(d)); }').replace('#include <color_fragment>', '#include <color_fragment>\n{ vec3 b = vB; float ax = abs(b.x);\n' + corte + '\n}'); };
    q.customProgramCacheKey = () => corte; return q;
  }
  function peca(g, mat) { const s = new THREE.SkinnedMesh(g, mat); s.frustumCulled = false; s.castShadow = s.receiveShadow = true; s.visible = false; m.parent.add(s); s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale); s.bind(m.skeleton, m.bindMatrix); return s; }

  const pano = { value: null }, usaPano = { value: 0 };
  const mascara = peca(casca(i => parte[i] === 0 && (dono[i] === 'Head' || dono[i] === 'Neck'), (v, w) => { const topo = S(v.y, .82, .88), nuca = S(-v.z, .03, .09); v.addScaledVector(w, .0065 + .009 * Math.max(topo, nuca * .6)); }), tecido(`
    vec2 o = vec2((ax - .031) / .0265, (b.y - .8035) / .0125); if (b.z > .03 && dot(o, o) < 1.) discard; if (b.y < .655 + b.z * .12) discard;
    if (usaPano > .5 && b.z > -.01) { vec4 c = texture2D(pano, vec2(b.x / .24 + .5, (b.y - .665) / .27)); diffuseColor.rgb = c.rgb; }
    diffuseColor.rgb *= .84 + .16 * sin(b.y * 1500.) * sin(b.x * 1500.); diffuseColor.rgb *= 1. - .45 * (1. - smoothstep(1., 1.7, dot(o, o))) * step(.03, b.z);`, { pano, usaPano }));

  const raio = x => .064 - .022 * S(x, .3, .78); // manga: afina até o punho
  const moletom = peca(casca(i => parte[i] === 1 || braco(i), (v, w, i) => {
    const ax = Math.abs(v.x); if (/Arm/.test(dono[i]) && ax > .24) { const cy = .551, cz = -.045 + .012 * S(ax, .4, .75), dy = v.y - cy, dz = v.z - cz, r = Math.hypot(dy, dz) || 1, R = Math.max(r + .008, raio(ax) + .004 * Math.sin(ax * 95)), k = S(ax, .24, .32); const f = 1 + (R / r - 1) * k; v.y = cy + dy * f; v.z = cz + dz * f; if (k < 1) v.addScaledVector(w, .014 * (1 - k)); }
    else v.addScaledVector(w, .016 + .012 * S(v.y, .3, .12) * (v.y > .075 ? 1 : .2));
  }), tecido(`
    float e = 0.; if (b.z > 0. && ax < .2) { e = max(e, risco(b.y - .29 + max(0., ax - .07) * .9, .004) * step(ax, .115)); e = max(e, risco(ax - .115, .004) * step(.125, b.y) * step(b.y, .25)); e = max(e, risco(b.y - .125, .004) * step(ax, .115)); }
    e = max(e, risco(b.y - .1, .005) * step(ax, .24)); float barra = step(b.y, .1) * step(ax, .24), punho = step(.725, ax); e = max(e, risco(ax - .725, .005)); diffuseColor.rgb *= 1. - .16 * barra * step(0., sin(atan(b.x, b.z) * 150.)) - .16 * punho * step(0., sin(atan(b.y - .551, b.z + .04) * 26.));
    if (b.z > 0. && b.y > .43 && b.y < .6) { float c = risco(ax - .034 - (.6 - b.y) * .08, .005); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .7, .66), c); }
    diffuseColor.rgb *= 1. - .5 * e;`));
  // capuz: uma cúpula em volta da cabeça que abre em gola nos ombros
  const cap = (() => {
    const g = new THREE.SphereGeometry(1, 36, 26), p = g.attributes.position, n = p.count, P = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), H = osso('Head'), K = osso('Neck'), T = osso('Chest');
    for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), baixo = Math.max(0, -y), h = Math.sqrt(Math.max(1e-4, x * x + z * z)), r = y < 0 ? lim(1 + baixo * .02 + S(baixo, .55, 1) * .22, 0, 1.3) / h * (baixo > .97 ? .86 : 1) : 1; P.set([x * r * .11, .802 + y * (y > 0 ? .163 : .182), z * r * (z < 0 ? .15 : .122) - .012 - baixo * .012], i * 3); const yy = P[i * 3 + 1], c = S(yy, .69, .76), t = 1 - S(yy, .62, .68); si.set([H, K, T, 0], i * 4); sw.set([c, Math.max(0, 1 - c - t), t, 0], i * 4); const s = c + Math.max(0, 1 - c - t) + t; for (let j = 0; j < 3; j++) sw[i * 4 + j] /= s; }
    const q = geo(P, new Float32Array(n * 3), si, sw, [...g.index.array]); q.computeVertexNormals(); return q;
  })();
  const capuz = peca(cap, tecido(`
    vec2 o = vec2(ax / .079, (b.y - .79) / (b.y > .79 ? .125 : .138)); float d = dot(o, o); if (b.z > -.03 && d < 1.) discard; if (b.y < .628) discard; diffuseColor.rgb *= 1. - .35 * risco(d - 1.22, .07) * step(-.03, b.z); if (!gl_FrontFacing) diffuseColor.rgb *= .45;`));
  capuz.material.color = moletom.material.color;
  const folga = { value: 0 }; // o colete abre para caber por cima de roupa grossa
  const colete = peca(casca(i => parte[i] === 1 && a.position.getY(i) > .13 && Math.abs(a.position.getX(i)) < .21, (v, w) => { const f = .034 + .008 * S(Math.abs(v.z), .04, .1); v.addScaledVector(w, f); }), tecido(`
    if (ax > .168 - .03 * smoothstep(.4, .52, b.y) || b.y < .155 || (b.y > .53 && ax < .062) ) discard; float e = 0.; if (b.y < .46) { e = max(e, risco(fract((b.y - .16) / .052) - .5, .13)); if (b.y < .3) e = max(e, max(risco(ax - .05, .004), risco(ax - .13, .004))); } e = max(e, risco(b.y - .5, .006)); diffuseColor.rgb *= 1. - .45 * e; diffuseColor.rgb *= .88 + .12 * sin(b.x * 900.) * sin(b.y * 900.);`, { folga }));
  colete.material.color.set(0x23272b);
  pano.value = caveira();

  const o = { mascara, moletom, capuz, colete, por({ mascara: k, moletom: t, colete: c, grossa = 0 }) {
    mascara.visible = !!k; if (k) { mascara.material.color.set(k.cor); usaPano.value = k.caveira ? 1 : 0; } moletom.visible = capuz.visible = !!t; if (t) moletom.material.color.set(t.cor); colete.visible = !!c; folga.value = t ? .012 : grossa;
    heroi.corpo.cobrir({ camisa: !!t, capuz: !!t, cabelo: !!k, chave: t ? 'm' : '', some: t ? i => braco(i) : null }); // o que fica debaixo da peça sai do desenho
  } };
  return o;
}
