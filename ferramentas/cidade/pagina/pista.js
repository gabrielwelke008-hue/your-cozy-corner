// O chão das ruas: caimento do meio para a guia, ondulação do asfalto velho e quebra-molas. O desenho, o corpo, o carro e o trânsito leem a altura daqui.
import { RUAS } from './ruas.js';
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
// quebra-mola: eixo, rua, posição ao longo dela
export const LOMBADAS = [{ ns: 1, c: -76, m: 5, p: 42 }, { ns: 1, c: -76, m: 5, p: -40 }, { ns: 1, c: 76, m: 5, p: 34 }, { ns: 1, c: 76, m: 5, p: -52 }, { ns: 0, c: 0, m: 5, p: 42 }, { ns: 0, c: 0, m: 5, p: -36 }, { ns: 0, c: 88, m: 5, p: -44 }, { ns: 0, c: -88, m: 5, p: 40 }];
export const LOMBO = { alto: .1, meio: 1.85 };
const onda = (x, z) => Math.sin(x * .83 + Math.sin(z * .31) * 1.7) * .4 + Math.sin(z * .47 + Math.sin(x * .39 + z * .13) * 2.1) * .65 + Math.sin(z * 1.31 + x * .9) * .22;
export function relevo(x, z) {
  let h = 0, beira = 0; for (const s of RUAS.ns) { const d = Math.abs(x - s.c) / s.m; if (d < 1) { h = Math.max(h, .075 * (1 - d * d)); beira = Math.max(beira, Math.min(1, (1 - d) * s.m / 1.3)); } } for (const s of RUAS.lo) { const d = Math.abs(z - s.c) / s.m; if (d < 1) { h = Math.max(h, .075 * (1 - d * d)); beira = Math.max(beira, Math.min(1, (1 - d) * s.m / 1.3)); } }
  if (!beira) return 0; h += beira * .022 * onda(x, z); for (const l of LOMBADAS) { const a = l.ns ? x : z, t = Math.abs((l.ns ? z : x) - l.p); if (t < LOMBO.meio && Math.abs(a - l.c) < l.m) h += LOMBO.alto * (1 - (t / LOMBO.meio) ** 2) * lim((l.m - Math.abs(a - l.c)) / .5, 0, 1); } return Math.max(h, 0);
}
