// Sons de tiro e de impacto, feitos na hora por conta (sem arquivos de áudio).
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
export function criarSons() {
  let ctx = null, saida = null; const B = {};
  const buf = (d, f) => { const sr = ctx.sampleRate, n = sr * d | 0, b = ctx.createBuffer(1, n, sr), x = b.getChannelData(0); f(x, n, sr); let m = 0; for (let i = 0; i < n; i++) m = Math.max(m, Math.abs(x[i])); for (let i = 0; i < n; i++) x[i] *= .95 / (m || 1) * Math.min(1, (n - i) / 400); return b; };
  // tiro de verdade: estalo da pressão, explosão grave, soco no peito e o eco voltando das paredes
  const tiro = rifle => buf(rifle ? 1.1 : .9, (x, n, sr) => { let a = 0, a2 = 0, b = 0, b2 = 0, fase = 0, dc = 0; const dur = rifle ? .05 : .036, ecos = [.043, .082, .127, .19, .27].map(t => [t * (.85 + Math.random() * .3), .5 + Math.random() * .5]);
    for (let i = 0; i < n; i++) { const t = i / sr, w = Math.random() * 2 - 1, fc = 650 + (rifle ? 6200 : 7200) * Math.exp(-t / .011), k = 1 - Math.exp(-6.283 * fc / sr), k2 = 1 - Math.exp(-6.283 * (420 + 900 * Math.exp(-t / .18)) / sr); a += (w - a) * k; a2 += (a - a2) * k; b += (w - b) * k2; b2 += (b - b2) * k2; fase += 6.283 * ((rifle ? 48 : 62) + (rifle ? 120 : 150) * Math.exp(-t / .016)) / sr;
      let s = (t < .0011 ? 1.5 * (1 - 2 * t / .0011) : 0) + (t < .004 ? w * (1 - t / .004) * .8 : 0) + a2 * 2.6 * Math.exp(-t / dur) + Math.sin(fase) * 1.15 * Math.exp(-t / (rifle ? .075 : .055)), e = Math.exp(-t / .2) * .55; for (const [q, g] of ecos) if (t > q) e += g * .75 * Math.exp(-(t - q) / .035) * Math.min(1, (t - q) / .004) * Math.exp(-q * 5); s += b2 * 1.5 * e * Math.min(1, t / .012);
      if (!rifle && t > .052) s += (Math.sin(t * 19500) + Math.sin(t * 27100) * .6) * .05 * Math.exp(-(t - .052) / .007); s = Math.tanh(s * 1.7); dc += (s - dc) * .002; x[i] = s - dc; } });
  const parcial = (x, sr, L) => { for (const [f, g, d] of L) for (let i = 0; i < x.length; i++) x[i] += Math.sin(6.283 * f * i / sr) * g * Math.exp(-i / sr / d); };
  const chiado = (x, sr, fc, g, d, t0 = 0) => { let a = 0; const k = 1 - Math.exp(-6.283 * fc / sr); for (let i = t0 * sr | 0; i < x.length; i++) { a += (Math.random() * 2 - 1 - a) * k; x[i] += a * g * Math.exp(-(i / sr - t0) / d); } };
  const BATE = { metal: () => buf(.32, (x, n, sr) => { const f = 1500 + Math.random() * 700; parcial(x, sr, [[f, .5, .05], [f * 1.72, .4, .035], [f * 2.63, .3, .05], [f * 3.9, .2, .02]]); chiado(x, sr, 7000, 1.4, .004); }), pedra: () => buf(.3, (x, n, sr) => { chiado(x, sr, 2600, 3, .014); chiado(x, sr, 700, 4, .03); for (let i = 0; i < 6; i++) chiado(x, sr, 3200, .35 * Math.random(), .006, .05 + Math.random() * .2); }), carne: () => buf(.16, (x, n, sr) => { chiado(x, sr, 480, 5, .022); chiado(x, sr, 2200, .7, .006); parcial(x, sr, [[95, .6, .03]]); }), vidro: () => buf(.4, (x, n, sr) => { for (let i = 0; i < 12; i++) { const t0 = Math.random() ** 2 * .2, f = 3200 + Math.random() * 4200; for (let j = t0 * sr | 0; j < n; j++) x[j] += Math.sin(6.283 * f * j / sr) * .3 * Math.exp(-(j / sr - t0) / .018); } chiado(x, sr, 8000, 1.2, .012); }), couro: () => buf(.14, (x, n, sr) => { chiado(x, sr, 750, 4, .02); }) };
  const pega = (k, faz) => { const l = B[k] || (B[k] = []); if (l.length < 3) l.push(faz()); return l[Math.random() * l.length | 0]; };
  const toca = (b, vol, abafa = 20000, ritmo = 1, quando = 0) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = ritmo * (.96 + Math.random() * .08); g.gain.value = vol; let f = s; if (abafa < 18000) { f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = abafa; s.connect(f); } f.connect(g).connect(saida); s.start(ctx.currentTime + quando); };
  const pronto = () => ctx && ctx.state === 'running';
  return {
    amostra: (k, c) => { ctx = ctx || c; return BATE[k] ? BATE[k]() : tiro(k === 'rifle'); }, // para medir nos testes
    liga(c) { if (ctx) return; ctx = c; saida = ctx.createDynamicsCompressor(); saida.threshold.value = -14; saida.ratio.value = 5; saida.attack.value = .002; saida.release.value = .12; saida.connect(ctx.destination); for (const r of [false, true]) pega(r ? 'rifle' : 'pistola', () => tiro(r)); },
    tiro(rifle, longe = 0) { if (pronto()) toca(pega(rifle ? 'rifle' : 'pistola', () => tiro(rifle)), (rifle ? .8 : .72) / (1 + longe * .09), longe > 3 ? lim(15000 - longe * 520, 1800, 20000) : 20000); },
    bate(mat, longe) { if (pronto()) toca(pega(mat, BATE[mat] || BATE.pedra), .5 / (1 + longe * .13), 20000, 1, Math.min(.12, longe / 340)); },
  };
}
