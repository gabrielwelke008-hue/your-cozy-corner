// Boneco do jogador e pedestres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from './config.js';

const carregador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const carregar = url => carregador.loadAsync(url);

// Velocidade (m/s) em que cada animação não "patina" no chão.
const PASSO = { andar: 1.3, correr: 4.2 };
const lerp = THREE.MathUtils.lerp, suave = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function pintar(raiz, cores) {
  raiz.traverse(m => { if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.material = m.material.clone(); m.material.metalness = 0; m.material.roughness = /Hair|Skin/.test(m.material.name) ? .6 : .85; const c = cores[m.material.name]; if (c !== undefined) m.material.color.set(c); });
}

// Junta todas as partes do boneco em uma malha só (cor em cada vértice): 1 desenho no lugar de 5 a 15.
export function unir(raiz) {
  const ms = [], partes = []; raiz.updateMatrixWorld(true); const fora = []; raiz.traverse(m => { if (m.isMesh) (m.isSkinnedMesh && m.visible ? ms : fora).push(m); }); fora.forEach(m => m.removeFromParent()); const ref = ms[0], B = [...ref.skeleton.bones], BI = ref.skeleton.boneInverses.map(x => x.clone()), P = [], N = [], K = [], I = [], W = [], X = [], v = new THREE.Vector3(), q = new THREE.Vector4();
  for (const m of ms) {
    const g = m.geometry, mapa = m.skeleton.bones.map(b => B.indexOf(b)), j = mapa.findIndex(x => x >= 0), M = ref.skeleton.boneInverses[mapa[j]].clone().invert().multiply(m.skeleton.boneInverses[j]).multiply(m.bindMatrix).premultiply(ref.bindMatrix.clone().invert()), volta0 = m.bindMatrix.clone().multiply(M.clone().invert()).multiply(ref.bindMatrix.clone().invert()), Nm = new THREE.Matrix3().getNormalMatrix(M), b0 = P.length / 3, c = m.material.color;
    mapa.forEach((x, i) => { if (x < 0) { mapa[i] = B.push(m.skeleton.bones[i]) - 1; BI.push(m.skeleton.boneInverses[i].clone().multiply(volta0)); } }); // osso que só esta peça usa
    for (let i = 0; i < g.attributes.position.count; i++) { v.fromBufferAttribute(g.attributes.position, i).applyMatrix4(M); P.push(v.x, v.y, v.z); v.fromBufferAttribute(g.attributes.normal, i).applyMatrix3(Nm).normalize(); N.push(v.x, v.y, v.z); K.push(c.r, c.g, c.b); q.fromBufferAttribute(g.attributes.skinIndex, i); I.push(mapa[q.x], mapa[q.y], mapa[q.z], mapa[q.w]); q.fromBufferAttribute(g.attributes.skinWeight, i); W.push(q.x, q.y, q.z, q.w); }
    partes.push([m.material.name, b0, P.length / 3]); for (let i = 0; i < g.index.count; i++) X.push(b0 + g.index.getX(i));
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); G.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(I.map(x => Math.max(0, x)), 4)); G.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); G.setIndex(X);
  const u = new THREE.SkinnedMesh(G, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78 })); ref.parent.add(u); u.position.copy(ref.position); u.quaternion.copy(ref.quaternion); u.scale.copy(ref.scale); u.bind(new THREE.Skeleton(B, BI), ref.bindMatrix); u.castShadow = u.receiveShadow = true; u.frustumCulled = false; for (const m of ms) m.removeFromParent(); u.userData.partes = partes; raiz.updateMatrixWorld(true); return u;
}

