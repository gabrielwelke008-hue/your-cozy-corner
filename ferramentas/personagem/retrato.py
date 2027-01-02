import sys,os,time,pickle;sys.path.insert(0,'/home/user/your-cozy-corner/ferramentas/personagem')
from rosto import *; import foto as f, pele as p, cabelo as cb; from moletom import *; from scipy.spatial import cKDTree
OUT=sys.argv[1]; ES=float(os.environ.get('ES',1)); GIRA=float(os.environ.get('GIRA',0)); PAL=float(os.environ.get('PAL',-1)); VIS=sys.argv[2]; H=OUT[0]=='h'; PES=HOMEM if H else MULHER; t0=time.time(); V,PC,J=pickle.load(open(OUT+'.pkl','rb')); _,T,F,FT,G=obj(); f.limpa()
if not os.path.exists(OUT+'_cor.png'): p.pinta_rosto(V,OUT,PES['pele'],1536); p.pinta_olho(OUT+'_olho.png',PES['iris']); cb.textura(OUT+'_cab',*(((.022,.012,.008),(.05,.026,.016)) if H else ((.055,.022,.012),(.10,.045,.022))))
BF=[F[i] for i,g in enumerate(G) if g=='body']; n,M=pesos(); idx=np.unique(np.concatenate([np.array(q) for q in BF])); tr=cKDTree(V[idx])
def pw(P):
    d,k=tr.query(P,k=6); w=1/(d+.004)**2; w/=w.sum(1,keepdims=True); return (M[idx][k]*w[...,None]).sum(1)
G_={'LeftUpLeg':(-2,5,-6),'RightUpLeg':(2,-5,6),'LeftLeg':(2,0,0),'LeftFoot':(0,4,4.5),'RightFoot':(0,-4,-4.5),'Spine1':(1,0,0),'Head':(2,-3,0)}
def eixo(u,a): u=np.array(u,float); u/=np.linalg.norm(u); a=np.radians(a); K=np.array([[0,-u[2],u[1]],[u[2],0,-u[0]],[-u[1],u[0],0]]); return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
for h,sg in(('Left',1),('Right',-1)):
    p_=lambda k:J[h+k][0]; di=p_('HandMiddle1')-p_('Hand'); di/=np.linalg.norm(di); la=p_('HandIndex1')-p_('HandPinky1'); pal=np.cross(di,la)*sg; pal/=np.linalg.norm(pal); print(h,'palma',pal.round(2),'rumo',di.round(2))
    un=lambda v:np.array(v,float)/np.linalg.norm(v)
    def al(u,v): u,v=un(u),un(v); c=np.cross(u,v); return eixo(c,np.degrees(np.arctan2(np.linalg.norm(c),u@v))) if np.linalg.norm(c)>1e-6 else np.eye(3)
    ba=lambda d,m:(lambda d,m:np.stack([d,m,np.cross(d,m)],1))(un(d),un(np.array(m)-un(d)*(un(d)@np.array(m))))
    Wa=al(p_('ForeArm')-p_('Arm'),(sg*.27,-1,-.05)); Wf=al(p_('Hand')-p_('ForeArm'),(sg*.10,-1,.20)); Wh=ba((sg*.02,-1,.14),(-sg,0,-.25))@ba(di,pal).T; G_[h+'Arm']=Wa; G_[h+'ForeArm']=Wa.T@Wf; G_[h+'Hand']=Wf.T@Wh
    for d,a in(('Index',16),('Middle',20),('Ring',24),('Pinky',28)):
        for k in(1,2,3):
            q=f'{h}Hand{d}{k}'; nx=f'{h}Hand{d}{k+1}'; v=(J[nx][0]-J[q][0]) if nx in J else di; v=un(v); al_=al(v,di*.8+v*.2) if k==1 else np.eye(3); v=al_@v; ax=np.cross(v,-pal*PAL); G_[q]=eixo(ax,a*(.8 if k==1 else 1.1))@al_
    q=h+'HandThumb1'; v=un(J[h+'HandThumb2'][0]-J[q][0]); G_[q]=al(v,v*.45+di*.55+pal*.12)
    q=h+'HandThumb2'; G_[q]=eixo(np.cross(p_('HandThumb3')-p_('HandThumb2'),-pal*PAL),14) if q in J and h+'HandThumb3' in J else (0,0,0)
