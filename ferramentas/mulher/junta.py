import numpy as np,saia,rabo
from base import *
def emenda(u,ant,b=9):  # u: N quadros do último ciclo; ant: o ciclo anterior (o quadro N dele é o 0 do último)
    N=len(u);o=u.copy()
    for i in range(N-b,N):k=(i-(N-b)+1)/(b+1);k=k*k*(3-2*k);o[i]=u[i]*(1-k)+ant[i]*k
    return o
def malhas():
    sv,sf=saia.faz(D);NA,NL=saia.NA,saia.NL;L=np.arange(len(sv))//NA;c=np.arange(len(sv))%NA
    return sv,sf
def corpo():
    P=[D['tronco_v'],D['cabeca_v'],D['perna_v']];W=[D['tronco_w'],D['cabeca_w'],D['perna_w']];U=[D['tronco_uv'],D['cabeca_uv'],D['perna_uv']];F=[];n=0
    for k,p in zip(('tronco','cabeca','perna'),P):F.append(D[k+'_f']+n);n+=len(p)
    N=np.concatenate([D['tronco_n'],D['cabeca_n'],D['perna_n']]);return np.concatenate(P),N,np.concatenate(U),np.concatenate(W),np.concatenate(F),np.concatenate([np.zeros(len(D['tronco_v'])),np.full(len(D['cabeca_v']),3),np.full(len(D['perna_v']),0)])
def ciclo_rabo(X,fps,cic=4):
    h=OS.index('Hips');N=len(X)-1;p=X[-1][h]@np.append(REST[h][:3,3],1)-X[0][h]@np.append(REST[h][:3,3],1);p=p[:3]*[1,1,0];Q=[]
    for i in range(N*cic):
        c,r=divmod(i,N);M=X[r].copy();M[:,:3,3]+=p*c;Q.append(M)
    P=rabo.cadeia(np.array(Q),fps)
    for i in range(len(P)):P[i]-=p*(i//N)
    return emenda(P[-N:],P[-2*N:-N]),p
_corpo=corpo
def borda(v,f,lim):
    ch=np.unique(v.round(4),axis=0,return_inverse=True)[1].ravel();E={}
    for t in f:
        for a,b in((0,1),(1,2),(2,0)):k=tuple(sorted((ch[t[a]],ch[t[b]])));E.setdefault(k,[]).append((t[a],t[b]))
    return [e[0] for e in E.values() if len(e)==1 and lim(v[e[0][0]]) and lim(v[e[0][1]])]
def corpo():
    V,N,U,W,F,P=_corpo();tv,tf,cv,cf=D['tronco_v'],D['tronco_f'],D['cabeca_v'],D['cabeca_f'];o=len(tv);A=borda(tv,tf,lambda p:p[2]>1.33 and abs(p[0])<.13);B=borda(cv,cf,lambda p:p[2]<1.5);ia=np.unique(A);ib=np.unique(B);print('bordas',len(A),len(B));per=lambda p,i,v:i[((v[i]-p)**2).sum(1).argmin()]
    T=[]
    for a,b in A:x,y=per(tv[a],ib,cv)+o,per(tv[b],ib,cv)+o;T+=[[a,b,x],[b,y,x]]
    for a,b in B:x,y=per(cv[a],ia,tv),per(cv[b],ia,tv);T+=[[a+o,b+o,x],[b+o,y,x]]
    T=np.array([t for t in T if len(set(t))==3]);i,k=np.unique(T,return_inverse=True);n=len(V);uv=np.tile([.06,.47],(len(i),1))+np.c_[V[i][:,0]*.02,V[i][:,1]*.02]
    return np.r_[V,V[i]+N[i]*.0006],np.r_[N,N[i]],np.r_[U,uv],np.r_[W,W[i]],np.r_[F,k.reshape(-1,3)+n],np.r_[P,np.zeros(len(i))]
