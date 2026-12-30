// Viaturas e policiais. Cada unidade só age pelo que ela vê ou pelo que chegou no rádio (central.rastro).
import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { NIVEIS } from './central.js';
import { criarRede } from './rede.js';
import { eixo } from './rodovia.js';
import { angulo, enxerga, linhaLivre, observar } from './sentidos.js';

// mira: pontaria. dist: distância que prefere. reage: segundos até agir. cobre: vontade de se proteger. conversa: tenta negociar antes
const PERFIS = [
  { nome: 'experiente', mira: .46, dist: 14, reage: .7, cobre: .6, conversa: 1 }, { nome: 'agressivo', mira: .3, dist: 7, reage: .45, cobre: .1, conversa: 0 }, { nome: 'cauteloso', mira: .32, dist: 18, reage: 1.1, cobre: 1, conversa: 1 },
  { nome: 'estrategista', mira: .36, dist: 15, reage: .8, cobre: .7, conversa: .5 }, { nome: 'negociador', mira: .28, dist: 11, reage: 1.4, cobre: .5, conversa: 4 }, { nome: 'impulsivo', mira: .22, dist: 8, reage: .3, cobre: 0, conversa: 0 }];
const PAPEIS = ['perseguir', 'interceptar', 'cercar', 'cercar', 'cercar', 'cercar'];

