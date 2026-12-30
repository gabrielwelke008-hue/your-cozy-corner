// Movimento de gente de verdade (motion matching): modelos/movimentos.glb guarda milhares de quadros gravados com pessoas
// andando, correndo, freando, virando e andando de lado com arma. A cada décimo de segundo o jogo procura o quadro que
// melhor combina com a pose de agora e com o caminho que o jogador pediu, e escorrega de um para o outro sem tranco.
// Gravações: CMU Graphics Lab Motion Capture Database e 100STYLE (Ian Mason, CC BY 4.0). Ver ferramentas/movimento.py.
import * as THREE from 'three';

const V3 = THREE.Vector3, Q = THREE.Quaternion, lim = THREE.MathUtils.clamp;
const NJ = 20, NF = 26, FUT = [8, 16, 26]; // juntas, números por quadro na busca, quadros à frente no caminho
const PAR = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 17, 18, 19, 14, 15, 16]; // junta do outro lado (para espelhar)
const OSSOS = ['Body', 'Abdomen', 'Torso', 'Chest', 'Neck', 'Head', 'ShoulderL', 'UpperArmL', 'LowerArmL', 'WristL', 'ShoulderR', 'UpperArmR', 'LowerArmR', 'WristR', 'UpperLegL', 'LowerLegL', 'FootL', 'UpperLegR', 'LowerLegR', 'FootR'];

export async function carregarMovimentos(url) {
  const b = await (await fetch(url)).arrayBuffer(), n = new DataView(b).getUint32(12, true), j = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 20, n))).extras, o = 28 + n, N = j.quadros;
  const P = (k, T = Int16Array) => { const [i, t, e] = j.partes[k], a = new T(b, o + i, t); if (T === Uint8Array) return a; const f = new Float32Array(t); for (let q = 0; q < t; q++) f[q] = a[q] / e; return f; };
  const giro = new Int16Array(b, o + j.partes.giro[0], j.partes.giro[1]), M = { N, fps: j.fps, giro, quadril: P('quadril'), pes: P('pes'), anda: P('anda'), toca: P('toca', Uint8Array), clipes: j.clipes, dono: new Uint8Array(N) };
  M.clipes.forEach((c, i) => M.dono.fill(i, c.i, c.i + c.f)); return M;
}
// Números que descrevem cada quadro: pés (lugar e velocidade), velocidade do corpo e o caminho dos próximos instantes.
// A segunda metade da tabela é o mesmo movimento espelhado.
function tabela(M) {
  if (M.tab) return; const { N, fps } = M, T = M.tab = new Float32Array(N * 2 * NF), f = new Float32Array(NF);
  for (const c of M.clipes) for (let k = 0; k < c.f; k++) {
    const i = c.i + k, a = Math.min(k + 1, c.f - 1) + c.i, z = Math.max(k - 1, 0) + c.i, h = fps / Math.max(1, a - z); for (let q = 0; q < 6; q++) { f[q] = M.pes[i * 6 + q]; f[6 + q] = (M.pes[a * 6 + q] - M.pes[z * 6 + q]) * h; }
    f[12] = M.anda[i * 3]; f[13] = M.anda[i * 3 + 1]; let x = 0, y = 0, g = 0, w = 0;
    for (let t = 1, u = 0; u < FUT.length; t++) { const p = Math.min(c.i + k + t, c.i + c.f - 1), vx = M.anda[p * 3], vz = M.anda[p * 3 + 1], s = Math.sin(g), o = Math.cos(g); w = k + t < c.f ? M.anda[p * 3 + 2] : 0; x += (vx * o + vz * s) / fps; y += (-vx * s + vz * o) / fps; g += w / fps; if (t === FUT[u]) { f[14 + u * 4] = x; f[15 + u * 4] = y; f[16 + u * 4] = Math.sin(g); f[17 + u * 4] = Math.cos(g); u++; } }
    T.set(f, i * NF); const e = (N + i) * NF; T.set(f, e); for (const s of [0, 6]) for (const [d, q, v] of [[0, 3, -1], [1, 4, 1], [2, 5, 1], [3, 0, -1], [4, 1, 1], [5, 2, 1]]) T[e + s + d] = f[s + q] * v; for (const q of [12, 14, 16, 18, 20, 22, 24]) T[e + q] = -f[q];
  }
  for (const c of M.clipes) { let v = 0; for (let k = c.i; k < c.i + c.f; k++) v = Math.max(v, Math.hypot(M.anda[k * 3], M.anda[k * 3 + 1])); c.max = v; }
  const D = M.escala = new Float32Array(NF), grupos = [[0, 6, 1], [6, 12, 1], [12, 14, 1.3], [14, 16, 1], [18, 20, 1.2], [22, 24, 1.5], [16, 18, 1], [20, 22, 1.1], [24, 26, 1.3]];
  for (const [a, b, peso] of grupos) { let s = 0; for (let q = a; q < b; q++) { let m = 0, v = 0; for (let i = 0; i < N; i++) m += T[i * NF + q]; m /= N; for (let i = 0; i < N; i++) v += (T[i * NF + q] - m) ** 2; s += Math.sqrt(v / N); } s /= b - a; for (let q = a; q < b; q++) D[q] = peso / s / Math.sqrt(b - a); }
  for (let i = 0; i < N * 2; i++) for (let q = 0; q < NF; q++) T[i * NF + q] *= D[q];
}

