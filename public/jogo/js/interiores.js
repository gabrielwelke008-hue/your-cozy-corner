// Interior das lojas, dentro do próprio prédio. Há uma sala de cada tipo, montada na loja mais próxima antes de a porta abrir.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PLANTAS, PORTA } from './plantas.js';
import { luzInterna } from './efeitos.js';
import { tela, sorteio } from './texturas.js';
import { GEO } from './armas.js';
import { criarAtendente } from './personagem.js';

const Y = .175, ALT = 3.1;
function pinta(g, c) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

export function criarInteriores(cena, gltf, zonas) {
  const piso = tela(256, 256, (g, n) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d9d2c4' : '#c4bbaa'; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = '#a0988a'; g.lineWidth = 2; g.strokeRect(i * 64, j * 64, 64, 64); } });
  const tabua = tela(256, 256, (g) => { const r = sorteio(4); for (let i = 0; i < 8; i++) { const t = 62 + r() * 22; g.fillStyle = `rgb(${t + 28},${t + 4},${t - 18})`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 32, 256, 2); g.fillRect(r() * 256, i * 32, 2, 32); } });
  const freezer = tela(1024, 384, (g) => { const r = sorteio(9); for (let p = 0; p < 4; p++) { const x = p * 256; g.fillStyle = '#2b2f33'; g.fillRect(x, 0, 256, 384); g.fillStyle = '#dfeef2'; g.fillRect(x + 12, 12, 232, 360); for (let l = 0; l < 4; l++) { const y = 92 + l * 88; const c = ['#c8301f', '#2f7a3d', '#e08a1e', '#2c5fa8', '#7a3f8c', '#e8c832'][Math.floor(r() * 6)], c2 = ['#c8301f', '#2f7a3d', '#e08a1e', '#2c5fa8'][Math.floor(r() * 4)]; for (let i = 0; i < 9; i++) { g.fillStyle = i < 5 ? c : c2; const X = x + 18 + i * 25; g.fillRect(X, y - 48, 19, 48); g.fillRect(X + 6, y - 64, 7, 18); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(X, y - 34, 19, 13); } g.fillStyle = '#8f9aa0'; g.fillRect(x + 12, y, 232, 5); } g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + 150, 12); g.lineTo(x + 210, 12); g.lineTo(x + 90, 372); g.lineTo(x + 30, 372); g.fill(); g.fillStyle = '#b9c0c4'; g.fillRect(x + 228, 150, 8, 90); } });
  const rua = tela(512, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e9a08c'); q.addColorStop(.5, '#ffc680'); q.addColorStop(.7, '#a8705a'); q.addColorStop(1, '#584844'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(96,56,56,.55)'; for (const [x, a, l] of [[0, 90, 90], [100, 120, 60], [330, 100, 80], [420, 130, 92]]) g.fillRect(x, 175 - a, l, a); });
  const cartaz = { conveniencia: tela(512, 128, () => {}), armas: tela(512, 128, () => {}) }, escreve = (k, t, c = '#ffe9b8', f = '#b8281c') => { const g = k.image.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 512, 128); g.fillStyle = c; g.font = '76px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, 68, 490); k.needsUpdate = true; };
  const liso = luzInterna(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, envMapIntensity: .35 })), matArma = luzInterna(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .2, envMapIntensity: .6 })), luz = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.25) });

  function sala(nome, parede, chaoTex, monta) {
    const { W, D } = PLANTAS[nome];
    const g = new THREE.Group(), cx = [], casca = [], lampada = []; g.visible = false; cena.add(g);
    const caixa = (w, h, d, x, y, z, c, l = cx) => l.push(pinta(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c)), quadro = (mapa, w, h, x, y, z, ry, m = {}) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mapa, ...m })); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
    chaoTex.repeat.set(W / 3, D / 3); const f = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), luzInterna(new THREE.MeshStandardMaterial({ map: chaoTex, roughness: .45, envMapIntensity: .3 }))); f.receiveShadow = true; g.add(f);
    const m = PORTA.larg / 2, lf = W / 2 - m, xf = (W / 2 + m) / 2, frente = [[lf, .28, -xf, D / 2 + .14], [lf, .28, xf, D / 2 + .14]];
    for (const [w, d, x, z] of [[W, .08, 0, -D / 2 - .04], [.08, D, -W / 2 - .04, 0], [.08, D, W / 2 + .04, 0], ...frente]) { caixa(w, ALT, d, x, 0, z, parede, casca); caixa(w + (d < 1 ? 0 : .04), .14, d + (d < 1 ? .04 : 0), x, 0, z, 0x4a3a30, casca); }
    caixa(PORTA.larg, ALT - PORTA.alt, .28, 0, PORTA.alt, D / 2 + .14, parede, casca);
    caixa(W, .1, D, 0, ALT, 0, 0xe6dfd0, casca); for (const x of [-W / 4, W / 4]) for (const z of [-D / 4, D / 4]) caixa(1.5, .05, .3, x, ALT - .06, z, 0xffffff, lampada);
    // porta de vidro e vitrines dando para a rua
    for (const x of [-xf, xf]) { quadro(rua, 2.6, 1.6, x, 1.6, D / 2 - .012, Math.PI, { color: 0xd8d0c8 }); for (const q of [-1, 1]) caixa(.07, 1.74, .05, x + q * 1.33, .73, D / 2 - .01, 0x2a2a2c); for (const h of [.73, 2.4]) caixa(2.7, .07, .05, x, h, D / 2 - .01, 0x2a2a2c); }
    const s = { nome, g, W, D, y: Y, zona: null }; monta({ caixa, quadro, g, s, W, D });
    const mv = new THREE.Mesh(mergeGeometries(cx), liso), c = new THREE.Mesh(mergeGeometries(casca), liso); c.castShadow = mv.receiveShadow = c.receiveShadow = true; g.add(mv, c, new THREE.Mesh(mergeGeometries(lampada), luz)); return s;
  }
  const caixaRegistradora = (caixa, x, y, z) => { caixa(.36, .14, .34, x, y, z, 0x2c2d31); caixa(.3, .2, .06, x, y + .14, z, 0x3d4046); caixa(.24, .13, .02, x, y + .18, z + .035, 0x6fc7a0); };
  const salas = {
    conveniencia: sala('conveniencia', 0xe7d3ae, piso, ({ caixa, quadro, g, s, W, D }) => {
      const r = sorteio(12), cores = [0xc8301f, 0xe0a020, 0x2f7a3d, 0x2c5fa8, 0xe8dcc0, 0xd86a28, 0x7a3f8c];
      for (const x of [.9, 3.1]) { caixa(.9, .16, 4.2, x, 0, -.4, 0x5a5550); caixa(.06, 1.5, 4.2, x, 0, -.4, 0xcfc8ba); for (const y of [.16, .6, 1.02, 1.44]) { caixa(.86, .03, 4.2, x, y, -.4, 0x8d877c); if (y < 1.4) for (const q of [-1, 1]) for (let z = -2.35; z < 1.55; z += .24) { const c = cores[Math.floor((z + 4) * 1.3 + y * 5 + q) % 7], h = .2 + r() * .13; caixa(.2, h, .19, x + q * .25, y + .03, z, c); } } }
      const fr = quadro(freezer, 7.2, 2.35, 1, 1.2, -D / 2 + .52, 0, { color: 0xe8e8e8 }); fr.material.color.setScalar(1.05); caixa(7.4, 2.5, .5, 1, 0, -D / 2 + .25, 0x3a3e42);
      caixa(.75, 1.02, 3.6, -2.7, 0, -.2, 0x9c4a2c); caixa(.88, .06, 3.75, -2.7, 1.02, -.2, 0xe8dfcf); caixaRegistradora(caixa, -2.75, 1.08, -.1);
      caixa(.45, .42, .8, -2.65, 1.08, 1.05, 0xd8c9a4); for (let i = 0; i < 6; i++) caixa(.12, .08, .1, -2.55 + (i % 2) * .02, 1.5, .78 + i * .11, 0xc98a3c); for (let i = 0; i < 5; i++) caixa(.1, .16, .1, -2.5, 1.08, -1.6 + i * .16, cores[i]);
      caixa(.4, 2.2, 5, -W / 2 + .2, 0, -.6, 0x6b5644); for (const y of [.5, 1, 1.5, 1.9]) for (let z = -2.9; z < 1.7; z += .21) caixa(.16, .24, .15, -W / 2 + .46, y, z, cores[Math.floor(r() * 7)]);
      quadro(cartaz.conveniencia, 3, .75, -W / 2 + .45, 2.62, -.4, Math.PI / 2); s.camisa = 0xb8281c;
    }),
    armas: sala('armas', 0xb3aa98, tabua, ({ caixa, quadro, g, s, W, D }) => {
      caixa(6, 1, .75, 0, 0, -1.6, 0x8a5a38); caixa(6.2, .06, .9, 0, 1, -1.6, 0x2a2b2e); caixaRegistradora(caixa, 1.9, 1.06, -1.6);
      caixa(7.6, 1.9, .06, 0, .85, -D / 2 + .05, 0xc9a274); for (let i = 0; i < 9; i++) caixa(7.6, .012, .02, 0, 1 + i * .2, -D / 2 + .09, 0x7a5a3a);
      const expoe = (id, x, y, e = 1) => { const m = new THREE.Mesh(GEO[id], matArma); m.position.set(x, y, -D / 2 + .15); m.rotation.y = Math.PI / 2; m.scale.setScalar(e); g.add(m); }; for (const [id, x, y] of [['fuzil', -2.9, 2.25], ['fuzil', -.4, 2.25], ['doze', 1.9, 2.25], ['doze', -2.9, 1.75], ['fuzil', 1.9, 1.75], ['pistola', -.8, 1.75], ['pistola', -.1, 1.75], ['pistola', .6, 1.75]]) expoe(id, x, y);
      for (const q of [-1, 1]) { caixa(.5, 1.1, 2.6, q * (W / 2 - .3), 0, .4, 0x3a3d3a); for (let i = 0; i < 8; i++) caixa(.26, .16, .24, q * (W / 2 - .3), 1.1, -.7 + i * .3, i % 3 ? 0x5d6b3a : 0xb08a3c); }
      quadro(cartaz.armas, 3, .75, 0, 2.95 - .1, -D / 2 + .12, 0).scale.set(.8, .55, 1); s.camisa = 0x3f4a38;
    }),
  };
  for (const n in salas) { const s = salas[n], a = s.gente = criarAtendente(gltf, s.camisa, n === 'armas' ? 'h3' : 'm1'), [x, z, r] = PLANTAS[n].alto; luzInterna(a.malha.material); a.g.position.set(x, 0, z); a.g.rotation.y = r; s.g.add(a.g); }
  // Portas de todas as lojas: uma malha só, cada uma com o seu ângulo
  const P = [], L = PORTA.larg - .04, A = PORTA.alt - .03, pc = (w, h, d, x, y, z, c) => P.push(pinta(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)); for (const x of [.06, L - .06]) pc(.12, A, .06, x, A / 2, 0, 0x2e241c); for (const [y, h] of [[.16, .32], [A - .07, .14], [1.02, .1]]) pc(L, h, .06, L / 2, y, 0, 0x2e241c); pc(L - .2, A - .4, .02, L / 2, A / 2 + .1, 0, 0x33434b); for (const q of [-1, 1]) { pc(.035, .34, .035, L - .15, 1.12, q * .075, 0xd6b46a); pc(.03, .03, .06, L - .15, .98, q * .05, 0xd6b46a); pc(.03, .03, .06, L - .15, 1.26, q * .05, 0xd6b46a); }
  const portas = zonas.filter(z => z.porta), M = new THREE.InstancedMesh(mergeGeometries(P), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .3, metalness: .15, envMapIntensity: 1.2 }), portas.length), O = new THREE.Object3D(); M.castShadow = M.receiveShadow = true; M.frustumCulled = false; cena.add(M);
  function por(i) { const p = portas[i].porta; O.position.set(p.x - p.s * (PORTA.larg / 2 - .02), .175, p.z - p.s * .14); O.rotation.y = (p.s > 0 ? 0 : Math.PI) + p.ang; O.updateMatrix(); M.setMatrixAt(i, O.matrix); M.instanceMatrix.needsUpdate = true; } portas.forEach((_, i) => por(i));
  const o = { salas, portas, malhaPortas: M,
    // coloca a sala (e o atendente) dentro da loja z
    colocar(z, estado) { const s = salas[z.tipo]; if (s.zona === z) return s; const [bx, bz] = PLANTAS[z.tipo].balcao, cz = z.frente - z.s * (.3 + s.D / 2); s.zona = z; s.g.position.set(z.x, Y, cz); s.g.rotation.y = z.s > 0 ? 0 : Math.PI; s.g.visible = true; s.balcao = [z.x + z.s * bx, cz + z.s * bz]; s.gente.giro = s.g.rotation.y; s.gente.estado = estado; const g = cartaz[z.tipo]; escreve(g, z.nome); return s; },
    // [lado, fundo] do ponto em relação à porta; fundo > 0 é dentro
    local: (z, x, y) => [(x - z.x) * z.s, (z.frente - y) * z.s],
    dentroDe(x, y) { for (const n in salas) { const s = salas[n], z = s.zona; if (!z) continue; const [l, f] = o.local(z, x, y); if (f > .12 && f < s.D + .3 && Math.abs(l) < s.W / 2) return { zona: z, sala: s }; } return null; },
    puxador(z) { const p = z.porta, a = (p.s > 0 ? 0 : Math.PI) + p.ang, d = PORTA.larg - .19; return new THREE.Vector3(p.x - p.s * (PORTA.larg / 2 - .02) + Math.cos(a) * d, 1.28, p.z - p.s * .14 - Math.sin(a) * d); },
    mover(dt) { portas.forEach((z, i) => { const p = z.porta, alvo = p.quer ? 1.72 : 0; if (Math.abs(p.ang - alvo) < .002) { if (p.ang !== alvo) { p.ang = alvo; por(i); } return; } p.ang += (alvo - p.ang) * (1 - Math.exp(-(p.quer ? 9 : 4) * dt)); por(i); }); },
  };
  return o;
}
