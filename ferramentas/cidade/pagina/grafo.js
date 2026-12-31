// As ruas como uma rede: acha a faixa mais perto de um ponto e o caminho mais curto entre duas faixas, respeitando a mão.
export function criarGrafo(V) {
  const L = 40, G = new Map(), k = (i, j) => i * 4096 + j;
  for (const v of V) if (v.faixa) for (let i = 0; i < v.n - 1; i++) { const ax = v.l[i * 2], az = v.l[i * 2 + 1], bx = v.l[i * 2 + 2], bz = v.l[i * 2 + 3], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6)); for (let q = 0; q < n; q++) { const x = ax + (bx - ax) * q / n, z = az + (bz - az) * q / n, c = k(Math.floor(x / L), Math.floor(z / L)); if (!G.has(c)) G.set(c, []); G.get(c).push([x, z, v, v.d[i] + (v.d[i + 1] - v.d[i]) * q / n, Math.atan2(bx - ax, bz - az)]); } }
  // giro: se vier, prefere a faixa que vai para o mesmo lado
  const perto = (x, z, giro = null) => { let me = null, m = 1e9; const i = Math.floor(x / L), j = Math.floor(z / L); for (let r = 1; r < 6 && !me; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const q of G.get(k(i + a, j + b)) || []) { const d = Math.hypot(q[0] - x, q[1] - z) + (giro === null ? 0 : (1 - Math.cos(q[4] - giro)) * 9); if (d < m) { m = d; me = q; } } return me && { x: me[0], z: me[1], v: me[2], s: me[3], a: me[4], d: m }; };
  const g = new Float64Array(V.length), de = new Int32Array(V.length);
  function rota(A, B) { // devolve os pontos do caminho, de A até B
    if (!A || !B) return null; if (A.v === B.v && B.s >= A.s) return corta(A.v, A.s, B.s, []); g.fill(1e9); de.fill(-1); const H = [], poe = (f, n) => { let i = H.push([f, n]) - 1; while (i) { const p = i - 1 >> 1; if (H[p][0] <= f) break; H[i] = H[p]; H[p] = [f, n]; i = p; } }, tira = () => { const r = H[0], u = H.pop(); if (H.length) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= H.length) break; if (q + 1 < H.length && H[q + 1][0] < H[q][0]) q++; if (H[q][0] >= u[0]) break; H[i] = H[q]; i = q; } H[i] = u; } return r; };
    for (const p of A.v.prox) { g[p.id] = A.v.L - A.s; poe(g[p.id], p.id); } while (H.length) { const [f, n] = tira(); if (n === B.v.id) break; if (f > g[n]) continue; const v = V[n]; for (const p of v.prox) { const c = f + v.L; if (c < g[p.id]) { g[p.id] = c; de[p.id] = n; poe(c, p.id); } } }
    if (g[B.v.id] >= 1e9) return null; const C = []; for (let n = B.v.id; n >= 0 && C.length < 900; n = de[n]) C.push(V[n]); C.reverse(); const P = corta(A.v, A.s, A.v.L, []); C.forEach((v, i) => corta(v, 0, i === C.length - 1 ? B.s : v.L, P)); return P;
  }
  const corta = (v, a, b, P) => { const em = s => { let i = 1; while (i < v.n - 1 && v.d[i] < s) i++; const t = (s - v.d[i - 1]) / Math.max(.01, v.d[i] - v.d[i - 1]), q = i * 2; return [v.l[q - 2] + (v.l[q] - v.l[q - 2]) * t, v.l[q - 1] + (v.l[q + 1] - v.l[q - 1]) * t]; }; P.push(em(a)); for (let i = 1; i < v.n - 1; i++) if (v.d[i] > a && v.d[i] < b) P.push([v.l[i * 2], v.l[i * 2 + 1]]); P.push(em(b)); return P; };
  return { perto, rota };
}
