# moletom curto com capuz caído, cordão, boné e brinco, em cima do corpo esportivo (partes2.npz) → partes3.npz e v3.webp
import bpy,bmesh,numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf
D=dict(np.load('partes2.npz'));OS=list(D['os']);O=lambda n:OS.index(n);S=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
v,f,w,uv,nn=[D['tronco_'+k] for k in('v','f','w','uv','n')]
ua,ub=np.array([.172,1.38]),np.array([.524,1.063]);ux=(ub-ua)/np.linalg.norm(ub-ua);braco=lambda p:(abs(p[:,0])-ua[0])*ux[0]+(p[:,2]-ua[1])*ux[1];PUNHO=.455;BAR=1.112
c=v[f].mean(1);bc=braco(c);ax=abs(c[:,0]);mao=(ax>.19)&(bc>PUNHO);pano=((c[:,2]>BAR)&(ax<.20)|(ax>=.19)&(c[:,2]>.95))&~mao
pes=(abs(v[f][:,:,0]).max(1)<.115)&(c[:,2]>1.425);pano&=~pes # gola aberta
print('faces do moletom',pano.sum())
# ---- malha do moletom: cópia do corpo, subdividida, afastada e alisada
def faz(fs,corta=()):
    b=bmesh.new();L=b.loops.layers.uv.new();dl=b.verts.layers.deform.new();ids=np.unique(f[fs]);key={};vs={}
    for i in ids:
        k=tuple(np.round(v[i],5))
        if k not in key:
            q=b.verts.new(v[i]);key[k]=q
            for g in np.where(w[i]>.001)[0]:q[dl][int(g)]=w[i][g]
        vs[i]=key[k]
    for t in f[fs]:
        try:q=b.faces.new([vs[i] for i in t])
        except ValueError:continue
        for l,i in zip(q.loops,t):l[L].uv=uv[i]
    for co,no in corta:
        r=bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=co,plane_no=no)
    return b
larga=((c[:,2]>BAR-.06)&(ax<.20)|(ax>=.19)&(c[:,2]>.90))&~((ax>.19)&(bc>PUNHO+.06))&~pes
pc=[(ua+ux*PUNHO)*[s_,1] for s_ in(-1,1)]
b=faz(larga,[((0,0,BAR),(0,0,1))]+[((p_[0],0,p_[1]),(s_*ux[0],0,ux[1])) for p_,s_ in zip(pc,(-1,1))])
bmesh.ops.delete(b,geom=[q for q in b.faces if (lambda m:(abs(m.x)<.20 and m.z<BAR) or (abs(m.x)>=.19 and (abs(m.x)-ua[0])*ux[0]+(m.z-ua[1])*ux[1]>PUNHO))(q.calc_center_median())],context='FACES')
lx=[q for q in b.verts if not q.link_faces];bmesh.ops.delete(b,geom=lx,context='VERTS');b.normal_update();m=bpy.data.meshes.new('m');b.to_mesh(m);o=bpy.data.objects.new('m',m);bpy.context.scene.collection.objects.link(o)
for g in OS:o.vertex_groups.new(name=g)
d=o.modifiers.new('s','SUBSURF');d.subdivision_type='SIMPLE';d.levels=1;e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();b=bmesh.new();b.from_mesh(e);bmesh.ops.triangulate(b,faces=b.faces[:]);b.verts.ensure_lookup_table();b.normal_update()
P=np.array([q.co[:] for q in b.verts]);n=len(P);A=[[a.other_vert(q).index for a in q.link_edges] for q in b.verts];bor=np.array([q.is_boundary for q in b.verts]);viz=np.zeros((n,n),'f4')
for i,l in enumerate(A):viz[i,l]=1/len(l)
N=np.array([q.normal[:] for q in b.verts])
for _ in range(6):N=viz@N*.6+N*.4;N/=np.linalg.norm(N,axis=1,keepdims=True)
bp=braco(P);ab=abs(P[:,0]);man=S(ab,.15,.20);z=P[:,2]
# folga: reto e solto no tronco, manga fofa que junta no punho
folT=.020+.016*S(z,1.30,1.14)+.004*np.sin(P[:,0]*55)*S(z,1.26,1.12);folT*=1-.55*S(z,1.36,1.42);tt=np.clip(bp/PUNHO,0,1);folM=.016+.022*S(tt,.35,.78)*S(-tt,-.91,-.80)+.0035*np.sin(bp*95+P[:,1]*30)*S(tt,.1,.5);folM=np.where(tt>.905,.0075,folM)
fol=folT*(1-man)+folM*man;Q=P+N*fol[:,None]
# o pano cai do ponto mais saliente: contorno convexo em cada altura e, dali para baixo, quase a prumo
Ce=np.array([0,.012]);TH=np.linspace(-np.pi,np.pi,73)[:-1];ZS=np.arange(1.42,1.06,-.01);cb=v[(abs(v[:,0])<.19)&(v[:,2]>1.0)];cb=cb[(braco(cb)<.07)];R_=np.zeros((len(ZS),72));di=np.stack([np.sin(TH),-np.cos(TH)],1)
for i,h in enumerate(ZS):
    q=cb[np.argsort(abs(cb[:,2]-h))[:60]];q=q[abs(q[:,2]-h)<max(.02,abs(q[:,2]-h).min()+.012)][:,:2]-Ce;sup=(q@di.T).max(0)  # função de apoio = casco convexo
    g=np.cos(TH[:,None]-TH[None]);R_[i]=np.where(g>.05,sup[:,None]/np.maximum(g,.05),9).min(0)
