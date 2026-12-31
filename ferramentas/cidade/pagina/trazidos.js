// Outros carros trazidos pelo usuário (dados/<nome>.bin e dados/<nome>/, feitos por assar/fbx.py; ficam fora do repositório).
// Cada carro usa um atlas só, com as texturas dele e uma paleta de cores lisas. As rodas da direita são o espelho das da esquerda.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { lePacote, leitor, fazPlaca } from './golf.js';
export const NOVOS = { integra: { R: null, T: null }, nsx: { R: null, T: null }, nsxgt: { R: null, T: null }, viatura: { R: null, T: null } }, PLACA = { integra: ['BCI5A24', [.36, 2.10], [.565, -2.57]], nsx: ['BCN2X17', null, [.36, -2.235]], nsxgt: ['BCG7T18', null, [.36, -2.225]], viatura: ['PMB1A90', null, [.53, -2.56]] };
const espelho = g => { const q = g.clone(), p = q.attributes.position = g.attributes.position.clone(), n = q.attributes.normal = g.attributes.normal.clone(), i = g.index.array.slice(); for (let k = 0; k < p.count; k++) { p.setX(k, -p.getX(k)); n.setX(k, -n.getX(k)); } for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } q.setIndex(new THREE.BufferAttribute(i, 1)); return q; };
export async function carregaNovo(nome, pasta, F) {
  const R = await lePacote(`${pasta}${nome}.bin`, F); if (!R) return false; const tex = leitor(`${pasta}${nome}/`), [cor, orm, grade, arte] = await Promise.all([tex('atlas'), tex('atlas_orm', false), tex('grade'), nome === 'viatura' ? tex('pintura') : null]); cor.anisotropy = 8;
  for (const k of ['roda', 'rodaT', 'pinca', 'pincaT']) { R[k + 'D'] = {}; for (const m in R[k]) R[k + 'D'][m] = espelho(R[k][m]); }
  const [, f, t] = PLACA[nome]; R.corpo.placaT = mergeGeometries([f && new THREE.PlaneGeometry(.38, .125).translate(0, f[0], f[1]), new THREE.PlaneGeometry(.38, .125).rotateY(Math.PI).translate(0, t[0], t[1])].filter(Boolean)); NOVOS[nome].T = { cor, orm, grade, arte }; NOVOS[nome].R = R; return true;
}
export function materiaisNovo(nome, M) {
  const S = THREE.MeshStandardMaterial, P = THREE.MeshPhysicalMaterial, D = THREE.DoubleSide, T = NOVOS[nome].T, at = o => new S({ map: T.cor, roughnessMap: T.orm, metalnessMap: T.orm, roughness: 1, metalness: 1, side: D, envMapIntensity: 1.2, ...o });
  if (T.arte) { M.tinta.map = T.arte; M.tinta.metalness = .15; for (const [k, c] of [['giroE', 0x1646ff], ['giroD', 0xff1c12]]) M[k] = new S({ color: c, emissive: c, emissiveIntensity: .15, roughness: .25, side: D }); }
  return Object.assign(M, { plast: at(), grade: new S({ map: T.grade, alphaTest: .4, color: 0x4a4d50, roughness: .45, metalness: .4, side: D }), placaT: new S({ map: fazPlaca(PLACA[nome][0]), roughness: .45 }), vidroR: new P({ color: 0x8a0a07, roughness: .05, transparent: true, opacity: .5, clearcoat: 1, envMapIntensity: 1.4, side: D, depthWrite: false }),
    farolT: at({ emissive: 0xfff2dc, emissiveMap: T.cor, emissiveIntensity: 0, envMapIntensity: 1.5 }), lantT: at({ color: 0xff8a80, emissive: 0xff1a0c, emissiveMap: T.cor, emissiveIntensity: .1 }) });
}
