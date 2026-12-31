// Alguém tira o jogador do carro: chega na porta do motorista, abre, puxa pelo tronco e joga no chão. Serve para o policial e para o dono do carro.
// Enquanto a porta abre ainda dá para acelerar e escapar.
import * as THREE from 'three';
const V = THREE.Vector3, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), S = (x, a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, UP = new V(0, 1, 0), ABRE = .55, PUXA = .95, SOLTA = 1.45;
export function criarTirada({ J, carro, corpo, jogo, mundo, som, C }) {
  let q = null, porta = 0; const p = new V();
  const eu = { get on() { return q; }, porta: rumo, livre: () => !q && J.noCarro && J.dirigindo && Math.hypot(carro.vx || 0, carro.vz || 0) < 2,
    // manda a pessoa para a porta do motorista, dando a volta no carro. Devolve [vx, vz, distância até a porta]
    vai(g, f = 1) { let [x, z, d] = rumo(g); const K = g.J, X = x - K.p.x, Z = z - K.p.z, l = Math.hypot(X, Z) || 1, t = K.tempo - (g.vaiT ?? K.tempo); g.vaiT = K.tempo; g.travou = d < 2.1 && Math.hypot(K.v.x, K.v.z) < .4 && t < .5 ? (g.travou || 0) + t : 0; if (g.travou > .5) d = Math.min(d, .5); return [X / l * f, Z / l * f, d]; }, // espremido entre dois carros: estica o braço dali mesmo
    comeca(g, fim) { if (!eu.livre()) return false; q = { g, t: 0, fim, a0: g.J.a, x0: g.J.p.x, z0: g.J.p.z }; g.J.mira = g.J.agachado = g.J.rapido = false; if (jogo.fechadura?.aberta) jogo.fechadura.fecha?.(); return true; }, passo, maos };
  function rumo(g) { const K = g.J, [l, f] = carro.local(K.p.x, K.p.z), P = l > .7 ? [1.36, -.25] : Math.abs(f) < 2.75 && l > -1.5 ? [l < 0 ? -1.75 : l, (f < 0 ? -1 : 1) * 3] : Math.abs(f) < 2.75 ? [-1.75, (f < 0 ? -1 : 1) * 3] : [1.6, (f < 0 ? -1 : 1) * 3], w = carro.lugar(P[0], 0, P[1]), d = carro.lugar(1.36, 0, -.25); return [w.x, w.z, Math.hypot(d.x - K.p.x, d.z - K.p.z)]; }
  const moto = () => jogo.atual.t === 'moto';
  function passo(dt) {
    if (!q) { if (porta > 0) { if (J.noCarro) { porta = Math.max(0, porta - dt * 2.4); carro.abre = Math.max(carro.abre, porta); } else if ((porta -= dt) < .1) porta = 0; } return; }
    const g = q.g, K = g.J; q.t += dt; if (!g.vivo || K.mole || K.ac && !K.ac.golpe) { q = null; return; }
    if (q.t < PUXA) { // no banco: a porta abre
      if (!J.noCarro) { q = null; return; } if (Math.hypot(carro.vx || 0, carro.vz || 0) > 3.2) { porta = carro.abre; q = null; som(1); return; }
      const k = S(q.t, 0, .25), w = carro.lugar(1.36 + .12 * S(q.t, .2, .5), 0, -.25 - .5 * S(q.t, .2, .5)); K.p.x = q.x0 + (w.x - q.x0) * k; K.p.z = q.z0 + (w.z - q.z0) * k; K.v.set(0, 0, 0); K.a = volta(q.a0 + volta(carro.a - Math.PI / 2 - q.a0) * k); if (!moto()) { if (!q.trinco && q.t > .18) { q.trinco = true; som(1); } carro.abre = 1.05 * S(q.t, .2, ABRE); porta = carro.abre; } return; }
    if (!q.saiu) { q.saiu = true; carro.v = carro.vx = carro.vz = carro.w = 0; if (moto()) jogo.largaMoto(false); else J.largaCarro(0); J.arma = 'nada'; const w = carro.p.x > 9e3 ? J.p.clone() : carro.lugar(.55, 0, -.1); J.p.set(w.x, 0, w.z); J.a = carro.p.x > 9e3 ? J.a : carro.a - Math.PI / 2; J.v.set(0, 0, 0); J.ac = null; J.agir('derrubado', { de: 13, ate: 43, ritmo: 1, entra: .02, sai: () => J.agir('levanta', { ate: 62, livre: 49, ritmo: 1.15, entra: .42 }) }); corpo.inc.visible = true; som(3); C.treme = Math.max(C.treme || 0, .05); jogo.ferido(4); q.solto = carro.p.x > 9e3; }
    if (!q.solto) { carro.abre = 1.05; porta = 1.05; const k = Math.min(1, (q.t - PUXA) / (SOLTA - PUXA)), e = 1 - (1 - k) ** 2, w = carro.lugar(.55 + 1.35 * e, 0, -.1 + .5 * e); if (k < 1 && J.ac?.p) { J.ac.p.x += w.x - J.p.x; J.ac.p.z += w.z - J.p.z; J.p.x = w.x; J.p.z = w.z; J.v.set(0, 0, 0); J.y = mundo.solo(w.x, w.z); corpo.g.position.set(w.x, J.y - .42 * (1 - e), w.z); corpo.mundo(); } }
    if (q.t > SOLTA + .1) { const f = q.fim; q = null; f?.(); }
  }
  // as mãos de quem puxa: primeiro na maçaneta, depois na roupa
  function maos() { if (!q || !q.g.corpo.g.visible) return; const c = q.g.corpo, o = c.o, m = (l, alvo, w) => { if (w > .01) c.alcanca(o[l + 'Arm'], o[l + 'ForeArm'], o[l + 'Hand'], alvo, w, UP); }; if (!moto() && q.t < ABRE) m('Right', carro.macaneta(false), S(q.t, .02, .16) * (1 - S(q.t, .42, ABRE))); if (q.t > .4) { corpo.o.Spine2.getWorldPosition(p); const w = S(q.t, .42, .62) * (1 - S(q.t, 1.15, 1.35)), d = p.clone().sub(q.g.J.p).setY(0).normalize(); m('Left', p.clone().add(new V(d.z * .13, .05, -d.x * .13)), w); m('Right', p.clone().add(new V(-d.z * .13, .05, d.x * .13)), w); } c.mundo(); }
  return eu;
}
