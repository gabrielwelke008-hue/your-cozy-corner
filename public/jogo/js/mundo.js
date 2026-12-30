// Monta o bairro. Peças do mesmo material viram uma malha só, para rodar liso no celular.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import * as T from './texturas.js';
import * as FX from './efeitos.js';

const M = CONFIG.mundo, MEIA = M.quadra / 2, ALT = 0.16;
export const caixas = []; // colisões: {x0,x1,z0,z1,y}
export const solido = (x, z, w, d, y) => { const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y }; caixas.push(c); return c; };

export function criarMundo(cena, dirSol) {
  const R = T.sorteio(M.semente), entre = (a, b) => a + R() * (b - a), um = l => l[Math.floor(R() * l.length)];
  const lotes = {}, mats = {};
  const mat = (nome, p) => { mats[nome] = new THREE.MeshStandardMaterial({ roughness: .92, ...p }); };
  mat('asfalto', { map: T.asfalto(), normalMap: T.relevoAsfalto(), normalScale: new THREE.Vector2(.45, .45), envMapIntensity: 1.1 }); FX.molhar(mats.asfalto); mat('calcada', { map: T.calcada(), normalMap: T.relevoCalcada(), roughness: .8 });
  mats.sombra = new THREE.MeshBasicMaterial({ map: T.degrade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); mat('grama', { map: T.grama() });
  mat('laje', { map: T.reboco('#8b8177') }); mat('guia', { color: 0xc9bca6 });
  mat('branco', { color: 0xe9e1cf, polygonOffset: true, polygonOffsetFactor: -2 }); mat('amarelo', { color: 0xd9a22e, polygonOffset: true, polygonOffsetFactor: -2 });
  mat('quadraEsporte', { color: 0x9c4a33, polygonOffset: true, polygonOffsetFactor: -1 });
  mat('metal', { color: 0x4b4844, metalness: .6, roughness: .5 }); mat('madeira', { color: 0x7d5a3a }); mat('poste', { color: 0x5b4636 });
  mat('luz', { color: 0xfff0c8, emissive: 0xffc070, emissiveIntensity: 5 }); mat('lojas', { map: T.lojas(), roughness: .6, emissiveMap: T.lojasAcesas(), emissive: 0xffffff, emissiveIntensity: 1.5 });
  ['#b8432f', '#2f6a5c', '#d7a23c', '#334d74'].forEach((c, i) => mat('toldo' + i, { color: c, side: THREE.DoubleSide }));
  const ESTILOS = [['#dfc39a', ''], ['#d79a78', ''], ['#a4573f', 'tijolo'], ['#e3dac6', 'faixa'], ['#9db0a4', ''], ['#c9a35e', 'faixa']];
  ESTILOS.forEach(([c, e], i) => { const f = T.fachada(c, e); mat('fach' + i, { map: f.map, roughnessMap: f.rough, roughness: 1, metalness: 0, envMapIntensity: 1.5, normalMap: f.nor, emissiveMap: f.luz, emissive: 0xffffff, emissiveIntensity: 1.7 }); acender(mats['fach' + i]); mat('par' + i, { map: T.reboco(c) }); });

  // cada janela sorteia se está acesa
  function acender(m) { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec2 jn = mod(floor(vEmissiveMapUv * 2.), 97.); float jh = fract(sin(dot(jn, vec2(12.9898, 78.233))) * 4375.85); totalEmissiveRadiance *= step(.66, jh) * (.55 + jh * .6);'); }; }
  const lote = n => lotes[n] ??= { p: [], n: [], u: [], i: [] };
  // quadrilátero a,b,c,d (anti-horário visto de frente)
  function face(nome, a, b, c, d, u0, v0, u1, v1) {
    const L = lote(nome), k = L.p.length / 3, n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    for (const q of [a, b, c, d]) { L.p.push(q.x, q.y, q.z); L.n.push(n.x, n.y, n.z); }
    L.u.push(u0, v0, u1, v0, u1, v1, u0, v1); L.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  // inverte o último quadrilátero (para ficar virado para cima)
  function L180(nome) { const L = lote(nome), i = L.i.splice(-6); L.i.push(i[0], i[2], i[1], i[3], i[5], i[4]); }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function caixa(nome, x, y, z, w, h, d, m = 3, topo = nome) { // y = base
    const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h, r = (l) => l / m;
    face(nome, V(a, y, f), V(b, y, f), V(b, t, f), V(a, t, f), 0, 0, r(w), r(h)); face(nome, V(b, y, e), V(a, y, e), V(a, t, e), V(b, t, e), 0, 0, r(w), r(h));
    face(nome, V(b, y, f), V(b, y, e), V(b, t, e), V(b, t, f), 0, 0, r(d), r(h)); face(nome, V(a, y, e), V(a, y, f), V(a, t, f), V(a, t, e), 0, 0, r(d), r(h));
    if (topo) face(topo, V(a, t, f), V(b, t, f), V(b, t, e), V(a, t, e), a / m, -f / m, b / m, -e / m);
  }
  const chao = (nome, x, z, w, d, y, m = 3) => face(nome, V(x - w / 2, y, z + d / 2), V(x + w / 2, y, z + d / 2), V(x + w / 2, y, z - d / 2), V(x - w / 2, y, z - d / 2), (x - w / 2) / m, -(z + d / 2) / m, (x + w / 2) / m, -(z - d / 2) / m);

  let ultima = 0; const palmas = [], vagas = [], mapa = [];

  function predio(x, z, w, d, andares, frente) { // frente: +1 olha +z, -1 olha -z
    const e = Math.floor(R() * ESTILOS.length), P = 'par' + e, F = 'fach' + e, y = ALT, t = 4, H = andares * 3.2;
    caixa(P, x, y, z, w, t, d, 4, null);
    const n = ultima = (ultima + 1 + Math.floor(R() * (T.LOJAS.length - 2))) % T.LOJAS.length, zf = z + frente * (d / 2 + .03), lw = Math.min(w - .8, 8.4), u = (n % 2) / 2, v = 1 - ((n >> 1) + 1) / 4, s = frente;
    face('lojas', V(x - s * lw / 2, y, zf), V(x + s * lw / 2, y, zf), V(x + s * lw / 2, y + t - .15, zf), V(x - s * lw / 2, y + t - .15, zf), u + .002, v + .002, u + .498, v + .248);
    if (R() < .7) { const o = 'toldo' + Math.floor(R() * 4), y1 = y + 2.95, y0 = y + 2.45, zz = zf + s * 1.5; face(o, V(x - s * lw / 2, y0, zz), V(x + s * lw / 2, y0, zz), V(x + s * lw / 2, y1, zf), V(x - s * lw / 2, y1, zf), 0, 0, 1, 1); face(o, V(x - s * lw / 2, y0 - .22, zz), V(x + s * lw / 2, y0 - .22, zz), V(x + s * lw / 2, y0, zz), V(x - s * lw / 2, y0, zz), 0, 0, 1, 1); }
    caixa('guia', x, y + t, z, w + .3, .22, d + .3);
    if (andares) { // janelas sempre inteiras
      const V0 = Math.floor(R() * 40), nx = Math.max(1, Math.round(w / 3.2)) / 2, nz = Math.max(1, Math.round(d / 3.2)) / 2, a = x - w / 2, b = x + w / 2, c = z - d / 2, f = z + d / 2, y0 = y + t + .22, y1 = y0 + H, nv = V0 + andares / 2, o = Math.floor(R() * 80) / 2;
      face(F, V(a, y0, f), V(b, y0, f), V(b, y1, f), V(a, y1, f), o, V0, o + nx, nv); face(F, V(b, y0, c), V(a, y0, c), V(a, y1, c), V(b, y1, c), o, V0, o + nx, nv);
      face(F, V(b, y0, f), V(b, y0, c), V(b, y1, c), V(b, y1, f), o, V0, o + nz, nv); face(F, V(a, y0, c), V(a, y0, f), V(a, y1, f), V(a, y1, c), o, V0, o + nz, nv);
    }
    const T0 = y + t + .22 + H; caixa('guia', x, T0, z, w + .36, .3, d + .36, 3, 'laje');
    for (const [px, pz, pw, pd] of [[0, d / 2, w + .36, .25], [0, -d / 2, w + .36, .25], [w / 2, 0, .25, d], [-w / 2, 0, .25, d]]) caixa(P, x + px, T0 + .3, z + pz, pw, .7, pd, 4, 'guia');
    if (R() < .7) caixa('metal', x + entre(-w / 4, w / 4), T0 + .3, z + entre(-d / 4, d / 4), 1.8, 1.2, 1.4);
    // cantinhos escuros: parede perto do chão e chão perto da parede
    for (const q of [1, -1]) { const zz = z + q * (d / 2 + .045), xx = x + q * (w / 2 + .02), g = ALT + .012;
      face('sombra', V(x - q * w / 2, y, zz), V(x + q * w / 2, y, zz), V(x + q * w / 2, y + 1.3, zz), V(x - q * w / 2, y + 1.3, zz), 0, 0, 1, 1); face('sombra', V(xx, y, z + q * d / 2), V(xx, y, z - q * d / 2), V(xx, y + 1.3, z - q * d / 2), V(xx, y + 1.3, z + q * d / 2), 0, 0, 1, 1);
      const A = V(x - q * w / 2, g, z + q * d / 2), B = V(x + q * w / 2, g, z + q * d / 2), n = q * 1.3; face('sombra', B, A, V(A.x, g, A.z + n), V(B.x, g, B.z + n), 0, 0, 1, 1); L180('sombra'); }
    solido(x, z, w, d, T0 + 1); mapa.push([x, z, w, d]);
  }
  function banco(x, z) { caixa('madeira', x, ALT + .42, z, 1.9, .08, .5); caixa('madeira', x, ALT + .55, z - .24, 1.9, .4, .06); caixa('metal', x - .75, ALT, z, .08, .42, .45); caixa('metal', x + .75, ALT, z, .08, .42, .45); solido(x, z, 1.9, .5, ALT + .5); }
  function caixote(x, z, s, y = ALT) { caixa('madeira', x, y, z, s, s, s); for (const o of [-1, 1]) { caixa('poste', x, y + (o + 1) / 2 * (s - .1), z, s + .04, .1, s + .04); } solido(x, z, s, s, y + s); }

  // Chão e ruas
  const N = M.raioQuadras, P = M.passo, LADO = (2 * N + 1) * P + 60;
  chao('asfalto', 0, 0, LADO, LADO, 0, 9);
  for (let i = -N; i <= N + 1; i++) { // eixo das ruas
    const r = (i - .5) * P;
    for (let j = -N; j <= N; j++) {
      const c = j * P;
      for (const o of [-.14, .14]) { chao('amarelo', r + o, c, .1, M.quadra - 6, .012); chao('amarelo', c, r + o, M.quadra - 6, .1, .012); }
      for (const s of [-1, 1]) for (let k = -6.6; k <= 6.6; k += 1.2) { chao('branco', r + k, c + s * (MEIA - 1.4), .6, 2.4, .012); chao('branco', c + s * (MEIA - 1.4), r + k, 2.4, .6, .012); }
    }
  }

  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const X = i * P, Z = j * P, fora = Math.max(Math.abs(i), Math.abs(j)) === N;
    caixa('guia', X, 0, Z, M.quadra, ALT, M.quadra, 3, 'calcada');
    if (i === 0 && j === 0) { // praça com quadra de basquete, onde o jogo começa
      chao('grama', X, Z, 37, 37, ALT + .01, 5); chao('calcada', X, Z, 4, 37, ALT + .02, 3); chao('calcada', X, Z, 37, 4, ALT + .021, 3);
      const cx = X + 10.5, cz = Z - 10.5; chao('quadraEsporte', cx, cz, 15, 15, ALT + .03);
      for (const [a, b, w, d] of [[0, 7.2, 14.6, .1], [0, -7.2, 14.6, .1], [7.25, 0, .1, 14.5], [-7.25, 0, .1, 14.5], [0, 0, 14.5, .1], [-1.8, -4.8, .1, 4.8], [1.8, -4.8, .1, 4.8], [0, -2.4, 3.7, .1], [-1.8, 4.8, .1, 4.8], [1.8, 4.8, .1, 4.8], [0, 2.4, 3.7, .1]]) chao('branco', cx + a, cz + b, w, d, ALT + .04);
      for (const s of [-1, 1]) { caixa('metal', cx, ALT, cz + s * 7.6, .14, 3.6, .14); caixa('branco', cx, ALT + 2.8, cz + s * 7.4, 1.8, 1.1, .06); caixa('toldo0', cx, ALT + 3, cz + s * 7.1, .5, .04, .5); solido(cx, cz + s * 7.6, .25, .25, 4); }
      banco(X - 6, Z + 3); banco(X - 12, Z + 3); banco(X + 7, Z + 3); banco(X - 6, Z - 5);
      caixote(X - 5, Z + 9, .85); caixote(X - 5.95, Z + 9.1, .85); caixote(X - 5.4, Z + 9, .85, ALT + .85); caixote(X - 3.6, Z + 9.3, .6);
      for (const [a, b] of [[-14, -14], [-8, -11], [-14, 13], [13, 14], [5, 12], [-15, -4]]) palmas.push([X + a, Z + b]);
      mapa.push([X, Z, 37, 37, 1]);
    } else for (const s of [-1, 1]) { // duas fileiras de prédios e um beco no meio
      let x = X - 19; const larg = um([[11, 9, 10, 8], [13, 12, 13], [9, 14, 15], [12, 9, 17]]);
      for (const w of larg) { const d = entre(12.5, 15); predio(x + w / 2, Z + s * (19 - d / 2), w - (R() < .3 ? .9 : .02), d, fora ? Math.floor(entre(2, 9)) : Math.floor(entre(0, 4.4)), s); x += w; }
      if (!fora) for (let k = 0; k < 2; k++) caixote(X + entre(-16, 16), Z + s * entre(.5, 2.4), entre(.6, 1));
    }
    if (fora && Math.max(Math.abs(i), Math.abs(j)) > N) continue;
    for (const s of [-1, 1]) for (const k of [-15, -5, 5, 15]) { // árvores, postes e carros na guia
      const g = MEIA - .8;
      for (const [x, z, rx] of [[X + k, Z + s * g, 0], [X + s * g, Z + k, 1]]) {
        if (Math.abs(k) === 15) palmas.push([x, z]);
        else if (k === 5) { caixa('metal', x, ALT, z, .13, 6.2, .13); const dx = rx ? s * 1.1 : 0, dz = rx ? 0 : s * 1.1; caixa('metal', x + dx, ALT + 6.1, z + dz, rx ? 2.2 : .1, .1, rx ? .1 : 2.2); caixa('luz', x + 2 * dx, ALT + 6, z + 2 * dz, .45, .1, .45); solido(x, z, .25, .25, 7); }
        else if (!fora && R() < .5) { caixa('toldo1', x, ALT, z, .5, .9, .5); caixa('metal', x, ALT + .9, z, .56, .08, .56); solido(x, z, .5, .5, ALT + .98); }
      }
      if (!fora && R() < .5) { const c = MEIA + 1.35, k2 = k + entre(-1, 1); if (R() < .5) vagas.push([X + k2, Z + s * c, s > 0 ? Math.PI / 2 : -Math.PI / 2]); else vagas.push([X + s * c, Z + k2, s > 0 ? 0 : Math.PI]); }
    }
  }
  // Rede elétrica, bem cara de bairro
  const fios = [];
  for (const rx of [-1, 1]) { const x = rx * (P / 2 + 7.6 + .9); let ant = null; for (let z = -130; z <= 130; z += 26) { const zz = z + 3; if (Math.abs(((zz + P / 2) % P + P) % P - P / 2) > MEIA - 2) { continue; } caixa('poste', x, 0, zz, .26, 9, .26); caixa('poste', x, 8.2, zz, 2, .14, .14); solido(x, zz, .3, .3, 9); if (ant !== null) for (const o of [-.9, 0, .9]) for (let k = 0; k < 10; k++) for (const q of [k / 10, (k + 1) / 10]) fios.push(x + o, 8.4 - 4 * q * (1 - q) * 1.1, ant + (zz - ant) * q); ant = zz; } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fios, 3)); cena.add(new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0x2a2320 })));

  for (const n in lotes) {
    const L = lotes[n], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.u, 2)); g.setIndex(L.i);
    const m = new THREE.Mesh(g, mats[n]); m.receiveShadow = n !== 'sombra'; m.castShadow = !/asfalto|calcada|grama|branco|amarelo|quadraEsporte|lojas|sombra/.test(n); cena.add(m);
  }
  palmeiras(cena, palmas, R, dirSol);
  const relva = FX.grama(cena, [[-10.2, -10.2, 16.4, 16.4], [-10.2, 10.2, 16.4, 16.4], [10.2, 10.2, 16.4, 16.4], [2.4, -10.2, .7, 16.4]]);
  const carro = moldeCarro();
  const parados = criarCarros(cena, carro, vagas.length, R);
  vagas.forEach(([x, z, a], i) => { parados.por(i, x, z, a); const l = Math.abs(Math.sin(a)) > .5; solido(x, z, l ? 4.5 : 1.8, l ? 1.8 : 4.5, 1.36); mapa.push([x, z, l ? 4.5 : 1.8, l ? 1.8 : 4.5, 2]); });
  parados.pronto();
  return { mapa, relva, transito: criarTransito(cena, carro, R) };
}

