// Falas em voz alta. Cada voz é um arquivo só; a frase é uma fatia dele, aberta na hora de falar.
export async function criarVozes(som) {
  const V = {}, prontas = new Map(), falando = new Map(), faltam = new Set(); let cam = null;
  const nomes = ['ela', 'ele', 'ele2']; await Promise.all(nomes.map(async n => { const [i, b] = await Promise.all([fetch(`sons/${n}.json`).then(r => r.json()), fetch(`sons/${n}.mp3`).then(r => r.arrayBuffer())]); V[n] = { i, b }; }));
  // cada pessoa tem sempre a mesma voz: grave ou aguda, calma ou apressada
  function vozDe(p) { return p.voz ??= p.mulher ? { n: 'ela', r: .93 + Math.random() * .17 } : { n: Math.random() < .5 ? 'ele' : 'ele2', r: .9 + Math.random() * .17 }; }
  async function abrir(n, t) { const k = n + t; if (prontas.has(k)) return prontas.get(k); const q = V[n].i[t]; if (!q) return null; const x = som.contexto(); if (!x) return null; const a = await new Promise((ok, ruim) => x.decodeAudioData(V[n].b.slice(q[0], q[0] + q[1]), ok, ruim)); prontas.set(k, a); if (prontas.size > 40) prontas.delete(prontas.keys().next().value); return a; }
  function lugar(p, f) { const dx = p.x - cam.position.x, dz = p.z - cam.position.z, d = Math.hypot(dx, dz) || 1, e = cam.matrixWorld.elements, x = som.contexto(), lado = (dx * e[0] + dz * e[2]) / d, vol = p.morto ? 0 : 1.5 / (1 + (d / 7) ** 2) * (d > 48 ? 0 : 1); f.g.gain.setTargetAtTime(vol, x.currentTime, .05); f.p?.pan.setTargetAtTime(lado * .75 * Math.min(1, d / 5), x.currentTime, .05); return vol; }
  return { faltam, vozDe, falando, prontas, V, contas: { tocou: 0 },
    async falar(p, texto, camera) {
      cam = camera; const v = vozDe(p), x = som.contexto(); if (!V[v.n].i[texto]) { faltam.add(texto); return; } if (!x || x.state !== 'running' || Math.hypot(p.x - cam.position.x, p.z - cam.position.z) > 45) return;
      const velha = falando.get(p); if (velha) { velha.s.stop(); falando.delete(p); } if (falando.size >= 4) return; const vez = p.vez = (p.vez || 0) + 1, a = await abrir(v.n, texto).catch(() => null); if (!a || p.vez !== vez) return;
      const s = x.createBufferSource(), g = x.createGain(), pn = x.createStereoPanner?.(); s.buffer = a; s.playbackRate.value = v.r; g.gain.value = 0; s.connect(g); if (pn) g.connect(pn).connect(som.saida()); else g.connect(som.saida()); const f = { s, g, p: pn, fim: x.currentTime + a.duration / v.r }; falando.set(p, f); lugar(p, f); s.onended = () => { if (falando.get(p) === f) falando.delete(p); }; s.start(); this.contas.tocou++;
    },
    atualizar() { for (const [p, f] of falando) lugar(p, f); } };
}
