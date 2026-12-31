// Hatch esportivo detalhado, de um modelo trazido pelo usuário (dados/golf.bin e tex, feitos por assar/golf.py; ficam fora do repositório).
// Sem os arquivos, o jogo segue sem ele. Entrega a gerador.js o mesmo pacote de peças que `gerar` faz para os outros.
import * as THREE from 'three'; import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const GOLF = { R: null, T: null };
// lê um pacote de peças feito em assar/: { grupo: { material: geometria } }
export async function lePacote(url, F) {
  const r = await fetch(url).catch(() => null); if (!r || !r.ok) return null; const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true); let J; try { J = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))); } catch { return null; } const z = 4 + n, R = { F, triangulos: 0 };
  const f = (a, s) => new THREE.BufferAttribute(new Float32Array(b, z + a[0], a[1]), s);
  for (const g in J) { R[g] = {}; for (const k in J[g]) { const d = J[g][k], G = new THREE.BufferGeometry(); G.setAttribute('position', f(d.p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(new Int16Array(b, z + d.n[0], d.n[1]), 3, true)); G.setAttribute('uv', f(d.u, 2)); if (d.v) G.setAttribute('uv1', f(d.v, 2)); G.setIndex(new THREE.BufferAttribute(new (d.b ? Uint32Array : Uint16Array)(b, z + d.i[0], d.i[1]), 1)); R[g][k] = G; if (g !== 'rodaD' && g !== 'pincaD') R.triangulos += d.i[1] / 3; } }
  return R;
}
export const leitor = pasta => { const L = new THREE.TextureLoader(); return async (n, cor = true, e = 'webp') => { const t = await L.loadAsync(`${pasta}${n}.${e}`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (cor) t.colorSpace = THREE.SRGBColorSpace; return t; }; };
export async function carregaGolf(pasta, F) {
  const R = await lePacote(pasta + 'golf.bin', F); if (!R) return false;
  { const a = new THREE.PlaneGeometry(.40, .13).rotateX(-.06).translate(0, .485, 2.172), b = new THREE.PlaneGeometry(.40, .13).rotateX(-.12).rotateY(Math.PI).translate(0, .515, -2.128), j = mergeGeometries([a, b]); R.corpo.placaT = j; }
  const tex = leitor(pasta + 'golf/');
  const [aro, brilho, forro, luz, relevo, farol, farolLuz, plast, g1, g2] = await Promise.all([tex('aro'), tex('aro_brilho', false), tex('forro'), tex('forro_luz'), tex('forro_relevo', false), tex('farol'), tex('farol_luz'), tex('plast', true, 'png'), tex('grade1'), tex('grade2')]); plast.magFilter = plast.minFilter = THREE.NearestFilter; plast.generateMipmaps = false; luz.channel = farolLuz.channel = 1;
  GOLF.T = { aro, brilho, forro, luz, relevo, farol, farolLuz, plast, g1, g2 }; GOLF.R = R; return true;
}
const placas = {}; export const fazPlaca = (letras = 'BCU2E26') => { if (placas[letras]) return placas[letras]; const c = document.createElement('canvas'); c.width = 512; c.height = 168; const g = c.getContext('2d'); g.fillStyle = '#eceef0'; g.fillRect(0, 0, 512, 168); g.fillStyle = '#17408f'; g.fillRect(0, 0, 512, 36); g.strokeStyle = '#15171a'; g.lineWidth = 6; g.strokeRect(3, 3, 506, 162); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = '700 25px system-ui,sans-serif'; g.fillText('BRASIL', 256, 20); g.fillStyle = '#121316'; g.font = '700 118px system-ui,sans-serif'; g.fillText(letras, 256, 106, 470); const placa = placas[letras] = new THREE.CanvasTexture(c); placa.colorSpace = THREE.SRGBColorSpace; placa.anisotropy = 4; return placa; };
export function materiaisGolf(M) {
  const S = THREE.MeshStandardMaterial, P = THREE.MeshPhysicalMaterial, D = THREE.DoubleSide, t = GOLF.T, forro = c => new S({ map: t.forro, normalMap: t.relevo, color: c, roughness: .78, side: D });
  Object.assign(M, { placaT: new S({ map: fazPlaca(), roughness: .45 }), aroT: new S({ map: t.aro, roughnessMap: t.brilho, metalnessMap: t.brilho, metalness: 1, roughness: 1, color: 0xffffff, envMapIntensity: 1.3 }), pinca: new S({ color: 0xb01712, roughness: .32, metalness: .15 }), plast: new S({ map: t.plast, roughness: .42, metalness: .1, side: D }), grade1: new S({ map: t.g1, color: 0x55585c, roughness: .4, side: D }), grade2: new S({ map: t.g2, roughness: .6, side: D }), vidroR: new P({ color: 0x7a0806, roughness: .05, transparent: true, opacity: .55, clearcoat: 1, envMapIntensity: 1.4, side: D, depthWrite: false }),
    bancoA: forro(0xb04a44), bancoB: forro(0x8a5a56), forroT: new S({ map: t.forro, normalMap: t.relevo, color: 0xffffff, roughness: .72, side: D, emissive: 0xffffff, emissiveMap: t.luz, emissiveIntensity: .9 }),
    farolT: new S({ map: t.farol, roughness: .22, metalness: .55, side: D, emissive: 0xfff2dc, emissiveMap: t.farolLuz, emissiveIntensity: 0 }), lantT: new S({ map: t.farol, color: 0xc9807c, roughness: .3, metalness: .3, side: D, emissive: 0xffffff, emissiveMap: t.farolLuz, emissiveIntensity: .1 }) }); return M;
}