// Gira um osso até ele apontar para o filho na direção dada (no mundo).
const w1 = new THREE.Vector3(), w2 = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
export function apontar(o, filho, dir) {
  o.getWorldPosition(w1); filho.getWorldPosition(w2); qb.setFromUnitVectors(w2.sub(w1).normalize(), dir); o.parent.getWorldQuaternion(qa); o.quaternion.premultiply(qa).premultiply(qb).premultiply(qa.invert()); o.updateMatrixWorld(true);
}
// Atendente de loja: parado, mãos para cima (susto = 0 a 1) ou escondido atrás do balcão.
export function criarAtendente(gltf, camisa) {
  const m = clone(gltf.scene), g = new THREE.Group(); g.add(m); pintar(m, { Shirt: camisa, Skin: 0x9a6a48, Pants: 0x24242a, Hair: 0x1a120d }); const malha = unir(m); m.scale.multiplyScalar(1.74 / 4.83); const mix = new THREE.AnimationMixer(m); mix.clipAction(gltf.animations.find(a => /Man_Idle$/.test(a.name))).play(); const o = {}; m.traverse(b => { if (b.isBone) o[b.name] = b; }); const d = new THREE.Vector3(); let k = 0, e = 0;
  return { g, malha, giro: 0, estado: 'normal', atualizar(dt) {
    k += ((this.estado === 'rendido' ? 1 : 0) - k) * (1 - Math.exp(-9 * dt)); e += ((this.estado === 'escondido' ? 1 : 0) - e) * (1 - Math.exp(-6 * dt)); mix.update(dt); m.position.y = -e * 1.05; m.visible = e < .97; if (k < .02) return; g.updateMatrixWorld(true);
    for (const l of 'LR') { const s = l === 'L' ? 1 : -1, a = g.rotation.y + this.giro; for (const [n, f, x, y] of [['UpperArm', 'LowerArm', .85, .3], ['LowerArm', 'Palm', .15, 1]]) { o[n + l].getWorldPosition(w1); o[f + l].getWorldPosition(w2); w2.sub(w1).normalize(); d.set(Math.cos(a) * s * x + Math.sin(a) * .25, y, -Math.sin(a) * s * x + Math.cos(a) * .25).normalize().lerp(w2, 1 - k).normalize(); apontar(o[n + l], o[f + l], d.clone()); } }
  } };
}

