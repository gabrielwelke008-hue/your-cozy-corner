// Roupa de gente: estampa sorteada por pessoa, dobra do pano, trama, pele e cabelo com brilho próprio. Vale para quem está perto e para a multidão.
// O desenho segue o corpo em pose de T, em metros (y do pé à cabeça, x ao longo do braço). `parte`: 0 pele, 1 camisa, 2 calça, 3 sapato, 4 cabelo, 5 boné
export const medida = geo => { const p = geo.attributes.position; let a = 1e9, b = -1e9; for (let i = 0; i < p.count; i++) { const y = p.getY(i); a = Math.min(a, y); b = Math.max(b, y); } return { y0: a, k: 1.76 / Math.max(1e-6, b - a) }; };
const RUIDO = `
varying vec3 vPano; varying float vParte, vSem;
float pn_h(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float pn_n(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(pn_h(i),pn_h(i+vec3(1,0,0)),f.x),mix(pn_h(i+vec3(0,1,0)),pn_h(i+vec3(1,1,0)),f.x),f.y),mix(mix(pn_h(i+vec3(0,0,1)),pn_h(i+vec3(1,0,1)),f.x),mix(pn_h(i+vec3(0,1,1)),pn_h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float pn_f(vec3 p){ float n=2.*pn_n(p)-1.; return 1.-n*n; }
// altura do pano em metros: dobras diagonais no tronco, anéis no cotovelo, no joelho e na barra
float pn_dobra(vec3 p,float pt){ float ax=abs(p.x); if(pt==1.){ float br=smoothstep(.2,.27,ax); float t=pn_f(vec3(p.x*7.+p.y*9.,p.y*13.-ax*8.,p.z*6.)+vSem*40.)*mix(.35,1.,1.-smoothstep(1.02,1.3,p.y)); float m=pn_f(vec3(ax*26.,p.y*7.,p.z*8.)+vSem*17.); return mix(t*t*.0075,m*m*.0045,br)+pn_n(p*22.)*.0015; }
  float jo=exp(-pow((p.y-.5)*8.,2.)),ba=1.-smoothstep(.1,.3,p.y),vi=smoothstep(.76,.9,p.y); float d=pn_f(vec3(p.x*6.,p.y*(17.+8.*ba)+p.z*5.,p.z*7.)+vSem*29.); return d*d*(.0015+.0045*max(jo,max(ba,vi*.7)))+pn_n(p*25.)*.001; }`;
const COR = `
{ float pt=floor(vParte+.5); vec3 p=vPano; float ax=abs(p.x),br=step(.235,ax),u=mix(p.y,ax,br); if(pt==1.&&vSem>0.){ float s=vSem,lu=dot(vColor.rgb,vec3(.3,.6,.1)); vec3 a=vColor.rgb,b=lu>.35?a*vec3(.16,.2,.3)+.01:mix(a,vec3(.86,.83,.76),.88),c=mix(vec3(.62,.12,.08),vec3(.75,.5,.12),fract(s*7.3)); float w=fwidth(u)+.0005,wx=fwidth(p.x)+.0005; vec3 e=a;
  if(s<.2){}
  else if(s<.36){ float f=abs(fract(u*13.)-.5); e=mix(a,b,smoothstep(.27-w*13.,.27+w*13.,f)); }
  else if(s<.50){ float f=smoothstep(.24-w*11.,.24+w*11.,abs(fract(u*11.)-.5)),g=smoothstep(.24-wx*11.,.24+wx*11.,abs(fract((br>.5?p.y:p.x)*11.)-.5)); e=mix(a,b,(f+g)*.42); e=mix(e,c,.5*(1.-smoothstep(.02,.02+w*22.,abs(fract(u*5.5)-.5)))); }
  else if(s<.62){ e=mix(a,b,smoothstep(1.262-w,1.262+w,p.y)*(1.-br)+br); e=mix(e,c,1.-smoothstep(.012,.012+w,abs(p.y-1.25)+br)); }
  else if(s<.78){ if(p.z>0.&&ax<.16){ vec2 q=vec2(p.x,p.y-1.27); float r=length(q),wq=fwidth(r)+.0004,i=floor(s*97.); float k=1.-smoothstep(.075-wq,.075+wq,r); k*=smoothstep(.18,.24,abs(fract((q.y+sin(q.x*40.+i)*.008)*24.)-.5)); k=max(k,(1.-smoothstep(.006,.006+wq,abs(r-.086)))); k=max(k,step(abs(q.y+.118),.012)*step(ax,.085)*step(.25,fract(q.x*58.))); e=mix(a,b,k); } }
  else if(s<.9){ vec3 q=p*vec3(15.,15.,9.); vec3 id=floor(q),f=fract(q)-.5; float g=pn_h(id+floor(s*50.)),an=atan(f.y,f.x)+g*6.; float r=length(f.xy); float fl=1.-smoothstep(-.03,.03,r-(.22+.13*cos(an*5.))*step(.35,g)); e=mix(a,mix(b,c,step(.7,g)),fl); e=mix(e,vec3(.8,.62,.2),(1.-smoothstep(.05,.08,r))*step(.35,g)); }
  else { e=mix(a,b,br); }
  diffuseColor.rgb*=e/max(a,vec3(.004)); }
 if(pt==1.||pt==2.){ float d=pn_dobra(p,pt); diffuseColor.rgb*=.84+min(.22,d*36.); if(pt==2.) diffuseColor.rgb*=mix(vec3(.80,.78,.74),vec3(1.),smoothstep(.04,.2,p.y)); }
 if(pt==4.) diffuseColor.rgb*=.72+.6*pn_n(vec3(vMapUv*vec2(420.,60.),1.)); }`;
const RELEVO = `
{ float pt=floor(vParte+.5); if(pt==1.||pt==2.){ float h=pn_dobra(vPano,pt)*smoothstep(26.,9.,length(vViewPosition)); vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx); float dt=dot(sx,r1)*faceDirection; vec3 gr=sign(dt)*(dFdx(h)*r1+dFdy(h)*r2); normal=normalize(abs(dt)*normal-gr*1.15); } }`;
const ASPERO = `
{ float pt=floor(vParte+.5); roughnessFactor=pt==0.?.56:pt==3.?.5:pt==4.?.62:pt==2.?.92:.88; }`;
// s: programa do three; onde: { y0, k } de medida(); sem: conta em GLSL que dá a semente da pessoa (0 = roupa lisa)
export function pano(s, onde, sem, declara = '') {
  s.uniforms.panoM = { value: [onde.y0, onde.k] };
  s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${declara}\nuniform float panoM[2]; varying vec3 vPano; varying float vParte, vSem;`).replace('#include <uv_vertex>', `#include <uv_vertex>\nvPano=vec3(position.x,position.y-panoM[0],position.z)*panoM[1]; vParte=_parte; vSem=${sem};`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + RUIDO).replace('#include <color_fragment>', '#include <color_fragment>\n' + COR).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + ASPERO).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELEVO);
}
