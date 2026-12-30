// Pedestres: corpo, rotina de andar pela quadra, personalidade, percepção, memória e reações.
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from './config.js';
import { volta, chaoEm, perto, moveis } from './mundo.js';
import { apontar, preparar } from './personagem.js';
import { foto, misturar, Queda } from './queda.js';
import { sorteio } from './texturas.js';
import { GEO } from './armas.js';
import { angulo, enxerga, linhaLivre, observar } from './sentidos.js';

const ROUPAS = [0xb8432f, 0x3f6a9c, 0xe6d6ae, 0x5c8a5a, 0x3a383e, 0xd9913f, 0x93506f, 0xf0f0ea], CALCA = [0x7389ab, 0x6a5c4c, 0x3c3c44, 0x9c8a6a], CORPOS = ['h1', 'm1', 'h2', 'm3', 'h4', 'm2', 'h3'];
const TRACOS = ['agressividade', 'medo', 'curiosidade', 'paciencia', 'sociabilidade', 'confianca', 'impulsividade', 'atencao', 'coragem', 'hostilidade', 'inteligencia'];
const NOMES = ['Rafa', 'Bia', 'Tonho', 'Duda', 'Léo', 'Nanda', 'Caio', 'Jô', 'Beto', 'Lu', 'Guto', 'Tati', 'Zeca', 'Mari', 'Ivo', 'Cris'];
// Direção de cada braço: [para o lado, para cima, para a frente], do ombro e do antebraço
const POSES = {
  maos: { L: [[.85, .3, .25], [.15, 1, .25]], R: [[.85, .3, .25], [.15, 1, .25]] }, fone: { R: [[.5, -.75, .35], [-.4, .85, .25]] }, grava: { R: [[.2, -.3, .9], [-.15, .5, .85]], L: [[.15, -.5, .8], [-.35, .45, .85]] },
  grita: { R: [[.4, .3, .85], [.05, .6, .8]] }, arma: { R: [[.15, -.1, 1], [-.22, .04, 1]], L: [[.08, -.14, 1], [-.42, .1, 1]] }, cabeca: { L: [[.8, .35, .3], [-.75, .5, .1]], R: [[.8, .35, .3], [-.75, .5, .1]] },
};
const SEM_PERIGO = new Set(['discussao', 'batida', 'grito', 'sirene']);

