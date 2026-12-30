// Tiro nos carros: furo na lata, vidro que trinca em teia até estourar, pneu que murcha. Nada explode.
// As marcas de cada carro ficam em uma linha de uma textura; o desenho lê dali e pinta na própria lataria.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const LIN = 32, COL = 27, MAXM = COL - 1, dados = new Float32Array(LIN * COL * 4), tex = new THREE.DataTexture(dados, COL, LIN, THREE.RGBAFormat, THREE.FloatType); tex.needsUpdate = true;
const VIDROS = [0x0b1014, 0x10161a].map(c => new THREE.Color(c));
// Vidros: 1 para-brisa, 2 traseiro, 3 e 4 lado esquerdo (frente, trás), 5 e 6 lado direito
export function marcarVidros(g) {
  const p = g.attributes.position, c = g.attributes.color, n = p.count, v = new Float32Array(n), a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), soma = [...Array(7)].map(() => [0, 0, 0, 0]);
  const id = i => g.index ? g.index.getX(i) : i, T = g.index ? g.index.count : n;
  if (c) for (let i = 0; i < T; i += 3) { const [x, y, z] = [id(i), id(i + 1), id(i + 2)]; if (!VIDROS.some(k => Math.abs(k.r - c.getX(x)) + Math.abs(k.g - c.getY(x)) + Math.abs(k.b - c.getZ(x)) < 1e-4)) continue;
    a.fromBufferAttribute(p, x); b.fromBufferAttribute(p, y).sub(a); d.fromBufferAttribute(p, z).sub(a); const s = b.clone().cross(d), area = s.length(); if (area < 1e-9) continue; const m = [0, 1, 2].map(k => (p.getComponent(x, k) + p.getComponent(y, k) + p.getComponent(z, k)) / 3);
    const q = Math.abs(s.x) > Math.abs(s.z) * 1.05 && Math.abs(m[0]) > .45 ? (m[0] > 0 ? 3 : 5) + (m[2] > -.32 ? 0 : 1) : m[2] > -.25 ? 1 : 2; v[x] = v[y] = v[z] = q; const o = soma[q]; for (let k = 0; k < 3; k++) o[k] += m[k] * area; o[3] += area; }
  g.setAttribute('vid', new THREE.BufferAttribute(v, 1)); g.userData.meioVidro = soma.map(o => o[3] ? [o[0] / o[3], o[1] / o[3], o[2] / o[3]] : null);
}
export const TIRO_V = '\nattribute float marca, vid; varying float vMarca, vVid;', TIRO_V2 = '\nvMarca = marca; vVid = vid;';
export const TIRO_F = `
varying float vMarca, vVid; uniform highp sampler2D tMarca;
float hT(float n){ return fract(sin(n * 91.345) * 47453.5453); }
// teia: riscos que saem do furo e anéis quebrados entre eles
float teia(vec2 p, float R, float s, float px){
  float r = length(p); if (r > R) return 0.; float a = atan(p.y, p.x) / 6.28318 + .5, N = 11. + floor(hT(s) * 6.), g = a * N + (hT(floor(r * 26.) + s) - .5) * .34, k = floor(g), w = max(.0016, px * .75), f = min(1., .0024 / w * 1.3);
  float d = abs(fract(g) - .5) * 6.28318 * r / N, alcance = R * (.45 + .55 * hT(k + s * 3.)), raio = (1. - smoothstep(w * .5, w * 1.6, d)) * step(r, alcance);
  float q = r * (15. + 34. * exp(-r * 7.)) + hT(k + s) * .7, anel = (1. - smoothstep(w * .5, w * 1.6, abs(fract(q) - .5) / (15. + 34. * exp(-r * 7.)))) * step(.38, hT(floor(q) * 7. + k + s)) * step(r, R * .8);
  float miolo = smoothstep(.05, .012, r) * .85; return clamp(max(max(raio, anel) * f * (1. - r / R * .55), miolo) + .16 * pow(1. - r / R, 2.), 0., 1.);
}`;
export const TIRO_F2 = `
      float trinca = 0., lataNua = 0.; if (vMarca > .5) { int L = int(vMarca + .5), vd = int(vVid + .5); vec4 hd = texelFetch(tMarca, ivec2(0, L), 0); int nm = int(hd.x + .5), qb = int(hd.y + .5); float px = length(fwidth(vLoc));
        if (vd > 0 && ((qb >> (vd - 1)) & 1) == 1) discard;
        for (int i = 1; i <= nm; i++) { vec4 q = texelFetch(tMarca, ivec2(i, L), 0); vec3 dl = vLoc - q.xyz; float d = length(dl);
          if (q.w > 0.) { if (vd > 0 && d < q.w) trinca = max(trinca, teia(vd > 2 ? dl.zy : vec2(dl.x, dl.y * 1.35), q.w, q.x * 13. + q.z * 7. + q.y, px)); }
          else if (vd == 0 && d < .075) { float g = rn(dl.xy * 90. + dl.z * 70. + q.x * 40.), R = -q.w * (.8 + .45 * g); lataNua = max(lataNua, smoothstep(R * 2.5, R * 1.7, d)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .41, .4) * (.7 + .6 * g), smoothstep(R * 2.3, R * 1.8, d)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.012), smoothstep(R * 1.12, R * .8, d)); } }
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .84, .86), trinca * .92); }`;
export const ligaTextura = s => { s.uniforms.tMarca = { value: tex }; };

