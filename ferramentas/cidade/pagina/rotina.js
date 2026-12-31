// O que o povo faz além de andar: mexe no celular, fala ao telefone, para para conversar em dupla, fuma encostado, senta na lanchonete.
import * as THREE from 'three';
import { guia } from './pista.js';
const V = THREE.Vector3, sorte = (a, b) => a + Math.random() * (b - a), volta = a => Math.atan2(Math.sin(a), Math.cos(a));
const mat = new THREE.MeshStandardMaterial({ color: 0x1b1f24, roughness: .4 }), tela = new THREE.MeshStandardMaterial({ color: 0x9fd0e6, emissive: 0x4a88a4, roughness: .3 }), branco = new THREE.MeshStandardMaterial({ color: 0xf6f3ea, roughness: .8 }), brasa = new THREE.MeshBasicMaterial({ color: 0xff5a20 });
const fone = () => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.PlaneGeometry(.066, .14), tela); g.add(new THREE.Mesh(new THREE.BoxGeometry(.011, .15, .074), mat)); t.rotation.y = Math.PI / 2; t.position.x = .0062; g.add(t); return g; }, cigarro = () => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(.0045, .0045, .07, 6), branco), b = new THREE.Mesh(new THREE.CylinderGeometry(.0047, .0047, .007, 6), brasa); b.position.y = .038; g.add(a, b); return g; };
// encaixa o objeto na mão usando um quadro da animação, como no jogador
function objeto(corpo, k) {
  const c = corpo, n = k === 'cigarro' ? 'fuma' : k, f = { celular: 150, mensagem: 200, cigarro: 132 }[k], cl = c.D.clipes[n], o = c.o, palma = (l, a = .085, b = .035) => o[l + 'Hand'].localToWorld(new V(0, a, b)), g0 = [c.g.position.clone(), c.g.rotation.y];
  for (const q of [c.pernas, c.tronco]) { q.l.clear(); q.pede({ [n]: [1, f / (cl.fps || 30)] }, 1, 0); } c.g.position.set(0, 0, 0); c.g.rotation.set(0, 0, 0); c.inc.rotation.set(0, 0, 0); c.posar(0); c.mundo(); const g = k === 'cigarro' ? cigarro() : fone();
  if (k === 'celular') { g.position.copy(palma('Right')); g.rotation.set(-.45, 0, 0); } else if (k === 'mensagem') { const y = new V(0, .62, .78), x = new V(0, .78, -.62), z = new V().crossVectors(x, y); g.position.copy(palma('Left').add(palma('Right')).multiplyScalar(.5).add(new V(0, .035, .02))); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  else { const p = q => q.getWorldPosition(new V()); g.position.copy(p(o.RightHandIndex3)).add(p(o.RightHandMiddle3)).multiplyScalar(.5).add(new V(-.01, 0, .02)); g.quaternion.setFromUnitVectors(new V(0, 1, 0), new V(-.25, -.12, 1).normalize()); }
  g.updateMatrixWorld(true); o.RightHand.attach(g); c.pernas.l.clear(); c.tronco.l.clear(); c.ult = c.ultH = null; c.g.position.copy(g0[0]); c.g.rotation.y = g0[1]; g.traverse(m => { m.frustumCulled = false; }); return g;
}
const INI = { celular: 20, mensagem: 24, cigarro: 117 };
export function maos(p) { const l = p.J.leva, k = l && l.w > .5 && l.t * 15 > INI[l.k] ? l.k : null; if (p.tem === k) return; p.tem = k; const O = p.objs || (p.objs = {}); for (const n in O) O[n].visible = false; if (k) { (O[k] || (O[k] = objeto(p.corpo, k))).visible = true; } }
export const calmo = g => g.est === 'anda' || g.est === 'para' || g.est === 'senta' || g.est === 'olha' || g.est === 'responde';
let so = null; // quem está parado esperando alguém para conversar
// decide o que a pessoa que acabou de aparecer está fazendo
export function rotina(p, povo) {
  const K = p.J, h = povo.hora ?? 12, r = povo.chuva > .3 ? .9 : h > 6 && h < 8.6 ? (Math.random() < .6 ? .6 : Math.random()) : h > 19 || h < 2 ? Math.random() * .62 : Math.random(); K.leva = null; p.par = null; if (p.lei) return;
  if (so && (so === p || !so.vivo || so.est !== 'para' || so.par)) so = null;
  if (so && !povo.naTela(so.J.p.x, so.J.p.z) && Math.hypot(so.J.p.x - povo.J.p.x, so.J.p.z - povo.J.p.z) < 95 && r < .75) { const a = so.J.a, q = so.J.p; p.nasce(q.x + Math.sin(a) * 1.02, q.z + Math.cos(a) * 1.02, a + Math.PI); K.a = a + Math.PI; p.est = 'para'; p.quer = K.a; p.par = so; so.par = p; p.t = so.t = sorte(60, 140); p.fala = false; so.fala = true; p.vira = so.vira = 0; so = null; return; }
  if (r < .16) K.levar('mensagem'); else if (r < .28) K.levar('celular'); else if (r < .5) { // para na beira das casas, de lado para a rua
    const { x, z } = K.p, e = .6, gx = guia(x + e, z) - guia(x - e, z), gz = guia(x, z + e) - guia(x, z - e), l = Math.hypot(gx, gz) || 1, q = K.p.clone(); q.x -= gx / l * .7; q.z -= gz / l * .7; const Y = povo.mundo.solo(q.x, q.z), antes = q.clone(); povo.mundo.empurra(q, Y, .3); if (Math.hypot(q.x - antes.x, q.z - antes.z) > .05 || povo.mundo.gente.some(o => o !== p.sombra && Math.hypot(o.x - q.x, o.z - q.z) < 1.2)) return;
    K.p.x = q.x; K.p.z = q.z; K.y = Y; p.est = 'para'; p.t = sorte(40, 110); const rua = Math.atan2(gx, gz); if (r < .36) { K.a = p.quer = rua + sorte(-.4, .4); K.levar('cigarro'); } else if (r < .4) { K.a = p.quer = rua + Math.PI / 2 * (r < .38 ? 1 : -1); K.levar('mensagem'); } else { K.a = p.quer = rua + Math.PI / 2 * (r < .45 ? 1 : -1); so = p; } }
}
// quem está parado: fica no lugar, conversa em turnos, e uma hora vai embora
export function parado(p, dt) {
  const K = p.J, o = p.par; if (o && (!o.vivo || o.est !== 'para')) { p.par = null; p.t = Math.min(p.t, 2); }
  K.a += volta(p.quer - K.a) * (1 - Math.exp(-dt * 5)); if (p.par && p.fala && !K.ac) K.dancar('conversa'); if (p.par && p.fala && (p.vira += dt) > 6.5) { p.vira = 0; p.fala = false; o.fala = true; o.vira = Math.random() * 3; if (K.dancando) K.pararDanca(); }
  if ((p.t -= dt) < 0) { if (K.dancando) K.pararDanca(); if (K.leva) K.leva.sai = true; p.est = 'anda'; p.par = null; }
}
