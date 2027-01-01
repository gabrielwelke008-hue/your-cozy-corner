# junta tudo em v1.bin: corpo + ossos por quadro + pano e cabelo por quadro
import sys,json,struct,bpy
sys.path.insert(0,'.')
from base import *;import junta,rabo,saia
from PIL import Image
MOD=sys.argv[1] if len(sys.argv)>1 else 'v1';V3=MOD=='v3';V2=MOD=='v2' or V3
CL=[('anda',24,1),('corre',16,1),('conversa',40,1),('senta',24,1),('cai',22,0),('levanta',22,0),('morre',18,0),('guarda',18,1),('soco',16,0),('parado',24,1),('fone',30,1),('apanha',16,0),('ajoelha',20,0),('medo',24,1)]
C=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]]);Ci=np.linalg.inv(C);NA,NL=saia.NA,saia.NL;h=OS.index('Hips')
Hd=[];Ms=[];Ss=[];Hs=[];Ns=[];meta={}
def normais(u):
    g=u.reshape(len(u),NL,NA,3);a=np.roll(g,-1,2)-np.roll(g,1,2);b=np.empty_like(g);b[:,1:-1]=g[:,2:]-g[:,:-2];b[:,0]=g[:,1]-g[:,0];b[:,-1]=g[:,-1]-g[:,-2];n=np.cross(b,a);return n/np.maximum(np.linalg.norm(n,axis=-1,keepdims=True),1e-9)
def cabelao(c):
    z=np.load(f'sim/{c[0]}.npz');return c[0],rabo.solto(z,c[2])
if V3:
    from multiprocessing import get_context
    LIS={'nada':0}
    with get_context('fork').Pool(4) as P_:SOL_=dict(P_.map(cabelao,CL,1))
for n,nf,rep in CL:
    z=np.load(f'sim/{n}.npz');X,S_,H=z['X'],z['S'],SOL_[n] if V3 else z['H'];N=len(S_);fps=float(z['fps']);dur=(N if rep else N-1)/fps;ps=z['passo'];t=np.arange(nf)/(nf if rep else nf-1)*(N if rep else N-1);i=np.floor(t).astype(int);f=(t-i);j=(i+1)%N if rep else np.minimum(i+1,N-1);M=[];A=[];B=[]
    for a,b,k in zip(i,j,f):
        o=ps if rep and b<a else 0*ps;m=X[b].copy();m[:,:3,3]+=o;m=mistura(X[a],m,k);d=ps*((a+k)/N);m[:,:3,3]-=d;M.append(m);A.append(S_[a]*(1-k)+(S_[b]+o)*k-d);B.append(H[a]*(1-k)+(H[b]+o)*k-d)
    M=np.array(M);A=np.array(A);hv=(rabo.vesteL if V3 else rabo.vesteT)(np.array(B),M) if V2 else rabo.veste(np.array(B),M);
    if V2:Hd.append(hv[1]);hv=hv[0]
    Ms.append(C@M@Ci);Ss.append(A);Ns.append(normais(A));Hs.append(hv);meta[n]=[nf,rep,round(dur if n!='apanha' else dur/.74,4),round(float(np.linalg.norm(ps))/dur,4)]
Ms=np.concatenate(Ms);Ss=np.concatenate(Ss);Ns=np.concatenate(Ns);Hs=np.concatenate(Hs);NF=len(Ms);print('quadros',NF,meta)
eixo=lambda v:np.stack([v[...,0],v[...,2],-v[...,1]],-1)
if V2:
    E=dict(np.load('partes3.npz' if V3 else 'partes2.npz'));G=('tronco','cabeca','tenis')+(('moletom','capuz','cordao','bone') if V3 else ());o=0;bf=[];pa=[]
    for g in G:
        n=len(E[g+'_v']);bf.append(E[g+'_f']+o);o+=n;v=E[g+'_v'];pa.append(np.full(n,{'cabeca':0,'tenis':5}.get(g,1)) if g!='tronco' or V3 else np.where(v[:,2]<.085,6,1))
    bv,bn,bu,bw=[np.concatenate([E[g+'_'+k] for g in G]) for k in('v','n','uv','w')];bf=np.concatenate(bf);pa=np.concatenate(pa).astype('u1');hu,hf,ht=(rabo.malhaL if V3 else rabo.malhaT)()