export function criarPolicia({ delegacias, cena, frota, gente, central: c, cameras, eventos, falas, som, descrever, lojas, tracar, relogio, ferir, prender, avisar }) {
  const rede = criarRede(), R = Math.random, un = [], N0 = C.viaturas; let J = null, chama = 0, preso = 0, bloqueioT = 6, t = 0, rendido = false, emBloqueio = 0, antesN = false;
  gente.policiais.forEach((p, i) => { p.perfil = PERFIS[i % 6]; p.nome = p.perfil.nome; });
  for (let i = 0; i < N0; i++) un.push(nova(frota.criarViatura(i >= N0 - 2)));
  function nova(v) { return { v, tatica: !!v.tatica, estado: 'livre', papel: 'perseguir', pol: [], no: -1, de: null, ve: false, viuT: -99, susp: 0, pensa: R() * .3, preso: 0, re: 0, desvio: 0, t: 0, casa: null, vaga: 0, entra: 0 }; }
  const espinho = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .05, .5), new THREE.MeshStandardMaterial({ color: 0x141416, roughness: .5, metalness: .6 }), 2); espinho.count = 0; espinho.frustumCulled = false; cena.add(espinho); let tiras = [];
  const ativa = u => u.estado !== 'livre', dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), nv = () => NIVEIS[c.nivel];

  // ---- Direção
  function dirigir(u, alvo, vmax, dt, direto) {
    const v = u.v, vf = v.vel || 0, av = Math.abs(vf), da = dist(v, alvo); let mx = alvo.x, mz = alvo.z, vt = vmax, x = 0, gas = false, freio = false, mao = false;
    if (!direto && da > 26) {
      const fim = rede.noPerto(alvo.x, alvo.z), F = rede.campo(fim); if (u.no < 0) { u.no = rede.comeco(v, fim); u.de = { x: v.x, z: v.z }; }
      let n = rede.nos[u.no]; if (dist(v, n) < (n.via ? 14 : 10)) { const q = F.prox[u.no]; if (q >= 0) { u.de = n; u.no = q; n = rede.nos[q]; } } else if ((u.revê = (u.revê || 0) - dt) < 0) { u.revê = 1.2; const m = rede.comeco(v, fim); if (m !== u.no && F.custo[m] + dist(v, rede.nos[m]) < F.custo[u.no] + dist(v, n) - 50) { u.no = m; u.de = { x: v.x, z: v.z }; n = rede.nos[m]; } }
      const L = Math.max(1, dist(u.de, n)), dx = (n.x - u.de.x) / L, dz = (n.z - u.de.z) / L, s = (v.x - u.de.x) * dx + (v.z - u.de.z) * dz, look = 7 + av * .55, faixa = n.via ? 2.6 + Math.max(-5.2, u.desvio) : 3.3 + u.desvio, resta = L - s, q = F.prox[u.no];
      if (s + look < L || q < 0) { const k = Math.min(L, s + look); mx = u.de.x + dx * k - dz * faixa; mz = u.de.z + dz * k + dx * faixa; } else { const w = rede.nos[q], l2 = Math.max(1, dist(n, w)), ex = (w.x - n.x) / l2, ez = (w.z - n.z) / l2, k = Math.min(l2, s + look - L); mx = n.x + ex * k - ez * faixa; mz = n.z + ez * k + ex * faixa; }
      if (q >= 0) { const w = rede.nos[q], vira = Math.abs(angulo(Math.atan2(w.x - n.x, w.z - n.z) - Math.atan2(dx, dz))); if (vira > .35) vt = Math.min(vt, Math.sqrt(100 + 2 * 9 * Math.max(0, resta - 8))); }
    } else { u.no = -1; if (!direto) vt = Math.min(vt, Math.sqrt(2 * 7 * Math.max(0, da - 5)) + 1); }
    // carro na frente: sai para o lado; sem espaço, freia
    const fx = Math.sin(v.a), fz = Math.cos(v.a); let trava = 99; for (const o of frota.lista) { if (o === v || o === J.veic && direto || Math.abs(o.x - v.x) > 30 || Math.abs(o.z - v.z) > 30) continue; const dx = o.x - v.x, dz = o.z - v.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > 0 && f < 9 + av * .8 && l < 2.1) trava = Math.min(trava, f); }
    u.desvio += ((trava < 30 ? -6.4 : 0) - u.desvio) * (1 - Math.exp(-(trava < 30 ? 5 : 1.2) * dt)); if (trava < 7) vt = Math.min(vt, 5);
    const err = angulo(Math.atan2(mx - v.x, mz - v.z) - v.a); x = Math.max(-1, Math.min(1, -err * 2.3)); if (Math.abs(err) > .9) vt = Math.min(vt, 8); gas = vf < vt - .4; freio = vf > vt + 1.5; mao = Math.abs(err) > 1.2 && vf > 10;
    if (u.re > 0) { u.re -= dt; gas = false; freio = true; x = -x; } else if (av < 1 && vt > 3) { if ((u.preso += dt) > 1.3) { u.preso = 0; u.re = 1.3; u.no = -1; } } else u.preso = 0;
    v.freando = freio; frota.dirigir(v, { gas, freio, mao, x }, dt); v.tanque = 60;
  }
  function parar(u, dt) { const v = u.v, vf = v.vel || 0; if (Math.abs(vf) < .5) { v.vx = v.vz = v.vel = 0; v.canta = 0; return true; } frota.dirigir(v, { gas: false, freio: vf > .6, mao: true, x: 0 }, dt); return Math.abs(v.vel) < 1; }

  // ---- Delegacias: as viaturas livres ficam paradas na garagem e é de lá que saem
  const visto = (x, z) => { const d = Math.hypot(x - J.x, z - J.z); return d < 22 || d < 170 && linhaLivre(J.x, J.z, x, z); };
  const caminho = (k, alvo) => { const q = delegacias[k], F = rede.campo(rede.noPerto(alvo.x, alvo.z)), m = p => rede.noPerto(q.x + p, q.z); return Math.min(F.custo[m(-41)] + 41, F.custo[m(21)] + 21); }, perto = alvo => delegacias.map((_, k) => k).map(k => [caminho(k, alvo), k]).sort((a, b) => a[0] - b[0]);
  const vagaLivre = k => { const i = delegacias[k].vagas.findIndex((q, i) => !un.some(u => u.casa === k && u.vaga === i) && !frota.lista.some(o => Math.abs(o.x - q.x) < 2.6 && Math.abs(o.z - q.z) < 5) && dist(q, J) > 4); return i; };
  function estacionar(u, k, i) { const q = delegacias[k].vagas[i]; frota.por(u.v, q.x, q.z, 0); u.v.ligado = u.v.sirene = false; u.casa = k; u.vaga = i; }
  let arrumaT = 0; function arrumar(dt) { // mantém viaturas prontas nas garagens mais próximas do jogador, trocando só o que ninguém vê
    if ((arrumaT -= dt) > 0) return; arrumaT = .7; const l = perto(J).slice(0, 3).map(q => q[1]), comuns = [2, 1, 1], total = [3, 2, 2]; for (const u of [...un].sort((a, b) => a.tatica - b.tatica)) { if (ativa(u) || u.v === J.veic) continue; const q = u.casa !== null && delegacias[u.casa]?.vagas[u.vaga], k = l.indexOf(u.casa), torto = q && (dist(u.v, q) > 1.2 || Math.cos(u.v.a) < .9), cheia = (n, c) => { const m = un.filter(o => o !== u && !ativa(o) && o.casa === c); return u.tatica ? m.length >= total[n] : m.filter(o => !o.tatica).length >= comuns[n]; }, sobra = k >= 0 && cheia(k, u.casa); if (q && k >= 0 && !torto && !sobra) continue; if (u.v.z < 5e3 && visto(u.v.x, u.v.z)) continue;
      if (torto && k >= 0) { frota.por(u.v, q.x, q.z, 0); continue; } u.casa = null; for (let n = 0; n < l.length; n++) { if (cheia(n, l[n])) continue; const i = vagaLivre(l[n]); if (i < 0 || visto(delegacias[l[n]].vagas[i].x, delegacias[l[n]].vagas[i].z)) continue; estacionar(u, l[n], i); break; } } }
  // Sai da vaga até a rua; se entrou de frente, sai de ré
  function sair(u, dt) { const q = delegacias[u.casa], v = u.v, x = q.vagas[u.vaga].x; if (v.z > q.frente - .5 || u.t > 9) { u.estado = 'indo'; u.no = -1; u.casa = null; u.t = 0; return; } if (Math.cos(v.a) < 0) { frota.dirigir(v, { gas: false, freio: v.vel > -5, mao: false, x: 0 }, dt); v.tanque = 60; } else dirigir(u, { x: x + (q.x - x) * .3, z: q.z + 4 }, 10, dt, true); }
  // Volta: para na frente, alinha com a vaga e entra
  function voltar(u, dt) {
    const v = u.v; if (u.casa === null) { for (const [, k] of perto(v)) { const i = vagaLivre(k); if (i >= 0) { u.casa = k; u.vaga = i; break; } } if (u.casa === null) { u.casa = null; return dirigir(u, rede.naRua(v.x + 80, v.z), 11, dt); } u.t = 0; u.entra = 0; }
    const q = delegacias[u.casa], b = q.vagas[u.vaga]; if (!u.entra) { if (dist(v, q) < 15) { u.entra = 1; u.t = 0; } return dirigir(u, { x: q.x, z: q.z }, 14, dt); }
    if (u.t > 12) { u.entra = 0; u.casa = null; u.no = -1; return; } if (u.entra === 1) { if (Math.abs(v.x - b.x) < 1.1 && v.z < q.frente + 4 || v.z < q.frente - 2) u.entra = 2; return dirigir(u, { x: b.x, z: q.frente + 1 }, 5, dt, true); }
    if (v.z < b.z + .5) { if (parar(u, dt)) { u.estado = 'livre'; v.ligado = v.sirene = false; u.entra = 0; } return; } dirigir(u, { x: b.x, z: b.z - 6 }, 4, dt, true);
  }
  // ---- Despacho: sai da delegacia com o caminho mais curto; na rodovia, entra por um acesso fora da vista
  function despachar(alvo, longe = 120) {
    const N = nv(), querTat = N?.taticas && un.filter(u => ativa(u) && u.tatica).length < N.taticas, naVia = Math.max(Math.abs(alvo.x), Math.abs(alvo.z)) > 300, tipo = u => !ativa(u) && u.v !== J.veic && (querTat ? u.tatica : !u.tatica);
    if (!naVia) for (const serve of [tipo, u => !ativa(u) && u.v !== J.veic && (!u.tatica || querTat)]) for (const [, k] of perto(alvo).slice(0, 3)) {
      let u = un.find(u => serve(u) && u.casa === k && dist(u.v, delegacias[k].vagas[u.vaga]) < 3); if (!u) { const i = vagaLivre(k); u = i >= 0 && !visto(delegacias[k].vagas[i].x, delegacias[k].vagas[i].z) && un.find(u => serve(u) && (u.v.z > 5e3 || !visto(u.v.x, u.v.z))); if (!u) continue; estacionar(u, k, i); }
      if (Math.cos(u.v.a) < .5 && !visto(u.v.x, u.v.z)) estacionar(u, k, u.vaga); if (un.some(o => o !== u && o.estado === 'saindo' && o.casa === k && o.t < .8)) return null; pronta(u); u.estado = 'saindo'; return u; }
    if (!naVia) return null; const u = un.find(u => !ativa(u) && u.tatica === !!querTat) || un.find(u => !ativa(u) && (!u.tatica || querTat)); if (!u) return null;
    const l = rede.nos.filter(n => { const d = dist(n, alvo), dj = dist(n, J); return (!n.via || naVia) && d > longe * .7 && d < longe * (naVia ? 2.4 : 1.7) && dj > 95 && !un.some(o => ativa(o) && dist(o.v, n) < 14) && !frota.lista.some(o => dist(o, n) < 7) && !(dj < 150 && linhaLivre(J.x, J.z, n.x, n.z)); }); if (!l.length) return null; if (c.nivel >= 3 && c.rastro && c.semVer < 14) { const f = prever(6); l.sort((a, b) => dist(a, f) - dist(b, f)); l.length = Math.min(l.length, 4); } const n = l[Math.floor(R() * l.length)], q = rede.campo(rede.noPerto(alvo.x, alvo.z)).prox[n.i], w = rede.nos[q < 0 ? rede.sai[n.i][0][0] : q], a = Math.atan2(w.x - n.x, w.z - n.z), f = n.via ? 2.6 : 3.3;
    frota.por(u.v, n.x - Math.cos(a) * f, n.z + Math.sin(a) * f, a); pronta(u, w.i, n); u.casa = null; return u;
  }
  function pronta(u, no = -1, de = null) { Object.assign(u, { estado: 'indo', entra: 0, sai: null, no, de, viuT: -99, ve: false, susp: 0, preso: 0, re: 0, desvio: 0, t: 0, alvo: null, patrulha: false, noLocal: 0, papel: PAPEIS[un.filter(ativa).length % 6], anda: 0, marco: null, jaDesceu: false, bloqueio: null, volta: false, liberou: undefined, seguiuRumo: false, cansou: 0 }); u.v.ligado = true; frota.trocarPneus(u.v);
  }
  function guardar(u) { for (const p of u.pol) sumir(p); u.pol = []; u.estado = 'livre'; u.v.sirene = false; u.v.ligado = false; u.casa = null; u.entra = 0; frota.por(u.v, 0, 1e4, 0); }
  function sumir(p) { p.livre = true; p.g.visible = false; p.x = p.z = 1e4; p.pose = null; p.chao = 0; p.morto = false; p.vida = 100; p.u = null; p.e = null; p.soltou = false; }

  // ---- Policial a pé
  function descer(u) {
    const v = u.v, vagas = gente.policiais.filter(p => p.livre && p.tatico === u.tatica); if (!vagas.length) vagas.push(...gente.policiais.filter(p => p.livre)); const cos = Math.cos(v.a), sen = Math.sin(v.a); let n = 0;
    for (const q of [1, -1]) { const p = vagas.shift(); if (!p) break; let k = 1.55; const x = () => v.x + cos * q * k + sen * .3, z = () => v.z - sen * q * k + cos * .3; if (gente.ocupado(x(), z(), .15)) k = -1.55 * 1.02; Object.assign(p, { livre: false, u, e: 'procurar', t: 0, x: x(), z: z(), a: v.a, vida: u.tatica ? 160 : 100, morto: false, chao: 0, ve: false, viuT: -99, espera: p.perfil.reage, tiro: 0, avisou: 0, buscaP: null, pose: null }); p.g.visible = true; gente.toca(p, 'parado'); gente.poe(p); u.pol.push(p); n++; }
    if (n) { c.noLocal = true; u.estado = 'a_pe'; u.t = 0; som.porta(); }
  }
  const armadoAgora = () => c.armado > 0 || J.naMao;
  const podeAtirar = p => c.nivel >= 2 && !rendido && (armadoAgora() || c.nivel >= 4 && J.veic && Math.hypot(J.vx, J.vz) > 5 && dist(p, J) < 32 || c.nivel >= 5);
  const passeavel = (x, z) => !gente.ocupado(x, z, .3);
  function policial(p, u, dt) {
    p.t += dt; if (p.morto || p.chao > 0) { p.chao -= dt; gente.animar(p, dt); if (p.chao <= 0) { if (p.morto) { if (dist(p, J) > 45) { u.pol = u.pol.filter(o => o !== p); sumir(p); } else p.chao = 3; } else gente.toca(p, 'parado'); } return; } if (p.tonto > 0) return gente.tontear(p, dt); /* levou um golpe: perde a vez */
    const d = dist(p, J), P = p.perfil; if ((p.olha = (p.olha || 0) - dt) <= 0) { p.olha = .2; olhar(u, p, .2); }
    const v = u.v, dv = dist(p, v); p.pose = null; const ir = (x, z, vel) => gente.mover(p, x, z, vel, dt);
    // sem ocorrência, ou o suspeito foi embora de carro: volta para a viatura
    const fugiu = J.veic && p.ve && d > 24 && Math.hypot(J.vx, J.vz) > 4 || !p.ve && c.rastro && t - p.viuT > 5 && dist(p, c.rastro) > 48 || u.volta; if ((!c.nivel || fugiu) && p.e !== 'voltar' && !u.bloqueio) { p.e = 'voltar'; p.t = 0; }
    if (p.e === 'voltar') { if (c.nivel && p.ve && d < 16 && !J.veic) p.e = 'procurar'; else { if (ir(v.x + Math.cos(v.a) * 1.6, v.z - Math.sin(v.a) * 1.6, c.nivel ? 4.6 : 1.9) < 1 || dv < 1.9 || p.t > 14 && d > 40) { u.pol = u.pol.filter(o => o !== p); sumir(p); if (!u.pol.length) { u.estado = 'indo'; u.no = -1; u.t = 0; u.volta = false; som.porta(); } } gente.animar(p, dt); return; } }
    if (p.depoente) { const q = p.depoente; if (!q.plano || q.plano.tipo !== 'depor' || q.morto) p.depoente = null; else { gente.vira(p, q.x, q.z, dt); gente.toca(p, 'parado'); gente.poe(p); gente.animar(p, dt); return; } }
    if (p.ve && podeAtirar(p)) {
      p.espera -= dt; const fala = P.conversa > 0 && !(p.avisou > P.conversa) && c.armado < 12; if (fala) { if (!p.avisou) falas.dizer(p, p.perfil.nome === 'negociador' ? 'Calma! Larga a arma e vamos conversar!' : 'Larga a arma!'); p.avisou += dt; }
      // proteção: põe a viatura entre ele e o suspeito
      const ax = Math.atan2(v.x - J.x, v.z - J.z), cx = v.x + Math.sin(ax) * 2.6, cz = v.z + Math.cos(ax) * 2.6; if (P.cobre > .4 && dv < 15 && dist(v, J) > 6 && Math.hypot(p.x - cx, p.z - cz) > .8 && passeavel(cx, cz) && !(p.t2 > 4)) { p.t2 = (p.t2 || 0) + dt; ir(cx, cz, 4.4); if (p.espera > 0 || R() > .5) { gente.animar(p, dt); return; } }
      else if (d > P.dist + 3 && !u.bloqueio) ir(J.x, J.z, 4.2); else { gente.vira(p, J.x, J.z, dt, 12); gente.toca(p, 'parado'); gente.poe(p); }
      p.pose = 'arma'; if (p.espera <= 0 && !fala && p.pk > .8 && (p.tiro -= dt) <= 0) { p.tiro = u.tatica ? .28 + R() * .35 : .55 + R() * .6; atirar(p, d, u.tatica); } gente.animar(p, dt); return;
    }
    p.t2 = 0; if (!p.ve) p.espera = Math.max(p.espera, P.reage * .6);
    if (p.ve && !J.veic) { // abordagem ou prisão
      p.pose = c.nivel >= 3 || armadoAgora() ? 'arma' : null; if (c.nivel === 1) { if (ir(J.x, J.z, 2) < 2.2) { gente.vira(p, J.x, J.z, dt); gente.toca(p, 'parado'); gente.poe(p); abordar(p, u, dt); } else if (!p.chamou && d < 14) { p.chamou = true; falas.dizer(p, 'Ei, você! Um minuto, por favor.'); } }
      else { if (!p.chamou && d < 22) { p.chamou = true; falas.dizer(p, ['Parado! Polícia!', 'Mãos pra cima!', 'Não corre!'][Math.floor(R() * 3)]); } if (d > 1.05) ir(J.x, J.z, d < 7 && rendido ? 2.4 : u.tatica ? 5.5 : 5.35); else { gente.vira(p, J.x, J.z, dt); gente.toca(p, 'parado'); gente.poe(p); } if (d < 1.75) preso += dt * (rendido ? 1.6 : Math.hypot(J.vx, J.vz) < 1.5 ? 1 : .45); }
    } else if (p.ve && J.veic) { if (ir(J.x, J.z, 5) < 2.9 && Math.hypot(J.vx, J.vz) < 2) preso += dt * .9; p.pose = c.nivel >= 2 ? 'arma' : null; }
    else if (u.bloqueio) { gente.vira(p, u.bloqueio.vx, u.bloqueio.vz, dt); gente.toca(p, 'parado'); gente.poe(p); p.pose = 'arma'; }
    else procurar(p, u, dt, ir);
    gente.animar(p, dt);
  }
  // Procura: vai ao último lugar conhecido, ouve testemunhas e olha becos em volta
  function procurar(p, u, dt, ir) {
    const L = J.dentro && c.rastro && dist(c.rastro, J.dentro.zona) < 14 ? J.dentro.zona : null; // viram entrar na loja: espera na porta e depois entra
    if (L && c.nivel >= 2) { if (!p.naPorta) { if (ir(L.x + (p.i % 2 ? 1.1 : -.2), L.frente + L.s * 1.3, 4.4) < .7) { p.naPorta = .01; falas.dizer(p, 'Polícia! Sai com as mãos pra cima!', 3); } } else { p.naPorta += dt; if (p.naPorta < (c.nivel >= 4 ? 1.5 : 5)) { gente.vira(p, L.x, L.frente, dt); gente.toca(p, 'parado'); gente.poe(p); p.pose = 'arma'; } else { L.porta.quer = 1; L.porta.segura = relogio.value + 2.5; if (L.porta.ang > .9) ir(L.x, L.frente - L.s * 1.6, 3.6); p.pose = 'arma'; } } return; }
    p.naPorta = 0; if ((c.fase === 'averiguar' || c.fase === 'busca') && !p.ouviu && u.pol[0] === p) { const w = gente.civis.find(q => q.viu && !q.viu.contou && q.x !== undefined && !q.morto && !(q.chao > 0) && dist(q, p) < 16 && !/fugir|brigar|render/.test(q.plano?.tipo) && linhaLivre(p.x, p.z, q.x, q.z)); if (w) { if (ir(w.x, w.z, 2.2) < 1.7) { p.ouviu = p.depoente = w; gente.planejar(w, 'depor', { pol: p }); falas.dizer(p, ['O que você viu?', 'Você viu quem foi?', 'Consegue descrever a pessoa?'][p.i % 3]); } return; } }
    const base = u.alvoPe || c.rastro || u.v; if (!p.buscaP || dist(p, p.buscaP) < 1.2 || (p.bt -= dt) <= 0) { const primeiro = !p.buscaP; p.bt = 7; p.buscaP = null; for (let k = 0; k < 8 && !p.buscaP; k++) { const a = R() * 6.3, r = primeiro ? 1 + k : 5 + R() * 16, x = base.x + Math.sin(a) * r, z = base.z + Math.cos(a) * r; if (passeavel(x, z)) p.buscaP = { x, z }; } p.pausa = primeiro ? 0 : .8 + R(); }
    if (p.pausa > 0) { p.pausa -= dt; p.a += Math.sin(t * 1.7 + p.i) * dt * 1.6; gente.toca(p, 'parado'); gente.poe(p); } else if (p.buscaP) ir(p.buscaP.x, p.buscaP.z, c.nivel >= 2 ? 3.4 : 1.7); if (u.t > 24 && c.nivel >= 2) u.volta = true;
  }
  // Nível 1: conversa. Se combina com a descrição ou está armado, complica; se não, libera.
  function abordar(p, u, dt) {
    u.abordo = (u.abordo || 0) + dt; if (!u.falou) { u.falou = true; falas.dizer(p, 'Boa tarde. Só uma verificação.', 3); avisar('Fique parado para a abordagem'); } const desc = descrever(); if (u.abordo < 3) return; const m = c.reconhece(desc, 3); u.abordo = 0; u.falou = false;
    if (desc.arma || m >= .5) { falas.dizer(p, desc.arma ? 'Arma! Mãos pra cima!' : 'É você mesmo. Mãos pra cima!'); const o = c.registrar({ crime: 'arma_exposta', x: J.x, z: J.z }); c.relatar(o, observar(desc, 3, 1, 1, () => 0), 'policial'); c.pontos = Math.max(c.pontos, 3); c.nivel = Math.max(2, c.nivel); c.avistar(J, desc, 'policial', 3); } else { falas.dizer(p, 'Tudo certo. Pode ir, e juízo.', 3); u.liberou = c.t; c.encerrar('Você foi liberado com uma advertência'); }
  }
  function atirar(p, d, tatica) {
    const vj = Math.hypot(J.vx, J.vz), ch = p.perfil.mira * (tatica ? 1.15 : 1) * Math.max(.08, 1.15 - d / 42) * (vj > 4 ? .55 : 1) * (J.veic ? .45 : 1), acerta = R() < ch, e = acerta ? .15 : 1.3; som.tiro('pistola', Math.max(.12, .8 - d / 70)); const passou = tracar(p.x + Math.sin(p.a) * .7, 1.45, p.z + Math.cos(p.a) * .7, J.x + (R() - .5) * e, J.y + (J.peito || 1.4) - .3 + (R() - .3) * e, J.z + (R() - .5) * e); if (acerta && (passou || J.veic)) ferir(tatica ? 9 : 7, p); eventos.emitir({ tipo: 'tiro', x: p.x, z: p.z, som: 70, visao: 40, perigo: .8, grave: .5, autor: p, armado: true });
  }

  // ---- O que a unidade enxerga. Reconhece aos poucos, pela ficha que existe hoje.
  function olhar(u, de, passo) {
    const p = de.cop ? de : null, o = p || { x: de.x, z: de.z, a: de.a }, d = dist(o, J), sala = J.dentro && !(p && lojas.dentroDe(p.x, p.z)?.zona === J.dentro.zona) && J.dentro.zona.porta.ang < .6; const ve = !sala && enxerga(o, J.x, J.z, (p ? 50 : 62) * (J.visivel ?? 1), p ? 1.35 : 2.2, J.y + (J.peito || 1.4)), quem = p || u; quem.ve = false; if (!ve) return;
    const desc = descrever(), segue = t - quem.viuT < 1.3 || c.visto && t - u.viuT < 1.3, m = segue && c.nivel ? 1 : c.reconhece(desc, d);
    if (c.nivel) { if (m >= .5) { quem.ve = u.ve = true; quem.viuT = u.viuT = t; if (c.nivel > 1 || c.fase === 'averiguar') c.avistar(J, desc, 'policial', d); } else if (m >= .2 && d < 45) u.desconfia = { x: J.x, z: J.z, t }; else if (c.nivel === 1 && p && d < 16 && c.quente(J.x, J.z) && !J.veic && !(c.t - (u.liberou ?? -99) < 60)) { quem.ve = true; quem.viuT = t; } if (J.naMao && d < 35 && c.nivel === 1) flagrante('arma_exposta', d); }
    else if (J.veic && d < 45 && Math.hypot(J.vx, J.vz) > 31 && Math.max(Math.abs(J.x), Math.abs(J.z)) < 285) { u.susp += passo; if (u.susp > .7) { u.susp = 0; flagrante('direcao', d); } }
    else if (J.naMao && !J.veic && d < 35) { u.susp += passo; if (u.susp > .6) { u.susp = 0; flagrante('arma_exposta', d); } }
    else if (J.mascara && !J.veic && d < 16) { u.susp += passo; if (u.susp > 2.2) { u.susp = 0; c.suspeitar(J.x, J.z); avisar('A polícia estranhou a máscara'); } }
    else if (m >= .5) { u.susp += passo * m; if (u.susp > .9) { u.susp = 0; c.reabrir(); c.avistar(J, desc, 'policial', d); quem.ve = true; quem.viuT = u.viuT = t; } }
    else if (m >= .2 && c.quente(J.x, J.z) && d < 28 && !(c.t - (u.liberou ?? -99) < 90)) { u.susp += passo * .5; if (u.susp > 1.2) { u.susp = 0; c.suspeitar(J.x, J.z); avisar('A polícia quer falar com você'); } } else u.susp = Math.max(0, u.susp - passo * .3);
  }
  // Carro procurado, parado e vazio, à vista de uma unidade: a investigação troca o carro pela descrição da pessoa
  let cheT = 0; function checarCarro(dt) { if (!c.nivel || (cheT -= dt) > 0) return; cheT = .5; const f = c.sabe('veiculo'); if (!f) return; for (const v of frota.lista) { if (v === J.veic || v.guiado || v.rota || Math.abs(v.vel || 0) > 1 || (f.valor.id ? v.id !== f.valor.id : v.tipo !== f.valor.tipo || v.corNome !== f.valor.cor)) continue; for (const u of un) if (ativa(u)) for (const o of [u.v, ...u.pol]) if (dist(o, v) < 28 && linhaLivre(o.x, o.z, v.x, v.z)) { c.acharCarro(v); return; } } }
  function flagrante(crime, d) { const o = c.registrar({ crime, x: J.x, z: J.z }); c.relatar(o, observar(descrever(), d * .6, 1, 1, () => 0), 'policial'); c.avistar(J, descrever(), 'policial', d); }
  eventos.ouvir('*', e => { // crime na frente da polícia, ou tiro ouvido por ela
    if (!J || !e.crime || !e.oc || e.crime === 'resistencia') return; for (const u of un) if (ativa(u)) for (const o of [u.v, ...u.pol]) { const d = Math.hypot(o.x - e.x, o.z - e.z), q = o.cop ? o : { x: o.x, z: o.z, a: o.a }; if (d > 130 || o.morto) continue; if (d < 60 && enxerga(q, J.x, J.z, 60, 2.4) && !(J.dentro && J.dentro.zona.porta.ang < .6)) { const dj = dist(q, J); c.relatar(e.oc, observar(descrever(), dj * .6, 1, 1, () => 0), 'policial'); c.avistar(J, descrever(), 'policial', dj); u.viuT = t; return; } if (e.som && d < e.som * 1.2) { c.relatar(e.oc, {}, 'policial'); return; } }
  });

  // ---- Estratégia: cada nível muda o jeito de agir, não só a quantidade
  function prever(seg) { const r = c.rastro, v = Math.hypot(r.vx, r.vz); if (v < 3) return { x: r.x, z: r.z }; const passou = Math.min(12, c.t - r.t); return rede.naRua(r.x + r.vx * (seg + passou), r.z + r.vz * (seg + passou)); }
  function alvoDe(u, i) {
    const r = c.rastro, N = nv(); if (!r) return u.alvo; if (c.fase === 'averiguar') return rede.naRua(r.x, r.z);
    if (c.visto || c.semVer < 3) { if (u.papel === 'interceptar' && N.antecipa && Math.hypot(r.vx, r.vz) > 6) return prever(5); if (u.papel === 'cercar' && N.cerco) { const a = i * 2.1 + .6, q = 52; return rede.naRua(r.x + r.vx * 3 + Math.sin(a) * q, r.z + r.vz * 3 + Math.cos(a) * q); } return c.visto ? { x: r.x, z: r.z } : prever(1.5); }
    if (u.desconfia && t - u.desconfia.t < 6) return u.desconfia; if (!u.alvo || dist(u.v, u.alvo) < 14 || (u.alvoT -= .3) <= 0) { u.alvoT = 22; u.alvo = pontoDeBusca(u, i, N); } return u.alvo;
  }
  function pontoDeBusca(u, i, N) {
    const r = c.rastro, raio = Math.max(40, c.buscaRaio); if (N.varre) { // varredura: ruas do raio que ninguém olhou há mais tempo, e locais ligados aos crimes
      const pontos = rede.nos.filter(n => dist(n, r) < raio && !un.some(o => o !== u && ativa(o) && o.alvo && dist(o.alvo, n) < 40)); pontos.sort((a, b) => (a.olhado || 0) - (b.olhado || 0) || dist(a, u.v) - dist(b, u.v)); const q = i % 3 === 2 && c.ocorrencias.filter(o => o.conhecida).slice(-4)[Math.floor(R() * 4)]; const n = q || pontos[0]; if (n) { n.olhado = t; return rede.naRua(n.x, n.z); } }
    if (r.rumo !== undefined && !u.seguiuRumo) { u.seguiuRumo = true; return rede.naRua(r.x + Math.sin(r.rumo) * 60, r.z + Math.cos(r.rumo) * 60); } const a = R() * 6.3, q = raio * (.3 + R() * .7); return rede.naRua(r.x + r.vx * 2 + Math.sin(a) * q, r.z + r.vz * 2 + Math.cos(a) * q);
  }
  // Bloqueio: duas viaturas atravessadas na rua à frente, fora da vista. No nível 6, com tira de espinhos.
  function bloquear() {
    const v = Math.hypot(J.vx, J.vz); if (!J.veic || v < 9 || !c.visto) return; const via = Math.max(Math.abs(J.x), Math.abs(J.z)) > 300; let x, z, a, pos; const L = 115 + v * 1.4;
    if (via) { const s = frota.posVia(J.x, J.z), e0 = eixo(s), sg = Math.sign(J.vx * Math.sin(e0.a) + J.vz * Math.cos(e0.a)) || 1, e = eixo(s + sg * (L + 60)), lado = (J.x - e0.x) * e0.nx + (J.z - e0.z) * e0.nz > 0 ? 1 : -1; a = e.a + (sg < 0 ? Math.PI : 0); pos = [4.6, 9.8].map(d => [e.x + e.nx * d * lado, e.z + e.nz * d * lado]); x = e.x + e.nx * 7 * lado; z = e.z + e.nz * 7 * lado; }
    else { const nx = Math.abs(J.vx) > Math.abs(J.vz), q = rede.naRua(J.x, J.z); if (nx ? q.a === 0 : q.a !== 0) return; a = nx ? (J.vx > 0 ? Math.PI / 2 : -Math.PI / 2) : J.vz > 0 ? 0 : Math.PI; const m = v => (Math.round(v / 62)) * 62; x = nx ? m(J.x + Math.sign(J.vx) * L) : q.x; z = nx ? q.z : m(J.z + Math.sign(J.vz) * L); if (Math.max(Math.abs(x), Math.abs(z)) > 262) return; pos = [-3.1, 3.1].map(d => [x + Math.cos(a) * d, z - Math.sin(a) * d]); }
    if (Math.hypot(x - J.x, z - J.z) < 85 || !via && perto({ x, z })[0][0] / 26 + 2 > emBloqueio) return; /* só onde daria tempo de chegar saindo da delegacia */ const us = un.filter(u => !u.bloqueio && u.papel !== 'perseguir' && (u.estado === 'livre' || !u.pol.length && dist(u.v, J) > 55 && !linhaLivre(J.x, J.z, u.v.x, u.v.z))).slice(0, 2); if (us.length < 2 || pos.some(([px, pz]) => frota.lista.some(o => Math.hypot(o.x - px, o.z - pz) < 6))) return;
    us.forEach((u, i) => { if (ativa(u)) guardar(u); frota.por(u.v, pos[i][0], pos[i][1], a + Math.PI / 2 + (i ? .25 : -.25)); Object.assign(u, { estado: 'parado', no: -1, t: 0, viuT: -99, alvo: null }); u.v.ligado = u.v.sirene = true; u.bloqueio = { ate: t + 45, x, z, vx: x - Math.sin(a) * 40, vz: z - Math.cos(a) * 40 }; descer(u); for (const p of u.pol) { p.x = x + Math.sin(a) * 3.2 + Math.cos(a) * (i ? 2 : -2) + (R() - .5); p.z = z + Math.cos(a) * 3.2 - Math.sin(a) * (i ? 2 : -2) + (R() - .5); p.a = a + Math.PI; gente.poe(p); } u.estado = 'bloqueio'; });
    if (nv().espinhos) { const m = new THREE.Matrix4().makeRotationY(a).scale(new THREE.Vector3(12, 1, 1)); m.setPosition(x - Math.sin(a) * 9, .04, z - Math.cos(a) * 9); espinho.setMatrixAt(0, m); espinho.count = 1; espinho.instanceMatrix.needsUpdate = true; tiras = [{ x: x - Math.sin(a) * 9, z: z - Math.cos(a) * 9, a, ate: t + 45 }]; } api.bloqueios++; avisar('Bloqueio policial à frente');
  }

  function unidade(u, i, dt) {
    const v = u.v, N = nv(), dj = dist(v, J); u.t += dt; if ((u.pensa -= dt) <= 0) { u.pensa = .25; if (u.estado !== 'a_pe' || !u.pol.length) olhar(u, v, .25); if (N) u.meta = alvoDe(u, i); }
    v.sirene = !!N && c.nivel >= 2; for (const p of [...u.pol]) policial(p, u, dt);
    if (u.bloqueio) { if (t > u.bloqueio.ate || !N || dj > 260) { u.bloqueio = null; u.volta = true; u.estado = 'a_pe'; } return; }
    if (u.estado === 'saindo') return sair(u, dt);
    if (u.estado === 'a_pe') { parar(u, dt); if (!u.pol.length) { u.estado = 'indo'; u.no = -1; } u.v.solto = false; return; }
    if (!N) { // sem ocorrência: ronda perto das regiões quentes, ou vai embora
      if (u.patrulha) { if (!u.alvo || dist(v, u.alvo) < 20 || u.t > 40) { u.t = 0; const q = c.quentes()[0], b = q && dist(q, J) < 260 ? q : J, a = R() * 6.3, r = 40 + R() * 80; u.alvo = rede.naRua(b.x + Math.sin(a) * r, b.z + Math.cos(a) * r); } dirigir(u, u.alvo, 9.5, dt); if (dj > 230) guardar(u); return; }
      if (dj > 120 && !linhaLivre(J.x, J.z, v.x, v.z) || dj > 230) return guardar(u); return voltar(u, dt);
    }
    if (u.casa !== null) { u.casa = null; u.entra = 0; u.no = -1; } u.patrulha = false; const ve = t - u.viuT < 1, vj = Math.hypot(J.vx, J.vz); if (dj > 330 && !u.bloqueio && c.nivel >= 2) return guardar(u); // outra unidade mais perto assume
    if (ve && dj < 46) { // vendo o suspeito
      if (!J.veic) { if (dj < 13 || dj < 24 && vj < 2) { if (parar(u, dt)) descer(u); return; } return dirigir(u, J, Math.min(N.vmax, 6 + dj * .55), dt, true); }
      if (vj < 2.5 && dj < 13) { if (parar(u, dt)) descer(u); return; } const agr = c.nivel >= 3, lado = u.papel === 'perseguir' ? 0 : i % 2 ? 2.6 : -2.6, f = agr ? .35 : -.25, cx = J.x + J.vx * f + Math.cos(J.a) * lado, cz = J.z + J.vz * f - Math.sin(J.a) * lado, max = agr ? N.vmax : Math.min(N.vmax, vj + Math.max(-3, (dj - 9) * .7)); return dirigir(u, { x: cx, z: cz }, max, dt, true);
    }
    // travou no trânsito: fora da vista, outra unidade assume; à vista, dá ré e tenta por outra rua
    if ((u.anda = (u.anda || 0) + dt) > 6) { const p = u.marco; u.anda = 0; u.marco = { x: v.x, z: v.z }; if (p && dist(v, p) < 9 && u.meta && dist(v, u.meta) > 25) { u.marco = null; if (dj > 60 && !linhaLivre(J.x, J.z, v.x, v.z)) { guardar(u); chama = Math.min(chama, 1); return; } u.re = 2; u.no = -1; } }
    const m = u.meta || c.rastro; if (!m) return parar(u, dt); const dm = dist(v, m), chegou = dm < (c.fase === 'averiguar' ? 12 : 10); if (chegou && !J.veic | c.fase === 'averiguar' && chegou) { // chegou no local: desce e procura a pé
      if (c.fase === 'averiguar' || c.semVer > 1 && dist(v, c.rastro) < 34 && !u.jaDesceu) { u.jaDesceu = true; u.alvoPe = { x: c.rastro.x, z: c.rastro.z }; if (parar(u, dt)) descer(u); return; } } if (dm > 60) u.jaDesceu = false; dirigir(u, m, c.fase === 'averiguar' ? N.vmax : c.visto ? N.vmax : Math.min(N.vmax, dist(v, c.rastro) > c.buscaRaio + 30 ? N.vmax : 15), dt);
  }

  const api = { unidades: un, rede, bloqueios: 0, flagrante, despachar: (a, l) => { J ??= a; return despachar(a, l); }, guardar, descer, olhar, preso: () => preso, render() { rendido = true; }, rendido: () => rendido,
    // o jogador levou a viatura: a unidade ganha outra depois
    perder(v) { const u = un.find(u => u.v === v); if (!u) return; v.guiado = false; v.sirene = false; v.ligado = true; const n = frota.criarViatura(u.tatica); for (const p of u.pol) p.u = u; u.v = n; u.casa = null; u.estado = u.pol.length ? 'a_pe' : 'livre'; },
    recolher() { for (const u of un) if (ativa(u)) { u.bloqueio = null; guardar(u); } tiras = []; espinho.count = 0; rendido = false; preso = 0; },
    atualizar(dt, j) {
      J = j; t += dt; if (rendido && (Math.hypot(J.vx, J.vz) > 3 || J.naMao || !c.nivel)) rendido = false; const antes = preso; const ativas = un.filter(ativa), N = nv(); for (const z of c.zonas.values()) z.unidades = 0; for (const u of ativas) c.zona(u.v.x, u.v.z).unidades++;
      if (N && !antesN) chama = Math.min(chama, .8); antesN = !!N; // aviso no rádio
      if ((chama -= dt) <= 0) { if (N && c.rastro) { chama = c.nivel === 1 ? 5 : Math.max(1.4, 3 - c.nivel * .3); if (ativas.filter(u => !u.bloqueio).length < Math.min(N0, N.viaturas)) despachar(c.rastro, c.nivel >= 3 ? 125 : 150); } else { chama = 9; const quente = c.quente(J.x, J.z), max = quente ? 2 : 1; if (ativas.filter(u => u.patrulha).length < max && ativas.length < max) { const u = despachar({ x: J.x, z: J.z }, 130); if (u) u.patrulha = true; } } }
      arrumar(dt); emBloqueio = N?.bloqueio ? emBloqueio + dt : 0; if (N?.bloqueio && (bloqueioT -= dt) <= 0) { const q = api.bloqueios; bloquear(); bloqueioT = api.bloqueios > q ? 24 - c.nivel * 2 : 1.2; }
      un.forEach((u, i) => { if (ativa(u)) unidade(u, i, dt); }); for (const q of tiras) { if (t > q.ate) { espinho.count = 0; tiras = []; break; } if (J.veic && !J.veic.furado) { const dx = J.x - q.x, dz = J.z - q.z; if (Math.abs(dx * Math.sin(q.a) + dz * Math.cos(q.a)) < 2 && Math.abs(dx * Math.cos(q.a) - dz * Math.sin(q.a)) < 6.6) { for (let i = 0; i < J.veic.pneus.length; i++) frota.furar(J.veic, i); som.batida(6); avisar('Pneus furados! Conserte em um posto'); } } }
      checarCarro(dt);
      // imagens das câmeras: só quando alguém da polícia vai atrás
      for (const o of c.ocorrencias) if (o.conhecida && !o.local && o.gravacoes.some(g => !g.usada)) { const la = ativas.some(u => u.pol.some(p => dist(p, o) < 30)); o.pericia = (o.pericia || 0) + dt * (la ? 1 : c.nivel >= 2 ? .3 : 0); if (o.pericia > 6) { o.local = true; cameras.recolher(o); } }
      if (preso === antes) preso = Math.max(0, preso - dt * .6); if (preso > 1.1 && c.nivel >= 2) { preso = 0; prender(rendido); } let s = 0; for (const u of un) if (u.v.sirene) s = Math.max(s, .11 / (1 + (dist(u.v, J) / 28) ** 2)); som.sirene(s < .002 ? 0 : s);
    } };
  return api;
}
