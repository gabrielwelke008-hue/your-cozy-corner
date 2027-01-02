// Luneta: com um rifle de precisão, mirar leva o olho para dentro dela. A mão nunca fica totalmente parada; agachar firma.
import * as THREE from 'three'; import { AR } from './arsenal.js';
export function criarLuneta({ cam, C, J, corpo, mundo, dir, armas, qual, calmo, livre }) {
  const css = document.createElement('style'); css.textContent = `#luneta{position:fixed;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 50%,transparent calc(var(--lh,100vh)*.405),rgba(0,0,0,.55) calc(var(--lh,100vh)*.43),#020303 calc(var(--lh,100vh)*.446))}#luneta svg{position:absolute;left:50%;top:50%;width:calc(var(--lh,100vh)*.9);height:calc(var(--lh,100vh)*.9);transform:translate(-50%,-50%)}`; document.head.append(css);
  const el = document.createElement('div'); el.id = 'luneta'; el.setAttribute('aria-hidden', 'true'); const tr = []; for (let i = 1; i < 7; i++) for (const s of [1, -1]) tr.push(`M${s * i * 9} -1.400v2.800M-1.400 ${s * i * 9}h2.800`);
  el.innerHTML = `<svg viewBox="-100 -100 200 200"><g fill="none" stroke="#0a0c0c"><path stroke-width=".28" d="M-62 0H62M0-62V62${tr.join('')}"/><path stroke-width="1.700" d="M-96 0H-62M62 0H96M0 62V96"/></g><circle r=".62" fill="#ff2626"/></svg>`; document.getElementById('tela').after(el);
  const v = new THREE.Vector3(), cima = new THREE.Vector3(0, 1, 0); let t = 0, on = false, z0 = 0; C.lu = 0;
  return { el, passo(dt) {
    const A = AR[qual()], q = A?.luneta && J.mira && J.mirando && !J.rec && !J.noCarro && !J.ac && !J.mole && livre(); t = q ? t + dt : 0; const ja = q && t > .16;
    if (ja !== on) { on = ja; el.style.opacity = on ? 1 : 0; C.lu = on ? 1 : 0; document.body.classList.toggle('na-luneta', on); if (!on) { cam.fov = 50; cam.updateProjectionMatrix(); } z0 = 0; } if (!on) return;
    z0 = Math.min(1, z0 + dt * 7); const a = calmo ? 0 : (J.agachado ? .35 : 1) * (Math.hypot(J.v.x, J.v.z) > .3 ? 3 : 1) * .0016, g = C.g + a * (Math.sin(J.tempo * .9) + .5 * Math.sin(J.tempo * 2.3)), p = C.p + a * (Math.sin(J.tempo * 1.4 + 1) + .4 * Math.sin(J.tempo * 3.1));
    dir.set(Math.sin(g) * Math.cos(p), -Math.sin(p), Math.cos(g) * Math.cos(p)); cam.position.set(J.p.x, J.y + (J.agachado ? 1.1 : 1.58), J.p.z); const l = Math.min(.5, Math.max(.05, mundo.raio(cam.position, dir, true, 2).t - .1)); cam.position.addScaledVector(dir, l); cam.up.copy(cima); cam.lookAt(v.copy(cam.position).add(dir)); C.l = 0; corpo.g.visible = false;
    const f = A.luneta + 14 * (1 - z0) ** 2; if (Math.abs(cam.fov - f) > .01) { cam.fov = f; cam.updateProjectionMatrix(); } C.ponto.copy(cam.position).addScaledVector(dir, Math.max(3, mundo.raio(cam.position, dir, false, A.longe).t));
  } };
}
