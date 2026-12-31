// O traçado da cidade, preparado por assar/mapa.py: relevo, ruas, faixas, quadras, lotes e mobília.
export async function lerMapa(base) {
  const b = await (await fetch(base + 'dados/mapa.bin')).arrayBuffer(), n = new DataView(b).getUint32(0, true), m = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n, T = { uint16: Uint16Array, int16: Int16Array, uint32: Uint32Array, int8: Int8Array };
  m.le = k => { const [t, p, q] = m.arq[k]; return new T[t](b, o + p, q); }; Object.assign(M, m, { alt: m.le('alt'), sd: m.le('sd') }); return M;
}
export const M = {};
