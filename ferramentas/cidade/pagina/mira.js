// A mira da tela: só uma bolinha branca pequena, sempre igual. Quando o tiro pega, um X bem pequeno aparece em volta dela: branco se feriu, vermelho se matou.
// R é o quanto a bala pode desviar (abre a cada tiro e andando, fecha parado e agachado). Não aparece na tela.
// Levou tiro: um arco vermelho em volta do centro mostra de que lado veio.
const lim = (x, a, b) => Math.max(a, Math.min(b, x)), TAU = Math.PI * 2;
//            firme, aberto, abre por tiro, fecha por segundo
const ARMA = { pistola: [.006, .013, .008, 4.2], beretta: [.0055, .012, .008, 4.2], magnum: [.004, .012, .016, 3], pesada: [.0045, .0125, .0165, 3], mac: [.011, .021, .0056, 4.4], tripla: [.016, .024, .02, 3], vityaz: [.0065, .0135, .004, 5], rifle: [.005, .012, .0042, 5], m4: [.0042, .0105, .0036, 5.4], doze: [.012, .02, .018, 3], sniper: [.02, .034, .02, 2.6], sniper2: [.018, .03, .02, 2.8] };
export function criarMira(caixa) {
  caixa.innerHTML = '<svg aria-hidden="true"><g></g><circle class="p"/></svg><svg class="veio" aria-hidden="true"></svg>';
  const svg = caixa.firstChild, [xis, ponto] = svg.children, veio = caixa.lastChild, arcos = []; let t = 0, tiros = 0, mov = 0, R = .012, x = 0, morte = false, D = .3, w = 0, h = 0, dono = '', a0 = 0;
  const poe = (e, o) => { for (const k in o) e.setAttribute(k, o[k]); };
  function passo(dt, { modo, fov, v = 0, baixo = false, arma = 'pistola' }) {
    const A = ARMA[arma] || ARMA.pistola; if (modo !== 'nada' && modo !== dono && modo === 'anel') { t = 0; R = .006; } dono = modo; if (modo === 'anel') t += dt;
    tiros *= Math.exp(-dt * A[3]); mov += (lim(v / 3.6, 0, 1) * .012 - mov) * (1 - Math.exp(-dt * 6));
    const base = t < .3 ? .006 + (A[1] - .006) * (1 - (1 - t / .3) ** 2) : A[0] + (A[1] - A[0]) * Math.exp(-(t - .3) * 3.6), alvo = (base + mov) * (baixo ? .74 : 1) + tiros;
    R += (alvo - R) * (1 - Math.exp(-dt * 34)); x = Math.max(0, x - dt);
    const H = innerHeight, u = Math.max(.75, H / 720), L = Math.ceil(H * .12);
    if (w !== L) { w = L; poe(svg, { width: L, height: L, viewBox: `${-L / 2} ${-L / 2} ${L} ${L}` }); }
    olhaArcos(dt, H);
    const liga = modo === 'nada' ? 0 : 1; a0 += (liga - a0) * (1 - Math.exp(-dt * 30)); svg.style.opacity = a0 < .02 ? 0 : a0; if (a0 < .02) return;
    poe(ponto, { r: 1.9 * u });
    if (x > 0) { // quatro risquinhos em X, sem encostar na bolinha
      const k = (morte ? 1.12 : 1) * u, ch = k + (morte ? 'm' : 'a'); if (h !== ch) { h = ch; xis.innerHTML = [45, 135, 225, 315].map(a => `<path transform="rotate(${a})" d="M${4.1 * k} 0H${7.6 * k}" stroke="rgba(0,0,0,.45)" stroke-width="${2.3 * u}" stroke-linecap="round"/><path transform="rotate(${a})" d="M${4.1 * k} 0H${7.6 * k}" stroke="${morte ? '#ff2b36' : '#fff'}" stroke-width="${1.35 * u}" stroke-linecap="round"/>`).join(''); }
      const q = Math.min(1, (D - x) / .05); xis.style.transform = `scale(${1.35 - .35 * q})`; xis.style.opacity = Math.min(1, x / .14); } else if (xis.style.opacity !== '0') xis.style.opacity = '0';
  }
  // arcos de onde veio o tiro: giram junto com a câmera e somem sozinhos
  function olhaArcos(dt, H) {
    if (!arcos.length) { if (veio.firstChild) veio.replaceChildren(); return; } const L = H * .46, r = L * .43, e = H * .0105; poe(veio, { width: L, height: L, viewBox: `${-L / 2} ${-L / 2} ${L} ${L}` });
    for (let i = arcos.length - 1; i >= 0; i--) { const a = arcos[i]; if ((a.t -= dt) <= 0) { a.e.remove(); arcos.splice(i, 1); continue; } if (!a.e) { a.e = document.createElementNS('http://www.w3.org/2000/svg', 'path'); veio.append(a.e); } const A = a.de(), w = .36 + .1 * a.f, x = k => `${Math.sin(k) * r} ${-Math.cos(k) * r}`, y = k => `${Math.sin(k) * (r + e * (1 + a.f))} ${-Math.cos(k) * (r + e * (1 + a.f))}`; poe(a.e, { d: `M${x(A - w)}A${r} ${r} 0 0 1 ${x(A + w)}Q${Math.sin(A + w * .6) * (r + e)} ${-Math.cos(A + w * .6) * (r + e)} ${y(A)}Q${Math.sin(A - w * .6) * (r + e)} ${-Math.cos(A - w * .6) * (r + e)} ${x(A - w)}Z`, fill: '#d8142a', opacity: Math.min(1, a.t / .5) * .9 }); }
  }
  return { passo, get abertura() { return R; }, atirou(arma) { const A = ARMA[arma] || ARMA.pistola; tiros = Math.min(.034, tiros + A[2]); }, acertou(matou) { if (!matou && morte && x > .1) return; morte = !!matou; x = D = matou ? .5 : .32; },
    // de: função que dá o ângulo na tela (0 = em frente, cresce para a direita)
    levou(de, f = .5) { arcos.push({ de, f, t: 1.7 }); if (arcos.length > 4) arcos.shift().e?.remove(); },
    // direção da bala: perto da bolinha, com mais chance de sair bem no meio
    desvio(d, lat, sai) { const a = Math.random() * TAU, r = Math.tan(R) * Math.random() ** 1.7; sai.copy(d).addScaledVector(lat, Math.cos(a) * r); sai.y += Math.sin(a) * r; return sai.normalize(); } };
}
