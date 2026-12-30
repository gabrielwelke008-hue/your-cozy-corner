// Toque: metade esquerda = joystick, metade direita = câmera. PC: WASD, Shift, Espaço, F, mouse.
import { CONFIG } from './config.js';
export function criarControles(area) {
  const e = { x: 0, y: 0, corre: false, pulo: 0, soco: false, yaw: 0, pitch: .16, mexeu: false }, tecla = {}, $ = i => document.getElementById(i), base = $('base'), pino = $('pino'), RAIO = 52;
  let joy = null, cam = null;
  const zera = () => { joy = null; e.jx = e.jy = 0; pino.style.transform = ''; base.style.left = base.style.top = ''; }; zera();
  area.addEventListener('pointerdown', p => {
    try { area.setPointerCapture(p.pointerId); } catch {}
    if (p.pointerType !== 'mouse' && p.clientX < innerWidth * .5 && !joy) { joy = { id: p.pointerId, x: p.clientX, y: p.clientY }; base.style.left = p.clientX + 'px'; base.style.top = p.clientY + 'px'; }
    else if (!cam) cam = { id: p.pointerId, x: p.clientX, y: p.clientY };
  });
  area.addEventListener('pointermove', p => {
    if (joy?.id === p.pointerId) { let x = p.clientX - joy.x, y = p.clientY - joy.y; const l = Math.hypot(x, y), k = l > RAIO ? RAIO / l : 1; x *= k; y *= k; pino.style.transform = `translate(${x}px,${y}px)`; e.jx = x / RAIO; e.jy = y / RAIO; e.mexeu = true; }
    if (cam?.id === p.pointerId) { const s = CONFIG.camera.sensibilidade; e.yaw -= (p.clientX - cam.x) * s; e.pitch = Math.max(-.5, Math.min(1.1, e.pitch + (p.clientY - cam.y) * s * .8)); cam.x = p.clientX; cam.y = p.clientY; e.olhou = performance.now(); }
  });
  for (const n of ['pointerup', 'pointercancel']) area.addEventListener(n, p => { if (joy?.id === p.pointerId) zera(); if (cam?.id === p.pointerId) cam = null; });
  const botao = (id, f) => { const b = $(id); b.addEventListener('pointerdown', p => { p.preventDefault(); b.classList.add('on'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); };
  botao('pular', () => e.pulo = .14); botao('soco', () => e.soco = true);
  addEventListener('keydown', k => { if (/^(Arrow|Space)/.test(k.code)) k.preventDefault(); if (k.repeat) return; tecla[k.code] = 1; if (k.code === 'Space') e.pulo = .14; if (k.code === 'KeyF') e.soco = true; });
  addEventListener('keyup', k => { tecla[k.code] = 0; }); addEventListener('blur', () => { for (const k in tecla) tecla[k] = 0; zera(); cam = null; }); addEventListener('contextmenu', k => k.preventDefault());
  e.ler = () => {
    let x = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0), y = (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - (tecla.KeyW || tecla.ArrowUp ? 1 : 0), l = Math.hypot(x, y);
    if (l) { x /= l; y /= l; e.mexeu = true; e.x = x; e.y = y; e.forca = 1; e.corre = !!(tecla.ShiftLeft || tecla.ShiftRight); return; }
    l = Math.hypot(e.jx, e.jy); if (l < .14) { e.x = e.y = e.forca = 0; return; } e.x = e.jx / l; e.y = e.jy / l; e.corre = l > .82; e.forca = e.corre ? 1 : Math.max(.45, Math.min(1, l / .7));
  };
  return e;
}
