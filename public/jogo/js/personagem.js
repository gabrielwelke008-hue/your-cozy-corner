// Boneco do jogador e pedestres.
import * as THREE from 'three';
import { posarCorpo } from './postura.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from './config.js';
import { foto, misturar, Queda } from './queda.js';

const carregador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const carregar = url => carregador.loadAsync(url);

// Velocidade (m/s) em que cada animação não "patina" no chão.
const PASSO = { andar: 1.3, correr: 4.2 };
const lerp = THREE.MathUtils.lerp, suave = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

// Partes do corpo, na ordem gravada em cada vértice do modelo (ferramentas/boneco.py)
const PARTES = ['pele', 'camisa', 'calca', 'sapato', 'cabelo', 'bone', 'rosto'];
export function tingir(malha, cores) {
  const c = new THREE.Color(); for (const m of [malha, malha.userData.longe]) { if (!m) continue; const p = m.geometry.attributes._parte, a = m.geometry.attributes.color; PARTES.forEach((n, i) => { if (cores[n] === undefined) return; c.set(cores[n]); for (let k = 0; k < p.count; k++) if (Math.round(p.getX(k)) === i) a.setXYZ(k, c.r, c.g, c.b); }); a.needsUpdate = true; }
}
// Deixa só um dos corpos do arquivo e dá a ele cores próprias (o resto da geometria é dividido entre todos).
export function preparar(raiz, nome, cores = {}) {
  const ms = []; raiz.traverse(m => { if (m.isSkinnedMesh) ms.push(m); }); const usa = nome ? ms.find(m => m.name === nome) : ms[0], longe = ms.find(m => m.name === usa.name + '_longe'); for (const m of ms) if (m !== usa && m !== longe) m.removeFromParent();
  for (const m of [usa, longe]) { if (!m) continue; const g = new THREE.BufferGeometry(), o = m.geometry; for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); const c = o.attributes.color, f = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { f[i * 3] = c.getX(i); f[i * 3 + 1] = c.getY(i); f[i * 3 + 2] = c.getZ(i); } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); g.setIndex(o.index); m.geometry = g; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.material.vertexColors = true; m.material.roughness = .74; m.material.side = THREE.FrontSide; m.material.envMapIntensity = .8; }
  if (longe) { longe.visible = false; longe.castShadow = false; usa.userData.longe = longe; } tingir(usa, cores); return usa;
}

// Gira um osso até ele apontar para o filho na direção dada (no mundo).
const w1 = new THREE.Vector3(), w2 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export function apontar(o, filho, dir) {
  o.getWorldPosition(w1); filho.getWorldPosition(w2); qb.setFromUnitVectors(w2.sub(w1).normalize(), dir); o.parent.getWorldQuaternion(qa); o.quaternion.premultiply(qa).premultiply(qb).premultiply(qa.invert()); o.updateMatrixWorld(true);
}
// Atendente de loja: parado, mãos para cima (susto = 0 a 1) ou escondido atrás do balcão.
export function criarAtendente(gltf, camisa, corpo = 'h2') {
  const m = clone(gltf.scene), g = new THREE.Group(); g.add(m); const malha = preparar(m, corpo, { camisa }); malha.material = malha.material.clone(); m.scale.multiplyScalar(1.74 / 1.76); const mix = new THREE.AnimationMixer(m); mix.clipAction(gltf.animations.find(a => /Man_Idle$/.test(a.name))).play(); const o = {}; m.traverse(b => { if (b.isBone) o[b.name] = b; }); const d = new THREE.Vector3(); let k = 0, e = 0;
  return { g, malha, giro: 0, estado: 'normal', atualizar(dt) {
    k += ((this.estado === 'rendido' ? 1 : 0) - k) * (1 - Math.exp(-9 * dt)); e += ((this.estado === 'escondido' ? 1 : 0) - e) * (1 - Math.exp(-6 * dt)); mix.update(dt); m.position.y = -e * 1.05; m.visible = e < .97; if (k < .02) return; g.updateMatrixWorld(true);
    for (const l of 'LR') { const s = l === 'L' ? 1 : -1, a = g.rotation.y + this.giro; for (const [n, f, x, y] of [['UpperArm', 'LowerArm', .85, .3], ['LowerArm', 'Palm', .15, 1]]) { o[n + l].getWorldPosition(w1); o[f + l].getWorldPosition(w2); w2.sub(w1).normalize(); d.set(Math.cos(a) * s * x + Math.sin(a) * .25, y, -Math.sin(a) * s * x + Math.cos(a) * .25).normalize().lerp(w2, 1 - k).normalize(); apontar(o[n + l], o[f + l], d.clone()); } }
  } };
}

