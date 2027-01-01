// Lataria espelhada: uma câmera no lugar do carro desenha a rua em volta (as seis faces de um cubo, uma por vez) e o verniz reflete isso.
// Os carros perto do jogador usam o mesmo cubo; longe dele, o reflexo volta a ser o do céu.
import * as THREE from 'three';
export const RUA = { cubo: { value: null }, onde: { value: new THREE.Vector4(0, 0, 0, 0) } }; // onde: posição do cubo e força
export function criarLataria({ r, cena, alto }) {
  const T = alto ? 256 : 128, op = { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }, alvo = [new THREE.WebGLCubeRenderTarget(T, op), new THREE.WebGLCubeRenderTarget(T, op)], cc = new THREE.CubeCamera(.9, alto ? 320 : 140, alvo[0]); cc.coordinateSystem = r.coordinateSystem; cc.updateCoordinateSystem(); let f = 0, qual = 0, n = 0, cheio = false; RUA.cubo.value = alvo[0].texture;
  const p = new THREE.Vector3();
  return { alvo, passo(onde, esconde, calma) { // onde: meio do carro; esconde: o que não pode aparecer no próprio reflexo
    if (!onde) { RUA.onde.value.w = Math.max(0, RUA.onde.value.w - .05); cheio = RUA.onde.value.w > 0 && cheio; return; }
    if (cheio && ++n % (calma ? 3 : alto ? 1 : 2)) return; if (!f) p.copy(onde);
    const a = r.getRenderTarget(), af = r.getActiveCubeFace(), au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate, t = alvo[qual ^ 1], era = esconde.map(o => o && o.visible); esconde.forEach(o => { if (o) o.visible = false; }); r.shadowMap.autoUpdate = r.shadowMap.needsUpdate = false; cc.position.copy(p); cc.updateMatrixWorld(true);
    const fim = cheio ? f + 1 : 6; for (; f < fim; f++) { t.texture.generateMipmaps = f === 5; r.setRenderTarget(t, f); r.clear(); r.render(cena, cc.children[f]); }
    r.setRenderTarget(a, af); r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; esconde.forEach((o, i) => { if (o) o.visible = era[i]; });
    if (f > 5) { f = 0; qual ^= 1; RUA.cubo.value = alvo[qual].texture; RUA.onde.value.set(p.x, p.y, p.z, cheio ? RUA.onde.value.w : .2); cheio = true; } RUA.onde.value.w = Math.min(1, RUA.onde.value.w + .06); } };
}