const q1 = new Q(), q2 = new Q(), q3 = new Q(), v1 = new V3(), v2 = new V3(), v3 = new V3(), v4 = new V3(), v5 = new V3(), UM = new Q();
export class Movimento {
  constructor(M, osso, modelo) {
    tabela(M); this.M = M; this.osso = osso; this.modelo = modelo; this.quadril0 = osso.Hips.quaternion.clone(); this.b = OSSOS.map(n => osso[n]); this.i = M.clipes.find(c => c.g === 'parado').i; this.esp = false; this.busca = 0; this.modo = ''; this.taxa = 1; this.usado = false; this.fase = 0;
    // pose de descanso do nosso esqueleto levada para a pose em T das gravações
    modelo.updateWorldMatrix(true, true); const inv = modelo.getWorldQuaternion(new Q()).invert(), lugar = o => modelo.worldToLocal(o.getWorldPosition(new V3())), W = o => o.getWorldQuaternion(new Q()).premultiply(inv);
    const fim = { UpperArmL: ['LowerArmL', 1, 0], LowerArmL: ['WristL', 1, 0], WristL: ['Middle1L', 1, 0], UpperArmR: ['LowerArmR', -1, 0], LowerArmR: ['WristR', -1, 0], WristR: ['Middle1R', -1, 0], UpperLegL: ['LowerLegL', 0, -1], LowerLegL: ['FootL', 0, -1], UpperLegR: ['LowerLegR', 0, -1], LowerLegR: ['FootR', 0, -1] };
    this.C = OSSOS.map(n => { const w = W(osso[n]), e = fim[n]; if (e) w.premultiply(new Q().setFromUnitVectors(lugar(osso[e[0]]).sub(lugar(osso[n])).normalize(), new V3(e[1], e[2], 0))); return w; });
    this.rest = new Map(); this.solto = new Map(); for (const n in osso) if (/\d[LR]$/.test(n)) { this.rest.set(osso[n], W(osso[n])); this.solto.set(osso[n], osso[n].quaternion.clone()); } this.T0 = {}; for (const l of 'LR') this.T0[l] = this.C[OSSOS.indexOf('Wrist' + l)].clone().multiply(W(osso['Wrist' + l]).invert()); const hl = lugar(osso.UpperLegL), hr = lugar(osso.UpperLegR), kl = lugar(osso.LowerLegL), fl = lugar(osso.FootL); this.lc = hl.distanceTo(kl); this.lp = kl.distanceTo(fl); this.perna = this.lc + this.lp; this.meio = hl.clone().add(hr).multiplyScalar(.5).sub(lugar(osso.Body)); this.pe0 = fl.y; this.ql = [hl.clone().sub(lugar(osso.Body)), hr.clone().sub(lugar(osso.Body))];
    // altura do tornozelo apoiado nas gravações (varia um pouco de pessoa para pessoa): tira a diferença por clipe
    for (const c of M.clipes) { if (c.pe !== undefined) continue; const l = []; for (let k = c.i; k < c.i + c.f; k++) for (const s of [0, 1]) if (M.toca[k * 2 + s]) l.push(M.pes[k * 6 + s * 3 + 1]); l.sort((a, b) => a - b); c.pe = l.length ? l[l.length * .3 | 0] : .1; }
    const n = () => new Float32Array(NJ * 4), p = () => new Float32Array(9); this.D = n(); this.A = n(); this.off = n(); this.P = p(); this.Pa = p(); this.Pb = p(); this.po = p(); this.mix = this.mixDe = 0; this.trava = [null, null]; this.passinho = null; this.calma = 7; this.desv = [new V3(), new V3()]; this.f = 0; for (let j = 0; j < NJ; j++) this.off[j * 4 + 3] = 1;
  }
  // Dedos: mão solta e mão fechada de corrida (na pose em T a palma olha para baixo; dobrar = girar para lá)
  fecha(o, k) {
    const l = o.name.at(-1), n = +o.name.at(-2), pol = o.name.startsWith('Thumb'), T = this.T0[l].clone().multiply(this.rest.get(o)), e = new V3(0, 0, l === 'L' ? -1 : 1); if (pol) e.set(0, l === 'L' ? 1 : -1, l === 'L' ? -.4 : .4).normalize(); e.applyQuaternion(T.invert());
    const d = a => this.solto.get(o).clone().multiply(new Q().setFromAxisAngle(e, a)), m = { Index: .8, Middle: 1, Ring: 1.12, Pinky: 1.2, Thumb: .5 }[o.name.slice(0, -2)] || 1; return n === 4 ? [k.clone(), k.clone()] : [d([0, .3, .42, .28][n] * m), d([0, .75, 1.15, .7][n] * m)];
  }
  clipe(i = this.i) { return this.M.clipes[this.M.dono[i]]; }
  // Pose crua do quadro i+u: giros (20 × 4) e lugares (quadril, pé esquerdo, pé direito)
  le(i, u, esp, D, P) {
    const { M } = this, c = this.clipe(i), k = Math.min(i + 1, c.i + c.f - 1), g = M.giro;
    for (let j = 0; j < NJ; j++) { const o = (esp ? PAR[j] : j) * 3, a = i * 60 + o, b = k * 60 + o; let x = g[a], y = g[a + 1], z = g[a + 2], X = g[b], Y = g[b + 1], Z = g[b + 2]; x /= 32767; y /= 32767; z /= 32767; X /= 32767; Y /= 32767; Z /= 32767; const w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)), W = Math.sqrt(Math.max(0, 1 - X * X - Y * Y - Z * Z)), s = x * X + y * Y + z * Z + w * W < 0 ? -u : u, r = 1 - u; x = x * r + X * s; y = y * r + Y * s; z = z * r + Z * s; const t = w * r + W * s, n = 1 / Math.hypot(x, y, z, t), e = esp ? -n : n, d = j * 4; D[d] = x * n; D[d + 1] = y * e; D[d + 2] = z * e; D[d + 3] = t * n; }
    for (let q = 0; q < 3; q++) P[q] = M.quadril[i * 3 + q] * (1 - u) + M.quadril[k * 3 + q] * u; for (let s = 0; s < 2; s++) { const o = (esp ? 1 - s : s) * 3; for (let q = 0; q < 3; q++) P[3 + s * 3 + q] = M.pes[i * 6 + o + q] * (1 - u) + M.pes[k * 6 + o + q] * u; } if (esp) { P[0] *= -1; P[3] *= -1; P[6] *= -1; }
    for (const q of [1, 4, 7]) P[q] = (P[q] - c.pe) * this.perna + this.pe0; for (const q of [0, 2, 3, 5, 6, 8]) P[q] *= this.perna;
  }
  // Troca de quadro guardando a diferença, que some aos poucos (a pose nova já anda durante a troca)
  vai(i, esp, seg = .28) {
    this.i = i; this.esp = esp; this.f = 0; if (!this.usado) { this.mix = 0; return; } this.le(i, 0, esp, this.A, this.Pa); const { D, A, off } = this;
    for (let j = 0; j < NJ; j++) { q1.fromArray(A, j * 4).invert(); q2.fromArray(D, j * 4).multiply(q1); if (q2.w < 0) q2.set(-q2.x, -q2.y, -q2.z, -q2.w); q2.toArray(off, j * 4); } for (let q = 0; q < 9; q++) this.po[q] = this.Pb[q] - this.Pa[q]; this.mix = this.mixDe = seg;
  }
  // Soco: alterna os braços, sempre a partir de um golpe gravado
  soco() { const c = this.M.clipes.find(k => k.g === 'soco'), s = this.golpe; if (s && s.k < s.bate + 4) return false; this.braco = (this.braco || 0) ^ 1; const l = c.bate[this.braco], b = l[Math.random() * l.length | 0]; this.golpe = { i: c.i, k: b - 7, bate: b, fim: Math.min(b + 9, c.f - 2) }; return true; }
  // O golpe manda no tronco e nos braços (e no quadril, se estiver parado); as pernas continuam no chão
  bate(dt, vel) {
    const s = this.golpe; if (s) { s.k += dt * this.M.fps * 1.3; if (s.k >= s.fim) this.golpe = null; } const g = this.golpe; this.socoK = (this.socoK || 0) + ((g ? 1 : 0) - (this.socoK || 0)) * (1 - Math.exp(-(g ? 20 : 8) * dt)); if (this.socoK < .01) { this.socoK = 0; return; }
    const E = this.E ||= new Float32Array(NJ * 4), k = this.ks = g ? g.k : this.ks, i = Math.floor(k); this.le(this.M.clipes.find(c => c.g === 'soco').i + i, k - i, false, E, this.Pe ||= new Float32Array(9)); for (let j = 0; j < 14; j++) q1.fromArray(this.D, j * 4).slerp(q2.fromArray(E, j * 4), this.socoK * (j ? 1 : .6 * lim(1 - vel, 0, 1))).toArray(this.D, j * 4);
  }
  custo(e, F, teto) { const T = this.M.tab; e *= NF; let c = 0; for (let q = 0; q < NF; q++) { const d = T[e + q] - F[q]; c += d * d; if (c > teto) return 1e9; } return c; }
  // Procura o melhor quadro num grupo de gravações
  procura(grupo, vx, vz, traj, calmo, min = 0) { // min: nada de quadro quase parado para quem já está andando
    const A = this.M.anda, lento = i => min > 0 && Math.hypot(A[i * 3], A[i * 3 + 1]) < min;
    const { M } = this, F = this.F ||= new Float32Array(NF), e = (this.esp ? M.N : 0) + this.i, s = M.escala; for (let q = 0; q < 12; q++) F[q] = M.tab[e * NF + q]; F[12] = vx * s[12]; F[13] = vz * s[13]; for (let q = 0; q < 12; q++) F[14 + q] = traj[q] * s[14 + q];
    const c0 = this.clipe(), fica = c0.g === grupo && !(calmo && c0.max > 2.7) && this.i < c0.i + c0.f - 5 && !lento(this.i); let m = fica ? this.custo(e, F, 1e9) * .82 - .02 : 1e9, r = -1;
    for (const c of M.clipes) { if (c.g !== grupo || calmo && c.max > 2.7) continue; const fim = c.i + c.f - 8; for (const o of grupo === 'livre' ? [0, M.N] : [0]) for (let i = c.i; i < fim; i++) { if (lento(i)) continue; const k = this.custo(i + o, F, m); if (k < m) { m = k; r = i + o; } } }
    this.erro = m; if (r < 0) return; const i = r % M.N, esp = r >= M.N; if (esp === this.esp && Math.abs(i - this.i) < 4 && c0 === this.clipe(i)) return; this.vai(i, esp);
  }
  // vx, vz = velocidade agora; qx, qz = velocidade pedida; q = quanto falta virar; tudo no referencial do boneco (x = esquerda)
  passo(dt, { vx, vz, qx, qz, q, resp, gira, arma, mao, chao, vy, pulo, mundo }) {
    const { M } = this, pn = this.perna * this.modelo.scale.y, vel = Math.hypot(vx, vz), quer = Math.hypot(qx, qz); if (!this.usado) { this.trava[0] = this.trava[1] = this.passinho = null; this.busca = 0; this.modo = ''; }
    let c = this.clipe(), modo = !chao ? 'ar' : vel < .25 && quer < .1 ? 'parado' : 'anda', forca = modo !== this.modo || arma !== this.arma; const antes = this.modo; this.modo = modo; this.arma = arma; this.busca -= dt;
    if (modo === 'ar') {
      if (antes !== 'ar') { this.salto = M.clipes.filter(k => k.g === 'pulo')[vel > 2 ? 0 : vel > .6 ? 1 : 2]; this.v0 = Math.max(3, Math.abs(vy)); this.pf = vy > 1 ? this.salto.sai : this.salto.alto; this.vai(this.salto.i + this.pf, false, .16); }
      const s = this.salto, alvo = vy > 0 ? s.alto - (s.alto - s.sai) * Math.min(1, vy / this.v0) : s.alto + (s.cai - 1 - s.alto) * Math.min(1, -vy / this.v0); this.pf = Math.max(this.pf, alvo); this.i = s.i + Math.floor(this.pf); this.f = this.pf % 1; this.taxa = 1;
    } else {
      if (antes === 'ar' && this.salto) { this.vai(this.salto.i + this.salto.cai, false, .1); this.segura = quer > 1 ? .16 : .42; this.taxa = 1; c = this.clipe(); }
      this.segura = Math.max(0, (this.segura || 0) - dt); const ultimo = this.i >= c.i + c.f - 3, k3 = M.anda[this.i * 3] * pn, k4 = M.anda[this.i * 3 + 1] * pn, vc = Math.hypot(k3, k4);
      if (modo === 'parado' && !this.segura) { const g = arma ? 'paradoarma' : 'parado'; if (c.g !== g && !(c.g === 'paradog' && !arma) && (vc < .22 || ultimo || c.g === 'pulo' || c.g.startsWith('parado'))) { const l = M.clipes.filter(k => k.g === g), p = l[Math.random() * l.length | 0]; this.vai(p.i + (Math.random() * Math.max(0, p.f - 90) | 0), !arma && Math.random() < .5, .4); this.calma = 5 + Math.random() * 6; } else if (c.g === g && !arma && !mao && (this.calma -= dt) <= 0 && !this.passinho || c.g.startsWith('parado') && ultimo) { const vai = c.g === g && !arma && !mao, qual = vai && Math.random() < .55 ? 'paradog' : g, l = M.clipes.filter(k => k.g === qual && (k !== c || arma)), p = l[Math.random() * l.length | 0]; this.vai(p.i, arma ? this.esp : Math.random() < .5, .8); this.calma = 6 + Math.random() * 8; } else if (c.g === 'paradog' && mao) { const p = M.clipes.find(k => k.g === 'parado'); this.vai(p.i, this.esp, .35); } }
      if ((modo === 'anda' && !this.segura && (forca || this.busca <= 0 || ultimo)) || (modo === 'parado' && !c.g.startsWith('parado') && !this.segura && (forca || this.busca <= 0))) {
        // caminho previsto: a velocidade e o rumo chegam no que foi pedido
        const T = this.T ||= new Float32Array(12); let x = 0, z = 0, ax = vx, az = vz, a = 0, t = 0; const h = 1 / M.fps; for (let u = 0; u < 3; t++) { const k = 1 - Math.exp(-resp * h); ax += (qx - ax) * k; az += (qz - az) * k; a += (q - a) * (1 - Math.exp(-gira * h)); x += ax * h; z += az * h; if (t + 1 === FUT[u]) { T[u * 4] = x / pn; T[u * 4 + 1] = z / pn; T[u * 4 + 2] = Math.sin(a); T[u * 4 + 3] = Math.cos(a); u++; } }
        this.procura(arma ? 'arma' : 'livre', vx / pn, vz / pn, T, !arma && quer < 2.2 && vel < 2.2, Math.min(vel, quer) > 1 ? Math.min(vel, quer) * .5 / pn : 0); this.busca = .1;
      }
      c = this.clipe(); const p = this.i * 3, v = Math.hypot(M.anda[p], M.anda[p + 1]) * pn; this.vc = v; const alvo = c.g.startsWith('parado') || c.g === 'pulo' ? 1 : v > .35 ? lim(Math.pow(vel / v, .75), .72, 1.4) : 1; this.taxa += (alvo - this.taxa) * (1 - Math.exp(-10 * dt));
      this.f += dt * M.fps * this.taxa; while (this.f >= 1) { this.f -= 1; if (this.i < c.i + c.f - 1) this.i++; }
    }
    // pose = quadro + o que sobrou da pose de antes
    this.le(this.i, this.f, this.esp, this.D, this.P); const { D, P, off, po } = this; if (this.mix > 0) { this.mix -= dt; const k = Math.max(0, this.mix / this.mixDe), w = k * k * (3 - 2 * k); for (let j = 0; j < NJ; j++) { q1.fromArray(off, j * 4); q2.copy(UM).slerp(q1, w); q1.fromArray(D, j * 4).premultiply(q2).normalize().toArray(D, j * 4); } for (let q = 0; q < 9; q++) P[q] += po[q] * w; }
    if (modo === 'ar') { const y = this.perna * .99 + this.pe0 - P[1], k = this.kAr = Math.min(1, (this.kAr || 0) + dt * 9); for (const q of [1, 4, 7]) P[q] += y * k; } else this.kAr = 0;
    this.Pb.set(P);
    // passada: estica ou encurta para bater com a velocidade de verdade
    const v = (this.vc || 0) * this.taxa; let est = 1; if (modo === 'anda' && v > .5) est = lim(vel / v, .75, 1.3); this.est = (this.est || 1) + (est - (this.est || 1)) * (1 - Math.exp(-9 * dt)); if (Math.abs(this.est - 1) > .01 && vel > .3) { const x = vx / vel, z = vz / vel; for (const s of [3, 6]) { const d = (P[s] - P[0]) * x + (P[s + 2] - P[2]) * z; P[s] += x * d * (this.est - 1); P[s + 2] += z * d * (this.est - 1); } }
    // rumo: gira a passada quando a gravação anda um pouco torta em relação ao pedido (diagonais)
    { const p = this.i * 3, cx = M.anda[p] * (this.esp ? -1 : 1), cz = M.anda[p + 1]; let d = 0; if (modo === 'anda' && vel > .4 && Math.hypot(cx, cz) * pn > .4) { d = Math.atan2(vx, vz) - Math.atan2(cx, cz); d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.abs(d) > 1.5 ? 0 : lim(d, -.9, .9); } this.torto = (this.torto || 0) + (d - (this.torto || 0)) * (1 - Math.exp(-9 * dt)); if (Math.abs(this.torto) > .02) { const s = Math.sin(this.torto), o = Math.cos(this.torto); for (const q of [3, 6]) { const x = P[q] - P[0], z = P[q + 2] - P[2]; P[q] = P[0] + x * o + z * s; P[q + 2] = P[2] - x * s + z * o; } } }
    this.bate(dt, vel); this.usado = true; this.poe(dt, chao, mundo, vel);
    // passos (som e balanço da arma): cada pé que toca o chão marca meia volta
    const t = this.i * 2, tl = M.toca[t + (this.esp ? 1 : 0)], tr = M.toca[t + (this.esp ? 0 : 1)]; if (chao && vel > .3) { const m = this.fase % 1; this.fase = tl && !this.tl ? 0 : tr && !this.tr ? .5 : Math.min(m + dt * (vel > 2.5 ? 1.4 : .9), m < .5 ? .499 : .999); } this.tl = tl; this.tr = tr;
  }
  poe(dt, chao, mundo, vel) {
    const { D, P, b, C, osso } = this, cache = new Map([[this.modelo, UM]]), wq = o => { let r = cache.get(o); if (!r) { r = wq(o.parent).clone().multiply(o.quaternion); cache.set(o, r); } return r; }, poeQ = (j, w) => { const o = b[j]; o.quaternion.copy(q3.copy(wq(o.parent)).invert().multiply(w)); cache.set(o, w.clone()); };
    const R = q1.fromArray(D, 0).multiply(C[0]).clone(), corpo = v1.set(P[0], P[1], P[2]); corpo.sub(v2.copy(this.meio).applyQuaternion(q2.fromArray(D, 0))); osso.Body.position.copy(corpo); osso.Body.parent.updateWorldMatrix(true, false); if (osso.Body.parent !== this.modelo) { this.modelo.localToWorld(osso.Body.position); osso.Body.parent.worldToLocal(osso.Body.position); } poeQ(0, R);
    for (let j = 1; j < 14; j++) poeQ(j, q1.fromArray(D, j * 4).multiply(C[j]));
    // pernas: o tornozelo vai para o lugar gravado; o pé que apoia fica travado no mundo
    const toca = this.M.toca, g = q2.fromArray(D, 0).clone();
    for (let s = 0; s < 2; s++) {
      const u = 14 + s * 3, qf = new Q().fromArray(D, (u + 2) * 4), a = this.ql[s].clone().applyQuaternion(g).add(corpo), f = new V3(P[3 + s * 3], P[4 + s * 3], P[5 + s * 3]), ap = chao && toca[this.i * 2 + (this.esp ? 1 - s : s)], ponta = v3.set(0, -.06, .13).applyQuaternion(qf).add(f), w = mundo(ponta.clone(), 1);
      const d = this.desv[s], pa = this.passinho, T = this.trava;
      if (pa && pa.s === s) { pa.t += dt; const k = Math.min(1, pa.t / pa.d), w = k * k * (3 - 2 * k); d.copy(pa.de).multiplyScalar(1 - w); f.y += Math.sin(k * Math.PI) * (.035 + pa.de.length() * .16); T[s] = null; if (k >= 1 || vel > .4 || !chao) this.passinho = null; }
      else if (ap) { if (!T[s]) T[s] = w.clone().add(mundo(d.clone(), 2)); const e = T[s].clone().sub(w); e.y = 0; if (e.length() > .3) { T[s] = null; d.multiplyScalar(Math.exp(-12 * dt)); } else d.copy(mundo(e, -2)); if (vel < .4 && !pa && this.mix <= .1 && d.length() > .055 && d.length() >= this.desv[1 - s].length() - .001) this.passinho = { s, t: 0, d: .3, de: d.clone() }; }
      else { T[s] = null; d.multiplyScalar(Math.exp(-13 * dt)); } f.x += d.x; f.z += d.z; if (chao) f.y = Math.max(f.y, this.pe0 - .015);
      // joelho: mantém o plano da gravação
      const joe = v4.set(0, -this.lc, 0).applyQuaternion(q2.fromArray(D, u * 4)), dir = v5.copy(f).sub(a), L = Math.min(dir.length(), this.perna * .9985); dir.normalize(); const polo = joe.clone(); polo.add(v2.set(0, 0, .06).applyQuaternion(q2)); polo.addScaledVector(dir, -polo.dot(dir)).normalize(); const cs = lim((this.lc ** 2 + L * L - this.lp ** 2) / (2 * this.lc * L), -1, 1), kn = dir.clone().multiplyScalar(this.lc * cs).addScaledVector(polo, this.lc * Math.sqrt(1 - cs * cs)), pe = dir.clone().multiplyScalar(L);
      q2.fromArray(D, u * 4).premultiply(q3.setFromUnitVectors(joe.normalize(), v2.copy(kn).normalize())); poeQ(u, q2.multiply(C[u])); const ca = v2.set(0, -1, 0).applyQuaternion(q2.fromArray(D, (u + 1) * 4)); q2.premultiply(q3.setFromUnitVectors(ca.clone(), v4.copy(pe).sub(kn).normalize())); poeQ(u + 1, q2.multiply(C[u + 1]));
      pe.add(a); const o = b[u + 2]; o.position.copy(pe); if (o.parent !== this.modelo) { this.modelo.localToWorld(o.position); o.parent.worldToLocal(o.position); } poeQ(u + 2, qf.multiply(C[u + 2]));
    }
  }
}
