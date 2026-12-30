// Ladeiras. A conta do jogo (batida, tiro, passo) continua no plano; aqui a cidade é erguida na hora de desenhar.
// Cada cruzamento tem uma altura e a rua sobe ou desce entre eles. Quadra com loja, posto ou delegacia fica plana.
import * as THREE from 'three';
import { CONFIG } from './config.js';
const M = CONFIG.mundo, N = M.raioQuadras, P = M.passo, L = 2 * N + 2;
export const BAIRROS = {
  praca: { nome: 'Praça da Matriz', cor: '#8d8274' }, centro: { nome: 'Centro', cor: '#8c6a5c' }, morro: { nome: 'Morro do Cruzeiro', cor: '#a8683f' },
  vila: { nome: 'Vila Nova', cor: '#7f8f5c' }, orla: { nome: 'Orla', cor: '#6f97a3' }, galpoes: { nome: 'Galpões', cor: '#77787c' },
};
export const bairroDe = (i, j) => Math.abs(i) <= 1 && Math.abs(j) <= 1 ? 'praca' : i >= 0 && j <= -2 ? 'centro' : i <= -1 && j <= -2 ? 'morro' : i <= -2 || i <= 0 && j >= 2 ? 'vila' : j >= 2 ? 'galpoes' : 'orla';
const Q = v => Math.max(-N, Math.min(N, Math.round(v / P)));
export const bairroEm = (x, z) => Math.max(Math.abs(x), Math.abs(z)) > (N + .5) * P + 10 ? null : bairroDe(Q(x), Q(z));
export const RUAS = {
  x: ['Rua do Porto', 'Rua das Mangueiras', 'Ladeira da Fonte', 'Rua São Bento', 'Rua da Matriz', 'Rua do Comércio', 'Rua Quinze', 'Avenida Central', 'Rua dos Ipês', 'Avenida Beira-Mar'], // correm de norte a sul
  z: ['Avenida do Norte', 'Ladeira do Cruzeiro', 'Rua da Pedreira', 'Rua do Ouro', 'Rua da Feira', 'Rua do Coreto', 'Rua Nova', 'Rua das Oficinas', 'Rua do Trilho', 'Avenida do Sul'], // de leste a oeste
};
// Nome da rua em que este ponto está, ou null dentro da quadra
export function ruaEm(x, z) { const a = Math.round(x / P + N + .5), b = Math.round(z / P + N + .5), dx = Math.abs(x - (a - N - .5) * P), dz = Math.abs(z - (b - N - .5) * P); if (Math.min(dx, dz) > 12 || a < 0 || b < 0 || a >= L || b >= L) return null; return dx < dz ? RUAS.x[a] : RUAS.z[b]; }