for i in range(1,len(ZS)):R_[i]=np.maximum(R_[i],R_[i-1]-.0042)
R_=gf(R_,(2.2,2.0),mode=('nearest','wrap'))
def raio(p):
    t=np.arctan2(p[:,0]-Ce[0],-(p[:,1]-Ce[1]));a=(t+np.pi)/(2*np.pi)*72;i=np.floor(a).astype(int);f_=a-i;zz=np.clip((1.42-p[:,2])/.01,0,len(ZS)-1.001);j=zz.astype(int);k=zz-j;g=lambda j_:R_[j_,i%72]*(1-f_)+R_[j_,(i+1)%72]*f_;return g(j)*(1-k)+g(j+1)*k
pl=P[:,:2]-Ce;rr=np.linalg.norm(pl,axis=1);alvo=raio(P)+.014+.010*S(z,1.30,1.12)+.0035*np.sin(np.arctan2(pl[:,0],-pl[:,1])*9+z*25)*S(z,1.24,1.12);kt=(1-man)*S(z,1.405,1.335)*(ab<.19);T_=P.copy();T_[:,:2]=Ce+pl/np.maximum(rr,1e-6)[:,None]*alvo[:,None]
De=(Q-P)*(1-kt[:,None])+(T_-P)*kt[:,None]
D0=De.copy()
for _ in range(14):De=De*(1-.5*~bor[:,None])+viz@De*.5*~bor[:,None]
k_=S(kt,.5,1)[:,None];Q=P+De*(1-k_)+D0*k_;d_=((Q-P)*N).sum(1);Q+=N*(np.maximum(0,.0065-d_)*(kt<.5))[:,None]
ba=bor&(ab<.19)&(z<1.16);print('barra',ba.sum(),z[ba].min(),z[ba].max());Q[ba,2]=BAR+.004*np.cos(P[ba,0]*12)
for i,q in enumerate(b.verts):q.co=Q[i]
# vira a barra para dentro (espessura)
def dobra(sel,desl):
    es=[a for a in b.edges if a.is_boundary and sel[a.verts[0].index] and sel[a.verts[1].index]];r=bmesh.ops.extrude_edge_only(b,edges=es);nv=[x for x in r['geom'] if isinstance(x,bmesh.types.BMVert)]
    for x in nv:x.co=x.co+desl(x)