if H: G_.update({'LeftUpLeg':(0,4,-1.5),'RightUpLeg':(0,-4,1.5),'LeftFoot':(0,2,0),'RightFoot':(0,-2,0),'Head':(0,0,0)})
pose=lambda P,w=None: poe_pose(np.asarray(P),pw(P) if w is None else w,J,G_)
ih,i2=n.index('Head'),n.index('Spine2'); yn=J['Neck'][0][1]
def wc(P): w=np.zeros((len(P),len(n))); k=S(yn-.02,yn+.09,np.asarray(P)[:,1]); w[:,ih]=k; w[:,i2]=1-k; return w
so=lambda P:(lambda w:(w.__setitem__((slice(None),ih),1),w)[1])(np.zeros((len(P),len(n))))
Mv=M.copy(); z=Mv.sum(1)<.5; Mv[z]=pw(V[z]); Vp=pose(V,Mv)
hs=p.da_cabeca(); sh=set(hs); UV=p.uvr(T); pm=f.tinta('p',rug=.45,img=OUT+'_cor.png',rimg=OUT+'_rug.png',normal=OUT+'_n.png',forca=.5,sss=.12); corpo=f.tinta('c',PES['pele']['pele'],.47,sss=.12); ol=f.tinta('o',rug=.06,img=OUT+'_olho.png',verniz=1); pr=f.tinta('pr',(.012,.008,.008),.5)
f.malha('h',Vp,[F[i] for i in hs],[[UV[a] for a in FT[i]] for i in hs],pm,1)
fw=W('ForeArm'); ante=lambda a:(lambda h:fw[a]>.3 and (V[a]-J[h+'ForeArm'][0])@(J[h+'Hand'][0]-J[h+'ForeArm'][0])/np.sum((J[h+'Hand'][0]-J[h+'ForeArm'][0])**2)>.45)('Left' if V[a][0]>0 else 'Right')
wh=W('Hand'); pes_=W('Neck','Head'); Nb=cb.Corpo(V,BF).fora(V,0)[1]; Vb=V-Nb*(.009*S(J['Neck'][0][1]+.005,J['Neck'][0][1]-.03,V[:,1])*(abs(V[:,0])<.12))[:,None] if H else V; Vb=pose(Vb,Mv); f.malha('b',Vb,[F[i] for i,g in enumerate(G) if g=='body' and i not in sh and all(wh[a]>.12 or pes_[a]>.5 or ante(a) or (H and V[a][1]>J['Neck'][0][1]-.11 and V[a][2]>J['Neck'][0][2]-.1 and abs(V[a][0])<.11) for a in F[i])],None,corpo,1)
for l in 'lr':
    c=olhoC(V,l); r=np.linalg.norm(V[grupo(f'helper-{l}-eye')]-c,axis=1).mean(); a,b,u=esfera(c,r*.995); f.malha('o',pose(a,so(a)),b,u,ol)
    for cima in(1,0): a,b=cilios(V,l,cima,34 if cima else 18); f.malha('ci',pose(a,so(a)),b,None,pr)
    a,b=faixa(V,l); f.malha('fx',pose(a,so(a)),b,None,pr)
e=olhoC(V); pts,fs=[V],list(BF); k=len(V)
for q in('corpo','_tampa'): a,b=PC[q]; pts.append(a); fs+=[tuple(i+k for i in g) for g in b]; k+=len(a)
C=cb.Corpo(V,BF); CR=cb.Corpo(np.vstack(pts),fs); cm=f.tinta('cab',rug=.58 if H else .36,img=OUT+'_cab_cor.png',normal=OUT+'_cab_n.png',forca=.8,aniso=.6)
Cc=cb.Corpo(V,BF)
if H:
    B=cb.bone(V,e); teto=lambda p:B['rim'](np.arctan2(p[0],p[2]-e[2]+.078)); a,b,u=cb.touca(C,V,BF,e,.0012); kp=[i for i,q in enumerate(b) if not any(a[j][2]>e[2]-.066 and a[j][1]<e[1]+.022 for j in q)]; b=[b[i] for i in kp]; u=[u[i] for i in kp]; f.malha('touca',pose(a,so(a)),b,u,cm); a,b,u=cb.curto(Cc,V,BF,e,5200,6,.014,.008,teto); f.malha('cab',pose(a,so(a)),b,u,cm)
    bv=V[grupo('body')]
    for s_ in(1,-1):
        m=bv[(bv[:,0]*s_>.05)&(abs(bv[:,1]-e[1]+.032)<.008)&(bv[:,2]<e[2]-.045)&(bv[:,2]>e[2]-.12)]; q=m[(m[:,0]*s_).argmax()]; print('brinco',q); a,b,_u=esfera(q+[s_*.0015,0,.001],.0036,16,10); f.malha('brinco',pose(a,so(a)),b,None,f.tinta('bri',(.92,.94,.97),.05,verniz=1,brilho=1))
