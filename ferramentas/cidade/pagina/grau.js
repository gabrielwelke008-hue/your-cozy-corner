// Manobras de moto: empinar (grau), RL na freada, ficar em pé no banco e passar a mão no chão.
// a > 0: frente no alto; a < 0: traseira no alto. O equilíbrio é do jogador: segura demais vira para trás, solta e a moto desce.
const lim = (v, a, b) => Math.max(a, Math.min(b, v)), PONTO = .92, CAI = 1.32, CAIR = -1.02;
export const POSE = ['', 'Em pé no banco', 'Mão no chão'];
export function criarGrau({ J, carro, jogo, direcao, policia, K, pedal, toque, cair, faisca }) {
  const el = document.createElement('div'); el.id = 'grau'; el.innerHTML = '<i></i><b></b><span></span>'; el.hidden = true; document.getElementById('ui').append(el); const [, marca, txt] = el.children;
  const css = document.createElement('style'); css.textContent = '#grau{position:absolute;left:50%;top:27%;width:190px;height:8px;margin-left:-95px;border-radius:4px;background:rgba(18,12,10,.6)}#grau[hidden]{display:none}#grau i{position:absolute;left:56%;width:22%;top:0;bottom:0;border-radius:4px;background:#7fd99a}#grau b{position:absolute;top:-5px;width:4px;height:18px;margin-left:-2px;border-radius:2px;background:#fff}#grau span{position:absolute;left:0;right:0;top:16px;text-align:center;color:#fff;font-size:15px;text-shadow:0 1px 3px #000;font-variant-numeric:tabular-nums}#grau.rl i{left:42%;width:30%}#gpose{right:204px;bottom:112px;background:rgba(255,255,255,.62)}.toque:not(.moto) #gpose,.mouse #gpose{display:none}#gpose{display:grid}'; document.head.append(css);
  const bt = document.createElement('button'); bt.className = 'b'; bt.id = 'gpose'; bt.textContent = 'Manobra'; document.getElementById('ui').append(bt); bt.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); eu.troca(eu.pose === 1 ? 2 : eu.pose === 2 ? 0 : 1); });
  let recorde = 0; try { recorde = +localStorage.getItem('cidade_grau') || 0; } catch {}
  const eu = { a: 0, w: 0, pose: 0, p1: 0, p2: 0, m: 0, t: 0, rl: false, troca(n) { if (eu.a < .35 && n) return; eu.pose = n; }, solta() { eu.a = eu.w = eu.pose = eu.p1 = eu.p2 = eu.m = eu.t = 0; } }; let c1 = 0, x1 = 0, risca = 0, mostra = null;
  const fim = () => { if (eu.a > 0 || eu.m > 8) { if (eu.m > 15) { const m = Math.round(eu.m), novo = m > recorde; if (novo) { recorde = m; try { localStorage.setItem('cidade_grau', m); } catch {} } jogo.avisa(`Grau de ${m} m` + (novo ? '. Seu recorde!' : '')); } } eu.m = eu.t = 0; eu.pose = 0; };
  eu.passo = dt => {
    const na = jogo.atual.t === 'moto' && J.noCarro && J.dirigindo; if (mostra !== na) { mostra = na; document.body.classList.toggle('moto', na); document.getElementById('drift').textContent = na && toque ? 'Grau' : 'Drift'; }
    if (!na) { if (eu.a || eu.p1) eu.solta(); el.hidden = true; direcao.prende = 1; direcao.rl = false; return; }
    const v = carro.v, segura = K.ShiftLeft || K.ShiftRight || toque && pedal.freio, gas = J.comando.z > .2, freia = J.comando.z < -.2, ladeira = -(carro.inc || 0) * .3;
    if (K.KeyC && !c1) eu.troca(eu.pose === 1 ? 0 : 1); if (K.KeyX && !x1) eu.troca(eu.pose === 2 ? 0 : 2); c1 = K.KeyC; x1 = K.KeyX;
    let f = 0; // força que gira a moto em volta da roda que está no chão
    if (eu.a < -.001 || segura && freia && v > 5 && eu.a < .05) { // RL: só enquanto freia
      const puxa = segura && freia && v > 1.2; f = puxa ? -(3.4 + v * .09) : 7; if (puxa && eu.a < -.4) f += (-eu.a - .4) * 15; f -= eu.w * 2.6; eu.rl = true;
    } else {
      eu.rl = false; const alto = eu.a - PONTO, puxa = segura && (gas || v > 4) && v > 2 && !freia;
      if (eu.a > 0 || puxa) { f = alto * 3.4 - .9 - eu.w * 2.1; if (puxa) f += eu.a < .25 ? 6.4 : 3.9; else if (eu.a < PONTO) f -= 1.5; if (gas && !puxa) f += .75; if (freia) f -= 9; if (eu.pose === 1) f -= .3; if (eu.pose === 2) f += .25; f += ladeira; }
    }
    eu.w += f * dt; const antes = eu.a; eu.a += eu.w * dt; if (antes > 0 && eu.a <= 0 || antes < 0 && eu.a >= 0 || antes === 0 && (eu.a > 0) === (eu.w < 0)) { if (Math.abs(eu.w) > 1.2) { carro.incXV = (carro.incXV || 0) + .5; direcao.aoBaque?.(Math.abs(eu.w)); } if (antes) fim(); eu.a = eu.w = 0; }
    if (eu.a > 0) { eu.m += Math.abs(v) * dt; eu.t += dt; if (v < 1.2 && eu.a > .2) eu.w -= 6 * dt; if (eu.m > 25 && !eu.viu) { eu.viu = true; policia.crime('grau'); jogo.filma?.(); } } else eu.viu = false;
    if (eu.a < .35) eu.pose = 0; const g = 1 - Math.exp(-dt * 6); eu.p1 += ((eu.pose === 1) - eu.p1) * g; eu.p2 += ((eu.pose === 2) - eu.p2) * g;
    if (eu.a > 1.08 && (risca -= dt) < 0) { risca = .03; faisca(); } // a rabeta raspa no asfalto
    direcao.prende = 1 - .6 * lim(Math.abs(eu.a) / .5, 0, 1); direcao.rl = eu.a < -.05;
    if (eu.a > CAI || eu.a < CAIR) { fim(); eu.solta(); el.hidden = true; cair(); return; }
    const ve = Math.abs(eu.a) > .08; el.hidden = !ve; if (ve) { const q = eu.rl ? -eu.a / -CAIR : eu.a / CAI; el.classList.toggle('rl', eu.rl); marca.style.left = lim(q * 100, 0, 100) + '%'; const s = eu.rl ? 'RL' : `${Math.round(eu.m)} m` + (eu.pose ? '  ' + POSE[eu.pose] : ''); if (txt.textContent !== s) txt.textContent = s; }
  };
  return eu;
}
