// O fogo azul no escape dos esportivos, acelerando forte ou tirando o pé em alta.
import * as THREE from 'three';
const lim = THREE.MathUtils.clamp;
export function criarEscape({ cena, J, carro, direcao, jogo, calmo }) {
  // fogo do escape: três cones, do miolo branco à ponta azul
  const fogo = new THREE.Group(), bicos = [-1, 1].map(s => { const b = new THREE.Group(); b.s = s; for (const [r, c, cor, o] of [[.05, .5, 0x2a6cff, .5], [.036, .34, 0x6fc4ff, .75], [.022, .2, 0xffffff, .95]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, c, 12, 1, true).translate(0, c / 2, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.add(m); } fogo.add(b); return b; }); fogo.visible = false; cena.add(fogo); const cx = new THREE.Box3(), q = new THREE.Quaternion(); let deQuem = null, zt = -2.2, forca = 0, va = 0, solta = 0, t = 0;
  function passo(dt) {
    // acelerando forte, ou tirando o pé em alta: labareda curta
    t += dt; const esp = J.noCarro && (direcao.raro || /^(cupe|integra|nsx|civic|m4|m3|g82|gt3)/.test(direcao.tipo)) && !direcao.vazio() && !direcao.E.morreu, gas = J.comando?.z > 0, v = carro.v; if (esp && !gas && va > 24 && solta <= 0 && forca > .3) solta = .16; solta -= dt; const alvo = !esp ? 0 : solta > 0 ? 1.25 : gas && v > 13 && v - va > -.02 ? .85 : 0; forca += (alvo - forca) * (1 - Math.exp(-dt * (alvo ? 9 : 14))); va = v; fogo.visible = forca > .06; if (!fogo.visible) return;
    const c = jogo.atual; if (deQuem !== c) { deQuem = c; q.copy(carro.g.quaternion); const p = carro.g.position.clone(); carro.g.position.set(0, 0, 0); carro.g.quaternion.identity(); carro.g.updateMatrixWorld(true); cx.makeEmpty(); carro.g.traverseVisible(o => { if (o.isMesh && !o.isInstancedMesh) cx.expandByObject(o); }); carro.g.position.copy(p); carro.g.quaternion.copy(q); carro.g.updateMatrixWorld(true); zt = lim(cx.min.z, -2.7, -1.7); }
    fogo.position.copy(carro.g.position); fogo.quaternion.copy(carro.g.quaternion); for (const b of bicos) { b.position.set(b.s * .56, .3, zt + .1); const f = forca * (calmo ? .8 : .72 + Math.random() * .5); b.scale.set(.8 + forca * .4, .8 + forca * .4, f); }
  }
  return { passo, fogo };
}
