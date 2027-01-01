import json,numpy as np
from base import *
s=open('jogo.json').read();s=s[s.index('{'):];s=s[:s.rindex('}')+1]
try:J=json.loads(s)
except Exception:J=json.loads(json.loads('"'+s+'"'))
print('k',J['k'],'faltam',J['falta']);C=np.array([[1,0,0,0],[0,0,1,0],[0,-1,0,0],[0,0,0,1.]]);Ci=np.linalg.inv(C)
bv=np.concatenate([D['tronco_v'],D['cabeca_v'],D['perna_v'],D['quadril_v']]);bw=np.concatenate([D['tronco_w'],D['cabeca_w'],D['perna_w'],D['quadril_w']])
for n,q in J.items():
    if n in('k','falta'):continue
    X=np.array(q['m']).reshape(q['n'],len(OS),4,4).transpose(0,1,3,2);X=Ci@X@C;B=posa(X[::1],bv,bw);z=B[...,2].min(1)
    if n in('cai','levanta','morre','apanha','ajoelha','soco'):X[...,2,3]-=np.minimum(z,0)[:,None]
    np.savez(f'mov/j_{n}.npz',X=X,fps=(q['n']-1)/(q['dur']*(.74 if n=='apanha' else 1)));print(n,'dur',round(q['dur'],2),'quadros',q['n'],'chão',z.min().round(3),'topo',B[...,2].max(1)[[0,-1]].round(2))
# janela que fecha em ciclo nos clipes longos
h=OS.index('Hips')
for n,a,b in(('f_gestic_talk_neutral_02',100,150),('f_idle_neutral_03',100,140),('f_cell_phone_textmessage',90,130)):
    X,f=clip(n);R=X[:,:,:3,:3].reshape(len(X),-1);me=None
    V=np.abs(np.diff(R,axis=0)).sum(1)
    for L in range(a,b,3):
        for i in range(60 if 'phone' not in n else 200,len(X)-L-(60 if 'phone' not in n else 200),2):
            d=np.abs(R[i]-R[i+L]).sum()-(V[i:i+L].mean()*9 if 'talk' in n else 0)
            if me is None or d<me[0]:me=(d,i,L)
    d,i,L=me;W=X[i:i+L+1].copy();print(n,'janela',i,L,'dif',round(d,2))
    for k in range(10):W[L-9+k]=mistura(W[L-9+k],X[i-9+k],(k+1)/10*1.0)
    np.savez(f'mov/w_{n}.npz',X=W,fps=f)
