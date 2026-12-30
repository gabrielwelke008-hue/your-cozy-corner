// Carros e motos: modelos, trânsito, física de direção, drift, fumaça e marcas de pneu.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG as C } from './config.js';
import { VIA, eixo, distVia, mureta } from './rodovia.js';
import { sujar, entortar, pocaEm, ruido, clima } from './efeitos.js';
import { lataria } from './lataria.js';
import { cortar, limparMarcas, marcar, marcarVidros, miolo, quebrarVidro } from './estrago.js';
import { sorteio, bola } from './texturas.js';
import { perto, moveis, volta, chaoEm } from './mundo.js';

const kmh = v => v / 3.6;
const cor = (g, c) => { g = g.index ? g.toNonIndexed() : g; const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g; };
const bx = (w, h, d, x, y, z, c, rx = 0) => cor(new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z), c);
const cil = (r, l, x, y, z, c, n = 16) => cor(new THREE.CylinderGeometry(r, r, l, n).rotateZ(Math.PI / 2).translate(x, y, z), c);
const barra = (A, B, e, c = 0xffffff) => { const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B), g = new THREE.BoxGeometry(e, e, a.distanceTo(b)); g.applyMatrix4(new THREE.Matrix4().lookAt(b, a, new THREE.Vector3(0, 1, .01))); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); return cor(g, c); };
const tronco = (y0, y1, z0, z1, Z0, Z1, w0, w1) => { const g = new THREE.BoxGeometry(1, 1, 1).toNonIndexed(), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const c = p.getY(i) > 0, f = p.getZ(i) > 0; p.setXYZ(i, Math.sign(p.getX(i)) * (c ? w1 : w0) / 2, c ? y1 : y0, c ? (f ? Z1 : Z0) : (f ? z1 : z0)); } g.computeVertexNormals(); return g; };

