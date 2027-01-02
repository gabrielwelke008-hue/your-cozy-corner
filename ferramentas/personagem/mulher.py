# monta a pessoa vestida e fotografa de frente, lado e costas
import sys,os,time;sys.path.insert(0,'/home/user/your-cozy-corner/ferramentas/personagem')
from rosto import *; import foto as f, pele as p, cabelo as cb; from moletom import *; from scipy.spatial import cKDTree
OUT=sys.argv[1]; t0=time.time(); V0,T,F,FT,G=obj(); CORPO_F.pop('X/breast/female-young-averagemuscle-averageweight-averagecup-averagefirmness')
COR={'torso/measure-shoulder-dist':-.45,'torso/torso-vshape':-.3,'torso/torso-muscle-dorsi':-.5,'arms/l-upperarm-muscle':-.5,'hip/hip-scale-horiz':.25,'buttocks/buttocks-volume':.35,'legs/l-upperleg-fat':.12,'torso/measure-waist-circ':-.25,'legs/measure-lowerleg-height':.25,'legs/measure-upperleg-height':.2}
V=esculpe(molda({**CORPO_F,**ROSTO_F,**COR})*.1,MULHER['esc']); f.limpa(); BF=[F[i] for i,g in enumerate(G) if g=='body']; J=ossos(V); V0_=V; VL=sem_marca(V,BF,J); C=cb.Corpo(VL,BF); hip=J['Hips'][0][1]; e=olhoC(V)
PC={}; cint=hip+.115; PC.update(legging(V,BF,C,cint)); print('legging',time.time()-t0); PC.update({k:v for k,v in moletom(VL,BF,C,cint+.035,1.,.017,.012,.07).items()}); print('moletom',time.time()-t0)
PC.pop('bolso',None)
J=ossos(V)
def fora_barra(k,f):
    a,b=PC[k]; q,nn=C.fora(a,f); PC[k]=(q,b)
PC['barra']=(barra_limpa(PC['barra'][0],C,.019),PC['barra'][1])
D,G=PC['corpo']; yb=PC['barra'][0][:,1].max(); w=np.clip(1-(D[:,1]-yb+.01)/.05,0,1)*(abs(D[:,0])<.2); q=C.fora(D,.019)[0]; D=D+(q-D)*w[:,None]; PC['corpo']=(liso_no_peito(D,G,C,J),G)
Co=Corpo(PC['corpo'][0],G)
for k in list(PC):
    if 'cordao' in k or 'ponteira' in k: PC[k]=(Co.fora(PC[k][0],.004)[0],PC[k][1])
for s_,h in((1,'Left'),(-1,'Right')):
    jt=J[h+'Foot'][0]; dr=J[h+'Leg'][0]-jt; dr/=np.linalg.norm(dr); cc=jt+dr*.085; u1=np.cross(dr,[0,0,1.]); u1/=np.linalg.norm(u1); u2=np.cross(dr,u1); an=np.array([cc+(u1*np.cos(a)+u2*np.sin(a))*.05 for a in np.linspace(0,2*np.pi,72,endpoint=False)])
    R_=[]
    for j in range(11):
        P=an-dr*.0075*j
        for _ in range(8): q,nn=C.fora(P,0); d,ix=C.t.query(P); h_=((P-C.P[ix])*nn).sum(1); P=P-nn*(h_-.0052-.0006*(j%2)*(j<12)-(.001 if j==0 else 0))[:,None]; P=P-dr*((P-(an-dr*.0075*j))@dr)[:,None]; P=(np.roll(P,1,0)+P*2+np.roll(P,-1,0))/4
        R_.append(P)
    R_.insert(0,R_[0]-dr*.001+(jt+dr*.085-R_[0])*.10); R_=np.array(R_); m_=72; PC['meia'+('E' if s_>0 else 'D')]=(R_.reshape(-1,3),[(j*m_+i,j*m_+(i+1)%m_,(j+1)*m_+(i+1)%m_,(j+1)*m_+i) for j in range(len(R_)-1) for i in range(m_)])
for l in(1,-1): PC.update({k+('E' if l>0 else 'D'):v for k,v in tenis(V,l,C).items()})
import pickle; pickle.dump((V,PC,J),open(OUT+'.pkl','wb'))
print({k:(len(v[0]),v[0].min(0).round(2).tolist(),v[0].max(0).round(2).tolist()) for k,v in PC.items() if 'cadarco' not in k})
