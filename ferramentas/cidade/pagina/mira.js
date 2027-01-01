// A mira da tela. Solto com arma na mão: um pontinho. Mirando: um anel que nasce pequeno, abre, e vai fechando enquanto a mão firma.
// O tamanho do anel é o espalhamento de verdade: a bala sai em algum lugar dentro dele. Cada tiro abre, andar abre, agachar fecha.
// Acertou: um X branco dentro do anel. Matou: o X e o anel ficam vermelhos por um instante.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
//            firme, aberto, abre por tiro, fecha por segundo
const ARMA = { pistola: [.021, .032, .011, 4.2], rifle: [.018, .032, .0052, 5], doze: [.03, .04, .024, 3] };
export function criarMira(caixa) {
  caixa.innerHTML = '<svg aria-hidden="true"><circle class="s"/><circle class="a"/><circle class="p"/><g></g></svg>';
  const svg = caixa.firstChild, [som, anel, ponto, xis] = svg.children; let t = 0, tiros = 0, mov = 0, R = .012, x = 0, morte = false, w = 0, h = 0, dono = '', a0 = 0;
  const poe = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); };
  function passo(dt, { modo, fov, v = 0, baixo = false, arma = 'pistola' }) {
    const A = ARMA[arma] || ARMA.pistola; if (modo !== 'nada' && modo !== dono && modo === 'anel') { t = 0; R = .011; } dono = modo; if (modo === 'anel') t += dt;
    tiros *= Math.exp(-dt * A[3]); mov += (lim(v / 3.6, 0, 1) * .013 - mov) * (1 - Math.exp(-dt * 6));
    const base = t < .3 ? .011 + (A[1] - .011) * (1 - (1 - t / .3) ** 2) : A[0] + (A[1] - A[0]) * Math.exp(-(t - .3) * 3.6), alvo = (base + mov) * (baixo ? .74 : 1) + tiros;
    R += (alvo - R) * (1 - Math.exp(-dt * 34)); x = Math.max(0, x - dt);
    const H = innerHeight, u = Math.max(.75, H / 720), px = Math.tan(R) / Math.tan(fov * Math.PI / 360) * H / 2, L = Math.ceil(H * .3);
    if (w !== L) { w = L; poe(svg, { width: L, height: L, viewBox: `${-L / 2} ${-L / 2} ${L} ${L}` }); }
    const liga = modo === 'nada' ? 0 : 1; a0 += (liga - a0) * (1 - Math.exp(-dt * 30)); caixa.style.opacity = a0 < .02 ? 0 : a0; if (a0 < .02) return;
    const an = modo === 'anel', verm = x > 0 && morte, cor = verm ? '#ff3b30' : '#f2f2f2';
    poe(som, { r: px, 'stroke-width': 2.6 * u, visibility: an ? 'visible' : 'hidden' }); poe(anel, { r: px, 'stroke-width': 1.25 * u, stroke: cor, visibility: an ? 'visible' : 'hidden' }); poe(ponto, { r: 1.6 * u, visibility: an ? 'hidden' : 'visible' });
    if (x > 0) { const c = 4.2 * u, f = (morte ? 11.5 : 9.5) * u; if (h !== f + cor) { h = f + cor; xis.innerHTML = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([i, j]) => `<path d="M${i * c} ${j * c}L${i * f} ${j * f}" stroke="rgba(0,0,0,.45)" stroke-width="${3.6 * u}"/><path d="M${i * c} ${j * c}L${i * f} ${j * f}" stroke="${verm ? '#ff3b30' : '#fff'}" stroke-width="${2 * u}"/>`).join(''); } xis.style.opacity = Math.min(1, x / .09); } else if (xis.style.opacity !== '0') xis.style.opacity = '0';
  }
  return { passo, get abertura() { return R; }, atirou(arma) { const A = ARMA[arma] || ARMA.pistola; tiros = Math.min(.034, tiros + A[2]); }, acertou(matou) { if (!matou && morte && x > .1) return; morte = !!matou; x = matou ? .4 : .26; },
    // direção da bala: dentro do anel, com mais chance de sair perto do meio
    desvio(d, lat, sai) { const a = Math.random() * TAU, r = Math.tan(R) * Math.random() ** 1.7; sai.copy(d).addScaledVector(lat, Math.cos(a) * r); sai.y += Math.sin(a) * r; return sai.normalize(); } };
}