sel=np.r_[ba,np.zeros(4000,bool)];from mathutils import Vector
b.verts.index_update();dobra(ba,lambda x:Vector((-x.co.x*.10,-(x.co.y-.01)*.10,.012)))
b.normal_update();UL=b.loops.layers.uv.active;dl=b.verts.layers.deform.active
def solta(b):
    K={};V=[];U=[];W=[];F=[];NM=[]
    for q in b.faces:
        t=[]
        for l in q.loops:
            k=(l.vert.index,round(l[UL].uv.x,4),round(l[UL].uv.y,4))
            if k not in K:
                K[k]=len(V);V.append(l.vert.co[:]);NM.append(l.vert.normal[:]);U.append(l[UL].uv[:]);x=np.zeros(len(OS))
                for g,a in l.vert[dl].items():x[g]+=a
                W.append(x/max(x.sum(),1e-9))
            t.append(K[k])
        F.append(t)
    return [np.array(x) for x in(V,NM,U,W,F)]
bmesh.ops.triangulate(b,faces=b.faces[:]);
def campo(p,e=.006): # normal do pano pela própria superfície lisa
    t=np.arctan2(p[:,0]-Ce[0],-(p[:,1]-Ce[1]))[:,None];fz=lambda a,h:raio(np.c_[Ce[0]+np.sin(a),Ce[1]-np.cos(a),h])[:,None]+(.010*S(h,1.30,1.12)+.0035*np.sin(a*9+h*25)*S(h,1.24,1.12));pt=lambda a,h:np.c_[np.sin(a)*fz(a,h),-np.cos(a)*fz(a,h),h];h=p[:,2:3];n=np.cross(pt(t+.06,h)-pt(t-.06,h),pt(t,h+e)-pt(t,h-e));return n/np.linalg.norm(n,axis=1,keepdims=True)
# dobras do corpo por baixo viram tiras do avesso: fora. Depois a malha é simplificada
b.verts.ensure_lookup_table();b.normal_update();fc=b.faces[:];ce=np.array([q.calc_center_median()[:] for q in fc]);fn_=np.array([q.normal[:] for q in fc]);na=campo(ce);kk=(ce[:,2]<1.335)&(ce[:,2]>BAR+.004)&(abs(ce[:,0])<.172);ruim=kk&((fn_*na).sum(1)<.25);print('tiras do avesso',ruim.sum());bmesh.ops.delete(b,geom=[fc[i] for i in np.where(ruim)[0]],context='FACES_ONLY')
me=bpy.data.meshes.new('q');b.to_mesh(me);oq=bpy.data.objects.new('q',me);bpy.context.scene.collection.objects.link(oq);[oq.vertex_groups.new(name=g) for g in OS];dq=oq.modifiers.new('d','DECIMATE');dq.ratio=.42;dq.use_collapse_triangulate=True;me=oq.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh();b=bmesh.new();b.from_mesh(me);b.normal_update();UL=b.loops.layers.uv.active;dl=b.verts.layers.deform.active
b.verts.index_update();mv,mn,mu,mw,mf=solta(b);
km=(S(mv[:,2],1.40,1.34)*(1-S(abs(mv[:,0]),.14,.19)))[:,None];nc=campo(mv);print('sentido da normal',(nc*mn)[km[:,0]>.5].sum(1).mean());mn=mn*(1-km)+nc*km;mn/=np.linalg.norm(mn,axis=1,keepdims=True);mu=mu+[.2,0] # quadro do moletom na textura
print('moletom',len(mv),len(mf))
# ---- peças de grade
def grade(G,fecha_u=False,fecha_v=False,inv=False): # G: (a,b,3) → vértices, normais, faces
    a,c,_=G.shape;i=np.arange(a-1)[:,None]*c+np.arange(c-1)[None];i=i.ravel();F=np.r_[np.stack([i,i+1,i+c],1),np.stack([i+1,i+c+1,i+c],1)];du=np.gradient(G,axis=0);dv=np.gradient(G,axis=1)
    if fecha_u:du[0]=du[-1]=(G[1]-G[-2])/2
    if fecha_v:dv[:,0]=dv[:,-1]=(G[:,1]-G[:,-2])/2
    n_=np.cross(dv,du);n_/=np.maximum(np.linalg.norm(n_,axis=-1,keepdims=True),1e-9)
    if inv:F=F[:,::-1];n_=-n_
    return G.reshape(-1,3),n_.reshape(-1,3),F
