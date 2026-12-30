// Boneco do jogador e pedestres.
import * as THREE from 'three';
import { posarCorpo } from './postura.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from './config.js';
import { foto, misturar, Queda } from './queda.js';
import { Movimento } from './movimento.js';
import { porApoio } from './apoio.js';
import { criarCorpo } from './corpo.js';

const carregador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const carregar = url => carregador.loadAsync(url);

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
  if (longe) { longe.visible = false; longe.castShadow = false; usa.userData.longe = longe; } porApoio(usa); tingir(usa, cores); return usa;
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
  constructor(gltf, gravado, imagens) {
    const C = CONFIG.jogador; this.grupo = new THREE.Group(); this.grupo.rotation.order = 'YXZ'; this.modelo = gltf.scene; this.grupo.add(this.modelo);
    this.corpo = criarCorpo(this.modelo, imagens, n => carregar(`modelos/pecas/${n}.glb`)); this.malha = this.corpo.malha; this.modelo.scale.multiplyScalar(C.altura / 1.82);
    this.mixer = new THREE.AnimationMixer(this.modelo);
    const acao = n => this.mixer.clipAction(gltf.animations.find(a => a.name.endsWith('|' + n)));
    this.a = { parado: acao('Idle_Neutral'), andar: acao('Walk'), correr: acao('Run') };
    for (const k in this.a) { this.a[k].play(); this.a[k].setEffectiveWeight(k === 'parado' ? 1 : 0); }
    this.osso = {}; this.modelo.traverse(b => { if (b.isBone) this.osso[b.name] = b; });
    this.limpa = Object.values(this.osso).map(o => [o, o.quaternion.clone(), o.position.clone()]);
    this.mov = new Movimento(gravado, this.osso, this.modelo); this.dedos = null; this.quer = { x: 0, z: 0, a: 0 };
    this.peso = { andar: 0, correr: 0 }; this.ar = 0; this.cai = 0; this.pouso = 0; this.giroSuave = 0; this.fase = 0;
  }
  vestir(q) { this.corpo.vestir(q); }
  soco() { return this.mov.soco(); }

  // A clavícula acompanha o braço: sobe quando ele passa da altura do ombro e vem para a frente quando ele alcança longe.
  // Sem isso o ombro fica parado e a axila vira uma teia. Chamar duas vezes no mesmo quadro não soma.
  clavicula(s, alvo, peso) {
    const o = this.osso['Shoulder' + s], u = this.osso['UpperArm' + s], t = this.osso.Chest || this.osso.Torso; if (!o || !t || peso < .02) return; const G = (this.clav ??= {})[s] ??= { de: new THREE.Quaternion(), foi: new THREE.Quaternion() }; if (o.quaternion.equals(G.foi)) { o.quaternion.copy(G.de); o.updateMatrixWorld(true); } else G.de.copy(o.quaternion);
    const l = s === 'L' ? 1 : -1, S = THREE.MathUtils.smoothstep, cima = (this.osso.Neck || t).getWorldPosition(w1).sub(t.getWorldPosition(w2)).normalize().clone(), lado = this.osso.UpperArmL.getWorldPosition(w1).sub(this.osso.UpperArmR.getWorldPosition(w2)).multiplyScalar(l).normalize().clone(), frente = lado.clone().cross(cima).multiplyScalar(l).normalize(), d = u.getWorldPosition(new THREE.Vector3()).sub(alvo).negate(); d.normalize();
    const sobe = S(d.dot(cima), -.15, 1) * .5 * peso, vem = S(d.dot(frente), .35, 1) * (.18 + .16 * Math.max(0, -d.dot(lado))) * peso; if (sobe) this.dobra('Shoulder' + s, l * sobe, frente); if (vem) this.dobra('Shoulder' + s, -l * vem, cima); G.foi.copy(o.quaternion);
  }

  // Leva a mão até um ponto do mundo, dobrando o cotovelo (peso 0 a 1).
  braco(s, alvo, peso) {
    this.clavicula(s, alvo, peso);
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
  cair(dt, solto) { const f = this.queda.passo(dt, solto); if (f === 'fim') { this.mov.usado = false; this.fotografa(.3); this.queda.devolve(); this.queda = null; this.peso.andar = this.peso.correr = 0; } return f; }
  // Congela a pose de agora e escorrega dela para a animação
  fotografa(seg = .22) { this.antes = foto(this.osso); this.mix = this.mixDe = seg; }
  suaviza(dt) { if (!(this.mix > 0)) return; this.mix -= dt; const k = Math.max(0, this.mix / this.mixDe); misturar(this.antes, k * k * (3 - 2 * k)); this.grupo.updateMatrixWorld(true); }
  // Sentado na moto: quadril no banco, joelho dobrado, mãos no guidão
  pilotar(dt) {
    this.mov.usado = false; for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = this.peso.correr = this.ar = this.pouso = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld);
    const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    for (const s of 'LR') { const l = s === 'L' ? 1 : -1; this.dobra('UpperLeg' + s, -1.12); this.dobra('UpperLeg' + s, l * .2, eixoZ); this.dobra('LowerLeg' + s, 1.55); const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, -.35); }
    this.dobra('Abdomen', .42); this.dobra('Neck', -.35); for (const s of 'LR') { this.dobra('UpperArm' + s, -1.15); this.dobra('LowerArm' + s, -.25); }
  }
  // Pendurado ou subindo: pernas soltas com balanço; na subida o joelho entra primeiro
  pendurar(dt, { tipo, k, baixo, bal, vai, dobra }) {
    this.mov.usado = false; const S = THREE.MathUtils.smoothstep; for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = this.peso.correr = this.ar = this.pouso = this.freia = this.acel = this.velAnt = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld); const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    const sobe = tipo === 'sobe', jo = sobe ? S(k, baixo ? .1 : .38, baixo ? .4 : .62) * (1 - S(k, .78, 1)) : 0, tras = sobe ? S(k, .45, .7) * (1 - S(k, .85, 1)) : 0, curva = sobe ? Math.sin(Math.min(1, k / .9) * Math.PI) : 0, solto = sobe ? 1 - S(k, .3, .6) : 1; // solto = pernas no ar
    this.dobra('UpperLegR', -jo * 1.75 - dobra * .9 + bal * .5 * solto - .12 * solto); this.dobra('LowerLegR', jo * 1.9 + dobra * 1.5 + .42 * solto); this.dobra('UpperLegL', tras * .35 - dobra * .7 - jo * .25 + bal * .62 * solto + .05 * solto); this.dobra('LowerLegL', tras * .55 + dobra * 1.2 + .3 * solto); for (const s of 'LR') this.dobra('UpperLeg' + s, vai * 1.2, eixoZ);
    for (const s of 'LR') { const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, solto * .55); }
    this.dobra('Abdomen', curva * (baixo ? .5 : .75) - .06 * solto + bal * .12); this.dobra('Neck', -.38 * solto - curva * .3); this.dobra('Abdomen', vai, eixoZ);
  }
  // Por cima de um muro ou do capô: senta = sentado escorregando, passa = pernas juntas para o lado
  saltar(dt, { k, senta, passa }) {
    this.mov.usado = false; for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = 0; this.peso.correr = 1; this.ar = this.pouso = this.freia = this.acel = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld); const O = this.osso, pe = {}; for (const s of 'LR') pe[s] = m1.copy(O['LowerLeg' + s].matrixWorld).invert().multiply(O['Foot' + s].matrixWorld).clone();
    const vai = Math.sin(k * Math.PI), corre = 1 - passa; { const y = O.Body.getWorldPosition(new THREE.Vector3()); y.y -= senta * .74; O.Body.position.copy(O.Body.parent.worldToLocal(y)); O.Body.updateMatrixWorld(true); }
    if (senta) { this.dobra('Body', -.34 * senta); this.dobra('Body', -.22 * senta, eixoZ); this.dobra('UpperLegL', -1.3 * senta); this.dobra('LowerLegL', .22 * senta); this.dobra('UpperLegR', -1.72 * senta); this.dobra('LowerLegR', .95 * senta); this.dobra('Abdomen', .5 * senta); this.dobra('Neck', .1 * senta); }
    else { this.dobra('Body', passa * .3); this.dobra('Body', -passa * .5, eixoZ); this.dobra('UpperLegL', -passa * 1.5); this.dobra('LowerLegL', passa * 1.35); this.dobra('UpperLegR', -passa * 1.2); this.dobra('LowerLegR', passa * 1.7); this.dobra('Neck', -passa * .15); this.dobra('Neck', passa * .3, eixoZ); }
    this.dobra('UpperLegR', -corre * vai * .8); this.dobra('LowerLegR', corre * vai * 1); this.dobra('UpperLegL', corre * vai * .4); this.dobra('LowerLegL', corre * vai * .5); this.dobra('UpperArmR', -passa * .7); this.dobra('LowerArmR', -passa * .9);
    for (const s of 'LR') { const f = O['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(O['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); }
  }
  // vx, vz = velocidade no mundo; this.quer = velocidade e rumo pedidos pelo jogador
  atualizar(dt, vel, noChao, vy, giro, vx = 0, vz = 0) {
    const M = this.mov, a = this.grupo.rotation.y, c = Math.cos(a), s = Math.sin(a), Qr = this.quer, B = this.postura?.baixo || 0, armado = this.emGuarda > .5; let q = Qr.a - a; q = Math.atan2(Math.sin(q), Math.cos(q));
    this.pouso = Math.max(0, this.pouso - dt * 3.4); this.giroSuave = suave(this.giroSuave, giro, 6, dt); const ac = dt > 0 ? THREE.MathUtils.clamp((vel - (this.velAnt ?? vel)) / dt, -14, 14) : 0; this.velAnt = vel; this.acel = suave(this.acel || 0, noChao ? ac : 0, 7, dt);
    this.dedos ||= this.limpa.filter(([o]) => /\d[LR]$/.test(o.name)).map(([o, k]) => [o, ...M.fecha(o, k)]);
    { const f = THREE.MathUtils.clamp(vel / 5, 0, 1) * .8, p = M.socoK || 0; const g = f + (1.25 - f) * p; for (const [o, k, z] of this.dedos) o.quaternion.copy(k).slerp(z, g); } this.osso.Hips.quaternion.copy(M.quadril0);
    this.modelo.position.y = 0; const corre = Math.min(1, vel / 4), alvoX = noChao ? THREE.MathUtils.clamp(this.acel * .008, -.05, .07) * (armado ? .3 : 1) : 0; this.inc = suave(this.inc || 0, alvoX, 7, dt); this.grupo.rotation.x = this.inc; this.grupo.rotation.z = THREE.MathUtils.clamp(-this.giroSuave * .045 * corre, -.2, .2); this.grupo.updateMatrixWorld(true);
    const W = this.modelo.matrixWorld; Wi.copy(W).invert(); const mundo = (v, k) => k === 1 ? v.applyMatrix4(W) : k === 2 ? v.transformDirection2(W) : v.transformDirection2(Wi);
    M.passo(dt, { vx: vx * c - vz * s, vz: vx * s + vz * c, qx: Qr.x * c - Qr.z * s, qz: Qr.x * s + Qr.z * c, q, resp: this.quer.resp || 5.5, gira: CONFIG.jogador.giro, arma: armado, mao: this.emGuarda > 0, chao: noChao, vy, mundo }); this.fase = M.fase; this.grupo.updateMatrixWorld(true);
    this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld);
    // a cabeça vira antes do corpo, para onde a pessoa quer ir
    this.olha = suave(this.olha || 0, armado || !noChao ? 0 : THREE.MathUtils.clamp(q * .5, -.6, .6), 8, dt); if (Math.abs(this.olha) > .01) { this.dobra('Neck', this.olha * .5, UP); this.dobra('Head', this.olha * .5, UP); }
    if (noChao || this.postura?.solto || this.postura?.de) posarCorpo(this, dt, vel);
    this.suaviza(dt);
  }
  eixoX = new THREE.Vector3();
  queda = null; mix = 0;
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), eixoZ = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const Wi = new THREE.Matrix4();
// direção que leva a escala junto (transformDirection do three normaliza)
THREE.Vector3.prototype.transformDirection2 = function (m) { const e = m.elements, { x, y, z } = this; return this.set(e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z); };
