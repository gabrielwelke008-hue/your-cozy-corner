// Monta o bairro. Peças do mesmo material viram uma malha só, para rodar liso no celular.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CONFIG } from './config.js';
import * as T from './texturas.js';
import * as FX from './efeitos.js';
import { criarRodovia, pisoVia, distVia, vao } from './rodovia.js';
import { plantar } from './arvores.js';
import { PLANTAS, PORTA } from './plantas.js';
import { altura, rampa, bairroDe, plana, fixo, RUAS } from './relevo.js';
import { ferramentas, ESTILO, PISO } from './bairros.js';

const P0 = CONFIG.mundo.passo, M = CONFIG.mundo, MEIA = M.quadra / 2, ALT = 0.16;
// Colisões: {x0,x1,z0,z1,y}. As fixas ficam em uma grade, para checar só o que está perto.
const CEL = 24, grade = new Map(), VAZIO = [], chave = (a, b) => a * 1000 + b;
export const moveis = [];
export const perto = (x, z) => grade.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))) || VAZIO;
let piso = null; // altura do prédio que está sendo erguido em uma ladeira; null = cada ponto segue o chão
let semSolido = false; // quadra que virou campo: os prédios sorteados ali não contam
export function solido(x, z, w, d, y) { if (semSolido) return {}; const c = { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y }, m = 8; if (piso !== null) c.piso = piso; for (let a = Math.floor((c.x0 - m) / CEL); a <= Math.floor((c.x1 + m) / CEL); a++) for (let b = Math.floor((c.z0 - m) / CEL); b <= Math.floor((c.z1 + m) / CEL); b++) { const k = chave(a, b); if (!grade.has(k)) grade.set(k, []); grade.get(k).push(c); } return c; }
// Beiradas de agarrar que não são caixas: { x, z, nx, nz (para fora da parede), l (meia largura), y (topo), topo (dá para subir) }
const gradeB = new Map();
export const beiradas = (x, z) => gradeB.get(chave(Math.floor(x / CEL), Math.floor(z / CEL))) || VAZIO;
function beirada(x, z, nx, nz, l, y, topo = false) { if (semSolido) return; const b = { x, z, nx, nz, l, y, topo }; for (let i = Math.floor((x - l - 4) / CEL); i <= Math.floor((x + l + 4) / CEL); i++) for (let j = Math.floor((z - l - 4) / CEL); j <= Math.floor((z + l + 4) / CEL); j++) { const k = chave(i, j); if (!gradeB.has(k)) gradeB.set(k, []); gradeB.get(k).push(b); } }
// Altura da caixa neste ponto: no telhado dos prédios o piso fica abaixo da mureta
export const alturaDe = (b, x, z) => { if (b.v) return alturaCarro(b, x, z); const l = b.laje; return l && x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 ? l.y : b.y; };
// Carro: capô, vidro, teto e porta-malas têm alturas diferentes; fora da lataria não há nada
const PERFIL = { picape: [[-2.45, .7], [-.6, .7], [-.5, 1.62], [-.1, 1.68], [.35, 1.62], [1, 1.03], [1.8, .97], [2.36, .85]], sedan: [[-2.3, .88], [-1.6, .98], [-1.05, 1.36], [0, 1.42], [.4, 1.33], [.95, .92], [1.75, .84], [2.25, .72]], esportivo: [[-2.24, .78], [-1.6, .95], [-.6, 1.26], [-.15, 1.28], [.32, 1.19], [.88, .88], [1.75, .74], [2.2, .6]] };
export function alturaCarro(b, x, z) { const v = b.v, P = PERFIL[v.tipo === 'viatura' ? 'sedan' : v.tipo]; if (!P) return b.y; const s = Math.sin(v.a), c = Math.cos(v.a), dx = x - v.x, dz = z - v.z, l = dx * c - dz * s, f = dx * s + dz * c; if (Math.abs(l) > .97 || f < P[0][0] - .1 || f > P[7][0] + .1) return -9; let i = 0; while (i < 6 && f > P[i + 1][0]) i++; const [z0, y0] = P[i], [z1, y1] = P[i + 1], k = Math.max(0, Math.min(1, (f - z0) / (z1 - z0))); return v.y + y0 + (y1 - y0) * k - Math.max(0, Math.abs(l) - .6) * .25; }
export const chaoEm = (x, z) => { const f = v => Math.abs(v - Math.round(v / M.passo) * M.passo) < MEIA; const L = (M.raioQuadras + .5) * M.passo; return Math.abs(x) < L && Math.abs(z) < L && f(x) && f(z) ? ALT : pisoVia(x, z); };