def pesa(k,**p):
    W=np.zeros((k,len(OS)))
    for a,x in p.items():W[:,O(a)]=x
    return W/W.sum(1,keepdims=True)
# capuz caído: um rolo em volta do pescoço, fino na frente e uma bolsa grande atrás
th=np.linspace(0,2*np.pi,33);ph=np.linspace(0,2*np.pi,13);tr=(1-np.cos(th))/2;cx=.091*np.sin(th)*(1+.16*np.sin(th)**2)*1.02;cy=-.052+.155*tr**1.05;cz=1.388-.022*np.exp(-(cx/.032)**2)*(tr<.5)+.059*S(tr,0,.55)-.006*S(tr,.6,1);alt=.018+.026*S(tr,.12,.5)+.080*S(tr,.55,1)**1.5;gro=.012+.012*S(tr,.1,.6)+.016*S(tr,.6,1);ra=np.stack([np.sin(th),-np.cos(th)*1.0,0*th],1);ra/=np.linalg.norm(ra,axis=1,keepdims=True)
G=np.zeros((33,13,3))
for i in range(33):
    u=np.cos(ph);q=np.sin(ph);so=np.sign(u)*abs(u)**.8;h=alt[i];G[i]=np.array([cx[i],cy[i],cz[i]])+ra[i]*(gro[i]*q*(1+.35*(u<0)*abs(u)*S(tr[i],.5,1))+.018*S(tr[i],.5,1)*(1-u)/2)[:,None]+np.array([0,0,1])*((u>0)*u*.020+(u<=0)*so*h)[:,None]
cv_,cn,cf=grade(G,True,True);e_=G.mean(1,keepdims=True);s_=np.sign(((G-e_).reshape(-1,3)*cn).sum(1).mean());cn*=s_;cf=cf if s_>0 else cf[:,::-1];cu=np.stack([.41+.18*np.repeat(np.arange(33)/32,13),.52+.2*np.tile(np.arange(13)/12,33)],1);k=np.repeat(tr,13);cw_=pesa(len(cv_),Spine2=1-.25*(1-k),Neck=.25*(1-k))
# cordões
def tubo(p,r,la,uvq,ref=(0,1,0.)):
    p=np.array(p);t=np.gradient(p,axis=0);t/=np.linalg.norm(t,axis=1,keepdims=True);x=np.cross(t,ref);x/=np.linalg.norm(x,axis=1,keepdims=True);y=np.cross(t,x);a=np.linspace(0,2*np.pi,la+1);G=p[:,None]+r*(x[:,None]*np.cos(a)[None,:,None]+y[:,None]*np.sin(a)[None,:,None]);V,n_,F=grade(G);s_=np.sign(((G-p[:,None]).reshape(-1,3)*n_).sum());return V,n_*s_,F if s_>0 else F[:,::-1],np.tile(uvq,(len(V),1))
cor=[]
for s_ in(-1,1):
    q=[(s_*(.030+.004*i),-.066-.0105*min(i,6)-(.003 if i>5 else 0),1.392-.017*i) for i in range(9)];cor.append(tubo(q,.0027,6,[.44,.80]))
# boné: cúpula pelas medidas da cabeça, com folga, e aba curva
hv=D['cabeca_v'];C0=np.array([0,.036,1.646]);nt,np_=29,9;a=np.linspace(0,2*np.pi,nt);r=[]
for j in range(np_):
    el=(np_-1-j)/(np_-1)*np.pi/2;q=[]
    for t in a:
        di=np.array([np.sin(t)*np.cos(el),-np.cos(t)*np.cos(el),np.sin(el)]);g=hv-C0;al=g@di;pe=np.linalg.norm(g-al[:,None]*di,axis=1);k=(pe<.022)&(al>.03);q.append(al[k].max() if k.any() else .1)
    r.append(q)
