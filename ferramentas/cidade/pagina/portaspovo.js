// Portas dos prédios por onde o povo entra: a folha do lado do puxador abre para fora, deixa ver o escuro lá de dentro e fecha sozinha.
// O desenho do prédio não muda: a folha de verdade aparece por cima da desenhada só enquanto está em uso.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
const MAX = 6, ABERTA = 1.42, caixa = (x0, x1, y0, y1, z, cor) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z * 2).translate((x0 + x1) / 2, (y0 + y1) / 2, 0), n = g.attributes.position.count, C = new Float32Array(n * 3).fill(cor); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); return g; };
export function criarPortasPovo({ cena, noite, som, J }) {
  // folha com dobradiça em x = 0 e o puxador em x = -1 (larga e alta 1, a escala dá o tamanho)
  const moldura = mergeGeometries([caixa(-.09, 0, 0, 1, .028, 1), caixa(-1, -.91, 0, 1, .028, 1), caixa(-.91, -.09, 0, .08, .028, 1), caixa(-.91, -.09, .964, 1, .028, 1)]), vidro = new THREE.BoxGeometry(.82, .885, .012).translate(-.5, .522, 0), barra = mergeGeometries([1, -1].map(s => caixa(-.885, -.855, .3, .53, .014, .85).translate(0, 0, s * .075)));
  const quadro = document.createElement('canvas'); quadro.width = 64; quadro.height = 128; { const c = quadro.getContext('2d'), f = c.createLinearGradient(0, 0, 0, 128); f.addColorStop(0, '#2b2620'); f.addColorStop(.62, '#4a4034'); f.addColorStop(.64, '#2a2520'); f.addColorStop(1, '#6a5c48'); c.fillStyle = f; c.fillRect(0, 0, 64, 128); c.fillStyle = '#15120f'; c.fillRect(8, 30, 16, 52); c.fillStyle = '#7d6a4c'; c.fillRect(34, 20, 20, 14); c.fillStyle = '#1b1814'; c.fillRect(30, 66, 30, 20); }
  const mapa = new THREE.CanvasTexture(quadro); mapa.colorSpace = THREE.SRGBColorSpace; const mF = new THREE.MeshBasicMaterial({ map: mapa }), gF = new THREE.PlaneGeometry(1, 1).translate(-.5, .5, 0), mV = new THREE.MeshPhysicalMaterial({ color: 0x9fb4b8, roughness: .05, metalness: 0, transparent: true, opacity: .2, envMapIntensity: 1.4, side: THREE.DoubleSide }), mB = new THREE.MeshStandardMaterial({ color: 0xd9c48a, metalness: .9, roughness: .3, vertexColors: true });
  const L = Array.from({ length: MAX }, () => { const g = new THREE.Group(), f = new THREE.Group(), m = new THREE.Mesh(moldura, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .1 })), fundo = new THREE.Mesh(gF, mF); m.castShadow = true; f.add(m, new THREE.Mesh(vidro, mV), new THREE.Mesh(barra, mB)); f.position.z = .05; g.add(fundo, f); g.visible = false; cena.add(g); return { g, f, m, d: null, ang: 0, v: 0, t: 0 }; });
  return {
    L, livre: d => !L.some(l => l.d === d) && L.some(l => !l.d),
    // d.g: { w, h, y, cor, fundo } — largura da folha, altura, chão e quanto a porta fica recuada
    abre(d) { const l = L.find(l => !l.d); if (!l) return false; const q = d.g, s = Math.sin(d.a), c = Math.cos(d.a); l.d = d; l.t = 0; l.ang = l.v = 0; l.bateu = false; l.g.position.set(d.x - s * (q.fundo - .035) + c * q.w, q.y, d.z - c * (q.fundo - .035) - s * q.w); l.g.rotation.y = d.a; l.g.scale.set(q.w, q.h, 1); l.m.material.color.setRGB(...q.cor.map(x => x * .4)); l.g.visible = true; if (Math.hypot(d.x - J.p.x, d.z - J.p.z) < 12) som(.45); return true; },
    passa(d) { const l = L.find(l => l.d === d && l.t > .5 && l.t < 2.1); if (l) l.t = Math.min(l.t, 1); return !!l; }, // quem vem logo atrás aproveita a porta aberta
    solta(d) { const l = L.find(l => l.d === d); if (l) l.t = Math.max(l.t, 1.5); },
    passo(dt) { mF.color.setScalar(.25 + 1.5 * noite.value.x); for (const l of L) if (l.d) { l.t += dt; const alvo = l.t < 1.9 ? ABERTA : 0; l.v += ((alvo - l.ang) * (alvo ? 22 : 9) - l.v * (alvo ? 8.5 : 4.6)) * dt; l.ang += l.v * dt; if (!alvo && l.ang < .01) { if (Math.hypot(l.d.x - J.p.x, l.d.z - J.p.z) < 12) som(.6); l.d = null; l.ang = 0; l.g.visible = false; continue; } l.f.scale.z = 1; l.f.rotation.y = l.ang; } },
  };
}
