// Alarme de carro: dispara quando se força a porta de um carro vazio que não é seu. A buzina pulsa, as quatro setas piscam e só para quando
// a ligação direta pega (ou quando cansa). Carro com gente dentro, moto e carro que já é do jogador não disparam.
export function criarAlarme({ J, carro, jogo, frota, audio }) {
  let c = null, t = 0, n = null, dentro = false, rel = 0; const TEMPO = 40;
  function voz(a) { const g = a.createGain(), f = a.createBiquadFilter(), p = a.createGain(), l = a.createOscillator(), k = a.createGain(), O = [415, 494].map(h => { const o = a.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h; o.connect(f); return o; }); f.type = 'lowpass'; f.frequency.value = 2300; p.gain.value = .5; l.type = 'square'; l.frequency.value = 1.6; k.gain.value = .5; l.connect(k).connect(p.gain); g.gain.value = 0; f.connect(p).connect(g).connect(a.destination); for (const o of [...O, l]) o.start(); return { g, fim() { g.gain.setTargetAtTime(0, a.currentTime, .02); for (const o of [...O, l]) o.stop(a.currentTime + .2); } }; }
  const eu = { get on() { return !!c; }, get dentro() { return !!c && dentro; }, get t() { return t; }, get aceso() { return rel % .62 < .32; }, vazio: q => q.t !== 'moto' && !q.dono && !!(q.parado || q.solto) && !q.semAlarme,
    toca(q) { c = q; t = TEMPO; dentro = false; q.semAlarme = true; }, // semAlarme: o mesmo carro não dispara de novo
    entra(fria) { if (!c) return; dentro = true; if (!fria) t = Math.min(t, 4); }, // com a chave no contato ele cala logo
    pegou() { if (c) t = Math.min(t, 1.6); }, larga(q) { if (c && dentro) { c = q; dentro = false; q.semAlarme = true; } },
    cala() { c = null; n?.fim(); n = null; frota.alerta = null; },
    passo(dt) { if (!c) return; rel += dt; if ((t -= dt) <= 0) return eu.cala(); frota.alerta = dentro ? { t: jogo.atual.t || 'golf', x: carro.p.x, y: carro.p.y, z: carro.p.z, a: carro.a, inc: carro.incX, rol: carro.incZ } : c; const o = dentro ? carro.p : c, d = Math.hypot(o.x - J.p.x, o.z - J.p.z), a = audio(); if (!a || a.state !== 'running') return; n ||= voz(a); n.g.gain.setTargetAtTime(jogo.parado || d > 140 ? 0 : .11 / (1 + (d / 9) ** 1.6), a.currentTime, .05); } }; return eu;
}
