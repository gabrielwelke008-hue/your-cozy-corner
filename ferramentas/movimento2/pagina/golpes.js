// Briga: tabela de golpes e sacos de pancada. Quadros a 30 por segundo.
// de/bate/ate: onde a animação começa, acerta e acaba; livre: a partir daí andar cancela; liga: a partir daí o próximo golpe entra
// alcance: distância do quadril, no começo, até a frente do punho ou pé no quadro do acerto; passo: avanço sem alvo; busca: até quanto avança para alcançar
import * as THREE from 'three';
export const GOLPES = {
  jab: { n: 'soco_esq', nome: 'Soco', de: 6, bate: 16, ate: 27, livre: 21, liga: 19, ritmo: 1.35, forca: 1, alcance: .84, passo: .12, busca: .9, osso: 'LeftHand' },
  cruzado: { n: 'soco_dir', nome: 'Cruzado', de: 20, bate: 32, ate: 47, livre: 39, liga: 37, ritmo: 1.35, forca: 1.7, alcance: .77, passo: .15, busca: .9, osso: 'RightHand' },
  gancho: { n: 'gancho', nome: 'Gancho', de: 6, bate: 20, ate: 38, livre: 30, liga: 29, ritmo: 1.4, forca: 2, alcance: .52, passo: .1, busca: .9, osso: 'RightHand' },
  chute: { n: 'chute', nome: 'Chute', de: 5, bate: 16, ate: 29, livre: 25, liga: 26, ritmo: 1.15, forca: 2.4, alcance: 1.24, passo: .8, busca: 1.9, osso: 'RightToeBase' },
  alto: { n: 'chute_alto', nome: 'Chute alto', de: 8, bate: 22, ate: 46, livre: 37, liga: 37, ritmo: 1.3, forca: 2.8, alcance: 1.11, passo: .3, busca: .9, osso: 'RightToeBase' },
  giro: { n: 'chute_giro', nome: 'Chute giratório', de: 13, bate: 28, ate: 62, livre: 48, liga: 50, ritmo: 1.35, forca: 3.2, alcance: 1.12, passo: .3, busca: .9, osso: 'RightToeBase' },
  frente: { n: 'chute_frente', nome: 'Chute de frente', de: 3, bate: 16, ate: 36, livre: 29, liga: 30, ritmo: 1.2, forca: 2.6, alcance: 1.12, passo: .3, busca: .9, osso: 'RightToeBase' },
  voadora: { n: 'voadora', nome: 'Voadora', de: 22, bate: 39, ate: 86, livre: 78, liga: 84, ritmo: 1.15, forca: 3.8, alcance: .78, passo: 2.8, busca: 4, osso: 'RightToeBase' },
};
// depois dos dois socos vem um chute, cada vez um diferente
const CHUTES = ['chute', 'alto', 'frente', 'giro']; let vez = 0, soco = 0;
export const SEQ = { get jab() { return soco++ % 2 ? 'gancho' : 'cruzado'; }, get gancho() { return this.cruzado; }, get cruzado() { return CHUTES[vez++ % 4]; }, chute: 'jab', alto: 'jab', giro: 'jab', frente: 'jab', voadora: 'jab' }, RAIO = .2;
export function criarSacos(cena, lugares) {
  const m = (c, r = .7) => new THREE.MeshStandardMaterial({ color: c, roughness: r }), couro = m(0xb4472f, .5), faixa = m(0xe9e3d6), pe = m(0x26343f);
  return lugares.map(([x, z]) => {
    const g = new THREE.Group(), i = new THREE.Group(), por = (geo, mat, y, pai = i) => { const o = new THREE.Mesh(geo, mat); o.position.y = y; o.castShadow = o.receiveShadow = true; pai.add(o); return o; };
    por(new THREE.CylinderGeometry(.3, .36, .2, 24), pe, .1, g); por(new THREE.CylinderGeometry(.06, .06, .5, 12), pe, .38); por(new THREE.CapsuleGeometry(RAIO, .85, 6, 20), couro, 1.18); por(new THREE.CylinderGeometry(RAIO + .004, RAIO + .004, .07, 20, 1, true), faixa, 1.42); por(new THREE.CylinderGeometry(RAIO + .004, RAIO + .004, .07, 20, 1, true), faixa, .92);
    g.position.set(x, 0, z); g.add(i); cena.add(g); const s = { x, z, g, i, tx: 0, tz: 0, vx: 0, vz: 0, bateu: 0,
      leva(dx, dz, f) { s.vx += dx * f * 1.9; s.vz += dz * f * 1.9; s.bateu++; },
      passo(dt) { if (Math.abs(s.vx) + Math.abs(s.vz) + Math.abs(s.tx) + Math.abs(s.tz) < 1e-4) return; for (let k = 0; k < 2; k++) { const d = dt / 2; s.vx += (-s.tx * 85 - s.vx * 4.2) * d; s.vz += (-s.tz * 85 - s.vz * 4.2) * d; s.tx += s.vx * d; s.tz += s.vz * d; } const t = Math.hypot(s.tx, s.tz); if (t > .75) { s.tx *= .75 / t; s.tz *= .75 / t; } i.rotation.set(s.tz, 0, -s.tx); } }; return s; });
}