r=gf(np.array(r),(1.0,1.6),mode=('nearest','wrap'))+.012;r[0]=r[0].mean();G=np.zeros((np_,nt,3))
for j in range(np_):
    el=(np_-1-j)/(np_-1)*np.pi/2
    for i,t in enumerate(a):G[j,i]=C0+r[j,i]*np.array([np.sin(t)*np.cos(el),-np.cos(t)*np.cos(el),np.sin(el)])
G[...,2]-=(G[...,1]-.036)*.24*(np.arange(np_)/(np_-1))[:,None]**1.3;G[:,-1]=G[:,0];bv,bn,bf=grade(G,False,True);s_=np.sign(((bv-C0)*bn).sum());bn*=s_;bf=bf if s_>0 else bf[:,::-1];bu=np.stack([.61+.18*np.tile(np.arange(nt)/(nt-1),np_),.52+.2*np.repeat(np.arange(np_)/(np_-1),nt)],1)
ab_=np.linspace(-1.02,1.02,15);ni=6;B=[]
for lado in(1,-1):
    G2=np.zeros((ni,15,3))
    for i in range(ni):
        for j,t in enumerate(ab_):
            b0=np.array([np.interp(t,a-0,G[-1,:,0]) if t>=0 else -np.interp(-t,a,G[-1,:,0]),np.interp(abs(t),a,G[-1,:,1]),G[-1,0,2]+.002]);k=i/(ni-1);av=.074*np.cos(t/1.02*np.pi/2)**.55;G2[i,j]=b0+np.array([0,-1,0])*av*k+np.array([0,0,1])*(-.006*k*np.cos(t)-.030*(t**2)*(k*.6)+(.0015 if lado>0 else -.0025))+np.array([b0[0]*.06*k,0,0])
    V,n_,F=grade(G2);s_=np.sign(n_[:,2].sum())*lado;B.append((V,n_*s_,F if s_>0 else F[:,::-1],np.stack([.61+.18*(j_:=np.tile(np.arange(15)/14,ni)),.74+.08*np.repeat(np.arange(ni)/(ni-1),15)],1)))
bt=tubo([G[0,0]+[0,0,x] for x in(-.002,.001,.004)],.0065,8,[.70,.90]);bt[0][-9:]=bt[0][-9:].mean(0)*.6+bt[0][-9:]*.4
# brincos de argola
br=[]
for s_ in(-1,1):
    t=np.linspace(0,2*np.pi,17);q=np.stack([s_*(.0885+0*t),.006+.013*np.sin(t),1.532+.017*np.cos(t)],1);br.append(tubo(q,.0014,5,[.46,.92],(1,0,0.)))
def junta(L):
    V=[];N_=[];U=[];F=[];k=0
    for a_,b_,c_,d_ in L:V.append(a_);N_.append(b_);F.append(c_+k);U.append(d_);k+=len(a_)
    return map(np.concatenate,(V,N_,F,U))
