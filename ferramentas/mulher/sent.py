import sys;sys.path.insert(0,'.')
from base import *
h=OS.index('Hips');a,_=clip('j_senta');b,f=clip('f_sit_chair_idle_neutral_01');p=lambda X:np.array([(x[h]@np.append(REST[h][:3,3],1))[:3] for x in X])
A,B=p(a).mean(0),p(b).mean(0);print('quadril jogo',A.round(3),'nova',B.round(3));k=[OS.index('LeftFoot'),OS.index('RightFoot'),OS.index('LeftLeg')]
for n,X in(('jogo',a[:1]),('nova',b[:1])):print(n,[(X[0][i]@np.append(REST[i][:3,3],1))[:3].round(2).tolist() for i in k])
R=b[:,:,:3,:3].reshape(len(b),-1);me=min((np.abs(R[i]-R[i+L]).sum(),i,L) for L in range(110,150,3) for i in range(60,len(b)-L-5,3));d,i,L=me;W=b[i:i+L+1].copy();print('janela',me)
for q in range(10):W[L-9+q]=mistura(W[L-9+q],b[i-9+q],(q+1)/10)
np.savez('mov/w_senta.npz',X=W,fps=f,A=A,B=B)
