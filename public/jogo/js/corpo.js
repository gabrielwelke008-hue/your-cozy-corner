// Corpo do jogador em peças: a pele inteira, o rosto, e por cima cabelo, camisa, calça e calçado, cada um uma malha própria
// presa nos mesmos ossos. A pele sabe quais peças escondem cada ponto (_oculta), então nada fura o pano.
// O arquivo principal traz a pele, o rosto e quatro peças de reserva; o resto vem de modelos/pecas/ na hora de vestir, e as
// imagens vêm de modelos/tex/. O que saiu do corpo há mais tempo sai também da memória.
// Feito por ferramentas/pecas.py e separar.mjs (dados do MakeHuman, CC0).
import * as THREE from 'three';
import { porApoio } from './apoio.js';
import { luzInterna } from './efeitos.js';

const FIXAS = ['corpo', 'olho', 'cilio', 'sobrancelha'], CABELO = /^(franja|curto|lado|tras|black|rabo)$/;
const RESERVA = { camisa: 'camiseta', calca: 'jeans', sapato: 'tenis', cabelo: 'franja' }, GUARDA = 3; // quantas peças fora de uso ficam prontas
export function criarCorpo(raiz, imagens, trazer) {
  const M = {}, E = {}, posto = {}, falhou = {}, vindo = {}, vezes = {}, luz = { value: 0 }, cab = { value: new THREE.Color() }, raspa = { value: 1 }; let esq = null, usa = {}, tapa = null, relogio = 0;
  function entra(m) {
    const n = m.name; if (E[n]) { m.material.dispose(); m.material = E[n].material; } const a = m.material, novo = !E[n]; E[n] ??= { material: a, base: !esq, uso: 0, pronta: false, tex: null }; M[n] = m; m.castShadow = !/olho|cilio|sobr/.test(n); m.receiveShadow = true; m.frustumCulled = false; m.visible = FIXAS.includes(n);
    if (!novo) return; a.envMapIntensity = .8; a.roughness = n === 'corpo' ? .62 : n === 'olho' ? .22 : CABELO.test(n) ? .58 : .86; if (a.normalScale) a.normalScale.setScalar(1.25); if (a.transparent) a.depthWrite = false; if (n === 'corpo') { a.transparent = false; a.alphaTest = 0; }
    luzInterna(a, luz); if (n === 'corpo') { // a cor do cabelo raspado mora no alfa da textura da pele
      const antes = a.onBeforeCompile; a.onBeforeCompile = (s, r) => { antes.call(a, s, r); s.uniforms.cab = cab; s.uniforms.raspa = raspa; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cab; uniform float raspa;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat pelo = clamp((1. - sampledDiffuseColor.a) / .53, 0., 1.); diffuseColor.a = 1.; diffuseColor.rgb = mix(diffuseColor.rgb, cab, pelo * raspa * .93);'); }; a.customProgramCacheKey = () => 'corpo'; }
  }
  // Traz a peça e as imagens dela; enquanto não chega, o boneco continua com a que estava
  function traz(n) {
    if (vindo[n] || E[n]?.pronta || falhou[n] > performance.now()) return;
    vindo[n] = (async () => {
      if (!M[n]) { const m = malhas((await trazer(n)).scene).find(q => q.name === n); if (!m) throw new Error('peça sem malha: ' + n); m.geometry.userData.de = [m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight]; M.corpo.parent.add(m); entra(m); esq.juntar(m); m.visible = false; }
      const q = E[n], t = Object.entries(M[n].userData.tex || {}), l = await Promise.allSettled(t.map(([k, i]) => imagens.pega(i, k === 'map'))), ruim = l.find(x => x.status === 'rejected');
      if (ruim) { l.forEach((x, i) => x.status === 'fulfilled' && imagens.larga(t[i][1])); throw ruim.reason; } t.forEach(([k], i) => { q.material[k] = l[i].value; }); q.material.needsUpdate = true; q.tex = t; q.pronta = true; vezes[n] = 0;
    })().catch(x => { falhou[n] = performance.now() + 4000; vezes[n] = (vezes[n] || 0) + 1; if (vezes[n] < 5) setTimeout(() => o.mostrar(), 4100); console.warn('peça', n, x?.message || x); }).finally(() => { delete vindo[n]; o.mostrar(); o.aoMudar?.(); });
  }
  function solta(n) { const e = E[n], m = M[n]; for (const [k, i] of e.tex || []) { e.material[k] = null; imagens.larga(i); } e.material.needsUpdate = true; e.tex = null; e.pronta = false; if (e.base) return; m.removeFromParent(); m.geometry.dispose(); delete M[n]; }
  function limpa(quer) { const l = Object.keys(E).filter(n => E[n].pronta && !FIXAS.includes(n) && !M[n].visible && !quer.has(n)).sort((a, b) => E[b].uso - E[a].uso); for (const n of l.slice(GUARDA)) solta(n); }
  const malhas = r => { const l = []; r.traverse(m => { if (m.isSkinnedMesh) l.push(m); }); return l; };
  { const l = malhas(raiz), c = l.find(m => m.name === 'corpo'); for (const m of l) { m.geometry.userData.de = [m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight]; entra(m); if (m !== c) m.skeleton = c.skeleton; } esq = porApoio(c, l); }
  const idx = M.corpo.geometry.index, oc = M.corpo.geometry.attributes._oculta, listas = new Map();
  function esconder(bits, chave, some) { const k = bits + chave; if (!listas.has(k)) { const l = []; for (let t = 0; t < idx.count; t += 3) { const q = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]; if (q.some(i => Math.round(oc.getX(i)) & bits) || some && q.every(some)) continue; l.push(...q); } if (listas.size > 24) { const v = [...listas.keys()].find(q => listas.get(q) !== M.corpo.geometry.index); listas.delete(v); } listas.set(k, new THREE.BufferAttribute(new Uint16Array(l), 1)); } M.corpo.geometry.setIndex(listas.get(k)); }
  const o = {
    malha: M.corpo, pecas: M, luz, get completo() { return !Object.keys(vindo).length; }, aoMudar: null,
    // espera tudo o que está sendo vestido agora chegar
    async pronto() { while (Object.keys(vindo).length) await Promise.all(Object.values(vindo)); },
    prontas: () => Object.keys(E).filter(n => E[n].pronta),
    // usa = { camisa, calca, sapato, cabelo: { peca, cor }, corCabelo, pele }; tapa = o que a máscara e o moletom cobrem
    vestir(q) { usa = { ...usa, ...q }; o.mostrar(); },
    cobrir(t) { tapa = t; o.mostrar(); },
    mostrar() {
      let bits = 0; const t = tapa || {}, quer = new Set(), v = tipo => {
        const p = usa[tipo]; if (!p?.peca) { posto[tipo] = null; return; } quer.add(p.peca); if (E[p.peca]?.pronta) posto[tipo] = p; else traz(p.peca);
        const u = posto[tipo] || (falhou[p.peca] ? { peca: RESERVA[tipo], cor: p.cor } : null), m = u && M[u.peca]; if (!m) return; if (!E[u.peca].pronta) traz(u.peca); quer.add(u.peca); m.visible = true; E[u.peca].uso = ++relogio; m.material.color.set(u.cor ?? 0xffffff); const b = m.userData.bit; if (b !== undefined && tipo !== 'cabelo') bits |= 1 << b; return m;
      };
      for (const n of FIXAS) if (!E[n].pronta) traz(n); for (const n in M) if (!FIXAS.includes(n)) M[n].visible = false; const camisa = v('camisa'); if (!camisa?.userData.inteiro) v('calca'); v('sapato'); if (t.camisa && camisa && !camisa.userData.inteiro) { camisa.visible = false; bits |= 1 << M.camiseta.userData.bit; }
      const c = usa.corCabelo ?? 0x4a3020; if (!t.cabelo && !(t.capuz && /black|rabo/.test(usa.cabelo?.peca))) { const m = v('cabelo'); m?.material.color.set(c).multiplyScalar(1.5); } cab.value.set(c).multiplyScalar(.42); raspa.value = usa.cabelo?.raspa ?? 1; M.sobrancelha.material.color.set(c).multiplyScalar(.7); M.cilio.material.color.set(0x1a120e); M.corpo.material.color.set(usa.pele ?? 0xffffff);
      esconder(bits, t.chave || '', t.some); limpa(quer);
    },
  };
  return o;
}
