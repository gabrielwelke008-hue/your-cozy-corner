# uso: simula.py clipe ciclos saida   (movimento em ciclo; guarda o último ciclo)
import bpy,sys,struct,numpy as np,time
sys.path.insert(0,'.')
from base import *;import saia
# uso: simula2.py saida clipe modo   modo: c=ciclo com passo, l=ciclo parado, u=uma vez, e=emendado (clipe1+clipe2)
out,n,modo=sys.argv[1:4];h=OS.index('Hips');ini=24;ns=n.split('+');X,fps=clip(ns[0])
if out=='medo':X=X[200:301].copy();[X.__setitem__(90+k,mistura(X[90+k],clip(ns[0])[0][190+k],(k+1)/11)) for k in range(11)]
N=len(X)-1;passo=np.zeros(3);I=np.tile(np.eye(4),(len(OS),1,1));X0=X[0]
if out=='senta':X=X.copy();X[...,2,3]-=.045;X0=X[0]
if modo=='c':passo=(X[-1][h]@np.append(REST[h][:3,3],1)-X[0][h]@np.append(REST[h][:3,3],1))[:3];passo[2]=0
Q=[mistura(I,X0,(lambda k:k*k*(3-2*k))(i/(ini-1))) for i in range(ini)];s0={'c':N*(2 if N<30 else 1),'l':0,'u':0,'e':0}[modo];marca=[]
if modo in'cl':
    for i in range(1,s0+N+11):
        c,r=divmod(i,N);M=X[r].copy();M[:,:3,3]+=passo*c;Q.append(M)
else:
    Q+=list(X[1:]);marca=[len(Q)-len(X)]
    for m in ns[1:]:
        Y=clip(m)[0];Q+=[mistura(Q[-1],Y[0],k/5) for k in range(1,5)];marca.append(len(Q));Q+=list(Y)
Q=np.array(Q);SB=2 if out=='corre' else 1
if SB==2:
    O_=[Q[0]]
    for i in range(1,len(Q)):O_+=[mistura(Q[i-1],Q[i],.5),Q[i]]
    QF=np.array(O_)
else:QF=Q
sv,sf=saia.faz(D);ZC=float(D['ZC']);T=D['tronco_v'];b=(T[:,2]<ZC+.03)&(abs(T[:,0])<.2);tw=D['tronco_w'][b];tv=T[b]
d=((sv[:,None]-tv[None])**2).sum(-1);o=np.argsort(d,1)[:,:4];w=1/(np.take_along_axis(d,o,1)+1e-5);w/=w.sum(1,keepdims=True);SW=(tw[o]*w[...,None]).sum(1);k=np.clip((ZC-.05-sv[:,2])/.1,0,1)[:,None];H=np.zeros(len(OS));H[h]=1;SW=SW*(1-k)+H*k
cv=np.concatenate([D['quadril_v'],D['perna_v'],tv]);cw=np.concatenate([D['quadril_w'],D['perna_w'],tw]);mp=-np.ones(len(T),int);mp[b]=np.arange(b.sum());tf=mp[D['tronco_f']];tf=tf[(tf>=0).all(1)];a=len(D['quadril_v']);e=a+len(D['perna_v']);cf=np.concatenate([D['quadril_f'],D['perna_f']+a,tf+e])
def pc2(f,P):
    with open(f,'wb') as q:q.write(struct.pack('<12siiffi',b'POINTCACHE2\0',1,P.shape[1],1.,1.,P.shape[0]));q.write(P.astype('<f4').tobytes())
pc2(f'sim/{out}_c.pc2',posa(QF,cv,cw));SP=posa(QF,sv,SW);pc2(f'sim/{out}_s.pc2',SP)
bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.render.fps=30;sc.frame_start=1;sc.frame_end=len(QF)
def obj(nm,v,f):
    m=bpy.data.meshes.new(nm);m.from_pydata(v.tolist(),[],f.tolist());o=bpy.data.objects.new(nm,m);sc.collection.objects.link(o);mc=o.modifiers.new('mc','MESH_CACHE');mc.cache_format='PC2';mc.filepath=f'./sim/{out}_{nm}.pc2';mc.frame_start=1;mc.interpolation='LINEAR';return o
