import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { criarMundo, perto, moveis, chaoEm, alturaDe, alturaCarro } from './mundo.js';
import { criarQuebra } from './quebra.js';
import { criarCampo } from './campo.js';
import { criarPostura } from './postura.js';
import { criarEscalada } from './escalada.js';
import { VIA, eixo, mureta } from './rodovia.js';
import { criarFrota } from './veiculos.js';
import { carregarMovimentos } from './movimento.js';
import { Personagem, carregar } from './personagem.js';
import { criarGente } from './gente.js';
import { criarEventos } from './eventos.js';
import { criarCentral } from './central.js';
import { criarPolicia } from './policia.js';
import { criarCameras } from './cameras.js';
import { criarFalas } from './falas.js';
import { criarVozes } from './vozes.js';
import { observar, escuro, linhaLivre } from './sentidos.js';
import { criarCobertura } from './cobertura.js';
import { criarControles } from './controles.js';
import * as FX from './efeitos.js';
import { criarSom } from './som.js';
import { criarTempo } from './tempo.js';
import { criarBandidos } from './bandidos.js';
import { criarPrimeira } from './primeira.js';
import { criarCabine, OLHO } from './cabine.js';
import { bola } from './texturas.js';
import { criarArmas, ARMAS, fotos } from './armas.js';
import { criarMapa, tipoDe } from './mapa.js';
import { criarInteriores } from './interiores.js';

const $ = i => document.getElementById(i), area = $('jogo'), barra = v => $('barra').firstChild.style.width = v + '%';
const respira = () => new Promise(r => setTimeout(r, 30));