else:
    bv,bn,bu,bw,bf,bp=junta.corpo();ATL=np.asarray(Image.open('atlas.png').convert('RGB')).astype(float)
    tq=ATL[np.clip((bu[:,1]*2048).astype(int),0,2047),np.clip((bu[:,0]*4096).astype(int),0,4095)];pa=((np.arange(len(bv))<len(D['tronco_v']))&((tq.max(1)-tq.min(1))<14)&(tq.min(1)>80)).astype('u1')
    hu,hf=rabo.malha();hp=rabo.veste(np.array([rabo.cadeia(Ms[:1]*0+np.eye(4),30)[0]]),np.array([np.tile(np.eye(4),(len(OS),1,1))]))
    ht=np.concatenate([np.repeat((np.arange(rabo.NS)/(rabo.NS-1))**1.5*.25,rabo.NK+1),np.tile(np.repeat((np.arange(rabo.NS)/(rabo.NS-1))**1.5*.49,2),rabo.NC),np.zeros(3*(rabo.NK+1))])
def normcabelo():  # para fora do eixo
    if V2:
        r=Hs-np.concatenate(Hd);return r/np.maximum(np.linalg.norm(r,axis=-1,keepdims=True),1e-9)
    o=[]
    for v in Hs:
        n=np.zeros_like(v);t=v[hf];fn=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]);[np.add.at(n,hf[:,k],fn) for k in range(3)];c=v[:rabo.NS*(rabo.NK+1)].reshape(rabo.NS,-1,3)[:,:-1].mean(1);w=rabo.NK+1;r=np.empty_like(v);r[:rabo.NS*w]=v[:rabo.NS*w]-np.repeat(c,w,0);e=rabo.NS*w
        for q in range(rabo.NC):r[e:e+2*rabo.NS]=v[e:e+2*rabo.NS]-np.repeat(c,2,0);e+=2*rabo.NS
        r[e:]=v[e:]-c[1];o.append(r/np.maximum(np.linalg.norm(r,axis=1,keepdims=True),1e-9))
    return np.array(o)
Hn=normcabelo()
def saiaLOD(ca,NR):
    r=np.unique(np.linspace(0,NL-1,NR).round().astype(int));c=np.arange(0,NA+1,ca);idx=(r[:,None]*NA+c[None]%NA).ravel();w=len(c);uv=np.stack([np.tile(.502+.246*c/NA,len(r)),np.repeat(.504+.49*r/(NL-1),w)],1);F=[]
    for a in range(len(r)-1):
        for b in range(w-1):k=a*w+b;F+=[[k,k+w,k+1],[k+1,k+w,k+w+1]]
    return idx,uv,np.array(F)
def menor(r):
    bpy.ops.wm.read_factory_settings(use_empty=True);m=bpy.data.meshes.new('b');m.from_pydata(bv.tolist(),[],bf.tolist());o=bpy.data.objects.new('b',m);bpy.context.scene.collection.objects.link(o);u=m.uv_layers.new();u.data.foreach_set('uv',bu[bf.ravel()].ravel())
    import bmesh;b=bmesh.new();b.from_mesh(m);ly=b.verts.layers.int.new('o')
    for v in b.verts:v[ly]=v.index
    # solda a costura de uv para a malha não abrir
    bmesh.ops.remove_doubles(b,verts=b.verts[:],dist=1e-5);b.to_mesh(m);d=o.modifiers.new('d','DECIMATE');d.ratio=r;d.use_collapse_triangulate=True;dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg).data;V=np.array([v.co[:] for v in e.vertices]);ul=e.uv_layers[0].data;K={};P=[];U=[];F=[]
    for p in e.polygons:
        t=[]
        for l in p.loop_indices:
            x=e.loops[l].vertex_index;q=(x,round(ul[l].uv[0],4),round(ul[l].uv[1],4))
            if q not in K:K[q]=len(P);P.append(V[x]);U.append(ul[l].uv[:])
            t.append(K[q])
        F.append(t)
    P=np.array(P);U=np.array(U);near=np.array([(((bv-p)**2).sum(1)+((bu-u)**2).sum(1)*.02).argmin() for p,u in zip(P,U)]);return P,bn[near],U,bw[near],np.array(F),pa[near]
