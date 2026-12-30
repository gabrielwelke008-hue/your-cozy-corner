// Controlador do personagem: decide o que ele está fazendo e pede ao corpo as animações certas.
import * as THREE from 'three';
const V = THREE.Vector3, Q = THREE.Quaternion, lim = THREE.MathUtils.clamp, S = THREE.MathUtils.smoothstep, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), UP = new V(0, 1, 0);
const VEL = { anda: 1.65, corre: 4.5, dispara: 6.3, mira: 2.5, miraLado: 2.3, miraTras: 1.95, miraCorre: 3.9, agacha: 1.45 }, G = 16, PULO = 4.2, PEGA = 40;
export class Controle {
  constructor(corpo, mundo, armas) { Object.assign(this, { c: corpo, m: mundo, armas }); this.p = new V(0, 0, 0); this.v = new V(); this.y = 0; this.vy = 0; this.a = 0; this.w = 0; this.chao = true; this.arma = 'nada'; this.mira = false; this.agachado = false; this.rapido = false; this.ac = null; this.rec = null; this.ar = null; this.joelho = 0; this.pesoMira = 0; this.lx = this.lz = 0; this.parado = 0; this.eventos = []; this.torce = 0; this.tempo = 0; this.vAnt = new V(); this.municao = { pistola: 12, rifle: 30 }; this.nome = ''; this.passoGiro = 0; this.miraAte = 0; }
  get mirando() { return this.arma !== 'nada' && (this.mira || this.tempo < this.miraAte); }
  // animação que acontece uma vez e carrega o corpo junto
  agir(n, o = {}) { const c = this.c.D.clipes[n]; this.ac = { n, t: (o.de || 0) / 30, fim: (o.ate || c.f - 1) / 30, p: this.p.clone(), y: this.y, a: this.a, r0: c.raiz ? c.raiz[o.de || 0] : [0, 0, 0, 0], esc: o.esc || 1, sai: o.sai, livre: o.livre || 1e9, ritmo: o.ritmo || 1, entra: o.entra ?? .15, teto: c.altura }; }
  pular() {
    if (this.ac || !this.chao || this.ar) return; const v = Math.hypot(this.v.x, this.v.z), m = this.m.muro(this.p.x, this.p.z, Math.sin(this.a), Math.cos(this.a), this.y); if (m && m.d < 3.3) return this.escalar(m); if (this.agachado) { this.agachado = false; return; }
    if (v > 1.2) { this.ar = { n: 'pulo', f: 0, solta: 2, correndo: true }; } else this.ar = { n: 'pistola_pulo', f: 15, solta: 24, correndo: false };
  }
  escalar(m) { const c = this.c.D.clipes.escala; let de = 0; const ALC = 3.04; while (de < 13 && ALC - c.raiz[de][2] > m.d) de++; const falta = ALC - c.raiz[de][2]; this.a = 0; this.agir('escala', { de, esc: m.d / falta < 1 ? m.d / falta : 1, sai: () => { this.y = m.h; this.levanta = .55; }, entra: .14 }); this.ac.muro = m; this.agachado = false; this.rec = null; }
  agachar() { if (this.ac || !this.chao) return; const v = Math.hypot(this.v.x, this.v.z); if (v > 4.2 && !this.agachado) { this.agir('desliza', { ate: 42, entra: .1, esc: Math.min(1, v / 6), livre: 34 }); return; } this.agachado = !this.agachado; this.joelho = 0; }
  recarregar() { if (this.arma !== 'rifle' || this.rec || this.ac) return; const v = Math.hypot(this.v.x, this.v.z); this.rec = { n: this.agachado ? 'recarrega_agacha' : v > 1 ? 'recarrega_corre' : 'recarrega', t: 0 }; this.rec.ritmo = this.agachado ? 2 : 1.25; }
  pegar() { if (this.ac || !this.chao || this.agachado) return; this.agir('pega', { ritmo: 1.25, entra: .25, sai: () => { this.arma = 'pistola'; this.miraAte = this.tempo + .6; } }); this.arma = 'nada'; }
  atirar() { if (this.arma === 'nada' || this.ac && this.ac.n !== 'rifle_freia' || this.rec) return false; if (this.municao[this.arma] <= 0) { this.arma === 'rifle' ? this.recarregar() : this.municao.pistola = 12; return false; } this.miraAte = this.tempo + 1.6; if (this.pesoMira < .75) return null; this.municao[this.arma]--; this.c.tranco = 1; return true; }
  passo(dt, mx, mz, cam) { // mx,mz: vontade do jogador no mundo (tamanho 0 a 1); cam: { giro, ponto } para onde a câmera olha
    this.tempo += dt; const c = this.c, L = Math.min(1, Math.hypot(mx, mz)), clip = c.D.clipes, mirando = this.mirando && !this.ac, v0 = Math.hypot(this.v.x, this.v.z), rif = this.arma === 'rifle', pis = this.arma === 'pistola';
    if (this.levanta) this.levanta = Math.max(0, this.levanta - dt); if (this.ac) return this.passoAcao(dt, L);
    // --- velocidade
    let alvo = 0; if (L > .08) alvo = this.agachado ? VEL.agacha * Math.max(.6, L) : mirando ? (this.rapido || L > .97 && this.rapido ? VEL.miraCorre : VEL.mira) * Math.max(.45, L) : this.rapido ? VEL.dispara : L < .55 ? VEL.anda * lim(L / .5, .5, 1) : THREE.MathUtils.lerp(VEL.anda, VEL.corre, S(L, .55, .95)); if (this.levanta > .15) alvo = 0;
    const dir = L > .08 ? Math.atan2(mx, mz) : this.a, dv = volta(dir - this.a);
    if (this.chao) {
      if (mirando) { if (L > .08) { const fr = Math.cos(dv); if (fr < .5) alvo = Math.min(alvo, fr < -.4 ? this.rapido && !this.agachado ? 3.2 : VEL.miraTras : VEL.miraLado); } const tx = L > .08 ? mx / L * alvo : 0, tz = L > .08 ? mz / L * alvo : 0, k = 1 - Math.exp(-dt * 8); this.v.x += (tx - this.v.x) * k; this.v.z += (tz - this.v.z) * k; }
      else { // livre: anda para onde está virado; vira rápido devagar, e devagar quando corre
        const freia = Math.abs(dv) > 1.9 && v0 > 2.5 ? .25 : 1, w = L > .08 ? lim(dv * 9, -1, 1) * Math.min(Math.abs(dv) * 9, v0 < 1 ? 9 : 10 - v0 * .75) : 0; this.w += (w - this.w) * (1 - Math.exp(-dt * 14)); this.a = volta(this.a + this.w * dt);
        const q = alvo * freia * (L > .08 ? Math.max(.15, Math.cos(lim(dv, -1.45, 1.45))) : 1), ac = q > v0 ? 9 : 11, n = v0 + lim(q - v0, -ac * dt, ac * dt);
        if (alvo === 0 && rif && v0 > 3.7 && !this.rec) { const f = (c.fase + clip.rifle_corre.fase) % 1; if (Math.min(f, 1 - f) < .2) { this.agir('rifle_freia', { entra: .12, esc: v0 / 4.34, livre: 0 }); return this.passoAcao(dt, L); } }
        const s = alvo === 0 && rif && v0 > 3.7 && !this.rec ? v0 : n; this.v.set(Math.sin(this.a) * s, 0, Math.cos(this.a) * s);
      }
    }
    if (mirando) { const d = volta(cam.giro - this.a); let w = 0; if (v0 > .3 || L > .08) w = lim(d * 10, -7, 7); else { if (Math.abs(d) > .85) this.passoGiro = 1; if (Math.abs(d) < .06) this.passoGiro = 0; if (this.passoGiro) w = lim(d * 6, -3.6, 3.6) || 0; } this.w += (w - this.w) * (1 - Math.exp(-dt * 12)); this.a = volta(this.a + this.w * dt); } else this.passoGiro = 0;
    this.pesoMira += ((mirando && !this.rec ? 1 : 0) - this.pesoMira) * (1 - Math.exp(-dt * 11));
    // --- pulo, queda e chão
    const ar = this.ar; let pouso = 0;
    if (ar && !ar.voa && !ar.cai) { ar.f += dt * 30 * (ar.correndo ? 1 : 1.25); if (ar.f >= ar.solta) { ar.voa = true; ar.t = 0; this.vy = PULO; this.chao = false; ar.topo = this.y; } }
    if (!this.chao) { const antes = this.y; this.vy -= G * dt; this.y += this.vy * dt; if (L > .08 && this.ar) { this.v.x += (mx * Math.max(2, v0) - this.v.x) * dt * 1.6; this.v.z += (mz * Math.max(2, v0) - this.v.z) * dt * 1.6; } this.ar.topo = Math.max(this.ar.topo, this.y); this.ar.t += dt; }
    this.p.x += this.v.x * dt; this.p.z += this.v.z * dt; { const ax = this.p.x, az = this.p.z; this.m.empurra(this.p, this.y); const ex = (this.p.x - ax) / dt, ez = (this.p.z - az) / dt, n = Math.hypot(ex, ez); if (n > .05) { const d = this.v.x * ex / n + this.v.z * ez / n; if (d < 0) { this.v.x -= d * ex / n; this.v.z -= d * ez / n; } } } // encostou: para de correr contra a parede
    const h = this.m.liso(this.p.x, this.p.z, this.y + (this.chao ? .42 : .12));
    if (this.chao) { if (h < this.y - .45) { this.chao = false; this.vy = 0; this.ar = { n: 'caindo', voa: true, t: .6, topo: this.y, correndo: false }; } else this.y += lim(h - this.y, -3.2 * dt, 3.2 * dt) || 0; }
    else if (this.vy <= 0 && this.y <= h) { const queda = this.ar.topo - h; this.y = h; this.chao = true; this.vy = 0; this.eventos.push(['pouso', queda]); if (queda > 1.4) { this.ar = null; this.v.multiplyScalar(.25); this.agir('pousa', { de: 7, livre: L > .08 ? 15 : 22, entra: .05 }); return this.passoAcao(dt, L); } const cc = clip[ar.n].ar; if (cc && !(ar.t > .75)) { ar.cai = true; ar.voa = false; ar.f = cc[1]; } else this.ar = null; }
    if (this.ar && this.ar.cai) { this.ar.f += dt * 30; const m = clip[this.ar.n].f - 1; if (this.ar.f >= (this.ar.correndo ? m - 1 : L > .08 ? this.ar.f + 1 : 56) || !this.ar.correndo && L > .08) { if (this.ar.correndo) c.fase = 1 - clip.corre.fase; this.ar = null; } }
    // --- escolher as animações
    const v = Math.hypot(this.v.x, this.v.z), P = {}, T = {}, bota = (o, n, p, t = null) => { if (p > .001) o[n] = [((o[n] || [0])[0]) + p, t]; }, tt = this.tempo; let tempo = .16, tempoT = .18, ritmo = 1, passo = 0, torce = 0; this.nome = '';
    const s = Math.sin(this.a), k = Math.cos(this.a), lz = v > .05 ? (this.v.x * s + this.v.z * k) / v : 1, lx = v > .05 ? (this.v.x * k - this.v.z * s) / v : 0, kk = 1 - Math.exp(-dt * 12); this.lx += (lx - this.lx) * kk; this.lz += (lz - this.lz) * kk;
    const sobe = this.chao && this.p.x > this.m.ESC.x0 && this.p.x < this.m.ESC.x1 && this.p.z > this.m.ESC.z0 && this.p.z < this.m.ESC.z1 && this.v.x < -.3 && Math.abs(this.v.x) > Math.abs(this.v.z) && v < 2.4 && !this.agachado && !mirando;
    const loco = (o, anda, corre, disp, para, parT) => { if (v < 1.5) { const w = S(v, .05, 1.2); bota(o, para, 1 - w, parT); bota(o, anda, w); } else if (v < 4.5) { const w = lim((v - 1.75) / 2.6, 0, 1); bota(o, anda, 1 - w); bota(o, corre, w); } else { const w = lim((v - 4.6) / 1.5, 0, 1); bota(o, corre, 1 - w); bota(o, disp, w); } };
    if (this.ar && (this.ar.voa || this.ar.cai || !this.chao || this.ar.f)) {
      const A = this.ar, cc = clip[A.n].ar; let f = A.f; if (A.voa && cc) f = cc[0] + (cc[1] - cc[0]) * lim(A.t / (2 * PULO / G), 0, 1); const cai = A.n === 'caindo' ? 1 : A.voa ? S(A.t, .5, .85) : 0; tempo = tempoT = A.n === 'caindo' ? .24 : .1; this.nome = cai > .5 ? 'Caindo' : 'Pulando';
      if (A.n !== 'caindo') { bota(P, A.n, 1 - cai, f / 30); bota(T, this.arma !== 'nada' && !(pis && A.correndo && !mirando) ? (rif ? 'rifle_mira' : 'pistola_pulo') : A.correndo ? 'pulo' : 'parado', (1 - cai) * (A.correndo || this.arma !== 'nada' ? 1 : .35), this.arma !== 'nada' ? (rif ? tt : lim(f, 0, 60) / 30) : A.correndo ? f / 30 : tt); if (!A.correndo && this.arma === 'nada') bota(T, 'pulo', (1 - cai) * .65, lim(1 + (f - 15) * .55, 1, 25) / 30); }
      bota(P, 'caindo', cai, tt); bota(T, rif ? 'rifle_mira' : 'caindo', cai, tt); c.fase += dt * .8;
    } else if (this.agachado) {
      const mv = S(v, .08, .5); this.joelho = v > .3 ? 0 : this.joelho + dt; const j = lim(this.joelho * 1.7, 0, 1); passo = c.passo('agacha_anda'); this.nome = mv > .5 ? 'Agachado andando' : 'Agachado'; tempo = .2; tempoT = .22;
      bota(P, 'agacha_anda', mv); const desce = !this.jaAgachado; if (this.arma !== 'nada') bota(P, j < 1 && desce ? 'pistola_ajoelha' : 'pistola_joelho', 1 - mv, j < 1 && desce ? j * .99 : tt); else bota(P, 'agacha_pose', 1 - mv, 0);
      if (rif) bota(T, mirando || mv < .5 ? 'recarrega_agacha' : 'rifle_corre', 1, mirando || mv < .5 ? 0 : c.fase); else if (mirando || pis && mv < .5) bota(T, 'pistola_joelho', 1, tt); else { bota(T, 'agacha_anda', mv); bota(T, 'agacha_pose', 1 - mv, 0); }
      if (v > .1) { let an = Math.atan2(this.lx, this.lz); if (Math.abs(an) > 1.75) { ritmo = -1; an = volta(an + Math.PI); } torce = lim(an, -1.2, 1.2) * mv; }
    } else if (mirando) {
      const mv = S(v, .1, .8), fr = Math.max(0, this.lz) ** 2, tr = Math.max(0, -this.lz) ** 2, es = Math.max(0, this.lx) ** 2, di = Math.max(0, -this.lx) ** 2, so = fr + tr + es + di || 1, co = lim((v - 2.7) / 1.1, 0, 1); this.nome = mv > .5 ? 'Mirando e andando' : 'Mirando'; tempo = .14; tempoT = .13;
      const gira = this.passoGiro ? Math.min(.55, Math.abs(this.w) * .3) : 0; bota(P, 'rifle_mira', (1 - mv) * (1 - gira), tt); if (gira) { bota(P, 'pistola_anda_a', gira / 2 * (1 - mv)); bota(P, 'pistola_anda_b', gira / 2 * (1 - mv)); }
      const LL = [['pistola_anda_a', fr * (1 - co) / 2], ['pistola_anda_b', fr * (1 - co) / 2], [rif ? 'rifle_corre_mira' : 'pistola_corre', fr * co], ['pistola_anda_tras_a', tr * (1 - co)], ['pistola_corre_tras', tr * co], ['pistola_esq', es], ['pistola_dir', di]]; for (const [n, w] of LL) { bota(P, n, w / so * mv); passo += w / so * c.passo(n); if (pis) bota(T, n, w / so * mv * .6); }
      if (rif) { bota(T, 'rifle_mira', 1 - mv * .7, tt); bota(T, 'rifle_corre_mira', mv * .7); } else bota(T, 'pistola_joelho', 1 - mv * .6, tt); if (v < .3 && gira) passo = 1.6;
    } else {
      if (sobe) { bota(P, 'escada', 1); bota(T, rif ? 'rifle_parado' : 'escada', 1, rif ? tt : null); passo = .62; tempo = .2; this.nome = 'Subindo escada'; }
      else { loco(P, 'anda', rif ? 'rifle_corre' : 'corre', 'dispara', rif ? 'rifle_parado' : 'parado', tt); if (rif) { const w = lim((v - 1.75) / 2.6, 0, 1); bota(T, 'rifle_parado', 1 - w, tt); bota(T, 'rifle_corre', w); } else loco(T, 'anda', 'corre', 'dispara', 'parado', tt); this.nome = v < .15 ? 'Parado' : v < 2.6 ? 'Andando' : v < 5.2 ? 'Correndo' : 'Corrida rápida'; }
      if (!sobe) for (const n in P) { const w = P[n][0]; if (n !== 'parado' && n !== 'rifle_parado') passo += w * c.passo(n); } if (!sobe && v < 1.5) passo /= Math.max(.01, S(v, .05, 1.2)); if (this.w && v < .4 && L > .08) tempo = .12;
    }
    if (this.levanta && !this.agachado && !this.ar) { for (const n in P) P[n][0] *= 1 - S(this.levanta, 0, .5); bota(P, 'escala', S(this.levanta, 0, .5), 54 / 30); for (const n in T) T[n][0] *= 1 - S(this.levanta, .1, .55); bota(T, 'escala', S(this.levanta, .1, .55), 54 / 30); }
    this.jaAgachado = this.agachado && this.joelho * 1.7 >= 1;
    if (this.rec) { const r = this.rec; r.t += dt * r.ritmo; const w = S(r.t, 0, .2); for (const n in T) T[n][0] *= 1 - w; bota(T, r.n, w, r.t); tempoT = .1; this.nome = 'Recarregando'; if (r.t >= c.dur(r.n) - .15) { this.rec = null; this.municao.rifle = 30; } if (this.arma !== 'rifle') this.rec = null; }
    // cadência: as pernas giram na velocidade exata do chão
    let den = 0, som = 0; for (const n in P) if (clip[n].fase !== undefined && P[n][1] === null) { den += P[n][0] / c.dur(n); som += P[n][0]; } const cad = som ? den / som : 0, vv = v < .3 && this.passoGiro ? Math.min(1.7, Math.abs(this.w) * .55) : v; if (cad && !(this.ar)) c.fase = (c.fase + dt * ritmo * cad * lim(vv / Math.max(.2, passo), .35, 1.7) + 1) % 1;
    c.solto = this.corta; c.pernas.pede(P, dt, this.corta ? 0 : tempo); c.tronco.pede(T, dt, this.corta ? 0 : tempoT); this.corta = false; this.torce += (torce - this.torce) * (1 - Math.exp(-dt * 9)); this.montar(dt, cam, this.chao && !(this.ar && !this.ar.cai), sobe);
  }
  passoAcao(dt, L) {
    const A = this.ac, c = this.c, R = c.D.clipes[A.n].raiz; A.t = Math.min(A.fim, A.t + dt * A.ritmo); const f = A.t * 30, i = Math.floor(f), k = f - i, r = R ? R[i].map((x, q) => x + ((R[Math.min(R.length - 1, i + 1)] || R[i])[q] - x) * k) : [0, 0, 0, 0], ex = A.r0, s = Math.sin(A.a), o = Math.cos(A.a), ant = this.p.clone(); let dx = r[0] - ex[0], dz = (r[2] - ex[2]) * A.esc + (A.n === 'escala' ? S(f, 40, 54) * .3 : 0); if (A.n === 'pousa') dx = dz = 0;
    this.p.set(A.p.x + dx * o + dz * s, 0, A.p.z - dx * s + dz * o); if (A.n === 'escala') this.y = A.y + (r[1] - ex[1]) * (A.muro.h / A.teto); else { const b = this.p.clone(); this.m.empurra(this.p, this.y); A.p.add(this.p).sub(b); this.y += lim(this.m.liso(this.p.x, this.p.z, this.y + .42) - this.y, -3 * dt, 3 * dt); } if (A.n !== 'pousa') this.a = volta(A.a + r[3]); this.v.copy(this.p).sub(ant).divideScalar(Math.max(dt, 1e-4)); this.v.y = 0; if (A.n === 'pousa') this.v.set(0, 0, 0);
    if (A.n === 'pega' && this.arma === 'nada' && f >= PEGA) this.arma = 'pistola'; this.nome = { desliza: 'Deslizando', escala: 'Escalando', pega: 'Pegando a pistola', rifle_freia: 'Parando', pousa: 'Aterrissando' }[A.n] || A.n; this.pesoMira *= Math.exp(-dt * 12); const T = { [A.n]: [1, A.t] };
    c.pernas.pede({ [A.n]: [1, A.t] }, dt, A.entra); c.tronco.pede(this.arma === 'rifle' && A.n !== 'escala' && A.n !== 'pega' && A.n !== 'rifle_freia' ? { rifle_parado: [1, this.tempo] } : T, dt, A.entra); this.torce *= Math.exp(-dt * 10); this.w = 0; this.montar(dt, null, A.n !== 'escala', false);
    if (A.t >= A.fim || f >= A.livre && L > .08 && (A.livre || f > 1)) { this.ac = null; A.sai && A.sai(); const v = A.n === 'desliza' ? 4.2 * A.esc : A.n === 'rifle_freia' && L > .08 ? Math.hypot(this.v.x, this.v.z) : 0; this.v.set(Math.sin(this.a) * v, 0, Math.cos(this.a) * v); if (A.n === 'desliza') c.fase = 1 - c.D.clipes.corre.fase; if (A.n === 'rifle_freia') c.fase = (f / 20 + 1 - c.D.clipes.rifle_corre.fase) % 1; }
  }
  // junta tudo: pose, inclinação, pés, mira, mãos
  montar(dt, cam, pisa, sobe) {
    const c = this.c, g = c.g; g.position.set(this.p.x, this.y, this.p.z); g.rotation.set(0, this.a, 0); const v = Math.hypot(this.v.x, this.v.z);
    const af = lim(((this.v.x - this.vAnt.x) * Math.sin(this.a) + (this.v.z - this.vAnt.z) * Math.cos(this.a)) / Math.max(dt, 1e-3), -12, 12), k = 1 - Math.exp(-dt * 7), sol = pisa && !this.ac ? 1 : 0; this.vAnt.copy(this.v); this.inX = (this.inX || 0) + ((af * .011 * sol * (this.pesoMira > .5 ? .4 : 1)) - (this.inX || 0)) * k; this.inZ = (this.inZ || 0) + (lim(-this.w * v * .011, -.24, .24) * sol * (1 - this.pesoMira) - (this.inZ || 0)) * k; c.inc.rotation.set(this.inX, 0, this.inZ);
    c.posar(this.torce); const o = c.o;
    if (!this.ac && this.arma === 'nada' && !this.ar) { const r = Math.sin(this.tempo * 1.7) * .012 * (this.agachado ? 1.6 : 0); o.Spine2.rotateX(r); o.LeftShoulder.rotateX(r); o.RightShoulder.rotateX(r); } // respira também agachado
    c.mundo(); c.pisar((x, z, t) => this.m.chao(x, z, t), this.y, dt, pisa && !sobe && (!this.ac || this.ac.n !== 'desliza'));
    if (sobe) for (const l of ['Left', 'Right']) { const t = new V().setFromMatrixPosition(o[l + 'ToeBase'].matrixWorld), p = new V().setFromMatrixPosition(o[l + 'Foot'].matrixWorld), h = this.m.chao(t.x, t.z, this.y + .5) + .035 - t.y; if (h > 0) { p.y += h; c.alcanca(o[l + 'UpLeg'], o[l + 'Leg'], o[l + 'Foot'], p, 1, new V(1, 0, 0)); } }
    // olhar: a cabeça procura para onde a câmera aponta
    const d = cam && this.pesoMira < .5 && !this.ar ? volta(cam.giro - this.a) : 0, ol = Math.abs(d) < 1.9 ? lim(d, -.95, .95) * (v > 5 ? .4 : .75) : 0; c.olha += (ol - c.olha) * (1 - Math.exp(-dt * 5)); if (Math.abs(c.olha) > .01) { const q = new Q().setFromAxisAngle(UP, c.olha * .4); c.giraMundo(o.Neck, q); c.giraMundo(o.Head, q.setFromAxisAngle(UP, c.olha * .6)); }
    for (const n of ['pistola', 'rifle']) this.armas[n].userData.suporte.visible = this.arma === n; const W = this.armas[this.arma];
    c.tranco *= Math.exp(-dt * 14); if (W && cam && this.pesoMira > .01) { // mira: a coluna gira até o cano apontar para o centro da tela
      for (let i = 0; i < 3; i++) { W.updateWorldMatrix(true, false); const b = W.getWorldPosition(new V()), de = new V(0, 0, 1).applyQuaternion(W.getWorldQuaternion(new Q())), para = cam.ponto.clone().sub(b).normalize(), q = new Q().setFromUnitVectors(de, para), an = 2 * Math.acos(Math.min(1, Math.abs(q.w))); if (an > 1.1) q.slerp(new Q(), 1 - 1.1 / an); const z = new Q().slerp(q, this.pesoMira * (i ? .9 : .5)); c.giraMundo(i ? o.Spine2 : o.Spine1, z); }
      W.updateWorldMatrix(true, false); c.erroMira = new V(0, 0, 1).applyQuaternion(W.getWorldQuaternion(new Q())).angleTo(cam.ponto.clone().sub(W.getWorldPosition(new V()))); c.giraMundo(o.Head, new Q().setFromUnitVectors(new V(0, 0, 1).applyQuaternion(o.Head.getWorldQuaternion(new Q())), cam.ponto.clone().sub(o.Head.getWorldPosition(new V())).normalize()).slerp(new Q(), 1 - this.pesoMira * .6));
    }
    if (c.tranco > .02 && W) { const r = new V(1, 0, 0).applyQuaternion(g.quaternion); c.giraMundo(o.Spine2, new Q().setFromAxisAngle(r, -c.tranco * .035)); c.giraMundo(o.RightForeArm, new Q().setFromAxisAngle(r, -c.tranco * (this.arma === 'pistola' ? .13 : .04))); if (this.arma === 'pistola') c.giraMundo(o.LeftForeArm, new Q().setFromAxisAngle(r, -c.tranco * .13)); }
    const ap = this.arma === 'rifle' && !this.rec && !(this.ac && /pega|escala/.test(this.ac.n)) ? 1 : 0; c.apoio += (ap - c.apoio) * (1 - Math.exp(-dt * 12)); if (this.arma === 'rifle' && c.apoio > .01) c.alcanca(o.LeftArm, o.LeftForeArm, o.LeftHand, o.RightHand.localToWorld(new V(.015, .29, .04)), c.apoio, UP);
    c.segura(dt, c.solto); c.solto = false;
  }
}
