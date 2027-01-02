// Sombra macia debaixo de cada árvore: escura junto do tronco e larga debaixo da copa, mesmo com o céu nublado ou à noite.
import * as THREE from 'three';
export function sombraArvores(L) { // [x, altura, y, raio da copa, raio do tronco]
  const p = [], u = [], k = [], ix = []; for (const [x, z, y, R, t] of L) for (const [r, f, h] of [[R, .60, .012], [t * 3.2, .70, .016]]) { const b = p.length / 3; for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(x + a * r, z + h, -(y + c * r)); u.push(a, c); k.push(f); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('canto', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('forca', new THREE.Float32BufferAttribute(k, 1)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.MultiplyBlending, toneMapped: false, vertexShader: 'attribute vec2 canto; attribute float forca; varying vec2 c; varying float f; void main(){ c=canto; vec4 q=modelViewMatrix*vec4(position,1.); f=forca*(1.-smoothstep(70.,150.,-q.z)); gl_Position=projectionMatrix*q; }', fragmentShader: 'varying vec2 c; varying float f; void main(){ float a=max(0.,1.-dot(c,c)); gl_FragColor=vec4(vec3(1.-clamp(f*a*(1.6-.6*a),0.,.85)),1.); }' });
  const q = new THREE.Mesh(g, m); q.name = 'sombra_arvores'; q.frustumCulled = false; q.renderOrder = 1; q.userData.projeta = false; return q;
}