function palmeiras(cena, pos, R, dirSol) {
  const partes = [], P = [], I = [], H = 7.4; // tronco curvo
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 7; i++) { const t = j / 8, a = i / 7 * Math.PI * 2, r = .24 - .1 * t + (j === 0 ? .1 : 0); P.push(Math.cos(a) * r + t * t * .7, t * H, Math.sin(a) * r); }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) { const k = j * 8 + i; I.push(k, k + 8, k + 1, k + 1, k + 8, k + 9); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setIndex(I); tg.computeVertexNormals();
  for (let f = 0; f < 17; f++) {
    const g = new THREE.PlaneGeometry(1.05, 3.3, 2, 6), p = g.attributes.position, sobe = f < 6 ? 1.0 : f < 12 ? .45 : -.15, giro = f * 2.4;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), t = 1 - (p.getY(k) / 3.3 + .5), c = sobe - t * 1.7; p.setXYZ(k, x, Math.sin((sobe + c) / 2) * t * 3.3 - Math.abs(x) * .45, Math.cos((sobe + c) / 2) * t * 3.3); }
    g.rotateY(giro); g.translate(.7, H, 0); g.computeVertexNormals(); const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, n.getX(k) * .4, Math.abs(n.getY(k)) * .6 + .5, n.getZ(k) * .4); partes.push(g);
  }
  const tm = new THREE.InstancedMesh(tg, new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 1 }), pos.length);
  const cm = new THREE.InstancedMesh(mergeGeometries(partes), new THREE.MeshStandardMaterial({ map: T.folha(), color: 0xc4c4b4, alphaTest: .4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .55 }), pos.length);
  FX.translucida(cm.material, dirSol);
  const o = new THREE.Object3D(); pos.forEach(([x, z], i) => { o.position.set(x, ALT, z); o.rotation.y = R() * 6.3; o.scale.setScalar(.85 + R() * .45); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); cm.setMatrixAt(i, o.matrix); solido(x, z, .5, .5, 8); });
  for (const m of [tm, cm]) { m.castShadow = true; m.receiveShadow = m === tm; m.frustumCulled = false; cena.add(m); }
}

