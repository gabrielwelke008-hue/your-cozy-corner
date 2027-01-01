// Pintura automotiva em camadas: cor de fundo, flocos metálicos e verniz (clearcoat) liso por cima, um só jeito para todos os carros.
// O verniz reflete limpo e mais forte de lado (Fresnel, do próprio material); embaixo a cor escurece na borda, como tinta metálica de verdade.
import * as THREE from 'three'; import { RUA } from './lataria.js';
let T = null; function flocos() { if (T) return T; const n = 128, d = new Uint8Array(n * n * 4); let s = 5; const q = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n * n; i++) d.set([128 + (q() - .5) * 70, 128 + (q() - .5) * 70, 240, q() * 255], i * 4); T = new THREE.DataTexture(d, n, n); T.wrapS = T.wrapT = THREE.RepeatWrapping; T.magFilter = THREE.LinearFilter; T.minFilter = THREE.LinearMipmapLinearFilter; T.generateMipmaps = true; T.needsUpdate = true; return T; }
export const VERNIZ = { metalness: .5, roughness: .36, clearcoat: 1, clearcoatRoughness: .025, envMapIntensity: 1.5 };
// entra depois das outras mudanças do material. pos: posição na peça (varying já existente) ou nada, para criar uma
export function pintura(m, chave) {
  const antes = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { antes.call(m, s, r); s.uniforms.floco = { value: flocos() }; s.uniforms.ruaC = RUA.cubo; s.uniforms.ruaP = RUA.onde;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPc, vNc, vWc;').replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;\n#endif\nvWc=(modelMatrix*wq).xyz; }').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPc=position; vNc=abs(normal);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPc, vNc; uniform sampler2D floco; varying vec3 vWc; uniform samplerCube ruaC; uniform vec4 ruaP;').replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
    { vec2 q=vNc.y>.6?vPc.xz:vNc.x>.6?vPc.zy:vPc.xy; vec3 olho=normalize(vViewPosition); float d=length(vViewPosition), l=smoothstep(10.,2.,d), f0=clamp(dot(normal,olho),0.,1.); vec4 f=texture2D(floco,q*9.), g=texture2D(floco,q*23.);
      float tinta=smoothstep(.25,.5,metalnessFactor); // só onde é tinta: vidro e borracha do mesmo material ficam de fora
      diffuseColor.rgb*=mix(1.,mix(.52,1.12,pow(f0,.7)),tinta); diffuseColor.rgb+=diffuseColor.rgb*(step(.90,f.a)*.45+step(.93,g.a)*.6)*l*tinta;
      normal=normalize(normal+vec3(f.xy-.5,0.)*.30*l*tinta); }`)
      // carro limpo e encerado: o verniz reflete mais, e reflete a rua de verdade
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nfloat cera=smoothstep(.25,.5,metalnessFactor); material.clearcoatF0=vec3(mix(.04,.11,cera));')
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
    { vec3 R=inverseTransformDirection(reflect(-geometryViewDir,geometryClearcoatNormal),viewMatrix); float w=ruaP.w*cera*smoothstep(34.,16.,distance(vWc,ruaP.xyz)); if(w>.01){ vec3 b=min(textureCube(ruaC,R).rgb,vec3(12.)); float cinza=dot(b,vec3(.3,.59,.11)); b=mix(vec3(cinza),b,1.25)*(.55+.75*smoothstep(.15,1.1,cinza)); clearcoatRadiance=mix(clearcoatRadiance,b,w); } clearcoatRadiance*=1.-.85*cera*smoothstep(.12,.5,length(fwidth(geometryClearcoatNormal))); }`); }; m.customProgramCacheKey = () => k + '|verniz' + (chave || ''); return m;
}
