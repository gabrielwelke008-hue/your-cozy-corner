// Hora do dia: céu, sol e lua, névoa, janelas, postes e faróis mudam juntos.
import * as THREE from 'three';
import { CONFIG as C } from './config.js';
import { ceu, bola } from './texturas.js';
import { clima, noChao, ORDEM } from './efeitos.js';
import { altura } from './relevo.js';

const L = C.luz, cor = c => new THREE.Color(c);
// alto = altura do sol; aceso = janelas, letreiros e postes; noite = 0 a 1
const FASES = {
  tarde: { sol: cor(L.sol), forca: L.forcaSol, amb: L.ambiente, nevoa: cor(L.neblina), longe: 1, exp: L.exposicao, alto: L.direcao[1], aceso: 1, noite: 0, ceu: 0 },
  dia: { sol: cor(0xfff0d8), forca: 5, amb: .95, nevoa: cor(0xa9bccb), longe: 1.5, exp: .72, alto: .95, aceso: .22, noite: 0, ceu: 1 },
  noite: { sol: cor(0x8fa8e8), forca: 1.9, amb: 1.9, nevoa: cor(0x2b2140), longe: 1.05, exp: 1.08, alto: .8, aceso: 1.75, noite: 1, ceu: 2 },
};
const LINHA = [[0, 'noite'], [5.2, 'noite'], [6.2, 'tarde'], [7.8, 'dia'], [16, 'dia'], [17.4, 'tarde'], [18.6, 'tarde'], [19.7, 'noite'], [24, 'noite']];

