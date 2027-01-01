import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
import colorsys
T='./rocketbox/Assets/Avatars/Adults/'
le=lambda f,n,m='RGB':np.asarray(Image.open(T+f).convert(m).resize((n,n),Image.LANCZOS)).astype(float)
D=dict(np.load('partes.npz'))
cab=le('Female_Adult_17/Textures/f006_head_color.tga',2048);tr=le('Female_Adult_03/Textures/f003_body_color.tga',1024);pe=le('Female_Party_02/Textures/f022_body_color.tga',1024)
S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def amostra(im,uv,ox,oy,sx,sy):
    n=im.shape[0];x=np.clip((uv[:,0]-ox)/sx*n,0,n-1).astype(int);y=np.clip((uv[:,1]-oy)/sy*n,0,n-1).astype(int);return im[y,x]
# pele: média perto da costura do pescoço de cada lado; alvo entre as duas, puxando para o bronzeado
c=D['cabeca_v'];a=amostra(cab,D['cabeca_uv'],0,0,.5,1)[(c[:,2]<1.44)&(c[:,1]<.02)].mean(0) if ((c[:,2]<1.44)&(c[:,1]<.02)).any() else 0
t=D['tronco_v'];k=(t[:,2]>1.33)&(abs(t[:,0])<.10)&(t[:,1]<.03);q=amostra(tr,D['tronco_uv'],.5,0,.25,.5)[k];q=q[q[:,1]>q[:,2]*1.1];b=np.median(q,0)
p=D['perna_v'];k=(p[:,2]>.2)&(p[:,2]<.5);r=np.median(amostra(pe,D['perna_uv'],.75,0,.25,.5)[k],0);print('pele cabeça',a.round(),'tronco',b.round(),'perna',r.round())
alvo=(a*.45+b*.55);print('alvo',alvo.round())
def pele(im):R,G,B=im[...,0],im[...,1],im[...,2];return S(R-B,18,45)*S(R,70,120)*S(G-B,2,14)
m=pele(cab);yy,xx=np.mgrid[0:2048,0:2048]/2048;cab2=cab*(1+m[...,None]*(alvo/a-1))
# cabelo: castanho claro
h=S(cab[...,1]-cab[...,2],22,40)*0;cabelo=np.zeros((2048,2048));cabelo[:]=0
from PIL import ImageDraw
def pol(p):
    q=Image.new('L',(700,700),0);ImageDraw.Draw(q).polygon(p,fill=255);return gf(np.asarray(q.resize((2048,2048),Image.BILINEAR)).astype(float)/255,7)