export class Personagem {
  constructor(gltf) {
    const C = CONFIG.jogador; this.grupo = new THREE.Group(); this.grupo.rotation.order = 'YXZ'; this.modelo = gltf.scene; this.grupo.add(this.modelo);
    pintar(this.modelo, C.cores); this.modelo.traverse(m => { if (m.isMesh && C.esconder.test(m.name)) m.visible = false; }); this.malha = unir(this.modelo);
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
  // Troca a cor das roupas: { nome do material: cor }
  vestir(cores) { const c = new THREE.Color(), a = this.malha.geometry.attributes.color; for (const [n, i, f] of this.malha.userData.partes) if (cores[n] !== undefined) { c.set(cores[n]); for (let k = i; k < f; k++) a.setXYZ(k, c.r, c.g, c.b); } a.needsUpdate = true; }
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
  // Rolando no chão: corpo encolhido girando em volta do próprio centro. t de 0 a 1.
  tombar(dt, x, y, z, a, t, voltas) {
    this.atualizar(dt, 0, true, 0, 0); const k = Math.min(1, t / .78), e = t < .78 ? 1 : 1 - (t - .78) / .22, g = (1 - (1 - k) ** 1.7) * voltas * Math.PI * 2; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    for (const s of 'LR') { this.dobra('UpperLeg' + s, -1.7 * e); this.dobra('LowerLeg' + s, 1.8 * e); const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('UpperArm' + s, -1.1 * e); this.dobra('LowerArm' + s, -1.3 * e); } this.dobra('Abdomen', .7 * e); this.dobra('Neck', .5 * e);
    const h = .95, c = h * (1 - e) + (.42 + .22 * Math.max(0, -Math.cos(g))) * e, m = h * (1 - e) + .8 * e; this.grupo.rotation.set(g, a, 0); this.grupo.position.set(x - Math.sin(a) * Math.sin(g) * m, y + c - Math.cos(g) * m, z - Math.cos(a) * Math.sin(g) * m);
  }
  // Sentado na moto: quadril no banco, joelho dobrado, mãos no guidão
  pilotar(dt) {
    for (const [o, q, v] of this.limpa) { o.quaternion.copy(q); o.position.copy(v); } this.a.parado.setEffectiveWeight(1); this.a.andar.setEffectiveWeight(0); this.a.correr.setEffectiveWeight(0); this.peso.andar = this.peso.correr = this.ar = this.pouso = 0; this.mixer.update(dt); for (const [o, q, v] of this.limpa) { q.copy(o.quaternion); v.copy(o.position); }
    this.modelo.position.y = 0; this.grupo.updateMatrixWorld(true); this.eixoX.set(1, 0, 0).transformDirection(this.grupo.matrixWorld); eixoZ.set(0, 0, 1).transformDirection(this.grupo.matrixWorld);
    const pe = {}; for (const s of 'LR') pe[s] = m1.copy(this.osso['LowerLeg' + s].matrixWorld).invert().multiply(this.osso['Foot' + s].matrixWorld).clone();
    for (const s of 'LR') { const l = s === 'L' ? 1 : -1; this.dobra('UpperLeg' + s, -1.12); this.dobra('UpperLeg' + s, l * .2, eixoZ); this.dobra('LowerLeg' + s, 1.55); const f = this.osso['Foot' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(this.osso['LowerLeg' + s].matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, -.35); }
    this.dobra('Abdomen', .42); this.dobra('Neck', -.35); for (const s of 'LR') { this.dobra('UpperArm' + s, -1.15); this.dobra('LowerArm' + s, -.25); }
  }
  atualizar(dt, vel, noChao, vy, giro, re = 1) {
    const C = CONFIG.jogador, w = this.peso, meio = C.andar * 1.25;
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
    const A = this.ar, F = this.cai, corre = Math.min(1, vel / 4), P = Math.sin(this.pouso * Math.PI * .5) * (noChao ? 1 : 0), ag = P * .62;
    // pulo: joelho sobe, tronco inclina, braços abrem; na descida as pernas esticam para pousar
    this.dobra('UpperLegL', -A * lerp(1.0, .55, F) * lerp(.55, 1, corre) - ag); this.dobra('LowerLegL', A * lerp(1.25, .5, F) * lerp(.7, 1, corre) + ag * 2);
    this.dobra('UpperLegR', A * lerp(.35, -.25, F) * lerp(-.6, 1, corre) - ag); this.dobra('LowerLegR', A * lerp(.8, .4, F) + ag * 2);
    for (const s of 'LR') { const f = this.osso['Foot' + s], l = this.osso['LowerLeg' + s]; m1.copy(f.parent.matrixWorld).invert().multiply(l.matrixWorld).multiply(pe[s]).decompose(f.position, f.quaternion, f.scale); f.updateMatrixWorld(true); this.dobra('Foot' + s, A * lerp(.5, .15, F) - ag); }
    this.dobra('Abdomen', A * .16 + P * .35 + corre * .05); this.dobra('Neck', -A * .12 - P * .25);
    this.dobra('UpperArmL', A * lerp(.35, -.35, F) + P * .3); this.dobra('UpperArmR', -A * lerp(.9, .3, F) + P * .3);
    this.dobra('UpperArmL', A * lerp(.35, .8, F), eixoZ); this.dobra('UpperArmR', -A * lerp(.35, .8, F), eixoZ);
    this.modelo.position.y = -P * .16; // agacha ao pousar
    this.grupo.rotation.z = THREE.MathUtils.clamp(-this.giroSuave * .035 * corre, -.16, .16); // inclina na curva
  }
  eixoX = new THREE.Vector3();
}
const q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m1 = new THREE.Matrix4(), eixoZ = new THREE.Vector3();