else:
    (a,b,u),(a2,b2,u2),an=cb.rabo(Cc,V,e)
    ie=n.index('Head'); f.malha('cab',pose(a,so(a)),b,u,cm); f.malha('cab2',pose(a2,so(a2)),b2,u2,cm)
    a,b=tubo(np.vstack([an,an[1:3]]),.0055,10,False); f.malha('elast',pose(a,so(a)),b,None,pr)
    B=cb.bone(V,e); a,b,u=cb.nuca(Cc,V,e,B['rim']); f.malha('nuca',pose(a,wc(a)),b,u,cm)
AZ=(.36,.53,.72); jea=f.pano('jea',(.60,.58,.55),.85,1300,.35,.1,.12); mol=f.pano('mol',AZ,.9,700,.25,.35); rib=f.pano('rib',tuple(x*.93 for x in AZ),.9,700,.2,.3); leg=f.pano('leg',(.60,.56,.52),.62,1500,.05,.12,.02); bra=f.tinta('bra',(.82,.81,.79),.55); sol=f.tinta('sol',(.86,.85,.82),.6); cad=f.pano('cad',(.88,.87,.85),.8); cin=f.pano('cin',(.42,.55,.70),.8); meia=f.pano('meia',(.86,.85,.82),.9,900,.2,.2); tec=f.pano('bo',(.78,.76,.71),.85); pre=f.tinta('bp',(.05,.05,.055),.8)
for k in('copa','aba','tira','botao'):
    a=np.asarray(B[k][0]); o=f.malha(k,pose(a,so(a)),B[k][1],None,pre if k=='tira' else tec); m=o.modifiers.new('e','SOLIDIFY'); m.thickness=.0035 if k=='aba' else .002; m.offset=0
    if k!='botao': s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1
pe={h:n.index(h+'Foot') for h in('Left','Right')}
for k,(a,b) in PC.items():
    if k[0]=='_': continue
    w=None
    if any(q in k for q in('sola','cabedal','cadarco','colarinho','lingua','faixa')): w=np.zeros((len(a),len(n))); w[:,pe['Left' if k[-1]=='E' else 'Right']]=1
    if k=='capuz' or 'cordao' in k or 'ponteira' in k: w=np.zeros((len(a),len(n))); w[:,i2]=1
    mt=jea if k in('jeans','punhoPL','punhoPR') or 'pesponto' in k else leg if k in('calca','cos') else rib if k in('barra','punhoD','punhoE') else sol if 'sola' in k else bra if 'cabedal' in k else cad if 'cadarco' in k or 'cordao' in k else meia if 'meia' in k else cin if 'faixa' in k or ('colar' in k and not H) else bra if 'colar' in k or 'lingua' in k else pre if 'ponteira' in k else mol
    o=f.malha(k,pose(a,w),b,None,mt)
    if k in('corpo','bolso','jeans','capuz','cabedalE','cabedalD','linguaE','linguaD'): m=o.modifiers.new('e','SOLIDIFY'); m.thickness=.0035 if k=='capuz' else .002; m.offset=1
    if k in('corpo','calca','jeans','capuz','bolso') or 'cabedal' in k: s=o.modifiers.new('s','SUBSURF'); s.levels=s.render_levels=1
print('montou',time.time()-t0); L=f.estudio(chao=min(v[0][:,1].min() for k,v in PC.items() if 'sola' in k))
for v in VIS.split(','):
    if v[0]=='z': # detalhes: zt = tênis, zr = rosto
        alvo=(.22 if H else .1,min(v_[0][:,1].min() for k_,v_ in PC.items() if 'sola' in k_)+.07,.06) if v[1]=='t' else (0,e[1]-.035,e[2]-.05); f.foto(f'{OUT}_{v}.jpg',alvo,1.5 if v[1]=='t' else 1.25,float(v[2:]),.05,640,560,110 if v[1]=='t' else 95,20,L); continue
    g=float(v.split('r')[0]); R_='r' in v; a=(0,e[1]-.16,e[2]-.06) if R_ else (0,(V[:,1].min()+V[:,1].max())/2+.0,.02); f.foto(f'{OUT}_{v}.jpg',a,2.3 if R_ else 5.0,g,.05,int((480 if R_ else 400)*ES),int((960 if R_ else 960)*ES),80 if R_ else 90,24,L)
print('fim',time.time()-t0)
