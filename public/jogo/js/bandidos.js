// Assaltos que acontecem na cidade sem depender do jogador: a pessoa na rua, a loja, o motorista e, às vezes, o próprio jogador.
import { linhaLivre } from './sentidos.js';

export function criarBandidos({ gente, frota, zonas, eventos, som, vida, avisar, crimeNpc }) {
  const R = Math.random, um = l => l[Math.floor(R() * l.length)], o = { cena: null, feitos: 0, proximo: 25, tipoForcado: null }; let J = null;
  const vivo = p => p && !p.morto && !(p.chao > 0) && p.x !== undefined, D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const livres = () => gente.civis.filter(p => vivo(p) && !p.plano && !p.pend && p.x < 5e3);
  const guia = (p, f) => { gente.planejar(p, 'cena', { f }); };
  const parado = (p, alvo, pose, dt) => { gente.toca(p, 'parado'); gente.vira(p, alvo.x, alvo.z, dt); gente.poe(p); p.pose = pose; };
  function comecar() {
    const l = livres(), nas = l.filter(p => { const d = D(p, J); return d > 12 && d < 55; }); if (nas.length < 2) return false; let tipo = o.tipoForcado || (R() < .45 ? 'pessoa' : R() < .4 ? 'loja' : R() < .5 ? 'carro' : 'jogador'); let ladrao = null, c = null;
    if (tipo === 'jogador' && (J.veic || J.naMao || J.dentro)) tipo = 'pessoa';
    if (tipo === 'pessoa') { let m = 40; for (const a of nas) for (const b of nas) if (a !== b && D(a, b) < m && b.per.agressividade > .35) { m = D(a, b); c = { v: a }; ladrao = b; } }
    else if (tipo === 'loja') { const z = zonas.filter(z => z.porta && Math.hypot(z.x - J.x, z.z - J.z) > 14 && Math.hypot(z.x - J.x, z.z - J.z) < 60 && linhaLivre(z.x, z.z, J.x, J.z))[0]; if (z) { ladrao = nas.sort((a, b) => b.per.agressividade - a.per.agressividade)[0]; Object.assign(ladrao, { x: z.x, z: z.z, a: z.s > 0 ? 0 : Math.PI }); c = { z }; } else tipo = 'pessoa'; }
    else if (tipo === 'carro') { const v = frota.transito.filter(v => !v.rota.via && Math.hypot(v.x - J.x, v.z - J.z) < 60 && Math.hypot(v.x - J.x, v.z - J.z) > 10)[0]; if (v) { ladrao = nas.sort((a, b) => D(a, v) - D(b, v))[0]; if (D(ladrao, v) < 28) c = { carro: v }; } }
    else { ladrao = nas.sort((a, b) => !!b.armaDe - !!a.armaDe || D(a, J) - D(b, J))[0]; c = {}; }
    if (!c || !ladrao) return false; o.cena = { tipo, ladrao, t: 0, fase: 'chega', din: Math.round(30 + R() * 120), ...c }; ladrao.ladrao = ladrao.temArma = true; const s = o.cena; guia(ladrao, (p, dt) => agirLadrao(s, p, dt)); return true;
  }
  const fugir = (s, x, z) => { s.fase = 'foge'; s.t = 0; s.ladrao.pose = null; gente.planejar(s.ladrao, 'fugir', { x, z, dura: 16 }); };
  function alerta(s, x, z, vitima) { eventos.emitir({ tipo: 'assalto_npc', x, z, som: 30, visao: 40, perigo: .6, grave: .3, autor: s.ladrao, vitima, armado: true }); crimeNpc?.(x, z); }
  function agirLadrao(s, p, dt) {
    s.t += dt;
    if (s.tipo === 'pessoa') {
      const v = s.v; if (!vivo(v) || s.t > 24) return fim(s); const d = D(p, v);
      if (s.fase === 'chega') { p.pose = null; if (gente.mover(p, v.x, v.z, d > 9 ? 2.2 : 3.4, dt) < 1.7) { s.fase = 'ameaca'; s.t = 0; gente.falar(p, um(['Perdeu, perdeu!', 'Passa o celular!', 'É um assalto!'])); guia(v, (q, dt) => parado(q, p, 'maos', dt)); } return; }
      parado(p, v, 'arma', dt); if (s.t > 1.4 && !s.falou) { s.falou = true; gente.falar(v, um(['Calma, pode levar!', 'Não me machuca!', 'Leva, leva tudo!'])); } if (s.t > 3.6) { alerta(s, p.x, p.z, v); gente.planejar(v, 'gritar', { x: p.x, z: p.z }); gente.falar(v, 'Pega ladrão!'); fugir(s, v.x, v.z); }
    } else if (s.tipo === 'loja') { const z = s.z; if (s.fase === 'chega') { s.fase = 'sai'; z.porta.quer = 1; som.porta(); gente.falar(p, um(['Bora, bora!', 'Ninguém se mexe!'])); } parado(p, { x: z.x, z: z.frente }, 'arma', dt); if (s.t > 1.7) { if (Math.hypot(J.x - p.x, J.z - p.z) < 60) som.alarme(); s.din = Math.round(120 + R() * 220); alerta(s, p.x, p.z, null); z.porta.quer = 0; fugir(s, z.x, z.frente); } }
    else if (s.tipo === 'carro') {
      const v = s.carro; if (!v.rota || s.t > 18) { if (v.rota) v.rota.preso = false; return fim(s); } v.rota.preso = true; const px = v.x + Math.cos(v.a) * 1.6, pz = v.z - Math.sin(v.a) * 1.6;
      if (s.fase === 'chega') { p.pose = null; if (gente.mover(p, px, pz, 4, dt) < .7) { s.fase = 'ameaca'; s.t = 0; gente.falar(p, um(['Desce do carro!', 'Perdeu, desce!'])); } return; }
      parado(p, v, 'arma', dt); if (s.t > 1.8) { const r = v.rota; r.preso = false; r.susto = 30; const dono = gente.expulsar(px + Math.cos(v.a) * .8, pz - Math.sin(v.a) * .8, v.a + Math.PI, p); if (dono) dono.viu = null; alerta(s, p.x, p.z, dono); som.partida(); p.plano = null; p.x = 5e3; p.g.visible = false; v.roubado = true; fim(s); }
    } else { // o alvo é o jogador
      const d = D(p, J); if (J.veic || J.dentro || d > 45 || s.t > 26) return fim(s); if (J.naMao) { gente.falar(p, um(['Opa, foi mal!', 'Tá armado! Corre!'])); return fugir(s, J.x, J.z); }
      if (s.fase === 'chega') { p.pose = null; if (gente.mover(p, J.x, J.z, d > 8 ? 2.4 : 3.8, dt) < 1.9) { s.fase = 'ameaca'; s.t = 0; gente.falar(p, 'Perdeu! Passa o dinheiro!'); avisar('Assalto! Saque a arma, dê um soco ou corra'); } return; }
      if (d > 6) return fugir(s, J.x, J.z); if (d > 2.2) gente.mover(p, J.x, J.z, 3.8, dt); else parado(p, J, 'arma', dt); if (s.t > 4.5) { s.din = Math.floor(Math.min(vida.din, 30 + vida.din * .12)); vida.din -= s.din; avisar(`Levaram R$ ${s.din}. Alcance o ladrão para recuperar`); fugir(s, J.x, J.z); }
    }
  }
  function fim(s) { const p = s.ladrao; p.ladrao = false; p.pose = null; if (s.carro?.rota) s.carro.rota.preso = false; if (p.plano?.tipo === 'cena') gente.planejar(p, 'fugir', { x: p.x + 1, z: p.z, dura: 3 }); if (s.v?.plano?.tipo === 'cena') gente.planejar(s.v, 'fugir', { x: p.x, z: p.z, dura: 4 }); if (o.cena === s) o.cena = null; o.proximo = 40 + R() * 60; o.feitos++; }
  o.atualizar = (dt, j, calmo) => {
    J = j; const s = o.cena; if (!s) { if ((o.proximo -= dt) <= 0) o.proximo = calmo && comecar() ? 0 : 5; return; } const p = s.ladrao;
    // derrubou o ladrão: o dinheiro fica com quem ajudou
    if (p.morto || p.chao > 0) { if (s.fase === 'foge' || s.fase === 'ameaca') { if (Math.hypot(p.x - J.x, p.z - J.z) < 60 && !s.pago) { s.pago = true; vida.din += s.din; avisar(`Você parou o ladrão: +R$ ${s.din}`); if (vivo(s.v)) { gente.lembrar(s.v, 'ajudou', .5); gente.falar(s.v, 'Obrigado! Você me salvou!'); } } } return fim(s); }
    if (s.fase === 'foge') { s.t += dt; if (s.t > 16 || p.plano?.tipo !== 'fugir') fim(s); } else if (p.plano?.tipo !== 'cena') fim(s);
  };
  return o;
}
