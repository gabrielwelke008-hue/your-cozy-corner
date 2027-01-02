# monta a pessoa vestida e fotografa de frente, lado e costas
import sys,os,time;sys.path.insert(0,'/home/user/your-cozy-corner/ferramentas/personagem')
from rosto import *; import foto as f, pele as p, cabelo as cb; from moletom import *; from scipy.spatial import cKDTree
OUT=sys.argv[1]; t0=time.time(); V0,T,F,FT,G=obj(); CORPO_F.pop('X/breast/female-young-averagemuscle-averageweight-averagecup-averagefirmness')
COR={'torso/torso-vshape':-.35,'torso/measure-shoulder-dist':-.5,'arms/l-upperarm-shoulder-muscle':-.6,'torso/torso-muscle-dorsi':-.6,'torso/torso-muscle-pectoral':-.3,'torso/measure-waist-circ':.75,'legs/measure-lowerleg-height':.5,'legs/measure-upperleg-height':.45,'arms/l-upperarm-muscle':-.5,'arms/l-lowerarm-muscle':-.3,'feet/l-foot-scale':.35}
V=esculpe(molda({**CORPO_M,**ROSTO_M,**COR})*.1,HOMEM['esc']); f.limpa(); BF=[F[i] for i,g in enumerate(G) if g=='body']; J=ossos(V); V0_=V; VL=sem_marca(V,BF,J); C=cb.Corpo(VL,BF); hip=J['Hips'][0][1]; PC={}; ci=hip+.008
PC.update(jogger(V,BF,C,ci)); print('calca',time.time()-t0); PC.update(moletom(VL,BF,C,hip+.03,1.,.020,.014,.11,.28,.030)); print('moletom',time.time()-t0)
def fora_barra(k,f): a,b=PC[k]; PC[k]=(C.fora(a,f)[0],b)
PC['barra']=(barra_limpa(PC['barra'][0],C,.024),PC['barra'][1])
D,G=PC['corpo']; yb=PC['barra'][0][:,1].max(); w=np.clip(1-(D[:,1]-yb+.01)/.05,0,1)*(abs(D[:,0])<.2); q=C.fora(D,.024)[0]; D=D+(q-D)*w[:,None]; PC['corpo']=(cai_reto(liso_no_peito(D,G,C,J),G,C,V,yb),G)
Co=Corpo(PC['corpo'][0],G)
for k in list(PC):
    if 'cordao' in k or 'ponteira' in k: PC[k]=(Co.fora(PC[k][0],.004)[0],PC[k][1])
PC['bolso']=bolso_limpo(PC['corpo'][0],J['Spine1'][0],PC['barra'][0][:,1].max()+.002)
for l in(1,-1): PC.update({k+('E' if l>0 else 'D'):v for k,v in tenis(V,l,C,.085,1.14).items()})
import pickle; pickle.dump((V,PC,J),open(OUT+'.pkl','wb'))
print({k:(len(v[0]),v[0].min(0).round(2).tolist(),v[0].max(0).round(2).tolist()) for k,v in PC.items() if 'cadarco' not in k})
