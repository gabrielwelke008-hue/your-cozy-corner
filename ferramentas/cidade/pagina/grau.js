// Manobras de moto, do jeito que se faz na rua: grau, em pé na rabeta, deitado com as mãos no chão, uma mão solta, RL, RL virando, borrachão, zerinho e corte de giro.
// a > 0: frente no alto; a < 0: traseira no alto. O equilíbrio é do jogador: segura demais vira para trás, solta e a moto desce.
import { EIXOS } from './moto.js';
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), PONTO = .92, CAI = 1.32, CAIR = -1.3, BOMBA = .2, suave = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
export const POSE = ['', 'Em pé na rabeta', 'Mãos no chão', 'Uma mão só'];
export function criarGrau({ J, carro, jogo, direcao, policia, mundo, K, pedal, toque, cair, faisca, estoura }) {
  const el = document.createElement('div'); el.id = 'grau'; el.innerHTML = '<i></i><b></b><span></span>'; el.hidden = true; document.getElementById('ui').append(el); const [, marca, txt] = el.children;
  const css = document.createElement('style'); css.textContent = '#grau{position:absolute;left:50%;top:27%;width:190px;height:8px;margin-left:-95px;border-radius:4px;background:rgba(18,12,10,.6)}#grau[hidden]{display:none}#grau i{position:absolute;left:56%;width:22%;top:0;bottom:0;border-radius:4px;background:#7fd99a}#grau b{position:absolute;top:-5px;width:4px;height:18px;margin-left:-2px;border-radius:2px;background:#fff}#grau span{position:absolute;left:0;right:0;top:16px;text-align:center;color:#fff;font-size:15px;text-shadow:0 1px 3px #000;font-variant-numeric:tabular-nums}#grau.rl i{left:42%;width:30%}#grau.so{background:none}#grau.so i,#grau.so b{display:none}#gpose{right:204px;bottom:112px;background:rgba(255,255,255,.62)}.toque:not(.moto) #gpose,.mouse #gpose{display:none}#gpose{display:grid}'; document.head.append(css);
  const bt = document.createElement('button'); bt.className = 'b'; bt.id = 'gpose'; bt.textContent = 'Manobra'; document.getElementById('ui').append(bt); bt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); eu.troca((eu.pose + 1) % 4); });
  let recorde = 0; try { recorde = +localStorage.getItem('cidade_grau2') || 0; } catch {}
  // combo: cada manobra diferente dentro da mesma sequência aumenta a conta; parou 2,5 s, a conta fecha
  const eu = { a: 0, w: 0, pose: 0, p1: 0, p2: 0, p3: 0, m: 0, t: 0, rl: false, vira: null, borracha: 0, corte: false, lado: 0, rol: 0, pontos: 0, bo: 0, bt: 9, feitas: new Set(), troca(n) { if (eu.a < .35 && n) return; eu.pose = n; }, solta() { eu.a = eu.w = eu.pose = eu.p1 = eu.p2 = eu.p3 = eu.m = eu.t = eu.lado = eu.rol = eu.borracha = eu.pontos = eu.bo = 0; eu.bt = 9; eu.vira = null; eu.corte = false; eu.feitas.clear(); } }; let c1 = 0, x1 = 0, z1 = 0, risca = 0, mostra = null, folga = 0, xs = 0, est = 0, puxou = false;
  const faz = (n, p) => { eu.feitas.add(n); eu.pontos += p; folga = 2.5; };
  const fecha = () => { const p = Math.round(eu.pontos * Math.max(1, eu.feitas.size)); eu.pontos = 0; if (p >= 60) { const novo = p > recorde; if (novo) { recorde = p; try { localStorage.setItem('cidade_grau2', p); } catch {} } jogo.avisa(`Manobras: ${p} pontos` + (novo ? '. Seu recorde!' : '')); } eu.feitas.clear(); };
  const fim = () => { eu.m = eu.t = 0; eu.pose = 0; };
  eu.passo = dt => {
    const na = jogo.atual.t === 'moto' && J.noCarro && J.dirigindo; if (mostra !== na) { mostra = na; document.body.classList.toggle('moto', na); document.getElementById('drift').textContent = na && toque ? 'Grau' : 'Drift'; }
    if (!na) { if (eu.a || eu.p1 || eu.vira || eu.borracha || eu.corte) eu.solta(); el.hidden = true; direcao.prende = 1; direcao.rl = false; return; }
    const v = carro.v, segura = K.ShiftLeft || K.ShiftRight || toque && pedal.freio, gas = J.comando.z > .2, freia = J.comando.z < -.2, ladeira = -(carro.inc || 0) * .3;
    if (K.KeyC && !c1) eu.troca(eu.pose === 1 ? 0 : 1); if (K.KeyX && !x1) eu.troca(eu.pose === 2 ? 0 : 2); if (K.KeyZ && !z1) eu.troca(eu.pose === 3 ? 0 : 3); c1 = K.KeyC; x1 = K.KeyX; z1 = K.KeyZ;
    const cx = J.comando.x; xs += (cx - xs) * (1 - Math.exp(-dt * 7)); eu.corte = !!K.KeyR && !direcao.E.morreu && jogo.S.gas > 0; if (eu.corte && (est -= dt) < 0) { est = .085; estoura(); }
    if (eu.pontos && !eu.a && !eu.vira && !eu.borracha && (folga -= dt) < 0) fecha();
    if (eu.vira) return viraRL(dt); if (borrachao(dt, cx)) return;
    eu.bt += dt; eu.bo = eu.bt < BOMBA ? Math.sin(eu.bt / BOMBA * Math.PI / 2) : eu.bt < .36 ? Math.cos((eu.bt - BOMBA) / (.36 - BOMBA) * Math.PI) : eu.bt < 1 ? -1 + suave((eu.bt - .36) / .64) : 0;
    let f = 0; // força que gira a moto em volta da roda que está no chão
    if (eu.a < -.001 || segura && freia && v > 5 && eu.a < .05) { // RL: só enquanto freia
      const puxa = segura && freia && v > 1.2; f = puxa ? -(4.4 + v * .1) : 7; if (puxa && eu.a < -.62) f += (-eu.a - .62) * 15; f -= eu.w * 2.8; eu.rl = true; faz('rl', 14 * dt);
      if (eu.a < -.42 && Math.abs(cx) > .4 && v > 1.5) { eu.vira = { t: 0, a0: carro.a, s: -Math.sign(cx), u: v, dx: Math.sin(carro.a), dz: Math.cos(carro.a) }; faz('vira', 45); direcao.corta(); return viraRL(dt); }
    } else {
      eu.gira = 0; eu.rl = false; const alto = eu.a - PONTO, puxa = segura && (gas || v > 4) && v > 2 && !freia;
      // o piloto joga o peso: primeiro afunda na frente, depois puxa para trás, e só aí a roda sobe
      if (puxa && !puxou && eu.pose === 0) { eu.bt = eu.a > .05 ? .1 : 0; carro.incXV = (carro.incXV || 0) + .3; } puxou = puxa; if (puxa && eu.a === 0 && eu.bt < BOMBA) f = 0; else
      if (eu.a > 0 || puxa) { f = alto * 3.4 - .9 - eu.w * 2.1; if (puxa) f += (eu.a < .25 ? 6.4 : 3.9) + (eu.bt < .55 && eu.a < .5 ? 1.6 : 0); else if (eu.a < PONTO) f -= 1.5; if (gas && !puxa) f += .75; if (freia) f -= 9; if (eu.pose === 1) f -= .3; if (eu.pose === 2) f += .3; f += ladeira + Math.sin(eu.t * 1.7) * .35 * (eu.pose ? 1.4 : 1); }
    }
    eu.w += f * dt; const antes = eu.a; eu.a += eu.w * dt; if (antes > 0 && eu.a <= 0 || antes < 0 && eu.a >= 0 || antes === 0 && (eu.a > 0) === (eu.w < 0)) { if (Math.abs(eu.w) > 1.2) { carro.incXV = (carro.incXV || 0) + .5; direcao.aoBaque?.(Math.abs(eu.w)); } if (antes) fim(); eu.a = eu.w = 0; }
    if (eu.a > 0) { eu.m += Math.abs(v) * dt; eu.t += dt; if (eu.a > .35) faz(['grau', 'pe', 'chao', 'mao'][eu.pose], Math.abs(v) * dt * [1, 1.6, 2, 1.4][eu.pose]); if (v < 1.2 && eu.a > .2) eu.w -= 6 * dt; if (eu.m > 25 && !eu.viu) { eu.viu = true; policia.crime('grau'); jogo.filma?.(); } } else eu.viu = false;
    if (eu.a < .35) eu.pose = 0; const g = 1 - Math.exp(-dt * 6); eu.p1 += lim((eu.pose === 1) - eu.p1, -dt * 1.9, dt * 1.35); eu.p2 += ((eu.pose === 2) - eu.p2) * g * .8; eu.p3 += ((eu.pose === 3) - eu.p3) * g; corpo(dt);
    if (eu.a > .3 && Math.random() < dt * 9 && Math.abs(v) > 6) direcao.risca(carro, ZR, .12);
    if (eu.a > 1.08 && (risca -= dt) < 0) { risca = .03; faisca(); } // a rabeta raspa no asfalto
    direcao.prende = 1 - .6 * lim(Math.abs(eu.a) / .5, 0, 1); direcao.rl = eu.a < -.05;
    if (eu.a > CAI || eu.a < CAIR) { fim(); eu.solta(); el.hidden = true; cair(); return; }
    painel();
  };
  // o corpo joga a moto de um lado para o outro: atrasa um pouco em relação ao comando, e no grau a moto dança
  function corpo(dt) { const n = Math.abs(eu.a) > .25 ? 1 : 0, da = eu.pose === 1 ? .5 : 1, al = n * da * (-xs * .3 + Math.sin(eu.t * 1.35) * .07 + Math.sin(eu.t * 3.1) * .025), k = 1 - Math.exp(-dt * 5); eu.rol += (al - eu.rol) * k; eu.lado += (n * (xs * .9 - Math.sin(eu.t * 1.35 - .5) * .3) - eu.lado) * k; }
  // RL virando: a moto gira meia volta em cima da roda da frente, a traseira cai do outro lado e ela sai andando para trás do que vinha
  const ZR = EIXOS.ZT, ZF = EIXOS.ZF, DUR = .95; // as motos quase não mudam de entre-eixos
  function anda(da, px, pz, zp) { const s0 = Math.sin(carro.a), c0 = Math.cos(carro.a), x = carro.p.x + s0 * zp + px, z = carro.p.z + c0 * zp + pz; carro.a = Math.atan2(Math.sin(carro.a + da), Math.cos(carro.a + da)); carro.p.x = x - Math.sin(carro.a) * zp; carro.p.z = z - Math.cos(carro.a) * zp; mundo.bateCarro(carro); carro.nivel?.(dtN); }
  let dtN = .016;
  function viraRL(dt) { const V = eu.vira, k0 = suave(V.t / DUR); dtN = dt; V.t += dt; const k = suave(V.t / DUR), q = V.t / DUR; eu.rl = true; V.u *= Math.exp(-dt * 3.2); anda(V.s * Math.PI * (k - k0), V.dx * V.u * dt, V.dz * V.u * dt, ZF); carro.v = carro.vx = carro.vz = 0; carro.w = 0;
    eu.a += ((q < .72 ? -.95 : 0) - eu.a) * (1 - Math.exp(-dt * (q < .72 ? 7 : 13))); eu.w = 0; eu.rol += (V.s * -.28 * Math.sin(Math.PI * Math.min(1, q)) - eu.rol) * (1 - Math.exp(-dt * 9)); eu.lado += (-V.s * .8 * Math.sin(Math.PI * Math.min(1, q)) - eu.lado) * (1 - Math.exp(-dt * 7)); direcao.risca(carro, ZF, .5, 0);
    if (q >= 1.08) { eu.vira = null; eu.a = 0; eu.w = 0; direcao.corta(); carro.v = 3.4; carro.vx = Math.sin(carro.a) * 3.4; carro.vz = Math.cos(carro.a) * 3.4; carro.incXV = (carro.incXV || 0) + .7; direcao.aoBaque?.(2); eu.rl = false; fim(); } direcao.rl = !!eu.vira; painel(); }
  // borrachão: freio da frente preso e acelerador aberto. Com a direção virada, a traseira roda: é o zerinho
  function borrachao(dt, cx) {
    const quer = (K.Space || toque && pedal.freio) && J.comando.z > .2 && Math.abs(carro.v) < (eu.borracha ? 6 : 3.2) && !eu.a && jogo.S.gas > 0 && !direcao.E.morreu; eu.borracha += ((quer ? 1 : 0) - eu.borracha) * (1 - Math.exp(-dt * (quer ? 6 : 12))); if (!quer) { if (eu.borracha < .02) { if (eu.borracha) direcao.corta(); eu.borracha = 0; } return false; }
    dtN = dt; const g = -xs * 3.1 * eu.borracha; anda(g * dt, 0, 0, ZF); carro.v = carro.vx = carro.vz = carro.w = 0; eu.rol += (xs * -.42 * eu.borracha + Math.sin(eu.t * 5) * .02 - eu.rol) * (1 - Math.exp(-dt * 6)); eu.lado += (-xs * .7 - eu.lado) * (1 - Math.exp(-dt * 6)); eu.t += dt; direcao.risca(carro, ZR, 1, 0); { const s = Math.sin(carro.a), c = Math.cos(carro.a); for (let i = 0; i < 3; i++) direcao.solta(carro.p.x + s * (ZR - .1), carro.p.y + .15, carro.p.z + c * (ZR - .1), -s * (1.5 + Math.random() * 2) + (Math.random() - .5), .5 + Math.random() * .8, -c * (1.5 + Math.random() * 2) + (Math.random() - .5), -.15, 1.5 + Math.random(), .97, .96, .95, .68 * eu.borracha, .6, 3); } eu.gira = 26 * eu.borracha; faz(Math.abs(xs) > .5 ? 'zerinho' : 'borracha', 9 * dt); if (eu.t > 2.5 && !eu.viu) { eu.viu = true; policia.crime('grau'); jogo.filma?.(); } painel(); return true; }
  function painel() { const nome = eu.vira ? 'RL virando' : eu.borracha > .3 ? Math.abs(xs) > .5 ? 'Zerinho' : 'Borrachão' : eu.rl && eu.a < -.08 ? 'RL' : eu.a > .08 ? POSE[eu.pose] || 'Grau' : '', ve = !!nome; el.hidden = !ve; if (!ve) return; const q = eu.rl ? -eu.a / -CAIR : eu.a / CAI; el.classList.toggle('rl', eu.rl); el.classList.toggle('so', !eu.a || !!eu.vira); marca.style.left = lim(q * 100, 0, 100) + '%'; const n = eu.feitas.size, s = `${nome}  ${Math.round(eu.pontos)}` + (n > 1 ? ` x${n}` : ''); if (txt.textContent !== s) txt.textContent = s; }
  return eu;
}
