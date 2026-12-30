// Escalada: agarra beiradas com as duas mãos, fica pendurado balançando as pernas, anda de lado mão por mão,
// salta para outra beirada e sobe. Vale para caixas, carros, bancos, muretas e peitoris dos prédios.
import * as THREE from 'three';
import { muretaPerto } from './rodovia.js';
import { alturaCarro, alturaDe, beiradas, chaoEm, moveis, perto } from './mundo.js';

const V = THREE.Vector3, ALC = 1.8, FOLGA = .3, S = THREE.MathUtils.smoothstep, lerp = THREE.MathUtils.lerp, lim = THREE.MathUtils.clamp, UP = new V(0, 1, 0);
export function criarEscalada({ J, heroi, piso, som, tremer }) {
  let e = null; const mL = new V(), mR = new V(), t1 = new V(), t2 = new V(), n = new V(), lado = new V();
  // Todas as beiradas perto: { x, z (meio da borda), nx, nz, l, y, topo }
  function lista(x, z) {
    const o = []; for (const b of beiradas(x, z)) if (Math.abs(b.x - x) < b.l + 3 && Math.abs(b.z - z) < b.l + 3) o.push(b);
    for (const q of [perto(x, z), moveis]) for (const b of q) { if (b.laje || b.porta || b.tela || b.y > 6 || x < b.x0 - 2 || x > b.x1 + 2 || z < b.z0 - 2 || z > b.z1 + 2) continue; const w = (b.x1 - b.x0) / 2, d = (b.z1 - b.z0) / 2, cx = b.x0 + w, cz = b.z0 + d; if (w < .24 && d < .24) continue; for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const l = nx ? d : w; if (l > .3) o.push({ x: cx + nx * w, z: cz + nz * d, nx, nz, l, y: b.y, topo: true, caixa: b }); } }
    return o;
  }
  const ao = (b, x, z) => (x - b.x) * -b.nz + (z - b.z) * b.nx, ponto = (b, s) => [b.x - b.nz * s, b.z + b.nx * s]; // posição ao longo da borda
  const cabe = (b, s) => { const [x, z] = ponto(b, s), px = x - b.nx * .42, pz = z - b.nz * .42, h = piso(px, pz, b.y + .05); if (h < b.y - 1) return false; for (const q of [perto(px, pz), moveis]) for (const k of q) if (k !== b.caixa && alturaDe(k, px, pz) > b.y + .5 && px > k.x0 - .1 && px < k.x1 + .1 && pz > k.z0 - .1 && pz < k.z1 + .1) return false; return true; };
  const livre = (b, s) => { const [x, z] = ponto(b, s), px = x + b.nx * .34, pz = z + b.nz * .34; for (const q of [perto(px, pz), moveis]) for (const k of q) if (k !== b.caixa && alturaDe(k, px, pz) > b.y - 1.5 && px > k.x0 - .1 && px < k.x1 + .1 && pz > k.z0 - .1 && pz < k.z1 + .1) return false; return true; };
  // Melhor beirada na direção (dx, dz) entre as alturas dadas (a partir dos pés)
  function achar(dx, dz, y0, y1, dist) {
    let m = null, nota = 1e9; for (const b of lista(J.x, J.z)) { const h = b.caixa?.v ? (y0 + y1) / 2 : b.y - J.y, f = -(dx * b.nx + dz * b.nz), d = (J.x - b.x) * b.nx + (J.z - b.z) * b.nz; if (h < y0 || h > y1 || f < .55 || d < -.15 || d > dist) continue; const s = ao(b, J.x, J.z), r = lim(s, -b.l + .24, b.l - .24); if (Math.abs(s - r) > .45) continue; if (b.caixa?.v) { const [x, z] = ponto(b, r); b.y = Math.max(alturaDe(b.caixa, x - b.nx * .42, z - b.nz * .42), J.y + .1); if (b.caixa.v.tipo === 'picape' && b.y - J.y < .8) b.y += .38; if (b.y - J.y < y0 || b.y - J.y > y1) continue; } if (!livre(b, r)) continue; const k = d + Math.abs(s - r) - h * .35 - f * .3; if (k < nota) { nota = k; m = { b, s: r }; } }
    return m;
  }
  const maos = (b, s, meia = .23) => { const [x, z] = ponto(b, s), f = b.nx, g = b.nz, y = b.y + .015; const ex = b.nz, ez = -b.nx; /* esquerda de quem olha para a parede é (-f...) */ mL.set(x - ex * meia - f * .05, y, z - ez * meia - g * .05); mR.set(x + ex * meia - f * .05, y, z + ez * meia - g * .05); };
  function agarra(m, voando) { const { b, s } = m, [x, z] = ponto(b, s); e = { tipo: 'pega', b, s, t: 0, dur: voando ? .14 : .34, de: [J.x, J.y, J.z], ate: [x + b.nx * FOLGA, b.y - ALC, z + b.nz * FOLGA], a0: J.a, bal: 0, balV: voando ? -3 : -2.2, passo: 0, ombro: 0, solta: .3 }; heroi.fotografa(.18); som.pano(); J.vx = J.vz = J.vy = 0; J.chao = false; }
  function sobe(b, s, baixo) { e = { ...e, tipo: 'sobe', b, s, t: 0, dur: baixo ? .62 : 1.12, baixo, de: [J.x, J.y, J.z], a0: J.a, bal: baixo ? 0 : e?.bal || 0, balV: 0 }; if (baixo) heroi.fotografa(.16); J.vx = J.vz = J.vy = 0; J.chao = false; som.pano(); }
  // Correndo contra algo baixo: passa por cima sem parar. No capô, senta e escorrega para o outro lado.
  function passar(dx, dz, vel) {
    const ox = J.x, oz = J.z; let cx = null, ini = 0, topo = 0, fim = 0, carro = null; const em = (x, z) => { let h = -9, q = null; for (const l of [perto(x, z), moveis]) for (const k of l) { if (k.tela || k.porta || x < k.x0 - .05 || x > k.x1 + .05 || z < k.z0 - .05 || z > k.z1 + .05) continue; const t = alturaDe(k, x, z); if (t > h) { h = t; q = k; } } const m = muretaPerto(x, z, .2); if (m && m.h > h) { h = m.h; q = m; } return [h, q]; };
    for (let t = .1; t < 3.6; t += .1) { const [h, q] = em(ox + dx * t, oz + dz * t), a = h - J.y; if (cx === null) { if (t > 1.15) return false; if (a > .4) { if (a > 1.28) return false; cx = q; ini = t; topo = a; } } else if (a > .4) { if (a > 1.28 || q.v?.tipo === 'picape' && a < .76) return false; topo = Math.max(topo, a); if (q.v) carro = q.v; } else { fim = t; break; } if (cx?.v) carro = cx.v; }
    if (cx === null || !fim || fim - ini > (carro ? 2.6 : 1.4)) return false; const ax = ox + dx * (fim + .45), az = oz + dz * (fim + .45), [h2] = em(ax, az); if (h2 - J.y > .4) return false; const y1 = piso(ax, az, J.y + .3), D = fim + .45, vm = Math.max(4.4, Math.min(5.6, vel));
    e = { tipo: 'passa', b: { caixa: cx.v ? null : cx, nx: -dx, nz: -dz }, s: 0, t: 0, dur: D / vm * (carro ? 1.3 : 1.12), de: [ox, J.y, oz], ate: [ax, y1, az], ini: ini / D, fim: fim / D, topo, carro, a0: J.a, bal: 0, balV: 0, vel: vm, dx, dz, lado: 1 }; heroi.fotografa(.14); som.pano(); J.vx = J.vz = J.vy = 0; J.chao = false; return true;
  }
  const altoEm = (x, z, y) => { let h = y; for (const l of [perto(x, z), moveis]) for (const k of l) if (x > k.x0 - .05 && x < k.x1 + .05 && z > k.z0 - .05 && z < k.z1 + .05) { const t = alturaDe(k, x, z); if (t > h && t < y + 1.4) h = t; } const m = muretaPerto(x, z, .2); return m && m.h > h && m.h < y + 1.4 ? m.h : h; };
  function andarPassa(dt) {
    e.t += dt; const k = Math.min(1, e.t / e.dur), [x0, y0, z0] = e.de, [x1, y1, z1] = e.ate; J.x = lerp(x0, x1, k); J.z = lerp(z0, z1, k); J.a = Math.atan2(e.dx, e.dz); const T = y0 + e.topo, sobe = S(k, 0, Math.max(.16, e.ini + .06)), desce = S(k, Math.min(.82, e.fim - .1), 1), alto = lerp(lerp(y0, T, sobe), y1, desce); let base;
    if (e.carro) { const h = altoEm(J.x, J.z, Math.min(y0, y1)); base = lerp(lerp(y0, Math.max(T - .12, h), sobe), y1, desce) - .1 * sobe * (1 - desce); } else base = alto - .38 * sobe * (1 - desce) + Math.sin(k * Math.PI) * .06; J.y = base;
    heroi.grupo.position.set(J.x, J.y, J.z); heroi.grupo.rotation.set(0, J.a, 0); heroi.saltar(dt, { k, senta: e.carro ? sobe * (1 - desce) : 0, passa: sobe * (1 - desce) });
    // a mão fica plantada onde tocou, colada na superfície, enquanto o corpo passa
    const lx = Math.cos(J.a), lz = -Math.sin(J.a), kp = S(k, .06, .2) * (1 - S(k, .62, .84)), D = Math.hypot(x1 - x0, z1 - z0), f = (e.carro ? lerp(e.ini + .12, e.fim - .12, S(k, .15, .8)) - .05 : e.ini + .1 / D) * D; mL.set(x0 + e.dx * f + lx * .36, 0, z0 + e.dz * f + lz * .36); mL.y = altoEm(mL.x, mL.z, y0) + .05; if (kp > .02 && mL.y > y0 + .3) { heroi.braco('L', mL, kp); heroi.mao('L', t1.set(e.dx + lx * .4, -.12, e.dz + lz * .4).normalize(), t2.set(-lx, 0, -lz), lado.set(lx, 0, lz), .08, kp); }
    heroi.suaviza(dt); if (e.carro && Math.floor(e.t * 7) !== Math.floor((e.t - dt) * 7) && k > .2 && k < .8) som.passo(1);
    if (k >= 1) { const v = e.vel * .85, q = e; tira(); J.y = piso(J.x, J.z, J.y + .3); J.vx = q.dx * v; J.vz = q.dz * v; J.vy = 0; J.chao = true; heroi.pouso = .45; som.pouso(.35); }
  }
  const tira = () => { heroi.fotografa(.2); e = null; };
  return {
    get ativo() { return e; }, soltar() { if (e) tira(); }, passar,
    // Botão de pular: tenta escalar antes de saltar. dx, dz = para onde o jogador quer ir
    tentar(dx, dz) { const alto = achar(dx, dz, 1.5, 2.85, 1.0), baixo = achar(dx, dz, .42, 1.5, .95); if (alto) { agarra(alto); return true; } if (baixo && cabe(baixo.b, baixo.s)) { sobe(baixo.b, baixo.s, true); return true; } return false; },
    // Mureta e guard-rail da rodovia: pula de qualquer velocidade, sempre atravessando reto
    mureta(dx, dz) { const m = muretaPerto(J.x, J.z, 1.3); if (!m) return false; const s = m.e < 0 ? 1 : -1; if ((dx * m.nx + dz * m.nz) * s < .2) return false; return passar(m.nx * s, m.nz * s, Math.hypot(J.vx, J.vz)); },
    noAr(dx, dz) { if (J.vy > 2.5) return false; const m = achar(dx, dz, 1.55, 2.4, .7); if (!m) return false; agarra(m, true); return true; },
    // x = lado, f = para a parede, na visão da câmera já virados para o mundo (ax, az)
    atualizar(dt, ax, az, pulo) {
      if (e.tipo === 'passa') return andarPassa(dt); const b = e.b; e.t += dt; n.set(b.nx, 0, b.nz); lado.set(b.nz, 0, -b.nx); // lado = direita de quem olha para a parede... no sentido de +s é -lado
      const alvoA = Math.atan2(-b.nx, -b.nz), rumo = -(ax * b.nx + az * b.nz), desl = -ax * b.nz + az * b.nx; J.a += Math.atan2(Math.sin(alvoA - J.a), Math.cos(alvoA - J.a)) * (1 - Math.exp(-16 * dt)); e.solta = Math.max(0, e.solta - dt); let peso = 1, dobraP = 0;
      if (b.caixa) { if (e.cx === undefined || e.cb !== b) { e.cx = b.caixa.x0 + b.caixa.z0; e.cb = b; } else if (Math.abs(b.caixa.x0 + b.caixa.z0 - e.cx) > .05) { tira(); return; } } // o carro andou
      if (e.tipo === 'pega') { const k = S(e.t / e.dur, 0, 1); J.x = lerp(e.de[0], e.ate[0], k); J.z = lerp(e.de[2], e.ate[2], k); J.y = lerp(e.de[1], e.ate[1], k) + Math.sin(k * Math.PI) * .08; peso = S(k, .1, .8); dobraP = Math.sin(k * Math.PI) * .7; if (e.t >= e.dur) { e.tipo = 'pende'; e.t = 0; som.passo(2); tremer(.03); } }
      else if (e.tipo === 'pende') {
        if (e.espera) { if (!pulo && Math.hypot(ax, az) < .3) e.espera = false; }
        const anda = Math.abs(desl) > .35 && Math.abs(desl) > Math.abs(rumo) * .8, s0 = e.s; if (anda) { const v = Math.sign(desl) * .85 * dt, r = lim(e.s + v, -b.l + .24, b.l - .24); if (livre(b, r)) e.s = r; e.passo += Math.abs(e.s - s0) * 4.4; e.balV += Math.sign(desl) * dt * 1.2; e.vai = Math.sign(desl); if (Math.floor(e.passo) !== Math.floor(e.passo - Math.abs(e.s - s0) * 4.4)) som.passo(1); }
        else e.passo = Math.round(e.passo * 1) + (e.passo - Math.round(e.passo)) * Math.exp(-10 * dt);
        const [x, z] = ponto(b, e.s); J.x = x + b.nx * FOLGA; J.z = z + b.nz * FOLGA; J.y = b.y - ALC;
        const chega = (h0, h1, ds) => { let m = null, nota = 9; for (const q of lista(J.x, J.z)) { if (q === b || q.nx !== b.nx || q.nz !== b.nz || q.caixa && q.caixa === b.caixa) continue; const h = q.y - b.y, afa = Math.abs((q.x - b.x) * b.nx + (q.z - b.z) * b.nz); if (h < h0 || h > h1 || afa > .5) continue; const s = ao(q, J.x, J.z) + ds, r = lim(s, -q.l + .24, q.l - .24), d = Math.abs(r - s); if (d > .9 || !livre(q, r)) continue; const k = d + Math.abs(h) * .3; if (k < nota) { nota = k; m = { b: q, s: r }; } } return m; };
        if (e.solta <= 0 && !e.espera && (rumo > .6 || pulo)) {
          if (rumo < -.4) { tira(); J.vx = b.nx * 2.6; J.vz = b.nz * 2.6; J.vy = 2.4; J.a = Math.atan2(b.nx, b.nz); return; } // pula para longe da parede
          const lateral = pulo && anda && chega(-.7, .7, Math.sign(desl) * 1.6), m = lateral || !(b.topo && cabe(b, e.s)) && chega(.4, 2.05, 0);
          if (m) { const [x, z] = ponto(m.b, m.s); e = { ...e, tipo: 'salta', b: m.b, s: m.s, t: 0, dur: .3 + Math.max(0, m.b.y - b.y) * .1, de: [J.x, J.y, J.z], ate: [x + m.b.nx * FOLGA, m.b.y - ALC, z + m.b.nz * FOLGA], ant: [b, e.s] }; som.pano(); return; }
          if (b.topo && cabe(b, e.s)) { sobe(b, e.s, false); return; }
        } else if (!e.espera && e.solta <= 0 && rumo < -.75) { e.larga = (e.larga || 0) + dt; if (e.larga > .22) { tira(); J.vy = 0; J.x += b.nx * .06; J.z += b.nz * .06; J.solto = .5; return; } } else e.larga = 0;
      }
      else if (e.tipo === 'salta') { const k = S(e.t / e.dur, .28, 1), pr = S(e.t / e.dur, 0, .28) * (1 - S(e.t / e.dur, .28, .5)); J.x = lerp(e.de[0], e.ate[0], k); J.z = lerp(e.de[2], e.ate[2], k); J.y = lerp(e.de[1], e.ate[1], k) - pr * .12 + Math.sin(k * Math.PI) * .1; dobraP = pr * 1.1 + Math.sin(k * Math.PI) * .5; if (e.t >= e.dur) { e.tipo = 'pende'; e.t = 0; e.solta = .16; e.balV = -2.4; som.passo(2); tremer(.03); } }
      else { // subindo: puxa, apoia as mãos, põe o joelho e fica de pé
        const k = Math.min(1, e.t / e.dur), [x, z] = ponto(b, e.s), h0 = e.de[1], cint = b.y - .86; const y = e.baixo ? lerp(h0, b.y, S(k, .08, .75)) : k < .5 ? lerp(h0, cint, S(k, 0, .5)) : lerp(cint, b.y, S(k, .5, .92)), dentro = S(k, e.baixo ? .25 : .5, .95), fora = Math.max(FOLGA, 0); J.y = y; const df = lerp(fora, -.42, dentro), vem = S(k, 0, .22); J.x = lerp(e.de[0], x + b.nx * df, vem); J.z = lerp(e.de[2], z + b.nz * df, vem); peso = (e.baixo ? S(k, 0, .22) : 1) * (1 - S(k, .72, .92)); dobraP = 0;
        if (k >= 1) { J.y = piso(J.x, J.z, b.y + .1); J.chao = true; J.vy = 0; tira(); return; }
      }
      // corpo
      e.balV += (-e.bal * 34 - e.balV * 2.6) * dt; e.bal += e.balV * dt; heroi.grupo.position.set(J.x, J.y, J.z); heroi.grupo.rotation.set(0, J.a, 0); heroi.pendurar(dt, { tipo: e.tipo, k: e.tipo === 'sobe' ? Math.min(1, e.t / e.dur) : 0, baixo: e.baixo, bal: e.bal, vai: e.tipo === 'pende' && e.vai ? Math.sin(e.passo * Math.PI) * .12 : 0, dobra: dobraP });
      if (e.tipo === 'salta' && e.t / e.dur < .5) maos(e.ant[0], e.ant[1]); else maos(b, e.s); if (e.tipo === 'salta') { const q = S(e.t / e.dur, .3, .85), meio = 1 - Math.sin(q * Math.PI) * .35; peso = meio; if (q > 0) { t1.copy(mL); t2.copy(mR); maos(e.ant[0], e.ant[1]); mL.lerp(t1, q); mR.lerp(t2, q); } }
      if (e.tipo === 'pende') { // uma mão de cada vez: a que vai na frente sai, a outra acompanha
        const f = e.passo % 1, sol = Math.sin(f * Math.PI), par = Math.floor(e.passo) % 2, v = (e.vai || 0); for (const [m, i] of [[mL, 0], [mR, 1]]) { const vez = i === par, o = (vez ? f - .5 : .5 - f) * .2 * v * (Math.abs(f) > .02 ? 1 : 0); m.x += -b.nz * o; m.z += b.nx * o; if (vez) { m.y += sol * .09; m.x += b.nx * sol * .04; m.z += b.nz * sol * .04; } }
      }
      if (peso > .02) { t1.set(-b.nx, 0, -b.nz); t2.copy(t1).addScaledVector(UP, -.35).normalize(); for (const [s, m] of [['L', mL], ['R', mR]]) { const p = m.clone(); p.y += .02; p.addScaledVector(n, .07); heroi.braco(s, p, peso); const ext = lado.clone().multiplyScalar(s === 'L' ? -1 : 1); heroi.mao(s, t2, ext, lado.clone().multiplyScalar(-1).normalize(), e.tipo === 'sobe' && e.t / e.dur > .45 ? .1 : .55, peso); } }
      heroi.suaviza(dt);
    },
  };
}
