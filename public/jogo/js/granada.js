// Granada: mira com o arco, joga, quica e explode. Machuca gente, amassa carro e derruba muro e caixote.
import * as THREE from 'three';
import { perto } from './mundo.js';
import { noChao, ORDEM } from './efeitos.js';
import { tela } from './texturas.js';
import { altura } from './relevo.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = Math.random, G = 13;
export function criarGranada({ cena, J, cam, heroi, gente, frota, quebra, som, golpes, piso, clarao, livre, aoFerir, aoExplodir, ferirJogador }) {
  const c1 = new THREE.SphereGeometry(.042, 10, 8).scale(1, 1.22, 1), mat = new THREE.MeshStandardMaterial({ color: 0x3c4a2a, roughness: .7 }), aco = new THREE.MeshStandardMaterial({ color: 0x9a9a92, roughness: .4, metalness: .6 }), nova = () => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CylinderGeometry(.017, .017, .03, 8).translate(0, .06, 0), aco), a = new THREE.Mesh(new THREE.BoxGeometry(.012, .075, .02).rotateZ(-.35).translate(.034, .04, 0), aco); g.add(new THREE.Mesh(c1, mat), t, a); g.visible = false; g.traverse(m => { m.castShadow = true; m.frustumCulled = false; }); cena.add(g); return g; };
  const vivas = [...Array(4)].map(() => ({ g: nova(), p: V(), v: V(), t: 0, on: false })), mao = nova();
  const fogo = [...Array(2)].map(() => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), new THREE.MeshBasicMaterial({ color: 0xffc070, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); m.visible = false; m.frustumCulled = false; cena.add(m); return { m, t: 9 }; });
  const queimado = tela(128, 128, g => { const q = g.createRadialGradient(64, 64, 4, 64, 64, 62); q.addColorStop(0, 'rgba(12,10,9,.9)'); q.addColorStop(.45, 'rgba(20,17,15,.65)'); q.addColorStop(1, 'rgba(20,17,15,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); }), marcas = [...Array(5)].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6, 6, 6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: queimado, transparent: true, depthWrite: false, roughness: 1 })); noChao(m, ORDEM.mancha); m.visible = false; cena.add(m); return m; });
  // arco pontilhado do arremesso
  const N = 22, ag = new THREE.BufferGeometry(); ag.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); const arco = new THREE.Points(ag, new THREE.PointsMaterial({ color: 0xffffff, size: 6, sizeAttenuation: false, transparent: true, opacity: .85, depthWrite: false, fog: false })); arco.frustumCulled = false; arco.visible = false; cena.add(arco);
  let km = 0, prepara = 0; const o = { naMao: false, vivas }, d = V(), q = V();
  function saida(v) { cam.getWorldDirection(d); const f = Math.hypot(d.x, d.z) || 1, c = Math.min(1, 1 + d.y * .4); v.set(d.x / f * 12.5 * c, 5 + d.y * 12, d.z / f * 12.5 * c); return q.set(J.x + d.x / f * .5, J.y + 1.55, J.z + d.z / f * .5); }
  o.jogar = () => { if (prepara > 0) return false; const g = vivas.find(g => !g.on); if (!g) return false; prepara = .75; g.espera = .16; g.on = true; g.t = 2.6; J.a = Math.atan2(d.x, d.z); heroi.soco(); return true; };
  function bate(g, dt) {
    g.v.y -= G * dt; const x0 = g.p.x, z0 = g.p.z, vel = g.v.length(); g.p.addScaledVector(g.v, dt);
    for (const b of perto(g.p.x, g.p.z)) { if (g.p.y > b.y || b.y0 > g.p.y || g.p.x < b.x0 || g.p.x > b.x1 || g.p.z < b.z0 || g.p.z > b.z1) continue; if (g.p.y > b.y - .25 && g.v.y < 0) continue; if (x0 < b.x0 || x0 > b.x1) { g.v.x *= -.45; g.p.x = x0; } else { g.v.z *= -.45; g.p.z = z0; } g.v.y *= .7; if (vel > 2) som.quica?.(Math.min(1, vel / 12)); }
    const h = piso(g.p.x, g.p.z, g.p.y + .1) + .05; if (g.p.y < h) { g.p.y = h; if (g.v.y < -1.2) som.quica?.(Math.min(1, -g.v.y / 9)); g.v.y *= g.v.y < -1 ? -.36 : 0; const a = Math.exp(-(Math.abs(g.v.y) < .2 ? 3.4 : 1.2) * .12); g.v.x *= a; g.v.z *= a; }
    g.g.position.copy(g.p); g.g.rotation.x += g.v.z * dt * 6; g.g.rotation.z -= g.v.x * dt * 6;
  }
  o.explodir = (x, y, z) => {
    const f = fogo.find(f => f.t > .3) || fogo[0]; f.t = 0; f.m.position.set(x, y + .5, z); f.m.visible = true; clarao(x, y + 1.4, z); const dj = Math.hypot(J.x - x, J.z - z), n = 1 / (1 + dj / 14); som.explosao?.(n); golpes.tranco(Math.min(.5, 1.1 * n * n), .1 * n);
    for (let i = 0; i < 18; i++) { const a = R() * 6.3, v = 1 + R() * 5; frota.solta(x, y + .3, z, Math.cos(a) * v, 1 + R() * 6, Math.sin(a) * v, 3, .35 + R() * .35, [1, .42 + R() * .36, .12, .95], 320, 500 + R() * 500); } for (let i = 0; i < 18; i++) { const a = R() * 6.3, v = .6 + R() * 2.4, e = .1 + R() * .16; frota.solta(x + Math.cos(a) * .6, y + .4, z + Math.sin(a) * .6, Math.cos(a) * v, 1 + R() * 2.6, Math.sin(a) * v, -.25, 1.8 + R() * 2.2, [e, e * .95, e * .9, .62], 420, 1500); }
    for (let i = 0; i < 20; i++) { const a = R() * 6.3, v = 5 + R() * 9; frota.solta(x, y + .2, z, Math.cos(a) * v, 2 + R() * 7, Math.sin(a) * v, 14, 1.1, i % 2 ? [1, .8, .4, 1] : [.22, .2, .18, 1], 26, 4); }
    const h = piso(x, z, y + .3); if (y - h < .8) { const m = marcas[km = (km + 1) % marcas.length]; m.position.set(x, h + .02, z); m.rotation.y = R() * 6; m.visible = true; }
    for (const p of gente.lista) { if (p.x === undefined || p.x > 900 || p.morto) continue; const dx = p.x - x, dz = p.z - z, l = Math.hypot(dx, dz); if (l > 8.5 || l > 2 && !livre(x, z, p.x, p.z)) continue; const k = 1 - l / 8.5, u = l || 1; p.empurrao = [dx / u * (2 + 8 * k), 2 + 4 * k, dz / u * (2 + 8 * k)]; const e = p.empurrao; gente.ferir(p, 170 * k, { x, z }, false); if (!(p.chao > 0)) gente.derrubar(p, 6, e); p.empurrao = null; aoFerir?.(p); }
    if (dj < 8 && Math.abs(J.y - y) < 4 && (dj < 2 || livre(x, z, J.x, J.z))) ferirJogador(95 * (1 - dj / 8), { x, z }); frota.explodir(x, z, 7);
    for (const m of quebra.muros) { if (Math.hypot(m.x - x, m.z - z) > 7) continue; for (const s of m.cel) { if (!s.vivo) continue; const u = s.c[0] - m.w / 2, px = m.ao ? m.x : m.x + u, pz = m.ao ? m.z + u : m.z, dd = Math.hypot(px - x, (m.y0 || 0) + s.c[1] - y, pz - z); if (dd < 2.7) quebra.atingir({ muro: m, cel: s }, V(px - x, .5, pz - z).normalize(), 9); } }
    for (const c of quebra.caixas) if (c.vida > 0 && Math.hypot(c.x - x, c.z - z) < 4) quebra.baterCaixa(c, V(c.x - x, .4, c.z - z).normalize(), 9); aoExplodir?.(x, z);
  };
  o.atualizar = (dt, mostra) => {
    prepara = Math.max(0, prepara - dt); mao.visible = o.naMao && mostra && !(prepara > .1); if (mao.visible) { const w = heroi.osso.WristR, m = heroi.osso.Middle1R || w; w.getWorldPosition(mao.position); m.getWorldPosition(q); mao.position.lerp(q, .9); mao.position.y -= .035; mao.rotation.y = J.a; }
    arco.visible = o.naMao && mostra && prepara <= 0; if (arco.visible) { const v = V(), p = saida(v), a = ag.attributes.position; let fim = false; for (let i = 0; i < N; i++) { const t = (i + 1.5) * .062, x = p.x + v.x * t, z = p.z + v.z * t; let y = p.y + v.y * t - G * t * t / 2; if (fim || y < piso(x, z, y + .3)) { fim = true; y = -50; } a.setXYZ(i, x, y, z); } a.needsUpdate = true; }
    for (const g of vivas) { if (!g.on) continue; if (g.espera > 0) { if ((g.espera -= dt) <= 0) { g.p.copy(saida(g.v)); g.v.x += J.vx * .5; g.v.z += J.vz * .5; g.g.visible = true; som.vento(); } continue; } bate(g, dt); if ((g.t -= dt) <= 0) { g.on = g.g.visible = false; o.explodir(g.p.x, g.p.y, g.p.z); } }
    for (const f of fogo) { if (f.t > .3) continue; f.t += dt; const k = Math.min(1, f.t / .3); f.m.scale.setScalar(.4 + 3.4 * Math.sqrt(k)); f.m.material.opacity = (1 - k) * .9; if (k >= 1) f.m.visible = false; }
  };
  return o;
}
