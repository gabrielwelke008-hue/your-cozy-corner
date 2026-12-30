// Imagens das pessoas (pele, roupa, cabelo): buscadas só quando alguém vai usar e soltas quando ninguém usa mais.
// A primeira escolha é a .ktx2, que continua comprimida na memória de vídeo (de 4 a 8 vezes menor). Se o aparelho não
// aceitar, ou o descompressor não abrir, vale a .webp de mesmo nome, e o jogo segue igual, só que gastando mais memória.
import * as THREE from 'three';
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js';

const espera = (p, ms) => new Promise((ok, mal) => { const t = setTimeout(() => mal(new Error('demorou')), ms); p.then(v => { clearTimeout(t); ok(v); }, e => { clearTimeout(t); mal(e); }); });

export function criarImagens(r, pasta = 'modelos/tex/') {
  const L = new Map(), web = new THREE.TextureLoader(); let ktx = null, usaKtx;
  const abre = () => usaKtx ??= (async () => { // prova com uma imagem pequena antes de confiar
    try {
      const c = r.getContext(); if (!['WEBGL_compressed_texture_astc', 'WEBGL_compressed_texture_etc', 'EXT_texture_compression_bptc', 'WEBGL_compressed_texture_s3tc'].some(e => c.getExtension(e))) return false;
      ktx = new KTX2Loader().setTranscoderPath('js/lib/libs/basis/').setWorkerLimit(2).detectSupport(r); (await espera(ktx.loadAsync(pasta + 'olho.ktx2'), 9000)).dispose(); return true;
    } catch (e) { console.warn('imagem comprimida indisponível:', e?.message || e); ktx?.dispose(); ktx = null; return false; }
  })();
  async function busca(n, cor) {
    let t; if (await abre()) try { t = await espera(ktx.loadAsync(pasta + n + '.ktx2'), 15000); } catch { t = null; } t ||= await web.loadAsync(pasta + n + '.webp');
    t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = cor ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.name = n; if (t.generateMipmaps) t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t;
  }
  return {
    pega(n, cor) { let q = L.get(n); if (!q) { q = { usos: 0, t: null, vem: busca(n, cor).then(t => { q.t = t; if (!q.usos) { t.dispose(); L.delete(n); } return t; }, e => { L.delete(n); throw e; }) }; L.set(n, q); } q.usos++; return q.vem; },
    larga(n) { const q = L.get(n); if (!q || --q.usos > 0 || !q.t) return; q.t.dispose(); L.delete(n); },
    get comprimida() { return ktx !== null; },
    // quanto está na memória de vídeo agora, em MB
    peso() { let s = 0; for (const { t } of L.values()) { if (!t) continue; if (t.isCompressedTexture) for (const m of t.mipmaps) s += m.data.byteLength; else s += t.image.width * t.image.height * 4 * 1.333; } return { imagens: L.size, mb: +(s / 1048576).toFixed(1) }; },
  };
}

// Põe nos pedestres as imagens que ficam fora do arquivo deles
export async function vestirGente(gltf, imagens) {
  const l = []; gltf.scene.traverse(m => { if (m.isMesh && m.userData.tex?.map) l.push(m); });
  await Promise.all(l.map(async m => { try { m.material.map = await imagens.pega(m.userData.tex.map, true); m.material.needsUpdate = true; } catch (e) { console.warn('imagem de', m.name, e?.message || e); } })); return gltf;
}