export function criarMundo(cena, dirSol) {
  const R = T.sorteio(M.semente), entre = (a, b) => a + R() * (b - a), um = l => l[Math.floor(R() * l.length)];
  const lotes = {}, mats = {}, postes = [], brilhos = [];
  const mat = (nome, p) => { mats[nome] = new THREE.MeshStandardMaterial({ roughness: .92, ...p }); };
  mat('asfalto', { map: T.asfalto(), normalMap: T.relevoAsfalto(), normalScale: new THREE.Vector2(.22, .22), envMapIntensity: 1.1 }); FX.molhar(mats.asfalto); mat('calcada', { map: T.calcada(), normalMap: T.relevoCalcada(), roughness: .8 });
  mats.sombra = new THREE.MeshBasicMaterial({ map: T.degrade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 }); mat('grama', { map: T.grama() }); FX.gramado(mats.grama);
  const COR = { laje: new THREE.Color('#98907f') }; mat('laje', {}); mat('guia', { color: 0xc9bca6 });
  mat('branco', { color: 0xe9e1cf, polygonOffset: true, polygonOffsetFactor: -2 }); mat('amarelo', { color: 0xd9a22e, polygonOffset: true, polygonOffsetFactor: -2 });
  mat('quadraEsporte', { color: 0x9c4a33, polygonOffset: true, polygonOffsetFactor: -1 });
  mat('metal', { color: 0x4b4844, metalness: .6, roughness: .5 }); mat('madeira', { color: 0x7d5a3a }); mat('poste', { color: 0x5b4636 });
  mat('lojas2', { map: T.lojas(T.LOJAS2, 2), roughness: .6, emissiveMap: T.lojasAcesas(T.LOJAS2, 2), emissive: 0xffffff, emissiveIntensity: 1.6 }); mat('vermelho', { color: 0xb8281c, roughness: .4 }); mat('metalClaro', { color: 0xb9b6ae }); mat('placas', { map: T.placas(), roughness: .6, emissive: 0xffffff, emissiveMap: T.placas(), emissiveIntensity: .35, side: THREE.DoubleSide }); mat('claro', { color: 0xf0e8d8, roughness: .5 });
  mat('luz', { color: 0xfff0c8, emissive: 0xffc070, emissiveIntensity: 5 }); mat('lojas', { map: T.lojas(), roughness: .6, emissiveMap: T.lojasAcesas(), emissive: 0xffffff, emissiveIntensity: 1.5 });
  ['#b8432f', '#2f6a5c', '#d7a23c', '#334d74'].forEach((c, i) => mat('toldo' + i, { color: c, side: THREE.DoubleSide }));
  // Seis fachadas claras, pintadas com a cor de cada prédio: 0 reboco, 1 tijolo, 2 pedra, 3 moderno, 4 tijolo cru, 5 zinco
  const BASE = ['#efe9dc', '#a65a45', '#cdc3b0', '#f0ece4', '#c07650', '#b4b8b6'];
  BASE.forEach((c, i) => { const f = i ? T.fachadaBairro([, 'tijolo', 'pedra', 'moderno', 'cru', 'galpao'][i]) : T.fachada(c, ''); mat('fach' + i, { map: f.map, roughnessMap: f.rough, roughness: 1, metalness: 0, envMapIntensity: 1.5, normalMap: f.nor, emissiveMap: f.luz, emissive: 0xffffff, emissiveIntensity: 1.7, vertexColors: true }); acender(mats['fach' + i]); });
  mat('par3', { color: '#e6dcc6' }); mat('parX', {}); COR.par3 = new THREE.Color('#e6dcc6'); COR.parX = new THREE.Color(1, 1, 1); mat('verdeV', { color: 0x4d6b2e }); mat('vidroV', { color: 0x4f7484 }); mat('azulAgua', { color: 0x2f6fb0 });
  mat('paralelo', { map: T.paralelo(), normalMap: T.relevoParalelo(), roughness: .85 }); FX.molhar(mats.paralelo); mat('concreto', { map: T.concreto() }); FX.molhar(mats.concreto); mat('cimento', { map: T.cimento() }); mat('portuguesa', { map: T.portuguesa(), roughness: .7 });
  mat('telha', { map: T.telha(), vertexColors: true, side: THREE.DoubleSide, roughness: .85 }); mat('zinco', { vertexColors: true, side: THREE.DoubleSide, roughness: .55, metalness: .3 }); mat('grade', { map: T.grade(), alphaTest: .35, vertexColors: true, side: THREE.DoubleSide, roughness: .7 });
  mats.defeito = new THREE.MeshStandardMaterial({ map: T.defeitos(), roughness: .95 }); mat('placaRua', { map: T.placasRua([...RUAS.x, ...RUAS.z]), side: THREE.DoubleSide, roughness: .5, emissive: 0xffffff, emissiveIntensity: .25 }); mats.placaRua.emissiveMap = mats.placaRua.map;

  { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.strokeStyle = '#c6ccd0'; g.lineWidth = 3.4; for (const [a, b, d, e] of [[0, 0, 64, 64], [64, 0, 0, 64]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; mat('tela', { map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: .75 }); }
  // cada janela sorteia se está acesa
  function acender(m) { m.onBeforeCompile = s => { s.uniforms.noite = FX.clima.noite; s.uniforms.aceso = FX.clima.aceso; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float noite, aceso;').replace('#include <color_fragment>', 'diffuseColor.rgb *= mix(vec3(1.), vColor, step(.5, texture2D(roughnessMap, vRoughnessMapUv).g)); /* a cor pinta a parede, não o vidro */'); s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nvec2 jn = mod(floor(vEmissiveMapUv * 2.), 97.); float jh = fract(sin(dot(jn, vec2(12.9898, 78.233))) * 4375.85); totalEmissiveRadiance *= step(mix(.66, .5, noite), jh) * (.35 + fract(jh * 7.) * .85) * aceso * mix(vec3(1.), vec3(.75, .95, 1.5), step(.86, fract(jh * 13.)));'); }; }
  let setor = 'geral'; const lote = n => lotes[n + '@' + setor] ??= { c: [], p: [], n: [], u: [], i: [] };
  // quadrilátero a,b,c,d (anti-horário visto de frente)
  // Peças lisas viram um material só, com a cor em cada vértice: bem menos pedidos à placa de vídeo
  const JUNTA = {}, BR = new THREE.Color(1, 1, 1); for (const n in mats) { const m = mats[n]; if (/^par[3X]$|^laje$/.test(n)) JUNTA[n] = ['reboco', COR[n]]; else if (/^(branco|amarelo|quadraEsporte)$/.test(n)) JUNTA[n] = ['faixas', m.color]; else if (/^(guia|metal|metalClaro|madeira|poste|toldo\d|vermelho|claro|verdeV|vidroV|azulAgua)$/.test(n)) JUNTA[n] = ['lisos', m.color]; }
  mat('reboco', { map: T.reboco('#e6e6e6'), vertexColors: true }); mat('lisos', { vertexColors: true, side: THREE.DoubleSide, roughness: .75 }); mat('faixas', { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 });
  const tinta = new THREE.Color(1, 1, 1); const nivel = (x, z) => piso = x === undefined ? null : altura(x, z);
  function face(nome, a, b, c, d, u0, v0, u1, v1) {
    const J = JUNTA[nome], tom = J ? J[1] : tinta, L = lote(J ? J[0] : nome), k = L.p.length / 3, n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    for (const q of [a, b, c, d]) { L.p.push(q.x, q.y + (piso ?? altura(q.x, q.z)), q.z); L.n.push(n.x, n.y, n.z); L.c.push(tom.r, tom.g, tom.b); }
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
  // chão: em ladeira é cortado em uma malha alinhada ao mundo, para as peças vizinhas casarem
  const G = P0 / 16, cortes = (a, b) => { const l = [a]; for (let k = Math.ceil(a / G + .01); k * G < b - .01; k++) l.push(k * G); l.push(b); return l; };
  const chao = (nome, x, z, w, d, y, m = 3) => { const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, h = altura(x0, z0); let reto = piso !== null; if (!reto) { reto = true; for (let i = 0; i <= 4 && reto; i++) for (let j = 0; j <= 4; j++) if (Math.abs(altura(x0 + w * i / 4, z0 + d * j / 4) - h) > .004) { reto = false; break; } } if (reto) return chapa(nome, x, z, w, d, y, m);
    const X = cortes(x0, x1), Z = cortes(z0, z1), J = JUNTA[nome], L = lote(J ? J[0] : nome); for (let i = 1; i < X.length; i++) for (let j = 1; j < Z.length; j++) { chapa(nome, (X[i - 1] + X[i]) / 2, (Z[j - 1] + Z[j]) / 2, X[i] - X[i - 1], Z[j] - Z[j - 1], y, m); const k = L.n.length - 12; for (let q = 0; q < 4; q++) { const g = rampa(L.p[k + q * 3], L.p[k + q * 3 + 2]), l = Math.hypot(g[0], 1, g[1]); L.n[k + q * 3] = -g[0] / l; L.n[k + q * 3 + 1] = 1 / l; L.n[k + q * 3 + 2] = -g[1] / l; } } };
  const chapa = (nome, x, z, w, d, y, m = 3) => face(nome, V(x - w / 2, y, z + d / 2), V(x + w / 2, y, z + d / 2), V(x + w / 2, y, z - d / 2), V(x - w / 2, y, z - d / 2), (x - w / 2) / m, -(z + d / 2) / m, (x + w / 2) / m, -(z - d / 2) / m);

  const RB = T.sorteio(77), jardins = []; let bairro = 'praca', quadraPlana = true, ponta = 0;
  const pinta = (i, c) => { tinta.set('#ffffff'); parede.set(c); COR.parX.set(BASE[i]).multiply(parede); }, parede = new THREE.Color();
  const ferr = ferramentas({ V, face: (n, ...q) => { if (n.startsWith('fach')) { const a = tinta.clone(); tinta.copy(parede); face(n, ...q); tinta.copy(a); } else face(n, ...q); }, caixa, chao, solido, beirada, R: RB, nivel, pinta, tinta: c => tinta.set(c || '#ffffff'), mapa: q => mapa.push(q), jardim: (x, z, t) => { if (!semSolido) jardins.push([x, z, setor, ALT, t]); }, palete: (x, z, n) => { const y = ALT + n * .145; for (const q of [-.4, 0, .4]) caixa('madeira', x, y, z + q, 1.2, .085, .1); caixa('madeira', x, y + .085, z, 1.2, .03, 1); if (!n) solido(x, z, 1.2, 1.1, ALT + .45); } });
  let ultima = 0; const palmas = [], vagas = [], mapa = [], zonas = [], lojas = [];

  function predio(x, z, w, d, andares, frente, esp = -1) { // frente: +1 olha +z, -1 olha -z
    if (bairro === 'centro') andares = Math.max(andares, 3 + Math.floor(RB() * 6)); if (bairro === 'orla') andares = 3 + Math.floor(RB() * 6); if (/morro|vila|galpoes/.test(bairro)) andares = Math.min(andares, 1);
    const est = ESTILO[bairro], [e, tons] = est[Math.floor(RB() * est.length)], P = 'parX', F = 'fach' + e, y = ALT; pinta(e, tons[Math.floor(RB() * tons.length)]); nivel(x, z + frente * d / 2); caixa('laje', x, y - 3.2, z, w - .02, 3.2, d - .02, 3, null); const t = 4, H = andares * 3.2;
    const n = esp >= 0 ? esp : ultima = (ultima + 1 + Math.floor(R() * (T.LOJAS.length - 2))) % T.LOJAS.length, zf = z + frente * (d / 2 + .03), lw = Math.min(w - .8, 8.4), tipoL = esp === 0 ? 'armas' : esp === 1 || n >= 1 && n <= 3 ? 'conveniencia' : null, planta = tipoL && quadraPlana && w >= PLANTAS[tipoL].minimo ? PLANTAS[tipoL] : null, NL = esp >= 0 ? 2 : 4, u = (n % 2) / 2, v = 1 - ((n >> 1) + 1) / NL, s = frente;
    const lj = esp >= 0 ? 'lojas2' : 'lojas', fl = t - .15, U = k => u + .002 + .496 * k, Vv = k => v + .002 + (1 / NL - .004) * k, vitrine = (a, b, c, e) => face(lj, V(x + s * (a - .5) * lw, y + c * fl, zf), V(x + s * (b - .5) * lw, y + c * fl, zf), V(x + s * (b - .5) * lw, y + e * fl, zf), V(x + s * (a - .5) * lw, y + e * fl, zf), U(a), Vv(c), U(b), Vv(e));
    if (!planta) { caixa(P, x, y, z, w, t, d, 4, null); vitrine(0, 1, 0, 1); }
    else { // térreo oco, com o vão da porta aberto na fachada
      const a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, T = y + t, m = PORTA.larg / 2, fr = z + s * d / 2, tr = z - s * d / 2, q = (x0, x1, y0, y1, zz, o) => face(P, V(o > 0 ? x0 : x1, y0, zz), V(o > 0 ? x1 : x0, y0, zz), V(o > 0 ? x1 : x0, y1, zz), V(o > 0 ? x0 : x1, y1, zz), 0, y0 / 4, (x1 - x0) / 4, y1 / 4);
      q(a, x - m, y, T, fr, s); q(x + m, b, y, T, fr, s); q(x - m, x + m, y + PORTA.alt, T, fr, s); q(a, b, y, T, tr, -s); face(P, V(b, y, f), V(b, y, e), V(b, T, e), V(b, T, f), 0, 0, d / 4, 1); face(P, V(a, y, e), V(a, y, f), V(a, T, f), V(a, T, e), 0, 0, d / 4, 1);
      const k0 = .5 - m / lw, k1 = .5 + m / lw; vitrine(0, k0, 0, 1); vitrine(k1, 1, 0, 1); vitrine(k0, k1, PORTA.alt / fl, 1);
    }
    // esquina: o térreo também tem vitrine virada para a outra rua, com pilares
    if (ponta && /centro|orla|praca/.test(bairro)) { const xx = x + ponta * (w / 2 + .03), n2 = Math.floor(RB() * T.LOJAS.length), u2 = (n2 % 2) / 2, v2 = 1 - ((n2 >> 1) + 1) / 4, L2 = Math.min(d - 1.4, 8.6); face('lojas', V(xx, y, z + ponta * L2 / 2), V(xx, y, z - ponta * L2 / 2), V(xx, y + fl, z - ponta * L2 / 2), V(xx, y + fl, z + ponta * L2 / 2), u2 + .002, v2 + .002, u2 + .498, v2 + .248); for (const q of [-1, 1]) caixa('guia', x + ponta * (w / 2 + .1), y, z + q * (L2 / 2 + .25), .24, t, .42); caixa('toldo' + Math.floor(RB() * 4), x + ponta * (w / 2 + .6), y + 2.95, z, 1.2, .1, L2 * .96); }
    const nomeL = (esp >= 0 ? T.LOJAS2 : T.LOJAS)[n][0]; lojas.push({ nome: nomeL, x, z: zf + s * 1.6, s, entra: !!planta }); if (nomeL === 'ROUPAS') zonas.push({ tipo: 'roupas', nome: nomeL, x, z: zf + s * 1.6, s }); const porta = planta && { x, z: z + s * d / 2, s, ang: 0, quer: 0 }; if (planta) zonas.push({ tipo: tipoL, nome: nomeL, x, z: zf + s * 1.6, s, porta, frente: z + s * d / 2 });
    if (R() < .7) { const o = 'toldo' + Math.floor(R() * 4), y1 = y + 2.95, y0 = y + 2.45, zz = zf + s * 1.5; face(o, V(x - s * lw / 2, y0, zz), V(x + s * lw / 2, y0, zz), V(x + s * lw / 2, y1, zf), V(x - s * lw / 2, y1, zf), 0, 0, 1, 1); face(o, V(x - s * lw / 2, y0 - .22, zz), V(x + s * lw / 2, y0 - .22, zz), V(x + s * lw / 2, y0, zz), V(x - s * lw / 2, y0, zz), 0, 0, 1, 1); }
    caixa('guia', x, y + t, z, w + .3, .22, d + .3);
    if (andares) { // janelas sempre inteiras
      const V0 = Math.floor(R() * 40), nx = Math.max(1, Math.round(w / 3.2)) / 2, nz = Math.max(1, Math.round(d / 3.2)) / 2, a = x - w / 2, b = x + w / 2, c = z - d / 2, f = z + d / 2, y0 = y + t + .22, y1 = y0 + H, nv = V0 + andares / 2, o = Math.floor(R() * 80) / 2;
      tinta.copy(parede); face(F, V(a, y0, f), V(b, y0, f), V(b, y1, f), V(a, y1, f), o, V0, o + nx, nv); face(F, V(b, y0, c), V(a, y0, c), V(a, y1, c), V(b, y1, c), o, V0, o + nx, nv);
      face(F, V(b, y0, f), V(b, y0, c), V(b, y1, c), V(b, y1, f), o, V0, o + nz, nv); face(F, V(a, y0, c), V(a, y0, f), V(a, y1, f), V(a, y1, c), o, V0, o + nz, nv); tinta.set('#ffffff');
    }
    const T0 = y + t + .22 + H, y0b = y + t + .22; caixa('guia', x, T0, z, w + .36, .3, d + .36, 3, 'laje');
    for (const [px, pz, pw, pd] of [[0, d / 2, w + .36, .25], [0, -d / 2, w + .36, .25], [w / 2, 0, .25, d], [-w / 2, 0, .25, d]]) caixa(P, x + px, T0 + .3, z + pz, pw, .7, pd, 4, 'guia');
    if (R() < .7) caixa('metal', x + entre(-w / 4, w / 4), T0 + .3, z + entre(-d / 4, d / 4), 1.8, 1.2, 1.4);
    // cantinhos escuros: parede perto do chão e chão perto da parede
    for (const q of [1, -1]) { const zz = z + q * (d / 2 + .045), xx = x + q * (w / 2 + .02), g = ALT + .012;
      face('sombra', V(x - q * w / 2, y, zz), V(x + q * w / 2, y, zz), V(x + q * w / 2, y + 1.3, zz), V(x - q * w / 2, y + 1.3, zz), 0, 0, 1, 1); face('sombra', V(xx, y, z + q * d / 2), V(xx, y, z - q * d / 2), V(xx, y + 1.3, z - q * d / 2), V(xx, y + 1.3, z + q * d / 2), 0, 0, 1, 1);
      const A = V(x - q * w / 2, g, z + q * d / 2), B = V(x + q * w / 2, g, z + q * d / 2), n = q * 1.3; face('sombra', B, A, V(A.x, g, A.z + n), V(B.x, g, B.z + n), 0, 0, 1, 1); L180('sombra'); }
    const laje = { y: T0 + .3, x0: x - w / 2 + .2, x1: x + w / 2 - .2, z0: z - d / 2 + .2, z1: z + d / 2 - .2 };
    // caminho de escalada: peitoris nas laterais, um acima do outro, da calçada até a mureta do telhado
    for (const [nx, nz, meia, L] of [[1, 0, w / 2, d], [-1, 0, w / 2, d], [0, -s, d / 2, w]]) {
      const px = x + nx * meia, pz = z + nz * meia, l = Math.min(L / 2 - .3, 2.1), alto = [y + 2.35]; for (let h = y0b; h < T0 - .5; h += 3.2) alto.push(h + .6, h + 2.45); // embaixo e em cima das janelas
      for (const h of alto) { caixa('guia', px + nx * .09, h - .14, pz + nz * .09, nx ? .18 : l * 2, .14, nx ? l * 2 : .18); beirada(px + nx * .18, pz + nz * .18, nx, nz, l, h); }
      beirada(px + nx * .15, pz + nz * .15, nx, nz, L / 2 + .1, y + t + .22); if (andares) beirada(px + nx * .18, pz + nz * .18, nx, nz, L / 2, T0 + .3); beirada(px + nx * .15, pz + nz * .15, nx, nz, L / 2, T0 + 1, true);
    }
    if (!planta) solido(x, z, w, d, T0 + 1).laje = laje; else { // paredes em volta da sala, porta e móveis
      const f = z + s * d / 2, sol = (x0, x1, a, b, y) => { const c = solido((x0 + x1) / 2, f - s * (a + b) / 2, x1 - x0, b - a, y); c.laje = laje; return c; }, W = planta.W / 2, m = PORTA.larg / 2, Y = T0 + 1; sol(x - w / 2, x - W, 0, d, Y); sol(x + W, x + w / 2, 0, d, Y); sol(x - W, x + W, .3 + planta.D, d, Y); sol(x - W, x - m, 0, .3, Y); sol(x + m, x + W, 0, .3, Y); sol(x - m, x + m, .06, .24, Y).porta = porta;
      for (const [bx, bz, bw, bd, h] of planta.blocos) solido(x + s * bx, f - s * (.3 + planta.D / 2) + s * bz, bw, bd, ALT + h);
    }
    ferr.detalhes(bairro, x, z, w, d, s, y0b, andares, T0, ponta); nivel(); mapa.push([x, z, w, d, { centro: 9, orla: 10 }[bairro]]);
  }
  function banco(x, z) { caixa('madeira', x, ALT + .42, z, 1.9, .08, .5); caixa('madeira', x, ALT + .55, z - .24, 1.9, .4, .06); caixa('metal', x - .75, ALT, z, .08, .42, .45); caixa('metal', x + .75, ALT, z, .08, .42, .45); solido(x, z, 1.9, .5, ALT + .5); }
  function caixote(x, z, s, y = ALT) { caixa('madeira', x, y, z, s, s, s); for (const o of [-1, 1]) { caixa('poste', x, y + (o + 1) / 2 * (s - .1), z, s + .04, .1, s + .04); } solido(x, z, s, s, y + s); }

  // Posto: cobertura, bombas e conveniência ocupando a metade da frente da quadra
  function posto(X, Z) {
    const x = X - 5.5, z = Z + 11, w = 21, d = 10, h = 4.9; chao('laje', X, Z + 10.2, 38, 17.6, ALT + .012); for (const q of [-1, 1]) for (const p of [-1, 1]) { caixa('claro', x + q * 7.6, ALT, z + p * 3.4, .4, h, .4); solido(x + q * 7.6, z + p * 3.4, .4, .4, h); }
    caixa('claro', x, ALT + h, z, w, .75, d); caixa('vermelho', x, ALT + h + .2, z, w + .16, .35, d + .16); for (const q of [-6, 0, 6]) { caixa('luz', x + q, ALT + h - .05, z, 1.8, .05, 5); caixa('guia', x + q, ALT, z, 1.2, .18, 3.4); for (const p of [-.9, .9]) { caixa('vermelho', x + q, ALT + .18, z + p, .55, 1.5, .8); caixa('claro', x + q, ALT + 1.68, z + p, .6, .32, .86); caixa('metal', x + q, ALT + 1.05, z + p, .6, .4, .5); } solido(x + q, z, 1.1, 2.9, 2); }
    for (const p of [1, -1]) { const zz = z + p * (d / 2 + .12); face('lojas2', V(x - p * 4, ALT + h - .05, zz), V(x + p * 4, ALT + h - .05, zz), V(x + p * 4, ALT + h + .87, zz), V(x - p * 4, ALT + h + .87, zz), .012, .256, .488, .484); }
    caixa('metal', X - 17.4, ALT, Z + 18, .3, 6.4, .3); caixa('vermelho', X - 17.4, ALT + 4.6, Z + 18, 2.2, 1.9, .35); caixa('luz', X - 17.4, ALT + 4.9, Z + 18, 1.6, .5, .4); caixa('claro', X - 17.4, ALT + 5.7, Z + 18, 1.6, .5, .4); solido(X - 17.4, Z + 18, .4, .4, 7);
    predio(X + 13.4, Z + 8.2, 11, 11, 0, 1, 1); zonas.push({ tipo: 'posto', x, z, w: w / 2, d: d / 2 + 1 }); mapa.push([x, z, w, d, 3]);
  }
  // Delegacia: prédio de dois andares e garagem aberta para a rua, de onde as viaturas saem
  { const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'); g.fillStyle = '#16294a'; g.fillRect(0, 0, 1024, 200); g.fillStyle = '#f4efe2'; g.font = '400 128px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DELEGACIA', 540, 106); g.beginPath(); g.moveTo(140, 28); g.lineTo(196, 48); g.quadraticCurveTo(196, 136, 140, 172); g.quadraticCurveTo(84, 136, 84, 48); g.closePath(); g.fillStyle = '#e0b04a'; g.fill(); g.fillStyle = '#16294a'; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 15 : 36; g.lineTo(140 + Math.cos(a) * r, 98 + Math.sin(a) * r); } g.fill();
    const l = g.createLinearGradient(0, 200, 0, 512); l.addColorStop(0, '#d9e6ea'); l.addColorStop(1, '#8fa3aa'); g.fillStyle = l; g.fillRect(0, 200, 512, 312); g.fillStyle = '#5d4a39'; g.fillRect(40, 400, 190, 112); g.fillStyle = '#f4efe2'; g.fillRect(270, 260, 90, 60); g.fillStyle = '#29333c'; g.fillRect(96, 330, 60, 72); g.beginPath(); g.arc(126, 318, 20, 0, 7); g.fill(); g.fillStyle = '#1c2630'; for (const x of [0, 170, 335, 500]) g.fillRect(x, 200, 12, 312); g.fillRect(0, 200, 512, 14); g.fillRect(0, 300, 512, 7); g.fillStyle = '#c9ced0'; g.fillRect(320, 380, 6, 60); g.fillRect(356, 380, 6, 60);
    g.fillStyle = '#24405c'; g.fillRect(512, 200, 512, 312); g.fillStyle = '#ffe2a6'; g.fillRect(540, 226, 210, 260); g.fillStyle = '#3e5a72'; g.fillRect(786, 226, 210, 260); g.fillStyle = '#d8dcde'; for (let x = 540; x < 1000; x += 35) g.fillRect(x, 226, 6, 260); for (let y = 226; y < 500; y += 65) g.fillRect(540, y, 456, 5);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; mat('delegacia', { map: t, roughness: .5, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .3 }); mat('azul', { color: 0x1d3a6b, roughness: .5 }); JUNTA.azul = ['lisos', mats.azul.color]; }
  function delegacia(X, Z) {
    const y = ALT, x = X - 8.2, w = 21.6, d = 14, z = Z + 12, f = z + d / 2, a = x - w / 2, H = 7.6, F = f + .04, pl = (u0, v0, u1, v1, x0, x1, y0, y1, zz = F) => face('delegacia', V(x0, y0, zz), V(x1, y0, zz), V(x1, y1, zz), V(x0, y1, zz), u0, v0, u1, v1);
    chao('laje', X, Z + 11.5, 38, 21, y + .012); caixa('par3', x, y, z, w, H, d, 4, null); caixa('azul', x, y, z, w + .12, .9, d + .12); caixa('azul', x, y + 3.75, z, w + .16, .35, d + .16); caixa('guia', x, y + H, z, w + .36, .3, d + .36, 3, 'laje'); for (const [px, pz, pw, pd] of [[0, d / 2, w + .36, .25], [0, -d / 2, w + .36, .25], [w / 2, 0, .25, d], [-w / 2, 0, .25, d]]) caixa('par3', x + px, y + H + .3, z + pz, pw, .7, pd, 4, 'guia');
    pl(0, 0, .5, .61, x - 3, x + 3, y, y + 3.4, f + .08); for (const k of [-7.4, 7.4]) pl(.5, 0, 1, .61, x + k - 1.7, x + k + 1.7, y + 1.1, y + 3.2); for (const k of [-8, -4.7, 4.7, 8]) pl(.5, 0, 1, .61, x + k - 1.3, x + k + 1.3, y + 4.9, y + 6.7); caixa('claro', x, y + 3.45, f + 1.1, 8.4, .25, 2.2); caixa('azul', x, y + 3.7, f + 1.1, 8.5, .12, 2.3); pl(0, .61, 1, 1, x - 3.2, x + 3.2, y + 4.5, y + 5.75, f + .1); for (const k of [-3.9, 3.9]) { caixa('claro', x + k, y, f + 1.9, .28, 3.45, .28); solido(x + k, f + 1.9, .3, .3, 3.5); }
    const laje = { y: y + H + .3, x0: a + .2, x1: a + w - .2, z0: f - d + .2, z1: f - .2 }; solido(x, z, w, d, y + H + 1).laje = laje; beirada(x, f - d - .15, 0, -1, w / 2, y + H + 1, true); mapa.push([x, z, w, d, 4]);
    // garagem: três vagas, fundo e lado fechados, pórtico azul com a placa
    const gx = X + 10.7, gz = Z + 11.6, gw = 15.6, gd = 14.6, gf = gz + gd / 2; chao('metal', gx, gz + 2, gw - .6, gd + 3.6, y + .02); caixa('par3', gx, y, gz - gd / 2 + .15, gw, 3.9, .3, 4); caixa('par3', gx + gw / 2 - .15, y, gz - 2, .3, 3.9, gd - 4, 4); solido(gx, gz - gd / 2 + .15, gw, .3, 4.6); solido(gx + gw / 2 - .15, gz - 2, .3, gd - 4, 4.6);
    for (const k of [-gw / 2 + .4, gw / 2 - .3]) { caixa('claro', gx + k, y, gf - .3, .45, 3.9, .45); solido(gx + k, gf - .3, .45, .45, 4.6); } caixa('claro', gx, y + 3.9, gz, gw + .3, .3, gd + .3); caixa('azul', gx, y + 3.75, gf + .1, gw + .4, .95, .3); pl(0, .61, 1, 1, gx - 2.6, gx + 2.6, y + 3.72, y + 4.74, gf + .28);
    const vagasD = [-2.95, 0, 2.95].map(k => ({ x: X + 10 + k, z: gz - 1.2 })); for (const k of [-4.4, -1.5, 1.5, 4.4]) chao('branco', X + 10 + k, gz - .6, .12, 6.4, y + .035); chao('amarelo', X + 10, gf + .5, 9.4, .22, y + .035); for (const q of vagasD) { caixa('luz', q.x, y + 3.84, gz, .3, .06, 3); caixa('amarelo', q.x, y, q.z - 3.2, 1.7, .13, .2); } postes.push({ x: gx, y: y + 3.6, z: gz + 1, chao: y, r: 7 });
    caixa('metal', X - 18, y, f + 1.4, .1, 7.5, .1); caixa('azul', X - 17.1, y + 6.2, f + 1.4, 1.7, 1.1, .04); solido(X - 18, f + 1.4, .3, .3, 7.5); for (const k of [-15, -12.5, -3.4, -1]) { caixa('claro', X + k, y, f + 1.9, .3, .75, .3); solido(X + k, f + 1.9, .3, .3, y + .75); }
    mapa.push([gx, gz, gw, gd, 4]); zonas.push({ tipo: 'delegacia', x: X + 10, z: Z + P / 2, frente: Z + MEIA, vagas: vagasD });
  }
  // Campo de tiro ao ar livre, em uma quadra inteira: grama com terra batida, cerca, tambores, pneus e pilhas de palete
  function fazerCampo(X, Z) {
    const L = 19, H = 3; chao('laje', X, Z, 38.6, 38.6, ALT + .01); chao('grama', X, Z, 37.4, 37.4, ALT + .025, 5); mapa.push([X, Z, 38, 38, 1]);
    const lado = (x0, z0, x1, z1) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 3.2); for (let k = 0; k <= n; k++) caixa('metal', x0 + (x1 - x0) * k / n, ALT, z0 + (z1 - z0) * k / n, .09, H, .09); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.abs(x1 - x0), d = Math.abs(z1 - z0); for (const y of [.05, H - .06]) caixa('metal', cx, ALT + y, cz, w || .06, .06, d || .06); face('tela', V(x0, ALT, z0), V(x1, ALT, z1), V(x1, ALT + H, z1), V(x0, ALT + H, z0), 0, 0, (w + d) * 1.6, H * 1.6); solido(cx, cz, w || .12, d || .12, ALT + H).tela = true; };
    lado(X - L, Z - L, X + L, Z - L); lado(X + L, Z - L, X + L, Z + L); lado(X - L, Z + L, X - 2, Z + L); lado(X + 2, Z + L, X + L, Z + L); lado(X - L, Z - L, X - L, Z - 2); lado(X - L, Z + 2, X - L, Z + L);
    const cil = (nome, x, y, z, r, h, n = 12) => { for (let k = 0; k < n; k++) { const a = k / n * 6.2832, b = (k + 1) / n * 6.2832, A = [x + Math.sin(a) * r, z + Math.cos(a) * r], B = [x + Math.sin(b) * r, z + Math.cos(b) * r]; face(nome, V(A[0], y, A[1]), V(B[0], y, B[1]), V(B[0], y + h, B[1]), V(A[0], y + h, A[1]), 0, 0, 1, 1); face(nome, V(x, y + h, z), V(A[0], y + h, A[1]), V(B[0], y + h, B[1]), V(x, y + h, z), 0, 0, 1, 1); } };
    const tambor = (a, b, c) => { const x = X + a, z = Z + b; cil(c, x, ALT, z, .29, .88); for (const y of [.02, .3, .58, .84]) cil(c, x, ALT + y, z, .31, .035); solido(x, z, .56, .56, ALT + .88).metal = true; }, pneus = (a, b, n) => { const x = X + a, z = Z + b; for (let k = 0; k < n; k++) { cil('poste', x + (k % 2) * .03, ALT + k * .21 + .01, z, .33, .17, 14); cil('metal', x + (k % 2) * .03, ALT + k * .21 + .02, z, .37, .13, 14); } solido(x, z, .7, .7, ALT + n * .21); }, palete = (a, b, n) => { const x = X + a, z = Z + b; for (let k = 0; k < n; k++) { const y = ALT + k * .145; for (const q of [-.5, 0, .5]) caixa('madeira', x, y, z + q, 1.2, .085, .1); for (let q = -2; q <= 2; q++) caixa('madeira', x + q * .27, y + .085, z, .19, .025, 1.1); } solido(x, z, 1.2, 1.1, ALT + n * .145); };
    for (const q of [[-6, 5, 'toldo1'], [-5.35, 5.2, 'vermelho'], [9, -3, 'toldo1'], [9.6, -3.4, 'vermelho'], [2.5, -12, 'vermelho'], [13, 12, 'toldo1'], [-13.5, -11, 'toldo1']]) tambor(...q); for (const q of [[-2, 9.5, 5], [-1.2, 9.7, 4], [12, 4, 6], [-14, 8, 5], [5, -6.2, 5], [5.8, -6.3, 3]]) pneus(...q); for (const q of [[-9, -4, 7], [-9, -2.8, 5], [7.5, 9.5, 8], [15, -9, 6]]) palete(...q);
    for (const [a, b, w] of [[-3.5, -3, 3], [4, 14.5, 3]]) { for (let k = 0; k < 8; k++) caixa(k % 2 ? 'poste' : 'amarelo', X + a - w / 2 + (k + .5) * w / 8, ALT + .25, Z + b, w / 8, .5, .24); caixa('laje', X + a, ALT, Z + b, w + .1, .25, .6); solido(X + a, Z + b, w, .5, ALT + .75); }
    return { x: X, z: Z, l: L };
  }
  const eh = (l, i, j) => l.some(q => q[0] === i && q[1] === j), setorDe = (i, j) => Math.floor((i + M.raioQuadras) / 3) + ',' + Math.floor((j + M.raioQuadras) / 3);
  // Chão e ruas
  const N = M.raioQuadras, P = M.passo, LADO = 576;
  const beira = (N + 1) * P - P / 2 + 8; for (const q of [-1, 1]) { chao('asfalto', 0, q * (beira + LADO / 2) / 2, LADO, LADO / 2 - beira, 0, 9); chao('asfalto', q * (beira + LADO / 2) / 2, 0, LADO / 2 - beira, 2 * beira, 0, 9); }
  const RD = T.sorteio(41), DEF = { praca: [2, [0, 3]], centro: [2, [3, 3, 0]], morro: [5, [1, 0, 2, 1]], vila: [4, [0, 2, 1, 3]], orla: [1, [3]], galpoes: [4, [2, 1, 2, 0]] };
  const defeito = (x, z, l, k, y = .008) => { const g = (l) / 2, a = altura(x, z); face('defeito', V(x - g, y, z + g), V(x + g, y, z + g), V(x + g, y, z - g), V(x - g, y, z - g), k / 4 + .003, .01, k / 4 + .247, .99); };
  for (let i = -N; i <= N + 1; i++) { // eixo das ruas
    const r = (i - .5) * P;
    for (let j = -N; j <= N + 1; j++) { const c = (j - .5) * P; setor = setorDe(Math.min(i, N), Math.min(j, N)); chao('asfalto', r, c, 16, 16, 0, 9); if (RD() < .5) defeito(r + (RD() - .5) * 9, c + (RD() - .5) * 9, 1.3, 3);
      // placa com o nome das duas ruas na esquina
      const X = r + 8.7, Z = c + 8.7; if (i <= N && j <= N) { caixa('metal', X, ALT, Z, .09, 3.3, .09); solido(X, Z, .2, .2, 3.4); const pl = (n, rx, y) => { const u = (n % 2) / 2, v = 1 - (Math.floor(n / 2) + 1) * 102 / 1024, L = .95; for (const f of [1, -1]) { const q = f * .035; rx ? face('placaRua', V(X + q, y, Z + f * L), V(X + q, y, Z - f * L), V(X + q, y + .37, Z - f * L), V(X + q, y + .37, Z + f * L), u, v, u + .5, v + .0976) : face('placaRua', V(X - f * L, y, Z + q), V(X + f * L, y, Z + q), V(X + f * L, y + .37, Z + q), V(X - f * L, y + .37, Z + q), u, v, u + .5, v + .0976); } }; pl(i + N, 1, ALT + 2.86); pl(10 + j + N, 0, ALT + 2.45); } }
    for (let j = -N; j <= N; j++) {
      const c = j * P; setor = setorDe(Math.min(i, N), j); const b0 = bairroDe(Math.min(i, N), j), b1 = bairroDe(j, Math.min(i, N)), p0 = b0 === 'morro' && (i + j) % 2 ? 'concreto' : PISO[b0][0], p1 = b1 === 'morro' && (i + j) % 2 ? 'concreto' : PISO[b1][0], tam = { asfalto: 9, paralelo: 3.4, concreto: 9 };
      chao(p0, r, c, 16, M.quadra, 0, tam[p0]); chao(p1, c, r, M.quadra, 16, 0, tam[p1]);
      for (const o of [-.14, .14]) { if (p0 !== 'paralelo') chao('amarelo', r + o, c, .1, M.quadra - 6, .012); if (p1 !== 'paralelo') chao('amarelo', c, r + o, M.quadra - 6, .1, .012); }
      for (const [b, v] of [[b0, 0], [b1, 1]]) for (let k = 0; k < DEF[b][0]; k++) { const a = (RD() - .5) * 13, q = (RD() - .5) * 36, t = DEF[b][1][Math.floor(RD() * DEF[b][1].length)], l = t === 3 ? 1.2 : t === 1 ? 1 + RD() * .9 : 1.8 + RD() * 2; v ? defeito(c + q, r + a, l, t) : defeito(r + a, c + q, l, t); }
      for (const s of [-1, 1]) for (let k = -6.6; k <= 6.6; k += 1.2) { chao('branco', r + k, c + s * (MEIA - 1.4), .6, 2.4, .012); chao('branco', c + s * (MEIA - 1.4), r + k, 2.4, .6, .012); }
    }
  }

  let campo = null, casa = null; const becos = [];
  for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const X = i * P, Z = j * P, fora = Math.max(Math.abs(i), Math.abs(j)) === N, temPosto = eh(M.postos, i, j), alto = Math.max(0, 1 - Math.hypot(i - M.centro[0], j - M.centro[1]) / 2.3); setor = setorDe(i, j); bairro = bairroDe(i, j); quadraPlana = plana(i, j);
    { const c = PISO[bairro][1]; chao(c, X, Z, M.quadra, M.quadra, ALT, c === 'concreto' ? 6 : c === 'portuguesa' ? 3.2 : 3); const L = [-MEIA, ...cortes(X - MEIA, X + MEIA).slice(1, -1).map(v => v - X), MEIA], K = [-MEIA, ...cortes(Z - MEIA, Z + MEIA).slice(1, -1).map(v => v - Z), MEIA]; // guia: acompanha a ladeira
      for (let q = 1; q < L.length; q++) { const a = X + L[q - 1], b = X + L[q]; face('guia', V(a, -.02, Z + MEIA), V(b, -.02, Z + MEIA), V(b, ALT, Z + MEIA), V(a, ALT, Z + MEIA), 0, 0, 1, 1); face('guia', V(b, -.02, Z - MEIA), V(a, -.02, Z - MEIA), V(a, ALT, Z - MEIA), V(b, ALT, Z - MEIA), 0, 0, 1, 1); } for (let q = 1; q < K.length; q++) { const a = Z + K[q - 1], b = Z + K[q]; face('guia', V(X + MEIA, -.02, b), V(X + MEIA, -.02, a), V(X + MEIA, ALT, a), V(X + MEIA, ALT, b), 0, 0, 1, 1); face('guia', V(X - MEIA, -.02, a), V(X - MEIA, -.02, b), V(X - MEIA, ALT, b), V(X - MEIA, ALT, a), 0, 0, 1, 1); } }
    if (!eh(M.postos, i, j)) for (let q = 0; q < 3; q++) if (/morro|vila|galpoes/.test(bairro)) defeito(X + (RD() < .5 ? -1 : 1) * 21, Z + (RD() - .5) * 36, 1.4 + RD(), 2, ALT + .008);
    if (i === 0 && j === 0) { // praça com quadra de basquete, onde o jogo começa
      chao('grama', X, Z, 37, 37, ALT + .01, 5); chao('calcada', X, Z, 4, 37, ALT + .02, 3); chao('calcada', X, Z, 37, 4, ALT + .021, 3);
      const cx = X + 10.5, cz = Z - 10.5; chao('quadraEsporte', cx, cz, 15, 15, ALT + .03);
      for (const [a, b, w, d] of [[0, 7.2, 14.6, .1], [0, -7.2, 14.6, .1], [7.25, 0, .1, 14.5], [-7.25, 0, .1, 14.5], [0, 0, 14.5, .1], [-1.8, -4.8, .1, 4.8], [1.8, -4.8, .1, 4.8], [0, -2.4, 3.7, .1], [-1.8, 4.8, .1, 4.8], [1.8, 4.8, .1, 4.8], [0, 2.4, 3.7, .1]]) chao('branco', cx + a, cz + b, w, d, ALT + .04);
      for (const s of [-1, 1]) { caixa('metal', cx, ALT, cz + s * 7.6, .14, 3.6, .14); caixa('branco', cx, ALT + 2.8, cz + s * 7.4, 1.8, 1.1, .06); caixa('toldo0', cx, ALT + 3, cz + s * 7.1, .5, .04, .5); solido(cx, cz + s * 7.6, .25, .25, 4); }
      for (const [x, z] of [[X - 4, Z + 9], [X + 4, Z + 1], [X - 4, Z - 8], [X - 14, Z + 4], [X + 14, Z + 6], [X + 2, Z + 16]]) { caixa('metal', x, ALT, z, .11, 3.5, .11); caixa('metal', x, ALT, z, .26, .25, .26); caixa('luz', x, ALT + 3.5, z, .3, .34, .3); caixa('metal', x, ALT + 3.84, z, .4, .06, .4); solido(x, z, .25, .25, 4); postes.push({ x, y: ALT + 3.7, z, chao: ALT, r: 6 }); }
      banco(X - 6, Z + 3); banco(X - 12, Z + 3); banco(X + 7, Z + 3); banco(X - 6, Z - 5);
      caixote(X - 5, Z + 9, .85); caixote(X - 5.95, Z + 9.1, .85); caixote(X - 5.4, Z + 9, .85, ALT + .85); caixote(X - 3.6, Z + 9.3, .6);
      for (const [a, b] of [[-14, -14], [-8, -11], [-14, 13], [13, 14], [5, 12], [-15, -4]]) palmas.push([X + a, Z + b, setor]);
      vagas.push([X - 6, Z - MEIA - 1.35, Math.PI / 2, 'sedan'], [X + 1.5, Z - MEIA - 1.35, Math.PI / 2, 'esportivo'], [X + 7, Z - MEIA - 1.2, Math.PI / 2, 'moto']);
      mapa.push([X, Z, 37, 37, 1]);
    } else { const eCampo = i === M.campo[0] && j === M.campo[1], guarda = [vagas, mapa, zonas, lojas].map(l => l.length); const eDel = eh(M.delegacias, i, j), listas = [vagas, mapa, zonas, lojas]; if (eCampo) { semSolido = true; setor = 'descarta'; } for (const s of [-1, 1]) { const antesD = eDel && s > 0 && listas.map(l => l.length); if (antesD) { semSolido = true; setor = 'descarta'; } // duas fileiras de prédios e um beco no meio
      if (temPosto && s > 0) { posto(X, Z); continue; }
      let x = X - 19, arma = s > 0 && eh(M.armas, i, j); const larg = i === 0 && j === -1 && s < 0 ? [12, 9, 17] : um([[11, 9, 10, 8], [13, 12, 13], [9, 14, 15], [12, 9, 17]]);
      for (const w of larg) { const d = entre(12.5, 15), eCasa = !casa && i === 0 && j === -1 && s < 0 && w >= 12, antesC = eCasa && listas.map(l => l.length); if (eCasa) { semSolido = true; setor = 'descarta'; casa = { x: x + w / 2, z: Z + s * 19, s, w }; } ponta = x < X - 18 ? -1 : x + w > X + 18 ? 1 : 0; { const tem = quadraPlana && (arma || RB() < .3); if (bairro === 'vila' && !tem) ferr.casinha(x + w / 2, Z, s, w, d, ESTILO.vila[0]); else if (bairro === 'morro' && !tem) ferr.barraco(x + w / 2, Z, s, w, d, ESTILO.morro); else if (bairro === 'galpoes' && !tem) ferr.galpao(x + w / 2, Z, s, w - .3, d, ESTILO.galpoes); else predio(x + w / 2, Z + s * (19 - d / 2), w - (R() < .3 ? .9 : .02), d, Math.floor(entre(0, 4.4) + alto * entre(4, 11) + (fora ? entre(0, 3) : 0)), s, arma ? 0 : -1); } arma = false; x += w; if (eCasa) { semSolido = false; setor = setorDe(i, j); listas.forEach((l, q) => l.length = antesC[q]); for (const q in lotes) if (q.endsWith('@descarta')) delete lotes[q]; mapa.push([casa.x, Z + s * 12.8, w, 12.4, 1], [casa.x, Z + s * 10.6, 10.4, 7.8, 5]); } } // um dos lotes é a casa do jogador
      if (!fora) for (let k = 0; k < 2; k++) caixote(X + entre(-16, 16), Z + s * entre(.5, 2.4), entre(.6, 1));
      if (antesD) { semSolido = false; setor = setorDe(i, j); listas.forEach((l, q) => l.length = antesD[q]); for (const q in lotes) if (q.endsWith('@descarta')) delete lotes[q]; delegacia(X, Z); }
    }
    if (eCampo) { semSolido = false; setor = setorDe(i, j); [vagas, mapa, zonas, lojas].forEach((l, q) => l.length = guarda[q]); for (const q in lotes) if (q.endsWith('@descarta')) delete lotes[q]; campo = fazerCampo(X, Z); } else if (!fora && !temPosto) becos.push([X, Z]); }
    for (const s of [-1, 1]) for (const k of [-15, -5, 5, 15]) { // árvores, postes e carros na guia
      const g = MEIA - .8;
      for (const [x, z, rx] of [[X + k, Z + s * g, 0], [X + s * g, Z + k, 1]]) {
        if (temPosto && s > 0 && !rx) continue;
        if (Math.abs(k) === 15) { if (RB() < { praca: 1, centro: .55, morro: .22, vila: .75, orla: 1, galpoes: .15 }[bairro]) palmas.push([x, z, setor, , { orla: 'palma', centro: 'oiti', morro: 'oiti', vila: RB() < .5 ? 'ipe' : RB() < .5 ? 'rosa' : 'oiti', galpoes: 'oiti' }[bairro]]); }
        else if (k === 5) { caixa('metal', x, ALT, z, .13, 6.2, .13); const dx = rx ? s * 1.1 : 0, dz = rx ? 0 : s * 1.1; caixa('metal', x + dx, ALT + 6.1, z + dz, rx ? 2.2 : .1, .1, rx ? .1 : 2.2); caixa('luz', x + 2 * dx, ALT + 6, z + 2 * dz, .45, .1, .45); postes.push({ x: x + 2 * dx, y: ALT + 6, z: z + 2 * dz, chao: ALT, r: 7 }); solido(x, z, .25, .25, 7); }
        else if (!fora && R() < .5) { caixa('toldo1', x, ALT, z, .5, .9, .5); caixa('metal', x, ALT + .9, z, .56, .08, .56); solido(x, z, .5, .5, ALT + .98); }
      }
      if (!(temPosto && s > 0) && !(i === 0 && j === 0 && s < 0) && R() < .32) { const c = MEIA + 1.35, k2 = k + entre(-1, 1); if (R() < .5) { if (!(s > 0 && k2 > 2 && k2 < 18 && eh(M.delegacias, i, j))) vagas.push([X + k2, Z + s * c, s > 0 ? -Math.PI / 2 : Math.PI / 2]); } else vagas.push([X + s * c, Z + k2, s > 0 ? 0 : Math.PI]); }
    }
  }
  // Rede elétrica, bem cara de bairro
  const fios = [];
  for (const rx of [-1, 1]) { const x = rx * (P / 2 + 7.6 + .9); let ant = null; for (let z = -286; z <= 260; z += 26) { const zz = z + 3; setor = setorDe(rx, Math.max(-N, Math.min(N, Math.round(zz / P)))); if (Math.abs(((zz + P / 2) % P + P) % P - P / 2) > MEIA - 2) { continue; } caixa('poste', x, 0, zz, .26, 9, .26); caixa('poste', x, 8.2, zz, 2, .14, .14); solido(x, zz, .3, .3, 9); if (ant !== null) for (const o of [-.9, 0, .9]) for (let k = 0; k < 10; k++) for (const q of [k / 10, (k + 1) / 10]) fios.push(x + o, 8.4 - 4 * q * (1 - q) * 1.1, ant + (zz - ant) * q); ant = zz; } }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fios, 3)); cena.add(new THREE.LineSegments(fg, new THREE.LineBasicMaterial({ color: 0x2a2320 })));

  // chapa solta no chão, sempre virada para cima, com textura pela posição no mundo
  function solto(nome, a, b, c, d, m = 3) { face(nome, a, b, c, d, 0, 0, 1, 1); const J = JUNTA[nome], L = lote(J ? J[0] : nome), k = L.p.length / 3 - 4; L.u.splice(-8); for (const q of [a, b, c, d]) L.u.push(q.x / m, -q.z / m); const s = q => { const [i, j, l] = L.i.slice(q, q + 3).map(v => v * 3); return (L.p[j + 2] - L.p[i + 2]) * (L.p[l] - L.p[i]) - (L.p[j] - L.p[i]) * (L.p[l + 2] - L.p[i + 2]); }, f = L.i.length - 6; if (s(f) + s(f + 3) < 0) L180(J ? J[0] : nome); for (let i = k; i < k + 4; i++) { L.n[i * 3] = L.n[i * 3 + 2] = 0; L.n[i * 3 + 1] = 1; } }
  const via = criarRodovia(cena, { V, face, caixa, solto, solido, palmas, R, juntar: mergeGeometries, setor: s => setor = s });

  const setores = [];
  for (const k in lotes) {
    const n = k.split('@')[0], L = lotes[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(L.u, 2)); if (mats[n].vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3)); g.setIndex(L.i);
    const m = new THREE.Mesh(g, mats[n]); m.receiveShadow = n !== 'sombra'; m.castShadow = !/asfalto|calcada|grama|faixas|lojas|lojas2|sombra|tela|paralelo|concreto|cimento|portuguesa|defeito|placaRua/.test(n); fixo(mats[n]); if (n === 'sombra' || n === 'defeito') FX.noChao(m, FX.ORDEM[n === 'sombra' ? 'sombra' : 'luz']); else if (n === 'grade') m.castShadow = CONFIG.qualidade.nivel > 1; else if (!m.material.transparent) m.renderOrder = FX.ORDEM.chao; cena.add(m); if (!k.endsWith('geral')) { g.computeBoundingSphere(); setores.push(m); }
  }
  // Verde: parte das palmeiras vira árvore de copa, e o gramado entre a cidade e a rodovia ganha um bosque
  const RA = T.sorteio(19), verdes = [...jardins], ficam = [], sorte = () => { const k = RA(); return k < .6 ? 'oiti' : k < .82 ? 'ipe' : 'rosa'; };
  for (const p of palmas) { if (p[4] && p[4] !== 'palma') verdes.push([p[0], p[1], p[2], ALT, p[4]]); else if (p[4] || /^(ac|vp)/.test(p[2]) || Math.hypot(p[0], p[1]) < 28 || RA() < .42) ficam.push(p); else verdes.push([p[0], p[1], p[2], ALT, sorte()]); }
  for (const [x, z, t] of [[-16, 8, 'oiti'], [15.5, 5, 'ipe'], [6, 16, 'rosa'], [-5, -16, 'ipe'], [-16, -9, 'oiti']]) verdes.push([x, z, 'praca', ALT, t]);
  for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { verdes.push([q * 2.6, 4.5 + i * 2.2, 'praca', ALT, 'arbusto']); verdes.push([-5 - i * 2.2, q * 2.6 + (q > 0 ? 3.2 : 0), 'praca', ALT, 'arbusto']); }
  for (let i = 0, n = 0; i < 4000 && n < 190; i++) {
    const x = (RA() - .5) * 720, z = (RA() - .5) * 720, d = distVia(x, z); if (Math.max(Math.abs(x), Math.abs(z)) < 295 || d > -20 || vao(x, z, 15) || [...verdes, ...ficam].some(v => Math.hypot(v[0] - x, v[1] - z) < 5.5)) continue;
    const s = `bosque${Math.floor((x + 400) / 100)}_${Math.floor((z + 400) / 100)}`; verdes.push([x, z, s, -.12, sorte()]); n++; if (RA() < .5) verdes.push([x + 2.2, z + 1.4, s, -.12, 'arbusto']);
  }
  for (const l of [verdes, ficam]) for (let i = l.length; i--;) if (Math.abs(l[i][0] - casa.x) < 6.5 && Math.abs(l[i][1] - casa.z) < 5) l.splice(i, 1); // nada tapando a frente da casa
  setores.push(...plantar(cena, verdes, dirSol, solido)); setores.push(...palmeiras(cena, ficam, R, dirSol));
  const relva = FX.grama(cena, [[-10.2, -10.2, 16.4, 16.4], [-10.2, 10.2, 16.4, 16.4], [10.2, 10.2, 16.4, 16.4], [2.4, -10.2, .7, 16.4]]);
  // letreiros e lâmpadas seguem a hora
  for (const n of ['lojas', 'lojas2', 'luz', 'placas']) { const m = mats[n], f = m.emissiveIntensity; brilhos.push(() => m.emissiveIntensity = f * (n === 'placas' ? 1 : FX.clima.aceso.value)); }
  { const { x, z, s } = casa; zonas.push({ tipo: 'casa', nome: 'CASA', x: x + s * 2.25, z: z + s * 1.2 }); postes.push({ x: x + s * 1.2, y: 2.9, z: z - s * 2.6, chao: ALT, r: 3.4, k: .2 }); vagas.push([x - s * 3.35, z - s * 2.1, s > 0 ? 0 : Math.PI, 'sedan']); }
  return { casa, postes: [...postes, ...via.postes], brilhar() { for (const f of brilhos) f(); via.lampada.color.setRGB(5, 3.6, 2).multiplyScalar(Math.max(.12, FX.clima.aceso.value * .7)); }, mapa, zonas, lojas, vagas, relva, campo, becos, longe(x, z, nada) { for (const m of setores) { const c = m.boundingSphere || m.geometry.boundingSphere; m.visible = !nada && Math.hypot(c.center.x - x, c.center.z - z) - c.radius < CONFIG.qualidade.visao; } relva.visible = !nada && Math.hypot(x, z) < 85; via.atualizar(nada ? 0 : x, nada ? 0 : z); } };
}

