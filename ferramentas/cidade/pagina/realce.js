// Realce: o que faz a luz e as superfícies parecerem de verdade. Mexe nos pedaços de shader do three uma vez só, antes de qualquer material nascer.
// 1) sombra que nasce dura no pé do objeto e amolece com a distância; 2) luz do sol que bate no chão e volta para as paredes; 3) relevo miúdo, brilho e sujeira
// que variam ponto a ponto em cada material; 4) ar que clareia para o lado do sol e fica mais denso perto do chão.
import * as THREE from 'three';
import { sorteio } from './kit.js';
export const ceuU = {}, ruidoR = { value: null }, nuvS = { value: null }, nuvF = { value: 0 }, solR = { value: new THREE.Vector4(0, 1, 0, 0) }, corAr = { value: new THREE.Color(0, 0, 0) }; // solR: direção do sol e força do brilho no ar
const troca = (k, a, b) => { const s = THREE.ShaderChunk[k]; if (!s.includes(a)) { console.error('realce: o three mudou em ' + k); return; } THREE.ShaderChunk[k] = s.replace(a, () => b); };
// r e g: inclinação do relevo miúdo; b: manchas largas; a: grão. Tudo se repete sem emenda
function ruido(N) {
  const r = sorteio(41), g = f => { const t = new Float32Array(f * f).map(() => r()); return (x, y) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const v = (p, q) => t[(q % f) * f + p % f]; return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b; }; };
  const L = [3, 7, 15, 33].map(g), F = [27, 61, 127, 251].map(g), h = new Float32Array(N * N), d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, k = y * N + x, a = F[0](u, v), b = F[1](u, v), c = F[2](u, v), e = F[3](u, v); h[k] = a * .42 + b * .3 + c * .2 + e * .12 - Math.max(0, b - .74) * 1.5; d[k * 4 + 2] = (L[0](u, v) * .42 + L[1](u, v) * .28 + L[2](u, v) * .18 + L[3](u, v) * .12) * 255; d[k * 4 + 3] = (c * .4 + e * .6) * 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const k = y * N + x, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x]; d[k * 4] = Math.max(0, Math.min(255, 127.5 - dx * 340)); d[k * 4 + 1] = Math.max(0, Math.min(255, 127.5 - dy * 340)); }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}
