// Boneco do jogador e pedestres.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { CONFIG } from './config.js';
import { volta } from './mundo.js';

const carregador = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export const carregar = url => carregador.loadAsync(url);

// Velocidade (m/s) em que cada animação não "patina" no chão.
const PASSO = { andar: 1.3, correr: 4.2 };
const lerp = THREE.MathUtils.lerp, suave = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));

export function pintar(raiz, cores) {
  raiz.traverse(m => { if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.material = m.material.clone(); m.material.metalness = 0; m.material.roughness = /Hair|Skin/.test(m.material.name) ? .6 : .85; const c = cores[m.material.name]; if (c !== undefined) m.material.color.set(c); });
}

export class Personagem {
  constructor(gltf) {
    const C = CONFIG.jogador; this.grupo = new THREE.Group(); this.modelo = gltf.scene; this.grupo.add(this.modelo);
    pintar(this.modelo, C.cores); this.modelo.traverse(m => { if (m.isMesh && C.esconder.test(m.name)) m.visible = false; });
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
  soco() { const s = this.socos[this.lado ^= 1]; if (this.socos.some(x => x.isRunning() && x.time < .4)) return; s.reset().setEffectiveWeight(6).setEffectiveTimeScale(1.5).fadeIn(.05).play(); this.socoT = .5; }

  // Dobra um osso em torno do eixo direito do boneco (radianos; positivo = para a frente/baixo).
  dobra(nome, ang, eixo = this.eixoX) {
    const o = this.osso[nome]; if (!o || Math.abs(ang) < 1e-4) return; o.parent.getWorldQuaternion(q1); q2.setFromAxisAngle(eixo, ang);
    o.quaternion.premultiply(q1).premultiply(q2).premultiply(q1.invert()); o.updateMatrixWorld(true);
  }
  atualizar(dt, vel, noChao, vy, giro) {
    const C = CONFIG.jogador, w = this.peso, meio = C.andar * 1.25;
    const correr = THREE.MathUtils.smoothstep(vel, meio, C.correr * .75), andar = THREE.MathUtils.clamp(vel / (C.andar * .7), 0, 1) * (1 - correr);
    w.andar = suave(w.andar, andar, 14, dt); w.correr = suave(w.correr, correr, 14, dt);
    this.a.parado.setEffectiveWeight(Math.max(0, 1 - w.andar - w.correr)); this.a.andar.setEffectiveWeight(w.andar); this.a.correr.setEffectiveWeight(w.correr);
    // andar e correr dividem a mesma fase: o pé não troca no meio da transição
    const da = this.a.andar.getClip().duration, dc = this.a.correr.getClip().duration;
    const cad = correr > .5 ? vel / PASSO.correr / dc : Math.max(vel, .4) / PASSO.andar / da;
    this.fase = (this.fase + dt * cad * (noChao ? 1 : .25)) % 1; this.a.andar.time = this.fase * da; this.a.correr.time = this.fase * dc; this.a.andar.timeScale = this.a.correr.timeScale = 0;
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

export function criarPedestres(cena, gltf) {
  const n = CONFIG.pedestres, P = CONFIG.mundo.passo, lista = [], roupas = [0x9c3a2c, 0x35557a, 0xd8c79e, 0x4d6b4c, 0x2e2c30, 0xc78338, 0x7a4562], pele = [0x6e4630, 0x9a6a48, 0xc79874, 0x553524], calca = [0x2d3a55, 0x4a4036, 0x24242a, 0x7a6a52];
  const anda = gltf.animations.find(a => /Man_Walk$/.test(a.name)), Q = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1]];
  for (let i = 0; i < n; i++) {
    const m = clone(gltf.scene), g = new THREE.Group(); g.add(m); pintar(m, { Shirt: roupas[i % 7], Skin: pele[i % 4], Pants: calca[i % 4], Hair: i % 3 ? 0x1a120d : 0x4d3018 });
    m.scale.multiplyScalar((1.68 + (i * 37 % 10) / 60) / 4.83); const mix = new THREE.AnimationMixer(m); mix.clipAction(anda).play(); mix.update(i * .37); cena.add(g);
    const [a, b] = Q[i % 5]; lista.push({ g, mix, cx: a * P, cz: b * P, s: i * 47, d: i % 2 ? 1 : -1, v: 1.25 + (i % 4) * .1 });
  }
  return { lista, atualizar(dt, j) {
    for (const p of lista) {
      const q = volta(p.cx, p.cz, CONFIG.mundo.quadra / 2 - 2.1 - (p.d > 0 ? .8 : 0), 1.2, p.s, p.d), dx = j.x - q.x, dz = j.z - q.z, d2 = dx * dx + dz * dz;
      const para = d2 < 1.4 && dx * Math.sin(q.a) + dz * Math.cos(q.a) > 0; if (!para) p.s += p.v * dt;
      p.g.position.set(q.x, .16, q.z); p.g.rotation.y = q.a; p.x = q.x; p.z = q.z; p.g.visible = d2 < 110 * 110; if (p.g.visible && !para) p.mix.update(dt * p.v / 1.3);
    }
  } };
}
