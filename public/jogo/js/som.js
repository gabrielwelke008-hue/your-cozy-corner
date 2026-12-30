// Som feito por código: vento, passos, motor dos carros. Começa no primeiro toque.
export function criarSom() {
  let x, ruido, geral, motor, mFiltro, mudo = false;
  function ligar() {
    if (x) { x.resume(); return; } const K = window.AudioContext || window.webkitAudioContext; if (!K) return; x = new K(); geral = x.createGain(); geral.gain.value = mudo ? 0 : .8; geral.connect(x.destination);
    ruido = x.createBuffer(1, x.sampleRate * 2, x.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const v = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), l = x.createOscillator(), lg = x.createGain(); v.buffer = ruido; v.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .05; l.frequency.value = .13; lg.gain.value = .025; l.connect(lg).connect(g.gain); v.connect(f).connect(g).connect(geral); v.start(); l.start();
    motor = x.createGain(); motor.gain.value = 0; mFiltro = x.createBiquadFilter(); mFiltro.type = 'lowpass'; mFiltro.frequency.value = 260; for (const q of [46, 69.5, 93]) { const o = x.createOscillator(); o.type = 'sawtooth'; o.frequency.value = q; o.connect(mFiltro); o.start(); } mFiltro.connect(motor).connect(geral);
  }
  for (const e of ['pointerup', 'keydown']) addEventListener(e, ligar);
  function toque(freq, vol, dur) { if (!x || x.state !== 'running') return; const s = x.createBufferSource(), f = x.createBiquadFilter(), g = x.createGain(), t = x.currentTime; s.buffer = ruido; f.type = 'bandpass'; f.frequency.value = freq * (.85 + Math.random() * .3); f.Q.value = .9; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0008, t + dur); s.connect(f).connect(g).connect(geral); s.start(t, Math.random()); s.stop(t + dur); }
  return { passo: v => toque(v > 3 ? 420 : 300, v > 3 ? .3 : .15, .1), pouso: f => toque(170, .5 * f + .1, .2), soco: () => toque(900, .22, .13),
    carros(d, v) { if (motor) { motor.gain.setTargetAtTime(Math.min(.12, 1.1 / (d * d + 7)), x.currentTime, .12); mFiltro.frequency.setTargetAtTime(180 + v * 28, x.currentTime, .2); } },
    alternar() { mudo = !mudo; if (geral) geral.gain.value = mudo ? 0 : .8; return mudo; } };
}
