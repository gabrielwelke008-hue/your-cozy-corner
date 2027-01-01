# pinta as roupas no corpo pela posição 3D de cada ponto da textura. Alfa: 255 pele, 200 pano que recebe cor, 150 branco/preto fixo
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf,distance_transform_edt as dte,binary_erosion as be_,binary_opening as bo_
D=dict(np.load('partes2.npz'));N=1024;R='esp/'
le=lambda f,n:np.asarray(Image.open(R+f).convert('RGB').resize((n,n),Image.LANCZOS)).astype(float)
S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def sangra(im,org,e):
    f=bo_(org.sum(2)<14,iterations=4);o=be_(~f,iterations=e);i=dte(~o,return_distances=False,return_indices=True);r=im.copy();m=~o;r[m]=im[i[0][m],i[1][m]];return r
co=le('Sports_Female_01/Textures/f021_body_color.tga',N);co=sangra(co,co,3);ca=le('Sports_Female_01/Textures/f021_head_color.tga',2048);ca0=ca;te=le('Sports_Female_02/Textures/f013_body_color.tga',N)
# mapa de posição: para cada texel, onde ele fica no corpo
def mapa(v,uv,f,n):
    P=np.full((n,n,3),np.nan);W=uv*n
    for t in f:
        a,b,c=W[t];x0,y0=np.floor(np.minimum(np.minimum(a,b),c)-1).astype(int).clip(0,n-1);x1,y1=np.ceil(np.maximum(np.maximum(a,b),c)+1).astype(int).clip(0,n-1);d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
        if abs(d)<1e-9:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);l=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/d;m=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/d;k=1-l-m;o=(l>-.02)&(m>-.02)&(k>-.02);q=l[...,None]*v[t[0]]+m[...,None]*v[t[1]]+k[...,None]*v[t[2]];s=P[y0:y1+1,x0:x1+1];s[o]=q[o]
    o=np.isnan(P[...,0]);i=dte(o,return_distances=False,return_indices=True);return P[i[0],i[1]]
uv=(D['tronco_uv']-[.4,0])/[.2,.5];P=mapa(D['tronco_v'],uv,D['tronco_f'],N);x,y,z=P[...,0],P[...,1],P[...,2];ax=abs(x);fr=y<.045;np.save('pos2.npy',P)
orig=S(co[...,0]-co[...,1],55,85)*S(co[...,2]-co[...,1],10,30) # o biquíni que já vem no corpo
biq=S(gf(np.maximum(orig,0),1.5),.25,.5);bri=(co.min(2)>150)&(gf(orig,9)>.35);biq=np.maximum(biq,bri*1.)
tor=(ax<.27)&(z<1.2)|(ax<.19)
E=lambda d,w=.0016:S(d,-w,w) # d em metros, positivo dentro
m1=np.minimum
def braco(): # distância pelo braço a partir do ombro
    a=np.array([.172,1.38]);b=np.array([.524,1.063]);u=(b-a)/np.linalg.norm(b-a);return (ax-a[0])*u[0]+(z-a[1])*u[1]