export class Personagem {
  constructor(gltf) {
    const C = CONFIG.jogador; this.grupo = new THREE.Group(); this.grupo.rotation.order = 'YXZ'; this.modelo = gltf.scene; this.grupo.add(this.modelo);
    this.malha = preparar(this.modelo, null, C.cores);
    const cx = new THREE.Box3().setFromObject(this.modelo, true); this.modelo.scale.multiplyScalar(C.altura / (cx.max.y - cx.min.y));
    this.mixer = new THREE.AnimationMixer(this.modelo);
    const acao = n => this.mixer.clipAction(gltf.animations.find(a => a.name.endsWith('|' + n)));
    this.a = { parado: acao('Idle_Neutral'), andar: acao('Walk'), correr: acao('Run') };
    for (const k in this.a) { this.a[k].play(); this.a[k].setEffectiveWeight(k === 'parado' ? 1 : 0); }
    this.socos = [acao('Punch_Left'), acao('Punch_Right')]; this.lado = 0; for (const s of this.socos) { s.setLoop(THREE.LoopOnce); }
    this.osso = {}; this.modelo.traverse(b => { if (b.isBone) this.osso[b.name] = b; });
    this.limpa = Object.values(this.osso).map(o => [o, o.quaternion.clone(), o.position.clone()]);
    this.peso = { andar: 0, correr: 0 }; this.ar = 0; this.cai = 0; this.pouso = 0; this.giroSuave = 0; this.fase = 0;
  }
  // Troca a cor das roupas: { parte: cor }
  vestir(cores) { tingir(this.malha, cores); }
  soco() { const s = this.socos[this.lado ^= 1]; if (this.socos.some(x => x.isRunning() && x.time < .4)) return; s.reset().setEffectiveWeight(6).setEffectiveTimeScale(1.5).fadeIn(.05).play(); this.socoT = .5; }

  // Leva a mão até um ponto do mundo, dobrando o cotovelo (peso 0 a 1).
  braco(s, alvo, peso) {
    const u = this.osso['UpperArm' + s], l = this.osso['LowerArm' + s], p = this.osso['Wrist' + s], a = u.getWorldPosition(new THREE.Vector3()), b = l.getWorldPosition(new THREE.Vector3()), c = p.getWorldPosition(new THREE.Vector3()), t = c.clone().lerp(alvo, peso), la = a.distanceTo(b), lb = b.distanceTo(c), d = t.clone().sub(a), D = Math.min(d.length(), (la + lb) * .995); d.normalize(); t.copy(a).addScaledVector(d, D);
    const polo = new THREE.Vector3(s === 'L' ? .7 : -.7, -1, -.25).transformDirection(this.grupo.matrixWorld); polo.addScaledVector(d, -polo.dot(d)).normalize(); const cs = THREE.MathUtils.clamp((la * la + D * D - lb * lb) / (2 * la * D), -1, 1), e = a.clone().addScaledVector(d, la * cs).addScaledVector(polo, la * Math.sqrt(1 - cs * cs));
    apontar(u, l, e.clone().sub(a).normalize()); l.getWorldPosition(b); apontar(l, p, t.sub(b).normalize());
  }

  // Orienta a mão: dedos na direção frente, do indicador ao mindinho na direção baixo; depois fecha os dedos em volta de eixo.
  mao(s, frente, baixo, eixo, fecha, peso) {
    const O = this.osso, w = O['Wrist' + s], m = O['Middle1' + s]; if (!m || peso < .02) return; const q0 = w.quaternion.clone(); apontar(w, m, frente);
    const a = O['Index1' + s].getWorldPosition(new THREE.Vector3()), b = O['Pinky1' + s].getWorldPosition(new THREE.Vector3()).sub(a); b.addScaledVector(frente, -b.dot(frente)).normalize(); const t = baixo.clone().addScaledVector(frente, -baixo.dot(frente)).normalize(), ang = Math.atan2(a.crossVectors(b, t).dot(frente), b.dot(t)); this.dobra('Wrist' + s, ang, frente); w.quaternion.copy(q0.slerp(w.quaternion, peso)); w.updateMatrixWorld(true);
    for (const [d, k] of [['Index', .72], ['Middle', 1], ['Ring', 1.05], ['Pinky', 1.1]]) for (const [n, f] of [[1, .35], [2, .95], [3, .8]]) this.dobra(d + n + s, fecha * f * k * peso, eixo);
  }

