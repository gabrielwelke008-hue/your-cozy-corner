// O arsenal na mão. J.arma continua dizendo só se a arma é curta ('pistola') ou longa ('rifle'); aqui se escolhe qual modelo aparece.
// Cada modelo (dados/armas/, fora do repositório) só é baixado quando alguém vai usar. Enquanto não chega, ou se não existe, fica o desenho simples.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { lePacote } from './golf.js'; import { AR } from './arsenal.js';
const V = THREE.Vector3, prontos = new Map(); let PASTA = './dados/armas/', LEVE = false;
export const aoBaixar = (pasta, leve) => { PASTA = pasta; LEVE = leve; };
// textura: no modo leve vem com metade do tamanho
const figura = (n, cor) => new Promise(ok => { const im = new Image(); im.onerror = () => ok(null); im.onload = () => { let f = im; if (LEVE) { f = document.createElement('canvas'); f.width = im.width >> 1; f.height = im.height >> 1; f.getContext('2d').drawImage(im, 0, 0, f.width, f.height); } const t = new THREE.Texture(f); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; ok(t); }; im.src = PASTA + n + '.webp'; });
// baixa uma vez só; devolve { pecas: { corpo, ferrolho, pente, tambor }, boca }
export function modelo(k) {
  if (prontos.has(k)) return prontos.get(k); const a = AR[k].arq, semRelevo = k === 'magnum';
  const p = (async () => { const [R, cor, orm, nor] = await Promise.all([lePacote(PASTA + a + '.bin', {}), figura(a + '_cor', true), figura(a + '_orm'), LEVE || semRelevo ? null : figura(a + '_nor')]); if (!R || !cor) return null;
    const m = new THREE.MeshStandardMaterial({ map: cor, roughnessMap: orm, metalnessMap: orm, aoMap: orm, normalMap: nor, roughness: 1, metalness: 1, envMapIntensity: 1.25, side: THREE.DoubleSide }); if (k === 'mac' || k === 'tripla') m.roughness = .72;
    const vidro = new THREE.MeshPhysicalMaterial({ color: 0x0c1418, roughness: .04, transparent: true, opacity: .22, depthWrite: false, envMapIntensity: 1.5 }), q = { k, pecas: {}, boca: new V() };
    for (const g of ['corpo', 'ferrolho', 'pente', 'tambor']) if (R[g]) q.pecas[g] = Object.entries(R[g]).map(([n, geo]) => [geo, n === 'vidro' ? vidro : m]);
    const P = R.corpo.m.attributes.position; R.corpo.m.computeBoundingBox(); const fim = R.corpo.m.boundingBox.max.z; let y = 0, n = 0; for (let i = 0; i < P.count; i++) if (P.getZ(i) > fim - .006) { y += P.getY(i); n++; } q.boca.set(0, y / n, fim + .015); if (k === 'tripla') q.boca.y = .078;
    if (q.pecas.tambor) { const b = new THREE.Box3().setFromBufferAttribute(R.tambor.m.attributes.position); q.eixo = (b.min.y + b.max.y) / 2; } return q; })().catch(() => null);
  prontos.set(k, p); return p;
}
// um exemplar para pendurar em algum lugar
export function monta(q) {
  const g = new THREE.Group(), sai = { g, boca: q.boca }; for (const n in q.pecas) { const p = new THREE.Group(); if (n === 'tambor') p.position.y = q.eixo; for (const [geo, mat] of q.pecas[n]) { const o = new THREE.Mesh(geo, mat); if (n === 'tambor') o.position.y = -q.eixo; o.castShadow = mat.opacity === 1; o.receiveShadow = true; p.add(o); } g.add(p); sai[n] = p; } return sai;
}
// gente armada da rua: troca o desenho simples pelo modelo, com a mesma geometria para todos
export function vesteArmas(armas) { for (const n of ['pistola', 'rifle']) { const W = armas[n], velhas = [...W.children]; modelo(n).then(q => { if (!q) return; const e = monta(q); for (const o of velhas) o.visible = false; W.add(e.g); W.userData.boca.copy(e.boca); W.userData.ferrolho = e.ferrolho; W.userData.pente = e.pente; }); } }

export function criarDoze(armas) {
  // desenho simples da espingarda, para quando não há modelo
  const m = (c, r, k) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: k }), aco = m(0x24272b, .36, .8), md = m(0x6d4226, .55, 0), J = l => mergeGeometries(l.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; })), cl = (r, l, y, z) => new THREE.CylinderGeometry(r, r, l, 14).rotateX(Math.PI / 2).translate(0, y, z), cx = (w, h, l, y, z, i = 0) => new THREE.BoxGeometry(w, h, l).rotateX(i).translate(0, y, z);
  const D = new THREE.Group(); for (const [a, b] of [[J([cl(.0125, .56, .078, .44), cl(.0115, .43, .049, .385), cx(.036, .066, .28, .063, .04)]), aco], [J([cx(.038, .05, .26, .03, -.22, .16), cl(.0235, .2, .05, .285)]), md]]) { const o = new THREE.Mesh(a, b); o.castShadow = true; D.add(o); } armas.rifle.add(D); D.visible = false;
  const base = {}; for (const c of ['pistola', 'rifle']) { const W = armas[c]; base[c] = { g: W.children.filter(o => o !== D), boca: W.userData.boca.clone(), ferrolho: W.userData.ferrolho, pente: W.userData.pente }; }
  const tem = {}, na = { pistola: 'pistola', rifle: 'rifle' }, ouve = [];
  function mostra(c) { const W = armas[c], k = na[c], e = tem[k], b = base[c]; for (const o of b.g) o.visible = !e && k !== 'doze'; if (c === 'rifle') D.visible = !e && k === 'doze'; for (const n in tem) if (AR[n].c === c) tem[n].g.visible = n === k; const u = W.userData; u.boca.copy(e ? e.boca : k === 'doze' ? new V(0, .078, .73) : b.boca); u.ferrolho = e ? e.ferrolho : b.ferrolho; u.pente = e ? e.pente : b.pente; u.tambor = e?.tambor; }
  const eu = { get qual() { return na.rifle; }, na, tem,
    // baixa o modelo; avisa quem espera (a roda, as costas, a loja)
    async traz(k) { if (tem[k]) return tem[k]; const q = await modelo(k); if (!q || tem[k]) return tem[k]; const e = monta(q); e.g.visible = false; armas[AR[k].c].add(e.g); tem[k] = e; mostra(AR[k].c); for (const f of ouve) f(k); return e; }, aoChegar(f) { ouve.push(f); },
    usa(k) { const c = AR[k].c; na[c] = k; mostra(c); eu.traz(k); },
    // cópia solta: no chão, nas costas, na mala
    copia(k) { const g = new THREE.Group(), poe = q => { g.clear(); g.add(monta(q).g); }, c = AR[k].c, L = k === 'doze' ? D.children : base[c].g; for (const p of L) p.traverse(o => { if (!o.isMesh) return; const q = new THREE.Mesh(o.geometry, o.material); q.castShadow = true; g.add(q); }); modelo(k).then(q => q && poe(q)); return g; },
    malhas(k) { const l = [], de = tem[k] ? [tem[k].g] : k === 'doze' ? [D] : base[AR[k].c].g; for (const o of de) o.traverse(x => { if (x.isMesh) l.push(x); }); return l; },
  }; mostra('pistola'); mostra('rifle'); return eu;
}
