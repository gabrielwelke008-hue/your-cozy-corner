// Provador: o boneco de corpo inteiro num fundo de estúdio, girando no dedo, e ao lado cabelo, pele, roupas e calçados.
// Em casa mostra o que é seu; na loja dá para vestir antes de comprar, e o que não foi pago volta para a prateleira ao sair.
import * as THREE from 'three';

const ABAS = [['cabelo', 'Cabelo', 'cabelos'], ['corCabelo', 'Cor', 'coresCabelo'], ['pele', 'Pele', 'peles'], ['camisa', 'Camisa', 'roupas'], ['calca', 'Calça', 'calcas'], ['sapato', 'Calçado', 'sapatos'], ['moletom', 'Moletom', 'moletons'], ['mascara', 'Máscara', 'mascaras']];
export function criarProvador({ C, r, heroi, traje, vestir, tem, paga, som, dinheiro, aviso, aoFechar }) {
  const $ = i => document.getElementById(i), T = THREE, cena = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 60), v2 = new T.Vector2(); let loja = false, aba = 'camisa', antes = null, volta = null, giro = .35, gira = null, perto = 0, alvoPerto = 0;
  { const c = document.createElement('canvas'); c.width = 8; c.height = 256; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 256); k.addColorStop(0, '#5b4a78'); k.addColorStop(.55, '#c77a78'); k.addColorStop(1, '#2a2233'); g.fillStyle = k; g.fillRect(0, 0, 8, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; cena.background = t; }
  cena.add(new T.HemisphereLight(0xfff2e8, 0x5a4a66, 1.5)); for (const [c, f, x, y, z] of [[0xffe6cc, 3, 1.6, 2.6, 2.6], [0xb59cff, 2.2, -2.6, 1.8, -2], [0xff9a7a, 1.2, 2.6, 1, -2.4]]) { const l = new T.DirectionalLight(c, f); l.position.set(x, y, z); cena.add(l); }
  { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), k = g.createRadialGradient(64, 64, 4, 64, 64, 62); k.addColorStop(0, 'rgba(10,6,16,.75)'); k.addColorStop(1, 'rgba(10,6,16,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); const s = new T.Mesh(new T.PlaneGeometry(1.5, 1.5).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); s.position.y = .003; cena.add(s); }

  const meu = (k, i) => { const q = C[ABAS.find(a => a[0] === k)[2]][i]; return !q[3] || !!traje.tem?.includes(k + i); };
  const abas = () => ABAS.filter(a => loja ? !/^(cabelo|corCabelo|pele)$/.test(a[0]) : !/moletom|mascara/.test(a[0]) || C[a[2]].some((q, i) => meu(a[0], i)));
  const cor = c => '#' + new T.Color(c).getHexString();
  function botao(txt, cls, f, desliga) { const b = document.createElement('button'); b.className = cls; b.textContent = txt; b.disabled = !!desliga; b.addEventListener('click', f); return b; }
  function desenhar() {
    $('pvdin').textContent = dinheiro(tem()); $('pvtit').textContent = loja ? 'Loja de roupas' : 'Seu visual'; alvoPerto = /cabelo|corCabelo|mascara|pele/.test(aba) ? 1 : 0;
    $('pvabas').replaceChildren(...abas().map(([k, n]) => { const b = botao(n, k === aba ? 'on' : '', () => { aba = k; som.clique(); desenhar(); $('pvlista').scrollTop = 0; }); b.setAttribute('aria-pressed', k === aba); return b; }));
    const lista = C[ABAS.find(a => a[0] === aba)[2]], tira = /moletom|mascara/.test(aba), l = lista.map((q, i) => [q, i]).filter(([q, i]) => loja || meu(aba, i));
    $('pvlista').replaceChildren(...(tira ? [cartao('Sem ' + (aba === 'moletom' ? 'moletom' : 'máscara'), null, traje[aba] === null, '', () => { traje[aba] = null; })] : []), ...l.map(([q, i]) => cartao(q[0], aba === 'cabelo' ? cor(C.coresCabelo[traje.corCabelo][2]) : cor(aba === 'pele' ? new T.Color(q[2]).multiply(new T.Color(0xe8b494)) : q[2]), traje[aba] === i, loja ? meu(aba, i) ? 'Sua' : `R$ ${q[3]}` : '', () => { traje[aba] = i; if (aba === 'camisa' && loja) traje.moletom = null; })));
    const i = traje[aba], falta = loja && i !== null && !meu(aba, i), p = $('pvcompra'); p.hidden = !falta; if (falta) { const q = lista[i]; p.textContent = tem() >= q[3] ? `Comprar por R$ ${q[3]}` : `Faltam R$ ${Math.ceil(q[3] - tem())}`; p.disabled = tem() < q[3]; }
  }
  function cartao(nome, c, usa, sub, f) { const b = document.createElement('button'), s = document.createElement('i'), n = document.createElement('span'), e = document.createElement('small'); b.className = usa ? 'usa' : ''; b.setAttribute('aria-pressed', usa); if (c) s.style.background = c; n.textContent = nome; e.textContent = usa && !heroi.corpo.completo ? 'Trazendo…' : usa && !sub ? 'Usando' : sub; b.append(s, n, e); b.addEventListener('click', () => { f(); vestir(); som.pano(); desenhar(); }); return b; }
  $('pvcompra').addEventListener('click', () => { const q = C[ABAS.find(a => a[0] === aba)[2]][traje[aba]]; if (tem() < q[3]) return; paga(q[3]); (traje.tem ??= []).push(aba + traje[aba]); som.caixa(); desenhar(); });
  const o = {
    aberto: false,
    abrir(naLoja) {
      if (o.aberto) return; loja = !!naLoja; aba = loja ? 'camisa' : 'cabelo'; antes = {}; for (const [k] of ABAS) antes[k] = traje[k]; if (loja) traje.moletom = traje.mascara = null; o.aberto = true; $('provador').hidden = false; $('palco').classList.add('provando'); document.exitPointerLock?.();
      const g = heroi.grupo; volta = { pai: g.parent, p: g.position.clone(), r: g.rotation.clone(), v: g.visible, tom: r.toneMapping, q: { ...heroi.quer } }; cena.add(g); g.visible = true; giro = .35; perto = 0; vestir(); desenhar();
    },
    fechar() {
      if (!o.aberto) return; o.aberto = false; if (loja) { for (const [k] of ABAS) if (traje[k] !== null && traje[k] !== undefined && !meu(k, traje[k])) traje[k] = antes[k]; if (traje.moletom === null) traje.moletom = antes.moletom; if (traje.mascara === null) traje.mascara = antes.mascara; }
      const g = heroi.grupo; volta.pai.add(g); g.position.copy(volta.p); g.rotation.copy(volta.r); g.visible = volta.v; r.toneMapping = volta.tom; Object.assign(heroi.quer, volta.q); heroi.mov.usado = false; $('provador').hidden = true; $('palco').classList.remove('provando'); vestir(); aoFechar?.();
    },
    quadro(dt) {
      const g = heroi.grupo; g.position.set(0, 0, 0); if (gira === null) giro += dt * .12; g.rotation.set(0, giro, 0); Object.assign(heroi.quer, { x: 0, z: 0, a: giro }); heroi.atualizar(Math.min(dt, .05), 0, true, 0, 0, 0, 0); g.position.set(0, 0, 0);
      r.getSize(v2); const a = v2.x / v2.y; perto += (alvoPerto - perto) * (1 - Math.exp(-6 * dt)); const lado = a > 1.2 ? .235 : 0, d = 5 - 3.25 * perto, y = .93 + .68 * perto; cam.aspect = a; cam.setViewOffset(v2.x, v2.y, v2.x * lado, a > 1.2 ? 0 : v2.y * .2, v2.x, v2.y); cam.updateProjectionMatrix(); cam.position.set(0, y + .12, d); cam.lookAt(0, y, 0);
      r.setRenderTarget(null); r.toneMapping = T.ACESFilmicToneMapping; r.render(cena, cam);
    },
  };
  heroi.corpo.aoMudar = () => { if (o.aberto) desenhar(); }; const alvo = $('pvgira'); alvo.addEventListener('pointerdown', e => { gira = [e.clientX, e.clientY]; alvo.setPointerCapture(e.pointerId); }); alvo.addEventListener('pointermove', e => { if (!gira) return; const v = $('palco').classList.contains('virado'); giro += (v ? e.clientY - gira[1] : e.clientX - gira[0]) * .011; gira = [e.clientX, e.clientY]; }); for (const n of ['pointerup', 'pointercancel']) alvo.addEventListener(n, () => gira = null);
  $('pvfecha').addEventListener('click', () => { som.clique(); o.fechar(); }); addEventListener('keydown', e => { if (o.aberto && e.key === 'Escape') o.fechar(); });
  return o;
}
