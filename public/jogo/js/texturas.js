// Texturas desenhadas em canvas: nada para baixar.
import * as THREE from 'three';

export function sorteio(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const R = sorteio(5);

export function tela(w, h, desenha, cor = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  desenha(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  if (cor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function granulado(g, w, h, forca) {
  const d = g.getImageData(0, 0, w, h), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const n = (R() - .5) * forca; a[i] += n; a[i + 1] += n; a[i + 2] += n; }
  g.putImageData(d, 0, 0);
}
function manchas(g, w, h, n, cor, r0, r1) {
  for (let i = 0; i < n; i++) {
    const x = R() * w, y = R() * h, r = r0 + R() * (r1 - r0);
    for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
      if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
      const q = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      q.addColorStop(0, cor); q.addColorStop(1, cor.replace(/[\d.]+\)$/, '0)'));
      g.fillStyle = q; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
}

// Relevo: transforma um desenho em tons de cinza (claro = alto) em normal map.
function relevo(n, forca, desenha) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); desenha(g, n);
  const s = g.getImageData(0, 0, n, n).data, o = g.createImageData(n, n), h = (x, y) => s[(((y + n) % n) * n + (x + n) % n) * 4] / 255;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const a = (h(x - 1, y) - h(x + 1, y)) * forca, b = (h(x, y + 1) - h(x, y - 1)) * forca, l = Math.hypot(a, b, 1), i = (y * n + x) * 4; o.data[i] = (a / l * .5 + .5) * 255; o.data[i + 1] = (b / l * .5 + .5) * 255; o.data[i + 2] = (1 / l * .5 + .5) * 255; o.data[i + 3] = 255; }
  g.putImageData(o, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export const relevoAsfalto = () => relevo(512, 1.6, (g, n) => { g.fillStyle = '#888'; g.fillRect(0, 0, n, n); manchas(g, n, n, 40, 'rgba(40,40,40,0.25)', 20, 80); granulado(g, n, n, 150); });
export const relevoCalcada = () => relevo(512, 3, (g, n) => { g.fillStyle = '#aaa'; g.fillRect(0, 0, n, n); granulado(g, n, n, 28); g.fillStyle = '#222'; for (const p of [0, 256]) { g.fillRect(p, 0, 5, n); g.fillRect(0, p, n, 5); } });
export const relevoAgua = () => relevo(256, 2.2, (g, n) => { g.fillStyle = '#777'; g.fillRect(0, 0, n, n); manchas(g, n, n, 90, 'rgba(255,255,255,0.3)', 8, 34); manchas(g, n, n, 90, 'rgba(0,0,0,0.3)', 8, 34); });
export const PLACAS = [['CENTRO', 'Saída 1 km'], ['PRAIA', 'Siga em frente'], ['BAIRRO SOL', 'Próxima saída'], ['POSTO', 'Combustível e lanche']];
export const placas = () => tela(1024, 512, (g) => PLACAS.forEach(([a, b], n) => { const x = (n % 2) * 512, y = (n >> 1) * 256; g.fillStyle = '#f2efe4'; g.fillRect(x, y, 512, 256); g.fillStyle = '#17593c'; g.fillRect(x + 9, y + 9, 494, 238); g.fillStyle = '#fbf8ee'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '78px Anton, Impact, sans-serif'; g.fillText(a, x + 256, y + 98); g.font = '600 42px Barlow, sans-serif'; g.fillText(b, x + 256, y + 190); }));
export const degrade = () => tela(4, 64, (g) => { const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.6, 'rgba(0,0,0,.18)'); q.addColorStop(1, 'rgba(0,0,0,.62)'); g.clearRect(0, 0, 4, 64); g.fillStyle = q; g.fillRect(0, 0, 4, 64); });
// sombra no formato do carro: escura até a borda da lataria e some em um palmo
export const sombraCarro = () => tela(64, 128, (g) => { const im = g.createImageData(64, 128), s = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); }; for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const dx = Math.max(0, Math.abs(x - 31.5) / 32 - .62) / .38, dy = Math.max(0, Math.abs(y - 63.5) / 64 - .8) / .2; im.data[(y * 64 + x) * 4 + 3] = 235 * s(1 - Math.hypot(dx, dy)); } g.putImageData(im, 0, 0); });
export const bola = (c = '0,0,0') => tela(64, 64, (g) => { const q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, `rgba(${c},.85)`); q.addColorStop(.5, `rgba(${c},.5)`); q.addColorStop(1, `rgba(${c},0)`); g.clearRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });

export const asfalto = () => tela(1024, 1024, (g, w, h) => {
  g.fillStyle = '#67635f'; g.fillRect(0, 0, w, h);
  manchas(g, w, h, 40, 'rgba(35,32,30,0.22)', 40, 190); manchas(g, w, h, 30, 'rgba(160,150,138,0.16)', 40, 200);
  g.strokeStyle = 'rgba(28,25,23,.75)';
  for (let i = 0; i < 11; i++) {
    let x = R() * w, y = R() * h, a = R() * 6.3; g.lineWidth = 1 + R() * 2; g.beginPath(); g.moveTo(x, y);
    for (let k = 0; k < 24; k++) { a += (R() - .5) * 1.1; x += Math.cos(a) * 13; y += Math.sin(a) * 13; g.lineTo(x, y); } g.stroke();
  }
  g.fillStyle = 'rgba(45,42,40,.6)'; g.fillRect(620, 180, 170, 240);
  granulado(g, w, h, 40);
});
export const calcada = () => tela(512, 512, (g, w, h) => {
  g.fillStyle = '#b5a793'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `rgba(${R() > .5 ? '255,240,215' : '80,65,50'},${R() * .13})`; g.fillRect(i * 256, j * 256, 256, 256); }
  manchas(g, w, h, 24, 'rgba(75,62,50,0.16)', 15, 80);
  granulado(g, w, h, 26);
  for (const p of [0, 256]) { g.fillStyle = 'rgba(60,50,42,.75)'; g.fillRect(p, 0, 4, h); g.fillRect(0, p, w, 4); g.fillStyle = 'rgba(255,245,225,.25)'; g.fillRect(p + 4, 0, 2, h); g.fillRect(0, p + 4, w, 2); }
});
export const grama = () => tela(512, 512, (g, w, h) => {
  g.fillStyle = '#7d8246'; g.fillRect(0, 0, w, h);
  manchas(g, w, h, 40, 'rgba(165,142,80,0.35)', 20, 100); manchas(g, w, h, 30, 'rgba(55,78,32,0.4)', 20, 90);
  for (let i = 0; i < 9000; i++) { g.strokeStyle = `rgba(${R() > .5 ? '185,185,105' : '50,68,28'},.4)`; const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (R() - .5) * 5, y - 4 - R() * 6); g.stroke(); }
});
export const reboco = (cor) => tela(512, 512, (g, w, h) => {
  g.fillStyle = cor; g.fillRect(0, 0, w, h);
  manchas(g, w, h, 26, 'rgba(70,50,35,0.12)', 30, 130); manchas(g, w, h, 18, 'rgba(255,245,225,0.14)', 30, 130); granulado(g, w, h, 18);
});

// Fachada: 2 janelas por 2 andares. Devolve cor + brilho (vidro reflete, parede não).
export function fachada(cor, estilo) {
  const S = 1024, J = [];
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) J.push(
    estilo === 'tijolo' ? [i * 512 + 156, j * 512 + 110, 200, 290] : estilo === 'faixa' ? [i * 512 + 24, j * 512 + 130, 464, 230] : [i * 512 + 116, j * 512 + 130, 280, 250]);
  const map = tela(S, S, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    if (estilo === 'tijolo') for (let y = 0, k = 0; y < h; y += 16, k++) for (let x = -(k % 2) * 24; x < w; x += 48) {
      g.fillStyle = `rgba(${R() > .5 ? '40,15,8' : '255,190,150'},${R() * .2})`; g.fillRect(x + 1, y + 1, 46, 14);
      g.fillStyle = 'rgba(215,190,165,.35)'; g.fillRect(x, y, 48, 1.5); g.fillRect(x, y, 1.5, 16);
    }
    manchas(g, w, h, 26, 'rgba(60,40,28,0.13)', 40, 200); granulado(g, w, h, 16);
    for (const y of [0, 512]) { g.fillStyle = 'rgba(255,244,224,.4)'; g.fillRect(0, y, w, 14); g.fillStyle = 'rgba(30,18,10,.4)'; g.fillRect(0, y + 14, w, 9); }
    for (const [x, y, a, b] of J) {
      g.fillStyle = 'rgba(25,15,8,.35)'; g.fillRect(x - 6, y - 8, a + 30, b + 26);
      g.fillStyle = '#e6dcc8'; g.fillRect(x - 14, y - 14, a + 28, b + 28);
      const q = g.createLinearGradient(x, y, x + a * .4, y + b); q.addColorStop(0, '#34414a'); q.addColorStop(1, '#6b7f88'); g.fillStyle = q; g.fillRect(x, y, a, b);
      const m = R();
      if (m < .55) { g.fillStyle = m < .25 ? 'rgba(236,220,190,.8)' : 'rgba(176,84,60,.7)'; const z = a * (.18 + R() * .16); g.fillRect(x, y, z, b); g.fillRect(x + a - z, y, z, b); }
      else if (m < .78) { g.fillStyle = 'rgba(232,222,200,.8)'; for (let k = y; k < y + b * (.3 + R() * .5); k += 13) g.fillRect(x, k, a, 9); }
      g.fillStyle = 'rgba(10,8,6,.55)'; g.fillRect(x, y, a, 13); g.fillRect(x, y, 8, b);
      g.fillStyle = '#e6dcc8'; for (let k = 1; k < (estilo === 'faixa' ? 4 : 2); k++) g.fillRect(x + a * k / (estilo === 'faixa' ? 4 : 2) - 5, y, 10, b); g.fillRect(x, y + b * .42, a, 8);
      g.fillStyle = '#f2e8d4'; g.fillRect(x - 24, y + b + 12, a + 48, 16); g.fillStyle = 'rgba(30,18,10,.35)'; g.fillRect(x - 24, y + b + 28, a + 48, 9);
      if (R() < .3) { const s = g.createLinearGradient(0, y + b + 28, 0, y + b + 120); s.addColorStop(0, 'rgba(60,40,28,.35)'); s.addColorStop(1, 'rgba(60,40,28,0)'); g.fillStyle = s; g.fillRect(x + R() * a * .6, y + b + 28, 40, 92); }
    }
  });
  const rough = tela(256, 256, (g) => { g.fillStyle = 'rgb(0,235,0)'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgb(0,30,0)'; for (const [x, y, a, b] of J) g.fillRect(x / 4, y / 4, a / 4, b / 4); }, false);
  const luz = tela(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (const [x, y, a, b] of J) { const q = g.createLinearGradient(0, y / 4, 0, (y + b) / 4); q.addColorStop(0, '#ffd08a'); q.addColorStop(1, '#d9822f'); g.fillStyle = q; g.fillRect(x / 4, y / 4, a / 4, b / 4); g.fillStyle = '#1a0f06'; g.fillRect((x + a / 2) / 4 - 1, y / 4, 2.5, b / 4); g.fillRect(x / 4, (y + b * .42) / 4, a / 4, 2); } });
  const nor = relevo(512, estilo === 'tijolo' ? 2.6 : 2, (g, n) => {
    g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, n, n); if (estilo === 'tijolo') { g.fillStyle = '#555'; for (let y = 0, k = 0; y < n; y += 8, k++) { g.fillRect(0, y, n, 1.6); for (let x = -(k % 2) * 12; x < n; x += 24) g.fillRect(x, y, 1.6, 8); } } granulado(g, n, n, 22);
    g.fillStyle = '#fff'; for (const y of [0, 256]) g.fillRect(0, y, n, 7); for (const [x, y, a, b] of J) { g.fillStyle = '#fff'; g.fillRect(x / 2 - 7, y / 2 - 7, a / 2 + 14, b / 2 + 14); g.fillRect(x / 2 - 12, (y + b) / 2 + 6, a / 2 + 24, 8); g.fillStyle = '#333'; g.fillRect(x / 2, y / 2, a / 2, b / 2); } });
  return { map, rough, luz, nor };
}