async function iniciar(salvo) {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const guarda = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { return null; } };
  let dpr = Math.min(devicePixelRatio, C.qualidade.dprMax); r.setPixelRatio(dpr);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = C.luz.exposicao; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; area.append(r.domElement);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(C.camera.fov, 1, .1, 600), dirSol = new THREE.Vector3(...C.luz.direcao).normalize();
  let img; const tamanho = () => { const w = $('palco').clientWidth, h = $('palco').clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? C.camera.fov + 6 : C.camera.fov; cam.updateProjectionMatrix(); img?.tamanho(); }; addEventListener('resize', tamanho); tamanho();
  FX.nevoaDourada(dirSol); barra(10); await respira();
  await Promise.race([document.fonts.load('92px Anton').catch(() => {}), new Promise(k => setTimeout(k, 2500))]);

  cena.fog = new THREE.Fog(C.luz.neblina, C.luz.neblinaPerto, C.luz.neblinaLonge);
  const sol = new THREE.DirectionalLight(C.luz.sol, C.luz.forcaSol); sol.castShadow = true; sol.shadow.mapSize.setScalar(C.qualidade.sombra); const sc = sol.shadow.camera; sc.left = sc.bottom = -34; sc.right = sc.top = 34; sc.near = 1; sc.far = 190; sol.shadow.bias = -.0006; sol.shadow.normalBias = .04; cena.add(sol, sol.target);
  barra(35); await respira();
  const mundo = criarMundo(cena, dirSol); barra(60); await respira(); const tempo = criarTempo({ r, cena, sol, dirSol, postes: mundo.postes, hora: salvo?.hora ?? 17.6 }); tempo.atualizar(0, 0, 0, null); await respira();
  const [gj, gp, gravado] = await Promise.all([carregar('modelos/personagem.glb'), carregar('modelos/pedestre.glb'), carregarMovimentos('modelos/movimentos.glb')]); barra(90);
  const frota = criarFrota(cena, mundo.vagas), heroi = new Personagem(gj, gravado), som = criarSom(); cena.add(heroi.grupo);
  // Mundo vivo: acontecimentos, central da polícia, falas e pessoas
  const eventos = criarEventos(), central = criarCentral(eventos, t => aviso(t)), falas = criarFalas(cam, $('falas')); criarVozes(som).then(v => falas.vozes = v, () => {}); /* sem as vozes, ficam os balões */ let traje = { camisa: 0, calca: 0, ...(salvo?.traje || {}) };
  // O que dá para ver do jogador agora. Quem conta isso para a polícia é quem viu.
  const descrever = () => { const a = armas.A, mao = armas.naMao(), aberto = veic?.tipo === 'moto', arma = veic && !aberto ? null : a.longa?.id || (mao && !veic ? mao.id : null); return { camisa: C.roupas[traje.camisa][1], calca: C.calcas[traje.calca][1], corpo: 'homem de barba', rosto: 'rosto do jogador', arma, veiculo: veic && { id: veic.id, tipo: veic.tipo, cor: veic.corNome }, aberto }; };
  const vestir = () => { heroi.vestir({ camisa: C.roupas[traje.camisa][2], calca: C.calcas[traje.calca][2] }); }; if (traje.camisa || traje.calca) vestir();
  const gente = criarGente(cena, gp, { eventos, central, falas, som, descrever, guarda });
  const perto1 = new THREE.Group(); cena.add(perto1); const vento = FX.ar(cena); img = FX.criarImagem(r, cena, cam, dirSol, [...vento.esconde, mundo.relva, ...frota.ocultar, ...tempo.esconde, perto1]); img.tamanho();
  // sombra de contato embaixo do boneco e dos pedestres
  const pes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bola(), transparent: true, opacity: .6, depthWrite: false }), gente.lista.length + 1), pm4 = new THREE.Matrix4(); pes.frustumCulled = false; cena.add(pes); let meia = 0;
  $('som').addEventListener('click', () => { $('som').textContent = som.alternar() ? 'Sem som' : 'Som'; });

  const ctl = criarControles(area), J = { x: 0, y: .16, z: 6, vx: 0, vz: 0, vy: 0, a: Math.PI, chao: true, foraT: 0, ...(salvo?.J || {}) }; ctl.yaw = salvo?.yaw ?? 0;
  // dentro = { zona, sala } quando o boneco está em uma loja. passagem = atravessando uma porta.
  let dentro = null, passagem = null, pegouT = 0, fundoLoja = false; const luzI = { value: 0 }, lugar = () => J; FX.luzInterna(heroi.malha.material, luzI);
  frota.som = som; const quebra = criarQuebra({ cena, som, soltar: frota.solta }); frota.cacos = quebra.cacos; frota.derruba = quebra.atropelar; frota.quebraCaixa = (o, vx, vz) => quebra.baterCaixa(o, new THREE.Vector3(vx, 0, vz).multiplyScalar(.12), 9);
  const campo = criarCampo({ cena, mundo, quebra, som, avisar: t => aviso(t), premio: g => { vida.din += g; som.caixa(); } }), postura = criarPostura({ J, ctl, heroi, som, tremer: v => tremor = Math.max(tremor, v), poeira: (x, y, z) => { const c = chaoEm(x, z) < -.05 || campo.dentro(x, z) ? [.5, .38, .26, .2] : [.6, .57, .53, .14]; frota.solta(x + (Math.random() - .5) * .5, y, z + (Math.random() - .5) * .5, (Math.random() - .5) * 1.2, .5 + Math.random() * .6, (Math.random() - .5) * 1.2, -.05, .9 + Math.random() * .6, c, 40, 260); } });
  const cobertura = criarCobertura({ J, postura, heroi, som });
  // Mirar já foca em quem está perto do centro da tela (ameaça primeiro) e acompanha de leve
  let foco = null; function focar() { let m = .34, q = null; for (const p of gente.lista) { if (p.x === undefined || p.x > 1e3 || p.morto || p.chao > 0) continue; const dx = p.x - cam.position.x, dz = p.z - cam.position.z, d = Math.hypot(dx, dz); if (d < 1.5 || d > 55 || !linhaLivre(J.x, J.z, p.x, p.z)) continue; const a = Math.abs(Math.atan2(Math.sin(Math.atan2(-dx, -dz) - ctl.yaw), Math.cos(Math.atan2(-dx, -dz) - ctl.yaw))), mau = p.cop && central.nivel || p.ladrao || p.plano?.tipo === 'brigar', n = a * (mau ? .5 : 1.4); if (n < m) { m = n; q = p; } } foco = q && { p: q, t: 0 }; }
  function seguirFoco(dt) { const f = foco, p = f.p; f.t += dt; const dx = p.x - cam.position.x, dy = 1.3 - cam.position.y, dz = p.z - cam.position.z, h = Math.hypot(dx, dz); if (p.morto || p.chao > 0 || h > 60) { foco = null; return; } const y = Math.atan2(Math.sin(Math.atan2(-dx, -dz) - ctl.yaw), Math.cos(Math.atan2(-dx, -dz) - ctl.yaw)), q = Math.atan2(-dy, h) - ctl.pitch; if (Math.abs(y) > .4) { foco = null; return; } const puxa = f.t < .35 ? 13 : performance.now() - (ctl.olhou || 0) > 120 ? 3.2 : .8, k = 1 - Math.exp(-puxa * dt); ctl.yaw += y * k; ctl.pitch += q * k; }
  const noCampo = () => !veic && campo.dentro(J.x, J.z);
  const armas = criarArmas({ quebra, postura, alvos: campo.alvos, cena, heroi, frota, gente, som, cam, ctl, luzI, aoClarao: tempo.clarao, aoAcertar: (morreu, p) => { pegouT = morreu ? .3 : .12; $('mira').classList.add('pegou'); if (p.cop) crime(morreu ? 'morte_policial' : 'contra_policia', { som: 0, visao: 60, perigo: .9, grave: 1, vitima: p, armado: true }); else if (morreu && !p.ladrao) crime('homicidio', { x: p.x, z: p.z, som: 0, visao: 55, perigo: .85, grave: 1, vitima: p, armado: true }); },
    aoRaio: (o, d, t) => { if (cameras.atingir(o, d, t)) { som.vidro(); aviso('Câmera quebrada'); } },
    aoAtirar: id => { if (!noCampo()) crime('tiros', { tipo: 'tiro', som: (id === 'pistola' ? 85 : 120) * (dentro ? .6 : 1), visao: 60, perigo: .9, grave: .9, armado: true }); for (const v of frota.transito) if (v.rota && Math.hypot(v.x - J.x, v.z - J.z) < 45) v.rota.susto = 4; if (dentro) { dentro.sala.gente.estado = 'escondido'; dentro.zona.medo = FX.relogio.value + 60; assalto = null; chamar(central.ultima, 8); } } }), lojas = criarInteriores(cena, gp, mundo.zonas), cameras = criarCameras(cena, mundo, { eventos, central, descrever }); let assalto = null, zoom = 0, miravaJa = false;
  const crime = (nome, e = {}) => eventos.emitir({ tipo: nome, crime: nome, x: J.x, z: J.z, autor: 'jogador', armado: !!armas.naMao(), ...e });
  globalThis.claude?.hot?.snapshot(() => { const l = lugar(); return { traje, hora: tempo.hora, J: { x: l.x, y: l.y, z: l.z, a: J.a }, yaw: ctl.yaw }; });

  // Altura do piso debaixo do jogador (rua, calçada, teto de carro, caixote...)
  const P = C.mundo.passo, H = C.mundo.quadra / 2, raio = C.jogador.raio;
  function piso(x, z, y) { let h = chaoEm(x, z); for (const l of [perto(x, z), moveis]) for (const b of l) if (b.y > h && x > b.x0 - .15 && x < b.x1 + .15 && z > b.z0 - .15 && z < b.z1 + .15) { const t = alturaDe(b, x, z); if (t > h && t <= y + .32) h = t; } return h; }
  function empurra() {
    for (const l of [perto(J.x, J.z), moveis]) for (const b of l) {
      if (J.y > b.y - .3 || b.porta?.ang > .6) continue; if (b.v?.tipo === 'picape' && J.y > .5) { // dentro da caçamba: as laterais e a cabine seguram; para sair, pula
        const v = b.v, s = Math.sin(v.a), c = Math.cos(v.a), dx = J.x - v.x, dz = J.z - v.z, l = dx * c - dz * s, f = dx * s + dz * c; if (Math.abs(l) < .97 && f > -2.5 && f < -.4) { const alto = J.y > 1.05, l2 = alto ? l : Math.max(-.62, Math.min(.62, l)), f2 = J.y > 1.4 ? f : Math.min(-.84, alto ? f : Math.max(-2.12, f)); J.x = v.x + l2 * c + f2 * s; J.z = v.z - l2 * s + f2 * c; continue; } }
      if (b.v && J.y > .3) { const t = alturaCarro(b, J.x, J.z); if (t > 0 && J.y > t - .34) continue; } if (b.laje && J.y > b.laje.y - .4) { const q = b.laje, r = raio - .05; if (J.x > q.x0 - .2 && J.x < q.x1 + .2 && J.z > q.z0 - .2 && J.z < q.z1 + .2) { J.x = Math.max(q.x0 + r, Math.min(q.x1 - r, J.x)); J.z = Math.max(q.z0 + r, Math.min(q.z1 - r, J.z)); continue; } } const nx = Math.max(b.x0, Math.min(J.x, b.x1)), nz = Math.max(b.z0, Math.min(J.z, b.z1)); let dx = J.x - nx, dz = J.z - nz; const d2 = dx * dx + dz * dz; if (d2 >= raio * raio) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (raio - d) / d; J.x += dx * k; J.z += dz * k; }
      else { const l = [J.x - b.x0, b.x1 - J.x, J.z - b.z0, b.z1 - J.z], i = l.indexOf(Math.min(...l)); if (i === 0) J.x = b.x0 - raio; else if (i === 1) J.x = b.x1 + raio; else if (i === 2) J.z = b.z0 - raio; else J.z = b.z1 + raio; }
    }
    for (const p of gente.lista) { const dx = J.x - p.x, dz = J.z - p.z, d = Math.hypot(dx, dz); if (d < .6 && d > .001 && J.y < 1.6) { J.x += dx / d * (.6 - d); J.z += dz / d * (.6 - d); } }
    const m = mureta(J.x, J.z, raio); if (m) { J.x += m.nx * m.fundo; J.z += m.nz * m.fundo; }
  }
  // Distância livre da câmera até a primeira parede
  function livre(o, d, max) {
    let m = max; for (const b of perto(o.x, o.z)) { if (b.tela || b.y < o.y - .1 && d.y >= 0) continue; if (b.laje && o.y > b.laje.y && o.x > b.x0 && o.x < b.x1 && o.z > b.z0 && o.z < b.z1) { if (d.y < 0) m = Math.min(m, Math.max(.6, (o.y - b.laje.y - .3) / -d.y)); continue; } if (b.porta?.ang > .3 && !fundoLoja || b.x1 - b.x0 < 1.2 && b.z1 - b.z0 < 1.2) continue; let t0 = 0, t1 = m; for (const [p, v, a, z] of [[o.x, d.x, b.x0 - .2, b.x1 + .2], [o.y, d.y, -1, b.y + .2], [o.z, d.z, b.z0 - .2, b.z1 + .2]]) { if (Math.abs(v) < 1e-6) { if (p < a || p > z) t1 = -1; continue; } let q = (a - p) / v, w = (z - p) / v; if (q > w) [q, w] = [w, q]; t0 = Math.max(t0, q); t1 = Math.min(t1, w); } if (t0 < t1 && t0 > 0) m = t0; } return m;
  }

  // Radar
  const mc = document.createElement('canvas'), E = 2.5, MT = 800; mc.width = mc.height = MT * E; { const g = mc.getContext('2d'); g.fillStyle = '#2f5568'; g.fillRect(0, 0, MT * E, MT * E); g.scale(E, E); g.translate(MT / 2, MT / 2);
    g.beginPath(); for (let i = 0; i < 160; i++) { const e = eixo(i * VIA.total / 160); g.lineTo(e.x, e.z); } g.closePath(); g.fillStyle = '#75804a'; g.fill(); g.strokeStyle = '#4b4640'; g.lineWidth = 28; g.stroke(); g.strokeStyle = '#d9a22e'; g.lineWidth = 1.6; g.stroke(); g.fillStyle = '#4b4640'; g.fillRect(-288, -288, 576, 576); for (const q of [-31, 31]) { g.fillRect(q - 8, -360, 16, 720); g.fillRect(-360, q - 8, 720, 16); } g.fillStyle = '#a89a84'; const NQ = C.mundo.raioQuadras; for (let i = -NQ; i <= NQ; i++) for (let j = -NQ; j <= NQ; j++) g.fillRect(i * P - H, j * P - H, 2 * H, 2 * H); for (const [x, z, w, d, t] of mundo.mapa) { g.fillStyle = t === 1 ? '#7d8a4a' : t === 3 ? '#c0503a' : t === 4 ? '#3f6296' : '#6f5f4f'; g.fillRect(x - w / 2, z - d / 2, w, d); } }
  const rg = $('radar').getContext('2d'), mapa = criarMapa({ fundo: mc, lado: MT, onde: () => lugar(), policia: () => ({ quentes: central.quentes(), busca: central.nivel && !central.visto && central.rastro ? { x: central.rastro.x, z: central.rastro.z, r: central.buscaRaio } : null }), carros: () => frota.lista.filter(v => v.mala?.length || v === ultimoCarro && v !== veic), lugares: [{ nome: 'CAMPO DE TIRO', tipo: 'campo', x: campo.x, z: campo.z }, ...mundo.zonas.filter(q => q.tipo === 'posto').map(q => ({ nome: 'POSTO', tipo: 'posto', x: q.x, z: q.z })), ...mundo.zonas.filter(q => q.tipo === 'delegacia').map(q => ({ nome: 'DELEGACIA', tipo: 'delegacia', x: q.x, z: q.frente })), ...mundo.lojas.map(q => ({ ...q, tipo: tipoDe(q.nome, q.entra) }))] });
  $('radar').addEventListener('click', () => mapa.abrir()); $('radar').addEventListener('keydown', e => { if (e.key === 'Enter') mapa.abrir(); });
  function radar(J = lugar()) {
    rg.setTransform(1, 0, 0, 1, 0, 0); rg.fillStyle = '#2f5568'; rg.fillRect(0, 0, 208, 208); rg.translate(104, 104); rg.rotate(ctl.yaw); rg.scale(2.05, 2.05); rg.translate(-J.x, -J.z); rg.drawImage(mc, -MT / 2, -MT / 2, MT, MT);
    rg.fillStyle = '#e8c14f'; for (const c of frota.transito) rg.fillRect(c.x - 2, c.z - 2, 4, 4); rg.fillStyle = '#fff8ea'; for (const p of gente.civis) rg.fillRect(p.x - 1, p.z - 1, 2, 2);
    if (central.nivel && !central.visto && central.rastro) { rg.fillStyle = 'rgba(90,150,255,.25)'; rg.beginPath(); rg.arc(central.rastro.x, central.rastro.z, central.buscaRaio, 0, 7); rg.fill(); }
    { const l = bandidos.cena?.ladrao; if (l && bandidos.cena.fase !== 'chega') { rg.fillStyle = '#ff5a2a'; rg.beginPath(); rg.arc(l.x, l.z, 2.8, 0, 7); rg.fill(); } } // ladrão em fuga
    const pc = FX.relogio.value * 3 % 1 < .5; for (const u of policia.unidades) if (u.estado !== 'livre') { rg.fillStyle = central.nivel > 1 && pc ? '#ff4a3a' : '#5a96ff'; rg.beginPath(); rg.arc(u.v.x, u.v.z, 3, 0, 7); rg.fill(); for (const p of u.pol) { rg.beginPath(); rg.arc(p.x, p.z, 1.8, 0, 7); rg.fill(); } }
    rg.fillStyle = '#6fd0e8'; for (const v of frota.lista) if (v.mala?.length) { rg.beginPath(); rg.arc(v.x, v.z, 3.4, 0, 7); rg.fill(); } // carro com arma guardada
    // lojas de armas (A) e postos (P): se estiver longe, o mais próximo de cada fica na borda
    for (const [tipo, l, c] of [['posto', 'P', '#f0b13c'], ['armas', 'A', '#d8432c'], ['delegacia', 'D', '#5a96ff']]) { const z = mundo.zonas.filter(q => q.tipo === tipo).map(q => [Math.hypot(q.x - J.x, q.z - J.z), q]).sort((a, b) => a[0] - b[0]); z.forEach(([d, q], i) => { if (d > 45 && i) return; const k = Math.min(1, 40 / d); rg.save(); rg.translate(J.x + (q.x - J.x) * k, J.z + (q.z - J.z) * k); rg.rotate(-ctl.yaw); rg.fillStyle = c; rg.beginPath(); rg.arc(0, 0, 6.5, 0, 7); rg.fill(); rg.fillStyle = '#17120e'; rg.font = '700 10px Barlow, sans-serif'; rg.textAlign = 'center'; rg.textBaseline = 'middle'; rg.fillText(l, 0, .6); rg.restore(); }); }
    if (mapa.destino) { const q = mapa.destino, d = Math.hypot(q.x - J.x, q.z - J.z), k = Math.min(1, 42 / d); if (d < 9) { mapa.destino = null; aviso('Você chegou'); } rg.fillStyle = '#6fe0ff'; rg.strokeStyle = '#17120e'; rg.lineWidth = 1.5; rg.beginPath(); rg.arc(J.x + (q.x - J.x) * k, J.z + (q.z - J.z) * k, 5.5, 0, 7); rg.fill(); rg.stroke(); rg.lineWidth = 1; }
    rg.translate(J.x, J.z); rg.rotate(Math.PI - J.a); rg.fillStyle = '#e2502f'; rg.strokeStyle = '#fff'; rg.beginPath(); rg.moveTo(0, -5); rg.lineTo(3.6, 4); rg.lineTo(0, 2.2); rg.lineTo(-3.6, 4); rg.closePath(); rg.fill(); rg.stroke();
  }

  const alvo = new THREE.Vector3(J.x, J.y + C.camera.altura, J.z), dir = new THREE.Vector3(), lado = new THREE.Vector3(); let dist = C.camera.distancia, yS = J.y, lento = 0, quadros = 0, tq = 0;
  // Vida: dinheiro, fome, combustível e o botão de ação
  const vida = { din: C.vida.dinheiro, fome: 100, saude: 100, ...(salvo?.vida || {}) }; let veic = null, ultimoCarro = null, abastece = false, acao = null, avisoT = 0, seco = false, tremor = 0, fov0 = 0;
  const aviso = t => { $('aviso').textContent = t; $('aviso').style.opacity = 1; avisoT = 3; };
  function entrar(v) { cobertura.soltar(); postura.pe(); armas.guardarTudo(); if (v.rota) frota.soltar(v); v.solto = true; v.vx = v.vz = 0; veic = ultimoCarro = v; moveis.splice(moveis.indexOf(v.caixa), 1); $('palco').classList.add('dirigindo'); heroi.grupo.visible = v.tipo === 'moto'; ctl.olhou = 0; seco = false; }
  function sair() {
    const v = veic, vel = Math.hypot(v.vx, v.vz); const [w, l] = v.t.meio, c = Math.cos(v.a), s = Math.sin(v.a), livreEm = (x, z) => ![perto(x, z), moveis].some(q => q.some(b => b.y > .5 && x > b.x0 - .35 && x < b.x1 + .35 && z > b.z0 - .35 && z < b.z1 + .35));
    let p = null; for (const [a, b] of [[w + .55, .1], [-w - .55, .1], [0, -l - .7], [0, l + .7], [w + 1.4, -1], [-w - 1.4, -1]]) { const x = v.x + c * a + s * b, z = v.z - s * a + c * b; if (livreEm(x, z)) { p = [x, z]; break; } } if (vel > 4 && !p) p = [v.x + c * (w + .6), v.z - s * (w + .6)]; if (!p) return aviso('Sem espaço para sair aqui');
    const jvx = v.vx, jvz = v.vz; if (vel > 4) v.embalo = 4; else v.vx = v.vz = 0; moveis.push(v.caixa); veic = null; abastece = false; J.x = p[0]; J.z = p[1]; J.y = yS = chaoEm(J.x, J.z); J.vx = J.vz = J.vy = 0; J.a = v.a; J.chao = true; heroi.grupo.visible = true; heroi.grupo.rotation.set(0, J.a, 0); $('palco').classList.remove('dirigindo'); ctl.soltar(); som.aPe();
    if (vel > 4) { const f = Math.min(1, vel / 30); J.vx = jvx * .8; J.vz = jvz * .8; J.a = Math.atan2(jvx, jvz); J.vy = 1.4; cair(3 + f * 7); som.batida(3 + vel * .25); tremor = .12 + f * .2; const d = Math.max(0, (vel - 6) * 2.4); if (d) ferirJogador(d, null); }
  }
  let tombo = null, acao2 = null, armando = 0; const escala = criarEscalada({ J, heroi, piso, som, tremer: v => tremor = Math.max(tremor, v) });
  // O jogador vira um corpo solto com a velocidade que tinha; giro = cambalhota
  function cair(giro = 0) { postura.pe(); armas.guardarTudo(); escala.soltar(); heroi.grupo.visible = true; heroi.derrubar([J.vx, J.vy, J.vz], giro); tombo = { t: 0, alto: J.vy < -8 }; J.vx = J.vz = J.vy = 0; }
  function andarTombo(dt) {
    const Q = heroi.queda; if (!Q) { tombo = null; return; } tombo.t += dt; const morre = vida.saude <= 0, f = heroi.cair(dt, morre); J.x = heroi.grupo.position.x; J.y = yS = heroi.grupo.position.y; J.z = heroi.grupo.position.z; J.a = heroi.grupo.rotation.y; J.chao = true;
    if (Q.batida > 2.5) { const b = Q.batida; if (tombo.t - (tombo.som || -1) > .22) { som.pouso(Math.min(1, b / 8)); tremor = Math.max(tremor, Math.min(.3, b * .02)); tombo.som = tombo.t; } if (tombo.alto && b > 8) { tombo.alto = false; ferirJogador((b - 7) * 7, null); } Q.batida = 0; }
    if (f === 'cai' && !morre && (Q.quieto > .3 || tombo.t > 6)) Q.levanta(); if (f === 'fim') { tombo = null; heroi.grupo.rotation.set(0, J.a, 0); J.vy = 0; }
  }
  function verAcao() { // o botão muda conforme o lugar
    acao = null; const em = t => mundo.zonas.find(q => q.tipo === t && (q.w ? Math.abs(J.x - q.x) < q.w && Math.abs(J.z - q.z) < q.d : Math.hypot(J.x - q.x, J.z - q.z) < 2.6));
    acao2 = null; if (escala.ativo) { acao = ['Soltar', () => { escala.soltar(); J.solto = .5; }]; const b = $('acao'); b.hidden = false; b.textContent = 'Soltar'; $('assalta').hidden = true; return; } if (tombo) { $('acao').hidden = $('assalta').hidden = true; return; } if (veic) { const parado = Math.hypot(veic.vx, veic.vz) < 1.5; if (em('posto') && veic.furado && parado) acao = ['Trocar pneus R$ 60', () => { if (vida.din < 60) return aviso('Sem dinheiro para os pneus'); paga(60); frota.trocarPneus(veic); aviso('Pneus trocados'); }]; else if (em('posto') && parado && veic.total > .15) { const p = Math.round(40 + veic.total * 110); acao = [`Consertar R$ ${p}`, () => { if (vida.din < p) return aviso('Sem dinheiro para o conserto'); paga(p); frota.consertar(veic); morreuAviso = false; aviso('Carro novo em folha'); }]; } else if (em('posto') && veic.tanque < veic.t.tanque - 1 && !abastece) acao = parado ? ['Abastecer', () => { if (vida.din < C.vida.litro) return aviso('Sem dinheiro para abastecer'); abastece = true; }] : null; else if (abastece) acao = ['Parar bomba', () => abastece = false]; else acao = [parado ? 'Sair' : 'Pular fora', sair]; }
    else if (dentro) {
      const S = dentro.sala, perto = Math.hypot(J.x - S.balcao[0], J.z - S.balcao[1]) < 1.9, limpo = dentro.zona.vazio > FX.relogio.value;
      const [pl, pf] = lojas.local(dentro.zona, J.x, J.z); if (perto && !assalto) acao2 = () => { if (limpo) return aviso('O caixa já está vazio'); if (!armas.naMao()) return sacarPara(); assalto = { t: 0, din: 0, total: (([a, b]) => a + Math.random() * (b - a))(C.assalto[S.nome]) }; if (S.gente.estado === 'normal') S.gente.estado = 'rendido'; crime('assalto', { som: 9, visao: 15, perigo: .6, grave: 1 }); chamar(central.ultima, C.assalto.segundos + 5); };
      if (perto && !assalto && !armas.naMao()) acao = [S.nome === 'armas' ? 'Ver armas' : 'Comprar lanche', () => { if (S.gente.estado !== 'normal') return aviso('O atendente não quer te atender'); S.nome === 'armas' ? lojaArmas() : lojaLanche(); }];
    }
    else if (em('roupas')) acao = ['Ver roupas', lojaRoupas];
    else if (malaPerto()) acao = ['Porta-malas', () => portaMalas(malaPerto())];
    else { let m = null, md = 9; for (const v of frota.lista) { const dx = Math.max(v.caixa.x0 - J.x, 0, J.x - v.caixa.x1), dz = Math.max(v.caixa.z0 - J.z, 0, J.z - v.caixa.z1), d = Math.hypot(dx, dz); if (d < 1.5 && d < md && (!v.rota || v.rota.v < 3) && !(v.guiado && Math.abs(v.vel || 0) > 1.5)) { m = v; md = d; } } let q = null; if (!m) for (const p of gente.civis) { const d = Math.hypot(p.x - J.x, p.z - J.z); if (d < 1.9 && !p.morto && !(p.chao > 0) && (!p.plano || p.plano.tipo === 'encarar') && (!q || d < q[1])) q = [p, d]; } { let a = null, ad = armas.naMao() ? 5 : 2; for (const p of gente.civis) { const d = Math.hypot(p.x - J.x, p.z - J.z); if (d < ad && !p.morto && !(p.chao > 0) && !p.ladrao && !(p.limpo > FX.relogio.value) && ((p.x - J.x) * Math.sin(J.a) + (p.z - J.z) * Math.cos(J.a)) / (d || 1) > .5) { a = p; ad = d; } } if (a) acao2 = () => assaltarPessoa(a); } if (q && !armas.naMao()) acao = ['Falar', () => papo(q[0])]; if (m && !roubo) acao = [m.guiado ? 'Roubar viatura' : m.ligado && !m.rota ? 'Entrar' : m.rota ? 'Roubar carro' : m.trancado ? 'Arrombar carro' : m.tipo === 'picape' ? 'Roubar picape' : m.tipo === 'moto' ? 'Roubar moto' : 'Roubar carro', () => roubar(m)]; }
    const b = $('acao'); b.hidden = !acao; if (acao && b.textContent !== acao[0]) b.textContent = acao[0]; $('assalta').hidden = !acao2;
  }
  function sacarPara() { const A = armas.A; if (!A.curta && !A.longa) return aviso('Para assaltar você precisa de uma arma. Compre na loja marcada com A'); A.quer = A.longa ? 'longa' : 'curta'; armando = 2.5; som.pano(); }
  // Assalto na rua: com arma a pessoa entrega; de mão vazia depende do medo dela
  function assaltarPessoa(p) {
    const arm = !!armas.naMao(); p.limpo = FX.relogio.value + 240; if (arm) armas.A.mira = 1.5; crime('roubo_pessoa', { som: 12, visao: 30, perigo: .5, grave: .75, vitima: p, armado: arm }); p.viu = { oc: central.ultima, fatos: observar(descrever(), 1.5, p.per.atencao), viu: true, contou: false }; gente.lembrar(p, 'roubado', -.8); p.tFala = -9;
    if (!arm && p.per.medo + (1 - p.per.coragem) < .95) { gente.planejar(p, 'brigar'); return gente.falar(p, 'Vem pegar, então!'); } gente.planejar(p, 'render'); gente.falar(p, ['Calma, leva tudo!', 'Não atira, toma!'][Math.floor(Math.random() * 2)]); const g = Math.round(12 + Math.random() * 75); setTimeout(() => { if (p.morto) return; vida.din += g; som.caixa(); aviso(`Você levou R$ ${g}`); }, 900);
  }
  // Porta de loja: basta andar reto na direção dela, para entrar ou sair. A mão vai ao puxador e ela gira.
  function portaSozinha(dt) {
    if (passagem && (passagem.t += dt) > .8) passagem = null; if (veic || ctl.forca < .1) return; let z = dentro?.zona; if (!z) { let md = 3.6; for (const q of mundo.zonas) if (q.porta) { const d = Math.hypot(q.x - J.x, q.z - J.z); if (d < md) { md = d; z = q; } } } if (!z) return;
    const [l, f] = lojas.local(z, J.x, J.z), vf = -J.vz * z.s; if (Math.abs(l) > 1.15 || !(dentro ? f < 2 && vf < -.4 : f > -2.3 && f < .3 && vf > .4)) return;
    if (!dentro) lojas.colocar(z, z.medo > FX.relogio.value ? 'escondido' : 'normal'); if (!z.porta.quer) { z.porta.quer = 1; som.porta(); passagem = { z, t: 0 }; } J.x -= l * z.s * Math.min(1, dt * 4); // alinha com o vão
  }
  // Escolhe a loja mais próxima de cada tipo, fecha portas e sabe se você está dentro
  function cuidarLojas(dt) {
    dentro = lojas.dentroDe(J.x, J.z); fundoLoja = !!dentro && lojas.local(dentro.zona, J.x, J.z)[1] > .9; // lá dentro a câmera não volta para a rua
    img.dentro = !!dentro; luzI.value += ((dentro ? .8 : 0) - luzI.value) * (1 - Math.exp(-6 * dt)); if (assalto && !dentro) assalto = null;
    for (const z of lojas.portas) { const p = z.porta; if (!p.quer || passagem?.z === z || p.segura > FX.relogio.value) continue; const [l, f] = lojas.local(z, J.x, J.z); const [cl, cf] = lojas.local(z, cam.position.x, cam.position.z); if (Math.hypot(l, f - .15) > 1.9 && (cf < 0 || Math.hypot(cl, cf - .15) > 1.9 || Math.hypot(l, f) > 6)) { p.quer = 0; som.porta(); } }
    lojas.mover(dt);
  }
  const semCidade = () => !!dentro && dentro.zona.porta.ang < .01;
  // Só para testes: põe o boneco direto dentro ou fora
  function entrarLoja(z) { lojas.colocar(z, z.medo > FX.relogio.value ? 'escondido' : 'normal'); Object.assign(J, { x: z.x, z: z.frente - z.s * 2.2, y: .16, a: z.s > 0 ? Math.PI : 0, vx: 0, vz: 0 }); ctl.yaw = J.a + Math.PI; alvo.set(J.x, J.y + C.camera.altura, J.z); dist = 1; }
  function sairLoja() { const z = dentro.zona; Object.assign(J, { x: z.x, z: z.z, y: .16, vx: 0, vz: 0 }); dentro = null; }
  function assaltar(dt) {
    const S = dentro.sala, F = C.assalto; if (!armas.naMao() || Math.hypot(J.x - S.balcao[0], J.z - S.balcao[1]) > 3) { if (S.gente.estado === 'rendido') S.gente.estado = 'escondido'; dentro.zona.medo = FX.relogio.value + 60; if (assalto.din) dentro.zona.vazio = FX.relogio.value + F.esperaMinutos * 60; assalto = null; return aviso('Você largou o assalto'); }
    armas.A.mira = .5; const p = Math.min(1, (assalto.t += dt) / F.segundos), g = assalto.total * p - assalto.din; assalto.din += g; vida.din += g; $('roubo').hidden = false; $('rnome').textContent = `Limpando o caixa: R$ ${Math.floor(assalto.din)}`; $('rbarra').style.width = p * 100 + '%'; if (Math.floor(assalto.t * 2) !== Math.floor((assalto.t - dt) * 2)) som.caixa();
    if (p < 1) return; aviso(`Assalto: +R$ ${Math.floor(assalto.din)}. Saia daí!`); som.alarme(); S.gente.estado = 'escondido'; dentro.zona.medo = dentro.zona.vazio = FX.relogio.value + F.esperaMinutos * 60; assalto = null;
  }
  // Painel de compras e do porta-malas. itens: { foto, nome, texto, botoes: [[rótulo, função ou null]] }
  let refaz = null, album = null; const foto = id => (album ??= fotos(r))[id];
  function painel(titulo, monta) { refaz = () => { $('ptit').textContent = titulo; $('pdin').textContent = 'R$ ' + Math.floor(vida.din); $('itens').replaceChildren(...monta().map(i => { const s = document.createElement('section'); if (i.foto) { const m = new Image(); m.src = i.foto; m.alt = ''; s.append(m); } const h = document.createElement('h3'), p = document.createElement('p'); h.textContent = i.nome; p.textContent = i.texto; s.append(h, p); for (const [t, f] of i.botoes) { const b = document.createElement('button'); b.textContent = t; b.disabled = !f; if (f) b.addEventListener('click', () => { f(); refaz?.(); hudT = 0; }); s.append(b); } return s; })); }; refaz(); $('painel').hidden = false; document.exitPointerLock?.(); }
  const fechar = () => { $('painel').hidden = true; refaz = null; }; $('pfecha').addEventListener('click', fechar); $('painel').addEventListener('pointerdown', e => { if (e.target === $('painel')) fechar(); });
  const paga = v => { vida.din -= v; som.caixa(); };
  function lojaArmas() {
    painel('Loja de armas', () => Object.entries(ARMAS).map(([id, T]) => { const tem = [armas.A.curta, armas.A.longa].some(a => a?.id === id), ocupado = armas.A[T.longa ? 'longa' : 'curta'], din = vida.din >= T.preco;
      return { foto: foto(id), nome: T.nome, texto: `${T.onde}. ${armas.A.balas[id]} balas de reserva.`, botoes: [[tem ? 'Você já tem' : ocupado ? (T.longa ? 'Costas ocupadas' : 'Cintura ocupada') : `Comprar R$ ${T.preco}`, !tem && !ocupado && din ? () => { paga(T.preco); armas.por({ id, pente: T.pente }); armas.A.balas[id] += T.caixaBalas; } : null], [`${T.caixaBalas} balas R$ ${T.precoBalas}`, vida.din >= T.precoBalas ? () => { paga(T.precoBalas); armas.A.balas[id] += T.caixaBalas; } : null]] }; }));
  }
  function lojaLanche() { painel(dentro.zona.nome, () => C.lanches.map(([nome, preco, mata]) => ({ nome, texto: `Mata ${mata}% da fome`, botoes: [[vida.fome > 97 ? 'Sem fome' : `R$ ${preco}`, vida.din >= preco && vida.fome <= 97 ? () => { paga(preco); vida.fome = Math.min(100, vida.fome + mata); } : null]] }))); }
  function lojaRoupas() {
    const op = (l, k) => l.map(([nome, , , preco], i) => { const usa = traje[k] === i, id = k + i, tem = !preco || traje.tem?.includes(id); return { nome, texto: usa ? 'Você está usando' : tem ? 'Já é sua' : 'Muda sua descrição para a polícia', botoes: [[usa ? 'Vestida' : tem ? 'Vestir' : `R$ ${preco}`, !usa && (tem || vida.din >= preco) ? () => { if (!tem) { paga(preco); (traje.tem ??= []).push(id); } traje[k] = i; vestir(); som.pano(); } : null]] }; }); painel('Roupas', () => [...op(C.roupas, 'camisa'), ...op(C.calcas, 'calca')]); }
  // Conversa com quem está na rua: cada um responde do seu jeito e lembra depois
  function papo(p) { const f = m => () => { fechar(); gente.conversar(p, m); }; painel(p.nome, () => [{ nome: 'Cumprimentar', texto: p.rel < -.3 ? 'Não parece feliz em te ver' : 'Ser simpático', botoes: [['Oi', f('oi')]] }, { nome: 'Provocar', texto: 'Pode dar briga', botoes: [['Provocar', f('provocar')]] }, { nome: 'Pedir desculpa', texto: 'Se vocês já discutiram', botoes: [['Desculpa', f('desculpa')]] }]); }
  // Porta-malas: só de carro que já é seu, chegando por trás
  function malaPerto() { return frota.lista.find(v => v.tipo !== 'moto' && v.ligado && !v.rota && !v.guiado && Math.hypot(J.x - v.x + Math.sin(v.a) * (v.t.meio[1] + .5), J.z - v.z + Math.cos(v.a) * (v.t.meio[1] + .5)) < 1.05); }
  function portaMalas(v) {
    v.mala ??= []; som.porta(); painel('Porta-malas', () => { const l = []; for (const q of ['curta', 'longa']) { const a = armas.A[q]; if (a) l.push({ foto: foto(a.id), nome: ARMAS[a.id].nome, texto: 'Com você', botoes: [[v.mala.length >= C.portaMalas ? 'Sem espaço' : 'Guardar no carro', v.mala.length >= C.portaMalas ? null : () => { v.mala.push(armas.tirar(q)); som.pano(); }]] }); }
      v.mala.forEach((a, i) => { const T = ARMAS[a.id], cheio = armas.A[T.longa ? 'longa' : 'curta']; l.push({ foto: foto(a.id), nome: T.nome, texto: 'No porta-malas', botoes: [[cheio ? (T.longa ? 'Costas ocupadas' : 'Cintura ocupada') : 'Pegar', cheio ? null : () => { v.mala.splice(i, 1); armas.por(a); som.pano(); }]] }); }); return l.length ? l : [{ nome: 'Vazio', texto: 'Compre uma arma e guarde aqui. O carro com arma aparece em azul no radar.', botoes: [] }]; });
  }
  function hudArmas() {
    const A = armas.A, a = armas.naMao(), tem = A.curta || A.longa, ativo = A.quer && A[A.quer]; $('arma').hidden = !tem || !!refaz; $('fogo').hidden = !a; $('recarga').hidden = !a || !(a.pente < ARMAS[a.id].pente && A.balas[a.id] > 0); { const c = !veic && !refaz && !tombo && !escala.ativo && !dentro && postura.modo !== 'deita' && (cobertura.ativo || (a || central.nivel) && cobertura.achar(-Math.sin(ctl.yaw), -Math.cos(ctl.yaw))); $('cobre').hidden = !c; $('cobre').classList.toggle('fixo', !!cobertura.ativo); } $('agacha').hidden = !!refaz || !!tombo || !!escala.ativo; $('agacha').classList.toggle('fixo', postura.modo !== 'pe'); $('mira').hidden = !a; $('mirar').hidden = !a; $('mirar').classList.toggle('fixo', ctl.mirar); ctl.armado = !!a; if (!a) ctl.mirar = false; $('muni').hidden = !a; $('palco').classList.toggle('armado', !!a); const n = a ? 'Atirar' : 'Soco'; if ($('soco').textContent !== n) $('soco').textContent = n;
    const l = [null, ...(A.curta ? ['curta'] : []), ...(A.longa ? ['longa'] : [])], px = l[(l.indexOf(A.quer) + 1) % l.length], t = px ? 'Sacar ' + { pistola: 'pistola', doze: '12', fuzil: 'fuzil' }[A[px].id] : 'Guardar'; if ($('arma').textContent !== t) $('arma').textContent = t; if (a) { const b = $('muni').firstChild, c = $('muni').lastChild, r = A.recarga > 0; b.textContent = r ? '' : ativo.pente; c.textContent = r ? 'Carregando' : ` / ${A.balas[ativo.id]}`; $('muni').classList.toggle('pouca', ativo.pente <= ARMAS[ativo.id].pente * .25); }
  }
  // Roubo: puxar o motorista, arrombar carro trancado e fazer ligação direta. Afastou, cancelou.
  let roubo = null;
  function roubar(v) {
    const F = C.roubo; if (v.ligado && !v.rota && !v.guiado) return entrar(v); const passos = v.rota ? [['Tirando o motorista', F.puxar]] : v.guiado ? [['Roubando a viatura', 1.4]] : [...(v.trancado ? [['Arrombando', F.arrombar]] : []), ['Ligação direta', F.ligacao]]; roubo = { v, passos, i: 0, t: 0, x: J.x, z: J.z }; if (v.rota) { v.rota.v = 0; v.rota.preso = true; }
  }
  function andarRoubo(dt) {
    const r = roubo; if (!r) return; $('roubo').hidden = false; if (Math.hypot(J.x - r.x, J.z - r.z) > 1.1 || veic) { if (r.v.rota) r.v.rota.preso = false; roubo = null; aviso('Roubo cancelado'); return; }
    J.a += Math.atan2(Math.sin(Math.atan2(r.v.x - J.x, r.v.z - J.z) - J.a), Math.cos(Math.atan2(r.v.x - J.x, r.v.z - J.z) - J.a)) * (1 - Math.exp(-10 * dt)); const [nome, dur] = r.passos[r.i]; r.t += dt; $('rnome').textContent = nome; $('rbarra').style.width = Math.min(100, r.t / dur * 100) + '%'; if (Math.floor(r.t / .7) !== Math.floor((r.t - dt) / .7)) heroi.soco();
    if (r.t < dur) return; r.t = 0; r.i++; if (nome === 'Arrombando') { r.v.trancado = false; r.v.alarme = 5; som.vidro(); som.alarme(); crime('arrombamento', { som: 38, visao: 40, perigo: .15, grave: .5 }); } if (r.i < r.passos.length) return; som.partida(); const v = r.v; roubo = null; $('roubo').hidden = true;
    let dono = null; const era = v.rota ? 1 : v.guiado ? 2 : 0; if (era === 2) policia.perder(v); if (v.rota) { dono = gente.expulsar(v.x + Math.cos(v.a) * 1.7, v.z - Math.sin(v.a) * 1.7, v.a + Math.PI, J); v.rota.v = 0; } v.ligado = true; entrar(v); aviso('Veículo roubado'); crime('roubo_carro', { som: era ? 26 : 7, visao: era ? 45 : 30, perigo: era ? .4 : .1, grave: era ? .75 : .45, vitima: dono }); if (dono) dono.viu = { oc: central.ultima, fatos: observar(descrever(), 1.5, dono.per.atencao), viu: true, contou: false }; if (era === 2) policia.flagrante('contra_policia', 5);
  }
  // Saúde, prisão e recomeço
  let dorT = 0, semDor = 99, parado = 0; const chamadas = [];
  // Atendente liga depois que você sai da frente dele (ou quando o alarme silencioso toca)
  function chamar(oc, seg) { if (!oc || chamadas.some(q => q.oc === oc)) return; chamadas.push({ t: seg, oc, z: dentro.zona, fatos: observar(descrever(), 2.5, .8) }); }
  function ferirJogador(d, de) { if (parado) return; vida.saude -= d * (veic && veic.tipo !== 'moto' ? .5 : 1); semDor = 0; dorT = 1; tremor = Math.max(tremor, .08); som.dor(); if (vida.saude <= 0) { vida.saude = 0; if (!veic && !tombo) { J.vy = .8; J.vx = de ? (J.x - de.x) * .15 : J.vx; J.vz = de ? (J.z - de.z) * .15 : J.vz; cair(-1.2); } fim('Você apagou', `Hospital: R$ ${Math.floor(vida.din * .1)}`, () => { vida.din *= .9; vida.saude = 100; recomecar(); }); } }
  function prender(rendeu) { if (parado) return; const n = central.nivel, multa = Math.floor(Math.min(vida.din, vida.din * (rendeu ? .08 : .15) + n * (rendeu ? 25 : 60))); fim('Você foi preso', `Fiança: R$ ${multa}${armas.A.curta || armas.A.longa ? '. As armas ficaram na delegacia' : ''}`, () => { vida.din -= multa; for (const q of ['curta', 'longa']) if (armas.A[q]) armas.tirar(q); for (const k in armas.A.balas) armas.A.balas[k] = 0; vida.saude = Math.max(60, vida.saude); recomecar(); }); }
  function fim(t, p, f) { parado = 1; fechar(); mapa.fechar(); assalto = null; roubo = null; passagem = null; $('fimt').textContent = t; $('fimp').textContent = p; $('fim').classList.add('on'); fimF = f; fimT = 0; } let fimF = null, fimT = 0;
  function recomecar() { cobertura.soltar(); foco = null; postura.pe(); if (veic) { const v = veic; v.vx = v.vz = 0; moveis.push(v.caixa); veic = null; heroi.grupo.visible = true; $('palco').classList.remove('dirigindo'); ctl.soltar(); som.aPe(); } armas.guardarTudo(); escala.soltar(); if (heroi.queda) { heroi.queda.devolve(); heroi.queda = null; } heroi.mix = 0; tombo = null; central.limpar(); policia.recolher(); chamadas.length = 0; Object.assign(J, { x: 0, z: 6, y: .16, a: Math.PI, vx: 0, vz: 0, vy: 0, chao: true }); yS = J.y; ctl.yaw = 0; alvo.set(J.x, J.y + C.camera.altura, J.z); heroi.grupo.rotation.set(0, J.a, 0); }
  // Soco acerta quem está na frente
  function socar() { for (const p of gente.lista) { if (p.chao > 0 || p.x === undefined) continue; const dx = p.x - J.x, dz = p.z - J.z, d = Math.hypot(dx, dz); if (d > 1.45 || (dx * Math.sin(J.a) + dz * Math.cos(J.a)) / (d || 1) < .45) continue; som.soco(); if (p.cop) { gente.ferir(p, 12, J, true); crime('contra_policia', { som: 8, visao: 35, perigo: .3, grave: .8, vitima: p }); } else { gente.ferir(p, p.ladrao ? 101 : 18, J, true); if (!p.ladrao) crime('agressao', { som: 10, visao: 30, perigo: .25, grave: .5, vitima: p }); if (!p.ladrao) p.viu = { oc: central.ultima, fatos: observar(descrever(), 1, p.per.atencao), viu: true, contou: false }; } break; } }
  function mundoVivo(dt) {
    J.veic = veic; J.dentro = dentro; J.naMao = !!armas.naMao() && !veic && !noCampo(); J.peito = veic ? 1.4 : postura.peito; J.mirando = J.naMao && armas.A.mira > 0; central.atualizar(dt, J); cameras.atualizar(dt, J); if (!parado) policia.atualizar(dt, J); gente.fechar(); falas.atualizar(dt);
    for (let i = chamadas.length; i--;) { const q = chamadas[i]; if ((q.t -= dt) <= 0) { chamadas.splice(i, 1); central.relatar(q.oc, q.fatos, 'atendente', q.z.nome); } }
    semDor += dt; if (semDor > C.saude.volta && vida.saude < 100) vida.saude = Math.min(100, vida.saude + C.saude.porSegundo * dt); if (dorT > 0) { dorT = Math.max(0, dorT - dt * 1.6); $('dor').style.opacity = dorT * .8; }
    if (parado) { fimT += dt; if (fimF && fimT > 1.4) { fimF(); fimF = null; } if (fimT > 2.6) { parado = 0; $('fim').classList.remove('on'); } }
  }
  let estT = '';
  function hudPolicia() {
    const n = central.nivel, busca = n && !central.visto, k = n + '|' + busca + '|' + (n ? central.procuram() : ''); $('saude').style.width = vida.saude + '%'; $('rende').hidden = !(n >= 2 && central.visto && !veic && !armas.naMao() && !policia.rendido() && !parado && policia.unidades.some(u => u.pol.some(p => Math.hypot(p.x - J.x, p.z - J.z) < 22))); if (k === estT) return; estT = k;
    $('estrelas').hidden = $('procura').hidden = !n; if (!n) return; $('estrelas').innerHTML = '<i>' + '★'.repeat(n) + '</i>' + '★'.repeat(6 - n); $('estrelas').classList.toggle('busca', !!busca); $('procura').textContent = `${busca ? 'Procuram' : 'Te viram'}: ${central.procuram()}`;
  }
  const policia = criarPolicia({ delegacias: mundo.zonas.filter(q => q.tipo === 'delegacia'), cena, frota, gente, central, cameras, eventos, falas, som, descrever, lojas, tracar: (ax, ay, az, bx, by, bz) => { const ok = armas.bala(ax, ay, az, bx, by, bz); const d = Math.hypot(bx - J.x, bz - J.z); if (d < 5) som.zunido(1 - d / 6); return ok; }, relogio: FX.relogio, ferir: ferirJogador, prender, avisar: aviso }); gente.aoBater = (p, d) => ferirJogador(d, p);
  $('hora').addEventListener('click', () => { tempo.pular(); $('hora').textContent = tempo.texto(); });
  const bandidos = criarBandidos({ gente, frota, zonas: mundo.zonas, eventos, som, vida, avisar: aviso }); let hudT = 0;
  function viver(dt) {
    vida.fome = Math.max(0, vida.fome - dt * 100 / (C.vida.fomeMinutos * 60)); if (avisoT > 0 && (avisoT -= dt) <= 0) $('aviso').style.opacity = 0;
    if (abastece) { const p = mundo.zonas.some(q => q.tipo === 'posto' && Math.abs(J.x - q.x) < q.w && Math.abs(J.z - q.z) < q.d), l = Math.min(9 * dt, veic.t.tanque - veic.tanque, vida.din / C.vida.litro); veic.tanque += l; veic.sujo = Math.max(0, (veic.sujo || 0) - dt * .3); vida.din -= l * C.vida.litro; seco = false; if (l < 1e-4 || veic.tanque > veic.t.tanque - .05 || !p) { abastece = false; if (p) aviso(vida.din < 1 ? 'O dinheiro acabou' : 'Tanque cheio'); } }
    if (assalto) assaltar(dt); else if (!roubo) $('roubo').hidden = true;
    if ((hudT -= dt) > 0) return; hudT = .1; verAcao(); hudArmas(); hudPolicia(); mundo.brilhar(); escuro.v = tempo.noite; if ($('hora').textContent !== tempo.texto()) $('hora').textContent = tempo.texto(); if (refaz) $('acao').hidden = true; $('din').textContent = 'R$ ' + Math.floor(vida.din); $('fome').style.width = vida.fome + '%'; if (veic) { $('tanque').style.width = veic.tanque / veic.t.tanque * 100 + '%'; }
  }
  // Conta-giros
  const gq = $('giro').getContext('2d'); let rpmS = 1; function contagiros() {
    const v = veic, k = Math.min(1, Math.abs(v.vel || 0) / v.t.max), n = v.tipo === 'moto' ? 5 : 6, m = Math.min(n - 1, Math.floor(k * n)), alvo = v.tanque <= 0 ? 0 : k < .01 ? 1 + (ctl.gas ? 3 : 0) : 2.2 + (k * n - m) * 4.6 + (m ? .6 : -1); rpmS += (alvo - rpmS) * .35; const g = gq, A = q => Math.PI * (.8 + q / 8 * 1.4);
    g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 150, 150); g.translate(75, 75); g.fillStyle = 'rgba(18,12,10,.5)'; g.beginPath(); g.arc(0, 0, 72, 0, 7); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 13px Barlow, sans-serif';
    for (let i = 0; i <= 40; i++) { const a = A(i / 5), t = i % 5 ? 5 : 10; g.strokeStyle = i > 33 ? '#ff4a32' : '#fff8ea'; g.lineWidth = i % 5 ? 1.2 : 2.4; g.beginPath(); g.moveTo(Math.cos(a) * 68, Math.sin(a) * 68); g.lineTo(Math.cos(a) * (68 - t), Math.sin(a) * (68 - t)); g.stroke(); if (!(i % 5)) { g.fillStyle = i > 33 ? '#ff6a52' : '#fff8ea'; g.fillText(i / 5, Math.cos(a) * 49, Math.sin(a) * 49); } }
    const a = A(Math.min(8, rpmS)); g.strokeStyle = '#ff5a3c'; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(Math.cos(a) * -8, Math.sin(a) * -8); g.lineTo(Math.cos(a) * 58, Math.sin(a) * 58); g.stroke(); g.fillStyle = '#fff8ea'; g.beginPath(); g.arc(0, 0, 4.5, 0, 7); g.fill(); g.font = '30px Anton, Impact, sans-serif'; g.fillText(Math.round(Math.hypot(v.vx, v.vz) * 3.6), -4, 33); g.font = '600 13px Barlow, sans-serif'; g.fillText('km/h', -4, 55); g.fillStyle = '#ff6a52'; g.font = '18px Anton, Impact, sans-serif'; g.fillText(v.vel < -.3 ? 'R' : Math.abs(v.vel) < .3 ? 'N' : m + 1, 0, -26);
  }
  const primeira = armas.A.visor = criarPrimeira({ cena: perto1, cam, frota, luzI, clarao: tempo.clarao }); let bamba = 0, passoC = 0, voltaArma = null, miraT = 0, naMira = null, gapA = 0; let emPrimeira = guarda('jogo-tiro2') === '1', fp = false; const verTiro = () => { const A = armas.A, a = A.quer && A[A.quer]; return !!a && emPrimeira && !veic && !parado && !tombo && !roubo && !refaz && A.w[A.quer] > .35; };
  const cabine = criarCabine(perto1, $('giro')); let porDentro = guarda('jogo-camera') === '1', olho = new THREE.Vector3();
  let morreuAviso = false, raspaT = 0, semBater = 9, combo = 0, ultimo = -9;
  // Um passo dirigindo
  function guiar(dt) {
    const v = veic, e = { gas: ctl.gas && !abastece, freio: ctl.freio, mao: ctl.mao, x: ctl.vira }; v.freando = e.freio || e.mao; const b = frota.dirigir(v, e, dt); if (b > 2.5) { if (b > 6) eventos.emitir({ tipo: 'batida', x: v.x, z: v.z, som: 20 + b * 2, visao: 45, perigo: .2, grave: .35, autor: 'jogador' }); som.batida(b); if (b > 7) som.estilhaco(b); if (b > 13) ferirJogador((b - 11) * 1.5, null); tremor = Math.min(.5, b * .024); }
    raspaT += dt; if (b > .8) { semBater = 0; combo = 0; } else semBater += dt; if (raspaT - ultimo > 6) combo = 0;
    const fi = frota.fininho(v, raspaT); if (fi && semBater > .3) { combo = Math.min(5, combo + 1); ultimo = raspaT; const g = Math.round((12 - fi * 7) * combo); vida.din += g; aviso(`Fininho ${combo > 1 ? combo + 'x ' : ''}+R$ ${g}`); som.soco(); }
    if (v.tanque <= 0 && !seco) { seco = true; aviso('Acabou a gasolina'); } J.x = v.x; J.z = v.z; J.y = v.y; J.a = v.a; J.vx = v.vx; J.vz = v.vz; yS = v.y;
    const vel = Math.hypot(v.vx, v.vz); if (vel > 4) for (const p of gente.lista) { const dx = p.x - v.x, dz = p.z - v.z, f = dx * Math.sin(v.a) + dz * Math.cos(v.a), l = dx * Math.cos(v.a) - dz * Math.sin(v.a); if (Math.abs(f) < v.t.meio[1] + .3 && Math.abs(l) < v.t.meio[0] + .25 && !(p.chao > 0)) { p.empurrao = [v.vx * .75 + Math.cos(v.a) * l * 1.5, 1.2 + Math.min(4.5, vel * .16), v.vz * .75 - Math.sin(v.a) * l * 1.5]; if (vel > 7) gente.ferir(p, (vel - 5) * 5.5, J, vel < 17); if (!(p.chao > 0)) gente.derrubar(p); p.empurrao = null; som.pouso(.8); crime(p.cop ? p.morto ? 'morte_policial' : 'contra_policia' : p.morto ? 'homicidio' : 'atropelamento', { x: p.x, z: p.z, som: 18, visao: 50, perigo: .45, grave: .85, vitima: p }); } }
    if (v.tipo === 'moto') { const s = Math.sin(v.rola); heroi.grupo.position.set(v.x - Math.sin(v.a) * .3 - Math.cos(v.a) * s * .1, v.y - .13, v.z - Math.cos(v.a) * .3 + Math.sin(v.a) * s * .1); heroi.grupo.rotation.set(v.incl, v.a, v.rola); heroi.pilotar(dt); armas.posar(dt, 0, 0, 0); }
    som.solo(vel > 2 ? v.solo : 'asfalto', vel); if (v.morreu && !morreuAviso) { morreuAviso = true; aviso('O motor morreu. Pegue outro carro'); } if (!v.morreu) morreuAviso = false; som.dirigindo(v.vel, v.t.max, e.gas && v.tanque > 0, v.canta, v.tipo === 'moto');
    // a câmera segue a direção do movimento: no drift dá para ver o carro de lado
    if (frota.dentro) { if (performance.now() - (ctl.olhou || 0) > 700) { const d = v.a + Math.PI - v.dir * .3 - ctl.yaw; ctl.yaw += Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-14 * dt)); ctl.pitch += (.07 - ctl.pitch) * (1 - Math.exp(-6 * dt)); } } else if (performance.now() - (ctl.olhou || 0) > 1100) { const m = vel > 3 && v.vel > 0 ? Math.atan2(v.vx, v.vz) : v.a, q = v.a + Math.atan2(Math.sin(m - v.a), Math.cos(m - v.a)) * .55 + Math.PI, d = Math.atan2(Math.sin(q - ctl.yaw), Math.cos(q - ctl.yaw)); ctl.yaw += d * (1 - Math.exp(-(1.2 + Math.min(vel, 20) * .16) * dt)); ctl.pitch += (.2 - ctl.pitch) * (1 - Math.exp(-2 * dt)); }
    return vel;
  }
  function passo(dt) {
    ctl.ler(); if (ctl.fecha) { ctl.fecha = false; fechar(); mapa.fechar(); } if (ctl.mapa) { ctl.mapa = false; if (mapa.aberto) mapa.fechar(); else if (!refaz) { document.exitPointerLock?.(); mapa.abrir(); } } if (refaz || mapa.aberto) { ctl.gas = ctl.mao = false; ctl.vira = 0; ctl.freio = !!veic && Math.abs(veic.vel) > 1 && veic.vel > 0; ctl.forca = ctl.x = ctl.y = ctl.pulo = 0; ctl.soco = ctl.acao = ctl.atira = ctl.troca = false; } if (ctl.troca) { ctl.troca = false; if (!veic && !assalto) armas.trocar(); hudT = 0; } if (ctl.recarrega) { ctl.recarrega = false; armas.recarregar(); }
    if (parado) { ctl.gas = ctl.mao = ctl.freio = false; ctl.vira = ctl.forca = ctl.x = ctl.y = ctl.pulo = 0; ctl.soco = ctl.acao = ctl.atira = ctl.troca = ctl.rende = false; } if (ctl.rende) { ctl.rende = false; if (central.nivel >= 2 && !veic) { armas.guardarTudo(); policia.render(); aviso('Você se entregou. Fique parado'); } }
    if (ctl.acao) { ctl.acao = false; verAcao(); acao?.[1](); hudT = 0; } if (ctl.assalta) { ctl.assalta = false; verAcao(); acao2?.(); hudT = 0; } if (armando > 0) { armando -= dt; if (armas.naMao()) { armando = 0; verAcao(); acao2?.(); } } if (tombo) { ctl.forca = ctl.x = ctl.y = ctl.pulo = 0; ctl.soco = ctl.atira = false; } viver(dt); andarRoubo(dt); portaSozinha(dt); cuidarLojas(dt); if (pegouT > 0 && (pegouT -= dt) <= 0) $('mira').classList.remove('pegou'); let real; const eraVeic = !!veic; if (veic) { ctl.agacha = ctl.deita = false; ctl.inclina = 0; real = guiar(dt); ctl.pulo = 0; ctl.soco = false; }
    const s = Math.sin(ctl.yaw), c = Math.cos(ctl.yaw), K = C.jogador; const armado = !veic && armas.naMao(), mirando = armado && armas.A.mira > 0, mirar = !!armado && (ctl.mirar || ctl.bmira); if (ctl.camera) { ctl.camera = false; if (veic) { porDentro = !porDentro; guarda('jogo-camera', porDentro ? 1 : 0); if (veic.tipo === 'moto') aviso('A visão de dentro é só nos carros'); } else if (armado) { emPrimeira = !emPrimeira; guarda('jogo-tiro2', emPrimeira ? 1 : 3); } } { const q = verTiro(); if (q !== fp) { fp = q; if (!veic) heroi.grupo.visible = !fp; if (fp) ctl.pitch = Math.min(.12, Math.max(-.1, ctl.pitch - .2)); $('palco').classList.toggle('primeira', fp); } $('palco').classList.toggle('visor', fp && mirar); } if (frota.dentro !== (!!veic && porDentro && veic.tipo !== 'moto')) { frota.dentro = !frota.dentro; cabine.grupo.visible = frota.dentro; $('palco').classList.toggle('cabine', frota.dentro); if (veic) { ctl.yaw = veic.a + Math.PI; ctl.olhou = 0; } } { if (mirar && !miravaJa && !fp) focar(); if (!mirar) foco = null; miravaJa = mirar; if (foco) seguirFoco(dt); } const corrida = !!armado && !mirando && !mirar && !fp; armas.A.pronta = !!armado && !corrida; heroi.emGuarda = !armado || fp ? 0 : corrida ? .35 : 1; ctl.sens = mirar ? .55 : 1;
    if (!eraVeic) {
    const v = postura.limite(ctl.forca ? (mirar || mirando ? 1.95 * ctl.forca : ctl.corre && vida.fome > 0 ? K.correr : ctl.trote && vida.fome > 0 ? K.trotar : K.andar * ctl.forca) : 0), ax = ctl.x * c + ctl.y * s, az = -ctl.x * s + ctl.y * c, resp = K.aceleracao * (v && v < 2 && Math.hypot(J.vx, J.vz) < 2 ? .62 : 1), k = 1 - Math.exp(-resp * (J.chao ? 1 : .25) * dt); heroi.quer.resp = resp;
    var h; J.solto = Math.max(0, (J.solto || 0) - dt); const quer = ctl.forca > .3 ? [ax / ctl.forca, az / ctl.forca] : [Math.sin(J.a), Math.cos(J.a)];
    if (!escala.ativo && !tombo && !dentro && !roubo && !assalto) { if (ctl.pulo > 0 && J.foraT < .1 && postura.modo === 'pe' && ctl.forca > .3 && Math.hypot(J.vx, J.vz) > 2.8 && escala.passar(...quer, Math.hypot(J.vx, J.vz))) { ctl.pulo = 0; ctl.mexeu = true; } else if (ctl.pulo > 0 && J.foraT < .1 && postura.modo === 'pe' && escala.tentar(...quer)) { ctl.pulo = 0; voltaArma = armas.A.quer; armas.guardarTudo(); ctl.mexeu = true; } else if (!J.chao && !(J.solto > 0) && ctl.forca > .3 && escala.noAr(...quer)) armas.guardarTudo(); }
    if (ctl.cobre) { ctl.cobre = false; if (cobertura.ativo) cobertura.soltar(); else if (!tombo && !escala.ativo && !roubo && !passagem) cobertura.entrar(cobertura.achar(-s, -c)); hudT = 0; } if (cobertura.ativo && (ctl.pulo > 0 || ctl.agacha || ctl.deita || tombo || escala.ativo)) { cobertura.soltar(); ctl.agacha = ctl.deita = false; if (postura.modo === 'agacha') postura.pe(); hudT = 0; }
    if (ctl.agacha || ctl.deita) { const q = ctl.deita ? 'deita' : 'agacha'; ctl.agacha = ctl.deita = false; if (!tombo && !escala.ativo && !roubo && !passagem) { const L = Math.hypot(...quer) || 1; postura.pedir(q, Math.hypot(J.vx, J.vz), quer[0] / L, quer[1] / L); ctl.mexeu = true; hudT = 0; } } 
    if (ctl.pulo > 0 && postura.modo !== 'pe' && !postura.solto) { ctl.pulo = 0; postura.modo = postura.modo === 'deita' ? 'agacha' : 'pe'; som.pano(); hudT = 0; } postura.atualizar(dt, armado ? ctl.espia : 0);
    if (voltaArma && !escala.ativo) { if (J.chao && !tombo && !armas.A.quer && armas.A[voltaArma]) armas.A.quer = voltaArma; if (J.chao || tombo) voltaArma = null; }
    if (tombo) { andarTombo(dt); h = J.y; real = 0; armas.posar(dt, 0, 0, 0); }
    else if (escala.ativo) { const pu = ctl.pulo > 0; if (pu) ctl.pulo = 0; if (J.vx || J.vz) J.vx = J.vz = 0; escala.atualizar(dt, ax, az, pu); yS = J.y; h = piso(J.x, J.z, J.y); real = 0; J.foraT = 1; armas.posar(dt, 0, 0, 0); ctl.soco = false; }
    else {
    const cob = cobertura.atualizar(dt, ax, az, ctl.forca, !!armado && (mirar || mirando), ctl.yaw); if (cob) { const q = Math.atan2(Math.sin(cob.a - J.a), Math.cos(cob.a - J.a)); J.a += q * (1 - Math.exp(-(mirar || mirando ? 18 : 10) * dt)); } else
    if (!postura.solto) { J.vx += (ax * v - J.vx) * k; J.vz += (az * v - J.vz) * k; } let giro = 0;
    if (postura.solto || cob) { } else if (armado && !corrida || fp) { const q = ctl.yaw + Math.PI - J.a; J.a += Math.atan2(Math.sin(q), Math.cos(q)) * (1 - Math.exp(-18 * dt)); }
    else if (ctl.forca) { const d = Math.atan2(Math.sin(Math.atan2(ax, az) - J.a), Math.cos(Math.atan2(ax, az) - J.a)), g = d * (1 - Math.exp(-K.giro * dt)); J.a += g; giro = g / dt; if (performance.now() - (ctl.olhou || 0) > 900) ctl.yaw -= ctl.x * .9 * dt * (ctl.corre ? 1 : .5); }
    heroi.quer.x = cob ? J.vx : ax * v; heroi.quer.z = cob ? J.vz : az * v; heroi.quer.a = armado && !corrida || !ctl.forca ? J.a : Math.atan2(ax, az);
    const ox = J.x, oz = J.z; if (!cob) { J.x += J.vx * dt; J.z += J.vz * dt; empurra(); }
    J.foraT = J.chao ? 0 : J.foraT + dt; ctl.pulo = Math.max(0, ctl.pulo - dt); if (ctl.pulo > 0 && J.foraT < .1 && J.vy <= 0) { J.vy = K.pulo; J.chao = false; J.foraT = 1; ctl.pulo = 0; ctl.mexeu = true; }
    h = piso(J.x, J.z, J.y); if (J.chao && J.y - h > .35) J.chao = false;
    if (J.chao) { J.y = h; J.vy = 0; } else { J.vy -= K.gravidade * dt; J.y += J.vy * dt; if (J.vy < -12 && J.y > h + .5) cair(1.5); else if (postura.modo === 'mergulho' && J.y <= h && J.vy <= 0) { J.y = h; J.vy = 0; J.chao = true; } else if (J.y <= h && J.vy <= 0) { heroi.pouso = Math.min(1, -J.vy / 7); som.pouso(heroi.pouso); J.y = h; J.vy = 0; J.chao = true; } }
    if (armado || postura.modo !== 'pe') ctl.soco = false; if (ctl.soco) { heroi.soco(); som.soco(); socar(); ctl.soco = false; }
    real = Math.min(Math.hypot(J.x - ox, J.z - oz) / dt, Math.hypot(J.vx, J.vz));
    yS = J.chao ? yS + (J.y - yS) * (1 - Math.exp(-18 * dt)) : J.y; heroi.grupo.position.set(J.x, yS, J.z); heroi.grupo.rotation.y = J.a; if (!tombo) heroi.atualizar(dt, real, J.chao, J.vy, giro, J.vx, J.vz); armas.posar(dt, real, ctl.pitch, heroi.fase); if (armas.atualizar(dt, J, ctl.atira, mirar, !roubo && !assalto) === 'vazia') aviso('Sem munição'); if (passagem && passagem.t > .08 && passagem.z.porta.ang < 1.1) { heroi.grupo.updateMatrixWorld(true); heroi.braco(armas.A.quer ? 'L' : 'R', lojas.puxador(passagem.z), THREE.MathUtils.smoothstep(passagem.t, .08, .36) * (1 - THREE.MathUtils.smoothstep(passagem.z.porta.ang, .6, 1.1))); }
    } } else h = J.y;
    const Jc = lugar(); frota.trafegar(dt, Jc); J.veic = veic; J.naMao = !!armas.naMao() && !veic && !noCampo(); J.peito = veic ? 1.4 : postura.peito; J.mirando = J.naMao && armas.A.mira > 0; gente.atualizar(dt, Jc); mundoVivo(dt); bandidos.atualizar(dt, J, central.nivel < 3 && !parado && !assalto); FX.relogio.value += dt; tempo.atualizar(dt, J.x, J.z, veic); armas.efeitos(dt); quebra.atualizar(dt, J); campo.atualizar(dt); for (const n in lojas.salas) { const q = lojas.salas[n], g = q.gente; if (!q.zona) continue; if (Math.hypot(q.zona.x - J.x, q.zona.z - J.z) > 40) { q.zona = null; q.g.visible = false; continue; } if (g.estado === 'escondido' && !(q.zona.medo > FX.relogio.value)) g.estado = 'normal'; g.atualizar(dt); }
    const ps = Math.floor(heroi.fase * 2); if (ps !== meia) { meia = ps; if (!veic && J.chao && real > .4) som.passo(real); }
    let prox = null; for (const q of frota.transito) { q.d = Math.hypot(q.x - J.x, q.z - J.z); if (!prox || q.d < prox.d) prox = q; } if (prox && !veic) som.carros(prox.d, prox.rota?.v || 0);
    const t = veic ? .001 : Math.max(.3, .95 - (J.y - h) * .4); pes.setMatrixAt(0, pm4.makeScale(t, 1, t).setPosition(J.x, (J.chao ? yS : h) + .045, J.z)); gente.lista.forEach((q, i) => pes.setMatrixAt(i + 1, pm4.makeScale(.9, 1, .9).setPosition(q.x, .205, q.z))); pes.instanceMatrix.needsUpdate = true;
    dir.set(s * Math.cos(ctl.pitch), Math.sin(ctl.pitch), c * Math.cos(ctl.pitch)); zoom += ((mirar ? 1.5 : mirando ? 1 : corrida ? .1 : armado ? .62 : 0) - zoom) * (1 - Math.exp(-9 * dt)); { const i = veic ? 0 : postura.inc, b = veic ? 0 : postura.baixo; lado.set(c, 0, -s).multiplyScalar((C.camera.lado + zoom * .22) * (1 - Math.max(0, -i) * 1.9) + i * .4 + (b > Math.abs(i) ? zoom * .12 * postura.deita : 0)); }
    const seg = veic ? 1 : 1 - Math.exp(-16 * dt); alvo.x += (J.x - alvo.x) * seg; alvo.z += (J.z - alvo.z) * seg; alvo.y += (yS + (veic ? 1.25 : postura.cam) - alvo.y) * (1 - Math.exp(-9 * dt));
    let max = veic ? (veic.tipo === 'moto' ? 4.4 : 5.9) + Math.min(real, 60) * .035 : C.camera.distancia + real * .12 - zoom * 1.5; if (dentro) { max = Math.min(max, 3.1); if (dir.y > 0) max = Math.min(max, (dentro.sala.y + 2.8 - alvo.y) / dir.y); } if (dir.y < 0) max = Math.min(max, (alvo.y - .3) / -dir.y); const L = livre(alvo, dir, max); dist = L < dist ? L : dist + (L - dist) * (1 - Math.exp(-4 * dt)); if (!veic) dist = Math.max(dist, .35);
    cam.position.copy(alvo).addScaledVector(dir, dist).add(lado); cam.lookAt(alvo.x + lado.x, alvo.y + lado.y, alvo.z + lado.z); { // câmera viva: tomba de leve ao andar de lado e balança no passo da corrida
      const l = veic ? 0 : J.vx * c - J.vz * s; bamba += (l - bamba) * (1 - Math.exp(-6 * dt)); const b = veic || !J.chao ? 0 : Math.min(1, real / 5) * (mirar ? .3 : 1); passoC += (b - passoC) * (1 - Math.exp(-6 * dt)); cam.position.y += Math.sin(heroi.fase * Math.PI * 4) * .022 * passoC; cam.rotateZ(-postura.inc * (veic ? 0 : .05) - bamba * .0055 + Math.sin(heroi.fase * Math.PI * 2) * .0035 * passoC); } if (!veic && cam.position.y < yS + .16) cam.position.y = yS + .16;
    if (frota.dentro) { cabine.atualizar(veic, tempo.texto()); cam.position.copy(cabine.grupo.localToWorld(olho.set(OLHO.x, OLHO.y, OLHO.z))); cam.rotation.set(-ctl.pitch - veic.incl, ctl.yaw, -veic.rola, 'YXZ'); }
    if (fp) { cam.position.set(alvo.x + postura.lx, yS + postura.olho, alvo.z + postura.lz); cam.rotation.set(-ctl.pitch, ctl.yaw, -postura.inc * .13, 'YXZ'); } { const A = armas.A, a = A.quer && A[A.quer]; primeira.atualizar(dt, fp && !!a, a?.id, { mira: mirar, rec: a ? A.recarga / ARMAS[a.id].recarga : 0, w: a ? A.w[A.quer] : 0, vel: real, corrida: ctl.corre && real > 3.5, yaw: ctl.yaw, pitch: ctl.pitch }); }
    if (armado) { // mira: abre andando e atirando, fecha mirando; avisa quando o cano está tapado; anel da recarga
      if ((miraT -= dt) <= 0) { miraT = .1; naMira = armas.naMira(J); } const el = $('mira'), g = Math.round((3 + armas.aberta() * 4.2) * 2) / 2, A = armas.A, rec = A.recarga > 0 ? 1 - A.recarga / ARMAS[A[A.quer].id].recarga : 0; if (g !== gapA) { gapA = g; el.style.setProperty('--g', g + 'px'); }
      el.classList.toggle('alvo', naMira === 'gente'); el.classList.toggle('preso', naMira === 'preso' && !rec); el.classList.toggle('rec', rec > 0); if (rec > 0) $('anel').style.strokeDashoffset = 100 - rec * 100; const t = rec > 0 ? 'Recarregando' : naMira === 'preso' ? 'Sem visão' : ''; if ($('mtxt').textContent !== t) $('mtxt').textContent = t; }
    if (tremor > .002) { cam.position.x += (Math.random() - .5) * tremor; cam.position.y += (Math.random() - .5) * tremor; tremor *= Math.exp(-6 * dt); }
    const f = veic ? Math.min(real, 64) * .32 : !fp && zoom <= 1 && real > 3.5 ? (real - 3.5) * 3.2 : (fp ? -40 : -26) * Math.max(0, zoom - 1); if (Math.abs(f - fov0) > .02) { fov0 += (f - fov0) * (1 - Math.exp(-(veic ? 4 : 12) * dt)); cam.fov = C.camera.fov + fov0; cam.updateProjectionMatrix(); }
    const px = 68 / C.qualidade.sombra, qx = Math.round((J.x - s * 14) / px / 8) * px * 8, qz = Math.round((J.z - c * 14) / px / 8) * px * 8; sol.target.position.set(qx, 0, qz); sol.position.copy(sol.target.position).addScaledVector(dirSol, 95);
  }
  const toque = matchMedia('(pointer:coarse)').matches; $('dica').textContent = toque ? 'Jogue com o celular deitado. Arraste à esquerda para andar, até o fim para correr. Correndo, agachar desliza; segurar agachar deita. Toque no radar para abrir o mapa. Chegue perto de um carro ou moto para entrar.' : 'WASD anda, Shift corre, Espaço pula, F soca, E entra e sai de veículos, C agacha (correndo, desliza), Z deita, B pega cobertura, M abre o mapa, X assalta, V troca a câmera, G se entrega. Com arma: Q saca, botão direito mira, esquerdo atira, R carrega.';
  let ant = 0, some = 0, antes = null, espera = 1, teto = 1 / 45; const NOMES = ['leve', 'médio', 'alto'];
  function mudar(n, d) { img.nivel = n; dpr = d; r.setPixelRatio(d); tamanho(); $('graf').firstChild.textContent = 'Gráfico ' + NOMES[n]; }
  const pref = guarda('jogo-grafico'); mudar(pref === null ? C.qualidade.nivel : Math.max(0, Math.min(2, +pref || 0)), dpr);
  $('graf').addEventListener('click', () => { const n = (img.nivel + 1) % 3; guarda('jogo-grafico', n); antes = null; espera = 2; teto = 1 / 45; mudar(n, Math.min(devicePixelRatio, n ? C.qualidade.dprMax : 1)); });
  function quadro(t) {
    const bruto = (t - ant) / 1000; ant = t; let dt = Math.min(.1, bruto || .016); while (dt > 0) { const p = Math.min(dt, 1 / 30); passo(p); dt -= p; } vento.atualizar(dpr); mundo.longe(J.x, J.z, semCidade()); frota.desenhar(J, Math.min(.1, bruto || .016), dpr, veic); img.correr(veic ? THREE.MathUtils.smoothstep(Math.hypot(veic.vx, veic.vz), 20, 60) : 0); img.desenhar(); if (quadros++ % 3 === 0) { radar(); if (veic) contagiros(); }
    if (ctl.mexeu && !some) { some = 1; setTimeout(() => $('dica').style.opacity = 0, 4000); }
    // Mede os quadros e alivia sozinho. Se baixar não adiantar, é limite do aparelho (economia de bateria trava em 30): devolve a qualidade.
    if (bruto < .25) { tq += bruto; if (++lento >= 30) { const m = tq / lento; lento = tq = 0; $('fps').textContent = Math.round(1 / m) + ' fps'; const trava = m > .0305 && m < .036;
      if (antes && trava && Math.abs(antes.m - m) < .002) { mudar(antes.nivel, antes.dpr); antes = null; teto = 1 / 26; } else if (espera > 0) espera--; else if (m > teto) { antes = trava ? { m, nivel: img.nivel, dpr } : null; if (dpr > 1.15) mudar(img.nivel, Math.max(1.1, dpr * .86)); else if (img.nivel) mudar(img.nivel - 1, dpr); else if (dpr > .75) mudar(0, Math.max(.75, dpr * .86)); espera = 1; } else antes = null; } }
  }
  passo(1 / 60); mundo.longe(J.x, J.z, semCidade()); frota.desenhar(J, .016, dpr, null); img.desenhar(); barra(100); r.setAnimationLoop(quadro); $('capa').style.opacity = 0; setTimeout(() => $('capa').remove(), 650);
  globalThis.__jogo = { som, postura, cobertura, foco: () => foco, quebra, campo, escala, cair, bandidos, tombo: () => tombo, morreu: () => morreuAviso, tempo, eventos, central, policia, cameras, falas, traje, vestir, descrever, crime, socar, prender, ferirJogador, J, ctl, heroi, r, cena, passo, cam, gente, mundo, img, frota, vida, entrar, roubar, roubo: () => roubo, sair, veic: () => veic, armas, lojas, entrarLoja, sairLoja, mapa, dentro: () => dentro, assalto: () => assalto, pinta(d = 1 / 60) { mundo.longe(J.x, J.z, semCidade()); frota.desenhar(J, d, dpr, veic); radar(); if (veic) contagiros(); img.correr(veic ? THREE.MathUtils.smoothstep(Math.hypot(veic.vx, veic.vz), 20, 60) : 0); img.desenhar(); } };
}
const boot = s => iniciar(s || {}).catch(e => { console.error(e); $('msg').textContent = 'Não consegui abrir o jogo neste aparelho. ' + e.message; });
const h = globalThis.claude?.hot; h?.ready ? h.ready(boot) : boot(h?.data);