  // Dobra um osso em torno do eixo direito do boneco (radianos; positivo = para a frente/baixo).
  dobra(nome, ang, eixo = this.eixoX) {
    const o = this.osso[nome]; if (!o || Math.abs(ang) < 1e-4) return; o.parent.getWorldQuaternion(q1); q2.setFromAxisAngle(eixo, ang);
    o.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); o.updateMatrixWorld(true);
  }
  // Queda com física; devolve a fase: cai, parado, levanta ou fim
  derrubar(vel, giro) { if (this.queda) { this.fotografa(); this.queda.devolve(); } this.queda = new Queda(this.osso, this.grupo, vel, giro); }
  cair(dt, solto) { const f = this.queda.passo(dt, solto); if (f === 'fim') { this.fotografa(.3); this.queda.devolve(); this.queda = null; this.peso.andar = this.peso.correr = 0; } return f; }
  // Congela a pose de agora e escorrega dela para a animação
  fotografa(seg = .22) { this.antes = foto(this.osso); this.mix = this.mixDe = seg; }
  suaviza(dt) { if (!(this.mix > 0)) return; this.mix -= dt; const k = Math.max(0, this.mix / this.mixDe); misturar(this.antes, k * k * (3 - 2 * k)); this.grupo.updateMatrixWorld(true); }
  // Sentado na moto: quadril no banco, joelho dobrado, mãos no guidão
  pilotar(dt) {
    for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = this.peso.correr = this.ar = this.pouso = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld);
    const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    for (const s of 'LR') { const l = s === 'L' ? 1 : -1; this.dobra('UpperLeg' + s, -1.12); this.dobra('UpperLeg' + s, l * .2, eixoZ); this.dobra('LowerLeg' + s, 1.55); const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, -.35); }
    this.dobra('Abdomen', .42); this.dobra('Neck', -.35); for (const s of 'LR') { this.dobra('UpperArm' + s, -1.15); this.dobra('LowerArm' + s, -.25); }
  }
  // Pendurado ou subindo: pernas soltas com balanço; na subida o joelho entra primeiro
  pendurar(dt, { tipo, k, baixo, bal, vai, dobra }) {
    const S = THREE.MathUtils.smoothstep; for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = this.peso.correr = this.ar = this.pouso = this.freia = this.acel = this.velAnt = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld); const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    const sobe = tipo === 'sobe', jo = sobe ? S(k, baixo ? .1 : .38, baixo ? .4 : .62) * (1 - S(k, .78, 1)) : 0, tras = sobe ? S(k, .45, .7) * (1 - S(k, .85, 1)) : 0, curva = sobe ? Math.sin(Math.min(1, k / .9) * Math.PI) : 0, solto = sobe ? 1 - S(k, .3, .6) : 1; // solto = pernas no ar
    this.dobra('UpperLegR', -jo * 1.75 - dobra * .9 + bal * .5 * solto - .12 * solto); this.dobra('LowerLegR', jo * 1.9 + dobra * 1.5 + .42 * solto); this.dobra('UpperLegL', tras * .35 - dobra * .7 - jo * .25 + bal * .62 * solto + .05 * solto); this.dobra('LowerLegL', tras * .55 + dobra * 1.2 + .3 * solto); for (const s of 'LR') this.dobra('UpperLeg' + s, vai * 1.2, eixoZ);
    for (const s of 'LR') { const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, solto * .55); }
    this.dobra('Abdomen', curva * (baixo ? .5 : .75) - .06 * solto + bal * .12); this.dobra('Neck', -.38 * solto - curva * .3); this.dobra('Abdomen', vai, eixoZ);
  }
  // Por cima de um muro ou do capô: senta = sentado escorregando, passa = pernas juntas para o lado
  saltar(dt, { k, senta, passa }) {
    for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = 0; this.peso.correr = 1; this.ar = this.pouso = this.freia = this.acel = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld); const O = this.osso, pe = {}; for (const s of 'LR') pe[s] = m1.copy(O['LowerLeg' + s].matrixWorld).invert().multiply(O['Foot' + s].matrixWorld).clone();
    const vai = Math.sin(k * Math.PI), corre = 1 - passa; { const y = O.Body.getWorldPosition(new THREE.Vector3()); y.y -= senta * .74; O.Body.position.copy(O.Body.parent.worldToLocal(y)); O.Body.updateMatrixWorld(true); }
    if (senta) { this.dobra('Body', -.34 * senta); this.dobra('Body', -.22 * senta, eixoZ); this.dobra('UpperLegL', -1.3 * senta); this.dobra('LowerLegL', .22 * senta); this.dobra('UpperLegR', -1.72 * senta); this.dobra('LowerLegR', .95 * senta); this.dobra('Abdomen', .5 * senta); this.dobra('Neck', .1 * senta); }
    else { this.dobra('Body', passa * .3); this.dobra('Body', -passa * .5, eixoZ); this.dobra('UpperLegL', -passa * 1.5); this.dobra('LowerLegL', passa * 1.35); this.dobra('UpperLegR', -passa * 1.2); this.dobra('LowerLegR', passa * 1.7); this.dobra('Neck', -passa * .15); this.dobra('Neck', passa * .3, eixoZ); }
    this.dobra('UpperLegR', -corre * vai * .8); this.dobra('LowerLegR', corre * vai * 1); this.dobra('UpperLegL', corre * vai * .4); this.dobra('LowerLegL', corre * vai * .5); this.dobra('UpperArmR', -passa * .7); this.dobra('LowerArmR', -passa * .9);
    for (const s of 'LR') { const f = O['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(O['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); }
  }
  atualizar(dt, vel, noChao, vy, giro, re = 1) {
    const C = CONFIG.jogador, w = this.peso, meio = C.andar * 1.25; const ac = dt > 0 ? THREE.MathUtils.clamp((vel - (this.velAnt ?? vel)) / dt, -14, 14) : 0; this.velAnt = vel; this.acel = suave(this.acel || 0, noChao ? ac : 0, 10, dt);
    const correr = THREE.MathUtils.smoothstep(vel, meio, C.correr * .75), andar = THREE.MathUtils.clamp(vel / (C.andar * .7), 0, 1) * (1 - correr);
    w.andar = suave(w.andar, andar, 14, dt); w.correr = suave(w.correr, correr, 14, dt);
    this.a.parado.setEffectiveWeight(Math.max(0, 1 - w.andar - w.correr)); this.a.andar.setEffectiveWeight(w.andar); this.a.correr.setEffectiveWeight(w.correr);
    // andar e correr dividem a mesma fase: o pé não troca no meio da transição
    const da = this.a.andar.getClip().duration, dc = this.a.correr.getClip().duration;
    const cad = correr > .5 ? vel / PASSO.correr / dc : Math.max(vel, .4) / PASSO.andar / da;
    this.fase = (this.fase + dt * cad * re * (noChao ? 1 : .25) + 1) % 1; this.a.andar.time = this.fase * da; this.a.correr.time = this.fase * dc; this.a.andar.timeScale = this.a.correr.timeScale = 0;
    if (this.socoT > 0 && (this.socoT -= dt) <= 0) this.socos.forEach(s => s.isRunning() && s.fadeOut(.15));
    // o mixer só regrava o que mudou: devolve a pose limpa antes, para os ajustes não se acumularem
    for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); }
    this.mixer.update(dt);
    for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }

    this.ar = suave(this.ar, noChao ? 0 : 1, noChao ? 16 : 13, dt); this.cai = suave(this.cai, vy < 0 ? 1 : 0, 7, dt); this.pouso = Math.max(0, this.pouso - dt * 3.4); this.giroSuave = suave(this.giroSuave, giro, 8, dt);
    this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld);
    const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    // andar de lado sem tirar a arma do alvo: o quadril e as pernas viram para onde ele vai, o tronco continua na mira
    this.quadril = suave(this.quadril || 0, noChao && vel > .3 ? this.ladoAnda || 0 : 0, 10, dt); if (Math.abs(this.quadril) > .01) { this.dobra('Body', this.quadril, UP); this.dobra('Abdomen', -this.quadril * .55, UP); this.dobra('Torso', -this.quadril * .45, UP); }
    const A = this.ar, F = this.cai, corre = Math.min(1, vel / 4), P = Math.sin(this.pouso * Math.PI * .5) * (noChao ? 1 : 0), ag = P * .62;
    // pulo: joelho sobe, tronco inclina, braços abrem; na descida as pernas esticam para pousar
    this.dobra('UpperLegL', -A * lerp(1.0, .55, F) * lerp(.55, 1, corre) - ag); this.dobra('LowerLegL', A * lerp(1.25, .5, F) * lerp(.7, 1, corre) + ag * 2);
    this.dobra('UpperLegR', A * lerp(.35, -.25, F) * lerp(-.6, 1, corre) - ag); this.dobra('LowerLegR', A * lerp(.8, .4, F) + ag * 2);
    for (const s of 'LR') { const f = this.osso['Foot' + s], l = this.osso['LowerLeg' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(l.matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, A * lerp(.5, .15, F) - ag); }
    this.dobra('Abdomen', A * .16 + P * .35 + corre * .05); this.dobra('Neck', -A * .12 - P * .25);
    this.dobra('UpperArmL', A * lerp(.35, -.35, F) + P * .3); this.dobra('UpperArmR', -A * lerp(.9, .3, F) + P * .3);
    this.dobra('UpperArmL', A * lerp(.35, .8, F), eixoZ); this.dobra('UpperArmR', -A * lerp(.35, .8, F), eixoZ);
    this.modelo.position.y = -P * .16; // agacha ao pousar
    // peso do corpo: inclina para a frente ao arrancar, para trás ao frear (joelhos cedem) e para dentro da curva; o tronco e a cabeça viram antes
    const inc = THREE.MathUtils.clamp(this.acel * .02, -.13, .17) * re, fr = Math.max(0, -this.acel - 2) * .045 * (noChao ? 1 : 0); this.incV = (this.incV || 0) + ((inc - (this.inc || 0)) * 130 - (this.incV || 0) * 15) * dt; this.inc = (this.inc || 0) + this.incV * dt; this.freia = suave(this.freia || 0, Math.min(.5, fr), 9, dt);
    this.grupo.rotation.x = this.inc; this.grupo.rotation.z = THREE.MathUtils.clamp(-this.giroSuave * .045 * corre, -.21, .21); const tv = THREE.MathUtils.clamp(this.giroSuave * .05, -.3, .3); this.dobra('Abdomen', tv * .5, UP); this.dobra('Neck', tv, UP); this.dobra('Neck', -this.inc * .7);
    this.guarda = suave(this.guarda || 0, noChao && this.emGuarda && !(this.postura?.baixo > .05) ? this.emGuarda : 0, 8, dt); if (this.guarda > .01) { const q = this.guarda; this.dobra('Abdomen', q * .16); this.dobra('Torso', q * .12); this.dobra('Neck', -q * .13); }
    this.vira = suave(this.vira || 0, this.emGuarda ? this.deLado || 0 : 0, 8, dt); if (this.vira > .01) { this.dobra('Abdomen', -this.vira * .16, UP); this.dobra('Torso', -this.vira * .2, UP); this.dobra('Neck', this.vira * .34, UP); } // arma longa: ombro esquerdo na frente // posição de combate: curvado, joelho mole
    if (this.freia > .01 || this.guarda > .01) { const b = Math.max(this.freia, this.guarda * .24); for (const s of 'LR') { const pe2 = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone(); this.dobra('UpperLeg' + s, -b * .9); this.dobra('LowerLeg' + s, b * 1.7); const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe2).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, -b * .8); } this.dobra('Abdomen', b * .5); this.modelo.position.y -= b * b * .5; }
    if (noChao || this.postura?.solto || this.postura?.de) posarCorpo(this, dt, vel);
    this.suaviza(dt);
  }
  eixoX = new THREE.Vector3();
  queda = null; mix = 0;
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), eixoZ = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