function palmeiras(cena, pos, R, dirSol) {
  const partes = [], P = [], I = [], H = 7.4; // tronco curvo
  for (let j = 0; j <= 8; j++) for (let i = 0; i <= 7; i++) { const t = j / 8, a = i / 7 * Math.PI * 2, r = .24 - .1 * t + (j === 0 ? .1 : 0); P.push(Math.cos(a) * r + t * t * .7, t * H, Math.sin(a) * r); }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 7; i++) { const k = j * 8 + i; I.push(k, k + 8, k + 1, k + 1, k + 8, k + 9); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tg.setIndex(I); tg.computeVertexNormals();
  const NFO = CONFIG.qualidade.folhas; for (let f = 0; f < NFO; f++) {
    const g = new THREE.PlaneGeometry(NFO < 15 ? 1.3 : 1.05, 3.3, 2, NFO < 15 ? 4 : 6), p = g.attributes.position, sobe = f < NFO * .36 ? 1.0 : f < NFO * .7 ? .45 : -.15, giro = f * 2.4;
    for (let k = 0; k < p.count; k++) { const x = p.getX(k), t = 1 - (p.getY(k) / 3.3 + .5), c = sobe - t * 1.7; p.setXYZ(k, x, Math.sin((sobe + c) / 2) * t * 3.3 - Math.abs(x) * .45, Math.cos((sobe + c) / 2) * t * 3.3); }
    g.rotateY(giro); g.translate(.7, H, 0); g.computeVertexNormals(); const n = g.attributes.normal; for (let k = 0; k < n.count; k++) n.setXYZ(k, n.getX(k) * .4, Math.abs(n.getY(k)) * .6 + .5, n.getZ(k) * .4); partes.push(g);
  }
  const mt = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, roughness: 1 }), mc = new THREE.MeshStandardMaterial({ map: T.folha(), color: 0xc4c4b4, alphaTest: .4, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .55 }), copa = mergeGeometries(partes), o = new THREE.Object3D(), grupos = {}, malhas = []; FX.translucida(mc, dirSol);
  for (const p of pos) (grupos[p[2]] ??= []).push(p);
  for (const l of Object.values(grupos)) { // um grupo por setor: o que está fora da tela não é desenhado
    const tm = new THREE.InstancedMesh(tg, mt, l.length), cm = new THREE.InstancedMesh(copa, mc, l.length);
    l.forEach(([x, z, , y = ALT], i) => { o.position.set(x, y, z); o.rotation.y = R() * 6.3; o.scale.setScalar(.85 + R() * .45); o.updateMatrix(); tm.setMatrixAt(i, o.matrix); cm.setMatrixAt(i, o.matrix); solido(x, z, .5, .5, 8); });
    for (const m of [tm, cm]) { m.castShadow = true; m.receiveShadow = m === tm; m.computeBoundingSphere(); cena.add(m); malhas.push(m); }
  }
  return malhas;
}

// Volta em torno de uma quadra com cantos redondos. Devolve posição e direção.
export function volta(cx, cz, m, r, s, sentido) {
  const reta = 2 * (m - r), arco = Math.PI * r / 2, lado = reta + arco, total = lado * 4; s = ((s % total) + total) % total; if (sentido < 0) s = total - s;
  const k = Math.floor(s / lado), t = s - k * lado; let x, z, a;
  if (t < reta) { x = m; z = -m + r + t; a = 0; } else { const f = (t - reta) / r; x = m - r + Math.cos(f) * r; z = m - r + Math.sin(f) * r; a = -f; }
  const g = k * Math.PI / 2, c = Math.cos(g), n = Math.sin(g);
  return { x: cx + x * c - z * n, z: cz + x * n + z * c, a: a - g + (sentido < 0 ? Math.PI : 0) };
}
