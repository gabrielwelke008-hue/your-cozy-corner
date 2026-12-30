// O que se vê num tiro: clarão na boca da arma, bala riscando o ar, faísca, poeira, furo e cápsula caindo.
import * as THREE from 'three';
const pinta = (n, f) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n / 2); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; };
const redondo = (x, m, cores) => { const g = x.createRadialGradient(m, m, 0, m, m, m); for (const [p, c] of cores) g.addColorStop(p, c); x.fillStyle = g; x.fillRect(0, 0, m * 2, m * 2); };
export function criarEfeitos(cena) {
  const fogo = pinta(128, (x, m) => { x.translate(m, m); for (let i = 0; i < 7; i++) { x.rotate(Math.PI * 2 / 7); const l = m * (i % 2 ? .95 : .66), g = x.createLinearGradient(0, 0, l, 0); g.addColorStop(0, '#fff6cf'); g.addColorStop(.45, '#ffb52e'); g.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(0, -m * .17); x.lineTo(l, 0); x.lineTo(0, m * .17); x.fill(); } x.setTransform(1, 0, 0, 1, 0, 0); redondo(x, m, [[0, '#ffffff'], [.2, '#fff0b0'], [.42, 'rgba(255,160,40,.55)'], [.75, 'rgba(255,110,20,0)']]); });
  const po = pinta(64, (x, m) => redondo(x, m, [[0, 'rgba(255,255,255,.95)'], [.5, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]));
  const sp = (map, color) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, toneMapped: false })); s.visible = false; cena.add(s); return s; }, malha = (g, m) => { const o = new THREE.Mesh(g, m); o.visible = false; cena.add(o); return o; };
  const roda = (n, faz) => { const L = Array.from({ length: n }, faz); let i = 0; return { L, pega: () => L[i++ % n] }; };
  const clarao = sp(fogo, 0xffffff), basico = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, toneMapped: false, depthWrite: opacity === 1 });
  const nucleo = basico(0xfff3b0), brilho = basico(0xff8a14, .6), tubo = new THREE.CylinderGeometry(1, .25, 1, 8).rotateX(Math.PI / 2);
  const balas = roda(8, () => { const g = new THREE.Group(), a = new THREE.Mesh(tubo, nucleo), b = new THREE.Mesh(tubo, brilho); a.scale.set(.016, .016, 1); b.scale.set(.042, .042, 1.08); g.add(a, b); g.visible = false; cena.add(g); return g; });
  const fumos = roda(14, () => sp(po, 0xffffff)), fagulhas = roda(28, () => malha(new THREE.BoxGeometry(.022, .022, .11), basico(0xffa32b))), capsulas = roda(10, () => malha(new THREE.CylinderGeometry(.011, .011, .042, 6), new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: .7, roughness: .35 }))), furos = roda(40, () => malha(new THREE.CircleGeometry(.05, 14), new THREE.MeshBasicMaterial({ color: 0x14181c, polygonOffset: true, polygonOffsetFactor: -2 })));
  const q = new THREE.Vector3(), r = () => Math.random() - .5;
  const fumo = (p, cor, t, de, ate, op) => { const s = fumos.pega(); s.position.copy(p); s.material.color.set(cor); Object.assign(s.userData, { t: 0, d: t, de, ate, op }); s.scale.setScalar(de); s.material.opacity = op; s.visible = true; };
  const bate = u => { // a bala chegou
    if (!u.acerta) return; fumo(u.fim, u.alvo ? 0xffd9a0 : 0x8b857a, .55, .16, .75, .85); for (let i = 0; i < 7; i++) { const f = fagulhas.pega(); f.position.copy(u.fim); f.userData.v = new THREE.Vector3(r() * 5 + u.n.x * 3, 1 + Math.random() * 3 + u.n.y * 2, r() * 5 + u.n.z * 3); f.userData.t = .28 + Math.random() * .15; f.visible = true; }
    const m = furos.pega(); (u.alvo || cena).attach(m); m.position.copy(u.fim).addScaledVector(u.n, .012); if (u.alvo) u.alvo.worldToLocal(m.position); m.rotation.set(0, 0, 0); m.lookAt(q.copy(u.fim).addScaledVector(u.n, 2)); m.scale.setScalar(1.3); m.visible = true; if (u.alvo) u.alvo.userData.g = 1; };
  const nevoas = roda(16, () => sp(po, 0xf4f4f2));
  return {
    // fumaça de cigarro: fio fino na ponta ou baforada da boca
    nevoa(p, v, forte) { const s = nevoas.pega(); s.position.copy(p); Object.assign(s.userData, { t: 0, d: forte ? 1.5 : 1.1, v: v.clone(), ate: forte ? .42 : .1, de: forte ? .05 : .012, op: forte ? .42 : .3 }); s.visible = true; },
    clarao, balas: balas.L,
    impacto(p, f) { fumo(p, 0xf2e6d2, .22 + f * .04, .12, .3 + f * .13, .8); },
    tiro(boca, fim, { forte, acerta, alvo, n, lado }) {
      clarao.position.copy(boca); clarao.material.rotation = Math.random() * 6; clarao.scale.setScalar((forte ? .62 : .5) * (.85 + Math.random() * .3)); clarao.userData.t = .07; clarao.visible = true; fumo(boca, 0xe9e9e4, .5, .1, .42, .5);
      const b = balas.pega(), u = b.userData; u.de = boca.clone(); u.fim = fim.clone(); u.l = boca.distanceTo(fim); u.k = 0; u.novo = true; u.acerta = acerta; u.alvo = alvo; u.n = n; b.lookAt(0, 0, 0); b.position.copy(boca); b.lookAt(fim); b.visible = true;
      const c = capsulas.pega(); c.position.copy(boca).addScaledVector(q.copy(fim).sub(boca).normalize(), forte ? -.7 : -.12); c.userData.v = lado.clone().multiplyScalar(1.5 + Math.random()).setY(1.8 + Math.random() * .8); c.userData.t = 2.5; c.visible = true;
    },
    passo(dt, chao, boca, olho) { const d = Math.min(dt, .034), longe = p => Math.max(1, p.distanceTo(olho) / 5); if (clarao.visible && boca) clarao.position.copy(boca); // num engasgo o efeito ainda aparece
      if (clarao.visible && (clarao.userData.t -= d) < 0) clarao.visible = false;
      for (const b of balas.L) if (b.visible) { const u = b.userData; if (u.k >= u.l) { b.visible = false; bate(u); continue; } u.k = u.novo ? Math.min(u.l, 2.2) : Math.min(u.l, u.k + 70 * d); u.novo = false; const t = Math.max(0, u.k - 3.4), l = Math.max(.05, u.k - t); b.position.lerpVectors(u.de, u.fim, (t + l / 2) / (u.l || 1)); const g = longe(b.position); b.scale.set(g, g, l); }
      for (const s of fumos.L) if (s.visible) { const u = s.userData; u.t += d; const k = u.t / u.d; if (k >= 1) { s.visible = false; continue; } s.scale.setScalar((u.de + (u.ate - u.de) * Math.sqrt(k)) * Math.min(2.2, longe(s.position))); s.position.y += d * .35; s.material.opacity = u.op * (1 - k); }
      for (const s of nevoas.L) if (s.visible) { const u = s.userData; u.t += d; const k = u.t / u.d; if (k >= 1) { s.visible = false; continue; } u.v.multiplyScalar(Math.exp(-d * 2.2)); s.position.addScaledVector(u.v, d); s.position.y += d * .16; s.scale.setScalar(u.de + (u.ate - u.de) * Math.sqrt(k)); s.material.opacity = u.op * Math.min(1, k * 6) * (1 - k); }
      for (const L of [fagulhas.L, capsulas.L]) for (const f of L) if (f.visible) { const v = f.userData.v; if ((f.userData.t -= d) < 0) { f.visible = false; continue; } v.y -= 9.8 * d; f.position.addScaledVector(v, d); const y = chao(f.position.x, f.position.z, f.position.y + .1) + .012; if (f.position.y < y) { f.position.y = y; v.y = Math.abs(v.y) > .8 ? Math.abs(v.y) * .35 : 0; v.x *= .5; v.z *= .5; } if (L === fagulhas.L) f.scale.setScalar(Math.min(3, longe(f.position))); if (v.lengthSq() > .05) f.lookAt(q.copy(f.position).add(v)); }
    },
  };
}