// Alturas dos cruzamentos: um desejo suave por bairro, depois as quadras especiais igualam os quatro cantos
const alvo = (a, b) => { const x = a - N - .5, z = b - N - .5, m = (cx, cz, r, h) => h * Math.max(0, 1 - ((x - cx) ** 2 + (z - cz) ** 2) / (r * r)); return m(-3, -2.6, 2.2, 17) + m(3, -2.6, 2.4, 9) + m(-2.5, 1.5, 1.8, 10) + m(-.5, 2.5, 1.3, -4) + m(3, .2, 1.8, 6); };
const pai = [...Array(L * L).keys()], raiz = k => pai[k] === k ? k : pai[k] = raiz(pai[k]), junta = (a, b) => { pai[raiz(a)] = raiz(b); };
export const PLANAS = [[0, 0], [0, -1], M.campo, ...M.postos, ...M.armas, ...M.delegacias];
const no = (a, b) => b * L + a, borda = [];
for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) if (!a || !b || a === L - 1 || b === L - 1) borda.push(no(a, b));
for (const k of borda) junta(k, borda[0]);
for (const [i, j] of PLANAS) { const a = i + N, b = j + N; junta(no(a, b), no(a + 1, b)); junta(no(a, b), no(a, b + 1)); junta(no(a, b), no(a + 1, b + 1)); }
const soma = {}; for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) { const r = raiz(no(a, b)); (soma[r] ??= []).push(alvo(a, b)); }
soma[raiz(borda[0])] = [0]; { const r = raiz(no(N, N)); soma[r] = [0]; } // a praça fica no zero
export const NOS = pai.map((_, k) => { const l = soma[raiz(k)]; return +(l.reduce((s, v) => s + v, 0) / l.length).toFixed(3); });
{ let mudou = true; for (let v = 0; v < 60 && mudou; v++) { mudou = false; for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) for (const [c, d] of [[a + 1, b], [a, b + 1]]) { if (c >= L || d >= L) continue; const k = no(a, b), q = no(c, d), D = NOS[k] - NOS[q]; if (Math.abs(D) > 7.2) { const alto = Math.abs(NOS[k]) > Math.abs(NOS[q]) ? k : q, r = raiz(alto), novo = NOS[alto] - Math.sign(NOS[alto]) * (Math.abs(D) - 7.1); for (let t = 0; t < NOS.length; t++) if (raiz(t) === r) NOS[t] = novo; mudou = true; } } } }
const S = t => t * t * (3 - 2 * t), dS = t => 6 * t * (1 - t);
export function altura(x, z) { const u = Math.max(0, Math.min(L - 1.0001, x / P + N + .5)), v = Math.max(0, Math.min(L - 1.0001, z / P + N + .5)), a = Math.floor(u), b = Math.floor(v), s = S(u - a), t = S(v - b), k = b * L + a; return (NOS[k] * (1 - s) + NOS[k + 1] * s) * (1 - t) + (NOS[k + L] * (1 - s) + NOS[k + L + 1] * s) * t; }
export function rampa(x, z) { const e = .5; return [(altura(x + e, z) - altura(x - e, z)) / (2 * e), (altura(x, z + e) - altura(x, z - e)) / (2 * e)]; }
export const plana = (i, j) => { const k = no(i + N, j + N), h = NOS[k]; return [1, L, L + 1].every(q => Math.abs(NOS[k + q] - h) < .01); };

// A mesma conta na placa de vídeo, para tudo que se mexe
const F = v => v.toFixed(4);
export const GLSL = `
const float RNO[${L * L}] = float[${L * L}](${NOS.map(F).join(',')});
float relevo(vec2 p){ vec2 u = clamp(p / ${F(P)} + ${F(N + .5)}, 0., ${F(L - 1.0001)}); ivec2 c = ivec2(floor(u)); vec2 f = fract(u); f = f * f * (3. - 2. * f); int k = c.y * ${L} + c.x; return mix(mix(RNO[k], RNO[k + 1], f.x), mix(RNO[k + ${L}], RNO[k + ${L + 1}], f.x), f.y); }
`;
const C = THREE.ShaderChunk;
C.clipping_planes_pars_vertex += `\n#ifndef PLANO\n${GLSL}\n#endif\n`;
C.project_vertex = C.project_vertex.replace('gl_Position =', `#ifndef PLANO
 vec4 rW = vec4( transformed, 1.0 );
 #ifdef USE_INSTANCING
  rW = instanceMatrix * rW;
 #endif
 rW = modelMatrix * rW; mvPosition.xyz += mat3( viewMatrix ) * vec3( 0., relevo( rW.xz ), 0. );
#endif
gl_Position =`);
C.worldpos_vertex = C.worldpos_vertex.replace(/worldPosition = modelMatrix \* worldPosition;/, 'worldPosition = modelMatrix * worldPosition;\n#ifndef PLANO\n worldPosition.y += relevo( worldPosition.xz );\n#endif');
export const fixo = m => { (m.defines ??= {}).PLANO = ''; return m; }; // já nasce na altura certa, ou não segue o chão
{ const f = THREE.Frustum.prototype.intersectsSphere, e = new THREE.Sphere(), G = Math.max(...NOS.map(Math.abs)) + .5; THREE.Frustum.prototype.intersectsSphere = function (s) { e.center.copy(s.center); e.radius = s.radius + G; return f.call(this, e); }; }