V,N_,F,U=junta([(bv,bn,bf,bu),*B,bt,*br]);bone=dict(v=V,n=N_,f=F,uv=U,w=pesa(len(V),Head=1))
V,N_,F,U=junta([(cv_,cn,cf,cu)]);capuz=dict(v=V,n=N_,f=F,uv=U,w=cw_);V,N_,F,U=junta(cor);cordao=dict(v=V,n=N_,f=F,uv=U,w=pesa(len(V),Spine2=1))
# corpo: sai a pele que o moletom cobre
fora=pano&((c[:,2]>BAR+.035)|(ax>.19)&(bc<PUNHO-.02))&~((ax<.12)&(c[:,2]>1.36));ff=f[~fora];u_,inv=np.unique(ff,return_inverse=True);co=dict(v=v[u_],n=nn[u_],uv=uv[u_],w=w[u_],f=inv.reshape(-1,3))
S3=dict(tronco=co,cabeca={k:D['cabeca_'+k] for k in('v','n','uv','w','f')},tenis={k:D['tenis_'+k] for k in('v','n','uv','w','f')},moletom=dict(v=mv,n=mn,uv=mu,w=mw,f=mf),capuz=capuz,cordao=cordao,bone=bone)
np.savez('partes3.npz',os=D['os'],rest=D['rest'],**{f'{a}_{k}':x for a,q in S3.items() for k,x in q.items()})
for a_,q in S3.items():print(a_,len(q['v']),len(q['f']))
# ---- textura
T=np.asarray(Image.open('atlas2.png')).astype(float).copy();rg=np.random.default_rng(2);N0=1024;PO=np.load('pos2.npy');x,y,zz=PO[...,0],PO[...,1],PO[...,2];axx=abs(x);bb=(axx-ua[0])*ux[0]+(zz-ua[1])*ux[1]
te=lambda h,w_:np.sin(np.mgrid[0:h,0:w_][0]*2*np.pi/3)*2+gf(rg.standard_normal((h,w_)),1)*5+gf(rg.standard_normal((h,w_)),14)*40
# legging clara, cor fixa
q=T[:1024,2048:3072];a_=q[...,3];k=S(-abs(a_-200),-30,-8)[...,None];br_=q[...,:3].mean(2,keepdims=True)/212*np.array([226,223,216]);cos=abs(zz-1.030)<.0016;cs=(abs(x)<.0014)&(zz<1.03)&(zz>.86);br_=br_*(1-.28*(gf((cos|cs).astype(float),.8)*1.3).clip(0,1))[...,None];q[...,:3]=q[...,:3]*(1-k)+br_*k;q[...,3]=np.where(a_<235,150,a_)
la_=((zz<1.062)&(zz>.105)&(axx<.26)&(zz!=0)).astype(float);la_=gf(la_,1);li_=(abs(zz-1.030)<.0016)|((axx<.0013)&(zz<1.03)&(zz>.84));pano_=np.array([201,197,188])*(1-.28*(gf(li_.astype(float),.8)*1.3).clip(0,1))[...,None]*(1-.10*np.exp(-(axx/.022)**2)*((zz<.90)&(zz>.80)))[...,None]+te(1024,1024)[...,None]*.5;q[...,:3]=q[...,:3]*(1-la_[...,None])+pano_*la_[...,None];q[...,3]=np.where(la_>.5,150,q[...,3]);al_=(zz>=1.046)&(zz<1.2)&(axx<.2);print('pele da barriga',al_.sum())
M=212+te(N0,N0);cost=lambda d,l=.0015:np.exp(-(d/l)**2);som=1-.30*cost(bb-.050)*(axx>.12)-.22*cost(bb-PUNHO*.905,.002)*(axx>.3)-.25*cost(zz-1.150,.0016)*(axx<.2);rib=1+.07*np.sin(x*900)*((zz<1.150)&(axx<.2))+.07*np.sin(y*1100+zz*400)*((bb>PUNHO*.905)&(axx>.3));M=M*som*rib;T[:1024,3072:4096,:3]=M[...,None];T[:1024,3072:4096,3]=200
M=212+te(1024,1024);T[1024:,2048:3072,:3]=M[...,None];T[1024:,2048:3072,3]=200;T[1024+560:1024+740,2048:3072,:3]=(238,226,204);T[1024+560:1024+740,2048:3072,3]=150;T[1024+800:,2048:3072,:3]=(214,206,190);T[1024+800:,2048:3072,3]=150
M=203+te(1024,1024)*.8;U_=np.mgrid[0:1024,0:1024][1]/1024;gom=sum(cost((U_-(.05+.9*i/6)),.0022) for i in range(7));M[:440]*=(1-.22*gom)[:440];lin=np.mgrid[0:1024,0:1024][0];M[470:660]*=(1-.10*(np.sin(lin*2*np.pi/26)>.93))[470:660];T[1024:,3072:4096,:3]=M[...,None]*np.array([1,.99,.96]);T[1024:,3072:4096,3]=150
# maquiagem: batom e delineado
H=T[:,:2048,:3];yy,xx=np.mgrid[0:2048,0:2048];px=lambda a_:a_/600*2048;
from PIL import ImageDraw as ID_
u=(xx-1023.5)/97;hc=S(1-abs(u),0,.10);cima=828.5-34*(1-np.clip(abs(u),0,1)**1.7)+4*np.exp(-(u/.10)**2);baixo=828.5+47*(1-np.clip(abs(u),0,1)**2.3);bo=(abs(u)<1)&(yy>cima)&(yy<baixo);bo=gf(bo.astype(float),3)[...,None];L_=H.mean(2,keepdims=True)/140;H[:]=H*(1-bo*.72)+np.array([176,58,54])*L_*bo*.72
tr_=Image.new('L',(1200,800));dd=ID_.Draw(tr_)
for s_ in(-1,1):
    X0,Y0=1023.5+s_*145,575
    p_=np.array([(-44,1),(-28,-13),(-8,-20),(14,-20),(34,-11),(48,2),(60,-5),(76,-15)],float);q_=np.stack([np.interp(np.linspace(0,7,80),range(8),gf(p_[:,i],.01)) for i in(0,1)],1)
    for i,(a_,b_) in enumerate(q_):
        g=np.interp(i/79,[0,.5,.72,1],[1.6,4.2,4.6,.8]);X=(X0+s_*a_-720)*2;Y=(Y0+b_-400)*2;dd.ellipse([X-g*2,Y-g*2,X+g*2,Y+g*2],fill=235)
    sb=np.exp(-((xx-X0-s_*10)/78)**2-((yy-548)/24)**2)[...,None]*.38;H[:]=H*(1-sb)+np.array([134,80,64])*sb
