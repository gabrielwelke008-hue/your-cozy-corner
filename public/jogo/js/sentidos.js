// Visão com parede no meio, campo de visão e o que dá para descrever a cada distância.
import { perto } from './mundo.js';

export const angulo = a => Math.atan2(Math.sin(a), Math.cos(a));
// Tem parede entre os dois pontos? (na altura dos olhos; postes e troncos finos não escondem ninguém)
export function linhaLivre(ax, az, bx, bz, h = 1.4, hb = h) { // hb = altura do alvo: agachado, um muro baixo já esconde
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz), n = Math.max(1, Math.ceil(L / 7)); let ult = null;
  for (let i = 0; i <= n; i++) {
    const l = perto(ax + dx * i / n, az + dz * i / n); if (l === ult) continue; ult = l;
    for (const b of l) {
      if (b.y < Math.min(h, hb) || b.tela || b.x1 - b.x0 < .8 && b.z1 - b.z0 < .8 || b.porta?.ang > .6) continue; let t0 = 0, t1 = 1;
      for (const [p, v, a, z] of [[ax, dx, b.x0, b.x1], [az, dz, b.z0, b.z1]]) { if (Math.abs(v) < 1e-6) { if (p < a || p > z) t1 = -1; continue; } let q = (a - p) / v, w = (z - p) / v; if (q > w) [q, w] = [w, q]; t0 = Math.max(t0, q); t1 = Math.min(t1, w); }
      if (t0 < t1 && b.y >= h + (hb - h) * t1) return false;
    }
  }
  return true;
}
// o = { x, z, a }. meio = metade do campo de visão, em radianos.
export const escuro = { v: 0 }; // à noite todo mundo enxerga menos longe
export function enxerga(o, x, z, alcance, meio, hb = 1.4) {
  alcance *= 1 - escuro.v * .3;
  const dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz); if (d > alcance) return false; if (d > 1.2 && Math.abs(angulo(Math.atan2(dx, dz) - o.a)) > meio) return false; return linhaLivre(o.x, o.z, x, z, 1.5, hb);
}

const CORES_ERRO = ['preta', 'branca', 'cinza', 'azul', 'vermelha', 'verde'];
// O que uma pessoa (ou câmera) consegue contar de alguém. desc = aparência real; atencao e qualidade de 0 a 1.
// Devolve só o que foi visto. certo: false quer dizer "acho que".
export function observar(desc, d, atencao, qualidade = 1, sorte = Math.random) {
  const f = {}, k = (.6 + atencao * .5) * qualidade, põe = (nome, valor, certeza) => f[nome] = { valor, certeza: Math.max(.1, Math.min(1, certeza)) };
  if (desc.veiculo) {
    if (d < 55 * k) { const c = 1.15 - d / (50 * k); põe('veiculo', { tipo: desc.veiculo.tipo, cor: desc.veiculo.cor, id: d < 12 * k && sorte() < .35 + atencao * .5 ? desc.veiculo.id : null }, c); }
    if (!desc.aberto && d > 9 * k) return f; // dentro do carro quase não dá para ver a pessoa
  }
  const dd = desc.veiculo && !desc.aberto ? d * 2 : d;
  if (dd < 38 * k) { const c = 1.15 - dd / (34 * k), erra = sorte() > c + .35; põe('camisa', erra ? CORES_ERRO[Math.floor(sorte() * 6)] : desc.camisa, erra ? .25 : c); }
  if (dd < 20 * k && !desc.veiculo) põe('calca', desc.calca, 1.1 - dd / (20 * k)); if (dd < 15 * k) põe('corpo', desc.corpo, 1.1 - dd / (16 * k)); if (dd < 6 * k && desc.rosto) põe('rosto', desc.rosto, 1.1 - dd / (8 * k));
  if (desc.arma && dd < 28 * k) põe('arma', desc.arma, 1.15 - dd / (28 * k));
  return f;
}
