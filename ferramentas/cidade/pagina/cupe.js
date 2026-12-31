// Hatch cupê turbo, de um modelo trazido pelo usuário (dados/cupe.bin e dados/cupe, feitos por assar/cupe.py; ficam fora do repositório).
// Vem com cabine inteira, volante e pinças. Quase tudo é um material só: a cor, a aspereza e o metal de cada peça estão numa paleta. Sem os arquivos, o jogo segue sem ele.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { lePacote, leitor, fazPlaca } from './golf.js';
export const CUPE = { R: null, T: null };
export async function carregaCupe(pasta, F) {
  const R = await lePacote(pasta + 'cupe.bin', F); if (!R) return false; const tex = leitor(pasta + 'cupe/'), T = { cor: await tex('paleta', true, 'png'), orm: await tex('paleta_orm', false, 'png') };
  for (const k in T) { T[k].magFilter = T[k].minFilter = THREE.NearestFilter; T[k].generateMipmaps = false; T[k].anisotropy = 1; }
  R.corpo.placaT = mergeGeometries([new THREE.PlaneGeometry(.38, .125).translate(0, .44, 2.16), new THREE.PlaneGeometry(.38, .125).rotateY(Math.PI).translate(0, .60, -2.10)]);
  CUPE.T = T; CUPE.R = R; return true;
}
export function materiaisCupe(M) {
  const S = THREE.MeshStandardMaterial, P = THREE.MeshPhysicalMaterial, D = THREE.DoubleSide, T = CUPE.T, pal = o => new S({ map: T.cor, roughnessMap: T.orm, metalnessMap: T.orm, roughness: 1, metalness: 1, side: D, ...o });
  return Object.assign(M, { plast: pal({ envMapIntensity: 1.15 }), pneu: pal(), placaT: new S({ map: fazPlaca('BCU9V19'), roughness: .45 }), vidroR: new P({ color: 0x8a0a07, roughness: .05, transparent: true, opacity: .5, clearcoat: 1, envMapIntensity: 1.4, side: D, depthWrite: false }),
    farolT: pal({ emissive: 0xfff2dc, emissiveIntensity: 0 }), lantT: pal({ color: 0xc9807c, emissive: 0xff1a0c, emissiveIntensity: .1 }) });
}
