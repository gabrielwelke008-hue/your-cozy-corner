// O estrago de cada carro: até três pontos de pancada, cada um [x, z, força 0 a 1, rumo do empurrão]. A lataria só afunda e enruga em volta do ponto.
import * as THREE from 'three';
const lim = THREE.MathUtils.clamp;
const AMASSA = `
QUAL vec4 amassa, amassa2, amassa3; varying float vDan;
float ha(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float na(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(ha(i), ha(i + vec3(1,0,0)), f.x), mix(ha(i + vec3(0,1,0)), ha(i + vec3(1,1,0)), f.x), f.y), mix(mix(ha(i + vec3(0,0,1)), ha(i + vec3(1,0,1)), f.x), mix(ha(i + vec3(0,1,1)), ha(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 zonaA(vec4 a, vec3 p){ if (a.z < .01) return vec3(0.); float r = .35 + .95 * a.z, w = a.z * (1. - smoothstep(r * .25, r, length(p.xz - a.xy))); return vec3(sin(a.w), cos(a.w), 1.) * w; }
vec3 zonas(vec3 p){ return zonaA(amassa, p) + zonaA(amassa2, p) + zonaA(amassa3, p); }
vec3 entorta(vec3 p){ vec3 w = zonas(p); vDan = clamp(w.z, 0., 1.); if (vDan < .005) return vec3(0.); float n = na(p * 3.3 + 7.), m = na(p * 7.1), f = .14 + .46 * n; vec2 e = clamp(w.xy, -1., 1.); return vec3(e.x * f * .75 + (m - .5) * .12 * vDan, vDan * (n - .38) * .3 * smoothstep(.35, .8, p.y) - vDan * m * .06, e.y * f); }
vec3 entortaN(vec3 p){ float d = min(1., zonas(p).z); return d < .005 ? vec3(0.) : (vec3(na(p * 5.), na(p * 5. + 31.), na(p * 5. + 63.)) - .5) * d * 1.7; }
`;
// inst: o estrago vem por carro da multidão (atributo); senão, de G, três valores que valem para o carro inteiro. desl: onde a peça fica no carro
export function amassavel(m, { inst = false, G = null, desl = [0, 0, 0], vidro = false } = {}) {
  const antes = m.onBeforeCompile, k = m.customProgramCacheKey() + (inst ? '|ai' : '|au') + desl.map(v => v.toFixed(2)) + vidro, p = `(position + vec3(${desl.map(v => v.toFixed(3)).join()}))`;
  m.onBeforeCompile = (s, r) => {
    antes.call(m, s, r); if (!inst) ['amassa', 'amassa2', 'amassa3'].forEach((n, i) => { s.uniforms[n] = G[i]; });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + AMASSA.replace('QUAL', inst ? 'attribute' : 'uniform')).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + entortaN(${p}));`).replace('#include <begin_vertex>', `#include <begin_vertex>\ntransformed += entorta(${p});`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDan;').replace('#include <color_fragment>', `#include <color_fragment>\n${vidro ? 'if (vDan > .62) discard;' : 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.13,.125,.12), smoothstep(.22,.95,vDan) * .6);'}`);
  }; m.customProgramCacheKey = () => k; return m;
}
export const novoG = () => [0, 1, 2].map(() => ({ value: new THREE.Vector4() }));
export const novoEstrago = (golpes = []) => ({ golpes: golpes.map(g => [...g]), dano: [0, 0, 0, 0], total: golpes.reduce((s, g) => s + g[2], 0), t: -9, q: 0, morreu: false, capo: false, peca: [false, false] });
export const mostraG = (G, E) => { for (let i = 0; i < 3; i++) { const g = E.golpes[i]; g ? G[i].value.set(g[0], g[1], g[2], g[3]) : G[i].value.set(0, 0, 0, 0); } };
// até uns 20 km/h não acontece nada, 50 km/h amassa, 100 km/h destrói
export const forcaDe = vn => Math.pow(lim((vn - 5.5) / 21, 0, 1), 1.25);
// c: onde está o carro (x, z, a). n: para onde a pancada empurrou. (cx, cz): o ponto do choque
export function golpear(E, x0, z0, a, nx, nz, q, cx, cz) {
  const s = Math.sin(a), c = Math.cos(a), dx = cx - x0, dz = cz - z0, x = lim(dx * c - dz * s, -.92, .92), z = lim(dx * s + dz * c, -2.25, 2.25), rumo = Math.atan2(nx * c - nz * s, nx * s + nz * c), G = E.golpes;
  let g = null, m = .9; for (const o of G) { const d = Math.hypot(o[0] - x, o[1] - z); if (d < m) { m = d; g = o; } } if (g) { const p = q / (q + g[2]); g[0] += (x - g[0]) * p; g[1] += (z - g[1]) * p; if (q > g[2]) g[3] = rumo; g[2] = Math.min(1, g[2] + q * .7); return; }
  if (G.length < 3) { G.push([x, z, q, rumo]); return; } g = G.reduce((a, b) => a[2] < b[2] ? a : b); if (q > g[2]) g.splice(0, 4, x, z, q, rumo);
}
// devolve a força nova da pancada, ou 0 se não machucou. A mesma batida encosta em vários pontos: vale só a mais forte
export function estragar(E, x, z, a, nx, nz, vn, cx, cz, tempo, duro = 1) {
  const s = Math.sin(a), c = Math.cos(a), f = -(nx * s + nz * c), l = -(nx * c - nz * s), q0 = forcaDe(vn) * duro, junto = tempo - E.t < .25, q = junto ? q0 - E.q : q0, D = E.dano; if (q < .015) return null; E.q = junto ? q0 : q; golpear(E, x, z, a, nx, nz, q, cx, cz);
  D[0] = Math.min(1, D[0] + q * Math.max(0, f)); D[1] = Math.min(1, D[1] + q * Math.max(0, -f)); D[2] = Math.min(1, D[2] + q * .8 * Math.max(0, l)); D[3] = Math.min(1, D[3] + q * .8 * Math.max(0, -l)); E.total = Math.min(3, E.total + q); if (E.total > 1.9) E.morreu = true; const nova = !junto; if (nova) E.t = tempo; return { q, f, l, nova };
}