function carro(esporte) { // frente aponta para +z
  const s = new THREE.Shape(), rr = esporte ? .35 : .33, zt = -1.35, zd = esporte ? 1.38 : 1.4, arco = z => { s.lineTo(z - rr - .08, rr + .01); s.absarc(z, rr + .01, rr + .08, Math.PI, 0, true); };
  s.moveTo(-2.15, .32); arco(zt); arco(zd);
  for (const [z, y] of esporte ? [[2.18, .26], [2.24, .46], [1.95, .66], [.85, .86], [-1.2, .92], [-2.05, .9], [-2.2, .78], [-2.22, .5]] : [[2.2, .34], [2.24, .62], [2.12, .8], [.95, .93], [-1.35, .95], [-2.2, .88], [-2.26, .6]]) s.lineTo(z, y);
  const L = esporte ? 1.74 : 1.62, corpo = new THREE.ExtrudeGeometry(s, { depth: L, bevelSize: .06, bevelThickness: .08, bevelSegments: 2, curveSegments: 8 }); corpo.translate(0, 0, -L / 2); corpo.rotateY(-Math.PI / 2);
  const teto = esporte ? 1.2 : 1.38, k = esporte ? [-1.75, .85, -.75, .08] : [-1.5, .92, -1.06, .29], p = [cor(corpo, 0xffffff), cor(tronco(teto - .02, teto + .04, k[2] - .02, k[3] + .01, k[2] + .04, k[3] - .05, 1.3, 1.22), 0xffffff)];
  for (const q of [-1, 1]) p.push(barra([q * .77, .9, k[1]], [q * .64, teto, k[3]], .07), barra([q * .77, .9, k[0]], [q * .64, teto, k[2]], esporte ? .1 : .07), barra([q * .78, .92, -.4], [q * .65, teto, -.34], .07));
  if (esporte) { p.push(bx(1.7, .05, .34, 0, 1.17, -2.02, 0xffffff)); for (const q of [-1, 1]) p.push(bx(.06, .26, .2, q * .6, 1.03, -2, 0xffffff), bx(.1, .12, 1.9, q * .9, .28, 0, 0xffffff)); }
  const r = [cor(tronco(.88, teto - .01, k[0], k[1], k[2], k[3], 1.54, 1.28), 0x10161a), bx(1.5, .26, 3.7, 0, .32, 0, 0x14110f)];
  if (esporte) r.push(bx(1.2, .16, .08, 0, .42, 2.24, 0x0d0c0c), bx(1.5, .2, .08, 0, .42, -2.24, 0x0d0c0c), bx(.5, .03, .7, .3, .81, 1.25, 0x111111, .15), bx(.5, .03, .7, -.3, .81, 1.25, 0x111111, .15)); else r.push(bx(1.72, .14, .16, 0, .47, 2.26, 0xb9b4a8), bx(1.72, .14, .16, 0, .47, -2.28, 0xb9b4a8), bx(.9, .16, .06, 0, .68, 2.21, 0x23211f));
  for (const q of [-1, 1]) r.push(bx(.1, .12, .18, q * .92, 1, .72, 0x2a2623));
  r.push(bx(.44, .13, .03, 0, esporte ? .62 : .62, esporte ? -2.27 : -2.33, 0xe8e6dc));
  const l = []; for (const q of [-1, 1]) l.push(bx(esporte ? .42 : .34, esporte ? .08 : .16, .08, q * .63, esporte ? .56 : .68, esporte ? 2.15 : 2.22, 0xfff0cc), bx(esporte ? .56 : .4, esporte ? .08 : .16, .06, q * .55, .74, esporte ? -2.24 : -2.26, 0xd01a10));
  return { pintura: p, resto: r, luzes: l, rodas: [[.78, rr, zd, 1], [-.78, rr, zd, 1], [.78, rr, zt, 0], [-.78, rr, zt, 0]], raio: rr / .33, larg: esporte ? 1.2 : 1 };
}
// Versão bonita, usada só nos carros próximos; de longe entra a simples.
function carroFino(tipo) {
  const e = tipo === 'esportivo', L = lataria(tipo, C.qualidade.amostras > 2), [zf, zt] = L.ponta, base = carro(e), D = 0x0d0d0f, p = [cor(L.tinta, 0xffffff)], r = [cor(L.vidro, 0x0b1014), bx(1.45, .22, 3.6, 0, .3, 0, D)], l = [];
  for (const z of L.rodas) for (const q of [-1, 1]) { const t = new THREE.CylinderGeometry(L.RA, L.RA, .34, 22, 1, true).rotateZ(Math.PI / 2), i = t.index.array; for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]]; r.push(cor(t.translate(q * .74, L.ry, z), D), cil(L.RA, .02, q * .58, L.ry, z, D, 22)); p.push(cor(new THREE.TorusGeometry(L.RA + .005, .018, 5, 20, Math.PI).rotateY(Math.PI / 2).translate(q * (e ? .945 : .895), L.ry, z), 0xffffff)); }
  r.push(cor(L.faixa(-1, .33, .16, zt + .3), D), cor(L.faixa(1, .3, .14, zf - .22), D)); for (const q of [-1, 1]) { r.push(bx(.16, .1, .1, q * .98, .97, .56, 0x17171a), bx(.05, .1, 1.75, q * .9, .24, 0, D)); }
  r.push(bx(.42, .12, .02, 0, e ? .53 : .6, zt - .045, 0xe8e6dc));
  if (e) { r.push(cor(L.faixa(-1, .665, .085, zt + .3, 0, .008), 0x1a0808)); for (const q of [-1, 1]) for (const o of [.47, .68]) l.push(cor(new THREE.TorusGeometry(.062, .017, 7, 20).translate(q * o, .665, zt + (o > .6 ? -.012 : -.03)), 0xe01c12), cor(new THREE.CircleGeometry(.02, 10).rotateY(Math.PI).translate(q * o, .665, zt + (o > .6 ? -.02 : -.036)), 0xe01c12)); for (const q of [-1, 1]) for (const o of [.42, .56]) r.push(cor(new THREE.CylinderGeometry(.05, .05, .1, 12).rotateX(Math.PI / 2).translate(q * o, .36, zt - .02), 0xa8a49c)); p.push(bx(1.5, .035, .24, 0, 1.03, -1.93, 0xffffff, -.08)); for (const q of [-1, 1]) r.push(bx(.05, .14, .12, q * .55, .96, -1.9, D)); for (let i = 0; i < 5; i++) r.push(bx(.95, .012, .035, 0, .965 - i * .013, -1.56 - i * .06, D, -.2)); for (const q of [-1, 1]) l.push(cor(new THREE.SphereGeometry(.105, 12, 8).scale(1, .8, .9).translate(q * .66, .63, 2.02), 0xfff0cc)); }
  else { for (const s of [1]) r.push(cor(L.faixa(-1, .5, .09, zt + .3), 0xb9b4a8), cor(L.faixa(1, .46, .09, zf - .22), 0xb9b4a8), bx(.8, .13, .03, 0, .62, zf + .02, 0x1b1a19)); l.push(cor(L.faixa(-1, .68, .13, zt + .2, .42), 0xd01a10), cor(L.faixa(1, .56, .12, zf - .14, .45), 0xfff0cc)); }
  return { ...base, pintura: p, resto: r, luzes: l };
}
// Picape: cabine simples, capô alto e caçamba aberta de verdade (dá para subir nela)
function picape() {
  const s = new THREE.Shape(), rr = .36, zt = -1.5, zd = 1.52, arco = z => { s.lineTo(z - rr - .08, .37); s.absarc(z, .37, rr + .08, Math.PI, 0, true); }; s.moveTo(-2.42, .4); arco(zt); arco(zd); for (const [z, y] of [[2.32, .42], [2.36, .7], [2.28, .92], [1.1, 1.02], [-.52, 1.04], [-.52, .64], [-2.42, .64]]) s.lineTo(z, y);
  const corpo = new THREE.ExtrudeGeometry(s, { depth: 1.66, bevelSize: .05, bevelThickness: .08, bevelSegments: 2, curveSegments: 8 }); corpo.translate(0, 0, -.83); corpo.rotateY(-Math.PI / 2); const D = 0x15161a, p = [cor(corpo, 0xffffff), cor(tronco(1.62, 1.68, -.46, .38, -.42, .3, 1.4, 1.32), 0xffffff)], r = [cor(tronco(1.0, 1.63, -.5, 1.0, -.44, .36, 1.58, 1.36), 0x10161a), bx(1.5, .24, 4.2, 0, .34, 0, 0x14110f)], l = [];
  for (const q of [-1, 1]) { p.push(barra([q * .8, 1.02, 1.0], [q * .68, 1.64, .36], .07), barra([q * .8, 1.02, -.48], [q * .68, 1.64, -.44], .09), bx(.07, .44, 1.9, q * .875, .84, -1.47, 0xffffff), bx(.11, .05, 1.94, q * .87, 1.07, -1.47, 0xffffff)); r.push(bx(.12, .16, .16, q * .98, 1.12, .78, D), bx(.02, .035, .16, q * .925, .93, -.1, D), bx(.26, .22, .62, q * .72, .74, zt, D)); l.push(bx(.34, .17, .08, q * .62, .8, 2.36, 0xfff0cc), bx(.1, .3, .05, q * .84, .84, -2.46, 0xd01a10)); }
  p.push(bx(1.7, .42, .07, 0, .85, -2.41, 0xffffff), bx(1.68, .4, .06, 0, .84, -.55, 0xffffff)); r.push(bx(1.62, .03, 1.84, 0, .68, -1.47, 0x1b1c1f)); for (let i = -4; i <= 4; i++) r.push(bx(.06, .025, 1.82, i * .17, .7, -1.47, 0x26282c)); r.push(bx(.86, .26, .06, 0, .78, 2.38, D), bx(1.78, .17, .18, 0, .5, 2.4, 0x9a968c), bx(1.7, .14, .16, 0, .5, -2.48, 0x9a968c), bx(.42, .12, .02, 0, .66, -2.47, 0xe8e6dc), bx(.42, .12, .02, 0, .52, 2.5, 0xe8e6dc)); for (const q of [-.5, 0, .5]) r.push(bx(.86, .02, .07, 0, .78 + q * .16, 2.39, 0x9a968c));
  return { pintura: p, resto: r, luzes: l, rodas: [[.8, .36, zd, 1], [-.8, .36, zd, 1], [.8, .36, zt, 0], [-.8, .36, zt, 0]], raio: 1.1, larg: 1.1 };
}
function moto() {
  const p = [bx(.3, .24, .56, 0, .84, .22, 0xffffff, .12), bx(.24, .14, .4, 0, .82, -.62, 0xffffff, .25), bx(.34, .34, .2, 0, .86, .62, 0xffffff, -.35)];
  const r = [bx(.27, .1, .62, 0, .8, -.27, 0x141210), bx(.3, .36, .46, 0, .5, .08, 0x3a3835), cil(.1, .36, 0, .46, .1, 0x8d8a84), barra([.11, .33, .72], [.11, .98, .46], .055, 0xb5b1a8), barra([-.11, .33, .72], [-.11, .98, .46], .055, 0xb5b1a8), bx(.7, .045, .045, 0, 1.04, .42, 0x1a1816), barra([.1, .33, -.68], [.1, .55, -.1], .06, 0x2a2826), barra([-.1, .33, -.68], [-.1, .55, -.1], .06, 0x2a2826), barra([.18, .36, .1], [.18, .46, -.85], .085, 0xb5b1a8), bx(.5, .04, .06, 0, .38, -.05, 0x8d8a84)];
  return { pintura: p, resto: r, luzes: [bx(.18, .13, .06, 0, .88, .74, 0xfff0cc), bx(.16, .07, .05, 0, .87, -.83, 0xd01a10)], rodas: [[0, .33, .74, 1], [0, .33, -.7, 0]], raio: 1, larg: .55 };
}
// Viatura: o sedã com faixa, para-choque reforçado e barra de luz (desenho próprio, sem marca)
function viatura(m) { const y = 1.44; m.resto.push(bx(1.05, .07, .26, 0, y, -.35, 0x15161a), bx(1.5, .3, .1, 0, .5, 2.34, 0x1a1b1f), bx(.09, .34, .12, .45, .62, 2.36, 0x1a1b1f), bx(.09, .34, .12, -.45, .62, 2.36, 0x1a1b1f)); for (const q of [-1, 1]) m.resto.push(bx(.02, .2, 2.1, q * .915, .66, 0, 0x1d3f8a), bx(.022, .05, 2.1, q * .916, .8, 0, 0xe0b23a)); return m; }
const TIPOS = {
  sedan: { nome: 'Sedã', max: kmh(150), acel: 6.6, giro: .58, aderencia: 10.5, eixo: 2.75, c: 1.35, r: .92, tanque: 50, gasto: .075, meio: [.95, 2.3] },
  esportivo: { nome: 'Esportivo', max: kmh(230), acel: 11, giro: .56, aderencia: 14, eixo: 2.73, c: 1.35, r: .95, tanque: 60, gasto: .11, meio: [.97, 2.3] },
  picape: { nome: 'Picape', max: kmh(145), acel: 6.2, giro: .56, aderencia: 9.8, eixo: 3.02, c: 1.45, r: .94, tanque: 70, gasto: .1, meio: [.96, 2.45] },
  moto: { nome: 'Moto', max: kmh(130), acel: 9.5, giro: .6, aderencia: 12, eixo: 1.44, c: .55, r: .42, tanque: 15, gasto: .025, meio: [.4, 1.1] },
  viatura: { nome: 'Viatura', max: kmh(195), acel: 8.6, giro: .58, aderencia: 13, eixo: 2.75, c: 1.35, r: .92, tanque: 60, gasto: .08, meio: [.95, 2.35] },
};
const NOME_CORES = ['vermelho', 'azul', 'bege', 'preto', 'verde', 'amarelo', 'cinza', 'vinho'], NOME_VIVAS = ['vermelho', 'amarelo', 'azul', 'branco', 'preto', 'verde'];
const CORES = [0x9c2f22, 0x24466b, 0xd9c9a4, 0x2d2b2b, 0x3f6a55, 0xc98a35, 0x7d8a92, 0x5c2542], VIVAS = [0xd3281c, 0xe8a913, 0x1f5fb8, 0xe4e1da, 0x1d1d20, 0x2a8a5a];