ol=np.zeros(H.shape[:2]);ol[400:800,720:1320]=np.asarray(tr_.resize((600,400),Image.LANCZOS))/255;ol=gf(ol,.8)[...,None];H[:]=H*(1-ol)+np.array([26,18,18])*ol
q_=H[484:548,770:1280];me=gf(q_,(14,14,0));es=S(me.mean(2)-q_.mean(2),2,22)[...,None]*.5;q_[:]=q_*(1-es)+np.array([48,32,28])*es
# letreiro na lateral da frente (marca inventada), na malha pelo lugar de cada ponto
from PIL import ImageDraw,ImageFont
import glob
fo=[x for x in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if 'BoldOblique' in x or 'BoldItalic' in x];l_=Image.new('L',(600,160));ImageDraw.Draw(l_).text((20,0),'ORLA',fill=255,font=ImageFont.truetype(fo[0],140) if fo else ImageFont.load_default(140));l_=np.asarray(l_.crop(l_.getbbox()))/255.
pp=np.stack([x,y,zz],-1).reshape(-1,3);X_=(np.sin(np.arctan2(pp[:,0]-Ce[0],-(pp[:,1]-Ce[1])))*(raio(pp)+.016)).reshape(x.shape);uu=(1.315-zz)/.165;vv=1-(X_-.082)/.040;ok=(uu>0)&(uu<1)&(vv>0)&(vv<1)&(y<.0);le=np.zeros(zz.shape);le[ok]=l_[(vv[ok]*(l_.shape[0]-1)).astype(int),(uu[ok]*(l_.shape[1]-1)).astype(int)];le=gf(le,.7)[...,None];q=T[:1024,3072:4096];q[...,:3]=q[...,:3]*(1-le)+np.array([240,226,200])*le;q[...,3]=np.where(le[...,0]>.5,150,q[...,3])
im=Image.fromarray(np.uint8(np.clip(T,0,255)),'RGBA');im.save('atlas3.png');im.save('v3.webp',quality=86,exact=True);im.resize((1500,600)).convert('RGB').save('r/atlas3.jpg')
