// Separa o corpo do jogador em arquivos que o jogo busca só quando precisa:
//   modelos/personagem.glb       pele, rosto, animações e as 4 peças de reserva, sem imagem dentro
//   modelos/pecas/<nome>.glb     uma peça de roupa ou cabelo cada, sem imagem dentro
//   modelos/tex/<nome>.ktx2      imagem que fica comprimida também na memória de vídeo (Basis Universal)
//   modelos/tex/<nome>.webp      a mesma imagem, para o aparelho que não aceitar a comprimida
// uso: node separar.mjs base.glb resto.glb pasta-dos-modelos      (depois de apertar_pecas.mjs)
//      node separar.mjs pedestre.glb - pasta-dos-modelos          tira as imagens de dentro do arquivo dos pedestres
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import { prune, cloneDocument } from '@gltf-transform/functions';
import sharp from 'sharp'; import fs from 'fs'; import os from 'os'; import { fork } from 'child_process'; import { fileURLToPath } from 'url';

const decodifica = async b => { const { data, info } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); return { data: new Uint8Array(data), width: info.width, height: info.height }; };
if (process.send) { // ajudante: comprime uma imagem de cada vez
  const { encodeToKTX2 } = await import('ktx2-encoder'); const log = console.log; process.on('message', async ({ de, para, relevo }) => {
    console.log = () => {}; const b = await sharp(de).png().toBuffer();
    // cor: ETC1S (menor de baixar). relevo: UASTC, porque ETC1S deixa a luz em quadradinhos
    const k = await encodeToKTX2(new Uint8Array(b), { isUASTC: relevo, needSupercompression: relevo, enableRDO: relevo, rdoQualityLevel: 1.5, qualityLevel: 230, compressionLevel: 3, generateMipmap: true, isNormalMap: relevo, isPerceptual: !relevo, isSetKTX2SRGBTransferFunc: !relevo, imageDecoder: decodifica });
    fs.writeFileSync(para, k); console.log = log; process.send(k.length);
  });
} else {
  const [, , base, resto, saida] = process.argv, gente = resto === '-'; await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]); const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
  for (const d of ['pecas', 'tex']) fs.mkdirSync(saida + '/' + d, { recursive: true }); const fila = new Map(), feitos = new Map();
  for (const [arq, junto] of gente ? [[base, true]] : [[base, true], [resto, false]]) {
    const doc = await io.read(arq); doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
    for (const m of doc.getRoot().listMeshes()) { // guarda na peça o nome das imagens e solta as imagens do arquivo
      const a = m.listPrimitives()[0].getMaterial(), tex = feitos.get(a) || {}; feitos.set(a, tex); for (const [k, t, solta] of [['map', a.getBaseColorTexture(), () => a.setBaseColorTexture(null)], ['normalMap', a.getNormalTexture(), () => a.setNormalTexture(null)]]) {
        if (!t) continue; solta(); const im = Buffer.from(t.getImage()), relevo = k === 'normalMap', { channels: c } = await sharp(im).stats(), lisa = c.every(x => x.stdev < 1.2);
        const nome = t.getName(); tex[k] = nome; if (fila.has(nome)) continue; let s = sharp(im), [w, h] = lisa ? [8, 8] : t.getSize(); /* cor lisa não precisa de imagem grande */ const r4 = v => Math.max(4, Math.round(v / 4) * 4); if (relevo && Math.max(w, h) > 512) { w /= 2; h /= 2; } w = r4(w); h = r4(h); s = s.resize(w, h, { kernel: 'lanczos3', fit: 'fill' });
        const f = `${saida}/tex/${nome}.webp`; await s.webp({ quality: relevo ? 90 : 84, alphaQuality: 90 }).toFile(f); fila.set(nome, { de: f, para: `${saida}/tex/${nome}.ktx2`, relevo });
      } m.setExtras({ ...m.getExtras(), tex });
    }
    if (junto) { await doc.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true })); await io.write(saida + (gente ? '/pedestre.glb' : '/personagem.glb'), doc); continue; }
    for (const m of doc.getRoot().listMeshes()) { const n = m.getName(), d = cloneDocument(doc); for (const q of d.getRoot().listMeshes()) if (q.getName() !== n) { for (const x of d.getRoot().listNodes()) if (x.getMesh() === q) x.dispose(); q.dispose(); } await d.transform(prune({ keepAttributes: true, keepLeaves: true, keepExtras: true })); await io.write(`${saida}/pecas/${n}.glb`, d); }
  }
  const l = [...fila.values()].sort((a, b) => fs.statSync(b.de).size - fs.statSync(a.de).size), eu = fileURLToPath(import.meta.url); await Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, () => new Promise((ok, mal) => { const f = fork(eu, [], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] }), vai = () => { const q = l.shift(); if (q) f.send(q); else { f.kill(); ok(); } }; f.on('message', vai); f.on('error', mal); f.on('exit', c => c && mal(new Error('compressor parou: ' + c))); vai(); })));
  const soma = p => fs.readdirSync(saida + '/' + p).reduce((s, f) => { const e = f.split('.').pop(); s[e] = (s[e] || 0) + (fs.statSync(`${saida}/${p}/${f}`).size >> 10); return s; }, {}); console.log('base KB', fs.statSync(saida + (gente ? '/pedestre.glb' : '/personagem.glb')).size >> 10, 'pecas', soma('pecas'), 'tex', soma('tex'));
}
