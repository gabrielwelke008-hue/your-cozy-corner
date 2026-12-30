// Interior das lojas. As salas ficam longe da cidade e só aparecem quando você entra: por dentro o jogo fica mais leve.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { solido } from './mundo.js';
import { tela, sorteio } from './texturas.js';
import { GEO } from './armas.js';
import { criarAtendente } from './personagem.js';

const Y = -.12, ALT = 3.1;
function pinta(g, c) { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const k = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }

export function criarInteriores(cena, gltf, matArma) {
  const piso = tela(256, 256, (g, n) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#d9d2c4' : '#c4bbaa'; g.fillRect(i * 64, j * 64, 64, 64); g.strokeStyle = '#a0988a'; g.lineWidth = 2; g.strokeRect(i * 64, j * 64, 64, 64); } });
  const tabua = tela(256, 256, (g) => { const r = sorteio(4); for (let i = 0; i < 8; i++) { const t = 62 + r() * 22; g.fillStyle = `rgb(${t + 28},${t + 4},${t - 18})`; g.fillRect(0, i * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 32, 256, 2); g.fillRect(r() * 256, i * 32, 2, 32); } });
  const freezer = tela(1024, 384, (g) => { const r = sorteio(9); for (let p = 0; p < 4; p++) { const x = p * 256; g.fillStyle = '#2b2f33'; g.fillRect(x, 0, 256, 384); g.fillStyle = '#dfeef2'; g.fillRect(x + 12, 12, 232, 360); for (let l = 0; l < 4; l++) { const y = 92 + l * 88; const c = ['#c8301f', '#2f7a3d', '#e08a1e', '#2c5fa8', '#7a3f8c', '#e8c832'][Math.floor(r() * 6)], c2 = ['#c8301f', '#2f7a3d', '#e08a1e', '#2c5fa8'][Math.floor(r() * 4)]; for (let i = 0; i < 9; i++) { g.fillStyle = i < 5 ? c : c2; const X = x + 18 + i * 25; g.fillRect(X, y - 48, 19, 48); g.fillRect(X + 6, y - 64, 7, 18); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(X, y - 34, 19, 13); } g.fillStyle = '#8f9aa0'; g.fillRect(x + 12, y, 232, 5); } g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x + 150, 12); g.lineTo(x + 210, 12); g.lineTo(x + 90, 372); g.lineTo(x + 30, 372); g.fill(); g.fillStyle = '#b9c0c4'; g.fillRect(x + 228, 150, 8, 90); } });
  const rua = tela(512, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#e9a08c'); q.addColorStop(.5, '#ffc680'); q.addColorStop(.7, '#a8705a'); q.addColorStop(1, '#584844'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(96,56,56,.55)'; for (const [x, a, l] of [[0, 90, 90], [100, 120, 60], [330, 100, 80], [420, 130, 92]]) g.fillRect(x, 175 - a, l, a); });
  const cartaz = tela(512, 128, () => {}), escreve = (t, c = '#ffe9b8', f = '#b8281c') => { const g = cartaz.image.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 512, 128); g.fillStyle = c; g.font = '76px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 256, 68, 490); cartaz.needsUpdate = true; };
  const liso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }), luz = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.42, 1.25) });

  function sala(nome, X, W, D, parede, chaoTex, monta) {
    const g = new THREE.Group(), cx = [], casca = [], lampada = [], Z = 2000; g.position.set(X, Y, Z); g.visible = false; cena.add(g);
    const caixa = (w, h, d, x, y, z, c, l = cx) => l.push(pinta(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c)), bloco = (x, z, w, d, h) => solido(X + x, Z + z, w, d, Y + h), quadro = (mapa, w, h, x, y, z, ry, m = {}) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: mapa, ...m })); p.position.set(x, y, z); p.rotation.y = ry; g.add(p); return p; };
    chaoTex.repeat.set(W / 3, D / 3); const f = new THREE.Mesh(new THREE.PlaneGeometry(W, D).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: chaoTex, roughness: .45 })); f.receiveShadow = true; g.add(f);
    for (const [w, d, x, z] of [[W + .6, .3, 0, -D / 2 - .15], [W + .6, .3, 0, D / 2 + .15], [.3, D, -W / 2 - .15, 0], [.3, D, W / 2 + .15, 0]]) { caixa(w, ALT, d, x, 0, z, parede, casca); caixa(w + (d < 1 ? -.62 : .04), .14, d + (d < 1 ? .04 : 0), x, 0, z, 0x4a3a30, casca); bloco(x, z, w, d, 6); }
    caixa(W, .1, D, 0, ALT, 0, 0xe6dfd0, casca); for (const x of [-W / 4, W / 4]) for (const z of [-D / 4, D / 4]) caixa(1.5, .05, .3, x, ALT - .06, z, 0xffffff, lampada);
    // porta de vidro e vitrines dando para a rua
    quadro(rua, 1.7, 2.4, 0, 1.2, D / 2 - .02, Math.PI, { color: 0xd8d0c8 }); for (const x of [-W / 2 + 1.9, W / 2 - 1.9]) quadro(rua, 2.6, 1.6, x, 1.6, D / 2 - .02, Math.PI, { color: 0xd8d0c8 }); for (const x of [-.9, 0, .9]) caixa(.08, 2.45, .08, x, 0, D / 2 - .04, 0x2a2a2c); caixa(1.9, .1, .08, 0, 2.42, D / 2 - .04, 0x2a2a2c);
    const s = { nome, g, X, Z, W, D, y: Y, entrada: [X, Z + D / 2 - 1.9], porta: [X, Z + D / 2 - .6] }; monta({ caixa, bloco, quadro, g, s, W, D });
    const m = new THREE.Mesh(mergeGeometries(cx), liso); m.castShadow = m.receiveShadow = true; const c = new THREE.Mesh(mergeGeometries(casca), liso); c.receiveShadow = true; g.add(m, c, new THREE.Mesh(mergeGeometries(lampada), luz)); return s;
  }
  const caixaRegistradora = (caixa, x, y, z) => { caixa(.36, .14, .34, x, y, z, 0x2c2d31); caixa(.3, .2, .06, x, y + .14, z, 0x3d4046); caixa(.24, .13, .02, x, y + .18, z + .035, 0x6fc7a0); };
  const salas = {
    conveniencia: sala('conveniencia', 1500, 11, 9, 0xe7d3ae, piso, ({ caixa, bloco, quadro, g, s, W, D }) => {
      const r = sorteio(12), cores = [0xc8301f, 0xe0a020, 0x2f7a3d, 0x2c5fa8, 0xe8dcc0, 0xd86a28, 0x7a3f8c];
      for (const x of [.6, 3.2]) { caixa(.9, .16, 4.2, x, 0, -.4, 0x5a5550); caixa(.06, 1.5, 4.2, x, 0, -.4, 0xcfc8ba); bloco(x, -.4, .95, 4.2, 1.5); for (const y of [.16, .6, 1.02, 1.44]) { caixa(.86, .03, 4.2, x, y, -.4, 0x8d877c); if (y < 1.4) for (const q of [-1, 1]) for (let z = -2.35; z < 1.55; z += .24) { const c = cores[Math.floor((z + 4) * 1.3 + y * 5 + q) % 7], h = .2 + r() * .13; caixa(.2, h, .19, x + q * .25, y + .03, z, c); } } }
      const fr = quadro(freezer, 7.6, 2.35, 1.4, 1.2, -D / 2 + .52, 0, { color: 0xe8e8e8 }); fr.material.color.setScalar(1.05); caixa(7.8, 2.5, .5, 1.4, 0, -D / 2 + .25, 0x3a3e42); bloco(1.4, -D / 2 + .25, 7.8, .55, 2.5);
      caixa(.75, 1.02, 3.6, -3.1, 0, -.2, 0x9c4a2c); caixa(.88, .06, 3.75, -3.1, 1.02, -.2, 0xe8dfcf); bloco(-3.1, -.2, .88, 3.75, 1.1); caixaRegistradora(caixa, -3.15, 1.08, -.1);
      caixa(.45, .42, .8, -3.05, 1.08, 1.05, 0xd8c9a4); for (let i = 0; i < 6; i++) caixa(.12, .08, .1, -2.95 + (i % 2) * .02, 1.5, .78 + i * .11, 0xc98a3c); for (let i = 0; i < 5; i++) caixa(.1, .16, .1, -2.9, 1.08, -1.6 + i * .16, cores[i]);
      caixa(.4, 2.2, 5, -W / 2 + .2, 0, -.6, 0x6b5644); for (const y of [.5, 1, 1.5, 1.9]) for (let z = -2.9; z < 1.7; z += .21) caixa(.16, .24, .15, -W / 2 + .46, y, z, cores[Math.floor(r() * 7)]); bloco(-W / 2 + .2, -.6, .45, 5, 2.2);
      quadro(cartaz, 3, .75, -W / 2 + .45, 2.62, -.4, Math.PI / 2); s.balcao = [s.X - 2.2, s.Z - .1]; s.alto = [s.X - 4.05, s.Z - .1, Math.PI / 2]; s.camisa = 0xb8281c;
    }),
    armas: sala('armas', 1560, 10, 8, 0xb3aa98, tabua, ({ caixa, bloco, quadro, g, s, W, D }) => {
      caixa(6.4, 1, .75, 0, 0, -1.6, 0x8a5a38); caixa(6.6, .06, .9, 0, 1, -1.6, 0x2a2b2e); bloco(0, -1.6, 6.6, .9, 1.06); caixaRegistradora(caixa, 1.9, 1.06, -1.6);
      caixa(7.6, 1.9, .06, 0, .85, -D / 2 + .05, 0xc9a274); for (let i = 0; i < 9; i++) caixa(7.6, .012, .02, 0, 1 + i * .2, -D / 2 + .09, 0x7a5a3a);
      const expoe = (id, x, y, e = 1) => { const m = new THREE.Mesh(GEO[id], matArma); m.position.set(x, y, -D / 2 + .15); m.rotation.y = Math.PI / 2; m.scale.setScalar(e); g.add(m); }; for (const [id, x, y] of [['fuzil', -2.9, 2.25], ['fuzil', -.4, 2.25], ['doze', 1.9, 2.25], ['doze', -2.9, 1.75], ['fuzil', 1.9, 1.75], ['pistola', -.8, 1.75], ['pistola', -.1, 1.75], ['pistola', .6, 1.75]]) expoe(id, x, y);
      for (const q of [-1, 1]) { caixa(.5, 1.1, 2.6, q * (W / 2 - .3), 0, .4, 0x3a3d3a); bloco(q * (W / 2 - .3), .4, .55, 2.6, 1.1); for (let i = 0; i < 8; i++) caixa(.26, .16, .24, q * (W / 2 - .3), 1.1, -.7 + i * .3, i % 3 ? 0x5d6b3a : 0xb08a3c); }
      quadro(cartaz, 3, .75, 0, 2.95 - .1, -D / 2 + .12, 0).scale.set(.8, .55, 1); s.balcao = [s.X, s.Z - .7]; s.alto = [s.X + .7, s.Z - 2.75, 0]; s.camisa = 0x3f4a38;
    }),
  };
  for (const s of Object.values(salas)) { const a = s.gente = criarAtendente(gltf, s.camisa); a.g.position.set(s.alto[0] - s.X, 0, s.alto[1] - s.Z); a.g.rotation.y = s.alto[2]; s.g.add(a.g); }
  return { salas, escreve };
}