br=braco();perna=ax<.27
cos=np.where(fr,1.066-.040*S(.11-ax,0,.11),1.072)
legging=m1(m1(cos-z,z-.118),np.where(perna,.1,-.1))
short=m1(m1(np.where(fr,1.045,1.06)-z,z-(.795+.10*(ax-.10))),np.where(perna,.1,-.1))
alca=.011-abs(ax-.088);cava=np.where(fr,.150,.150)+.10*np.clip(1.30-z,0,.13)-1.1*np.clip(z-1.262,0,.06)-ax
topo=m1(z-1.178,m1(np.where(fr,1.318+.9*np.clip(ax-.03,0,.06),1.272)-z,cava));topo=np.maximum(topo,m1(alca,z-1.25));topo=m1(topo,np.where(ax<.2,.1,-.1));vt=m1(z-1.178,np.where(ax<.07,np.where(fr,1.318+.9*np.clip(ax-.03,0,.06),1.272)-z,.1))
ec=np.sqrt((ax/.108)**2+((z-1.44)/np.where(fr,.098,.035))**2);camisa=m1(z-1.10,(ec-1)*.06);camisa=np.where((br>0)&(ax>.172),m1(camisa,.155-br),camisa)
calc=m1(.985-z,np.where(perna,.1,-.1));cavp=z-np.where(fr,.842+1.05*np.clip(ax-.030,0,1),.842+.42*np.clip(ax-.04,0,1));calc=m1(calc,cavp)
maio=np.maximum(calc,m1(m1(z-.97,np.where(fr,1.30+.9*np.clip(ax-.03,0,.06),1.17+.5*ax)-z),cava));maio=np.maximum(maio,m1(.013-abs(ax-.088),z-1.16));maio=np.where(ax<.27,maio,-.1)
meia=m1(.215-z,z-.0)
g=np.random.default_rng(5);tr=np.sin(np.mgrid[0:N,0:N][0]*2*np.pi/3)*3+gf(g.standard_normal((N,N)),1)*6;amp=gf(g.standard_normal((N,N)),(18,40));amp=amp/amp.std()*3.5
lum=gf(co.mean(2),3);relevo=np.clip(1+(lum-gf(co.mean(2),60))/gf(co.mean(2),60)*.6,.86,1.08)
bq=S(gf(biq,2),.02,.25);relevo=relevo*(1-bq)+bq;pm=np.median(co[(z>1.1)&(z<1.2)&(ax<.1)&(biq<.01)],0)
painel=m1(short,ax-(.118-.03*S(z,.8,1.05)))
def pinta(pecas):
    im=co.copy();al=np.full((N,N),255.)
    # o biquíni original some nas roupas inteiras: vira pele
    b=bq[...,None] if not any(p[0] is biq for p in pecas) else 0;im=im*(1-b)+pm*b
    for d,cor,viv,lim in pecas: # distância, cor (None = tinge), vivo branco
        m=E(d) if d is not biq else biq;c=(212+tr+amp)*relevo;c=np.stack([c]*3,-1) if cor is None else np.array(cor)*(c/212)[...,None];a=200. if cor is None else 150.
        im=im*(1-m[...,None])+c*m[...,None];al=al*(1-m)+a*m
        if not (np.isscalar(viv) and viv==0):
            if not np.isscalar(viv):v=m*(1-E(viv-.006))
            else:v=m*(1-E(d-viv))
            v=v;im=im*(1-v[...,None])+244*v[...,None];al=al*(1-v)+150*v
    return im,al
lat=.0035-abs(y-np.interp(z,[.1,.5,.9,1.06],[.052,.035,.02,.02]));lat=m1(lat,m1(legging-.004,ax-np.interp(z,[.1,.5,.9],[.125,.125,.13])))
V=[pinta([(.16-z,(240,240,240),0,0),(legging,None,.007,0),(lat,(244,244,244),0,0),(topo,None,vt,0)]),pinta([(camisa,None,0,0),(short,(238,238,236),0,0),(painel,None,0,0),(meia,(240,240,240),0,0)]),pinta([(biq,None,0,0)]),pinta([(maio,None,0,0)])]
# cabeça: cabelo castanho, pele igual ao corpo
yy,xx=np.mgrid[0:2048,0:2048]/2048
from PIL import ImageDraw
def pol(p):
    q=Image.new('L',(700,700),0);ImageDraw.Draw(q).polygon(p,fill=255);return gf(np.asarray(q.resize((2048,2048),Image.BILINEAR)).astype(float)/255,7)
esp=lambda p:p+[(700-x,y) for x,y in p[::-1]]
rosto=pol(esp([(350,82),(305,88),(268,108),(248,140),(236,180),(222,212),(214,250),(205,300)]));orelha=pol([(146,212),(165,203),(190,208),(200,235),(190,300),(165,300),(146,255)])+pol([(554,212),(535,203),(508,208),(500,235),(510,300),(535,300),(554,255)])
RG=gf(ca[...,0]-ca[...,1],5);fio=(1-S(yy,.38,.44))*(1-rosto)*(1-np.clip(orelha,0,1))*np.maximum(1-S(RG,36,52),S(.24-yy,0,.03)*(1-rosto));fio=gf(fio,3)
L=ca.mean(2,keepdims=True);ca=ca*(1-fio[...,None])+L*np.array([.74,.53,.37])*1.05*fio[...,None];ca=sangra(ca,ca0,10)
# tênis branco
tl=te.mean(2);t2=np.stack([np.clip(tl*1.15+45,60,246)]*3,-1);t2[int(.515*N):]=236;te[int(.50*N):]=200;t2=sangra(t2,te,3)
W=np.full((2048,5120,4),255.);W[:,:2048,:3]=ca;W[:,:2048,3]=255-fio*55
for i,(im,al) in enumerate(V):X,Y=2048+1024*(i%2),1024*(i//2);W[Y:Y+1024,X:X+1024,:3]=im;W[Y:Y+1024,X:X+1024,3]=al
A=np.asarray(Image.open('atlas.png')).astype(float);W[:1024,4096:]=A[1024:,3072:];W[1024:,4096:,:3]=t2;W[1024:,4096:,3]=150
im=Image.fromarray(np.uint8(np.clip(W,0,255)),'RGBA');im.save('atlas2.png');im.save('v2.webp',quality=86,exact=True);im.resize((1500,600)).convert('RGB').save('r/atlas2.jpg');import os;print(os.path.getsize('v2.webp')//1024,'KB')
