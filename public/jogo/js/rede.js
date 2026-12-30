// Malha de ruas para as viaturas: cruzamentos da cidade, acessos e os dois sentidos da rodovia.
import { CONFIG as C } from './config.js';
import { VIA, eixo, distVia } from './rodovia.js';

export function criarRede() {
  const P = C.mundo.passo, N = C.mundo.raioQuadras, nos = [], sai = [], entra = [], novo = (x, z, via = false) => { nos.push({ x, z, via, i: nos.length }); sai.push([]); entra.push([]); return nos.length - 1; };
  const liga = (a, b) => { const d = Math.hypot(nos[a].x - nos[b].x, nos[a].z - nos[b].z); sai[a].push([b, d]); entra[b].push([a, d]); }, dupla = (a, b) => { liga(a, b); liga(b, a); };
  const T = 2 * N + 2, cruz = []; for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) cruz.push(novo((i - N - .5) * P, (j - N - .5) * P)); const em = (i, j) => cruz[i * T + j];
  for (let i = 0; i < T; i++) for (let j = 0; j < T; j++) { if (i + 1 < T) dupla(em(i, j), em(i + 1, j)); if (j + 1 < T) dupla(em(i, j), em(i, j + 1)); }
  // rodovia: um anel de nós por sentido, com um nó exato em cada acesso
  const S = [], acessos = []; let ant = null; for (let s = 0; s < VIA.total; s += .5) { const e = eixo(s), k = Math.min(Math.abs(e.x), Math.abs(e.z)) - VIA.acesso; if (ant !== null && ant * k < 0 && Math.max(Math.abs(e.x), Math.abs(e.z)) > VIA.meia - 1) acessos.push(s); ant = k; }
  for (let s = 0; s < VIA.total; s += 46) if (!acessos.some(a => Math.abs(a - s) < 20)) S.push([s, false]); for (const a of acessos) S.push([a, true]); S.sort((a, b) => a[0] - b[0]);
  const aneis = [-7, 7].map(d => S.map(([s]) => { const e = eixo(s); return novo(e.x + e.nx * d, e.z + e.nz * d, true); })); S.forEach(([, acesso], k) => { const q = (k + 1) % S.length; liga(aneis[0][k], aneis[0][q]); liga(aneis[1][q], aneis[1][k]); if (acesso) { const a = aneis[0][k], b = aneis[1][k]; dupla(a, b); let m = 0, md = 1e9; for (const c of cruz) { const d = Math.hypot(nos[c].x - nos[a].x, nos[c].z - nos[a].z); if (d < md) { md = d; m = c; } } dupla(m, a); } });

  // Campo de distâncias até um nó (Dijkstra de trás para a frente), guardado: a malha não muda.
  const campos = new Map();
  function campo(alvo) {
    let q = campos.get(alvo); if (q) return q; const n = nos.length, custo = new Float32Array(n).fill(1e9), prox = new Int16Array(n).fill(-1), feito = new Uint8Array(n); custo[alvo] = 0;
    for (let k = 0; k < n; k++) { let u = -1, m = 1e9; for (let i = 0; i < n; i++) if (!feito[i] && custo[i] < m) { m = custo[i]; u = i; } if (u < 0) break; feito[u] = 1; for (const [a, d] of entra[u]) if (m + d < custo[a]) { custo[a] = m + d; prox[a] = u; } }
    campos.set(alvo, q = { custo, prox }); return q;
  }
  const noPerto = (x, z) => { let m = 0, md = 1e9; const f = distVia(x, z) > -40 && Math.max(Math.abs(x), Math.abs(z)) > 300; for (const n of nos) { const d = Math.hypot(n.x - x, n.z - z) + (f && !n.via ? 60 : 0); if (d < md) { md = d; m = n.i; } } return m; };
  // Melhor nó para começar: perto, na mesma rua e sem precisar dar meia-volta
  function comeco(v, alvo) { const { custo } = campo(alvo); let m = -1, md = 1e9; for (const n of nos) { const dx = n.x - v.x, dz = n.z - v.z, d = Math.hypot(dx, dz); if (d > 80) continue; const rua = Math.abs(dx) < 10 || Math.abs(dz) < 10 || n.via ? 0 : 90, vira = Math.cos(Math.atan2(dx, dz) - v.a) < -.2 && d > 6 ? 30 : 0, c = d + custo[n.i] + rua + vira; if (c < md) { md = c; m = n.i; } } return m < 0 ? noPerto(v.x, v.z) : m; }
  // Ponto da rua mais próximo (para parar perto de alguém que está na calçada)
  function naRua(x, z) { if (Math.max(Math.abs(x), Math.abs(z)) > 290) { const n = nos[noPerto(x, z)]; return { x: n.x, z: n.z }; } const r = v => Math.max(-N - .5, Math.min(N + .5, Math.round(v / P - .5) + .5)) * P, a = r(x), b = r(z); return Math.abs(a - x) < Math.abs(b - z) ? { x: a, z, a: 0 } : { x, z: b, a: Math.PI / 2 }; }
  return { nos, sai, campo, noPerto, comeco, naRua };
}
