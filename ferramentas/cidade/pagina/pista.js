// O chão da cidade: ladeira, caimento da rua para a guia, ondulação do asfalto velho, quebra-molas e o patamar de cada lote. O desenho, o corpo, o carro e o trânsito leem a altura daqui.
import { M } from './mapa.js';
const lim = (v, a, b) => v < a ? a : v > b ? b : v; export const PASSEIO = .15, LOMBO = { alto: .1, meio: 1.85 };
// um lugar feito à parte, longe da cidade, diz o próprio chão (miami.js)
export const LUGAR = { f: null };
// altura do terreno, sem rua nem calçada
export function altura(x, z) { if (LUGAR.f && LUGAR.f.dentro(x, z)) return LUGAR.f.altura(x, z); const n = M.ng, u = lim((x + M.meio) / 4, 0, n - 1.001), v = lim((z + M.meio) / 4, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, H = M.alt, k = j * n + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + n] * (1 - a) + H[k + n + 1] * a) * b) * .01; }
// distância até a guia: positiva na rua, negativa na calçada
export function guia(x, z) { if (LUGAR.f && LUGAR.f.dentro(x, z)) return LUGAR.f.guia(x, z); const n = M.ns, u = lim(x + M.meio, 0, n - 1.001), v = lim(z + M.meio, 0, n - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, S = M.sd, k = j * n + i; return ((S[k] * (1 - a) + S[k + 1] * a) * (1 - b) + (S[k + n] * (1 - a) + S[k + n + 1] * a) * b) / 18; }
const onda = (x, z) => Math.sin(x * .83 + Math.sin(z * .31) * 1.7) * .4 + Math.sin(z * .47 + Math.sin(x * .39 + z * .13) * 2.1) * .65 + Math.sin(z * 1.31 + x * .9) * .22;
export function relevo(x, z, d = guia(x, z)) { // só o que a rua tem a mais que o terreno
  if (d <= 0 || LUGAR.f && LUGAR.f.dentro(x, z)) return 0; const q = 1 - Math.min(1, d / 4); let h = .075 * (1 - q * q) + Math.min(1, d / 1.3) * .022 * onda(x, z); for (const l of M.lomb) { const dx = x - l[0], dz = z - l[1]; if (dx * dx + dz * dz > 64) continue; const t = Math.abs(dx * l[2] + dz * l[3]); if (t < LOMBO.meio && Math.abs(dx * l[3] - dz * l[2]) < l[4]) h += LOMBO.alto * (1 - (t / LOMBO.meio) ** 2) * lim(d / .5, 0, 1); } return Math.max(h, 0);
}
export const rua = (x, z) => altura(x, z) + relevo(x, z);
// patamares: dentro do lote o chão é plano, na altura da porta
const L = 16, G = new Map(), k = (i, j) => i * 4096 + j;
export function patamar(x, z, s, c, w, d, y) { const p = { x, z, s, c, w, d, y }, X = [0, w * c, -d * s, w * c - d * s].map(v => v + x), Z = [0, -w * s, -d * c, -w * s - d * c].map(v => v + z); for (let i = Math.floor(Math.min(...X) / L); i <= Math.floor(Math.max(...X) / L); i++) for (let j = Math.floor(Math.min(...Z) / L); j <= Math.floor(Math.max(...Z) / L); j++) { const q = k(i, j); if (!G.has(q)) G.set(q, []); G.get(q).push(p); } }
export function noPatamar(x, z) { if (LUGAR.f && LUGAR.f.dentro(x, z)) return LUGAR.f.tudo(x, z); const l = G.get(k(Math.floor(x / L), Math.floor(z / L))); if (l) for (const p of l) { const dx = x - p.x, dz = z - p.z, u = dx * p.c - dz * p.s, v = dx * p.s + dz * p.c; if (u > 0 && u < p.w && v < 0 && v > -p.d) return p; } return null; }