buf=b'';partes=[]
def poe(a,tp):
    global buf
    a=np.ascontiguousarray(a.astype(tp));buf+=b'\0'*(-len(buf)%4);o=len(buf);buf+=a.tobytes();return [o,int(a.size),{'<i2':'Int16Array','i1':'Int8Array','<u2':'Uint16Array','u1':'Uint8Array','<f4':'Float32Array'}[tp]]
for nome,(P,N_,U,W,F,pt),(ca,nr),cab in(('perto',(bv,bn,bu,bw,bf,pa),(2,30),True),('longe',menor(.3),(8,12),False)):
    si,su,sF=saiaLOD(ca,nr);ob=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ob,1);ww=ww/ww.sum(1,keepdims=True);wb=np.round(ww*255).astype(int);wb[:,0]+=255-wb.sum(1)
    if cab:hi=np.arange(len(hu));hF=hf
    elif V3:
        w=rabo.LK+1;r_=list(range(0,rabo.LR,3));c_=[0,3,6,9,12];hi=[a*w+b for a in r_ for b in c_];nr=len(r_);hF=[];[hF.extend([[k,k+1,k+5],[k+1,k+6,k+5]]) for a in range(nr-1) for b in range(4) for k in[a*5+b]];b0=rabo.LR*w+rabo.LC*12
        for l_ in(0,1):
            k0=len(hi);hi+=[b0+l_*40+i*4+j for i in(0,3,6,9) for j in(0,3)]
            for i in range(3):k=k0+i*2;hF+=[[k,k+1,k+2],[k+1,k+3,k+2]]
        hi=np.array(hi);hF=np.array(hF)
    elif V2:
        w=rabo.TK+1;q_=np.array([k*rabo.TR*w+i*w+j for k in range(3) for i in range(0,rabo.TR,3) for j in(0,2,4,6)]);hi=q_;nr=len(range(0,rabo.TR,3));hF=[]
        for k in range(3):
            for a in range(nr-1):
                for b in range(3):m=k*nr*4+a*4+b;hF+=[[m,m+1,m+4],[m+1,m+5,m+4]]
        hF=np.array(hF)
    else:
        w=rabo.NK+1;r=[0,2,5,8,12];c=[0,2,4,6,8];hi=np.array([a*w+b for a in r for b in c]);hF=[]
        for a in range(4):
            for b in range(4):k=a*5+b;hF+=[[k,k+1,k+5],[k+1,k+6,k+5]]
        hF=np.array(hF)
    if V2:si=si[:0];su=su[:0];sF=sF[:0]
    sp=np.concatenate([eixo(Ss[:,si]),eixo(Hs[:,hi])],1);sn=np.concatenate([eixo(Ns.reshape(NF,-1,3)[:,si]),eixo(Hn[:,hi])],1);nb=len(P);idx=np.concatenate([F,sF+nb,hF+nb+len(si)]);uv=np.concatenate([U,su,hu[hi]]);parte=np.concatenate([pt,np.ones(len(si)),np.full(len(hi),3)])
    q=dict(nb=nb,ns=len(si)+len(hi),pos=poe(eixo(P)*16000,'<i2'),nor=poe(eixo(N_)*127,'i1'),uv=poe(np.clip(uv,0,1)*65535,'<u2'),osso=poe(ob,'u1'),peso=poe(wb,'u1'),parte=poe(parte,'u1'),tip=poe(np.r_[np.zeros(nb+len(si)),ht[hi]]*255,'u1'),idx=poe(idx,'<u2'),sp=poe(np.clip(sp,-2.04,2.04)*16000,'<i2'),sn=poe(sn*127,'i1'));partes.append((nome,q));print(nome,'vértices',nb+q['ns'],'triângulos',len(idx),'máx',np.abs(sp).max().round(2))
cab=dict(no=len(OS),NF=NF,clipes=meta,mat=poe(Ms[:,:,:3,:].transpose(0,1,3,2),'<f4'),**dict(partes));j=json.dumps(cab,separators=(',',':')).encode();j+=b' '*(-(len(j)+4)%4);open(MOD+'.bin','wb').write(struct.pack('<I',len(j))+j+buf);print(len(buf)//1024,'KB')