function moldeCarro() { // sedã dos anos 80; frente aponta para +z
  const lat = new THREE.Shape(), a = (z) => { lat.lineTo(z - .42, .34); lat.absarc(z, .34, .42, Math.PI, 0, true); };
  lat.moveTo(-2.2, .36); a(-1.35); a(1.4); lat.lineTo(2.2, .34); lat.lineTo(2.24, .62); lat.lineTo(2.12, .8); lat.lineTo(.95, .93); lat.lineTo(-1.35, .95); lat.lineTo(-2.2, .88); lat.lineTo(-2.26, .6);
  const corpo = new THREE.ExtrudeGeometry(lat, { depth: 1.62, bevelSize: .06, bevelThickness: .08, bevelSegments: 2, curveSegments: 8 }); corpo.translate(0, 0, -.81); corpo.rotateY(-Math.PI / 2);
  const tronco = (y0, y1, z0, z1, Z0, Z1, w0, w1) => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const c = p.getY(i) > 0, f = p.getZ(i) > 0; p.setXYZ(i, Math.sign(p.getX(i)) * (c ? w1 : w0) / 2, c ? y1 : y0, c ? (f ? Z1 : Z0) : (f ? z1 : z0)); } g.computeVertexNormals(); return g; };
  const cor = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
  const bx = (w, h, d, x, y, z, c) => cor(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c);
  const pintura = [cor(corpo, 0xffffff), cor(tronco(1.36, 1.42, -1.08, .3, -1.02, .24, 1.3, 1.24), 0xffffff)];
  const barra = (x0, y0, z0, x1, y1, z1) => { const A = new THREE.Vector3(x0, y0, z0), B = new THREE.Vector3(x1, y1, z1), g = new THREE.BoxGeometry(.07, .07, A.distanceTo(B)); const m = new THREE.Matrix4().lookAt(B, A, new THREE.Vector3(0, 1, 0)); g.applyMatrix4(m); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return cor(g, 0xffffff); };
  for (const s of [-1, 1]) pintura.push(barra(s * .76, .93, .92, s * .63, 1.38, .3), barra(s * .76, .93, -1.5, s * .63, 1.38, -1.06), barra(s * .775, .93, -.32, s * .645, 1.38, -.32));
  const resto = [cor(tronco(.9, 1.37, -1.5, .92, -1.06, .29, 1.52, 1.27), 0x12181c), bx(1.72, .14, .16, 0, .47, 2.26, 0xb9b4a8), bx(1.72, .14, .16, 0, .47, -2.28, 0xb9b4a8), bx(.9, .16, .06, 0, .68, 2.21, 0x23211f), bx(1.5, .3, 3.7, 0, .32, 0, 0x14110f)];
  for (const s of [-1, 1]) { resto.push(bx(.1, .12, .18, s * .9, 1, .75, 0x2a2623)); for (const z of [-1.35, 1.4]) { resto.push(cor(new THREE.CylinderGeometry(.33, .33, .22, 16).rotateZ(Math.PI / 2).translate(s * .77, .33, z), 0x161412), cor(new THREE.CylinderGeometry(.19, .19, .24, 10).rotateZ(Math.PI / 2).translate(s * .77, .33, z), 0xc4c0b6)); } }
  const luzes = []; for (const s of [-1, 1]) luzes.push(bx(.34, .16, .06, s * .63, .68, 2.22, 0xfff0cc), bx(.4, .16, .06, s * .6, .72, -2.24, 0xd01a10));
  return { pintura: mergeGeometries(pintura), resto: mergeGeometries(resto), luzes: mergeGeometries(luzes) };
}
const CORES = [0x9c2f22, 0x24466b, 0xd9c9a4, 0x2d2b2b, 0x3f6a55, 0xc98a35, 0x7d8a92, 0x5c2542];
function criarCarros(cena, molde, n, R, ligado) {
  const a = new THREE.InstancedMesh(molde.pintura, new THREE.MeshStandardMaterial({ roughness: .28, metalness: .35, envMapIntensity: 1.6 }), n), b = new THREE.InstancedMesh(molde.resto, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .2, envMapIntensity: 1.4 }), n), o = new THREE.Object3D(), c = new THREE.Color();
  const l = new THREE.InstancedMesh(molde.luzes, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(ligado ? 5 : .55) }), n), s = new THREE.InstancedMesh(new THREE.PlaneGeometry(2.5, 5.3).rotateX(-Math.PI / 2).translate(0, .02, 0), new THREE.MeshBasicMaterial({ map: T.bola(), transparent: true, depthWrite: false }), n), T4 = [a, b, l, s];
  if (ligado) T4.push(new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 9).rotateX(-Math.PI / 2).translate(0, .03, 6.2), new THREE.MeshBasicMaterial({ map: T.bola('255,220,160'), color: 0xffe0b0, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending }), n));
  for (const m of T4.slice(2)) { m.frustumCulled = false; cena.add(m); }
  for (const m of [a, b]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; cena.add(m); }
  for (let i = 0; i < n; i++) a.setColorAt(i, c.set(CORES[Math.floor(R() * CORES.length)]));
  return { por(i, x, z, g) { o.position.set(x, 0, z); o.rotation.y = g; o.updateMatrix(); for (const m of T4) m.setMatrixAt(i, o.matrix); }, pronto() { for (const m of T4) m.instanceMatrix.needsUpdate = true; } };
}

