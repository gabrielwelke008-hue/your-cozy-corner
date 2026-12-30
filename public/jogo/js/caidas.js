// Armas no chão: quem cai morto ou apagado solta a arma. O jogador pega; se demorar, alguém na rua pega.
import * as THREE from 'three';
import { GEO } from './armas.js';
import { bola } from './texturas.js';
import { CONFIG as C } from './config.js';

export function criarCaidas({ cena, piso, gente, som, avisar, luz }) {
  const l = [], MAX = 14, NOME = { pistola: 'a pistola', doze: 'a 12', fuzil: 'o fuzil' }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .35, envMapIntensity: 1.5 }), brilho = new THREE.MeshBasicMaterial({ map: bola('255,226,150'), transparent: true, depthWrite: false, opacity: .4, blending: THREE.AdditiveBlending }), disco = new THREE.PlaneGeometry(.75, .75).rotateX(-Math.PI / 2); let T = 0, pensa = 0;
  const some = o => { cena.remove(o.m, o.b); l.splice(l.indexOf(o), 1); };
  const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), livre = p => p.x !== undefined && !p.morto && !(p.chao > 0) && !p.plano && !p.pend;
  // arma: { id, pente, balas }. De onde sai: x, y, z, com um empurrão
  function soltar(arma, x, y, z, vx = 0, vz = 0, minha = false) {
    if (l.length >= MAX) some(l[0]); const m = new THREE.Mesh(GEO[arma.id], mat), b = new THREE.Mesh(disco, brilho); m.castShadow = true; m.position.set(x, y, z); m.rotation.set(0, Math.random() * 6.3, 0, 'YXZ'); b.visible = false; cena.add(m, b); const R = () => Math.random() - .5;
    const o = { arma: { balas: 0, ...arma }, m, b, x, z, y, vx: vx + R() * 1.2, vy: 1.4, vz: vz + R() * 1.2, gira: 5 + Math.random() * 5, t: 0, minha, para: false }; l.push(o); return o;
  }
  // Uma pessoa cai: solta o que tinha na mão
  function dePessoa(p) {
    const a = p.armaDe || (p.temArma || p.ladrao || p.cop && !p.soltou ? { id: 'pistola', pente: 4 + Math.floor(Math.random() * 8) } : null); if (!a) return; p.armaDe = null; p.temArma = false; p.soltou = true; p.pose = p.poseV = null; const v = p.o.PalmR.getWorldPosition(new THREE.Vector3()), e = p.empurrao || [0, 0, 0]; soltar(a, v.x, Math.max(v.y, .4), v.z, e[0] * .4, e[2] * .4);
  }
  function atualizar(dt, J, morto) {
    T += dt; brilho.opacity = .2 + Math.sin(T * 3.2) * .1;
    for (const o of [...l]) {
      o.t += dt; if (!o.para) { o.vy -= 9.8 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; const h = piso(o.x, o.z, o.y) + .035; o.m.rotation.z += (Math.PI / 2 - o.m.rotation.z) * Math.min(1, dt * 7); o.m.rotation.x += o.gira * dt; if (o.y <= h) { o.y = h; if (o.vy < -1.6) { o.vy *= -.28; o.gira *= .4; if (Math.hypot(o.x - J.x, o.z - J.z) < 25) som.passo(2); } else o.vy = 0; o.vx *= Math.exp(-9 * dt); o.vz *= Math.exp(-9 * dt); o.gira = 0; o.m.rotation.x *= Math.exp(-14 * dt); if (Math.hypot(o.vx, o.vz) < .05 && o.vy === 0 && Math.abs(o.m.rotation.x) < .02) { o.para = true; o.m.rotation.x = 0; o.m.rotation.z = Math.PI / 2; o.b.position.set(o.x, h + .01, o.z); o.b.visible = true; } } else if (o.m.rotation.x > Math.PI) o.m.rotation.x -= Math.PI * 2; o.m.position.set(o.x, o.y, o.z); }
      const d = Math.hypot(o.x - J.x, o.z - J.z); o.m.visible = d < 90; o.b.visible = o.para && d < 60; if (o.t > 300 || d > 400) some(o);
    }
    // quem está passando vê a arma e pega: só gente mais ousada, e só se o jogador não estiver em cima dela
    if ((pensa -= dt) > 0) return; pensa = 1; for (const o of l) { if (!o.para || o.quem || o.t < (o.minha ? 3 : 14) || !morto && D(o, J) < 3) continue; const p = gente.civis.filter(p => livre(p) && p.per.agressividade > .5 && D(p, o) < 16).sort((a, b) => D(a, o) - D(b, o))[0]; if (!p) continue; o.quem = p; let t = 0; gente.planejar(p, 'cena', { f: (p, dt) => { t += dt; if (!l.includes(o) || t > 14) { o.quem = null; p.plano = null; gente.planejar(p, 'voltar'); return; } if (gente.mover(p, o.x, o.z, 3, dt) > .7) return; p.armaDe = o.arma; p.temArma = true; some(o); som.pano(); if (D(p, J) < 45) avisar(o.minha ? `Pegaram ${o.arma.id === 'fuzil' ? 'seu fuzil' : o.arma.id === 'doze' ? 'sua 12' : 'sua pistola'}!` : `Alguém pegou ${NOME[o.arma.id]}`); gente.planejar(p, 'fugir', { x: J.x, z: J.z, dura: 6 }); } }); }
    for (const o of l) if (o.quem && (o.quem.morto || o.quem.chao > 0 || o.quem.plano?.tipo !== 'cena')) o.quem = null;
  }
  const perto = (J, r = 1.35) => { let m = null, md = r; for (const o of l) { const d = Math.hypot(o.x - J.x, o.z - J.z); if (d < md && Math.abs(o.y - J.y) < 1.2 && o.t > .4) { md = d; m = o; } } return m; };
  // O jogador pega. Já tem igual: fica com as balas. Mão ocupada por outra: troca.
  function pegar(o, armas, J) {
    const { id, pente, balas } = o.arma, T = C.armas[id], vaga = T.longa ? 'longa' : 'curta', tem = armas.A[vaga]; some(o); som.pano(); armas.A.balas[id] += balas; if (tem?.id === id) { armas.A.balas[id] += pente; return avisar(`+${pente + balas} balas`); }
    if (tem) { const q = armas.tirar(vaga); soltar(q, J.x + Math.sin(J.a) * .4, J.y + .9, J.z + Math.cos(J.a) * .4); } armas.por({ id, pente }); avisar(`Você pegou ${NOME[id]}`);
  }
  return { l, NOME, soltar, dePessoa, atualizar, perto, pegar };
}