// Interior que aparece quando o vidro estoura: bancos, painel, volante e forro das portas
export function miolo(cor, bx, y = 1) {
  const D = 0x17161a, B = 0x2b2725, F = 0x36302c, l = [bx(1.5, .05, 2.5, 0, .4, -.35, D), bx(1.42, .16, .34, 0, .86, .62, D), bx(1.42, .3, .2, 0, .7, .7, D), bx(.3, .2, 1, 0, .52, .1, D), bx(1.36, .3, .5, 0, .56, -.98, B), bx(1.36, .46, .14, 0, .88, -1.2, B, -.24), cor(new THREE.TorusGeometry(.17, .016, 6, 18).rotateX(-.45).translate(.36, .93, .4), 0x0c0c0e)];
  for (const q of [-1, 1]) l.push(bx(.5, .16, .5, q * .37, .56, -.12, B), bx(.48, .56, .13, q * .37, .86, -.4, B, -.16), bx(.44, .5, .02, q * .37, .87, -.33, F, -.16), bx(.26, .16, .09, q * .37, 1.2, -.47, B, -.1), bx(.05, .5, 2.2, q * .8, .66, -.3, D), bx(.04, .06, 1.9, q * .77, .78, -.3, F));
  const g = mergeGeometries(l); g.scale(1, y, 1); return g;
}

let vez = 1; const donos = [];
function linha(v) {
  if (v.marca) return v.marca; let r = -1; for (let i = 1; i < LIN; i++) if (!donos[i]) { r = i; break; }
  if (r < 0) { let longe = -1; for (let i = 1; i < LIN; i++) if ((donos[i].longe ?? 0) > longe) { longe = donos[i].longe; r = i; } donos[r].marca = null; }
  donos[r] = v; const m = v.marca = { r, n: 0, pos: 0, quebrado: 0, dano: [0, 0, 0, 0, 0, 0, 0] }; dados.fill(0, r * COL * 4, (r + 1) * COL * 4); return m;
}
const grava = m => { const o = m.r * COL * 4; dados[o] = m.n; dados[o + 1] = m.quebrado; tex.needsUpdate = true; };
export function marcar(v, p, w) { const m = linha(v), k = m.pos % MAXM; dados.set([p.x, p.y, p.z, w], (m.r * COL + 1 + k) * 4); m.pos++; m.n = Math.min(MAXM, m.n + 1); grava(m); }
export function quebrarVidro(v, q) { const m = linha(v); if (m.quebrado >> (q - 1) & 1) return false; m.quebrado |= 1 << (q - 1); grava(m); return true; }
export const vidroFora = (v, q) => !!(v.marca && v.marca.quebrado >> (q - 1) & 1);
export function limparMarcas(v) { if (v.marca) { donos[v.marca.r] = null; v.marca = null; } }

// Primeiro triângulo que o tiro encontra (o, d já no espaço do carro). Vidro que já caiu não segura bala.
const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), h = new THREE.Vector3(), s = new THREE.Vector3(), q = new THREE.Vector3(), A = new THREE.Vector3();
export function cortar(g, o, d, max, v) {
  const P = g.attributes.position.array, I = g.index?.array, F = g.attributes.vid?.array, n = I ? I.length : P.length / 3; let t = max, tri = -1;
  for (let i = 0; i < n; i += 3) { const a = (I ? I[i] : i) * 3, b = (I ? I[i + 1] : i + 1) * 3, c = (I ? I[i + 2] : i + 2) * 3; e1.set(P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]); e2.set(P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]); h.crossVectors(d, e2); const det = e1.dot(h); if (det < 1e-9) continue; s.set(o.x - P[a], o.y - P[a + 1], o.z - P[a + 2]); const u = s.dot(h) / det; if (u < 0 || u > 1) continue; q.crossVectors(s, e1); const w = d.dot(q) / det; if (w < 0 || u + w > 1) continue; const k = e2.dot(q) / det; if (k < .001 || k >= t || F && F[a / 3] && vidroFora(v, F[a / 3])) continue; t = k; tri = i; A.crossVectors(e1, e2); }
  return tri < 0 ? null : { t, n: A.clone().normalize(), vidro: F ? F[I ? I[tri] : tri] : 0 };
}
