import numpy as np, random, sys
from PIL import Image, ImageFilter
E=sys.argv[1]; random.seed(4); np.random.seed(4)
def carta(nome, n, esc, tinta, seed, claro=1.0):
    random.seed(seed); L=Image.open(f"{E}/src/lib/assets/leaves/{nome}_color.png").convert("RGBA"); T=1024; o=np.zeros((T,T,4),np.float32)
    a=np.asarray(L).astype(np.float32)/255; ys,xs=np.where(a[...,3]>.3); L=L.crop((xs.min(),ys.min(),xs.max(),ys.max())); w,h=L.size
    items=[]
    for i in range(n):
        u=i/n; an=random.uniform(0,360); r=(random.random()**.6)*T*.30*(.35+.65*u); items.append((u,an,r))
    for u,an,r in items:  # de tras (escuro) para a frente (claro)
        k=T*esc*random.uniform(.75,1.1)/h; m=L.resize((int(w*k),int(h*k)),Image.LANCZOS)
        if random.random()<.5: m=m.transpose(Image.FLIP_LEFT_RIGHT)
        rot=an+random.uniform(-35,35); m=m.rotate(rot,expand=True,resample=Image.BICUBIC); t=np.radians(an)
        cx=T/2-np.sin(t)*r; cy=T/2-np.cos(t)*r; x0=int(cx-m.size[0]/2); y0=int(cy-m.size[1]/2); p=np.asarray(m).astype(np.float32)/255
        X0,Y0=max(0,x0),max(0,y0); X1,Y1=min(T,x0+m.size[0]),min(T,y0+m.size[1]); 
        if X1<=X0 or Y1<=Y0: continue
        p=p[Y0-y0:Y1-y0,X0-x0:X1-x0]; al=np.clip((p[...,3:]-.25)*2.5,0,1); c=p[...,:3]; lum=c.mean(-1,keepdims=True); c=(lum*.45+c*.55)
        c=c*np.array(tinta)*(.42+.75*u)*random.uniform(.88,1.12)*claro; q=o[Y0:Y1,X0:X1]; q[...,:3]=q[...,:3]*(1-al)+c*al; q[...,3:]=np.maximum(q[...,3:],al)
    # cor sangra para fora da folha, para nao aparecer borda escura de longe
    rgb,al=o[...,:3],o[...,3:]; b=Image.fromarray((np.clip(rgb*al,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12)); ab=Image.fromarray((al[...,0]*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(12))
    fundo=np.asarray(b).astype(np.float32)/np.maximum(np.asarray(ab).astype(np.float32)[...,None],8); fundo[np.asarray(ab)<8]=np.array([.25,.32,.13]); f=np.clip(rgb*al+fundo*(1-al),0,1); return np.dstack([f,al[...,0]])
A=carta("ash",26,.52,(1.12,1.2,.75),1,1.15); B=carta("ash",34,.40,(1.0,1.1,.62),2,1.0); C=carta("oak",20,.46,(.95,1.12,.7),3,1.0); D=carta("ash",44,.34,(.95,1.02,.72),5,.85)
o=np.vstack([np.hstack([A,B]),np.hstack([C,D])]); im=Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)); im.save("w/tex/folhas.webp",quality=88,exact=True); print((o[...,3]>.5).mean()); bg=Image.new("RGBA",im.size,(150,180,205,255)); bg.alpha_composite(im); bg.convert("RGB").resize((1000,1000)).save("cartas.jpg")
for n,f,t in [("casca",E+"/src/lib/assets/bark/oak_color_1k.jpg",(512,512)),("casca_n",E+"/src/lib/assets/bark/oak_normal_1k.jpg",(512,512)),("terra",E+"/src/app/public/dirt_color.jpg",(512,512)),("grama0",E+"/src/app/public/grass.jpg",(1024,1024))]:
    Image.open(f).convert("RGB").resize(t,Image.LANCZOS).save(f"w/tex/{n}.webp",quality=86)