// Atlas de lojas: 8 frentes, 2 colunas x 4 linhas.
export const LOJAS = [['BARBEARIA', '#1d2b45', '#f3e9d6'], ['PADARIA', '#d9a441', '#3a2010'], ['MERCADINHO', '#2f6b45', '#f8f0da'], ['LANCHES', '#c23b26', '#ffe9b8'], ['OFICINA', '#4a4a4c', '#ffcf5a'], ['DISCOS', '#7a2f5c', '#ffe0ee'], ['FARMÁCIA', '#efe9dc', '#b32626'], ['ROUPAS', '#e36b2c', '#fff5e2']];
export const LOJAS2 = [['ARMAS', '#23262b', '#ff6a3c'], ['CONVENIÊNCIA', '#b8281c', '#fff3dc'], ['POSTO BAIRRO', '#f0e8d8', '#b8281c']];
export const lojas = (lista = LOJAS, linhas = 4) => tela(2048, linhas * 512, (g) => {
  lista.forEach(([nome, fundo, letra], n) => {
    const X = (n % 2) * 1024, Y = (n >> 1) * 512; g.save(); g.translate(X, Y); g.beginPath(); g.rect(0, 0, 1024, 512); g.clip();
    g.fillStyle = '#5d5047'; g.fillRect(0, 0, 1024, 512); granulado2(g, X, Y);
    g.fillStyle = fundo; g.fillRect(20, 14, 984, 116); g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(20, 130, 984, 14);
    g.fillStyle = letra; g.font = '92px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, 512, 75);
    if (nome === 'OFICINA') { g.fillStyle = '#8f8a80'; g.fillRect(60, 160, 620, 352); for (let y = 160; y < 512; y += 16) { g.fillStyle = 'rgba(20,16,12,.45)'; g.fillRect(60, y, 620, 4); } porta(g, 760); }
    else { vitrine(g, 40, 330, fundo); porta(g, 410); vitrine(g, 654, 330, fundo); }
    g.fillStyle = 'rgba(30,22,16,.5)'; g.fillRect(0, 488, 1024, 24); g.restore();
  });
  function granulado2(g, X, Y) { for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${R() > .5 ? '0,0,0' : '255,235,210'},.08)`; g.fillRect(R() * 1024, R() * 512, 5, 5); } }
  function vitrine(g, x, w, cor) {
    g.fillStyle = '#d8ccb4'; g.fillRect(x, 164, w, 290); const q = g.createLinearGradient(x, 170, x + w, 450); q.addColorStop(0, '#26313a'); q.addColorStop(.5, '#6d8088'); q.addColorStop(1, '#2d373d'); g.fillStyle = q; g.fillRect(x + 12, 176, w - 24, 266);
    for (let i = 0; i < 9; i++) { g.fillStyle = ['#d8a35a', '#b84a32', '#e8dcc0', cor, '#4d6a58'][i % 5]; const b = 24 + R() * 74; g.globalAlpha = .75; g.fillRect(x + 24 + i * (w - 60) / 9, 436 - b, 25, b); } g.globalAlpha = 1;
    g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(x + 60, 176); g.lineTo(x + 130, 176); g.lineTo(x + 60, 442); g.lineTo(x + 12, 442); g.lineTo(x + 12, 350); g.fill();
  }
  function porta(g, x) { g.fillStyle = '#2e241c'; g.fillRect(x, 164, 204, 348); g.fillStyle = '#54666e'; g.fillRect(x + 22, 186, 160, 220); g.fillStyle = '#d6b46a'; g.fillRect(x + 164, 420, 12, 40); }
});

export const lojasAcesas = (lista = LOJAS, linhas = 4) => tela(1024, linhas * 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024); lista.forEach(([nome, , letra], n) => { g.save(); g.translate((n % 2) * 512, (n >> 1) * 256); g.fillStyle = letra; g.globalAlpha = .55; g.font = '46px Anton, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, 256, 37.5); g.globalAlpha = 1; if (nome !== 'OFICINA') for (const x of [26, 333]) { const q = g.createLinearGradient(0, 88, 0, 221); q.addColorStop(0, '#ffcf85'); q.addColorStop(1, '#6b3a14'); g.fillStyle = q; g.fillRect(x, 88, 153, 133); g.fillStyle = 'rgba(20,8,0,.7)'; for (let i = 0; i < 9; i++) { const b = 14 + (i * 37 + n * 13) % 34; g.fillRect(x + 7 + i * 16, 221 - b, 12, b); } } g.restore(); }); });

export const folha = () => tela(128, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let y = 12; y < h; y += 7) { const l = 60 * Math.sin(Math.PI * Math.min(1, .12 + y / h * .9)) + 4; for (const s of [-1, 1]) { g.strokeStyle = ['#5d7a35', '#738c40', '#46632a'][y % 3]; g.lineWidth = 5.5; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * l * .5, y - 5, 64 + s * l, y - 26); g.stroke(); } }
  g.fillStyle = '#a09a55'; g.fillRect(61, 0, 6, h);
});

// Ramo cheio de folhas, quase branco: a cor vem de cada árvore.
export const ramo = () => tela(256, 256, (g, n) => {
  g.clearRect(0, 0, n, n); const r = sorteio(5);
  for (let i = 0; i < 230; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * 104, t = 150 + Math.floor(i / 230 * 80 + r() * 25); g.save(); g.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); g.rotate(a + (r() - .5) * 2); g.fillStyle = `rgb(${t},${t},${t - 12})`; g.beginPath(); g.ellipse(0, 0, 13 + r() * 6, 5.5 + r() * 2.5, 0, 0, 7); g.fill(); g.restore(); }
});
export const petalas = () => tela(256, 256, (g, n) => { g.clearRect(0, 0, n, n); const r = sorteio(6); for (let i = 0; i < 420; i++) { const a = r() * 6.3, d = Math.pow(r(), .7) * 122; g.fillStyle = r() < .5 ? '#fff' : '#d8d8d8'; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 3.4, 2.2, r() * 3, 0, 7); g.fill(); } });

// Céu de fim de tarde com nuvens (panorama 360).
export function ceu(dir, modo = 'tarde') {
  const W = 1024, H = 512, dia = modo === 'dia', noite = modo === 'noite', N = 64, base = new Float32Array(N * N).map(() => R());
  const ru = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const p = (a, b) => base[((b % N + N) % N) * N + (a % N + N) % N]; return (p(xi, yi) * (1 - u) + p(xi + 1, yi) * u) * (1 - v) + (p(xi, yi + 1) * (1 - u) + p(xi + 1, yi + 1) * u) * v; };
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), lim = x => Math.max(0, Math.min(1, x));
  const t = tela(W, H, (g) => {
    const im = g.createImageData(W, H), a = im.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const la = Math.PI * (.5 - y / H), lo = 2 * Math.PI * (x / W - .5), sy = Math.sin(la), cy = Math.cos(la), dx = Math.cos(lo) * cy, dz = Math.sin(lo) * cy;
      const s = dx * dir.x + sy * dir.y + dz * dir.z, k = lim(sy);
      if (dia || noite) {
        let c = dia ? mix([206, 222, 232], [72, 128, 196], Math.pow(k, .55)) : mix([70, 46, 84], [9, 12, 30], Math.pow(k, .42)); if (noite) c = mix(c, [150, 92, 88], Math.pow(1 - k, 14) * .5);
        const lua = lim((s - .9994) * 9000); if (sy > .02) { const px = dx / (sy + .18) * 2.1, pz = dz / (sy + .18) * 2.1; let n = 0, f = 1, m = .5; for (let o = 0; o < 5; o++) { n += ru(px * f + 9, pz * f * 1.5 + 4) * m; f *= 2.1; m *= .5; } const q = lim((n - (dia ? .52 : .5)) * 4.2) * lim(sy * 7);
          c = mix(c, dia ? mix([196, 206, 218], [255, 252, 246], lim(.5 + (n - .55) * 2)) : [54, 42, 70], q * (dia ? .85 : .75)); }
        if (dia) c = mix(c, [255, 255, 246], Math.min(1, Math.pow(lim(s), 90) * .5 + lim((s - .9985) * 1200))); else c = mix(mix(c, [120, 130, 175], Math.pow(lim(s), 160) * .45), [240, 240, 232], lua);
        for (const [q, al, cor] of [[3, .1, dia ? [142, 160, 176] : [30, 25, 48]], [7, .055, dia ? [98, 118, 122] : [18, 15, 32]]]) { const al2 = (ru(Math.cos(lo) * q + 20, Math.sin(lo) * q + 20) * .7 + ru(Math.cos(lo) * q * 4 + 9, Math.sin(lo) * q * 4) * .3) * al * 1.7; if (sy < al2) c = cor; }
        if (sy < 0) c = dia ? [118, 116, 108] : [20, 17, 26]; const i = (y * W + x) * 4; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255; continue;
      }
      let c = k < .22 ? mix([255, 176, 116], [226, 146, 142], k / .22) : mix([226, 146, 142], [92, 100, 158], lim((k - .22) / .55));
      c = mix(c, [255, 214, 150], Math.pow(lim(s), 7) * .75);
      if (sy > .02) { const px = dx / (sy + .18) * 2.1, pz = dz / (sy + .18) * 2.1; let n = 0, f = 1, m = .5; for (let o = 0; o < 5; o++) { n += ru(px * f + 9, pz * f * 1.5 + 4) * m; f *= 2.1; m *= .5; } const q = lim((n - .5) * 4.2) * lim(sy * 7); c = mix(c, mix([158, 104, 138], [255, 188, 138], lim(.35 + s * .7 + (n - .6))), q * .85); }
      c = mix(c, [255, 250, 225], lim((s - .9975) * 900));
      { const s0 = Math.max(0, dx * dir.x + dz * dir.z); for (const [q, al, cor] of [[3, .1, [196, 142, 122]], [7, .055, [138, 98, 104]]]) { const al2 = (ru(Math.cos(lo) * q + 20, Math.sin(lo) * q + 20) * .7 + ru(Math.cos(lo) * q * 4 + 9, Math.sin(lo) * q * 4) * .3) * al * 1.7; if (sy < al2) c = mix(cor, [255, 196, 128], Math.pow(s0, 6) * .7); } }
      if (sy < 0) c = [150, 112, 92];
      const i = (y * W + x) * 4; a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; a[i + 3] = 255;
    } g.putImageData(im, 0, 0);
  });
  t.mapping = THREE.EquirectangularReflectionMapping; return t;
}

// ---- Bairros: pisos, fachadas e detalhes ----
const pedras = (g, n, cor) => { // paralelepípedo: fiadas de pedra com tamanho e tom variados
  const r = sorteio(31), L = 16, h = n / L; for (let y = 0; y < L; y++) { let x = -r() * 20 - 4; const ini = x; while (x < n + 0) { const w = h * (1.25 + r() * .55), W = x + w > n + ini - 10 ? n + ini - x : w; for (const d of [0, n]) { g.fillStyle = cor(r); g.beginPath(); g.roundRect(x + d + 2, y * h + 2, W - 4, h - 4, 7); g.fill(); } if (W !== w) break; x += w; } }
};
export const paralelo = () => tela(512, 512, (g, n) => { g.fillStyle = '#3d3833'; g.fillRect(0, 0, n, n); pedras(g, n, r => { const k = 92 + r() * 58, q = r() * 12; return `rgb(${k + 6},${k + 2 - q * .3},${k - 6 - q * .4})`; }); manchas(g, n, n, 22, 'rgba(30,26,22,0.3)', 30, 120); granulado(g, n, n, 30); });
export const relevoParalelo = () => relevo(512, 3.4, (g, n) => { g.fillStyle = '#1c1c1c'; g.fillRect(0, 0, n, n); pedras(g, n, r => { const k = 150 + r() * 90; return `rgb(${k},${k},${k})`; }); g.filter = 'blur(2px)'; g.drawImage(g.canvas, 0, 0); g.filter = 'none'; granulado(g, n, n, 26); });
const trinca = (g, x, y, p, cor, l = 2) => { let a = R() * 6.3; g.strokeStyle = cor; g.lineWidth = l; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < p; k++) { a += (R() - .5) * 1.2; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); } g.stroke(); };
export const concreto = () => tela(1024, 1024, (g, n) => { // placas largas, junta escura e muita trinca
  g.fillStyle = '#8f8b82'; g.fillRect(0, 0, n, n); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const k = R() * 26 - 13; g.fillStyle = `rgba(${k > 0 ? 255 : 0},${k > 0 ? 250 : 0},${k > 0 ? 235 : 0},${Math.abs(k) / 100})`; g.fillRect(i * 512, j * 512, 512, 512); }
  manchas(g, n, n, 44, 'rgba(48,42,36,0.2)', 30, 170); for (let i = 0; i < 12; i++) trinca(g, R() * n, R() * n, 16 + R() * 20, 'rgba(40,36,32,.8)', 1.5 + R() * 2); g.fillStyle = 'rgba(38,34,30,.85)'; for (const p of [0, 512]) { g.fillRect(p, 0, 9, n); g.fillRect(0, p, n, 9); } granulado(g, n, n, 34); });
export const cimento = () => tela(512, 512, (g, n) => { g.fillStyle = '#a39d91'; g.fillRect(0, 0, n, n); manchas(g, n, n, 34, 'rgba(70,62,52,0.22)', 20, 110); manchas(g, n, n, 14, 'rgba(210,200,184,0.25)', 20, 80); for (let i = 0; i < 9; i++) trinca(g, R() * n, R() * n, 10 + R() * 16, 'rgba(50,44,38,.75)', 1.6); g.fillStyle = 'rgba(60,54,46,.6)'; g.fillRect(0, 0, 5, n); g.fillRect(0, 0, n, 5); g.fillStyle = 'rgba(88,108,52,.55)'; for (let i = 0; i < 70; i++) g.fillRect(R() < .5 ? R() * 8 : R() * n, R() * 9, 3 + R() * 7, 2 + R() * 4); granulado(g, n, n, 30); });
export const portuguesa = () => tela(512, 512, (g, n) => { // calçada portuguesa em ondas, pedrinha por pedrinha
  g.fillStyle = '#8d877b'; g.fillRect(0, 0, n, n); const c = 64, h = n / c; for (let i = 0; i < c; i++) for (let j = 0; j < c; j++) { const v = ((j / c * 2 + Math.sin(i / c * Math.PI * 2) * .3) % 1 + 1) % 1 < .5, k = (v ? 42 : 214) + (R() - .5) * 34; g.fillStyle = `rgb(${k},${k * .985},${k * .95})`; g.fillRect(i * h + .8, j * h + .8, h - 1.6, h - 1.6); } manchas(g, n, n, 16, 'rgba(80,66,50,0.14)', 30, 120); });
export const telha = () => tela(256, 256, (g, n) => { g.fillStyle = '#6e3a24'; g.fillRect(0, 0, n, n); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const X = x * 32, Y = y * 32, k = .8 + R() * .35, q = g.createLinearGradient(X, 0, X + 32, 0); q.addColorStop(0, `rgb(${96 * k},${46 * k},${28 * k})`); q.addColorStop(.45, `rgb(${214 * k},${122 * k},${80 * k})`); q.addColorStop(1, `rgb(${88 * k},${42 * k},${26 * k})`); g.fillStyle = q; g.fillRect(X, Y, 32, 32); g.fillStyle = 'rgba(30,12,6,.55)'; g.fillRect(X, Y + 28, 32, 4); g.fillStyle = 'rgba(255,214,180,.25)'; g.fillRect(X + 8, Y, 14, 3); } manchas(g, n, n, 10, 'rgba(40,34,24,0.3)', 12, 46); granulado(g, n, n, 18); });
// grade de ferro (esquerda) e piso vazado (direita), com fundo transparente
export const grade = () => tela(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = '#fff'; for (let x = 3; x < 128; x += 15.6) g.fillRect(x, 0, 5, 256); g.fillRect(0, 0, 128, 20); g.fillRect(0, 232, 128, 24); for (let y = 2; y < 256; y += 21) g.fillRect(128, y, 128, 11); g.fillRect(128, 0, 9, 256); g.fillRect(247, 0, 9, 256); });
// remendo, buraco, teia de trincas, bueiro
export const defeitos = () => tela(1024, 256, (g) => { g.clearRect(0, 0, 1024, 256);
  g.fillStyle = 'rgba(38,35,33,.86)'; g.beginPath(); g.moveTo(14, 22); g.lineTo(236, 12); g.lineTo(244, 230); g.lineTo(24, 242); g.fill(); for (let i = 0; i < 900; i++) { const k = 30 + R() * 60; g.fillStyle = `rgba(${k},${k},${k},.5)`; g.fillRect(24 + R() * 205, 24 + R() * 200, 2, 2); }
  g.save(); g.translate(384, 128); const buraco = (r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.2832, k = r * (.84 + .16 * Math.sin(i * 2.4) + .08 * Math.sin(i * 5.1)); g.lineTo(Math.cos(a) * k * 1.15, Math.sin(a) * k * .85); } g.fill(); }; buraco(100, 'rgba(120,112,100,.75)'); buraco(88, 'rgba(24,21,19,.95)'); buraco(66, 'rgba(66,54,42,.95)'); for (let i = 0; i < 60; i++) { const a = R() * 6.3, r = R() * 60; g.fillStyle = `rgba(${130 + R() * 60},${120 + R() * 50},${100 + R() * 40},.8)`; g.fillRect(Math.cos(a) * r, Math.sin(a) * r * .7, 5, 4); } g.restore();
  for (let i = 0; i < 26; i++) { g.save(); g.beginPath(); g.rect(520, 8, 240, 240); g.clip(); trinca(g, 640 + (R() - .5) * 150, 128 + (R() - .5) * 150, 12, 'rgba(22,19,17,.85)', 2 + R() * 2); g.restore(); }
  g.save(); g.translate(896, 128); g.fillStyle = 'rgba(30,28,27,.9)'; g.beginPath(); g.arc(0, 0, 106, 0, 7); g.fill(); g.fillStyle = '#5b5752'; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.fill(); g.fillStyle = '#35322f'; for (let y = -70; y < 80; y += 22) for (let x = -80; x < 80; x += 22) if (Math.hypot(x + 7, y + 7) < 80) g.fillRect(x, y, 13, 13); g.restore(); });
export const placasRua = nomes => tela(1024, 1024, (g) => nomes.forEach((t, i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 102; g.fillStyle = '#f3efe4'; g.fillRect(x, y, 512, 100); g.fillStyle = '#17448c'; g.fillRect(x + 7, y + 7, 498, 86); g.fillStyle = '#fbf8ee'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 50px Barlow, sans-serif'; g.fillText(t, x + 256, y + 53, 476); }));

// Fachadas de cada bairro. Um ladrilho = 2 x 2 janelas (6,4 m). A parede é clara para receber a cor do prédio; a janela fica com a própria cor.
export function fachadaBairro(tipo) {
  const S = 1024, J = [], D = { tijolo: [166, 96, 180, 320], pedra: [120, 84, 272, 350], moderno: [40, 150, 432, 300], cru: [176, 150, 160, 180], galpao: [90, 60, 332, 90] }[tipo]; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) if (tipo !== 'galpao' || j === 0) J.push([i * 512 + D[0], j * 512 + D[1], D[2], D[3]]);
  const alt = tipo === 'cru' ? 26 : 16, larg = tipo === 'cru' ? 62 : 46;
  const map = tela(S, S, (g, w, h) => {
    g.fillStyle = { tijolo: '#a65a45', pedra: '#cdc3b0', moderno: '#f0ece4', cru: '#c07650', galpao: '#b4b8b6' }[tipo]; g.fillRect(0, 0, w, h);
    if (tipo === 'tijolo' || tipo === 'cru') for (let y = 0, k = 0; y < h; y += alt, k++) for (let x = -(k % 2) * larg / 2; x < w; x += larg) { const t = R(); g.fillStyle = t < .1 ? 'rgba(40,14,8,.45)' : t > .92 ? 'rgba(255,206,168,.35)' : `rgba(${R() > .5 ? '50,18,10' : '255,190,150'},${R() * .2})`; g.fillRect(x + 1, y + 1, larg - 2, alt - 2); g.fillStyle = tipo === 'cru' ? 'rgba(186,176,162,.85)' : 'rgba(214,194,174,.4)'; g.fillRect(x, y, larg, tipo === 'cru' ? 5 : 1.6); g.fillRect(x, y, tipo === 'cru' ? 4 : 1.6, alt); }
    if (tipo === 'cru') { g.fillStyle = 'rgba(158,152,142,.96)'; for (const y of [0, 512]) g.fillRect(0, y, w, 38); for (const x of [0, 512]) g.fillRect(x, 0, 30, h); for (let i = 0; i < 5; i++) { const x = R() * w, y = R() * h; g.beginPath(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.3, r = 50 + R() * 60; g.lineTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r); } g.fill(); } }
    if (tipo === 'pedra') { for (const x of [0, 512]) { const q = g.createLinearGradient(x, 0, x + 86, 0); q.addColorStop(0, 'rgba(60,48,36,.35)'); q.addColorStop(.2, 'rgba(255,250,236,.55)'); q.addColorStop(.75, 'rgba(255,250,236,.12)'); q.addColorStop(1, 'rgba(50,38,28,.5)'); g.fillStyle = q; g.fillRect(x, 0, 86, h); } for (const y of [0, 512]) { g.fillStyle = 'rgba(255,250,238,.6)'; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(40,30,22,.5)'; g.fillRect(0, y + 46, w, 12); g.fillStyle = 'rgba(60,46,34,.4)'; for (let x = 0; x < w; x += 32) g.fillRect(x + 8, y + 22, 15, 20); } }
    if (tipo === 'moderno') for (const y of [0, 512]) { g.fillStyle = 'rgba(70,74,78,.5)'; g.fillRect(0, y + 100, w, 7); g.fillStyle = 'rgba(120,124,126,.18)'; for (let x = 0; x < w; x += 128) g.fillRect(x, y, 3, 100); }
    if (tipo === 'galpao') { for (let x = 0; x < w; x += 20) { const q = g.createLinearGradient(x, 0, x + 20, 0); q.addColorStop(0, 'rgba(20,24,26,.42)'); q.addColorStop(.45, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(20,24,26,.3)'); g.fillStyle = q; g.fillRect(x, 0, 20, h); } for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, l = 60 + R() * 220, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(126,62,28,.6)'); q.addColorStop(1, 'rgba(126,62,28,0)'); g.fillStyle = q; g.fillRect(x, y, 8 + R() * 34, l); } g.fillStyle = 'rgba(30,30,30,.35)'; g.fillRect(0, 512, w, 6); }
    manchas(g, w, h, 26, 'rgba(50,36,26,0.14)', 40, 200); granulado(g, w, h, 16);
    for (const [x, y, a, b] of J) {
      if (tipo === 'tijolo' || tipo === 'pedra') { g.fillStyle = '#ddd2bd'; g.fillRect(x - 26, y - 44, a + 52, 40); g.fillStyle = 'rgba(255,252,240,.6)'; g.fillRect(x - 26, y - 44, a + 52, 6); g.fillStyle = 'rgba(30,18,10,.5)'; g.fillRect(x - 26, y - 6, a + 52, 6); g.fillStyle = '#ddd2bd'; g.fillRect(x - 24, y + b + 4, a + 48, 22); g.fillStyle = 'rgba(30,18,10,.45)'; g.fillRect(x - 24, y + b + 26, a + 48, 10); }
      const M = { tijolo: '#2b2f33', pedra: '#3b4440', moderno: '#3c4247', cru: '#8d9296', galpao: '#4c5356' }[tipo]; g.fillStyle = M; g.fillRect(x - 6, y - 6, a + 12, b + 12);
      const q = g.createLinearGradient(x, y, x + a * .5, y + b); q.addColorStop(0, tipo === 'moderno' ? '#5b7f92' : '#26333b'); q.addColorStop(.55, tipo === 'moderno' ? '#8fb0bd' : '#4d626c'); q.addColorStop(1, '#2d3b43'); g.fillStyle = q; g.fillRect(x, y, a, b);
      const m = R(); if (tipo !== 'galpao' && m < .5) { g.fillStyle = m < .3 ? 'rgba(232,222,200,.72)' : 'rgba(170,96,70,.6)'; if (m < .16) g.fillRect(x, y, a, b * (.2 + R() * .5)); else { const z = a * (.14 + R() * .16); g.fillRect(x, y, z, b); g.fillRect(x + a - z, y, z, b); } }
      g.fillStyle = 'rgba(8,8,8,.5)'; g.fillRect(x, y, a, 12); g.fillRect(x, y, 7, b); g.fillStyle = M; const n = tipo === 'moderno' ? 3 : tipo === 'galpao' ? 6 : tipo === 'pedra' ? 3 : 2; for (let k = 1; k < n; k++) g.fillRect(x + a * k / n - 4, y, 8, b); if (tipo !== 'moderno') g.fillRect(x, y + b * .5 - 4, a, 9);
      if (tipo === 'cru' && R() < .5) { g.fillStyle = '#cfd2d2'; g.fillRect(x + 20, y + b + 14, 92, 62); g.fillStyle = '#8a8f90'; g.beginPath(); g.arc(x + 50, y + b + 45, 22, 0, 7); g.fill(); }
      if (R() < .35) { const s = g.createLinearGradient(0, y + b + 26, 0, y + b + 116); s.addColorStop(0, 'rgba(46,32,22,.4)'); s.addColorStop(1, 'rgba(46,32,22,0)'); g.fillStyle = s; g.fillRect(x + R() * a * .6, y + b + 26, 46, 90); }
    }
  });
  const rough = tela(256, 256, (g) => { g.fillStyle = 'rgb(0,235,0)'; g.fillRect(0, 0, 256, 256); g.fillStyle = 'rgb(0,26,0)'; for (const [x, y, a, b] of J) g.fillRect(x / 4, y / 4, a / 4, b / 4); }, false);
  const luz = tela(256, 256, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); for (const [x, y, a, b] of J) { const q = g.createLinearGradient(0, y / 4, 0, (y + b) / 4); q.addColorStop(0, '#ffd08a'); q.addColorStop(1, '#d9822f'); g.fillStyle = q; g.fillRect(x / 4, y / 4, a / 4, b / 4); g.fillStyle = '#1a0f06'; g.fillRect((x + a / 2) / 4 - 1, y / 4, 2.5, b / 4); if (tipo !== 'moderno') g.fillRect(x / 4, (y + b * .5) / 4, a / 4, 2); } });
  const nor = relevo(512, 2.4, (g, n) => { g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, n, n); if (tipo === 'tijolo' || tipo === 'cru') { g.fillStyle = '#4c4c4c'; for (let y = 0, k = 0; y < n; y += alt / 2, k++) { g.fillRect(0, y, n, 1.7); for (let x = -(k % 2) * larg / 4; x < n; x += larg / 2) g.fillRect(x, y, 1.7, alt / 2); } } if (tipo === 'galpao') for (let x = 0; x < n; x += 10) { const q = g.createLinearGradient(x, 0, x + 10, 0); q.addColorStop(0, '#555'); q.addColorStop(.5, '#ddd'); q.addColorStop(1, '#555'); g.fillStyle = q; g.fillRect(x, 0, 10, n); } granulado(g, n, n, 20);
    g.fillStyle = '#fff'; if (tipo === 'pedra') for (const p of [0, 256]) { g.fillRect(p, 0, 40, n); g.fillRect(0, p, n, 24); } for (const [x, y, a, b] of J) { if (tipo === 'tijolo' || tipo === 'pedra') { g.fillStyle = '#fff'; g.fillRect(x / 2 - 13, y / 2 - 22, a / 2 + 26, 20); g.fillRect(x / 2 - 12, (y + b) / 2 + 2, a / 2 + 24, 11); } g.fillStyle = '#2a2a2a'; g.fillRect(x / 2, y / 2, a / 2, b / 2); } });
  return { map, rough, luz, nor };
}
