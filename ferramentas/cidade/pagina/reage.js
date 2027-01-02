// Como cada pessoa percebe, decide e responde: vê carro vindo, arma na mão, batida e briga; responde cumprimento e provocação conforme o jeito dela.
import * as THREE from 'three';
const V = THREE.Vector3, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), sorte = (a, b) => a + Math.random() * (b - a), um = l => l[Math.random() * l.length | 0], hyp = Math.hypot;
// quanta gente tem na rua em cada hora do dia
export const movimento = h => h < 5 ? .3 : h < 7 ? .6 : h < 21 ? 1 : h < 23 ? .7 : .45;
export const pressa = (h, chuva) => chuva > .3 ? .85 : h > 6 && h < 8.6 || h > 17 && h < 19 ? .6 : .46;
// levanta o braço direito por cima da animação: 'oi' acena, 'xinga' aponta e cobra
const A = new V(), T = new V(), B = new V(), N = new V(), Qh = new THREE.Quaternion(), Qg = new THREE.Quaternion();
export function gesto(corpo, a, g, dt) {
  g.t += dt; const w = Math.min(1, g.t / .18, (g.fim - g.t) / .28); if (w <= 0) return g.t < g.fim; const o = corpo.o, dx = -Math.cos(a), dz = Math.sin(a), fx = Math.sin(a), fz = Math.cos(a);
  o.RightArm.getWorldPosition(A); o.RightHand.getWorldPosition(B); if (g.k === 'oi') { const s = Math.sin(g.t * 13) * .09; T.set(A.x + dx * (.2 + s) + fx * .16, A.y + .36, A.z + dz * (.2 + s) + fz * .16); } else { const s = .4 + Math.abs(Math.sin(g.t * 7)) * .1; T.set(A.x + fx * s - dx * .06, A.y + .04 + Math.sin(g.t * 14) * .03, A.z + fz * s - dz * .06); }
  T.lerpVectors(B, T, w); N.set(fx, 0, fz); corpo.alcanca(o.RightArm, o.RightForeArm, o.RightHand, T, 1, g.k === 'oi' ? N : new V(dx, 0, dz)); o.RightHand.getWorldQuaternion(Qh); B.set(0, 1, 0).applyQuaternion(Qh); A.set(g.k === 'oi' ? dx * (.15 + Math.sin(g.t * 13) * .25) : fx, g.k === 'oi' ? 1 : .25, g.k === 'oi' ? dz * (.15 + Math.sin(g.t * 13) * .25) : fz).normalize(); A.lerpVectors(B, A, w).normalize(); corpo.giraMundo(o.RightHand, Qg.setFromUnitVectors(B, A)); return g.t < g.fim;
}
export function criarReacoes({ povo, J, corpo, jogo, policia, mundo, carro, som, C }) {
  const eu = { alvo: null, vontade, enfrenta, evento, cumprimenta, provoca, nasce, passo, percebe, recupera, sJ: null }, gestos = new Map();
  // o jogador também pode levar soco
  const sJ = eu.sJ = { dono: J, x: 0, z: 0, caido: false, leva(dx, dz, f) { if (J.noCarro) return; jogo.ferido(3.5 + f * 2.6); if (f > 3) J.tomba(dx, dz); else if (f > 1.5 || Math.random() < .4) J.apanhar('apanha'); som(f, true); } }; mundo.gente.push(sJ);
  function nasce(p) { const r = Math.random(); p.jeito = r < .3 ? 'brabo' : r < .72 ? 'calmo' : 'medroso'; p.raiva = 0; p.oi = -99; p.viu = p.esq = null; p.lembra = false; if (!p.J.aoGolpe) p.J.aoGolpe = (g, s) => { if (!s) som(0, true); }; }
  const dist = g => hyp(g.J.p.x - J.p.x, g.J.p.z - J.p.z), larga = g => { const K = g.J; if (K.dancando) K.pararDanca(); if (K.leva) K.leva.sai = true; g.par = null; }, faz = (g, k, fim = 1.5) => gestos.set(g, { k, t: 0, fim });
  const responde = (g, t, s = 2.6) => { larga(g); g.est = 'responde'; g.t = s; povo.fala(g, t, 1); }, briga = g => { larga(g); g.est = 'briga'; g.t = 26; g.bt = sorte(.5, 1); eu.evento(g.J.p.x, g.J.p.z, 'briga', g); };
  // apanhou ou se assustou: quem é brabo e vê você de mão vazia encara
  function enfrenta(g, certo) { if (!g.vivo || g.lei || g.guarda || !g.jeito || J.arma !== 'nada' || J.noCarro || g.vida < 24) return false; if (g.est === 'briga') return true; if (g.est === 'dono') { g.est = 'anda'; } if (!certo || dist(g) > 3.5 || g.jeito === 'medroso' || g.jeito === 'calmo' && Math.random() < .35) return false; briga(g); povo.fala(g, um(['Agora você vai ver!', 'Vai apanhar!', 'Vem pra cima!']), 1); return true; }
  function cumprimenta() { const g = eu.alvo; if (!g || J.ac) return; faz('eu', 'oi'); const novo = J.tempo - g.oi > 40; g.oi = J.tempo; if (g.est === 'cobra') { responde(g, 'Deixa pra lá, só foi um susto.'); povo.vida?.muda(g, 1); return; }
    if (g.est === 'briga') { if (g.raiva < 2 && g.vida > 80) { responde(g, 'Tá bom, deixa pra lá.'); g.raiva = 0; } else povo.fala(g, 'Desculpa não resolve.', 1); return; }
    if (J.arma !== 'nada') return responde(g, um(['Opa... calma aí', 'Pra que isso?'])); if (g.lembra || policia.nivel) { responde(g, um(['Lembro de você, hein.', 'Não quero papo com você.'])); return; } if (g.raiva) { g.raiva = 0; return responde(g, um(['Hum. Oi.', 'Tá bom, deixa pra lá.', 'Desculpa pelo quê?'])); }
    if (povo.vida && g.morador) { const q = povo.vida.conversa(g, novo); responde(g, q.t, q.s); if (q.aceno) setTimeout(() => { if (g.est === 'responde') faz(g, 'oi', 1.6); }, 350); return; }
    if (!novo) return responde(g, um(['Você de novo?', 'Precisa de alguma coisa?', 'Posso ajudar?'])); if (g.jeito === 'brabo') return responde(g, um(['Hum. Oi.', 'Oi.', 'Perdeu alguma coisa aqui?'])); responde(g, um(['E aí, beleza?', 'Fala, meu amigo!', 'Opa, bom te ver!', 'E aí! Tudo certo?', 'Oi.']), 3.2); setTimeout(() => { if (g.est === 'responde') faz(g, 'oi', 1.6); }, 350); }
  eu.gesto = faz; eu.briga = briga;
  function provoca() { const g = eu.alvo; if (!g || J.ac) return; faz('eu', 'xinga', 1.3); if (g.est === 'briga') return; g.raiva++; const n = g.raiva + (J.arma !== 'nada' ? 5 : 0); g.lembra = true; povo.vida?.muda(g, -.8); povo.vida?.fama(-.6);
    if (n > 5) return g.assusta(true); if (g.jeito === 'medroso') { if (n > 1) return g.assusta(true); responde(g, um(['Eu não quero confusão!', 'Me deixa em paz!']), 1.6); g.corre = 6; return; }
    if (g.jeito === 'brabo') { responde(g, um(['Tá me chamando de quê?', 'Ei, qual é a sua?', 'Agora chega!']), 1.3); faz(g, 'xinga', 1.3); g.vai = true; return; }
    if (n === 1) { responde(g, um(['Tá maluco?', 'Ei, qual é a sua?', 'Eu, hein!'])); faz(g, 'xinga', 1.2); } else if (n === 2) { responde(g, um(['Me deixa em paz!', 'Sai fora!']), 1.8); g.corre = 5; } else if (Math.random() < .5) { responde(g, 'Agora chega!', 1); g.vai = true; } else { responde(g, 'Polícia!', 1.2); g.corre = 9; policia.crime('grau'); } }
  // aconteceu alguma coisa: quem está perto para, olha e às vezes filma
  const DIZ = { batida: ['Eita, que batida!', 'Alguém se machucou?', 'Que barulho foi esse?', 'O que foi isso?'], briga: ['Olha a briga', 'Que climão', 'Tô filmando!'], grau: ['Tô filmando!', 'Isso vai pra internet', 'Você viu aquilo?'] }; let ev = -9;
  function evento(x, z, k, menos) { if (J.tempo - ev < 2.5) return; ev = J.tempo; let n = 0; for (const g of povo.gente) { if (g === menos || g.guarda || g.lei || g.est !== 'anda' && g.est !== 'para') continue; const d = hyp(g.J.p.x - x, g.J.p.z - z); if (d > 26 || d < 3 || Math.random() < .35) continue; larga(g); g.est = 'olha'; g.onde = [x, z]; g.t = sorte(5, 10); g.filma = Math.random() < .5; if (n++ < 1) setTimeout(() => povo.fala(g, um(DIZ[k]), 1), 500); } }
  // o que a pessoa nota sozinha, a cada passo
  function percebe(g, dt) {
    const K = g.J, c = carro; if (g.guarda || g.lei || !g.jeito) return; if (Math.abs(c.v) > 5 && !g.esq && !K.ac && J.noCarro && Math.abs(K.y - c.p.y) < 1.5) { const [l, f] = c.local(K.p.x, K.p.z), q = f * Math.sign(c.v), v = Math.abs(c.v); if (q > 1 && q < v * 1.5 + 2 && Math.abs(l) < 1.7) { if (g.nota === undefined) g.nota = Math.random() < .82 ? sorte(.05, .28) : 9; if ((g.nota -= dt) < 0) { const s = l >= 0 ? 1 : -1; K.v.set(Math.cos(c.a) * s * 3, 0, -Math.sin(c.a) * s * 3); g.esq = { t: .8, x: Math.cos(c.a) * s, z: -Math.sin(c.a) * s }; larga(g); g.nota = undefined; povo.fala(g, um(['Vai devagar!', 'Tá maluco?', 'Olha por onde anda!']), .7); } } else if (q < 0) g.nota = undefined; }
    if (g.esq && (g.esq.t -= dt) < 0) { g.esq = null; K.rapido = false; if (g.est === 'para' || g.est === 'olha') g.est = 'anda'; }
    if (!g.viu && !J.noCarro && J.arma !== 'nada' && (g.est === 'anda' || g.est === 'para')) { const d = dist(g), s = ((J.p.x - K.p.x) * Math.sin(K.a) + (J.p.z - K.p.z) * Math.cos(K.a)) / (d || 1); if (d < 10 && s > .35) { g.viu = true; if (g.jeito === 'medroso') { g.assusta(true); } else { povo.fala(g, um(['Ele tá armado!', 'Opa... calma aí', 'Tá armado! Corre!']), .8); larga(g); g.est = 'anda'; g.dir *= -1; g.corre = 7; } } }
    if (J.arma === 'nada') g.viu = false; if (g.corre > 0) g.corre -= dt;
  }
  // roubaram o carro dele: corre atrás, abre a porta, tira o ladrão e leva o carro embora
  function recupera(g, qual) { larga(g); g.est = 'dono'; g.carro = qual; g.t = 22; g.J.guardaAte = 0; povo.fala(g, um(['Devolve o meu carro!', 'Volta aqui, ladrão!', 'Esse carro é meu!']), 1); }
  function dono(g, dt) {
    const K = g.J, T = jogo.tirada, desiste = f => { g.est = 'anda'; K.rapido = false; povo.fala(g, f, 1); policia.crime('carro'); return [0, 0]; }; if (T.on?.g === g) return [0, 0]; if (J.arma !== 'nada' && !J.noCarro && dist(g) < 12) { g.est = 'anda'; g.assusta(true); return [0, 0]; }
    if (jogo.atual !== g.carro || (g.t -= dt) < 0) return desiste('Alguém chama a polícia!'); const [x, z, d] = T.vai(g); if (d > 48) return desiste('Levaram o meu carro!'); K.rapido = d > 2.5; if (K.ac) return [0, 0];
    if (d < .75) { K.rapido = false; if (J.noCarro) { if (T.livre()) T.comeca(g, () => { povo.fala(g, um(['Sai do meu carro!', 'Aqui não, ladrão!']), 1); g.t = 12; }); return [0, 0]; } g.entra = (g.entra || 0) + dt; K.v.set(0, 0, 0); K.a += volta(carro.a - Math.PI / 2 - K.a) * (1 - Math.exp(-dt * 9)); if (g.entra > .5) { g.entra = 0; if (jogo.devolve()) { som(1); g.some(); jogo.avisa('O dono levou o carro de volta', 3); } else { g.est = 'anda'; if (J.arma === 'nada' && dist(g) < 9) briga(g); } } return [0, 0]; }
    g.entra = 0; return [x, z]; }
  function vontade(g, dt) {
    const K = g.J; if (g.est === 'dono') return dono(g, dt); if (g.esq) { K.rapido = true; return [g.esq.x, g.esq.z]; } const dx = J.p.x - K.p.x, dz = J.p.z - K.p.z, d = hyp(dx, dz) || 1;
    if (g.est === 'responde') { K.a += volta(Math.atan2(dx, dz) - K.a) * (1 - Math.exp(-dt * 7)); if ((g.t -= dt) < 0) { g.est = 'anda'; if (g.vai) { g.vai = false; if (J.arma === 'nada' && !J.noCarro && d < 9) { briga(g); povo.fala(g, um(['Vem pra cima!', 'Agora você vai ver!']), .7); } } } return [0, 0]; }
    if (g.est === 'olha') { K.a += volta(Math.atan2(g.onde[0] - K.p.x, g.onde[1] - K.p.z) - K.a) * (1 - Math.exp(-dt * 5)); if (g.filma && !K.leva && !K.ac) { g.filma = false; K.levar('mensagem'); } if ((g.t -= dt) < 0) { g.est = 'anda'; if (K.leva) K.leva.sai = true; } return [0, 0]; }
    if (g.est === 'briga') { // chega, bate, dá um passo atrás, cansa
      if (J.arma !== 'nada') { g.est = 'anda'; g.assusta(true); return [0, 0]; } if ((g.t -= dt) < 0 || d > 17 || J.noCarro || J.morto || jogo.parado) { g.est = 'anda'; g.raiva = 0; K.rapido = false; povo.fala(g, 'Sai fora!', .6); return [0, 0]; } if (g.vida < 24) { g.est = 'anda'; g.assusta(true); return [0, 0]; }
      g.bt -= dt; K.rapido = d > 5; if (K.ac) return [0, 0]; K.guardaAte = K.tempo + 1; if (d > 1.25) return [dx / d * (d > 3 ? 1 : .5), dz / d * (d > 3 ? 1 : .5)]; K.a += volta(Math.atan2(dx, dz) - K.a) * (1 - Math.exp(-dt * 12)); if (g.bt < 0) { g.bt = sorte(1, 2.1); K.quer = null; K.golpear(true); return [0, 0]; } return d < .85 ? [-dx / d * .4, -dz / d * .4] : [0, 0]; }
    return null;
  }
  let v = 0; function passo(dt) {
    sJ.x = J.p.x; sJ.z = J.p.z; sJ.caido = J.noCarro || J.morto || !!J.mole || !!(J.ac && /^cai|^derr|^levanta/.test(J.ac.n));
    if ((v -= dt) < 0) { v = .12; let m = null, me = 3.6; if (!J.noCarro && !J.mira && !jogo.parado && !J.sentado) for (const g of povo.gente) { if (!g.vivo || g.guarda || g.lei || !g.jeito || !/^(anda|para|olha|responde|briga|cobra|dono)$/.test(g.est) || Math.abs(g.J.y - J.y) > 1.2) continue; const x = g.J.p.x - J.p.x, z = g.J.p.z - J.p.z, d = hyp(x, z), s = Math.max((x * Math.sin(J.a) + z * Math.cos(J.a)) / d, (x * Math.sin(C.g) + z * Math.cos(C.g)) / d); if (d < me && s > .45) { me = d; m = g; } } eu.alvo = m; }
    for (const [g, q] of gestos) { const c = g === 'eu' ? corpo : g.corpo, K = g === 'eu' ? J : g.J; if (K.noCarro || g !== 'eu' && !g.vivo || K.ac && K.ac.n !== 'conversa' || !gesto(c, K.a, q, dt)) gestos.delete(g); }
  }
  return eu;
}