export function criarTempo({ r, cena, sol, dirSol, postes, hora = 17.6 }) {
  const lados = [ceu(dirSol, 'tarde'), ceu(new THREE.Vector3(L.direcao[0], .95, L.direcao[2]).normalize(), 'dia'), ceu(new THREE.Vector3(L.direcao[0], .8, L.direcao[2]).normalize(), 'noite')], pm = new THREE.PMREMGenerator(r), amb = lados.map(t => pm.fromEquirectangular(t).texture); pm.dispose();
  const mat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, toneMapped: false, uniforms: { noite: clima.noite, a: { value: lados[0] }, b: { value: lados[0] }, t: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
    fragmentShader: 'varying vec3 d; uniform sampler2D a, b; uniform float t, noite; float hs(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.y); } void main(){ vec3 n = normalize(d); vec2 u = vec2(atan(n.z, n.x) * .15915494 + .5, asin(clamp(n.y, -1., 1.)) * .31830989 + .5); gl_FragColor = vec4(mix(textureLod(a, u, 0.).rgb, textureLod(b, u, 0.).rgb, t), 1.); if (noite > .3 && n.y > .06) { vec2 q = n.xz / (n.y + .35) * 46., c = floor(q), f = fract(q) - .5; float h = hs(c + 200.); vec2 o = vec2(hs(c + 71.), hs(c + 143.)) - .5; if (h > .72) gl_FragColor.rgb += vec3(.95, .97, 1.) * smoothstep(.075, .0, length(f - o * .8)) * (h - .72) * 5. * noite * smoothstep(.06, .3, n.y); }\n#include <colorspace_fragment>\n}' });
  const domo = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), mat); domo.frustumCulled = false; domo.renderOrder = -100; cena.add(domo); cena.background = null;
  // Postes: poça de luz no chão, halo na lâmpada e algumas luzes de verdade que acompanham o jogador
  const chao = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1, 4, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: bola('255,190,110'), color: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3, fog: false }), postes.length), M = new THREE.Matrix4(), halo = new Float32Array(postes.length * 3);
  postes.forEach((p, i) => { chao.setMatrixAt(i, M.makeScale(p.r * 2, 1, p.r * 2).setPosition(p.x, p.chao + .035, p.z)); halo.set([p.x, p.k ? -40 : p.y - .1, p.z], i * 3); }); chao.computeBoundingSphere(); noChao(chao, ORDEM.luz); const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.BufferAttribute(halo, 3)); const hm = new THREE.PointsMaterial({ map: bola('255,205,140'), color: 0, size: 2.3, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), halos = new THREE.Points(hg, hm); cena.add(chao, halos);
  const luzes = [...Array(C.qualidade.luzes)].map(() => { const l = new THREE.PointLight(0xffb870, 0, 17, 1.5); l.position.y = 6; cena.add(l); return { l, p: null, f: 0 }; });
  const farol = new THREE.SpotLight(0xffe6bd, 0, 55, .6, 1, 1.15); cena.add(farol, farol.target);
  const F = { sol: cor(0), nevoa: cor(0) }, mistura = (a, b, t) => { for (const k in a) if (a[k].isColor) F[k].copy(a[k]).lerp(b[k], t); else F[k] = a[k] + (b[k] - a[k]) * t; }; let amb0 = -1, conta = 0, claro = 0;
  const o = { esconde: [halos], hora, noite: 0, passa: 1 / 60, // uma hora do jogo por minuto
    texto() { const h = Math.floor(o.hora), m = Math.floor((o.hora - h) * 6) * 10; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; },
    pular() { const h = o.hora; o.hora = h >= 6 && h < 15 ? 17.6 : h >= 15 && h < 19 ? 20.5 : 10; conta = 0; o.atualizar(0, 0, 0, null); },
    atualizar(dt, x, z, carro) {
      o.hora = (o.hora + dt * o.passa) % 24; const h = o.hora;
      if (conta-- <= 0) { // a cor muda devagar: não precisa refazer a cada quadro
        conta = 12; let i = 0; while (LINHA[i + 1][0] <= h) i++; const [h0, n0] = LINHA[i], [h1, n1] = LINHA[i + 1], t = THREE.MathUtils.smoothstep((h - h0) / (h1 - h0), 0, 1), A = FASES[n0], B = FASES[n1]; mistura(A, B, t);
        mat.uniforms.a.value = lados[A.ceu]; mat.uniforms.b.value = lados[B.ceu]; mat.uniforms.t.value = t; const q = t < .5 ? A.ceu : B.ceu; if (q !== amb0) { cena.environment = amb[q]; amb0 = q; } cena.environmentIntensity = F.amb; sol.color.copy(F.sol); sol.intensity = F.forca; dirSol.set(L.direcao[0], F.alto, L.direcao[2]).normalize();
        cena.fog.color.copy(F.nevoa); cena.fog.far = L.neblinaLonge * F.longe; r.toneMappingExposure = F.exp; clima.noite.value = o.noite = F.noite; clima.aceso.value = F.aceso; chao.visible = halos.visible = F.noite > .02; chao.material.color.setRGB(.62, .44, .26).multiplyScalar(F.noite); hm.color.setRGB(1, .72, .42).multiplyScalar(F.noite * .8);
      }
      if (claro > 0 && (claro -= dt) <= 0) luzes[0].l.intensity = 0;
      for (const q of luzes) { if (claro > 0 && q === luzes[0]) continue; if (q.p) { const d = Math.hypot(q.p.x - x, q.p.z - z); if (d > 34 || o.noite < .02) q.quer = 0; else q.quer = 1; } if ((!q.p || q.f < .02 && !q.quer) && o.noite > .02) { let m = null, md = 32; for (const p of postes) { const d = Math.hypot(p.x - x, p.z - z); if (d < md && !luzes.some(k => k.p === p && k !== q)) { md = d; m = p; } } q.p = m; q.quer = m ? 1 : 0; if (m) q.l.position.set(m.x, m.y - .3 + altura(m.x, m.z), m.z); } q.f += ((q.quer || 0) - q.f) * (1 - Math.exp(-5 * dt)); q.l.intensity = q.f * o.noite * 95 * (q.p?.k || 1); }
      farol.intensity = carro && !carro.apagado ? 150 * Math.max(o.noite, .06) : 0; if (carro) { const s = Math.sin(carro.a), c = Math.cos(carro.a); const xa = carro.x + s * 1.9, za = carro.z + c * 1.9, xb = carro.x + s * 18, zb = carro.z + c * 18; farol.position.set(xa, carro.y + .85 + altura(xa, za), za); farol.target.position.set(xb, carro.y - .1 + altura(xb, zb), zb); }
    } };
  o.clarao = (x, y, z) => { const q = luzes[0]; q.l.position.set(x, y + altura(x, z), z); q.l.intensity = 26; q.p = null; q.f = 0; claro = .05; }; // clarão do tiro usa uma das luzes dos postes
  return o;
}
