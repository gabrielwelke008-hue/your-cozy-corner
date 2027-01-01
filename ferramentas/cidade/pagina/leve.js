// No celular as imagens grandes vêm menores, de um arquivo só (dados/leve.bin, feito por gera_leve.py), para o jogo caber na memória. Sem o arquivo, usa as normais.
export async function poupa(m) {
  try { const r = await fetch('./dados/leve.bin'); if (!r.ok) return; const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), I = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), U = new Map();
    for (const k in I) U.set(k, URL.createObjectURL(new Blob([new Uint8Array(b, 4 + n + I[k][0], I[k][1])], { type: 'image/webp' }))); m.setURLModifier(u => U.get(u.replace(/^(\.\/)+/, '')) || u); } catch { /* segue com as imagens normais */ }
}