esp=lambda p:p+[(700-x,y) for x,y in p[::-1]]
rosto=pol(esp([(350,84),(300,90),(262,112),(243,150),(232,185),(219,215),(214,250),(205,300)]));orelha=pol([(150,212),(165,203),(190,208),(200,235),(190,300),(165,300),(150,255)])+pol([(x,y) for x,y in [(550,212),(535,203),(508,208),(500,235),(510,300),(535,300),(550,255)]])
RG=gf(cab[...,0]-cab[...,1],5);cor=1-S(RG,36,50);cima=1-S(yy,.40,.45);fio=cima*(1-rosto)*(1-np.clip(orelha,0,1))*np.maximum(cor,S(.24-yy,0,.03)*(1-rosto));ilha=np.maximum(S(xx,.85,.87)*S(yy,.62,.64),S(xx,.58,.60)*S(yy,.79,.80));fio=gf(np.maximum(fio,ilha),3)
L=cab.mean(2,keepdims=True);cast=L*np.array([.74,.53,.37])*.95;cab2=cab2*(1-fio[...,None])+cast*fio[...,None]
Image.fromarray(np.uint8(fio*255)).resize((512,512)).save('r/fio.png')
# tronco: roxo vira pano claro para tingir; pulseira também
R,G,B=tr[...,0],tr[...,1],tr[...,2];rx=S(np.minimum(R,B)-G,6,22);esc=(1-S(tr.max(2),48,70));Lr=tr.mean(2);med=gf(Lr*rx,30)/np.maximum(gf(rx,30),1e-3);pano=np.clip(205*(1+.85*(Lr-med)/np.maximum(med,30)),90,250);tr2=tr*(1+(pele(tr)*(1-rx))[...,None]*(alvo/b-1));tr2=tr2*(1-rx[...,None])+pano[...,None]*rx[...,None]
pu=(yy[::2,::2]>.29)&(yy[::2,::2]<.5)&(xx[::2,::2]<.1)&(rx>.05);tr2[pu]=alvo # sem pulseira
pe2=pe*(1+pele(pe)[...,None]*(alvo/r-1))
# pano da saia: trama fina com fio irregular
n=1024;g=np.random.default_rng(3);y,x=np.mgrid[0:n,0:n];u=gf(g.standard_normal((n,n)),(0,14),mode='wrap');v=gf(g.standard_normal((n,n)),(14,0),mode='wrap');u/=u.std();v/=v.std();tra=np.sin(x*2*np.pi/4)*np.sin(y*2*np.pi/4);sa=np.repeat((208+5*u+5*v+4*tra+4*gf(g.standard_normal((n,n)),40,mode='wrap')*40)[...,None],3,2)
# rabo: metade de cima fio cheio, metade de baixo pontas soltas com transparência
ra=np.zeros((n,n,3));w=gf(g.standard_normal((n,n)),(0,60),mode='wrap');w/=w.std();w2=gf(g.standard_normal((n,n)),(1.2,90),mode='wrap');w2/=w2.std();l=np.clip(112+20*w+26*w2,30,215);ra=l[...,None]*np.array([.74,.53,.37])*1.06
al=np.full((n,n),255.);yb=(y-512)/512. # cada mecha: fios que vão do centro para as pontas em x
fi=np.zeros((512,n))
for i in range(420):
    y0=g.normal(256,92);f=g.uniform(.62,1.0);x1=int(n*f);xs=np.arange(x1);am=g.uniform(-60,60);ys=y0+am*(xs/n)**2+6*np.sin(xs/n*g.uniform(4,10)+g.uniform(0,6));es=g.uniform(1.2,2.6)*(1-.75*(xs/x1)**3)
    for d in(-2,-1,0,1,2):
        yi=(ys+d).round().astype(int);o=(yi>2)&(yi<509);fi[yi[o],xs[o]]=np.maximum(fi[yi[o],xs[o]],np.clip(es[o]-abs(d)*.9,0,1))
al[512:]=np.clip(gf(fi,.5)*255*1.25,0,255)
from scipy.ndimage import distance_transform_edt as dte,binary_erosion as be_,binary_opening as bo_
def sangra(im,org,e):  # a cor da borda da ilha vaza para o fundo preto
    f=bo_(org.sum(2)<14,iterations=6);o=be_(~f,iterations=e);o|=(~f)&be_(~f,iterations=1)&False;i=dte(~o,return_distances=False,return_indices=True);r=im.copy();m=~o;r[m]=im[i[0][m],i[1][m]];return r
y1,x1=np.mgrid[0:1024,0:1024]/1024;cx=S(x1,.40,.43)*(1-S(x1,.57,.60))*S(y1,.26,.28)*(1-S(y1,.53,.55));ps=(1-rx)*cx;bl=np.stack([gf(tr2[...,c]*(1-rx),16)/np.maximum(gf(1-rx,16),.02) for c in range(3)],-1);li=np.clip(alvo/np.maximum(bl,25),.9,3);tr2=tr2*(1+ps[...,None]*(li-1));ec=(tr2.mean(2)<95)*ps;ec=np.clip(gf(ec,4)*3,0,1)[...,None];tr2=tr2*(1-ec)+alvo*ec
fo=cab2[...,0]*0+fio;cab2=sangra(cab2,cab,16);tr2=sangra(tr2,tr,7);pe2=sangra(pe2,pe,3)
at=np.full((2048,4096,4),255.);at[:,:2048,:3]=cab2;at[:1024,2048:3072,:3]=tr2;at[:1024,3072:,:3]=pe2;at[1024:,2048:3072,:3]=sa;at[1024:,3072:,:3]=ra;at[1024:,3072:,3]=al;at[:,:2048,3]=255-fio*55
im=Image.fromarray(np.uint8(np.clip(at,0,255)),'RGBA');im.save('atlas.png');im.save('v1.webp',quality=86,exact=True);im.resize((1600,800)).convert('RGB').save('r/atlas.jpg')
import os;print(os.path.getsize('v1.webp')//1024,'KB')
