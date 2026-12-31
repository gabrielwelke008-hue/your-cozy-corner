// Acabamento da imagem. No máximo: sombra de contato, brilho das luzes e cor. No leve: desenha direto na tela.
import * as THREE from 'three';
export async function criarImagem(r, cena, cam, alto) {
  if (!alto) return { mede() {}, pinta() { r.render(cena, cam); } };
  const [{ EffectComposer }, { N8AOPass }, { UnrealBloomPass }, { OutputPass }, { ShaderPass }] = await Promise.all([import('three/addons/postprocessing/EffectComposer.js'), import('./lib/N8AO.js'), import('three/addons/postprocessing/UnrealBloomPass.js'), import('three/addons/postprocessing/OutputPass.js'), import('three/addons/postprocessing/ShaderPass.js')]);
  const c = new EffectComposer(r), ao = new N8AOPass(cena, cam, 8, 8); ao.autoDetectTransparency = false; ao.configuration.transparencyAware = false; Object.assign(ao.configuration, { aoRadius: 1.9, distanceFalloff: 1, intensity: 2.6, gammaCorrection: false, halfRes: true, depthAwareUpsampling: true }); ao.setQualityMode('Medium'); ao.beautyRenderTarget.samples = 4; c.addPass(ao);
  // um ponto inválido viraria uma mancha preta ao passar pelo brilho: aqui ele é barrado
  const limpa = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; if(any(isnan(c))||any(isinf(c))){ c=vec3(0.); for(int i=0;i<4;i++){ vec3 q=texture2D(tDiffuse,u+vec2(float(i%2)*2.-1.,float(i/2)*2.-1.)*.003).rgb; if(!any(isnan(q))&&!any(isinf(q))) c=max(c,q); } } gl_FragColor=vec4(clamp(c,0.,30.),1.); }' }); c.addPass(limpa);
  const b = new UnrealBloomPass(new THREE.Vector2(8, 8), .16, .5, 1); c.addPass(b); c.addPass(new OutputPass());
  // cor: sombras um pouco frias, luzes quentes, verde e céu mais vivos, cantos levemente escuros
  const cor = new ShaderPass({ uniforms: { tDiffuse: { value: null } }, vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 u; uniform sampler2D tDiffuse; void main(){ vec3 c=texture2D(tDiffuse,u).rgb; float l=dot(c,vec3(.2126,.7152,.0722)); float s=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)); c=mix(vec3(l),c,1.+.14*(1.-s)); c=mix(c,c*c*(3.-2.*c),.22); c+=vec3(-.006,.0,.012)*(1.-l)+vec3(.016,.008,-.012)*l; vec2 q=u-.5; c*=1.-dot(q,q)*.28; gl_FragColor=vec4(c,1.); }' }); c.addPass(cor);
  return { c, ao, b, limpa, mede(w, h) { c.setPixelRatio(r.getPixelRatio()); c.setSize(w, h); }, pinta(dt) { c.render(dt); } };
}