export const IGN = 'float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }';
export function ligaRealce(alto) {
  ruidoR.value = ruido(alto ? 512 : 256); const C = THREE.ShaderChunk;
  C.lights_pars_begin += `\nuniform sampler2D ruidoR; uniform vec4 solR; uniform sampler2D nuvS; uniform float nuvF; float solVe=1., nuvT=1., solX=1., aoS=1., briS=0.;\n`;
  if (alto) {
    // penumbra: mede a que distância está quem faz a sombra e abre o borrão na mesma proporção. shadowRadius = quanto o sol se espalha, na escala do mapa
    troca('shadowmap_pars_fragment', 'float getShadow( sampler2D shadowMap', IGN + `
      vec2 vogel(int i, float n, float a){ float t=float(i)*2.3999632+a; return vec2(cos(t),sin(t))*sqrt((float(i)+.5)/n); }
      float macia( sampler2D m, vec2 tam, vec3 c, float k ){ vec2 tx=1./tam; float a=ign(gl_FragCoord.xy)*6.2831853, R=clamp(k*.055,3.*tx.x,.0055), s=0., n=0.;
        for(int i=0;i<8;i++){ vec2 o=vogel(i,8.,a)*R; float d=unpackRGBAToDepth(texture2D(m,c.xy+o)); if(d<c.z-length(o)*.5){ s+=d; n+=1.; } }
        if(n<.5) return min(1.,.25*(texture2DCompare(m,c.xy+tx*vec2(.4,.4),c.z)+texture2DCompare(m,c.xy+tx*vec2(-.4,.4),c.z)+texture2DCompare(m,c.xy+tx*vec2(.4,-.4),c.z)+texture2DCompare(m,c.xy+tx*vec2(-.4,-.4),c.z)));
        float p=clamp((c.z-s/n)*k,1.35*tx.x,R), q=0.; for(int i=0;i<16;i++){ vec2 o=vogel(i,16.,a+1.7)*p; q+=texture2DCompare(m,c.xy+o,c.z-max(0.,length(o)-1.5*tx.x)*.5); } return q/16.; }
      float getShadow( sampler2D shadowMap`);
    troca('shadowmap_pars_fragment', '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )', '#elif defined( SHADOWMAP_TYPE_PCF_SOFT )\n shadow = macia( shadowMap, shadowMapSize, shadowCoord.xyz, shadowRadius );\n #elif defined( NUNCA )');
  }
  // guarda se o sol chega aqui, para a luz rebatida saber
  { const s = C.lights_fragment_begin, i = s.indexOf('RE_Direct( directLight', s.indexOf('NUM_DIR_LIGHTS > 0')); if (i < 0) console.error('realce: luz'); C.lights_fragment_begin = s.slice(0, i) + '#if UNROLLED_LOOP_INDEX == 0\n nuvT = mix(1.,texture2D(nuvS,(cameraPosition+geometryPosition*mat3(viewMatrix)).xz/2400.+.5).r,nuvF); directLight.color *= nuvT*solX;\n solVe = max(directLight.color.r,directLight.color.g) / max(solX,.2) / max(1e-4,max(directionalLight.color.r,directionalLight.color.g));\n #endif\n ' + s.slice(i); }
  C.lights_fragment_end += `
  #if NUM_DIR_LIGHTS > 0 && defined( STANDARD )
  { vec3 nB=geometryNormal*mat3(viewMatrix); float sB=max(solR.y,0.)*nuvT, dB=.5-.5*nB.y, lado=.75+.25*dot(normalize(nB.xz+1e-4),-normalize(solR.xz+1e-4)); vec2 pB=(cameraPosition-vViewPosition*mat3(viewMatrix)).xz; float aB=texture2D(areiaM,(pB+meiaLuz)/(2.*meiaLuz)).r; // na praia a areia clara devolve luz quente para tudo que está em pé
    reflectedLight.indirectDiffuse+=directionalLights[0].color*mix(vec3(.40,.35,.28),vec3(.86,.70,.49),aB)*sB*dB*lado*mix(mix(.20,.62,aB),mix(.62,.80,aB),solVe)*diffuseColor.rgb*RECIPROCAL_PI*(1.-metalnessFactor); }
  #endif\n`;
  // pele e orelha: a luz entra, se espalha avermelhada e sai do outro lado da sombra. Só em quem pede (define PELE)
  C.lights_fragment_end += `
  #if defined( PELE ) && NUM_DIR_LIGHTS > 0 && defined( STANDARD )
  { vec3 kP=diffuseColor.rgb; float pP=PELE*smoothstep(.10,.30,(kP.r-kP.b)/max(kP.r,.02))*step(kP.b,kP.g*1.05)*smoothstep(.03,.12,kP.r); if(pP>.01){ vec3 lP=directionalLights[0].direction; float nP=dot(geometryNormal,lP); vec3 wP=max(vec3(0.),(nP+vec3(.42,.17,.09))/(1.+vec3(.42,.17,.09)))-max(nP,0.); reflectedLight.directDiffuse+=directionalLights[0].color*nuvT*kP*vec3(1.,.52,.38)*wP*pP*mix(.25,1.,solVe)*RECIPROCAL_PI; float tP=pow(max(dot(-geometryViewDir,lP),0.),4.)*pow(1.-max(dot(geometryNormal,geometryViewDir),0.),2.); reflectedLight.directDiffuse+=directionalLights[0].color*nuvT*vec3(.55,.12,.05)*tP*pP*.35; } }
  #endif\n`;
  // chão áspero e seco não vira espelho nem olhando rente contra o sol: areia, terra e reboco ficam foscos
  C.lights_physical_fragment += '\n  { float fz=smoothstep(.55,.95,material.roughness)*(1.-metalnessFactor); material.specularF90=mix(1.,.12,fz); material.specularColor*=mix(1.,.55,fz); }\n';
  // superfície: só em quem pede (defines RUG, MIC e SUJO, de 0 a 1; ESCR para paredes que escorrem)
  C.roughnessmap_fragment += `
  #ifdef RUG
  vec3 pR=cameraPosition-vViewPosition*mat3(viewMatrix), nG=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)))*mat3(viewMatrix), aR=abs(nG); float dR=length(vViewPosition);
  vec2 uR=aR.y>.62?pR.xz:aR.x>aR.z?vec2(pR.z,pR.y):vec2(pR.x,pR.y); vec4 r1=texture2D(ruidoR,uR*.071), r2=texture2D(ruidoR,uR*.47+.31), r3=texture2D(ruidoR,uR*1.9);
  float mR=(r1.b-.5)*.9+(r2.b-.5)*.6; diffuseColor.rgb*=1.+SUJO*(mR*.62+(r3.a-.5)*.30*smoothstep(28.,6.,dR));
  #ifdef ESCR
  if(aR.y<.4){ float eR=texture2D(ruidoR,vec2(uR.x*.31,uR.y*.018)).b, fR=texture2D(ruidoR,vec2(uR.x*1.3,uR.y*.05+.5)).b; diffuseColor.rgb*=1.-SUJO*.42*smoothstep(.50,.72,eR*.6+fR*.4)*vec3(.92,1.,1.1); }
  #endif
  roughnessFactor=clamp(roughnessFactor+RUG*(mR*.55+(r3.a-.5)*.4),.04,1.);
  #endif\n`;
  // PBR: um mapa só por material (roughnessMap) com oclusão em R, rugosidade em G e altura em B. FUNDO = quantos metros a fresta afunda; quem olha de lado vê a fresta por trás da borda
  if (alto) {
    C.map_pars_fragment += '\n#ifdef PBR\n vec2 pOf=vec2(0.);\n#endif\n';
    C.map_fragment = `#ifdef FUNDO
    { float dP=length(vViewPosition), kP=smoothstep(16.,9.,dP); if(kP>0.){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition), nP=normalize(cross(q0,q1)); vec2 s0=dFdx(vMapUv), s1=dFdy(vMapUv); vec3 aP=cross(q1,nP), bP=cross(nP,q0); float dt=dot(q0,aP);
      if(abs(dt)>1e-14){ vec3 rP=-vViewPosition/dP; float inc=max(abs(dot(rP,nP)),.22); vec2 g=vec2(dot(aP*s0.x+bP*s1.x,rP),dot(aP*s0.y+bP*s1.y,rP))/dt*(FUNDO*kP/inc); if(dot(g,g)<.04){
        const float n=12.; vec2 e=g/n, u=vMapUv; float f=0., h=1.-texture2D(roughnessMap,u).b, f0=0., h0=h; for(int i=0;i<12;i++){ if(f>=h) break; f0=f; h0=h; u+=e; f+=1./n; h=1.-textureGrad(roughnessMap,u,s0,s1).b; }
        float a=f-h, b=h0-f0, w=a+b>1e-4?a/(a+b):0.; pOf=u-e*w-vMapUv; } } } }
    #endif
` + C.map_fragment.replaceAll('vMapUv', 'PUV(vMapUv)');
    C.map_pars_fragment += '\n#ifdef PBR\n #define PUV(a) (a+pOf)\n#else\n #define PUV(a) a\n#endif\n';
    C.normal_fragment_maps = C.normal_fragment_maps.replaceAll('vNormalMapUv', 'PUV(vNormalMapUv)'); C.normal_pars_fragment += '\n#ifndef PUV\n #define PUV(a) a\n#endif\n';
    troca('roughnessmap_fragment', 'float roughnessFactor = roughness;', 'float roughnessFactor = roughness;\n#ifdef PBR\n vec3 pbrV=texture2D(roughnessMap,vRoughnessMapUv+pOf).rgb; roughnessFactor*=pbrV.g;\n#elif 1');
    C.roughnessmap_fragment = C.roughnessmap_fragment.replace('#ifdef RUG', '#endif\n  #ifdef RUG');
    C.metalnessmap_fragment += '\n#ifdef METALB\n metalnessFactor*=pbrV.b;\n#endif\n';
    C.aomap_fragment += '\n#ifdef PBR\n reflectedLight.indirectDiffuse*=pbrV.r; reflectedLight.indirectSpecular*=pbrV.r*pbrV.r; reflectedLight.directDiffuse*=.6+.4*pbrV.r; reflectedLight.directSpecular*=pbrV.r;\n#endif\n';
  }
  C.normal_fragment_maps += `
  #ifdef MIC
  if(dR<34.){ vec2 q=(r3.rg-.5)*.62*smoothstep(34.,7.,dR)+(texture2D(ruidoR,uR*6.3+.17).rg-.5)*.5*smoothstep(9.,1.5,dR); vec3 w=aR.y>.62?vec3(q.x,0.,q.y):aR.x>aR.z?vec3(0.,q.y,q.x):vec3(q.x,q.y,0.); normal=normalize(normal+mat3(viewMatrix)*w*MIC); }
  #endif\n`;
  // ar: mais grosso embaixo, e tingido de sol para quem olha contra ele
  C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogP;\n#endif'; C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = - mvPosition.z; vFogP = mvPosition.xyz * mat3( viewMatrix );\n#endif';
  C.fog_pars_fragment += '\n#ifdef USE_FOG\n varying vec3 vFogP; uniform vec4 solAr; uniform vec3 corAr;\n#endif\n';
  C.fog_fragment = `#ifdef USE_FOG
  { float dF=length(vFogP); vec3 vF=vFogP/max(dF,1e-3); float y0=cameraPosition.y, hF=max(-6.,min(y0,y0+vFogP.y)); float den=fogDensity*(1.+.55*exp(-max(hF,0.)*.045));
    float fogFactor=1.-exp(-pow(den*dF,1.55)); float mS=max(dot(vF,solAr.xyz),0.); vec3 cF=fogColor+corAr*(pow(mS,6.)*.55+pow(mS,40.)*.5)*solAr.w; gl_FragColor.rgb=mix(gl_FragColor.rgb,cF,fogFactor); }
  #endif`;
}
export const pbr = (m, t, fundo, metal) => { m.roughnessMap = t; m.roughness = 1; m.defines = { ...m.defines, PBR: '' }; if (fundo) m.defines.FUNDO = fundo.toFixed(4); if (metal) { m.metalness = metal; m.defines.METALB = ''; } return m; };
// defines de superfície para um material: brilho que varia, relevo miúdo, sujeira, escorrido
export const superficie = (m, rug, mic, sujo, escr) => { m.defines = { ...m.defines, RUG: rug.toFixed(3), SUJO: sujo.toFixed(3) }; if (mic) m.defines.MIC = mic.toFixed(3); if (escr) m.defines.ESCR = ''; return m; };