ch=bpy.data.meshes.new('ch');ch.from_pydata([(-5,-9,0),(5,-9,0),(5,5,0),(-5,5,0)],[],[(0,1,2,3)]);ch=bpy.data.objects.new('ch',ch);sc.collection.objects.link(ch);ch.modifiers.new('col','COLLISION');ch.collision.cloth_friction=8;ch.collision.thickness_outer=.008
if out=='senta':
    v=[(x,y,z) for z in(.36,.445) for x,y in((-.26,-.2),(.26,-.2),(.26,.3),(-.26,.3))];b_=bpy.data.meshes.new('ba');b_.from_pydata(v,[],[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]);b_=bpy.data.objects.new('ba',b_);sc.collection.objects.link(b_);b_.modifiers.new('col','COLLISION');b_.collision.cloth_friction=5;b_.collision.thickness_outer=.008
C=obj('c',cv,cf);C.modifiers.new('col','COLLISION');C.collision.thickness_outer=.006;C.collision.thickness_inner=.03;C.collision.cloth_friction=0;C.collision.use_culling=False
Z=obj('s',sv,sf);g=Z.vertex_groups.new(name='pin');L=np.arange(len(sv))//saia.NA
for l,p in enumerate((1,1,1,.95,.9,.85,.75,.65,.5,.38,.27,.17,.09,.04)):g.add(np.where(L==l)[0].tolist(),p,'REPLACE')
m=Z.modifiers.new('p','CLOTH');s=m.settings;s.vertex_group_mass='pin';s.quality=7 if SB==1 else 9;s.time_scale=1/SB;s.mass=.16/len(sv)*len(sv)/5.0*.01*10/10*3;s.mass=.00006*1.0*3;s.air_damping=.6
s.mass=.35/1000;s.tension_stiffness=s.compression_stiffness=14;s.shear_stiffness=5;s.bending_stiffness=.25;s.tension_damping=s.compression_damping=4;s.shear_damping=3;s.bending_damping=.4;s.pin_stiffness=8
k=m.collision_settings;k.use_collision=True;k.friction=0;k.distance_min=.007;k.collision_quality=3;k.use_self_collision=True;k.self_distance_min=.004;k.self_friction=.5;m.point_cache.frame_start=1;m.point_cache.frame_end=len(QF)
t0=time.time();R=[];dg=bpy.context.evaluated_depsgraph_get()
for f in range(1,len(QF)+1):
    sc.frame_set(f);e=Z.evaluated_get(dg).data;a=np.empty(len(e.vertices)*3,np.float32);e.vertices.foreach_get('co',a);R.append(a.reshape(-1,3))
R=np.array(R)[::SB];print(out,'quadros',len(Q),'tempo',round(time.time()-t0,1),'s; esticou',np.round(np.percentile(np.linalg.norm(R[-1][saia.NA:]-R[-1][:-saia.NA],axis=1)/np.linalg.norm(sv[saia.NA:]-sv[:-saia.NA],axis=1),[50,95,100]),2))
import rabo
G=rabo.cadeia(Q,30)
def passa(u):
    L=np.arange(saia.NL);k=np.exp(-((L-13)/6.)**2)[None,:,None,None];g=u.reshape(len(u),saia.NL,saia.NA,3).copy()
    for i in range(44):
        m=g.copy();m[:,1:-1]=(g[:,:-2]+g[:,2:])/2;g+=(m-g)*k*.8
        if i<2:
            g=(np.roll(g,1,2)+np.roll(g,-1,2)+2*g)/4;g[:,1:-1]=(g[:,:-2]+g[:,2:]+2*g[:,1:-1])/4
    return g.reshape(len(u),-1,3)
R=passa(R)
def fecha(U):
    a=ini+s0-1+0;o=U[a:a+N].copy()-passo*(s0//N)
    for i in range(10):k=i/10;k=k*k*(3-2*k);o[i]=(U[a+N+i]-passo*(s0//N+1))*(1-k)+o[i]*k
    return o
if modo in'cl':np.savez(f'sim/{out}.npz',S=fecha(R).astype('f4'),H=fecha(G).astype('f4'),X=X[:N],passo=passo,fps=fps,f=sf)
else:
    for o,m in zip(out.split('+'),ns):
        i=marca.pop(0) if len(marca)<9 else 0;Y=clip(m);k=len(Y[0]);np.savez(f'sim/{o}.npz',S=R[i:i+k].astype('f4'),H=G[i:i+k].astype('f4'),X=Y[0],passo=passo,fps=Y[1],f=sf)
import os;[os.remove(f'sim/{out}_{q}.pc2') for q in'sc']
