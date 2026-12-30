import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { ceu } from './texturas.js';
import { criarMundo, caixas } from './mundo.js';
import { Personagem, carregar, criarPedestres } from './personagem.js';
import { criarControles } from './controles.js';
import * as FX from './efeitos.js';
import { criarSom } from './som.js';
import { bola } from './texturas.js';

const $ = i => document.getElementById(i), area = $('jogo'), barra = v => $('barra').firstChild.style.width = v + '%';
const respira = () => new Promise(r => setTimeout(r, 30));

async function iniciar(salvo) {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  let dpr = Math.min(devicePixelRatio, C.qualidade.dprMax); r.setPixelRatio(dpr);
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = C.luz.exposicao; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; area.append(r.domElement);
  const cena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(C.camera.fov, 1, .1, 600), dirSol = new THREE.Vector3(...C.luz.direcao).normalize();
  let img; const tamanho = () => { const w = $('palco').clientWidth, h = $('palco').clientHeight; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? C.camera.fov + 6 : C.camera.fov; cam.updateProjectionMatrix(); img?.tamanho(); }; addEventListener('resize', tamanho); tamanho();
  FX.nevoaDourada(dirSol); barra(10); await respira();
  await Promise.race([document.fonts.load('92px Anton').catch(() => {}), new Promise(k => setTimeout(k, 2500))]);

  const panorama = ceu(dirSol); cena.background = panorama; const pm = new THREE.PMREMGenerator(r); cena.environment = pm.fromEquirectangular(panorama).texture; cena.environmentIntensity = C.luz.ambiente;
  cena.fog = new THREE.Fog(C.luz.neblina, C.luz.neblinaPerto, C.luz.neblinaLonge);
  const sol = new THREE.DirectionalLight(C.luz.sol, C.luz.forcaSol); sol.castShadow = true; sol.shadow.mapSize.setScalar(C.qualidade.sombra); const sc = sol.shadow.camera; sc.left = sc.bottom = -34; sc.right = sc.top = 34; sc.near = 1; sc.far = 190; sol.shadow.bias = -.0006; sol.shadow.normalBias = .04; cena.add(sol, sol.target);
  barra(35); await respira();
  const mundo = criarMundo(cena, dirSol); barra(60); await respira();
  const [gj, gp] = await Promise.all([carregar('modelos/personagem.glb'), carregar('modelos/pedestre.glb')]); barra(90);
  const heroi = new Personagem(gj), gente = criarPedestres(cena, gp); cena.add(heroi.grupo);
  const vento = FX.ar(cena), som = criarSom(); img = FX.criarImagem(r, cena, cam, dirSol, [...vento.esconde, mundo.relva]); img.tamanho();
  // sombra de contato embaixo do boneco e dos pedestres
  const pes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bola(), transparent: true, opacity: .6, depthWrite: false }), gente.lista.length + 1), pm4 = new THREE.Matrix4(); pes.frustumCulled = false; cena.add(pes); let meia = 0;
  $('som').addEventListener('click', () => { $('som').textContent = som.alternar() ? 'Sem som' : 'Som'; });

  const ctl = criarControles(area), J = { x: 0, y: .16, z: 6, vx: 0, vz: 0, vy: 0, a: Math.PI, chao: true, foraT: 0, ...(salvo?.J || {}) }; ctl.yaw = salvo?.yaw ?? 0;
  globalThis.claude?.hot?.snapshot(() => ({ J: { x: J.x, y: J.y, z: J.z, a: J.a }, yaw: ctl.yaw }));

  // Altura do piso debaixo do jogador (rua, calçada, teto de carro, caixote...)
  const P = C.mundo.passo, H = C.mundo.quadra / 2, raio = C.jogador.raio;
  function piso(x, z, y) { const f = v => Math.abs(v - Math.round(v / P) * P) < H; let h = f(x) && f(z) ? .16 : 0; for (const b of caixas) if (b.y > h && b.y <= y + .32 && x > b.x0 - .15 && x < b.x1 + .15 && z > b.z0 - .15 && z < b.z1 + .15) h = b.y; return h; }
  function empurra() {
    for (const b of caixas) {
      if (J.y > b.y - .3) continue; const nx = Math.max(b.x0, Math.min(J.x, b.x1)), nz = Math.max(b.z0, Math.min(J.z, b.z1)); let dx = J.x - nx, dz = J.z - nz; const d2 = dx * dx + dz * dz; if (d2 >= raio * raio) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2), k = (raio - d) / d; J.x += dx * k; J.z += dz * k; }
      else { const l = [J.x - b.x0, b.x1 - J.x, J.z - b.z0, b.z1 - J.z], i = l.indexOf(Math.min(...l)); if (i === 0) J.x = b.x0 - raio; else if (i === 1) J.x = b.x1 + raio; else if (i === 2) J.z = b.z0 - raio; else J.z = b.z1 + raio; }
    }
    for (const p of gente.lista) { const dx = J.x - p.x, dz = J.z - p.z, d = Math.hypot(dx, dz); if (d < .6 && d > .001 && J.y < 1.6) { J.x += dx / d * (.6 - d); J.z += dz / d * (.6 - d); } }
    const L = C.mundo.limite; J.x = Math.max(-L, Math.min(L, J.x)); J.z = Math.max(-L, Math.min(L, J.z));
  }
  // Distância livre da câmera até a primeira parede
  function livre(o, d, max) {
    let m = max; for (const b of caixas) { if (b.x1 - b.x0 < 1.2 && b.z1 - b.z0 < 1.2) continue; let t0 = 0, t1 = m; for (const [p, v, a, z] of [[o.x, d.x, b.x0 - .2, b.x1 + .2], [o.y, d.y, -1, b.y + .2], [o.z, d.z, b.z0 - .2, b.z1 + .2]]) { if (Math.abs(v) < 1e-6) { if (p < a || p > z) t1 = -1; continue; } let q = (a - p) / v, w = (z - p) / v; if (q > w) [q, w] = [w, q]; t0 = Math.max(t0, q); t1 = Math.min(t1, w); } if (t0 < t1 && t0 > 0) m = t0; } return m;
  }

  // Radar
  const mc = document.createElement('canvas'), E = 4, MT = 300; mc.width = mc.height = MT * E; { const g = mc.getContext('2d'); g.fillStyle = '#4b4640'; g.fillRect(0, 0, MT * E, MT * E); g.scale(E, E); g.translate(MT / 2, MT / 2); g.fillStyle = '#a89a84'; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) g.fillRect(i * P - H, j * P - H, 2 * H, 2 * H); for (const [x, z, w, d, t] of mundo.mapa) { g.fillStyle = t === 1 ? '#7d8a4a' : t === 2 ? '#2d2925' : '#6f5f4f'; g.fillRect(x - w / 2, z - d / 2, w, d); } }
  const rg = $('radar').getContext('2d');
  function radar() {
    rg.setTransform(1, 0, 0, 1, 0, 0); rg.fillStyle = '#4b4640'; rg.fillRect(0, 0, 208, 208); rg.translate(104, 104); rg.rotate(ctl.yaw); rg.scale(2.1, 2.1); rg.translate(-J.x, -J.z); rg.drawImage(mc, -MT / 2, -MT / 2, MT, MT);
    rg.fillStyle = '#e8c14f'; for (const c of mundo.transito.lista) rg.fillRect(c.x - 2, c.z - 2, 4, 4); rg.fillStyle = '#fff8ea'; for (const p of gente.lista) rg.fillRect(p.x - 1, p.z - 1, 2, 2);
    rg.translate(J.x, J.z); rg.rotate(Math.PI - J.a); rg.fillStyle = '#e2502f'; rg.strokeStyle = '#fff'; rg.beginPath(); rg.moveTo(0, -5); rg.lineTo(3.6, 4); rg.lineTo(0, 2.2); rg.lineTo(-3.6, 4); rg.closePath(); rg.fill(); rg.stroke();
  }

  const alvo = new THREE.Vector3(J.x, J.y + C.camera.altura, J.z), dir = new THREE.Vector3(), lado = new THREE.Vector3(); let dist = C.camera.distancia, yS = J.y, lento = 0, quadros = 0, tq = 0;
  function passo(dt) {
    ctl.ler(); const s = Math.sin(ctl.yaw), c = Math.cos(ctl.yaw), K = C.jogador, v = ctl.forca ? (ctl.corre ? K.correr : K.andar * ctl.forca) : 0, ax = ctl.x * c + ctl.y * s, az = -ctl.x * s + ctl.y * c, k = 1 - Math.exp(-K.aceleracao * (J.chao ? 1 : .25) * dt);
    J.vx += (ax * v - J.vx) * k; J.vz += (az * v - J.vz) * k; let giro = 0;
    if (ctl.forca) { const d = Math.atan2(Math.sin(Math.atan2(ax, az) - J.a), Math.cos(Math.atan2(ax, az) - J.a)), g = d * (1 - Math.exp(-K.giro * dt)); J.a += g; giro = g / dt; if (performance.now() - (ctl.olhou || 0) > 900) ctl.yaw -= ctl.x * .9 * dt * (ctl.corre ? 1 : .5); }
    const ox = J.x, oz = J.z; J.x += J.vx * dt; J.z += J.vz * dt; empurra();
    J.foraT = J.chao ? 0 : J.foraT + dt; ctl.pulo = Math.max(0, ctl.pulo - dt); if (ctl.pulo > 0 && J.foraT < .1 && J.vy <= 0) { J.vy = K.pulo; J.chao = false; J.foraT = 1; ctl.pulo = 0; ctl.mexeu = true; }
    const h = piso(J.x, J.z, J.y); if (J.chao && J.y - h > .35) J.chao = false;
    if (J.chao) { J.y = h; J.vy = 0; } else { J.vy -= K.gravidade * dt; J.y += J.vy * dt; if (J.y <= h && J.vy <= 0) { heroi.pouso = Math.min(1, -J.vy / 7); som.pouso(heroi.pouso); J.y = h; J.vy = 0; J.chao = true; } }
    if (ctl.soco) { heroi.soco(); som.soco(); ctl.soco = false; }
    const real = Math.min(Math.hypot(J.x - ox, J.z - oz) / dt, Math.hypot(J.vx, J.vz));
    yS = J.chao ? yS + (J.y - yS) * (1 - Math.exp(-18 * dt)) : J.y; heroi.grupo.position.set(J.x, yS, J.z); heroi.grupo.rotation.y = J.a; heroi.atualizar(dt, real, J.chao, J.vy, giro);
    mundo.transito.atualizar(dt, J); gente.atualizar(dt, J); FX.relogio.value += dt;
    const ps = Math.floor(heroi.fase * 2); if (ps !== meia) { meia = ps; if (J.chao && real > .4) som.passo(real); }
    let perto = null; for (const q of mundo.transito.lista) { q.d = Math.hypot(q.x - J.x, q.z - J.z); if (!perto || q.d < perto.d) perto = q; } if (perto) som.carros(perto.d, perto.v);
    const t = Math.max(.3, .95 - (J.y - h) * .4); pes.setMatrixAt(0, pm4.makeScale(t, 1, t).setPosition(J.x, (J.chao ? yS : h) + .045, J.z)); gente.lista.forEach((q, i) => pes.setMatrixAt(i + 1, pm4.makeScale(.9, 1, .9).setPosition(q.x, .205, q.z))); pes.instanceMatrix.needsUpdate = true;
    dir.set(s * Math.cos(ctl.pitch), Math.sin(ctl.pitch), c * Math.cos(ctl.pitch)); lado.set(c, 0, -s).multiplyScalar(C.camera.lado);
    alvo.x += (J.x - alvo.x) * (1 - Math.exp(-16 * dt)); alvo.z += (J.z - alvo.z) * (1 - Math.exp(-16 * dt)); alvo.y += (yS + C.camera.altura - alvo.y) * (1 - Math.exp(-9 * dt));
    let max = C.camera.distancia + real * .12; if (dir.y < 0) max = Math.min(max, (alvo.y - .3) / -dir.y); const L = livre(alvo, dir, max); dist = L < dist ? L : dist + (L - dist) * (1 - Math.exp(-4 * dt));
    cam.position.copy(alvo).addScaledVector(dir, dist).add(lado); cam.lookAt(alvo.x + lado.x, alvo.y + lado.y, alvo.z + lado.z);
    const px = 68 / C.qualidade.sombra, qx = Math.round((J.x - s * 14) / px / 8) * px * 8, qz = Math.round((J.z - c * 14) / px / 8) * px * 8; sol.target.position.set(qx, 0, qz); sol.position.copy(sol.target.position).addScaledVector(dirSol, 95);
  }
  const toque = matchMedia('(pointer:coarse)').matches; $('dica').textContent = toque ? 'Jogue com o celular deitado. Arraste à esquerda para andar, até o fim para correr. Arraste à direita para olhar.' : 'WASD anda, Shift corre, Espaço pula, F soca, mouse arrasta a câmera.';
  let ant = 0, some = 0;
  function quadro(t) {
    const bruto = (t - ant) / 1000; ant = t; let dt = Math.min(.1, bruto || .016); while (dt > 0) { const p = Math.min(dt, 1 / 30); passo(p); dt -= p; } vento.atualizar(dpr); img.desenhar(); if (quadros++ % 3 === 0) radar();
    if (ctl.mexeu && !some) { some = 1; setTimeout(() => $('dica').style.opacity = 0, 4000); }
    // celular mais fraco: baixa a resolução sozinho até rodar liso
    if (bruto < .25) { tq += bruto; if (++lento >= 60) { if (tq / lento > 1 / 38) { if (dpr > 1.1) dpr = Math.max(1.1, dpr * .85); else if (img.nivel) img.nivel--; else dpr = Math.max(.75, dpr * .85); r.setPixelRatio(dpr); tamanho(); } lento = tq = 0; } }
  }
  passo(1 / 60); img.desenhar(); barra(100); r.setAnimationLoop(quadro); $('capa').style.opacity = 0; setTimeout(() => $('capa').remove(), 650);
  globalThis.__jogo = { J, ctl, heroi, r, cena, passo, cam, gente, mundo, img };
}
const boot = s => iniciar(s || {}).catch(e => { console.error(e); $('msg').textContent = 'Não consegui abrir o jogo neste aparelho. ' + e.message; });
const h = globalThis.claude?.hot; h?.ready ? h.ready(boot) : boot(h?.data);