export function criarGente(cena, gltf, { eventos, central, falas, som, descrever, guarda }) {
  const nCiv = CONFIG.pedestres, nPol = CONFIG.policiais, P = CONFIG.mundo.passo, NQ = CONFIG.mundo.raioQuadras, R = Math.random, lista = [], lim = v => Math.max(-NQ, Math.min(NQ, v)), clip = n => gltf.animations.find(a => a.name.endsWith('Man_' + n)), sr = sorteio(77), Q = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]]; let t = 0, J = null;
  let salvos = {}; try { salvos = JSON.parse(guarda('jogo-gente') || '{}'); } catch {}
  for (let i = 0; i < nCiv + nPol; i++) {
    const cop = i >= nCiv, tat = cop && i >= nCiv + nPol - 2, m = clone(gltf.scene), g = new THREE.Group(), corpo = cop ? 'policial' : CORPOS[i % 7]; g.add(m); // corpo, roupa e cabelo variam
    const malha = preparar(m, corpo, cop ? tat ? { camisa: 0x23252a, calca: 0x1c1d21, bone: 0x141518 } : {} : { ...(corpo === 'h4' ? {} : { camisa: ROUPAS[(i * 3 + (i / 7 | 0)) % 8] }), ...(/h4|m3/.test(corpo) ? {} : { calca: CALCA[(i + (i / 7 | 0)) % 4] }), ...(i % 3 === 1 ? { cabelo: 0xb09a86 } : {}) }); m.scale.multiplyScalar((cop ? 1.02 : corpo[0] === 'm' ? .94 : .97) + (i * 37 % 10) / 120); const mix = new THREE.AnimationMixer(m), ac = {}; for (const [k, n] of [['anda', 'Walk'], ['corre', 'Run'], ['parado', 'Idle'], ['soco', 'Punch'], ['cai', 'Death']]) ac[k] = mix.clipAction(clip(n)); for (const k of ['soco', 'cai']) { ac[k].setLoop(THREE.LoopOnce); ac[k].clampWhenFinished = true; } ac.anda.play(); mix.update(i * .37); cena.add(g);
    const o = {}; m.traverse(b => { if (b.isBone) o[b.name] = b; }); const [a, b] = Q[i % 5], per = {}; for (const k of TRACOS) per[k] = Math.max(.02, Math.min(.98, sr() * .5 + sr() * .5)); if (i % 5 === 0) { per.agressividade = Math.max(per.agressividade, .72); per.coragem = Math.max(per.coragem, .65); per.medo *= .5; } if (i % 5 === 1) { per.medo = Math.max(per.medo, .75); per.coragem *= .5; }
    if (i % 5 === 2) { per.curiosidade = Math.max(per.curiosidade, .8); per.medo *= .6; } if (i % 5 === 3) { per.inteligencia = Math.max(per.inteligencia, .75); per.confianca = Math.max(per.confianca, .75); per.atencao = Math.max(per.atencao, .7); }
    lista.push({ i, cop, mulher: corpo[0] === 'm', tatico: tat, livre: cop, nome: NOMES[i % 16], per, conhece: null, rel: cop ? 0 : salvos[i] || 0, curta: [], fatos: [], malha, ac, clipe: 'anda', g, mix, o, bracos: ['UpperArmL', 'LowerArmL', 'UpperArmR', 'LowerArmR'].map(n => [o[n], o[n].quaternion.clone()]), pk: 0, vida: 100, chao: 0, cx: a * P, cz: b * P, s: i * 47, d: i % 2 ? 1 : -1, v: 1.25 + (i % 4) * .1, pensa: R() * .4, x: cop ? 1e4 : undefined, z: cop ? 1e4 : undefined, a: 0, perto: 0, seg: 0 });
    if (cop) g.visible = false;
  }
  const civis = lista.filter(p => !p.cop), policiais = lista.filter(p => p.cop);
  // celular e arma na mão de quem precisa: um desenho para cada tipo
  const inst = (g, m) => { const i = new THREE.InstancedMesh(g, m, lista.length); i.count = 0; i.frustumCulled = false; cena.add(i); return i; }, fones = inst(new THREE.BoxGeometry(.075, .15, .012), new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: .3, emissive: 0x9fc4ff, emissiveIntensity: .25 })), pistolas = inst(GEO.pistola, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 })), O = new THREE.Object3D(), va = new THREE.Vector3(), vb = new THREE.Vector3(), dir = new THREE.Vector3(); let nf = 0, nArma = 0;

  // ---- Corpo
  // Fim da queda: congela a pose e escorrega para a animação de novo
  function levantou(p) { if (!p.queda) return; p.antes = foto(p.o); p.queda.devolve(); p.base = foto(p.o); p.queda = null; p.mist = .3; const b = p.ac[p.clipe]; if (p.clipe !== 'parado') { b.stop(); p.ac.parado.reset().setEffectiveWeight(1).play(); p.clipe = 'parado'; } }
  function toca(p, n, escala = 1) { if (p.queda && !p.morto) levantou(p); const a = p.ac[n]; a.timeScale = escala; if (p.clipe === n) return; const b = p.ac[p.clipe]; a.reset().play(); a.timeScale = escala; b.crossFadeTo(a, n === 'cai' ? .12 : .22); p.clipe = n; }
  function animar(p, dt) {
    const longe = J ? Math.hypot(p.g.position.x - J.x, p.g.position.z - J.z) : 0, perto_ = longe < 17; p.malha.visible = perto_; p.malha.userData.longe.visible = !perto_;
    if (p.queda) { // no chão, com física
      const Q = p.queda; if (p.chao <= 1.8 && !p.morto && Q.fase !== 'fim') Q.levanta(); if (Q.fase !== 'parado') { const f = Q.passo(Math.min(dt, .05), p.morto || p.vida <= 0); p.x = p.g.position.x; p.z = p.g.position.z; p.a = p.g.rotation.y; if (Q.batida > 2.5) { if (longe < 25) som.pouso(Math.min(1, Q.batida / 9)); Q.batida = -20; } if (f === 'fim') levantou(p); } return;
    }
    destorce(p); if (p.batendo > 0 && (p.batendo -= dt) <= 0 && p.clipe === 'soco') toca(p, 'parado'); for (const [b, q] of p.bracos) b.quaternion.copy(q); if (p.mist > 0) for (const [o, q, v] of p.base) { o.quaternion.copy(q); o.position.copy(v); } p.mix.update(dt); for (const [b, q] of p.bracos) q.copy(b.quaternion);
    if (p.mist > 0) { p.base = foto(p.o); p.mist -= dt; const k = Math.max(0, p.mist / .3); misturar(p.antes, k * k * (3 - 2 * k)); if (p.mist <= 0) for (const [o, q, v] of p.base) { o.quaternion.copy(q); o.position.copy(v); } }
    if (p.pose) p.poseV = p.pose; p.pk += ((p.pose && !(p.chao > 0) ? 1 : 0) - p.pk) * (1 - Math.exp(-9 * dt)); if (p.pk < .03 || !p.poseV) return; p.g.updateMatrixWorld(true); const c = Math.cos(p.a), s = Math.sin(p.a), D = POSES[p.poseV], ba = p.poseV === 'grita' ? Math.sin(t * 9 + p.i) * .25 : 0;
    for (const l in D) { const sg = l === 'L' ? 1 : -1; [['UpperArm', 'LowerArm'], ['LowerArm', 'Palm']].forEach(([n, f], k) => { const [x, y, z] = D[l][k]; p.o[n + l].getWorldPosition(va); p.o[f + l].getWorldPosition(vb); vb.sub(va).normalize(); dir.set(c * sg * x + s * z, y + ba * k, -s * sg * x + c * z).normalize().lerp(vb, 1 - p.pk).normalize(); apontar(p.o[n + l], p.o[f + l], dir.clone()); }); }
    if (p.pk < .5) return; const M = p.poseV === 'arma' ? pistolas : /fone|grava/.test(p.poseV) ? fones : null; if (!M) return; p.o.PalmR.getWorldPosition(O.position); if (M === pistolas) { O.position.x += s * .07; O.position.z += c * .07; O.position.y += .02; O.rotation.set(0, p.a, 0); M.setMatrixAt(nArma++, O.updateMatrix() || O.matrix); } else { O.position.y += .07; O.position.x += s * .03; O.position.z += c * .03; O.rotation.set(0, p.a, 0); M.setMatrixAt(nf++, O.updateMatrix() || O.matrix); }
  }
  // Levou um golpe: cambaleia para trás com o tronco e a cabeça indo junto. dx, dz = direção; v = m/s
  const TORCE = [['Abdomen', .3], ['Torso', .32], ['Neck', .28], ['Head', .32]], eixo = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  function destorce(p) { if (p.torto) { for (const [b, q] of p.torto) b.quaternion.copy(q); p.torto = null; } }
  function abala(p, dx, dz, v, dura, forca = 1) { if (p.chao > 0) return; p.tonto = p.tontoD = dura; p.tv = [dx * v, dz * v]; p.td = [dx, dz, forca * (.85 + R() * .3)]; if (p.plano) p.plano.acerta = 0; p.batendo = 0; p.pose = null; }
  function tontear(p, dt) {
    p.tonto -= dt; const x = p.x + p.tv[0] * dt, z = p.z + p.tv[1] * dt; if (!ocupado(x, z)) { p.x = x; p.z = z; } else p.tv = [0, 0]; const q = Math.exp(-6 * dt); p.tv[0] *= q; p.tv[1] *= q; toca(p, 'parado'); poe(p); animar(p, dt); if (p.tonto <= 0) return;
    const e = p.tontoD - p.tonto, a = Math.min(1, e / .05) * Math.pow(p.tonto / p.tontoD, 1.3) * p.td[2]; p.torto = []; p.g.updateMatrixWorld(true); for (const [n, k] of TORCE) { const b = p.o[n]; if (!b) continue; p.torto.push([b, b.quaternion.clone()]); eixo.set(p.td[1], 0, -p.td[0]).normalize(); b.parent.getWorldQuaternion(qa); qb.copy(qa).invert(); eixo.applyQuaternion(qb); b.quaternion.premultiply(qa.setFromAxisAngle(eixo, a * k)); b.updateMatrixWorld(true); }
  }
  const poe = p => { p.g.position.set(p.x, chaoEm(p.x, p.z), p.z); p.g.rotation.y = p.a; };
  const vira = (p, x, z, dt, k = 8) => { p.a += angulo(Math.atan2(x - p.x, z - p.z) - p.a) * (1 - Math.exp(-k * dt)); };
  const ocupado = (x, z, r = .28) => { for (const l of [perto(x, z), moveis]) for (const b of l) if (b.y > .5 && !(b.porta?.ang > .6) && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; return false; };
  // Anda até um ponto desviando do que estiver na frente. Devolve a distância que falta.
  function mover(p, x, z, vel, dt) {
    const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .12) { toca(p, 'parado'); poe(p); return d; } const rumo = Math.atan2(dx, dz); let g = null; if (p.contorna > 0) p.contorna -= dt;
    const lado = p.lado || 1, tenta = p.contorna > 0 ? [0, .5, 1, 1.5, 2, 2.5, -.5, -1] : [0, .45, -.45, .9, -.9, 1.4, -1.4, 1.9, -1.9, 2.5, -2.5]; const passa = Math.min(.8, d); for (const k of tenta) { const a = rumo + k * lado; if (!ocupado(p.x + Math.sin(a) * passa, p.z + Math.cos(a) * passa) && !ocupado(p.x + Math.sin(a) * .3, p.z + Math.cos(a) * .3)) { g = a; if (Math.abs(k) > 1.2 && !(p.contorna > 0)) { p.contorna = 1.6; p.lado = Math.sign(k) * lado; } break; } }
    if (g === null) { if (ocupado(p.x, p.z, .1)) { p.x += Math.sin(rumo) * vel * dt; p.z += Math.cos(rumo) * vel * dt; } toca(p, 'parado'); poe(p); return d; }
    p.a += angulo(g - p.a) * (1 - Math.exp(-10 * dt)); p.x += Math.sin(g) * Math.min(vel * dt, d); p.z += Math.cos(g) * Math.min(vel * dt, d); if (vel > 2.6) toca(p, 'corre', vel / 4.4); else toca(p, 'anda', vel / 1.3); poe(p); return d;
  }
  // empurrao = [vx, vy, vz] de quem bateu; sem ele, cai para trás. Longe ou com muita gente no chão, usa a animação simples.
  function derrubar(p, tempo = 6, empurrao = p.empurrao, giro = 0) {
    if (p.chao > 0) return; destorce(p); p.tonto = 0; p.chao = Math.max(2.8, tempo); p.pose = null; p.plano = p.cop ? p.plano : null; p.empurrao = null; p.batendo = 0; const d = J && p.x !== undefined ? Math.hypot(p.x - J.x, p.z - J.z) : 99, n = lista.filter(q => q.queda && q.queda.fase !== 'parado').length;
    if (d < 55 && n < 5) { p.mist = 0; const e = empurrao || [-Math.sin(p.a) * 1.7, .6, -Math.cos(p.a) * 1.7]; p.queda = new Queda(p.o, p.g, e, giro || (e[0] * Math.sin(p.a) + e[2] * Math.cos(p.a)) * .6, p.a); } else toca(p, 'cai');
  }

  // ---- Memória em três camadas: curta (90 s), fatos marcantes e relação que fica guardada
  // conhece = o que esta pessoa viu com os próprios olhos do jogador. Sem isso ela não sabe quem ele é, mesmo com a polícia atrás dele.
  const CARA_A_CARA = /^(agredido|ameaca|roubado|discussao)$/;
  function conhecer(p, fatos) { if (!Object.keys(fatos).some(k => k !== 'arma')) return; const c = p.conhece ??= {}; for (const k in fatos) if (!c[k] || c[k].certeza <= fatos[k].certeza) c[k] = fatos[k]; }
  function sabeQuemE(p, d) { const c = p.conhece; if (!c) return false; const a = descrever(), v = a.veiculo; if (v && !a.aberto && d > 9) return !!c.veiculo && c.veiculo.valor.tipo === v.tipo && c.veiculo.valor.cor === v.cor; return c.camisa?.valor === a.camisa || !!c.rosto && !!a.rosto && d < 9; }
  function lembrar(p, tipo, peso = 0) { if (J && CARA_A_CARA.test(tipo)) p.marcado = true, conhecer(p, observar(descrever(), Math.hypot(p.x - J.x, p.z - J.z), 1, 1, () => 0)); p.curta.push({ tipo, t }); while (p.curta.length > 6 || p.curta[0] && t - p.curta[0].t > 90) p.curta.shift(); if (Math.abs(peso) >= .15) { p.fatos.push({ tipo, t, peso }); if (p.fatos.length > 8) p.fatos.shift(); } if (peso) { p.rel = Math.max(-1, Math.min(1, p.rel + peso)); salvos[p.i] = +p.rel.toFixed(2); guarda('jogo-gente', JSON.stringify(salvos)); } }
  const recente = (p, tipo, s) => p.curta.some(m => m.tipo === tipo && t - m.t < s), falar = (p, l, dur) => { if (t - (p.tFala || -9) < 1.6) return; p.tFala = t; falas.dizer(p, Array.isArray(l) ? l[Math.floor(R() * l.length)] : l, dur); };
  const planejar = (p, tipo, o = {}) => { if (p.x === undefined || p.cop || p.morto) return; p.plano = { tipo, t: 0, ...o }; p.pose = null; };

  // ---- Percepção de acontecimentos: cada um vê ou ouve do lugar onde está
  eventos.ouvir('*', e => {
    if (!J) return; for (const p of civis) {
      if (p.x === undefined || p.x > 5e3 || p.chao > 0 || p.morto || e.autor === p || e.vitima === p) continue; const d = Math.hypot(p.x - e.x, p.z - e.z); if (d > Math.max(e.som || 0, e.visao || 0)) continue; const A = p.per.atencao, livre = linhaLivre(p.x, p.z, e.x, e.z), alc = (e.visao || 0) * (.65 + A * .5);
      const ouviu = d < (e.som || 0) * (livre ? 1 : .6), viu = livre && d < alc && (d < 5 || enxerga(p, e.x, e.z, alc, 1.25) || ouviu && R() < .25 + A * .6); if (!viu && !ouviu) continue; if (e.crime && e.oc) { const dj = Math.hypot(p.x - J.x, p.z - J.z), autor = viu && e.autor === 'jogador' && dj < 60 && linhaLivre(p.x, p.z, J.x, J.z), x = autor ? observar(descrever(), dj, A, 1, R) : {}; if (autor) conhecer(p, x); /* ouviu o tiro, ou só viu a vítima: não sabe quem foi */ if (!p.viu || p.viu.contou || Object.keys(x).length >= Object.keys(p.viu.fatos).length) p.viu = { oc: e.oc, fatos: x, viu: autor, contou: false }; }
      lembrar(p, 'presenciou_' + e.tipo); if (!p.pend || e.perigo > p.pend.e.perigo) p.pend = { e, viu, d, t: .15 + (1 - A) * .7 + R() * .25 };
    }
  });
  // A decisão nasce da personalidade, do perigo e do que a pessoa percebeu
  function pesar(p, e, viu, d) {
    const q = p.per, g = e.grave || 0, x = Math.max(0, (e.perigo || 0) * (1 - d / Math.max(e.som || 1, e.visao || 1) * .6)), s = {};
    s.fugir = q.medo * 1.25 + x * 1.3 - q.coragem * .85 - (g < .2 ? .5 : 0); s.ligar = e.crime ? (q.confianca * .55 + q.inteligencia * .5 + q.sociabilidade * .2) * (viu ? 1 : .6) * (.45 + g * .75) - (p.viu?.oc?.testemunhas.length > 2 ? .5 : 0) - p.rel * .3 : -1; s.gravar = viu && e.crime ? q.curiosidade * .95 + q.impulsividade * .2 - x * .55 - q.medo * .3 : -1;
    s.observar = q.curiosidade * .75 + q.paciencia * .2 - x * .55; s.gritar = q.impulsividade * .65 + q.medo * .35 + x * .35 - .35 - (g < .2 ? .4 : 0); s.ajudar = e.vitima && e.vitima !== 'jogador' && viu ? q.coragem * .6 + q.sociabilidade * .55 - x * .75 : -1; s.verificar = !viu ? q.curiosidade * .7 + q.coragem * .45 - x * .8 : -1;
    s.brigar = viu && e.autor === 'jogador' && !e.armado && g > .1 ? q.agressividade * .95 + q.hostilidade * .5 + q.coragem * .4 - x * 1.3 - .35 : -1; s.abrigar = q.medo * .55 + q.paciencia * .3 + x * .5 - .3 - (g < .2 ? .5 : 0); s.ignorar = .3 + (1 - q.atencao) * .35 - g * .45; for (const k in s) s[k] += (R() - .5) * .16; return s;
  }
  function reagir(p, { e, viu, d }) {
    if (p.plano?.tipo === 'cena' || p.ladrao) return; if (p.plano && /render|brigar/.test(p.plano.tipo) && e.perigo < .7) return; if (p.plano?.tipo === 'ligar' && (e.perigo || 0) * (1 - d / 40) < .5) return; const s = pesar(p, e, viu, d), melhor = Object.keys(s).sort((a, b) => s[b] - s[a])[0], depois = s.ligar > .42 ? 'ligar' : null, o = { x: e.x, z: e.z, e, depois, vitima: e.vitima }; p.decidiu = melhor;
    if (melhor === 'ignorar') return; planejar(p, melhor, o); if (melhor === 'fugir') falar(p, e.tipo === 'tiro' ? ['Tiro! Corre!', 'Meu Deus!', 'Corre!'] : ['Socorro!', 'Sai fora!', 'Eu, hein!']); else if (melhor === 'observar') falar(p, e.tipo === 'batida' ? ['Eita, que batida!', 'Alguém se machucou?'] : e.tipo === 'discussao' ? ['Olha a briga', 'Que climão'] : ['O que foi isso?', 'Você viu aquilo?']); else if (melhor === 'verificar') falar(p, 'Que barulho foi esse?'); else if (melhor === 'gravar') falar(p, ['Tô filmando!', 'Isso vai pra internet']); else if (melhor === 'ajudar') falar(p, 'Calma, eu ajudo!'); else if (melhor === 'brigar') falar(p, ['Tá maluco?', 'Vem pra cima!']);
  }
  const contar = p => { const v = p.viu; if (!v || v.contou) return; v.contou = true; if (v.oc.fechada && v.oc.conhecida) return; const f = { ...v.fatos }; if (v.viu && v.rumo !== undefined) f.direcao = { valor: v.rumo, certeza: .6 }; central.relatar(v.oc, f, 'testemunha', p.i); lembrar(p, 'ligou'); };

  // ---- Percepção do jogador: perto demais, seguindo, encarando, armado, gente conhecida
  function pensar(p, dt) {
    if (p.ladrao) return; const d = Math.hypot(J.x - p.x, J.z - p.z);
    // procurado passando de novo: só quem viu o que ele fez reconhece e avisa a polícia
    if (central.nivel >= 2 && central.semVer > 3 && d < 34 && sabeQuemE(p, d) && !recente(p, 'avisou', 25) && R() < p.per.atencao * p.per.confianca && enxerga(p, J.x, J.z, 34, 2)) { lembrar(p, 'avisou'); central.avistar(J, descrever(), 'testemunha', d); falar(p, 'É ele! Liga pra polícia!'); }
    if (d > 30 || J.veic && d > 14) { p.perto = p.seg = 0; return; } const q = p.per, ve = enxerga(p, J.x, J.z, 24, 1.3), T = p.plano?.tipo, vj = Math.hypot(J.vx, J.vz);
    if (p.viu?.viu && !p.viu.contou && ve) { p.viu.rumo = vj > 1 ? Math.atan2(J.vx, J.vz) : p.viu.rumo; if (d < 12) for (const [k, f] of Object.entries(observar(descrever(), d, q.atencao, 1, R))) if (!p.viu.fatos[k] || p.viu.fatos[k].certeza < f.certeza) p.viu.fatos[k] = f; }
    if (J.veic) { if (d < 4.5 && vj > 13 && !recente(p, 'quase_atropelou', 8)) { lembrar(p, 'quase_atropelou', -.1); planejar(p, 'fugir', { x: J.x, z: J.z, dura: 1.1 }); falar(p, ['Olha por onde anda!', 'Tá maluco?', 'Vai devagar!']); } return; }
    if (J.mirando && ve && d < 18 && Math.abs(angulo(Math.atan2(p.x - J.x, p.z - J.z) - J.a)) < .16) { if (!recente(p, 'ameaca', 20)) { lembrar(p, 'ameaca', -.5); eventos.emitir({ tipo: 'ameaca', crime: 'ameaca', x: J.x, z: J.z, som: 0, visao: 32, perigo: .75, grave: .8, autor: 'jogador', vitima: p, armado: true }); p.viu = { oc: central.ultima, fatos: observar(descrever(), d, q.atencao, 1, R), viu: true, contou: false }; } if (T !== 'render') { if (q.coragem > .72 && d > 7) planejar(p, 'fugir', { x: J.x, z: J.z, depois: 'ligar' }); else { planejar(p, 'render'); falar(p, ['Calma, calma!', 'Não atira!', 'Pode levar tudo!']); } } else p.plano.t = Math.min(p.plano.t, .5); return; }
    if (T && T !== 'voltar') return;
    if (J.naMao && ve && d < 13 && !recente(p, 'viu_arma', 25)) { lembrar(p, 'viu_arma', -.1); const x = q.medo - q.coragem * .5 + (R() - .5) * .2; if (x > .25) { planejar(p, 'fugir', { x: J.x, z: J.z, depois: q.confianca + q.inteligencia > 1.15 ? 'ligar' : null }); falar(p, 'Ele tá armado!'); } else { planejar(p, 'encarar', { dura: 2.2 }); falar(p, ['Opa... calma aí', 'Pra que isso?']); } return; }
    if (ve && d < 7 && !recente(p, 'reconheceu', 60)) { if (p.rel < -.3 && sabeQuemE(p, d)) { lembrar(p, 'reconheceu'); if (q.agressividade + q.hostilidade > 1.1) { planejar(p, 'encarar', { dura: 3.5 }); falar(p, ['Você de novo?', 'Sai de perto de mim!']); if (p.rel < -.55 && q.coragem > .5) planejar(p, 'brigar'); } else if (q.medo > .5) { planejar(p, 'fugir', { x: J.x, z: J.z, dura: 4 }); falar(p, 'É ele! Sai de perto!'); } else { planejar(p, 'encarar', { dura: 2 }); falar(p, 'Lembro de você, hein.'); } return; } if (p.rel > .2) { lembrar(p, 'reconheceu'); planejar(p, 'encarar', { dura: 1.6 }); falar(p, ['E aí, beleza?', 'Fala, meu amigo!']); return; } }
    // espaço pessoal e encarar parado
    p.perto = d < 1.5 && vj < 1.2 ? p.perto + dt : Math.max(0, p.perto - dt * 2); const limite = 1.5 + q.paciencia * 2.5; if (p.perto > limite) { p.perto = 0; const n = p.curta.filter(m => m.tipo === 'incomodou').length; lembrar(p, 'incomodou', n ? -.15 : 0); if (n >= 2 && q.agressividade > .6) { planejar(p, 'brigar'); falar(p, 'Agora chega!'); } else if (n >= 1 && q.medo > .55) { planejar(p, 'fugir', { x: J.x, z: J.z, dura: 3 }); falar(p, 'Me deixa em paz!'); } else { planejar(p, 'encarar', { dura: 2 }); falar(p, q.sociabilidade > .55 ? ['Precisa de alguma coisa?', 'Posso ajudar?'] : ['Dá licença?', 'Perdeu alguma coisa aqui?']); } return; }
    // seguindo: jogador atrás, a poucos metros, os dois andando
    const atras = (J.x - p.x) * Math.sin(p.a) + (J.z - p.z) * Math.cos(p.a) < 0; if (atras && d < 8 && vj > .5 && linhaLivre(p.x, p.z, J.x, J.z)) p.seg += dt * (.7 + q.atencao * .6); else p.seg = Math.max(0, p.seg - dt * .35);
    if (p.seg > 8 && !recente(p, 'percebeu_seguir', 7)) { const n = p.curta.filter(m => m.tipo === 'percebeu_seguir').length; lembrar(p, 'percebeu_seguir', n ? -.2 : 0); if (!n) { planejar(p, 'encarar', { dura: 2.4 }); falar(p, ['Tá me seguindo?', 'Ei, qual é a sua?']); p.seg = 4; } else { p.seg = 0; if (q.agressividade + q.coragem > 1.25) { planejar(p, 'brigar'); falar(p, 'Para de me seguir!'); } else { planejar(p, 'fugir', { x: J.x, z: J.z }); falar(p, 'Socorro, ele tá me seguindo!'); eventos.emitir({ tipo: 'grito', x: p.x, z: p.z, som: 20, visao: 20, perigo: .2, grave: .2, autor: p }); } } }
  }

  // ---- Planos
  function rotaPerto(p) { p.cx = lim(Math.round(p.x / P)) * P; p.cz = lim(Math.round(p.z / P)) * P; let m = 0, md = 1e9; for (let s = 0; s < 176; s += 4) { const q = na(p, s), d = Math.hypot(q.x - p.x, q.z - p.z); if (d < md) { md = d; m = s; } } p.s = m; }
  const na = (p, s = p.s) => volta(p.cx, p.cz, CONFIG.mundo.quadra / 2 - 2.1 - (p.d > 0 ? .8 : 0), 1.2, s, p.d);
  const acabar = p => { const k = p.plano; p.pose = null; if (k?.depois === 'ligar' && p.viu && !p.viu.contou) return planejar(p, 'ligar'); planejar(p, 'voltar'); rotaPerto(p); };
  function agir(p, dt) {
    const k = p.plano, q = p.per; k.t += dt; const dj = Math.hypot(J.x - p.x, J.z - p.z);
    if (k.tipo === 'cena') { k.f(p, dt); return; } // assalto entre personagens: quem comanda é bandidos.js
    if (k.tipo === 'voltar') { const a = na(p); if (mover(p, a.x, a.z, p.v * 1.1, dt) < .45 || k.t > 25) { p.plano = null; } return; }
    if (k.tipo === 'fugir') { const dx = p.x - k.x, dz = p.z - k.z, d = Math.hypot(dx, dz) || 1; k.r ??= (R() - .5) * .7; const a = Math.atan2(dx, dz) + k.r; mover(p, p.x + Math.sin(a) * 6, p.z + Math.cos(a) * 6, 3.6 + q.medo * 1.4, dt); if (k.t > (k.dura ?? 7 + q.medo * 8) && (k.dura || d > 26)) acabar(p); if (!k.gritou && k.e && k.t > .4 && R() < q.impulsividade * dt * 1.5) { k.gritou = true; eventos.emitir({ tipo: 'grito', x: p.x, z: p.z, som: 22, visao: 14, perigo: .35, grave: .3, autor: p }); falar(p, 'Socorro!'); } return; }
    if (k.tipo === 'abrigar') { if (!k.ax) { let m = null, md = 1e9; for (const l of [perto(p.x, p.z), moveis]) for (const b of l) { if (b.y < .85 || b.x1 - b.x0 > 60) continue; const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, a = Math.atan2(cx - k.x, cz - k.z), r = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + .6, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, d = Math.hypot(x - p.x, z - p.z); if (d < md && d < 18 && !ocupado(x, z)) { md = d; m = [x, z]; } } if (!m) return planejar(p, 'fugir', k); [k.ax, k.az] = m; } if (mover(p, k.ax, k.az, 4.2, dt) < .5) p.pose = 'cabeca'; if (k.t > 9 + q.paciencia * 6) acabar(p); return; }
    if (k.tipo === 'brigar') { if (J.naMao || J.veic || dj > 20 || k.t > 16 || p.vida < 40) { if (J.naMao) falar(p, 'Opa, opa! Foi mal!'); return planejar(p, 'fugir', { x: J.x, z: J.z, dura: 5 }); } if (dj > 1.15) mover(p, J.x, J.z, 4.4, dt); else { vira(p, J.x, J.z, dt, 12); poe(p); if (!(p.batendo > 0)) toca(p, 'parado'); if ((k.g = (k.g ?? .3) - dt) <= 0) { k.g = 1 + R() * .5; toca(p, 'soco', 1.4); p.batendo = .7; som.vento(); k.acerta = SOCO_NPC; } if (k.acerta > 0 && (k.acerta -= dt) <= 0) aoBater?.(p, 5 + q.agressividade * 5); } return; }
    if (k.tipo === 'ajudar') { const v = k.vitima; if (!v || v.x === undefined || k.t > 16) return acabar(p); if (mover(p, v.x + .9, v.z + .4, 3.4, dt) < .6) { vira(p, v.x, v.z, dt); toca(p, 'parado'); if (!k.falou) { k.falou = true; falar(p, 'Alguém chama uma ambulância!'); eventos.emitir({ tipo: 'grito', x: p.x, z: p.z, som: 20, visao: 0, perigo: .05, grave: .3, autor: p }); k.t = 10; } } return; }
    if (k.tipo === 'verificar') { if (mover(p, k.x, k.z, 1.7, dt) < 9 || k.t > 14) planejar(p, 'observar', { x: k.x, z: k.z, depois: k.depois }); return; }
    // daqui para baixo a pessoa fica parada
    toca(p, 'parado'); poe(p);
    if (k.tipo === 'encarar') { vira(p, J.x, J.z, dt); if (k.t > (k.dura || 2)) acabar(p); }
    else if (k.tipo === 'observar') { vira(p, k.x, k.z, dt); if (k.t > 3 + q.curiosidade * 5) acabar(p); }
    else if (k.tipo === 'gritar') { vira(p, k.x, k.z, dt); p.pose = 'grita'; if (!k.gritou) { k.gritou = true; falar(p, ['Socorro!', 'Alguém ajuda!', 'Polícia!']); eventos.emitir({ tipo: 'grito', x: p.x, z: p.z, som: 24, visao: 16, perigo: .3, grave: .35, autor: p }); } if (k.t > 2.2) { if (q.medo > .4) planejar(p, 'fugir', { x: k.x, z: k.z, depois: k.depois }); else acabar(p); } }
    else if (k.tipo === 'gravar') { const ve = !!p.viu?.viu && enxerga(p, J.x, J.z, 30, 3.2); vira(p, ve ? J.x : k.x, ve ? J.z : k.z, dt); p.pose = 'grava'; if (p.viu && ve && k.t > 1) { for (const [n, f] of Object.entries(observar(descrever(), dj, 1, 1, R))) if (!p.viu.fatos[n] || p.viu.fatos[n].certeza < f.certeza) p.viu.fatos[n] = f; } if (k.t > 5 + q.curiosidade * 4) { k.depois ??= q.confianca > .45 ? 'ligar' : null; acabar(p); } if (J.mirando && dj < 14 && ve) planejar(p, 'fugir', { x: J.x, z: J.z }); }
    else if (k.tipo === 'render') { vira(p, J.x, J.z, dt); p.pose = 'maos'; if (k.t > 2.6) planejar(p, 'fugir', { x: J.x, z: J.z, depois: q.confianca + q.inteligencia * .6 > .6 ? 'ligar' : null }); }
    else if (k.tipo === 'ligar') { p.pose = 'fone'; if (!k.falou) { k.falou = true; falar(p, ['Alô, é da polícia?', 'Polícia? Vem rápido!'], 3); } if (p.viu?.viu && enxerga(p, J.x, J.z, 26, 3.2)) vira(p, J.x, J.z, dt, 3); if (k.t > 5.5 - q.inteligencia * 1.5) { contar(p); k.depois = null; acabar(p); } }
    else if (k.tipo === 'depor') { vira(p, k.pol.x, k.pol.z, dt); p.pose = k.t % 2 < 1 ? 'grita' : null; if (k.t > 2.8) { contar(p); acabar(p); } }
    else acabar(p);
  }

  const SOCO_NPC = .3; let aoBater = null;
  const api = { observadores: 0, lista, civis, policiais, fones, pistolas, toca, animar, mover, vira, poe, derrubar, ocupado, lembrar, planejar, falar, contar, pesar, set aoBater(f) { aoBater = f; }, tempo: () => t,
    // motorista tirado do carro: cai, levanta, foge e quase sempre liga
    abala, tontear, expulsar(x, z, a, j) { const p = civis.filter(p => !p.plano && !p.morto && !(p.chao > 0)).sort((a, b) => Math.hypot((b.x ?? 0) - j.x, (b.z ?? 0) - j.z) - Math.hypot((a.x ?? 0) - j.x, (a.z ?? 0) - j.z))[0]; if (!p) return null; p.x = x; p.z = z; p.a = a; p.g.visible = true; poe(p); p.vida = 100; derrubar(p, 1.6); lembrar(p, 'roubado', -.8); p.aoLevantar = () => { planejar(p, 'fugir', { x: j.x, z: j.z, depois: R() < .85 ? 'ligar' : null }); falar(p, ['Meu carro!', 'Ladrão!', 'Pega ele!']); }; return p; },
    ferir(p, dano, j, desmaia = false) { if (p.morto) return; p.vida -= dano; if (!p.cop) lembrar(p, 'agredido', -.6); if (!p.empurrao && j) { const dx = p.x - j.x, dz = p.z - j.z, d = Math.hypot(dx, dz) || 1, k = j.naMao ? 2.6 : 2.2; p.empurrao = [dx / d * k, .8, dz / d * k]; } if (p.vida <= 0) { api.aoApagar?.(p); derrubar(p, desmaia ? 12 : 16); if (desmaia) { p.vida = 60; if (!p.cop) p.aoLevantar = () => planejar(p, 'fugir', { x: j.x, z: j.z, depois: 'ligar' }); } else p.morto = true; return; } p.empurrao = null; if (p.cop) return; if (desmaia && p.per.agressividade + p.per.coragem > 1.05 && p.vida > 45) { planejar(p, 'brigar'); falar(p, ['Vai apanhar!', 'Agora você vai ver!']); } else planejar(p, 'fugir', { x: j.x, z: j.z, depois: p.per.confianca > .3 ? 'ligar' : null }); },
    conversar(p, modo) { const q = p.per; planejar(p, 'encarar', { dura: 2.6 }); p.tFala = -9; if (modo === 'oi') { const boa = p.rel > -.3; if (boa && !recente(p, 'conversou', 40)) lembrar(p, 'conversou', .12); falar(p, !boa ? 'Não quero papo com você.' : q.sociabilidade > .5 ? ['E aí! Tudo certo?', 'Opa, bom te ver!'] : ['Oi.', 'Hum. Oi.']); } else if (modo === 'desculpa') { const aceita = q.confianca + q.paciencia > .85; if (p.rel < 0 && !recente(p, 'desculpou', 40)) lembrar(p, 'desculpou', aceita ? .35 : .08); falar(p, p.rel >= 0 && !p.fatos.length ? 'Desculpa pelo quê?' : aceita ? 'Tá bom, deixa pra lá.' : 'Desculpa não resolve.'); }
      else { lembrar(p, 'discussao', -.4); eventos.emitir({ tipo: 'discussao', x: p.x, z: p.z, som: 16, visao: 18, perigo: .1, grave: .15, autor: 'jogador', vitima: p }); if (q.agressividade + q.impulsividade > 1.05) { planejar(p, 'brigar'); falar(p, ['Repete se for homem!', 'Tá me chamando de quê?']); } else if (q.medo > .55) { planejar(p, 'fugir', { x: J.x, z: J.z, dura: 4 }); falar(p, 'Eu não quero confusão!'); } else falar(p, ['Vai procurar o que fazer.', 'Que falta de educação!']); } },
    atualizar(dt, j) {
      t += dt; J = j; nf = nArma = 0; for (const p of civis) {
        const longe = p.x === undefined ? 0 : Math.hypot(p.x - j.x, p.z - j.z);
        if (p.morto) { p.chao -= dt; animar(p, dt); if (p.chao <= 0) { if (longe < 40) p.chao = 3; else { p.morto = false; p.chao = 0; p.vida = 100; p.plano = null; p.viu = p.conhece = null; p.marcado = p.temArma = p.soltou = false; p.armaDe = null; p.rel = 0; toca(p, 'anda'); p.x = 5e3; } } continue; }
        if (p.x !== undefined && longe > 120 && !(p.plano?.tipo === 'ligar' && longe < 200)) { p.plano = p.pend = p.pose = null; p.chao = 0; p.vida = 100; if (longe > 4e3 || p.viu?.contou) p.viu = null; p.cx = lim(Math.round(j.x / P) + Math.floor(R() * 3) - 1) * P; p.cz = lim(Math.round(j.z / P) + Math.floor(R() * 3) - 1) * P; p.s = R() * 170; const q = na(p); if (Math.hypot(q.x - j.x, q.z - j.z) < 35) p.s += 85; toca(p, 'anda', p.v / 1.3); if (p.viu && !p.viu.contou && p.per.confianca > .5) contar(p); p.viu = null; if (!p.marcado) p.conhece = null; /* quem só passava e viu fica para trás; quem sofreu na pele não esquece */ }
        if (p.chao > 0) { p.chao -= dt; animar(p, dt); if (p.chao <= 0) { toca(p, 'parado'); if (p.aoLevantar) { p.aoLevantar(); p.aoLevantar = null; } else { planejar(p, 'voltar'); rotaPerto(p); } } continue; }
        if (p.tonto > 0) { p.g.visible = longe < 90; tontear(p, dt); continue; }
        if (p.pend && (p.pend.t -= dt) <= 0) { const q = p.pend; p.pend = null; reagir(p, q); }
        if (p.x !== undefined && (p.pensa -= dt) <= 0) { const passo = longe < 30 ? .2 : .8; p.pensa = passo; pensar(p, passo); } if (p.plano) { agir(p, dt); p.g.visible = longe < 90; p.malha.castShadow = longe < 26; if (p.g.visible) animar(p, dt); continue; }
        const q = na(p), dx = j.x - q.x, dz = j.z - q.z, d2 = dx * dx + dz * dz, para = d2 < 1.4 && dx * Math.sin(q.a) + dz * Math.cos(q.a) > 0; if (!para) p.s += p.v * dt; toca(p, para ? 'parado' : 'anda', para ? 1 : p.v / 1.3);
        p.a += angulo(q.a - p.a) * Math.min(1, dt * 9); p.x = q.x; p.z = q.z; p.g.position.set(q.x, .16, q.z); p.g.rotation.y = p.a; p.g.visible = d2 < 75 * 75; p.malha.castShadow = d2 < 26 * 26; if (p.g.visible) animar(p, dt);
      }
    },
    fechar() { fones.count = nf; pistolas.count = nArma; fones.instanceMatrix.needsUpdate = pistolas.instanceMatrix.needsUpdate = true; },
  };
  return api;
}
