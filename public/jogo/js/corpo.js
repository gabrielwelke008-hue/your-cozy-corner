// Corpo do jogador em peças: a pele inteira, o rosto, e por cima cabelo, camisa, calça e calçado, cada um uma malha própria
// presa nos mesmos ossos. A pele sabe quais peças escondem cada ponto (_oculta), então nada fura o pano.
// Feito por ferramentas/pecas.py (dados do MakeHuman, CC0).
import * as THREE from 'three';
import { porApoio } from './apoio.js';
import { luzInterna } from './efeitos.js';

const FIXAS = ['corpo', 'olho', 'cilio', 'sobrancelha'], CABELO = /^(franja|curto|lado|tras|black|rabo)$/;
export function criarCorpo(raiz) {
  const M = {}, luz = { value: 0 }, cab = { value: new THREE.Color() }, raspa = { value: 1 }; let esq = null, extra = false, usa = {}, tapa = null;
  function entra(m) {
    const n = m.name, a = m.material; M[n] = m; m.castShadow = !/olho|cilio|sobr/.test(n); m.receiveShadow = true; m.frustumCulled = false; m.visible = FIXAS.includes(n);
    a.envMapIntensity = .8; a.roughness = n === 'corpo' ? .62 : n === 'olho' ? .22 : CABELO.test(n) ? .58 : .86; if (a.normalScale) a.normalScale.setScalar(1.25); if (a.transparent) a.depthWrite = false; if (n === 'corpo') { a.transparent = false; a.alphaTest = 0; }
    luzInterna(a, luz); if (n === 'corpo') { // a cor do cabelo raspado mora no alfa da textura da pele
      const antes = a.onBeforeCompile; a.onBeforeCompile = (s, r) => { antes.call(a, s, r); s.uniforms.cab = cab; s.uniforms.raspa = raspa; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 cab; uniform float raspa;').replace('#include <map_fragment>', '#include <map_fragment>\nfloat pelo = clamp((1. - sampledDiffuseColor.a) / .53, 0., 1.); diffuseColor.a = 1.; diffuseColor.rgb = mix(diffuseColor.rgb, cab, pelo * raspa * .93);'); }; a.customProgramCacheKey = () => 'corpo'; }
  }
  const malhas = r => { const l = []; r.traverse(m => { if (m.isSkinnedMesh) l.push(m); }); return l; };
  { const l = malhas(raiz), c = l.find(m => m.name === 'corpo'); for (const m of l) { m.geometry.userData.de = [m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight]; entra(m); if (m !== c) m.skeleton = c.skeleton; } esq = porApoio(c, l); }
  const idx = M.corpo.geometry.index, oc = M.corpo.geometry.attributes._oculta, listas = new Map();
  function esconder(bits, chave, some) { const k = bits + chave; if (!listas.has(k)) { const l = []; for (let t = 0; t < idx.count; t += 3) { const q = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]; if (q.some(i => Math.round(oc.getX(i)) & bits) || some && q.every(some)) continue; l.push(...q); } if (listas.size > 24) { const [v] = listas.keys(); listas.get(v).array = null; listas.delete(v); } listas.set(k, new THREE.BufferAttribute(new Uint16Array(l), 1)); } M.corpo.geometry.setIndex(listas.get(k)); }
  const o = {
    malha: M.corpo, pecas: M, luz, get completo() { return extra; },
    // o segundo arquivo chega depois do jogo aberto
    juntar(r) { for (const m of malhas(r)) { m.geometry.userData.de = [m.geometry.attributes.skinIndex, m.geometry.attributes.skinWeight]; M.corpo.parent.add(m); entra(m); esq.juntar(m); } extra = true; o.vestir(usa); },
    // usa = { camisa, calca, sapato, cabelo: { peca, cor }, corCabelo, pele }; tapa = o que a máscara e o moletom cobrem
    vestir(q) { usa = { ...usa, ...q }; o.mostrar(); },
    cobrir(t) { tapa = t; o.mostrar(); },
    mostrar() {
      let bits = 0; const v = (tipo, reserva) => { const p = usa[tipo]; if (!p?.peca) return; const m = M[p.peca] || M[reserva]; if (!m) return; m.visible = true; m.material.color.set(p.cor ?? 0xffffff); const b = m.userData.bit; if (b !== undefined && !(tipo === 'cabelo')) bits |= 1 << b; return m; };
      for (const n in M) if (!FIXAS.includes(n)) M[n].visible = false; const t = tapa || {}, camisa = v('camisa', 'camiseta'); if (!camisa?.userData.inteiro) v('calca', 'jeans'); v('sapato', 'tenis'); if (t.camisa && camisa && !camisa.userData.inteiro) { camisa.visible = false; bits |= 1 << M.camiseta.userData.bit; }
      const c = usa.corCabelo ?? 0x4a3020; if (!t.cabelo && !(t.capuz && /black|rabo/.test(usa.cabelo?.peca))) { const m = v('cabelo', 'franja'); m?.material.color.set(c).multiplyScalar(1.5); } cab.value.set(c).multiplyScalar(.42); raspa.value = usa.cabelo?.raspa ?? 1; M.sobrancelha.material.color.set(c).multiplyScalar(.7); M.cilio.material.color.set(0x1a120e); M.corpo.material.color.set(usa.pele ?? 0xffffff);
      esconder(bits, t.chave || '', t.some);
    },
  };
  return o;
}
