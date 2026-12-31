import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
O="w/tex/"; rng=np.random.default_rng(3)
def N(n,s,seed=None):  # ruido que se repete sem emenda
    r=np.random.default_rng(seed) if seed is not None else rng; a=gf(r.standard_normal((n,n)),s,mode="wrap"); return (a-a.mean())/a.std()
def fbm(n,s0,o=5,seed=1): return sum(N(n,s0/2**i,seed+i)*.55**i for i in range(o))/1.6
S=lambda x,a,b: (lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mix(a,b,t): t=t[...,None]; return a*(1-t)+np.array(b)*t
def cor(n,c): return np.ones((n,n,3))*np.array(c)/255
def C(*c): return np.array(c)/255
def salva(nome,c,q=84,t=None):
    im=Image.fromarray((np.clip(c,0,1)*255).astype(np.uint8)); 
    if t: im=im.resize((t,t),Image.LANCZOS)
    im.save(O+nome+".webp",quality=q)
def normal(nome,h,f,t=512):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*f; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*f; l=np.sqrt(dx*dx+dy*dy+1); n=np.dstack([-dx/l,dy/l,1/l])*.5+.5; Image.fromarray((n*255).astype(np.uint8)).resize((t,t),Image.LANCZOS).save(O+nome+".webp",quality=88)
def rachas(n,q,passos,seed,larg=1):  # trincas que andam torto; repetem na borda
    r=np.random.default_rng(seed); m=np.zeros((n,n))
    for _ in range(q):
        x,y=r.random(2)*n; a=r.random()*6.28
        for i in range(int(passos*r.uniform(.4,1.2))):
            a+=r.normal()*.28; x+=np.cos(a); y+=np.sin(a); m[int(y)%n,int(x)%n]=1
            if r.random()<.006: 
                xx,yy,aa=x,y,a+r.choice([-1,1])*.9
                for _ in range(int(passos*.25)): aa+=r.normal()*.3; xx+=np.cos(aa); yy+=np.sin(aa); m[int(yy)%n,int(xx)%n]=.7
    return np.clip(gf(m,larg*.7,mode="wrap")*2.6*larg,0,1)
n=1024
# asfalto (4 m), claro e gasto: brita miuda, manchas, trinca e remendo
g=N(n,.8,1); g2=N(n,1.8,2); b=fbm(n,90,5,3); pedra=S(N(n,1.0,4),1.3,2.3); c=cor(n,(163,157,148)); c=c*(1+.045*g+.035*g2+.05*b)[...,None]; c=mix(c,C(196,190,180),pedra*.32); c=mix(c,C(104,100,95),S(N(n,1.0,5),1.4,2.3)*.4)
R=rachas(n,4,520,6,.8); c=mix(c,C(92,88,83),R*.6); ol=S(fbm(n,60,4,8),1.1,2.2); c=mix(c,C(126,121,114),ol*.4)
salva("asfalto",c); normal("asfalto_n",g*.5+g2*.7+pedra*1.2-R*2.4,.3)
# calcada (4 m): placas de cimento de 1 m, juntas, manchas, uma ou outra diferente
yy,xx=np.mgrid[0:n,0:n]; k=n//4; px,py=xx%k,yy%k; d=np.minimum(np.minimum(px,k-px),np.minimum(py,k-py)); j=1-S(d+N(n,2,9)*.6,2,5); tom=rng.uniform(-.09,.09,(4,4))[yy//k,xx//k]
c=cor(n,(186,180,170))*(1+tom+.045*N(n,.8,10)+.05*fbm(n,70,5,11))[...,None]; c=mix(c,C(120,113,104),S(fbm(n,40,5,12),.7,2.2)*.45); R=rachas(n,4,420,13); c=mix(c,C(88,82,76),np.maximum(j*.8,R*.6)); c=mix(c,C(92,104,66),j*S(fbm(n,30,3,14),.3,1.2)*.5); 
for _ in range(26): x0,y0=rng.random(2)*n; r0=rng.uniform(3,7); dd=np.hypot((xx-x0+n/2)%n-n/2,(yy-y0+n/2)%n-n/2); c=mix(c,C(98,92,88),(1-S(dd,r0*.7,r0))*.5) # chiclete
salva("calcada",c); normal("calcada_n",N(n,1,10)*.35-j*6-R*2,.4)
# calcada paulista (2,4 m): mosaico preto e branco
q=6; k=n//q; X,Y=xx//k,yy//k; u,v=(xx%k)/k,(yy%k)/k; pt=np.where((X+Y)%2==0,(u>v)*1.0,((1-u)>v)*1.0); pt=np.where((X//1+Y//1)%3==0,1-pt,pt); m=n//48; fx=xx+N(n,6,20)*2; fy=yy+N(n,6,21)*2; jx=np.minimum(fx%m,m-fx%m); jy=np.minimum(fy%m,m-fy%m); j=1-S(np.minimum(jx,jy),1,3.4); cel=rng.uniform(-.1,.1,(49,49))[(fy//m).astype(int)%48,(fx//m).astype(int)%48]
c=np.where(pt[...,None]>.5,C(202,196,184),C(74,74,76))*(1+cel+.03*N(n,1,22)+.05*fbm(n,70,4,23))[...,None]; c=mix(c,C(112,104,94),j*.75); salva("paulista",c); normal("paulista_n",cel*8-j*4+N(n,1,22)*.2,.35)
# reboco (3 m), claro: a cor vem do vertice
f=fbm(n,120,6,30); c=cor(n,(236,234,230))*(1+.012*N(n,.8,31)+.010*N(n,3,32)+.022*f)[...,None]; ma=S(fbm(n,50,5,33),.9,2.3); c=mix(c,C(190,184,172),ma*.25); R=rachas(n,3,500,34); c=mix(c,C(150,144,136),R*.55); salva("reboco",c); normal("reboco_n",N(n,1.4,31)*.4+N(n,3,32)*.25-R*2,.2)
# sujeira que escorre (transparente, para o alto e o pe das paredes): 4 m de largura por 1
W=1024;H=256; r=np.random.default_rng(5); e=np.zeros((H,W)); 
for _ in range(150):
    x=r.integers(W); l=r.uniform(20,230)*r.random()**.5; w=r.uniform(1,7); y=np.arange(H); p=(1-np.clip(y/l,0,1))**1.2*r.uniform(.2,.75)
    for dx in range(-14,15): e[:,(x+dx)%W]=np.maximum(e[:,(x+dx)%W],p*np.exp(-(dx/w)**2))
e=np.maximum(e,(1-S(np.arange(H)[:,None]+N(W,14,41)[:H]*9,4,46))*.5); e=gf(e,[2,.8],mode="wrap"); a=np.clip(e,0,1)*(.8+.2*N(W,2,42)[:H]); Image.fromarray(np.dstack([np.full((H,W),58),np.full((H,W),52),np.full((H,W),44),np.clip(a*255,0,255)]).astype(np.uint8)).save(O+"escorrido.webp",quality=80,exact=True)
# telha colonial (2 m): fiadas em cano
n=512; yy,xx=np.mgrid[0:n,0:n]; kx,ky=n//8,n//5; ix=xx//kx; u=(xx%kx)/kx; v=(yy%ky)/ky; h=np.abs(np.sin(np.pi*u)); h=np.where(u<.62,np.sin(np.pi*np.clip(u/.62,0,1)),-.35*np.sin(np.pi*np.clip((u-.62)/.38,0,1))); h=h+.25*v; tom=rng.uniform(-.16,.14,(6,9))[yy//ky,ix]
c=cor(n,(172,108,82))*(1+tom+.06*N(n,1,50)+.08*fbm(n,40,4,51))[...,None]*(.45+.55*S(h,-.4,.55))[...,None]; c=c*(.55+.45*S(v,0,.10))[...,None]; c=mix(c,C(70,62,52),S(fbm(n,30,5,52),.5,2)*.5); c=mix(c,C(126,122,92),S(fbm(n,14,4,53),1.2,2.2)*.4); salva("telha",c); normal("telha_n",h*9+S(v,0,.08)*4,.5)
# tijolo aparente / bloco (2 m)
def tijolo(nome,fil,col,c0,cj,var,seed):
    ky=n/fil; kx=n/col; Y=(yy/ky).astype(int); xo=xx+(Y%2)*kx/2; X=(xo/kx).astype(int)%col; u=xo%kx; v=yy%ky; d=np.minimum(np.minimum(u,kx-u),np.minimum(v,ky-v))+N(n,2,seed)*.5; j=1-S(d,1.2,3); t=np.random.default_rng(seed).uniform(-var,var,(fil,col))[Y%fil,X]; c=cor(n,c0)*(1+t+.05*N(n,1,seed+1)+.05*fbm(n,40,4,seed+2))[...,None]; c=mix(c,C(*cj),j*.9); c=mix(c,C(90,84,76),S(fbm(n,40,5,seed+3),.9,2.3)*.35); salva(nome,c); normal(nome+"_n",-j*5+N(n,1,seed+1)*.3,.5)
tijolo("tijolo",26,8,(150,98,78),(170,162,150),.17,60); tijolo("bloco",10,5,(158,154,148),(128,124,118),.06,70)
# tijolo baiano (2 m): bloco furado de 19 x 29 cm, com frisos deitados e massa grossa mal limpa
n2=1024; Y0,X0=np.mgrid[0:n2,0:n2]; ky=n2/10; kx=n2/7; Yb=(Y0/ky).astype(int); xo=X0+(Yb%2)*kx/2; Xb=(xo/kx).astype(int)%7; u=xo%kx; v=Y0%ky; d=np.minimum(np.minimum(u,kx-u),np.minimum(v,ky-v))+N(n2,4,161)*1.3+N(n2,1.5,162)*.7; j=1-S(d,4,8); fr=np.abs(np.sin(np.pi*v/ky*6)); t=np.random.default_rng(163).uniform(-.13,.13,(10,7))[Yb%10,Xb]; mt=np.random.default_rng(164).uniform(0,1,(10,7))[Yb%10,Xb]
c=cor(n2,(192,112,78))*(1+t+.03*N(n2,1,165)+.06*fbm(n2,50,4,166))[...,None]; c=mix(c,C(206,142,104),(mt>.8)*.5); c=c*(.86+.14*S(fr,.0,.5))[...,None]; c=mix(c,C(168,160,148),j*.95); esc=S(fbm(n2,26,4,167),1.25,1.9)*S(np.sin(np.pi*v/ky),-.2,.6); c=mix(c,C(174,166,154),esc*.55); c=mix(c,C(96,84,72),S(fbm(n2,60,5,168),.9,2.3)*.4); salva("baiano",c); normal("baiano_n",S(fr,0,.5)*1.6-j*5+N(n2,1,165)*.3+esc*1.5,.5)
# porta de aco de enrolar (1 m de alto = 12 laminas)
v=(yy%(n/8))/(n/8); h=np.sin(np.pi*v)**.6; c=cor(n,(200,202,204))*(.62+.38*h)[...,None]*(1+.02*N(n,1,80))[...,None]*(1+.06*fbm(n,60,3,81))[...,None]; c=mix(c,C(128,90,64),S(fbm(n,18,5,82),1.5,2.4)*.6); c=mix(c,C(120,116,110),S(yy/n,.8,1)*.3); salva("aco",c); normal("aco_n",h*6,.5,256)
# concreto (4 m)
n=1024; yy,xx=np.mgrid[0:n,0:n]; k=n//2; d=np.minimum(yy%k,k-yy%k); c=cor(n,(172,168,160))*(1+.03*N(n,.9,90)+.03*N(n,5,91)+.07*fbm(n,110,5,92))[...,None]; c=mix(c,C(118,113,106),(1-S(d,1,4))*.5); c=mix(c,C(126,118,106),S(fbm(n,50,5,93),.7,2.2)*.5); po=S(N(n,2,94),2.3,2.8); c=mix(c,C(96,92,88),po*.7); salva("concreto",c)
# grama: a foto, mais clara e viva, com falhas
gr=np.asarray(Image.open(O+"grama0.webp")).astype(float)/255; f=fbm(n,70,5,95); c=np.clip(gr*np.array([1.75,1.95,1.25])*(1+.14*f[...,None]),0,1); c=mix(c,C(142,128,78),S(fbm(n,40,5,96),.8,2.2)*.55); salva("grama",c); 
import os; os.remove(O+"grama0.webp")
# cerca viva: folhinhas
n=512; H=np.zeros((n,n,3))+C(24,34,14); r=np.random.default_rng(8); im=Image.fromarray((H*255).astype(np.uint8)); 
for i in range(5200):
    u=i/5200; d=ImageDraw.Draw(im); x,y=r.random(2)*n; a=r.random()*6.28; l=r.uniform(8,15); w=l*.36; b=(.45+.85*u)*r.uniform(.8,1.2); co=tuple(int(min(255,v*b)) for v in (72+r.uniform(-12,22),104+r.uniform(-12,14),36)); ca,sa=np.cos(a),np.sin(a); P=[(l/2,0),(l*.12,w/2),(-l*.3,w*.38),(-l/2,0),(-l*.3,-w*.38),(l*.12,-w/2)]
    for ox in (-n,0,n):
        for oy in (-n,0,n):
            if -20<x+ox<n+20 and -20<y+oy<n+20: d.polygon([(x+ox+p*ca-q*sa,y+oy+p*sa+q*ca) for p,q in P],fill=co)
im.save(O+"cerca.webp",quality=84)
# manchas grandes do chao: quebra a repeticao
f=fbm(512,60,6,99); Image.fromarray((np.clip(.5+f*.16,0,1)*255).astype(np.uint8)).save(O+"macro.webp",quality=80)