// Luz do farol no chão: dois fachos que nascem estreitos, se abrem, se juntam e somem aos poucos, sem borda
function luzFarol() { const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'), d = g.createImageData(64, 128); for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const t = y / 127, u = (x - 31.5) / 32; let s = 0; for (const q of [-1, 1]) { const m = q * (.16 + t * .05), w = .07 + t * .42; s += Math.exp(-(((u - m) / w) ** 2) * 1.6); } const f = Math.min(1, t * 9) * Math.pow(1 - t, 1.5) * Math.max(0, 1 - Math.abs(u) ** 4) * (.75 + .5 * Math.exp(-(((t - .3) / .2) ** 2))), i = (y * 64 + x) * 4; d.data[i] = 255; d.data[i + 1] = 226; d.data[i + 2] = 175; d.data[i + 3] = Math.min(255, s * f * 210); } g.putImageData(d, 0, 0); const k = new THREE.CanvasTexture(c); k.colorSpace = THREE.SRGBColorSpace; return k; }
export function criarFrota(cena, vagas) {
  const R = sorteio(21), lista = [], MAX = C.qualidade.carros, VER = 200, meshes = {}, molde = { sedan: carro(false), esportivo: carro(true), moto: moto(), picape: picape(), esportivoF: carroFino('esportivo'), sedanF: carroFino('sedan'), viatura: viatura(carro(false)), viaturaF: viatura(carroFino('sedan')) };
  const inst = (g, m, n, somb) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.castShadow = i.receiveShadow = !!somb; i.count = 0; cena.add(i); return i; };
  const tinta = C.qualidade.amostras > 2 ? new THREE.MeshPhysicalMaterial({ roughness: .38, metalness: .45, envMapIntensity: 1.35, clearcoat: 1, clearcoatRoughness: .04 }) : new THREE.MeshStandardMaterial({ roughness: .2, metalness: .3, envMapIntensity: 1.5 }), fosco = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .3, envMapIntensity: 1.2 }), luz = new THREE.MeshBasicMaterial({ vertexColors: true }); sujar(tinta); sujar(fosco); entortar(luz); const amassar = (m, n) => m.geometry.setAttribute('amassa', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage)), lama = (m, n) => amassar(m, n) && m.geometry.setAttribute('marca', new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage)) && m.geometry.setAttribute('sujo', new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
  for (const t in molde) { const m = molde[t]; meshes[t] = { a: inst(mergeGeometries(m.pintura), tinta, MAX, 1), b: inst(mergeGeometries(m.resto), fosco, MAX, 1), l: inst(mergeGeometries(m.luzes), luz, MAX) }; meshes[t].a.setColorAt(0, new THREE.Color()); meshes[t].l.setColorAt(0, new THREE.Color()); lama(meshes[t].a, MAX); lama(meshes[t].b, MAX); amassar(meshes[t].l, MAX); marcarVidros(meshes[t].b.geometry); }
  const dentroV = {}; for (const t of ['sedan', 'esportivo', 'viatura', 'picape']) dentroV[t] = inst(t === 'picape' ? miolo(cor, bx).scale(.96, 1.16, .55).translate(0, .02, .22) : miolo(cor, bx, t === 'esportivo' ? .92 : 1), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 }), 20);
  const rodas = inst(mergeGeometries([cil(.33, .22, 0, 0, 0, 0x121110, 24), cil(.245, .226, 0, 0, 0, 0x1c1c1e, 20), ...[0, 1, 2, 3, 4].map(k => { const g = new THREE.BoxGeometry(.24, .235, .05).translate(0, .12, 0).rotateX(k * Math.PI * .4); return cor(g, 0xb9b6b0); }), cil(.05, .25, 0, 0, 0, 0x8d8a84, 10)]), fosco, MAX * 4, 1); lama(rodas, MAX * 4);
  const giro = inst(new THREE.BoxGeometry(.44, .11, .24), new THREE.MeshBasicMaterial(), 24); giro.setColorAt(0, new THREE.Color()); let tempo = 0;
  // facho do farol: dois cones de luz na poeira do fim de tarde
  const cone = q => new THREE.CylinderGeometry(1.05, .09, 8, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 4).rotateX(.035).translate(q * .64, .62, 2.15), facho = inst(mergeGeometries([cone(1), cone(-1)]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { f: { value: 1 } }, vertexShader: 'varying float l; varying vec3 n, p; void main(){ l = 1. - uv.y; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.); l = clamp((position.z - 2.15) / 8., 0., 1.); n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); p = m.xyz; gl_Position = projectionMatrix * m; }', fragmentShader: 'varying float l; varying vec3 n, p; uniform float f; void main(){ float g = abs(dot(normalize(n), normalize(-p))); gl_FragColor = vec4(vec3(1.5, 1.12, .66) * pow(1. - l, 1.7) * smoothstep(0., .75, g) * f * .13 * smoothstep(1.5, 5., -p.z) * (1. - l), 1.); }' }), 24);
  const chao = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bola(), transparent: true, depthWrite: false }), MAX), farol = inst(new THREE.PlaneGeometry(8, 15).rotateX(-Math.PI / 2).translate(0, .06, 9.4), new THREE.MeshBasicMaterial({ map: luzFarol(), fog: false, color: 0xffe0b0, transparent: true, opacity: .4, depthWrite: false, blending: THREE.AdditiveBlending }), 30);

  // lanterna no asfalto: vermelho fraco à noite, forte ao frear
  const verm = inst(new THREE.PlaneGeometry(2.6, 3.6).rotateX(-Math.PI / 2).translate(0, .055, -3.3), new THREE.MeshBasicMaterial({ map: bola('255,255,255'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), 30); verm.setColorAt(0, new THREE.Color());
  const sorteia = p => { const k = R(); return k < p * .72 ? 'sedan' : k < p ? 'picape' : 'esportivo'; };
  let nId = 0; function novo(tipo, x, z, a) { const t = TIPOS[tipo], v = { id: ++nId, tipo, t, x, z, y: chaoEm(x, z), a, vx: 0, vz: 0, w: 0, dir: 0, drift: 0, rola: 0, incl: 0, gira: 0, tanque: t.tanque * (.35 + R() * .6), trancado: false, ligado: false, alarme: 0, dano: [0, 0, 0, 0], pneus: [0, 0, 0, 0], murcho: [0, 0, 0, 0], tiros: 0, cor: new THREE.Color(), caixa: { x0: 0, x1: 0, z0: 0, z1: 0, y: tipo === 'moto' ? .95 : tipo === 'picape' ? 1.68 : 1.4 } }; { const S = tipo === 'sedan' || tipo === 'picape', k = Math.floor(R() * (S ? 8 : 6)); v.cor.set((S ? CORES : VIVAS)[k]); v.corNome = (S ? NOME_CORES : NOME_VIVAS)[k]; } v.caixa.v = v; moveis.push(v.caixa); lista.push(v); caixa(v); return v; }
  function caixa(v) { const s = Math.abs(Math.sin(v.a)), c = Math.abs(Math.cos(v.a)), [w, l] = v.t.meio, dx = s * l + c * w, dz = c * l + s * w; v.caixa.x0 = v.x - dx; v.caixa.x1 = v.x + dx; v.caixa.z0 = v.z - dz; v.caixa.z1 = v.z + dz; }
  let vagaN = 0; for (const [x, z, a, t] of vagas) { const v = novo(t || (R() < .7 ? (vagaN++ % 3 ? 'sedan' : 'picape') : R() < .5 ? 'esportivo' : 'moto'), x, z, a); v.trancado = v.tipo !== 'moto' && (v.tipo === 'esportivo' || R() < C.roubo.trancados); }

  // Trânsito: cada carro dá a volta em uma quadra perto do jogador
  const P = C.mundo.passo, N = C.mundo.raioQuadras, m = P / 2 - 3.1, transito = [];
  for (let i = 0; i < C.transito; i++) { const v = novo(sorteia(.82), 0, 1e4, 0); v.rota = { v: 7 }; transito.push(v); }
  // Rodovia: cada carro tem faixa, sentido e velocidade própria
  const novoVia = () => { const v = novo(sorteia(.7), 0, 1e4, 0); v.rota = { via: true, v: 24, s: null }; transito.push(v); }; for (let i = 0; i < C.transitoVia; i++) novoVia();
  function andarVia(v, dt, J, dj, sj) {
    const r = v.rota; if (dj < -130) { if (r.s !== null) { r.s = null; v.x = 0; v.z = 1e4; caixa(v); } return; } const T = VIA.total, delta = q => ((q - sj) % T + T * 1.5) % T - T / 2;
    if (r.s === null || Math.abs(delta(r.s)) > 235) { const ini = r.s === null; r.dir = R() < .5 ? 1 : -1; r.f = Math.floor(R() * 3); r.max = 29 - r.f * 3 + R() * 3; r.s = null; for (let k = 0; k < 10; k++) { const s = sj + (R() < .7 ? 1 : -1) * Math.sign(Math.cos(J.a - eixo(sj).a) || 1) * (ini ? 50 + R() * 170 : 165 + R() * 60), e = eixo(s), d = -r.dir * VIA.faixas[r.f], x = e.x + e.nx * d, z = e.z + e.nz * d; if (lista.some(o => o !== v && Math.hypot(o.x - x, o.z - z) < 14)) continue; r.s = s; r.v = r.max; break; } if (r.s === null) return; }
    let alvo = r.preso ? 0 : v.furado || v.morreu ? v.morreu ? 0 : 8 : r.max; const fx = Math.sin(v.a), fz = Math.cos(v.a), olha = (x, z, l, vo) => { const dx = x - v.x, dz = z - v.z, f = dx * fx + dz * fz; if (f > 0 && f < 9 + r.v * 1.15 && Math.abs(dx * fz - dz * fx) < l) alvo = Math.min(alvo, f < 8 ? 0 : vo); };
    olha(J.x, J.z, 1.7, Math.max(0, (J.vx || 0) * fx + (J.vz || 0) * fz) * .9); for (const o of lista) if ((o.solto || o.rota || o.guiado) && o !== v && Math.abs(o.x - v.x) < 45 && Math.abs(o.z - v.z) < 45) olha(o.x, o.z, 1.7, o.rota ? o.rota.v * .92 : 0);
    r.v = Math.max(0, r.v + Math.max(-17 * dt, Math.min(3.5 * dt, alvo - r.v))); const e0 = eixo(r.s), d = -r.dir * VIA.faixas[r.f]; r.s += r.dir * r.v * dt * (VIA.raio / (Math.abs(e0.nx * e0.nz) > 1e-4 ? VIA.raio + d : VIA.raio)); const e = eixo(r.s); v.x = e.x + e.nx * d; v.z = e.z + e.nz * d; v.a = e.a + (r.dir < 0 ? Math.PI : 0); v.y = 0; v.dir = 0; v.gira += r.v * dt / .33; caixa(v);
  }
  function posVia(x, z) { let m = 0, md = 1e9; for (let i = 0; i < 40; i++) { const s = i * VIA.total / 40, e = eixo(s), d = Math.hypot(e.x - x, e.z - z); if (d < md) { md = d; m = s; } } for (let p = VIA.total / 80; p > .5; p /= 2) for (const q of [-p, p]) { const e = eixo(m + q), d = Math.hypot(e.x - x, e.z - z); if (d < md) { md = d; m += q; } } return m; }
  const viz = () => R() < .6 ? Math.floor(R() * 3) - 1 : Math.floor(R() * 5) - 2; // mais movimento perto do jogador
  function sortearRota(v, J, inicio) { for (let k = 0; k < 12; k++) { const cx = Math.max(-N, Math.min(N, Math.round(J.x / P) + viz())), cz = Math.max(-N, Math.min(N, Math.round(J.z / P) + viz())); const juntos = transito.filter(o => o !== v && o.rota.cx === cx * P && o.rota.cz === cz * P); if (juntos.length > 2) continue; const s = R() * 220, p = volta(cx * P, cz * P, m, 4.5, s, -1); if (!inicio && Math.hypot(p.x - J.x, p.z - J.z) < 75) continue; if (lista.some(o => o !== v && Math.hypot(o.x - p.x, o.z - p.z) < 7)) continue; Object.assign(v.rota, { cx: cx * P, cz: cz * P, s, v: 7 }); return; } }
  function soltar(v) { const i = transito.indexOf(v); if (i >= 0) { transito.splice(i, 1); const eraVia = v.rota.via; v.vx = Math.sin(v.a) * v.rota.v; v.vz = Math.cos(v.a) * v.rota.v; v.rota = null; v.solto = true; v.ligado = true; if (eraVia) return novoVia(); const n = novo(sorteia(.82), 0, 1e4, 0); n.rota = { v: 7 }; transito.push(n); } }

  const sirenes = [];
  function trafegar(dt, J) {
    sirenes.length = 0; for (const o of lista) if (o.guiado && o.sirene && Math.hypot(o.vx, o.vz) > 6) sirenes.push(o);
    const dj = distVia(J.x, J.z), sj = dj > -130 ? posVia(J.x, J.z) : 0;
    for (const v of transito) {
      if (v.rota.via) { andarVia(v, dt, J, dj, sj); continue; }
      const r = v.rota; if (r.cx === undefined || Math.hypot(v.x - J.x, v.z - J.z) > 155) sortearRota(v, J, r.cx === undefined); if (r.cx === undefined) continue;
      const p = volta(r.cx, r.cz, m, 4.5, r.s, -1), fx = Math.sin(p.a), fz = Math.cos(p.a); let alvo = v.morreu ? 0 : v.furado ? 4 : 9; const ve = (x, z, l) => { const dx = x - p.x, dz = z - p.z, f = dx * fx + dz * fz; if (f > 0 && f < 6 + r.v * .7 && Math.abs(dx * fz - dz * fx) < l) alvo = 0; };
      ve(J.x, J.z, 1.9); for (const o of lista) if ((o.solto || o.rota || o.guiado) && o !== v && Math.abs(o.x - p.x) < 16 && Math.abs(o.z - p.z) < 16) ve(o.x, o.z, 2);
      if (r.preso) alvo = 0; if (sirenes.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 26)) alvo = 0; if (r.susto > 0) { r.susto -= dt; if (alvo > 0 && !v.furado) alvo = 16; } // abre passagem para sirene; foge de tiro
      r.v += Math.max(-20 * dt, Math.min(4 * dt, alvo - r.v)); r.v = Math.max(0, r.v); r.s += r.v * dt; let g = p.a - v.a; g = Math.atan2(Math.sin(g), Math.cos(g)); v.dir = THREE.MathUtils.clamp(g * 6, -.5, .5); v.x = p.x; v.z = p.z; v.y = 0; v.a = p.a; v.gira += r.v * dt / .33; caixa(v);
    }
  }

  // Batidas: cada veículo é uma fila de 3 círculos
  let batida = 0;
  function bater(v, px, pz, o, nx, nz, fundo, ov) {
    v.x += nx * fundo; v.z += nz * fundo; const vn = (v.vx - (ov?.vx || 0)) * nx + (v.vz - (ov?.vz || 0)) * nz; if (vn >= 0) return; const J = -vn * (ov ? .65 : 1.25);
    v.vx += nx * J; v.vz += nz * J; const rx = px - v.x, rz = pz - v.z; v.w += THREE.MathUtils.clamp((nx * rz - nz * rx) * -vn * .1, -1.6, 1.6); if (ov) { ov.vx -= nx * J; ov.vz -= nz * J; ov.w += (R() - .5) * -vn * .15; } batida = Math.max(batida, -vn); if (-vn > 3.5) { estragar(v, nx, nz, -vn, px, pz); if (ov) estragar(ov, -nx, -nz, -vn, px, pz); }
  }
  // Estrago: fica no lado que bateu, solta peças e, se for demais, o motor morre
  function estragar(v, nx, nz, vn, px, pz) {
    if (v.tipo === 'moto') vn *= .6; const s = Math.sin(v.a), c = Math.cos(v.a), f = -(nx * s + nz * c), l = -(nx * c - nz * s), q = Math.min(1, (vn - 3) / 21) * (v.tipo === 'viatura' ? .6 : 1), D = v.dano; D[0] = Math.min(1, D[0] + q * Math.max(0, f)); D[1] = Math.min(1, D[1] + q * Math.max(0, -f)); D[2] = Math.min(1, D[2] + q * .8 * Math.max(0, l)); D[3] = Math.min(1, D[3] + q * .8 * Math.max(0, -l));
    v.total = Math.min(3, (v.total || 0) + q); if (tempo - (v.bateuT ?? -9) < .25) return; v.bateuT = tempo; const n = Math.min(12, Math.floor(q * 14)), y = v.y + .5; for (let i = 0; i < n * 2; i++) solta(px, y + R() * .5, pz, v.vx * .3 + nx * 3 * R() + (R() - .5) * 6, 1.5 + R() * 4, v.vz * .3 + nz * 3 * R() + (R() - .5) * 6, 10, .9, i % 2 ? [.8, .92, 1, .9] : [1, .75, .35, .95], 7, 0);
    for (let i = 0; i < n; i++) peca(px, y + R() * .4, pz, v.vx * .45 + nx * 2 + (R() - .5) * 5, 2 + R() * 4 * (q + .3), v.vz * .45 + nz * 2 + (R() - .5) * 5, .08 + R() * .3, .02 + R() * .05, .08 + R() * .22, i % 3 ? v.cor : preta); if (q > .22 && v.tipo !== 'moto') { const lados = Math.abs(f) > Math.abs(l) ? [f > 0 ? 1 : 2] : l > 0 ? [3, 4] : [5, 6]; for (const k of lados) k === 1 && q < .6 ? trincar(v, k) : estourar(v, k); } const fr = Math.abs(f) > Math.abs(l), lado = f > 0 ? 1 : -1, k = f > 0 ? 'choqueF' : 'choqueT';
    if (fr && q > .3 && !v[k]) { v[k] = true; peca(v.x + s * lado * 2.2, v.y + .5, v.z + c * lado * 2.2, v.vx * .5 + nx * 2, 2.6, v.vz * .5 + nz * 2, 1.65, .16, .1, v.cor, v.a); } if (f > .5 && D[0] > .75 && !v.capo) { v.capo = true; peca(v.x + s * 1.5, v.y + 1, v.z + c * 1.5, v.vx * .4, 5.5, v.vz * .4, 1.35, .04, 1, v.cor, v.a); } if (v.total > 1.9 && !v.morreu && v.tipo !== 'viatura') { v.morreu = true; v.alarme = 0; }
  }
  // ---- Tiro no carro. mira() diz onde a bala entra; atingir() faz o estrago
  const oB = new THREE.Object3D(), mI = new THREE.Matrix4(), lo = new THREE.Vector3(), ld = new THREE.Vector3(), lp = new THREE.Vector3(); oB.rotation.order = 'YXZ';
  const geoDe = v => { const t = v.tipo !== 'moto' && molde[v.tipo + 'F'] && v.longe < C.qualidade.carroFino ? v.tipo + 'F' : v.tipo; return meshes[t]; };
  function corpo(v) { const [a, i, r] = inclina(v); oB.position.set(v.x, v.y + (v.sob || 0) + a, v.z); oB.rotation.set(v.incl + i, v.a, v.tipo === 'moto' && !v.ligado && !v.rota ? .16 : v.rola + r); oB.updateMatrix(); return oB.matrix; }
  function mira(v, o, d, max) {
    const M0 = corpo(v); mI.copy(M0).invert(); lo.copy(o).applyMatrix4(mI); ld.copy(d).transformDirection(mI); let h = null;
    molde[v.tipo].rodas.forEach(([x, y, z], i) => { if (Math.abs(ld.x) < .02) return; const s = Math.sign(-ld.x), face = x + (v.tipo === 'moto' ? .08 : .13) * s, t = (face - lo.x) / ld.x; if (t < 0 || t >= (h?.t ?? max) || s * x < 0) return; const dy = lo.y + ld.y * t - y, dz = lo.z + ld.z * t - z; if (dy * dy + dz * dz < .33 * .33) h = { t, n: new THREE.Vector3(s, 0, 0), pneu: i + 1, vidro: 0 }; });
    const T = geoDe(v); for (const g of [T.a.geometry, T.b.geometry]) { const k = cortar(g, lo, ld, h?.t ?? max, v); if (k) h = k; } if (!h) return null; h.p = lo.clone().addScaledVector(ld, h.t); h.d = ld.clone(); h.n.transformDirection(M0); return h;
  }
  const noMundo = (v, p) => lp.set(p[0], p[1], p[2]).applyMatrix4(corpo(v));
  function chover(v, k, n) { const c = geoDe(v).b.geometry.userData.meioVidro[k]; if (!c) return; for (let i = 0; i < n; i++) { const lado = k > 2, p = noMundo(v, [c[0] + (lado ? 0 : R() - .5) * 1.1, c[1] + (R() - .5) * .3, c[2] + (R() - .5) * (lado ? .8 : .4)]); frota.cacos?.(p.x, p.y, p.z, v.vx * .6 + (R() - .5) * 2, R() * 1.6, v.vz * .6 + (R() - .5) * 2, .014 + R() * .022, 1); } }
  function estourar(v, k) { if (!quebrarVidro(v, k)) return; chover(v, k, k > 2 ? 16 : 26); frota.som?.vidro(); }
  function trincar(v, k) { const c = geoDe(v).b.geometry.userData.meioVidro[k]; if (!c) return; marcar(v, lp.set(c[0] + (R() - .5) * .8, c[1] + (R() - .5) * .2, c[2]), .55); if (++v.marca.dano[k] > 5) estourar(v, k); }
  function furar(v, i) { if (v.pneus[i]) return; v.pneus[i] = 1; v.furado = true; const [x, , z] = molde[v.tipo].rodas[i], p = noMundo(v, [x, .2, z]); for (let k = 0; k < 8; k++) solta(p.x, p.y, p.z, (R() - .5) * 3, R() * 1.5, (R() - .5) * 3, -.1, .8, [.7, .68, .64, .3], 24, 200); frota.som?.murcha?.(); }
  function atingir(v, h, forca = 1) {
    if (h.pneu) return furar(v, h.pneu - 1); if (h.vidro) { const k = h.vidro, D = (v.marca?.dano[k] || 0) + forca; marcar(v, h.p, .2 + R() * .16 + Math.min(.2, D * .04)); v.marca.dano[k] = D; if (D >= (k === 1 ? 6 : k === 2 ? 1.6 : .9)) estourar(v, k); else { const c = h.p; for (let i = 0; i < 4; i++) { const p = noMundo(v, [c.x, c.y, c.z]); frota.cacos?.(p.x, p.y, p.z, h.n.x * 1.5 + R() - .5, 1 + R(), h.n.z * 1.5 + R() - .5, .01 + R() * .01, 1); } } return; }
    marcar(v, h.p, -(.012 + forca * .005)); if (h.p.z > (v.tipo === 'moto' ? -.4 : .85) && v.tipo !== 'viatura' || h.p.z > 1) { v.tiros += forca; v.total = Math.min(3, (v.total || 0) + .07 * forca); if (v.tiros > 14 && !v.morreu && v.tipo !== 'viatura') { v.morreu = true; v.alarme = 0; } } // motor: solta fumaça e depois para
  }
  // Cada pneu murcho baixa aquele canto do carro uns 9 cm
  function inclina(v) { const m = v.murcho; if (v.tipo === 'moto') return [-(m[0] + m[1]) * .03, (m[0] - m[1]) * .03, 0]; return [-(m[0] + m[1] + m[2] + m[3]) * .025, (m[0] + m[1] - m[2] - m[3]) * .021, (m[1] + m[3] - m[0] - m[2]) * .034]; }

  // Peças soltas que pulam e ficam na rua
  const NPE = 90, pecas = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .4, metalness: .3 }), NPE, 1), pe = [...Array(NPE)].map(() => ({ t: 99, p: new THREE.Vector3(0, -50, 0), v: new THREE.Vector3(), r: new THREE.Euler(), g: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), h: 0 })), preta = new THREE.Color(0x17181a), pq = new THREE.Quaternion(), pm = new THREE.Matrix4(); let pk = 0; pecas.setColorAt(0, preta); for (let i = 0; i < NPE; i++) pecas.setMatrixAt(i, pm.makeScale(0, 0, 0)); pecas.count = NPE;
  function peca(x, y, z, vx, vy, vz, w, h, d, cor, a = R() * 6) { const q = pe[pk]; q.t = 0; q.p.set(x, y, z); q.v.set(vx, vy, vz); q.r.set(0, a, 0); q.g.set(R() * 12 - 6, R() * 8 - 4, R() * 12 - 6); q.s.set(w, h, d); q.h = h; pecas.setColorAt(pk, cor); pecas.instanceColor.needsUpdate = true; pk = (pk + 1) % NPE; }
  function moverPecas(dt) { let mudou = false; pe.forEach((q, i) => { if (q.t > 40) return; q.t += dt; mudou = true; const c = chaoEm(q.p.x, q.p.z) + q.h / 2 + .01; if (q.v.lengthSq() > .02 || q.p.y > c + .02) { q.v.y -= 11 * dt; q.p.addScaledVector(q.v, dt); q.r.x += q.g.x * dt; q.r.y += q.g.y * dt; q.r.z += q.g.z * dt; if (q.p.y < c) { q.p.y = c; q.v.y *= -.32; q.v.x *= .6; q.v.z *= .6; q.g.multiplyScalar(.5); if (Math.abs(q.v.y) < .7) { q.v.y = 0; q.r.x = Math.round(q.r.x / Math.PI) * Math.PI; q.r.z = Math.round(q.r.z / Math.PI) * Math.PI; } } } if (q.t > 40) pm.makeScale(0, 0, 0); else pm.compose(q.p, pq.setFromEuler(q.r), q.s); pecas.setMatrixAt(i, pm); }); if (mudou) pecas.instanceMatrix.needsUpdate = true; }
  function colidir(v) {
    for (const k of [1, -1, 0]) {
      const o = k * v.t.c, px = v.x + Math.sin(v.a) * o, pz = v.z + Math.cos(v.a) * o, r = v.t.r;
      for (const b of perto(px, pz)) { if (b.y < v.y + .3) continue; if (b.quebra && Math.hypot(v.vx, v.vz) > 6) { const dx = Math.max(b.x0 - px, 0, px - b.x1), dz = Math.max(b.z0 - pz, 0, pz - b.z1); if (dx * dx + dz * dz < (r + .15) ** 2) { const vv = Math.hypot(v.vx, v.vz); if (frota.derruba?.(b.quebra, px, pz, v.vx, v.vz)) { v.vx *= .82; v.vz *= .82; batida = Math.max(batida, Math.min(8, vv * .35)); estragar(v, -v.vx / vv, -v.vz / vv, Math.min(12, vv * .5), px, pz); } } continue; } if (b.caixote && Math.hypot(v.vx, v.vz) > 5) { const dx = Math.max(b.x0 - px, 0, px - b.x1), dz = Math.max(b.z0 - pz, 0, pz - b.z1); if (dx * dx + dz * dz < r * r) { frota.quebraCaixa?.(b.caixote, v.vx, v.vz); v.vx *= .95; v.vz *= .95; } continue; } const qx = Math.max(b.x0, Math.min(px, b.x1)), qz = Math.max(b.z0, Math.min(pz, b.z1)), dx = px - qx, dz = pz - qz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue; if (d2 > 1e-7) { const d = Math.sqrt(d2); bater(v, px, pz, o, dx / d, dz / d, r - d); } else { const l = [px - b.x0, b.x1 - px, pz - b.z0, b.z1 - pz], i = l.indexOf(Math.min(...l)); bater(v, px, pz, o, [-1, 1, 0, 0][i], [0, 0, -1, 1][i], l[i] + r); } return; }
      for (const u of lista) { if (u === v || Math.abs(u.x - v.x) > 6 || Math.abs(u.z - v.z) > 6) continue; for (const q of [1, -1, 0]) { const ux = u.x + Math.sin(u.a) * q * u.t.c, uz = u.z + Math.cos(u.a) * q * u.t.c, dx = px - ux, dz = pz - uz, d = Math.hypot(dx, dz), s = r + u.t.r; if (d < s && d > 1e-4) { if (u.rota) { if (v.guiado) { bater(v, px, pz, o, dx / d, dz / d, s - d); u.rota.v = 0; continue; } if (Math.hypot(v.vx, v.vz) < 1.5) { v.x += dx / d * (s - d); v.z += dz / d * (s - d); continue; } soltar(u); } u.solto = true; bater(v, px, pz, o, dx / d, dz / d, (s - d) * .6, u); u.x -= dx / d * (s - d) * .4; u.z -= dz / d * (s - d) * .4; } } }
    }
    for (const k of [1, -1, 0]) { const o = k * v.t.c, px = v.x + Math.sin(v.a) * o, pz = v.z + Math.cos(v.a) * o, m = mureta(px, pz, v.t.r); if (m) { bater(v, px, pz, o, m.nx, m.nz, m.fundo); break; } }
  }

  // Direção: e = {gas, freio, mao, x}
  function dirigir(v, e, dt) {
    const t = v.t, sub = 3, h = dt / sub; batida = 0; const alt = chaoEm(v.x, v.z), solo = v.solo = alt < -.05 ? 'terra' : alt < .1 && pocaEm(v.x, v.z) ? 'poca' : 'asfalto', terra = solo === 'terra'; let pega = terra ? .55 : solo === 'poca' ? .72 : 1; pega *= v.furado ? .62 : 1; const seco = v.tanque <= 0 || v.morreu, forca = 1 - Math.min(.55, (v.dano[0] * .35 + (v.total || 0) * .16)), antes = v.x, v0 = Math.hypot(v.vx, v.vz);
    for (let i = 0; i < sub; i++) {
      let fx = Math.sin(v.a), fz = Math.cos(v.a), vf = v.vx * fx + v.vz * fz, vl = v.vx * -fz + v.vz * fx; const av = Math.abs(vf);
      if (e.gas && !seco) vf += (vf < 0 ? 14 : t.acel * forca * Math.pow(Math.max(0, 1 - vf / (t.max * (.55 + forca * .45))), .75) * (e.mao ? .55 : 1)) * h; if (e.freio) vf = vf > .4 ? vf - 15 * h : seco ? vf : Math.max(-8, vf - 5 * h);
      if (e.mao) vf -= Math.sign(vf) * Math.min(av, 4.2 * h); if (!e.gas && !e.freio) vf -= Math.sign(vf) * Math.min(av, (.9 + av * .035) * h);
      if (v.furado && av > 17) vf -= Math.sign(vf) * 9 * h; // pneu furado: não passa de uns 60 km/h
      if (terra) vf -= vf * av * .009 * h; // grama e terra seguram o carro
      v.dir += ((e.x + (v.dano[2] - v.dano[3] + (v.murcho[0] + v.murcho[2] - v.murcho[1] - v.murcho[3]) * .5) * -.09 * Math.min(1, av / 8)) * t.giro / (1 + av * .055) - v.dir) * (1 - Math.exp(-9 * h));
      v.drift += ((e.mao && av > 5 && v.tipo !== 'moto' ? 1 : e.mao && av > 5 ? .45 : 0) - v.drift) * (1 - Math.exp(-(e.mao ? 9 : 1.9) * h)); // solta aos poucos: dá para segurar o drift
      let giro = vf * Math.tan(v.dir) / t.eixo; const lim = t.aderencia * pega / Math.max(av, 3) * (1 + v.drift * .9), desliza = Math.atan2(vl, Math.max(av, 1)); giro = THREE.MathUtils.clamp(giro * (1 + v.drift * .7), -lim, lim);
      if (giro * desliza < 0) giro *= 1 - THREE.MathUtils.clamp((Math.abs(desliza) - .45) / .4, 0, 1); // segura o ângulo: derrapa sem rodar
      v.a -= (giro + v.w) * h; v.w *= Math.exp(-3.2 * h); v.taxa = giro;
      // a lateral escorrega: com aderência some rápido, no drift continua deslizando
      const s = Math.exp(-THREE.MathUtils.lerp(terra ? 2.8 : solo === 'poca' ? 5 : 11, 1.15, v.drift) * h), nx = fx * vf - fz * vl * s, nz = fz * vf + fx * vl * s; v.vx = nx; v.vz = nz; if (v.drift > .25 && e.gas && !seco) { const g = t.acel * .3 * v.drift * h; v.vx += Math.sin(v.a) * g; v.vz += Math.cos(v.a) * g; } const tot = Math.hypot(v.vx, v.vz); if (tot > t.max) { v.vx *= t.max / tot; v.vz *= t.max / tot; }
      v.x += v.vx * h; v.z += v.vz * h; colidir(v);
    }
    const fx = Math.sin(v.a), fz = Math.cos(v.a), vf = v.vx * fx + v.vz * fz; v.lat = Math.abs(v.vx * -fz + v.vz * fx); v.vel = vf; const y0 = v.y; v.y += (chaoEm(v.x, v.z) - v.y) * (1 - Math.exp(-16 * dt)); v.gira += (e.mao ? 0 : vf) * dt / .33;
    // Suspensão: molas de verdade. A frente mergulha na freada, o corpo deita na curva e balança na terra.
    const ac = (Math.hypot(v.vx, v.vz) - v0) / dt, lat = v.taxa * vf, ve = Math.hypot(v.vx, v.vz), mo = v.tipo === 'moto', tr = terra ? Math.min(1, ve / 14) : Math.min(.12, ve / 300), n1 = ruido(v.x * .5, v.z * .5) - .5, n2 = ruido(v.x * .6 + 60, v.z * .6) - .5, n3 = ruido(v.x * .45, v.z * .45 + 90) - .5;
    const mola = (k, alvo, f, a) => { const q = k + 'V'; v[q] = (v[q] || 0) + ((alvo - (v[k] || 0)) * f - (v[q] || 0) * a) * dt; v[k] = (v[k] || 0) + v[q] * dt; };
    mola('sob', n1 * .16 * tr, 150, 9); v.sobV += (y0 - v.y) * 2.2; v.sob = THREE.MathUtils.clamp(v.sob, -.09, .12); mola('incl', THREE.MathUtils.clamp(-ac * .0062, -.055, .075) + n2 * .09 * tr, 95, 9);
    if (mo) v.rola += (THREE.MathUtils.clamp(Math.atan(lat / 9.8), -.75, .75) - v.rola) * (1 - Math.exp(-7 * dt)); else mola('rola', THREE.MathUtils.clamp(-lat * .009, -.1, .1) + n3 * .1 * tr, 80, 8);
    if (!seco) v.tanque = Math.max(0, v.tanque - t.gasto * (e.gas ? 1 : .15) * dt * (.6 + Math.abs(vf) / t.max)); caixa(v);
    v.canta = Math.abs(vf) > 3 && (v.lat > 2.2 || e.mao && Math.abs(vf) > 6) ? Math.min(1, v.lat / 7 + .25) : e.freio && vf > 12 ? .3 : 0;
    if (terra) v.sujo = Math.min(1, (v.sujo || 0) + ve * dt / 420); else if (solo === 'poca') v.sujo = Math.min(1, (v.sujo || 0) + ve * dt / 3000);
    if (v.canta > .2 || terra && ve > 1.5) { for (const [x, , z, f] of molde[v.tipo].rodas) if (!f) rastro(v, x, z, x >= 0 ? 0 : 1, !terra); } else v.corte = null;
    if (ve > 4 && solo !== 'asfalto') for (const [x, , z, f] of molde[v.tipo].rodas) espirra(v, x, z, f, terra, ve, dt);
    return batida;
  }

  // Marcas de pneu e fumaça
  const NM = 700, mp = new Float32Array(NM * 12), mg = new THREE.BufferGeometry(), mi = []; for (let i = 0; i < NM; i++) mi.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); mg.setIndex(mi); const marcas = new THREE.Mesh(mg, new THREE.MeshBasicMaterial({ color: 0x0c0a09, transparent: true, opacity: .5, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4 })); marcas.frustumCulled = false; cena.add(marcas); let mk = 0;
  const NF = 150, fp = new Float32Array(NF * 3).fill(-99), fa = new Float32Array(NF).fill(1), fc = new Float32Array(NF * 4), ft = new Float32Array(NF * 2), fv = [...Array(NF)].map(() => ({ t: 9, vx: 0, vy: 0, vz: 0, g: 0, d: 1 })), fg = new THREE.BufferGeometry(); for (const [n, a, q] of [['position', fp, 3], ['idade', fa, 1], ['cor', fc, 4], ['tam', ft, 2]]) fg.setAttribute(n, new THREE.BufferAttribute(a, q)); let fk = 0;
  const fm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { px: { value: 1 }, noite: clima.noite }, vertexShader: 'attribute float idade; attribute vec4 cor; attribute vec2 tam; uniform float px; varying float i; varying vec4 c; void main(){ i = idade; c = cor; vec4 m = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = min(400., px * (tam.x + tam.y * idade) / max(-m.z, 1.)); }', fragmentShader: 'varying float i; varying vec4 c; uniform float noite; void main(){ float d = length(gl_PointCoord - .5); gl_FragColor = vec4(c.rgb * (1. - noite * .62), smoothstep(.5, c.a > .7 ? .3 : .05, d) * (1. - i) * c.a); }' }); const fumaca = new THREE.Points(fg, fm); fumaca.frustumCulled = false; cena.add(fumaca);
  function solta(x, y, z, vx, vy, vz, g, d, cor, a, b) { fp.set([x, y, z], fk * 3); fc.set(cor, fk * 4); ft.set([a, b], fk * 2); Object.assign(fv[fk], { t: 0, vx, vy, vz, g, d }); fk = (fk + 1) % NF; }
  // Cada roda joga terra (poeira e torrões) ou água
  function espirra(v, lx, lz, frente, terra, ve, dt) {
    if (R() > dt * Math.min(34, ve * 1.5) * (frente ? .45 : 1)) return; const s = Math.sin(v.a), c = Math.cos(v.a), x = v.x + c * lx + s * lz, z = v.z - s * lx + c * lz, y = chaoEm(x, z) + .1, l = Math.sign(lx) * (.6 + R() * 1.6), k = Math.min(1, ve / 22), r = () => R() - .5;
    if (!terra) { for (let i = 0; i < 2; i++) solta(x + r() * .2, y, z + r() * .2, v.vx * .45 + c * l * 1.6 + r(), 1.6 + R() * 3 * k, v.vz * .45 - s * l * 1.6 + r(), 9, .55, [.86, .78, .74, .42], 26, 70); return; }
    solta(x, y + .1, z, v.vx * .22 + c * l * .5 + r(), .7 + R() * .8, v.vz * .22 - s * l * .5 + r(), -.1, 1.5, [.5, .35, .23, .1 + .14 * k], 90, 620); if (!frente) solta(x, y, z, v.vx * .3 + c * l + r() * 2, 1.6 + R() * 3.4 * k, v.vz * .3 - s * l + r() * 2, 11, .7, [.13, .08, .045, .95], 13 + R() * 16, 0);
  }
  function rastro(v, lx, lz, k, fuma) {
    const corte = v.corte ??= [null, null], s = Math.sin(v.a), c = Math.cos(v.a), x = v.x + c * lx + s * lz, z = v.z - s * lx + c * lz, y = chaoEm(x, z) + .022, w = v.tipo === 'moto' ? .06 : .11, e = [x - c * w, y, z + s * w, x + c * w, y, z - s * w];
    if (corte[k] && Math.hypot(corte[k][0] - e[0], corte[k][2] - e[2]) < 3) { mp.set(corte[k], mk * 12); mp.set(e, mk * 12 + 6); mk = (mk + 1) % NM; mg.attributes.position.needsUpdate = true; } corte[k] = e;
    if (v.freando !== undefined && Math.abs(v.vel) < 14 && R() < .16) { const S = Math.sin(v.a), K = Math.cos(v.a), q = R() < .5 ? .5 : -.5; solta(v.x - S * 2.2 + K * q, v.y + .36, v.z - K * 2.2 - S * q, v.vx * .4 - S * .9, .35, v.vz * .4 - K * .9, -.2, 1.1, [.72, .7, .7, .09], 40, 260); } // escapamento
    if (fuma && R() < v.canta * .6) solta(x, y + .25, z, v.vx * .18 + (R() - .5), .7, v.vz * .18 + (R() - .5), 0, 1.4, [.82, .7, .6, .16], 110, 520);
  }

  const o = new THREE.Object3D(), M = new THREE.Matrix4(), rm = new THREE.Matrix4(), q = new THREE.Object3D(), k = new THREE.Color(); o.rotation.order = q.rotation.order = 'YXZ';
  const ordem = [];
  function desenhar(J, dt, px, atual) {
    fm.uniforms.px.value = px; for (let i = 0; i < NF; i++) { const f = fv[i]; if (f.t > f.d) { fa[i] = 1; continue; } f.t += dt; fa[i] = Math.min(1, f.t / f.d); f.vy -= f.g * dt; fp[i * 3] += f.vx * dt; fp[i * 3 + 1] += f.vy * dt; fp[i * 3 + 2] += f.vz * dt; } for (const n in fg.attributes) fg.attributes[n].needsUpdate = true;
    const n = { sedan: 0, picape: 0, esportivo: 0, moto: 0, sedanF: 0, esportivoF: 0, viatura: 0, viaturaF: 0 }; const nd = { sedan: 0, esportivo: 0, viatura: 0, picape: 0 }; let ng = 0, nv = 0; let nr = 0, nc = 0, nf = 0, nb = 0;
    // de perto para longe: se passar do limite, quem some é o carro distante
    for (const v of lista) v.longe = v === atual ? -1 : Math.abs(v.x - J.x) + Math.abs(v.z - J.z); if (ordem.length !== lista.length) { ordem.length = 0; ordem.push(...lista); } ordem.sort((a, b) => a.longe - b.longe); moverPecas(dt);
    for (const v of ordem) {
      if (v !== atual && !v.rota && !v.guiado && (v.vx || v.vz)) { v.x += v.vx * dt; v.z += v.vz * dt; v.a -= v.w * dt; v.w *= Math.exp(-3 * dt); if (v.embalo > 0) v.embalo -= dt; const fr = Math.exp((v.embalo > 0 ? -.3 : -2.6) * dt); v.vx *= fr; v.vz *= fr; v.gira += Math.hypot(v.vx, v.vz) * dt / .33; if (Math.hypot(v.vx, v.vz) < .08) v.vx = v.vz = 0; colidir(v); v.y = chaoEm(v.x, v.z); caixa(v); }
      if (Math.abs(v.x - J.x) > VER || Math.abs(v.z - J.z) > VER || nc >= MAX) continue; const perto2 = v.tipo !== 'moto' && v.tipo !== 'picape' && Math.hypot(v.x - J.x, v.z - J.z) < C.qualidade.carroFino, molda = perto2 ? v.tipo + 'F' : v.tipo;
      const D = v.dano; if ((v.total > 1 || D[0] > .6) && v.longe < 70 && R() < dt * (v.morreu ? 16 : 7)) { const s = Math.sin(v.a), c = Math.cos(v.a), e = v.morreu ? .13 : .5; solta(v.x + s * 1.5 + (R() - .5) * .8, v.y + .95, v.z + c * 1.5 + (R() - .5) * .8, v.vx * .5 + .3, 1.3, v.vz * .5, -.5, 1.8, [e, e, e, v.morreu ? .4 : .2], 50, 420); }
      if (v.alarme > 0) v.alarme -= dt; const pisca = v.alarme > 0 && v.alarme * 3 % 1 > .5;
      if (v === atual && frota.dentro) { if (nb < 24) { o.position.set(v.x, v.y, v.z); o.rotation.set(0, v.a, 0); o.updateMatrix(); farol.setMatrixAt(nf++, o.matrix); } continue; }
      const i = n[molda]++, T = meshes[molda], ligado = v.rota || v === atual || v.guiado && v.ligado, mo = v.tipo === 'moto'; for (let j = 0; j < 4; j++) if (v.pneus[j] !== v.murcho[j]) v.murcho[j] += Math.sign(v.pneus[j] - v.murcho[j]) * Math.min(dt * 2.2, Math.abs(v.pneus[j] - v.murcho[j])); const [iy, ix, iz] = inclina(v); o.position.set(v.x, v.y + (v.sob || 0) + iy, v.z); T.a.geometry.attributes.marca.array[i] = T.b.geometry.attributes.marca.array[i] = v.marca?.r || 0; T.a.geometry.attributes.sujo.array[i] = T.b.geometry.attributes.sujo.array[i] = v.sujo || 0; o.rotation.set(v.incl + ix, v.a, mo && !ligado ? .16 : v.rola + iz); o.updateMatrix(); if (v.marca?.quebrado && nd[v.tipo] < 20) dentroV[v.tipo]?.setMatrixAt(nd[v.tipo]++, o.matrix); for (const m of [T.a, T.b, T.l]) m.geometry.attributes.amassa.array.set(D, i * 4); T.a.setMatrixAt(i, o.matrix); T.b.setMatrixAt(i, o.matrix); T.l.setMatrixAt(i, o.matrix); T.a.setColorAt(i, v.cor); T.l.setColorAt(i, k.setScalar(pisca ? 7 : ligado ? (v === atual && v.freando ? 8 : 4.5) * (D[0] + D[1] > .9 ? .25 : 1) : .5));
      let ir = 0; for (const [x, y, z, f] of molde[v.tipo].rodas) { const mu = v.murcho[ir++]; q.position.set(x, y - mu * .062, z); q.rotation.set(v.gira, f ? -v.dir : 0, 0); q.scale.set(molde[v.tipo].larg * (1 + mu * .16), molde[v.tipo].raio, molde[v.tipo].raio); q.updateMatrix(); if (mo) rm.multiplyMatrices(o.matrix, q.matrix); else { M.makeRotationY(v.a).setPosition(v.x, v.y, v.z); rm.multiplyMatrices(M, q.matrix); } rodas.geometry.attributes.sujo.array[nr] = (v.sujo || 0) * .6; rodas.setMatrixAt(nr++, rm); }
      if (v.tipo === 'viatura') for (const q of [-1, 1]) { const on = v.sirene && (tempo * 3.2 + (q > 0 ? .5 : 0)) % 1 < .5; M.makeTranslation(q * .29, 1.53, -.35); giro.setMatrixAt(ng, rm.multiplyMatrices(o.matrix, M)); giro.setColorAt(ng++, q > 0 ? k.setRGB(on ? 9 : .25, on ? .5 : .02, on ? .4 : .02) : k.setRGB(on ? .5 : .02, on ? 1.4 : .04, on ? 11 : .3)); }
      const [w, l] = v.t.meio; M.makeRotationY(v.a).setPosition(v.x, v.y + .035, v.z); rm.makeScale(w * 2.7, 1, l * 2.35); chao.setMatrixAt(nc++, M.multiply(rm)); if (ligado && !mo && nb < 24 && Math.abs(v.x - J.x) + Math.abs(v.z - J.z) < 95) facho.setMatrixAt(nb++, o.matrix); if (ligado && nf < 30) { farol.setMatrixAt(nf, rm.makeRotationY(v.a).setPosition(v.x, v.y, v.z)); if (nv < 30) { verm.setMatrixAt(nv, rm); const b = (v === atual || v.guiado) && v.freando || v.rota && v.rota.v < 2; verm.setColorAt(nv++, k.setRGB(1, .06, .03).multiplyScalar((.1 + clima.noite.value * .5) * (b ? 1.6 : .55))); } nf++; }
    }
    for (const t in meshes) for (const x of Object.values(meshes[t])) { x.count = n[t]; x.instanceMatrix.needsUpdate = true; if (x.geometry.attributes.sujo) x.geometry.attributes.sujo.needsUpdate = x.geometry.attributes.marca.needsUpdate = true; x.geometry.attributes.amassa.needsUpdate = true; if (x.instanceColor) x.instanceColor.needsUpdate = true; }
    for (const t in dentroV) { dentroV[t].count = nd[t]; dentroV[t].instanceMatrix.needsUpdate = true; }
    giro.count = ng; giro.instanceMatrix.needsUpdate = true; if (giro.instanceColor) giro.instanceColor.needsUpdate = true; tempo += dt;
    verm.count = nv; verm.instanceMatrix.needsUpdate = true; if (verm.instanceColor) verm.instanceColor.needsUpdate = true; farol.material.opacity = .16 + clima.noite.value * .5; facho.material.uniforms.f.value = .35 + clima.noite.value * .8;
    rodas.count = nr; chao.count = nc; farol.count = nf; facho.count = nb; rodas.geometry.attributes.sujo.needsUpdate = true; for (const x of [rodas, chao, farol, facho]) x.instanceMatrix.needsUpdate = true;
  }
  // Fininho: passar raspando em alta velocidade rende dinheiro
  function fininho(v, t) { if (Math.hypot(v.vx, v.vz) < 19) return 0; for (const o of lista) { if (o === v || Math.abs(o.x - v.x) > 7 || Math.abs(o.z - v.z) > 7 || !(o.rota || o.solto)) continue; const dx = o.x - v.x, dz = o.z - v.z, f = Math.abs(dx * Math.sin(v.a) + dz * Math.cos(v.a)), l = Math.abs(dx * Math.cos(v.a) - dz * Math.sin(v.a)) - v.t.meio[0] - o.t.meio[0]; if (f < 1.6 && l > 0 && l < 1.1 && !(t - o.raspou < 4)) { o.raspou = t; return Math.max(.01, l); } } return 0; }
  // Viaturas: ficam guardadas fora do mapa até a central mandar
  function criarViatura(tatica) { const v = novo('viatura', 0, 1e4, 0); v.guiado = true; v.tatica = tatica; v.cor.set(tatica ? 0x1b1d21 : 0xdfe2e6); v.corNome = tatica ? 'preto' : 'branco'; v.tanque = 60; return v; }
  const por = (v, x, z, a) => { Object.assign(v, { x, z, a, y: chaoEm(x, z), vx: 0, vz: 0, w: 0, vel: 0, dir: 0, drift: 0, sob: 0, incl: 0, rola: 0, corte: null }); caixa(v); };
  const frota = { dentro: false, trocarPneus(v) { v.pneus.fill(0); v.furado = false; }, fininho, criarViatura, por, posVia, TIPOS, lista, transito, trafegar, dirigir, desenhar, soltar, solta, mira, atingir, furar, consertar(v) { limparMarcas(v); v.tiros = 0; v.dano = [0, 0, 0, 0]; v.total = 0; v.morreu = v.capo = v.choqueF = v.choqueT = false; }, get tortos() { return lista.filter(v => v.total > 0).length; }, desenhados: () => Object.keys(meshes).reduce((n, t) => n + meshes[t].a.count, 0), ocultar: [chao, farol, verm, facho, marcas, fumaca] }; return frota;
}
