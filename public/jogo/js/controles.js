// Toque: metade esquerda = joystick, metade direita = câmera. PC: WASD, Shift, Espaço, F, E, mouse.
import { CONFIG } from './config.js';
// Com o palco girado, converte o ponto da tela para o ponto do jogo.
const palco = document.getElementById('palco');
const ponto = p => palco.classList.contains('virado') ? { x: p.clientY, y: innerWidth - p.clientX } : { x: p.clientX, y: p.clientY };
export function criarControles(area) {
  const e = { x: 0, y: 0, corre: false, pulo: 0, soco: false, yaw: 0, pitch: .16, mexeu: false, sens: 1, mirar: false, bmira: false, armado: false }, tecla = {}, $ = i => document.getElementById(i), base = $('base'), pino = $('pino'), RAIO = 52;
  let joy = null, cam = null, toqueMapa = null;
  const zera = () => { joy = null; e.jx = e.jy = 0; pino.style.transform = ''; base.style.left = base.style.top = ''; }; zera();
  area.addEventListener('pointerdown', p => {
    const t = ponto(p); { const m = $('radar'), h = palco.clientHeight; if (m.offsetParent !== null || m.offsetWidth) { if (t.x < 12 + 172 && t.y > h - 142) { toqueMapa = { id: p.pointerId, x: t.x, y: t.y, t: performance.now() }; if (p.pointerType === 'mouse' && !document.pointerLockElement) return; } } } // toque curto no mapa abre o mapa; arrastar anda
    try { area.setPointerCapture(p.pointerId); } catch {}
    if (p.pointerType === 'mouse' && !document.pointerLockElement) { try { area.requestPointerLock?.()?.catch?.(() => {}); } catch {} }
    if (p.pointerType !== 'mouse' && t.x < palco.clientWidth * .5 && !joy) { joy = { id: p.pointerId, x: t.x, y: t.y }; base.style.left = t.x + 'px'; base.style.top = t.y + 'px'; }
    else if (!cam) cam = { id: p.pointerId, x: t.x, y: t.y };
  });
  area.addEventListener('pointermove', p => {
    const t = ponto(p);
    if (joy?.id === p.pointerId) { let x = t.x - joy.x, y = t.y - joy.y; const l = Math.hypot(x, y), k = l > RAIO ? RAIO / l : 1; x *= k; y *= k; pino.style.transform = `translate(${x}px,${y}px)`; e.jx = x / RAIO; e.jy = y / RAIO; e.mexeu = true; }
    if (cam?.id === p.pointerId && !document.pointerLockElement) { const s = CONFIG.camera.sensibilidade * e.sens; e.yaw -= (t.x - cam.x) * s; e.pitch = Math.max(-.5, Math.min(1.1, e.pitch + (t.y - cam.y) * s * .8)); cam.x = t.x; cam.y = t.y; e.olhou = performance.now(); }
  });
  for (const n of ['pointerup', 'pointercancel']) area.addEventListener(n, p => { if (toqueMapa?.id === p.pointerId) { const t = ponto(p); if (n === 'pointerup' && performance.now() - toqueMapa.t < 350 && Math.hypot(t.x - toqueMapa.x, t.y - toqueMapa.y) < 10) e.mapa = true; toqueMapa = null; } if (joy?.id === p.pointerId) zera(); if (cam?.id === p.pointerId) cam = null; });
  // Mouse preso na tela (PC): olha sem precisar arrastar. Botão esquerdo atira, direito mira.
  document.addEventListener('mousemove', p => { if (document.pointerLockElement !== area) return; const s = CONFIG.camera.sensibilidade * .5 * e.sens; e.yaw -= p.movementX * s; e.pitch = Math.max(-.5, Math.min(1.1, e.pitch + p.movementY * s * .8)); e.olhou = performance.now(); });
  area.addEventListener('mousedown', p => { if (p.button === 2) e.bmira = true; if (p.button === 0 && e.armado) e.matira = true; }); addEventListener('mouseup', p => { if (p.button === 2) e.bmira = false; if (p.button === 0) e.matira = false; });
  const botao = (id, f) => { const b = $(id); b.addEventListener('pointerdown', p => { p.preventDefault(); b.classList.add('on'); f(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); };
  e.gas = e.freio = e.mao = false; for (const [id, k] of [['gas', 'gas'], ['freio', 'freio'], ['mao', 'mao']]) { const b = $(id), v = q => { e['b' + k] = q; b.classList.toggle('on', q); }; b.addEventListener('pointerdown', p => { p.preventDefault(); try { b.setPointerCapture(p.pointerId); } catch {} v(true); e.mexeu = true; }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => v(false)); }
  e.soltar = () => { for (const k of ['gas', 'freio', 'mao']) { e['b' + k] = false; $(k).classList.remove('on'); } };
  botao('acao', () => e.acao = true); botao('assalta', () => e.assalta = true);
  botao('pular', () => e.pulo = .14); botao('soco', () => e.soco = true); botao('arma', () => e.troca = true); botao('recarga', () => e.recarrega = true); botao('rende', () => e.rende = true); botao('mirar', () => e.mirar = !e.mirar); botao('visao', () => e.camera = true); botao('farol', () => e.farol = true); botao('bolsa', () => e.roda = true); botao('focar', () => e.focar = true); { let seg = 0; botao('agacha', () => { e.agacha = true; clearTimeout(seg); seg = setTimeout(() => e.deita = true, 420); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) $('agacha').addEventListener(n, () => clearTimeout(seg)); } // toque agacha, segurar deita
  // segurar atira; arrastar com o mesmo dedo mira
  for (const id of ['soco', 'fogo']) { const b = $(id); let d = null; b.addEventListener('pointerdown', p => { try { b.setPointerCapture(p.pointerId); } catch {} if (id === 'fogo') b.classList.add('on'); e.batira = true; d = { id: p.pointerId, ...ponto(p) }; }); b.addEventListener('pointermove', p => { if (d?.id !== p.pointerId) return; const t = ponto(p), s = CONFIG.camera.sensibilidade * .8 * e.sens; e.yaw -= (t.x - d.x) * s; e.pitch = Math.max(-.5, Math.min(1.1, e.pitch + (t.y - d.y) * s * .8)); d.x = t.x; d.y = t.y; e.olhou = performance.now(); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { e.batira = false; b.classList.remove('on'); d = null; }); }
  addEventListener('keydown', k => { if (/^(Arrow|Space)/.test(k.code)) k.preventDefault(); if (k.repeat) return; tecla[k.code] = 1; if (k.code === 'Space') e.pulo = .14; if (k.code === 'KeyF') e.soco = true; if (k.code === 'KeyQ' && !(e.armado && (e.bmira || e.mirar))) e.troca = true; if (k.code === 'KeyZ') e.deita = true; if (k.code === 'KeyV') e.camera = true; if (k.code === 'KeyL') e.farol = true; if (k.code === 'KeyR') e.recarrega = true; if (k.code === 'Escape') e.fecha = true; if (k.code === 'KeyM') e.mapa = true; if (k.code === 'Tab') { k.preventDefault(); e.roda = true; } if (k.code === 'KeyT') e.focar = true; if (k.code === 'KeyG') e.rende = true; if (k.code === 'KeyC') e.agacha = true; if (k.code === 'KeyB') e.cobre = true; if (k.code === 'KeyX') e.assalta = true; if (k.code === 'KeyE' && !(e.armado && (e.bmira || e.mirar))) e.acao = true; });
  addEventListener('keyup', k => { tecla[k.code] = 0; }); addEventListener('blur', () => { for (const k in tecla) tecla[k] = 0; zera(); cam = null; e.bmira = e.matira = false; }); addEventListener('contextmenu', k => k.preventDefault());
  e.ler = () => {
    e.espia = e.armado && (e.bmira || e.mirar) ? (tecla.KeyE ? 1 : 0) - (tecla.KeyQ ? 1 : 0) : 0; e.atira = !!(e.batira || e.matira || tecla.KeyF);
    e.gas = !!(e.bgas || tecla.KeyW || tecla.ArrowUp); e.freio = !!(e.bfreio || tecla.KeyS || tecla.ArrowDown); e.mao = !!(e.bmao || tecla.Space); e.vira = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0) || (Math.abs(e.jx) < .1 ? 0 : Math.sign(e.jx) * Math.pow(Math.abs(e.jx), 1.3));
    let x = (tecla.KeyD || tecla.ArrowRight ? 1 : 0) - (tecla.KeyA || tecla.ArrowLeft ? 1 : 0), y = (tecla.KeyS || tecla.ArrowDown ? 1 : 0) - (tecla.KeyW || tecla.ArrowUp ? 1 : 0), l = Math.hypot(x, y);
    if (l) { x /= l; y /= l; e.mexeu = true; e.x = x; e.y = y; e.forca = 1; e.corre = !!(tecla.ShiftLeft || tecla.ShiftRight); e.trote = !tecla.AltLeft; return; }
    l = Math.hypot(e.jx, e.jy); if (l < .14) { e.x = e.y = e.forca = 0; return; } e.x = e.jx / l; e.y = e.jy / l; e.corre = l > .82; e.trote = l > .6; e.forca = e.corre ? 1 : Math.max(.45, Math.min(1, l / .7));
  };
  return e;
}
