// Balões de fala em cima de quem está falando.
import * as THREE from 'three';
export function criarFalas(cam, onde) {
  const caixas = [...Array(4)].map(() => { const e = document.createElement('div'); e.className = 'fala'; e.hidden = true; onde.append(e); return { e, p: null, t: 0 }; }), v = new THREE.Vector3();
  const api = { vozes: null,
    dizer(p, texto, dur = 2.6) { api.vozes?.falar(p, texto, cam); let c = caixas.find(c => c.p === p) || caixas.find(c => !c.p); if (!c) c = caixas.reduce((a, b) => a.t < b.t ? a : b); c.p = p; c.t = dur; c.e.textContent = texto; c.e.classList.toggle('policia', !!p.cop); p.falou = texto; },
    atualizar(dt) { api.vozes?.atualizar(); for (const c of caixas) { if (!c.p) continue; c.t -= dt; const p = c.p; v.set(p.x, (p.g?.position.y ?? .16) + 2.05, p.z); const d = v.distanceTo(cam.position); v.project(cam); const some = v.z > 1 || d > 26 || p.morto; if (c.t <= 0) { c.p = null; c.e.hidden = true; continue; } c.e.hidden = some; if (!some) c.e.style.transform = `translate(-50%,-100%) translate(${((v.x + 1) / 2 * onde.clientWidth).toFixed(1)}px,${((1 - v.y) / 2 * onde.clientHeight).toFixed(1)}px)`; } },
  }; return api;
}
