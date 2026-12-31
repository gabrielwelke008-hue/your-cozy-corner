// Cobertura: encostar na parede, andar colado nela, espiar pela quina ou por cima, atirar e voltar, e rolar para a parede vizinha.
// Parede alta: de pé, de costas para ela. Baixa (muro, caixa, carro): agachado.
import * as THREE from 'three';
const V = THREE.Vector3, lim = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep, volta = a => Math.atan2(Math.sin(a), Math.cos(a));
const ALTO = 1.55, BAIXO = .4, ALCANCE = 1.15, QUINA = .22, FIM = 46, RITMO = .88, PULA = 2.02; // PULA: quanto a animação de trocar de parede anda
const dist = c => c.alto ? .21 : .3;
// face: centro (x, z), n: para fora da parede, t: a esquerda de quem está de costas para ela, m: meia largura
const face = (x, z, nx, nz, m, h, b, carro) => ({ x, z, nx, nz, tx: nz, tz: -nx, m, h, b, carro, an: Math.atan2(nx, nz) });
// coisa redonda (saco, cadeira, mesa): a face é sempre a que está virada para a pessoa, e dá para rodear
const redonda = (o, an) => { const c = face(o.x + Math.sin(an) * o.r, o.z + Math.cos(an) * o.r, Math.sin(an), Math.cos(an), o.r, o.h, o); c.redonda = true; return c; }; // quem freia a corrida de rifle junto de uma parede encosta em vez de terminar a freada (ver passo, em controle.js)
function* faces(M, y, p) {
  if (p && y < .3) for (const o of M.redondos) yield redonda(o, Math.atan2(p.x - o.x, p.z - o.z));
  if (y < .3) for (const o of M.lados) for (const k of [-1, 1]) { const x = (o.x0 + o.x1) / 2, c = face(x, k < 0 ? o.z0 : o.z1, 0, k, (o.x1 - o.x0) / 2, 9, null); c.hs = s => o.hs(c.x + c.tx * s); yield c; } // escada e rampa: a altura muda ao longo da lateral
  for (const b of M.CX) { const h = b.h - y; if (h < BAIXO || b.y0 > y + .3 || b.degrau) continue; if (b.hx) { if (b.hx > .2) for (const k of [-1, 1]) yield face(b.x + k * b.s * b.hz, b.z + k * b.c * b.hz, k * b.s, k * b.c, b.hx, h, b); if (b.hz > .2) for (const k of [-1, 1]) yield face(b.x + k * b.c * b.hx, b.z - k * b.s * b.hx, k * b.c, -k * b.s, b.hz, h, b); continue; } const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, lx = (b.x1 - b.x0) / 2, lz = (b.z1 - b.z0) / 2; if (lx > .2) { yield face(x, b.z0, 0, -1, lx, h, b); yield face(x, b.z1, 0, 1, lx, h, b); } if (lz > .2) { yield face(b.x0, z, -1, 0, lz, h, b); yield face(b.x1, z, 1, 0, lz, h, b); } }
  const c = M.carro; if (c && Math.abs(y - c.p.y) < .35 && Math.abs(c.v) < .1 && !c.dono) for (const [l, f, m] of [[.95, 0, 2.05], [-.95, 0, 2.05], [0, 2.24, .8], [0, -2.24, .8]]) { if (l > 0 && c.abre > .1) continue; const p = c.lugar(l, 0, f), n = c.lugar(Math.sign(l), 0, Math.sign(f)).sub(c.p); yield face(p.x, p.z, n.x, n.z, m, 1.06, null, c); }
}
const onde = (c, s, d) => new V(c.x + c.tx * s + c.nx * d, 0, c.z + c.tz * s + c.nz * d), mede = (c, p) => { const x = p.x - c.x, z = p.z - c.z; return [x * c.tx + z * c.tz, x * c.nx + z * c.nz]; };
const LADO = k => k > 0 ? 'encosta_e' : 'encosta'; // para que lado ele olha encostado: 1 esquerda dele, -1 direita dele
// ritmo de gente: começa devagar, acelera e assenta. t: há quanto tempo começou; d: quanto dura
export const suave = (t, d) => { const u = THREE.MathUtils.clamp(t / d, 0, 1), s = u * u * (3 - 2 * u); return THREE.MathUtils.clamp(3.2 / Math.max(.01, 6 * u * (1 - u) / d / (1.002 - s)), .14, 6); };
export { faces, onde, mede, dist, ALTO };
export const COBERTURA = {
  // a parede mais perto em que dá para encostar
  pertoParede() {
    if (this.ac || !this.chao || this.ar || this.levanta || this.peek) return null; let me = null, md = 1e9;
    for (const c of faces(this.m, this.y, this.p)) { const [s, d] = mede(c, this.p); if (c.hs) { c.h = c.hs(this.prende(c, s)); if (c.h < BAIXO) continue; } if (d < .02 || d > ALCANCE || Math.abs(s) > c.m + .15) continue; const k = d + (Math.abs(volta(this.a - c.an - Math.PI)) > 1.9 ? .25 : 0); if (k < md) { md = k; me = c; } }
    if (!me) return null; me.alto = me.h >= ALTO; const s = this.prende(me, mede(me, this.p)[0]); return this.cabe(me, s, dist(me)) ? me : null;
  },
  prende(c, s) { if (c.redonda) return 0; const m = Math.max(0, c.m - QUINA); return lim(s, -m, m); },
  cabe(c, s, d) { const p = onde(c, s, d), x = p.x, z = p.z; if (Math.abs(this.m.liso(x, z, this.y + .42) - this.y) > .1) return false; this.m.empurra(p, this.y, Math.min(.19, d - .01)); return Math.hypot(p.x - x, p.z - z) < .06; },
  get encostado() { return !!this.ac && this.ac.n === 'capa'; },
  encostar() {
    const c = this.pertoParede(); if (!c) return; const [s, d] = mede(c, this.p), k = s < 0 ? -1 : 1, lado = c.m > .4 && c.m - k * s < 1 ? k : volta(this.a - c.an) < 0 ? 1 : -1, R = this.c.D.clipes[LADO(lado)].raiz, e = R[R.length - 1], dentro = c.an + Math.PI; let de = 30, me = 1e9; // começa no pedaço da animação que combina com a distância e com o lado para onde ele está virado
    for (let f = 5; f < 36; f++) { const k = Math.abs(R[f][2] - e[2] + d - dist(c)) + .3 * Math.abs(volta(this.a - dentro - R[f][3])); if (k < me) { me = k; de = f; } }
    this.oc = this.leva = null; this.espera = 0; this.agachado = this.rapido = false; this.ac = { n: 'capa', c, fase: 'entra', t: de / 30, de, s: this.prende(c, s), vs: 0, soltou: false, lado, l: lado, jeito: .92 + Math.random() * .16 }; const q = this.rota(de), p = onde(c, q[0], q[1]); this.ac.er = [this.p.x - p.x, this.p.z - p.z, volta(this.a - q[2])];
  },
  rota(f) { const A = this.ac, R = this.c.D.clipes[LADO(A.lado)].raiz, e = R[R.length - 1], i = Math.min(R.length - 2, Math.floor(f)), k = Math.min(1, f - i), r = R[i].map((x, q) => x + (R[i + 1][q] - x) * k); return [A.s - (r[0] - e[0]), dist(A.c) - (r[2] - e[2]), A.c.an + Math.PI + r[3]]; }, // esquerda, distância e giro ao longo da animação de encostar
  // com arma na mão ninguém precisa de botão: chegou na parede e empurrou, ou parou colado nela, encosta. Depois de soltar, só de novo se empurrar ou se afastar
  encostaSozinho(dt, L, mx, mz) {
    if (this.soC) return false; // no jogo é no botão de agachar: o primeiro toque encosta, o segundo agacha
    if (this.arma !== this.armaCapa) { this.armaCapa = this.arma; this.semCapa = false; } // acabou de sacar
    if (this.arma === 'nada' || this.mirando || this.fila) { this.tCapa = 0; return false; } const c = this.pertoParede(), d = c ? mede(c, this.p)[1] : 9, empurra = c && L > .3 && -(mx * c.nx + mz * c.nz) > .7 * L; if (L < .15) this.livreCapa = true; if (d > 1.12) this.semCapa = false; if (empurra && this.livreCapa) this.semCapa = false;
    const v = Math.hypot(this.v.x, this.v.z), quer = c && !this.semCapa && (empurra ? d < .85 : L < .08 && v < 2.2 && d < 1.06); this.tCapa = quer ? (this.tCapa || 0) + dt : 0; if (this.tCapa < (empurra ? .02 : .05)) return false; this.tCapa = 0; this.encostar(); return this.encostado;
  },
  // pular encostado: vira e sobe na parede, se der para subir nela
  sobeDaCapa() { const c = this.ac.c, a = volta(c.an + Math.PI), s = Math.sin(a), o = Math.cos(a), g = volta(this.a - a), m = this.m.muro(this.p.x, this.p.z, s, o, this.y), b = this.m.baixo(this.p.x, this.p.z, s, o, this.y); this.desencostar(); if (!m && !b) return; this.a = a; this.pular(); if (this.ac) this.ac.g0 = g; else this.gv = g; }, // o corpo termina de virar enquanto já pula
  // para que lado do ombro a câmera vai (-1 esquerda, 1 direita, 0 tanto faz): sempre o lado da quina, para a parede não tampar a vista. lx, lz: direita da câmera
  ladoCamera(lx, lz) {
    if (this.encostado) { const A = this.ac, c = A.c; if (!c.alto || A.fase === 'troca') return 0; const k = A.s < 0 ? -1 : 1; return c.m - k * A.s < 1.15 ? k * (c.tx * lx + c.tz * lz) : 0; }
    if (!this.mirando) this.ombro = null; return this.ombro ? this.ombro[0] * lx + this.ombro[1] * lz : 0; // enquanto mira, não troca de ombro no meio
  },
  desencostar(v = 0) { if (!this.encostado) return; this.semCapa = true; this.livreCapa = false; this.tCapa = 0; this.ac = null; this.v.set(Math.sin(this.a) * v, 0, Math.cos(this.a) * v); this.voltando = v ? 0 : .4; this.saiuCapa = .5; },
  // sai para mirar: pela quina, se houver uma perto; por cima, se a parede for baixa; senão, só desgruda
  // mirou perto da quina sem ter encostado: já sai por ela do mesmo jeito
  miraNaQuina(cam) {
    const c = this.pertoParede(); if (!c || !c.alto || this.semCapa || -(Math.sin(cam.giro) * c.nx + Math.cos(cam.giro) * c.nz) < .5) return; const [s] = mede(c, this.p); if (c.m - Math.abs(s) > .95) return; this.agachado = false; this.espreitar(cam, { c, s: this.prende(c, s) }); if (!this.ombro) this.peek = null;
  },
  espreitar(cam, A = this.ac) {
    const c = A.c, gx = Math.sin(cam.giro), gz = Math.cos(cam.giro), para = -(gx * c.nx + gz * c.nz), lado = gx * c.tx + gz * c.tz; let s = A.s, d = c.alto ? .5 : .4; this.ombro = null;
    if (c.alto && para > -.25) { const L = [1, -1].map(k => [k, c.m - k * A.s - (Math.sign(lado) === k ? .25 : 0)]).filter(q => q[1] < 1.15).sort((a, b) => a[1] - b[1]); for (const [k] of L) if (this.cabe(c, k * (c.m + .42), .34)) { s = k * (c.m + .42); d = .34; this.ombro = [c.tx * k, c.tz * k]; break; } }
    this.ac = null; this.agachado = false; this.peek = { c, s, d, s0: A.s, t: 0, lado: Math.abs(s - A.s) > .05 ? Math.sign(s - A.s) : A.lado || -1, soltou: false, longe: true }; this.v.set(0, 0, 0);
  },
  // enquanto espia, quem anda é a animação; puxar o direcional solta a parede. Devolve a vontade de andar
  passoPeek(mx, mz) {
    const K = this.peek, L = Math.hypot(mx, mz), p = onde(K.c, K.s, K.d), x = p.x - this.p.x, z = p.z - this.p.z, d = Math.hypot(x, z); if (L < .15) K.soltou = true;
    if (!this.chao || this.ar || this.agachado || d > 1.8 || K.c.carro && Math.abs(K.c.carro.v) > .1 || K.soltou && L > .35) { this.peek = null; return [mx, mz]; }
    if (!this.mirando) { this.peek = null; this.ac = { n: 'capa', c: K.c, fase: 'fica', t: 2, s: this.prende(K.c, K.s0), vs: 0, soltou: false, lado: K.lado, l: K.lado }; const q = onde(K.c, this.ac.s, dist(K.c)); this.ac.er = [this.p.x - q.x, this.p.z - q.z, 0]; this.ac.volta = 1; this.ac.vt = 0; this.ac.vd = K.c.alto ? .55 : .8; return null; }
    K.longe = d > .14; if (d < .05) return [0, 0]; const k = Math.min(1, .3 + d * 2) / d; return [x * k, z * k];
  },
  // outra parede na mesma linha, depois do vão
  vizinha(c, k) { let me = null, mg = 1e9; if (!c.b || c.redonda) return null; for (const o of faces(this.m, this.y)) { if (o.b === c.b || o.carro || o.hs || o.nx * c.nx + o.nz * c.nz < .99) continue; const [s, d] = mede(c, o); if (Math.abs(d) > .3) continue; const g = k * s - o.m - c.m; if (g > .25 && g < 2 && g < mg) { mg = g; me = o; } } if (!me) return null; me.alto = me.h >= ALTO; const s = -k * (me.m - Math.min(me.m, QUINA + .1)); return this.cabe(me, s, dist(me)) ? { c: me, s } : null; },
  passoCapa(dt, mx, mz, cam) {
    const A = this.ac, K = this.c, C = K.D.clipes, L = Math.min(1, Math.hypot(mx, mz)), ant = this.p.clone(); let c = A.c, P, T, entra = .16, pos; if (L < .15 || mx * c.nx + mz * c.nz < .1 * L) A.soltou = true; this.pesoMira *= Math.exp(-dt * (A.volta ? 9 : 14)); this.w = 0; this.torce *= Math.exp(-dt * 10);
    if (c.carro && (Math.abs(c.carro.v) > .1 || c.carro.dono)) { this.desencostar(); return; }
    const u = mx * c.tx + mz * c.tz, fora = mx * c.nx + mz * c.nz; if (L > .4 && A.soltou && A.fase !== 'troca' && fora > (c.redonda ? .92 : .62) * L) { this.desencostar(Math.abs(volta(Math.atan2(mx, mz) - this.a)) < 1 ? 1.6 : 0); return this.passo(0, mx, mz, cam); }
    if (this.mirando && !this.rec && cam && (A.fase === 'fica' && (A.volta || 0) < .6 || A.fase === 'entra' && A.t * 30 > 32)) { this.espreitar(cam); return this.passo(0, mx, mz, cam); }
    // olha para onde anda; parado, para o lado em que a câmera está virada
    const gc = cam ? Math.sin(cam.giro) * c.tx + Math.cos(cam.giro) * c.tz : 0; if (A.fase === 'fica') { if (Math.abs(A.vs) > .25) A.lado = Math.sign(A.vs); else if (Math.abs(gc) > .3 && L < .2) A.lado = Math.sign(gc); } A.l += (A.lado - A.l) * (1 - Math.exp(-dt * 7));
    const w = (A.l + 1) / 2, qd = (62 + 6 * Math.sin(this.tempo * 1.1)) / 30, mistura = (p, u) => { const o = {}; if (u < .995) o.encosta = [p * (1 - u), qd]; if (u > .005) o.encosta_e = [p * u, qd]; return o; }, pose = mistura(1, this.arma === 'nada' ? w : w * .7);
    { const d = cam ? volta(cam.giro - c.an) : 9; this.rosto = A.fase === 'troca' ? null : volta(c.an + (Math.abs(d) < 1.45 && Math.abs(A.vs) < .25 ? d : A.lado * 1.25)); }
    if (A.fase === 'entra') {
      A.t += dt * RITMO * A.jeito * (.8 + .5 * S(A.t * 30, A.de, A.de + 8) - .35 * S(A.t * 30, FIM - 12, FIM)); const f = Math.min(A.t * 30, 68), q = this.rota(f), we = 1 - S(f, A.de, Math.min(A.de + 18, FIM - 2)); pos = onde(c, q[0], q[1]); pos.x += A.er[0] * we; pos.z += A.er[1] * we; this.a = volta(q[2] + A.er[2] * we); P = { [LADO(A.lado)]: [1, f / 30] }; T = this.arma !== 'nada' && A.lado > 0 ? { encosta_e: [.7, f / 30], encosta: [.3, f / 30] } : P; if (!c.alto && f > 26) { P = { agacha_pose: [1, this.tempo] }; T = P; entra = .42; } entra = A.t * 30 - A.de < 4 ? .12 : entra; this.nome = 'Encostando'; if (f >= FIM) { A.fase = 'fica'; A.er = [0, 0, 0]; }
    } else if (A.fase === 'troca') {
      A.t += dt * 1.3; const n = A.k > 0 ? 'encosta_anda' : 'encosta_anda_d', R = C[n].raiz, f = Math.min(A.t * 30, R.length - 1), i = Math.min(R.length - 2, Math.floor(f)), r = R[i].map((x, q) => x + (R[i + 1][q] - x) * (f - i)); pos = onde(c, A.de + r[0] * A.esc, dist(c) + r[2]); this.a = volta(c.an + r[3] + A.a0 * (1 - S(f, 0, 7))); P = { [n]: [1, f / 30] }; T = this.arma === 'nada' ? P : pose; entra = .09; this.nome = 'Trocando de parede';
      if (f >= R.length - 3) { A.c = A.nova.c; A.s = A.nova.s; A.fase = 'fica'; const q = onde(A.c, A.s, dist(A.c)); A.er = [pos.x - q.x, pos.z - q.z, 0]; A.soltou = false; A.vs = 0; }
    } else {
      const m = Math.max(0, c.m - QUINA), quer = Math.abs(u) > .25 && L > .2 ? Math.sign(u) * Math.min(1, Math.abs(u) * 1.2) : 0; A.vs += (quer * (c.alto ? 1.1 : 1.35) - A.vs) * (1 - Math.exp(-dt * 10)); const s0 = A.s; let roda = 0; if (c.redonda) { const n = redonda(c.b, c.an + A.vs * dt / (c.m + dist(c))); n.alto = c.alto; if (this.cabe(n, 0, dist(n))) { A.c = c = n; roda = A.vs * dt; } else A.vs = 0; } else { A.s = lim(A.s + A.vs * dt, -m, m); if (!this.cabe(c, A.s, dist(c)) || c.hs && c.hs(A.s) < BAIXO) A.s = s0; if (A.s === s0 && dt) A.vs = 0; if (c.hs) { const d0 = dist(c); c.alto = c.hs(A.s) >= ALTO; A.er[0] += c.nx * (d0 - dist(c)); A.er[1] += c.nz * (d0 - dist(c)); } } // chegou na quina ou em outra coisa
      if (quer && Math.abs(A.s - Math.sign(quer) * m) < .01 && !A.volta) { A.ponta = (A.ponta || 0) + dt; if (A.ponta > .12) { const k = Math.sign(quer), v = this.vizinha(c, k); if (v) { const p = onde(v.c, v.s, dist(v.c)), [s] = mede(c, p); Object.assign(A, { fase: 'troca', t: 0, k, nova: v, de: A.s, esc: Math.abs(s - A.s) / PULA, a0: volta(this.a - c.an), ponta: 0 }); this.rec = null; } } } else A.ponta = 0;
      const e = Math.exp(-dt * (A.vt !== undefined ? 6 * S(A.vt, 0, .3) : 8)); const ex = A.er[0], ez = A.er[1]; A.er[0] *= e; A.er[1] *= e; A.volta = A.volta ? (A.volta * e < .05 ? 0 : A.volta * e) : 0; pos = onde(c, A.s, dist(c)); pos.x += A.er[0]; pos.z += A.er[1];
      const lat = (roda + A.s - s0 + ((A.er[0] - ex) * c.tx + (A.er[1] - ez) * c.tz)) / Math.max(dt, 1e-3), mv = S(Math.abs(lat), .1, .6), k = Math.sign(lat || 1); const alvo = c.alto ? c.an + .15 * A.l * (1 - mv) : c.an + (mv > .3 ? k * 1.45 : A.l * .1), g = volta(alvo - this.a); this.a = volta(this.a + g * (1 - Math.exp(-dt * (A.volta ? 7 : 11))));
      if (c.alto) { const n = k > 0 ? 'pistola_esq' : 'pistola_dir'; P = mistura(1 - mv, w); if (mv) { P[n] = [mv, null]; K.fase = (K.fase + dt * lim(Math.abs(lat) / K.passo(n), .4, 1.8) / K.dur(n)) % 1; } T = pose; }
      else { P = { agacha_pose: [1 - mv, this.tempo] }; if (mv) { P.agacha_anda = [mv, null]; K.fase = (K.fase + dt * lim(Math.abs(lat) / K.passo('agacha_anda'), .4, 1.8) / K.dur('agacha_anda')) % 1; } T = this.arma === 'rifle' ? { rifle_parado: [1, this.tempo] } : P; }
      this.nome = mv > .5 ? 'Encostado, andando' : 'Encostado'; if (A.vt !== undefined) { A.vt += dt; if (A.vt < A.vd) entra = suave(A.vt, A.vd); else A.vt = undefined; }
    }
    if (this.rec) { const r = this.rec; r.t += dt * r.ritmo; T = { [r.n]: [1, r.t] }; entra = .12; this.nome = 'Recarregando'; if (r.t >= K.dur(r.n) - .15) { this.rec = null; this.municao.rifle = 30; } if (this.arma !== 'rifle') this.rec = null; }
    this.p.copy(pos); this.v.copy(this.p).sub(ant).divideScalar(Math.max(dt, 1e-3)); if (!dt) this.v.set(0, 0, 0); this.v.y = 0; this.y += lim(this.m.liso(this.p.x, this.p.z, this.y + .42) - this.y, -3 * dt, 3 * dt);
    K.pernas.pede(P, dt, entra); K.tronco.pede(T, dt, entra); this.montar(dt, A.fase === 'fica' ? cam : null, true, false);
  },
};