// Volta em torno de uma quadra com cantos redondos. Devolve posição e direção.
export function volta(cx, cz, m, r, s, sentido) {
  const reta = 2 * (m - r), arco = Math.PI * r / 2, lado = reta + arco, total = lado * 4; s = ((s % total) + total) % total; if (sentido < 0) s = total - s;
  const k = Math.floor(s / lado), t = s - k * lado; let x, z, a;
  if (t < reta) { x = m; z = -m + r + t; a = 0; } else { const f = (t - reta) / r; x = m - r + Math.cos(f) * r; z = m - r + Math.sin(f) * r; a = -f; }
  const g = k * Math.PI / 2, c = Math.cos(g), n = Math.sin(g);
  return { x: cx + x * c - z * n, z: cz + x * n + z * c, a: a - g + (sentido < 0 ? Math.PI : 0) };
}
function criarTransito(cena, molde, R) {
  const n = CONFIG.transito, C = criarCarros(cena, molde, n, R, true), m = CONFIG.mundo.passo / 2 - 3.1, lista = [], Q = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, -1]];
  for (let i = 0; i < n; i++) { const [a, b] = Q[i % Q.length]; lista.push({ cx: a * CONFIG.mundo.passo, cz: b * CONFIG.mundo.passo, s: 20 + R() * 200, v: 7, caixa: solido(0, 0, 1, 1, 1.36) }); }
  return { lista, atualizar(dt, j) {
    lista.forEach((c, i) => {
      const p = volta(c.cx, c.cz, m, 4.5, c.s, -1), fx = Math.sin(p.a), fz = Math.cos(p.a), dx = j.x - p.x, dz = j.z - p.z, frente = dx * fx + dz * fz, lado = Math.abs(dx * fz - dz * fx);
      const alvo = frente > -2 && frente < 9 && lado < 1.9 ? 0 : 8.5; c.v += Math.max(-22 * dt, Math.min(4 * dt, alvo - c.v)); c.s += Math.max(0, c.v) * dt;
      c.x = p.x; c.z = p.z; const w = Math.abs(fx) * 2.25 + Math.abs(fz) * .9, d = Math.abs(fz) * 2.25 + Math.abs(fx) * .9; c.caixa.x0 = p.x - w; c.caixa.x1 = p.x + w; c.caixa.z0 = p.z - d; c.caixa.z1 = p.z + d; C.por(i, p.x, p.z, p.a);
    }); C.pronto();
  } };
}
