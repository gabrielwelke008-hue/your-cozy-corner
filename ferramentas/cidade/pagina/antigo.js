// Sedã clássico de 1971, de um modelo trazido pelo usuário (dados/antigo.bin e dados/antigo, feitos por assar/antigo.py; ficam fora do repositório).
// O modelo só tem a casca: a cabine e o volante são os de gerador.js. Sem os arquivos, o jogo segue sem ele.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'; import { lePacote, leitor, fazPlaca } from './golf.js';
export const ANTIGO = { R: null, T: null };
export async function carregaAntigo(pasta, F) {
  const R = await lePacote(pasta + 'antigo.bin', F); if (!R) return false; const tex = leitor(pasta + 'antigo/');
  R.corpo.placaT = mergeGeometries([new THREE.PlaneGeometry(.38, .125).translate(0, .40, 2.447), new THREE.PlaneGeometry(.38, .125).rotateY(Math.PI).translate(0, .555, -2.705)]);
  const n = ['corpo', 'corpo_orm', 'corpo_relevo', 'friso', 'friso_orm', 'friso_relevo', 'roda', 'roda_orm', 'roda_relevo', 'luz', 'luz_relevo'], l = await Promise.all(n.map(k => tex(k, !/_/.test(k)))), T = {}; n.forEach((k, i) => T[k] = l[i]); ANTIGO.T = T; ANTIGO.R = R; return true;
}
export function materiaisAntigo(M) {
  const S = THREE.MeshStandardMaterial, D = THREE.DoubleSide, T = ANTIGO.T, pbr = (k, o = {}) => new S({ map: T[k], aoMap: T[k + '_orm'], roughnessMap: T[k + '_orm'], metalnessMap: T[k + '_orm'], normalMap: T[k + '_relevo'], roughness: 1, metalness: 1, side: D, ...o }), luz = o => new S({ map: T.luz, normalMap: T.luz_relevo, emissiveMap: T.luz, emissive: 0xffffff, side: D, ...o });
  // a pintura guarda a sombra dos vãos e o relevo das emendas da chapa
  Object.assign(M.tinta, { aoMap: T.corpo_orm, normalMap: T.corpo_relevo });
  return Object.assign(M, { cromoT: pbr('corpo', { envMapIntensity: 1.35 }), friso: pbr('friso', { envMapIntensity: 1.3 }), pneu: pbr('roda'), aroT: pbr('roda', { envMapIntensity: 1.3 }), fundo: new S({ color: 0x0b0c0d, roughness: .85, side: D }), forroP: new S({ color: 0x1c1a19, roughness: .8, side: D }), placaT: new S({ map: fazPlaca('BCU7A71'), roughness: .45 }),
    farolT: luz({ roughness: .25, metalness: .5, emissiveIntensity: 0, envMapIntensity: 1.4 }), lantT: luz({ roughness: .22, metalness: .1, emissiveIntensity: .1 }) });
}
