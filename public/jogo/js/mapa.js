// Mapa grande: abre tocando no radar (ou tecla M). Arrasta, aproxima, filtra por tipo e marca destino.
import { BAIRROS, RUAS } from './relevo.js';
export const TIPOS = {
  casa: ['Casa', 'C', '#8fd46a'], posto: ['Posto', 'P', '#f0b13c'], delegacia: ['Delegacia', 'D', '#5a96ff'], armas: ['Armas', 'A', '#e2502f'], comida: ['Lanche', 'L', '#5cc27a'], farmacia: ['Farmácia', 'F', '#f3ede0'], roupas: ['Roupas', 'R', '#6aa9e8'], outras: ['Outras lojas', 'O', '#b79be0'], campo: ['Campo de tiro', 'T', '#7fd0c0'],
};
export const tipoDe = (n, entra) => n === 'ARMAS' ? 'armas' : n === 'FARMÁCIA' ? 'farmacia' : n === 'ROUPAS' ? 'roupas' : entra ? 'comida' : 'outras';
const nomeBonito = n => n[0] + n.slice(1).toLowerCase();

// fundo: desenho pronto da cidade (lado = metros que ele cobre). onde(): posição do jogador.
export function criarMapa({ fundo, lado, lugares, onde, carros, policia, aoFechar }) {
  const $ = i => document.getElementById(i), palco = $('palco'), caixa = $('mapa'), tela = $('mapac'), g = tela.getContext('2d'), liga = { posto: true, delegacia: true, armas: true, comida: true, farmacia: true, roupas: true, outras: false, campo: true }, o = { aberto: false, destino: null }; let cx = 0, cz = 0, z = 1, W = 1, H = 1, rel = null;
  const ponto = p => palco.classList.contains('virado') ? { x: p.clientY, y: innerWidth - p.clientX } : { x: p.clientX, y: p.clientY }, minZ = () => Math.max(.4, Math.min(W, H) / (lado * 1.0)), limita = () => { z = Math.max(minZ(), Math.min(4, z)); const m = lado / 2 - 20; cx = Math.max(-m, Math.min(m, cx)); cz = Math.max(-m, Math.min(m, cz)); };
  const J = () => onde(), dist = l => Math.hypot(l.x - J().x, l.z - J().z);
  function pino(x, y, letra, cor, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = cor; g.fill(); g.lineWidth = 2; g.strokeStyle = '#17120e'; g.stroke(); if (r > 7) { g.fillStyle = '#17120e'; g.font = `700 ${Math.round(r * 1.25)}px Barlow, sans-serif`; g.fillText(letra, x, y + .5); } }
  function rotulo(t, x, y) { g.font = '600 14px Barlow, sans-serif'; const w = g.measureText(t).width + 12; g.fillStyle = '#17120ed9'; g.beginPath(); g.roundRect(x - w / 2, y - 10, w, 20, 6); g.fill(); g.fillStyle = '#fff8ea'; g.fillText(t, x, y + .5); return [x - w / 2, y - 10, w, 20]; }
  function desenhar() {
    if (!o.aberto) return; const d = Math.min(2, devicePixelRatio || 1); W = palco.clientWidth; H = palco.clientHeight; if (tela.width !== Math.round(W * d) || tela.height !== Math.round(H * d)) { tela.width = Math.round(W * d); tela.height = Math.round(H * d); } limita();
    const px = x => W / 2 + (x - cx) * z, py = y => H / 2 + (y - cz) * z, j = J(); g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = '#2f5568'; g.fillRect(0, 0, W, H); g.drawImage(fundo, px(-lado / 2), py(-lado / 2), lado * z, lado * z); g.textAlign = 'center'; g.textBaseline = 'middle';
    // bairros e ruas
    if (z > 1.35) { g.fillStyle = '#fff8eacc'; g.font = `600 ${Math.min(13, 7 * z)}px Barlow, sans-serif`; const n = RUAS.x.length; for (let k = 0; k < n; k++) { const v = (k - (n - 1) / 2) * 62; for (let c = -186; c <= 186; c += 186) { g.fillText(RUAS.z[k], px(c), py(v)); g.save(); g.translate(px(v), py(c)); g.rotate(-Math.PI / 2); g.fillText(RUAS.x[k], 0, 0); g.restore(); } } }
    for (const [b, x, y] of [['praca', 0, 62], ['centro', 124, -186], ['morro', -155, -186], ['vila', -186, 62], ['orla', 186, 0], ['galpoes', 155, 186]]) { g.font = `400 ${Math.max(15, Math.min(30, 17 * z))}px Anton, Impact, sans-serif`; g.lineWidth = 4; g.strokeStyle = '#17120ecc'; g.lineJoin = 'round'; const t = BAIRROS[b].nome.toUpperCase(); g.strokeText(t, px(x), py(y)); g.fillStyle = '#fff3d6'; g.fillText(t, px(x), py(y)); }
    const q = policia(); for (const r of q.quentes) { g.fillStyle = 'rgba(226,60,40,.26)'; g.fillRect(px(r.x - r.lado / 2), py(r.z - r.lado / 2), r.lado * z, r.lado * z); } if (q.busca) { g.beginPath(); g.arc(px(q.busca.x), py(q.busca.z), q.busca.r * z, 0, 7); g.fillStyle = 'rgba(80,140,255,.22)'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#7fb0ff'; g.stroke(); }
    // os mais próximos de cada tipo ganham pino e nome; os outros, só um ponto
    const vis = lugares.filter(l => liga[l.tipo]).map(l => ({ l, d: dist(l), x: px(l.x), y: py(l.z) })).sort((a, b) => a.d - b.d), conta = {}, usados = [], livre = (x, y, w, h) => !usados.some(u => x < u[0] + u[2] && x + w > u[0] && y < u[1] + u[3] && y + h > u[1]), grandes = [];
    for (const v of vis) { const raro = v.l.tipo === 'casa' || v.l.tipo === 'posto' || v.l.tipo === 'delegacia' || v.l.tipo === 'campo' || v.l.tipo === 'armas', n = conta[v.l.tipo] = (conta[v.l.tipo] || 0) + 1; if (v.x < -20 || v.y < -20 || v.x > W + 20 || v.y > H + 20) continue; if (raro || n <= 3 || z > 1.9) grandes.push(v); else pino(v.x, v.y, '', TIPOS[v.l.tipo][2], 3.5); }
    for (const v of grandes.slice().reverse()) pino(v.x, v.y, TIPOS[v.l.tipo][1], TIPOS[v.l.tipo][2], 10);
    if (o.destino) { const a = px(o.destino.x), b = py(o.destino.z); g.setLineDash([8, 6]); g.lineWidth = 3; g.strokeStyle = '#6fe0ff'; g.beginPath(); g.moveTo(px(j.x), py(j.z)); g.lineTo(a, b); g.stroke(); g.setLineDash([]); g.beginPath(); g.arc(a, b, 15, 0, 7); g.stroke(); usados.push(rotulo(`${nomeBonito(o.destino.nome)}, ${Math.round(dist(o.destino))} m`, a, b - 27)); }
    for (const v of grandes) { const t = nomeBonito(v.l.nome); g.font = '600 14px Barlow, sans-serif'; const w = g.measureText(t).width + 12; if (v.l !== o.destino && livre(v.x - w / 2, v.y + 12, w, 20)) usados.push(rotulo(t, v.x, v.y + 22)); }
    for (const c of carros()) { g.fillStyle = '#6fd0e8'; g.beginPath(); g.arc(px(c.x), py(c.z), 7, 0, 7); g.fill(); rotulo('Seu carro', px(c.x), py(c.z) - 18); }
    g.save(); g.translate(px(j.x), py(j.z)); g.rotate(Math.PI - j.a); g.beginPath(); g.moveTo(0, -15); g.lineTo(10, 11); g.lineTo(0, 6); g.lineTo(-10, 11); g.closePath(); g.fillStyle = '#ffffff'; g.strokeStyle = '#17120e'; g.lineWidth = 3; g.stroke(); g.fill(); g.restore();
    const f = $('mlimpa'); f.hidden = !o.destino;
  }
  o.abrir = () => { const j = J(); cx = j.x; cz = j.z; o.aberto = true; caixa.hidden = false; W = palco.clientWidth; H = palco.clientHeight; z = Math.max(minZ(), 1.15); desenhar(); rel = setInterval(desenhar, 200); };
  o.fechar = () => { if (!o.aberto) return; o.aberto = false; caixa.hidden = true; clearInterval(rel); aoFechar?.(); };
  o.desenhar = desenhar; o.vista = () => ({ cx, cz, z });
  const zoom = (k, x = W / 2, y = H / 2) => { const a = cx + (x - W / 2) / z, b = cz + (y - H / 2) / z; z *= k; limita(); cx = a - (x - W / 2) / z; cz = b - (y - H / 2) / z; desenhar(); };
  const dedos = new Map(); let andou = 0, pinca = 0;
  tela.addEventListener('pointerdown', p => { try { tela.setPointerCapture(p.pointerId); } catch {} dedos.set(p.pointerId, ponto(p)); if (dedos.size === 1) andou = 0; pinca = 0; });
  tela.addEventListener('pointermove', p => { const a = dedos.get(p.pointerId); if (!a) return; const b = ponto(p); if (dedos.size === 1) { cx -= (b.x - a.x) / z; cz -= (b.y - a.y) / z; andou += Math.hypot(b.x - a.x, b.y - a.y); } dedos.set(p.pointerId, b); if (dedos.size === 2) { const [m, n] = [...dedos.values()], q = Math.hypot(m.x - n.x, m.y - n.y); andou = 99; if (pinca) zoom(q / pinca, (m.x + n.x) / 2, (m.y + n.y) / 2); pinca = q; } desenhar(); });
  const solta = p => { const a = dedos.get(p.pointerId); dedos.delete(p.pointerId); pinca = 0; if (!a || andou > 9 || p.type !== 'pointerup' || dedos.size) return; const X = cx + (a.x - W / 2) / z, Z = cz + (a.y - H / 2) / z; let m = null, md = 26 / z; for (const l of lugares) if (liga[l.tipo]) { const d = Math.hypot(l.x - X, l.z - Z); if (d < md) { md = d; m = l; } } if (m) o.destino = o.destino === m ? null : m; desenhar(); }; for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, solta);
  tela.addEventListener('wheel', e => { e.preventDefault(); const p = ponto(e); zoom(Math.exp(-e.deltaY * .0015), p.x, p.y); }, { passive: false });
  $('mmais').addEventListener('click', () => zoom(1.5)); $('mmenos').addEventListener('click', () => zoom(1 / 1.5)); $('mfecha').addEventListener('click', o.fechar); $('mlimpa').addEventListener('click', () => { o.destino = null; desenhar(); });
  for (const t in TIPOS) { const b = document.createElement('button'), i = document.createElement('i'); i.style.background = TIPOS[t][2]; b.append(i, TIPOS[t][0]); b.setAttribute('aria-pressed', liga[t]); b.addEventListener('click', () => { liga[t] = !liga[t]; b.setAttribute('aria-pressed', liga[t]); desenhar(); }); $('mfiltros').append(b); }
  return o;
}
