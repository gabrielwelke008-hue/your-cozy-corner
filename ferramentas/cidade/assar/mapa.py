# Transforma um pedaço real do mapa (OpenStreetMap + relevo) no traçado do jogo: ruas, faixas, quadras, lotes, relevo e mobília.
# Só o desenho das ruas, o relevo e a altura aproximada dos prédios vêm do mapa; nomes, fachadas e lojas são inventados.
# uso: python mapa.py pasta_dos_dados saida.bin [previa.png]   (veja baixa_mapa.py e recorte.py). Precisa de numpy, scipy, shapely 2, mapbox_earcut.
import json,sys,math,random,struct,numpy as np,shapely
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import unary_union,polygonize,substring
from shapely import STRtree,affinity
from scipy.ndimage import gaussian_filter,map_coordinates
import mapbox_earcut as earcut
from collections import defaultdict
import recorte as RC
BC=sys.argv[1]; J_=lambda n:json.load(open(f'{BC}/{n}.json'))['elements']; REL=np.load(f'{BC}/relevo.npy',allow_pickle=True).item(); R=random.Random(5)
ESC=RC.ESC; MEIO=1280.; LIM=1272.; K40=25   # K40: casas por metro nas malhas (int16)
CAIXA=box(-MEIO,-MEIO,MEIO,MEIO)
# ---------- o anel: Avenida Atlântica na praia, a avenida do rio na Barra Sul e a avenida do pé dos morros fechando a volta
MAR=3.; AVN=6.6; LAV=13.3; CALCADAO=9.; FAIXA=22.   # FAIXA: a praia é mais larga que na versão antiga
PRAIA_=[(660,-1078),(640,-1078),(535,-1085),(440,-1060),(350,-1020),(290,-975),(210,-895),(140,-800),(90,-720),(50,-640),(15,-555),(-25,-495),(-75,-410),(-128,-297),(-165,-210),(-192,-140),(-210,-60),(-232,30),(-255,110),(-270,220),(-270,310),(-260,430),(-240,520),(-195,700),(-165,780),(-150,830),(-75,925),(45,1020),(100,1060),(175,1092),(260,1120),(340,1148),(410,1164)]
RIO_=[(427,1182),(400,1199),(310,1199),(220,1201),(160,1196),(100,1165),(0,1110),(-110,1025),(-195,960),(-222,910),(-243,830),(-243,795),(-260,765),(-300,742),(-340,728),(-400,692),(-452,662)]
MORRO_=[(-500,652),(-570,664),(-618,672),(-655,625),(-760,455),(-900,250),(-1010,90),(-1095,-30),(-1128,-110),(-1112,-190),(-1078,-268),(-1050,-310),(-985,-360),(-930,-440),(-800,-522),(-737,-588),(-718,-680),(-714,-755),(-680,-797),(-580,-840),(-510,-900),(-380,-1030),(-340,-1110),(-305,-1190),(-245,-1226),(-150,-1240),(100,-1242),(400,-1242),(560,-1240),(612,-1230),(652,-1188),(676,-1125)]
_p=np.array(PRAIA_+RIO_+MORRO_,float); _t=np.array([0]*len(PRAIA_)+[1]*len(RIO_)+[2]*len(MORRO_))
for _ in range(3): _n=np.roll(_p,-1,0); _u=np.roll(_t,-1); _p=np.stack([_p*.75+_n*.25,_p*.25+_n*.75],1).reshape(-1,2); _t=np.stack([_t,_u],1).reshape(-1)
_o=LineString(np.vstack([_p,_p[:1]])); _n=int(_o.length/5); ORLA=np.array([_o.interpolate(i/_n,normalized=True).coords[0] for i in range(_n)]); from scipy.spatial import cKDTree
TIPO=_t[cKDTree(_p).query(ORLA)[1]]; _i=next(i for i in range(_n) if TIPO[i]==0 and TIPO[i-1]!=0); ORLA=np.roll(ORLA,-_i,0); TIPO=np.roll(TIPO,-_i); NPR=int((TIPO==0).sum()); ORLA=np.vstack([ORLA,ORLA[:1]])
OL=LineString(ORLA); DENTRO=Polygon(ORLA); CIDADE=DENTRO.buffer(LAV/2+CALCADAO); BEIRA=LineString(ORLA[:NPR]); RIO=LineString(ORLA[:-1][TIPO==1]); shapely.prepare(DENTRO); print('anel',round(OL.length),'praia',round(BEIRA.length))
_k=cKDTree(np.array([OL.interpolate(v).coords[0] for v in np.arange(0,OL.length,1.)])); _nk=_k.n; _tk=TIPO[np.minimum((np.arange(_nk)/OL.length*_n).astype(int),_n-1)]
PESOS=np.stack([gaussian_filter((_tk==k).astype(float),9,mode='wrap') for k in range(3)]); _r1=int(np.argmax(_tk==1)); LRIO=np.interp((np.arange(_nk)-_r1),[-1,0,120,420],[190,190,190,105])
def dorla(x,z,tudo=False):  # distância até a avenida do anel: positiva do lado de fora
    x=np.asarray(x,float);z=np.asarray(z,float); d,i=_k.query(np.stack([x.ravel(),z.ravel()],1)); d=np.where(shapely.contains_xy(DENTRO,x.ravel(),z.ravel()),-d,d).reshape(x.shape); return (d,i.reshape(x.shape)) if tudo else d
# ---------- relevo: 4 m por ponto perto; 40 m por ponto para os morros em volta
from scipy.ndimage import gaussian_filter1d
def real(x,z,borra):
    la,lo=RC.volta(x,z); n=REL['n']; u=((lo+180)/360*n-REL['x0'])*256-.5; v=((1-np.arcsinh(np.tan(np.radians(la)))/np.pi)/2*n-REL['y0'])*256-.5; return np.maximum(map_coordinates(borra,[v,u],order=1,mode='nearest'),0)*ESC
G=np.maximum(REL['alt'],0); G1=gaussian_filter(G,9); G2=gaussian_filter(G,11)
sm=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def fora(x,z,dem):
    d,i=dorla(x,z,True); b=d-FAIXA; pr=np.interp(b,[16.5-FAIXA,20-FAIXA,30-FAIXA,62,86,110],[AVN,AVN-.65,AVN-1.1,MAR,1.1,.3])
    L=LRIO[i]; ri=np.where(d<L-14,np.interp(d,[20.3,24,60],[AVN,.6,.2]),np.interp(d-L,[-14,0,40],[.2,MAR+1.1,MAR+1.7])); r=d-16; mo=AVN+7.6*np.clip(r/58,0,1)*sm(r/20)+38*(1-np.exp(-np.maximum(r-60,0)/120))
    serra=np.where(dem>5,MAR+(dem-5)*1.25,0); w=PESOS[:,i]; h=w[0]*np.maximum(pr,serra*sm((d-150)/90))+w[1]*np.maximum(ri,serra*sm((d-L)/60))+w[2]*np.maximum(mo,AVN+serra*sm((r-60)/140)); return d,h
NG=int(2*MEIO/4)+1; q=np.linspace(-MEIO,MEIO,NG); XX,ZZ=np.meshgrid(q,q); DEM=gaussian_filter(real(XX,ZZ,G1),5); DO,HF=fora(XX,ZZ,DEM); H=gaussian_filter(real(XX,ZZ,G2),6); H-=np.percentile(H[DO<0],2); H=np.where(DO<=0,AVN+.8*np.clip(H,0,60)*sm((-DO-14)/260),HF)
NSE=161; SER=3200.; qs=np.linspace(-SER,SER,NSE); XS,ZS=np.meshgrid(qs,qs); _,SERRA=fora(XS,ZS,gaussian_filter(real(XS,ZS,G1),.7)); print('relevo',H.min().round(1),H.max().round(1),'serra',SERRA.max().round(1))
def alt(x,z):
    u=np.clip((np.asarray(x)+MEIO)/4,0,NG-1.001);v=np.clip((np.asarray(z)+MEIO)/4,0,NG-1.001);i=u.astype(int);j=v.astype(int);a=u-i;b=v-j
    return (H[j,i]*(1-a)+H[j,i+1]*a)*(1-b)+(H[j+1,i]*(1-a)+H[j+1,i+1]*a)*b
# ---------- ruas
CL={'trunk':4,'primary':4,'secondary':3,'tertiary':2,'residential':1,'unclassified':1,'living_street':1,'primary_link':2,'secondary_link':2}
linhas=[];
for e,c_ in ((e,c_) for e in J_('ruas') for c_ in RC.corta(e['geometry'])):
    t=e.get('tags',{});h=t.get('highway')
    if h not in CL or t.get('tunnel'): continue
    l=LineString(c_).simplify(.3);
    if t.get('oneway')=='-1': l=l.reverse()
    l=l.intersection(DENTRO.buffer(.7))
    if l.intersection(OL.buffer(17)).length>44: l=l.difference(OL.buffer(17))   # rua que corre colada na avenida some
    for s in getattr(l,'geoms',[l]):
        if s.length>4: linhas.append((s,CL[h],t.get('oneway')in('yes','-1'),int(t.get('lanes','0') or 0),t.get('name') or ''))
_m=NPR+int((TIPO==1).sum())
for a,b,_nm in((0,NPR+1,'Avenida Atlântica'),(NPR,_m+1,'Avenida Normando Tedesco'),(_m,None,'Avenida Panorâmica')): linhas.append((LineString(ORLA[a:b]),4,False,4,_nm))
COST=[]
for i,l in enumerate(linhas):   # costura: a rua que acabou no corte continua na ponta mais próxima do outro lado
    for p,o in((l[0].coords[0],0),(l[0].coords[-1],1)):
        for zc,al in((RC.Y0+RC.DZ,42),(RC.Y2-(RC.Y1-RC.Y0)+RC.DZ,30)):
            if abs(p[1]-zc)<.6: COST.append((p,l,i,al))
for a in range(len(COST)):
    c=[(math.dist(COST[a][0],COST[b][0]),b) for b in range(len(COST)) if b!=a and COST[b][2]!=COST[a][2] and COST[a][1][1]>=2]
    if c and .05<min(c)[0]<COST[a][3]: b=min(c)[1]; linhas.append((LineString([COST[a][0],COST[b][0]]),max(COST[a][1][1],COST[b][1][1]) if COST[a][1][1]==COST[b][1][1] else min(COST[a][1][1],COST[b][1][1]),False,0,COST[a][1][4]))
# nó onde as ruas se cruzam, mesmo quando no mapa uma passa por cima da outra
cort=STRtree([l[0] for l in linhas]); pedac=[]
for i,(l,c,o,n,nm) in enumerate(linhas):
    cs=set()
    for j in cort.query(l):
        if j==i: continue
        x=l.intersection(linhas[j][0]); 
        for g in getattr(x,'geoms',[x]):
            if g.geom_type=='Point': cs.add(round(l.project(g),2))
    cs=sorted(c for c in cs if .3<c<l.length-.3); cs=[0]+cs+[l.length]
    for a,b in zip(cs,cs[1:]):
        if b-a>.2: pedac.append([substring(l,a,b),c,o,n,nm])
# junta pontas próximas num cruzamento só
pts=np.array([p for s in pedac for p in (s[0].coords[0],s[0].coords[-1])]); pai=list(range(len(pts)))
def raiz(i):
    while pai[i]!=i: pai[i]=pai[pai[i]]; i=pai[i]
    return i
def une(a,b): pai[raiz(a)]=raiz(b)
arv=STRtree([Point(p) for p in pts])
for i,p in enumerate(pts):
    for j in arv.query(Point(p).buffer(.6)): une(i,int(j))
grau=defaultdict(int)
for i in range(len(pts)): grau[raiz(i)]+=1
for k,s in enumerate(pedac):
    a,b=raiz(2*k),raiz(2*k+1)
    if a!=b and s[0].length<(17 if s[1]>=3 else 11) and grau[a]>2 and grau[b]>2: une(a,b)
ars=[]
nos={}
for k,(l,c,o,n,nm) in enumerate(pedac):
    a,b=raiz(2*k),raiz(2*k+1)
    if a==b: continue
    ars.append(dict(l=l,c=c,o=o,n=n,a=a,b=b,nm=nm))
# rua que só emenda (grau 2) vira uma só
mudou=True
while mudou:
    mudou=False; inc=defaultdict(list)
    for e in ars: inc[e['a']].append(e); inc[e['b']].append(e)
    for v,es in inc.items():
        if len(es)!=2 or es[0] is es[1]: continue
        e,f=es
        if e['o']!=f['o'] : continue
        if e['b']!=v and not e['o']: e['l']=e['l'].reverse();e['a'],e['b']=e['b'],e['a']
        if f['a']!=v and not f['o']: f['l']=f['l'].reverse();f['a'],f['b']=f['b'],f['a']
        if e['b']!=v: e,f=f,e
        if e['b']!=v or f['a']!=v or f['b']==e['a']: continue
        cs=list(e['l'].coords)+list(f['l'].coords)[1:]; ars=[x for x in ars if x is not e and x is not f]
        g=e if e['l'].length>f['l'].length else f; ars.append(dict(l=LineString(cs),c=max(e['c'],f['c']),o=e['o'],n=g['n'],a=e['a'],b=f['b'],nm=g['nm'] or e['nm'] or f['nm'])); mudou=True; break
# pontas soltas curtas somem
def pt_no(v): 
    q=[pts[i] for i in range(len(pts)) if raiz(i)==v]; return np.mean(q,0)
NO={v:pt_no(v) for v in {x for e in ars for x in (e['a'],e['b'])}}
borda=lambda p:max(abs(p[0]),abs(p[1]))>MEIO-2
for _ in range(3):
    g=defaultdict(int)
    for e in ars: g[e['a']]+=1; g[e['b']]+=1
    ars=[e for e in ars if not((g[e['a']]==1 and not borda(NO[e['a']]) or g[e['b']]==1 and not borda(NO[e['b']])) and e['l'].length<34)]
comp={}
def acha(v):
    while comp.setdefault(v,v)!=v: v=comp[v]
    return v
for e in ars: comp[acha(e['a'])]=acha(e['b'])
tam=defaultdict(float)
for e in ars: tam[acha(e['a'])]+=e['l'].length
top=max(tam,key=tam.get); ars=[e for e in ars if acha(e['a'])==top]
FX=3.15; VG=2.15
for i,e in enumerate(ars):
    n=e['n'];c=e['c']
    if e['o']: f=min(3,n) if n else {4:3,3:2,2:2,1:1}[c]; f=1 if c==1 else max(2 if c>=2 else 1,f); b=0; pk=(1,1) if c==1 else (0,1) if c==2 and f<3 else (0,0)
    else: f=b=2 if (n>=4 or c>=3) else 1; pk=(0,1) if f==1 else (0,0)
    e.update(i=i,f=f,vo=b,pk=pk,w=FX*(f+b)+VG*sum(pk)+.7)
    e['l']=e['l'].simplify(.25)
    # suaviza a curva
    if len(e['l'].coords)>2:
        cs=np.array(e['l'].coords)
        for _ in range(2): cs=np.vstack([cs[:1]]+[np.vstack([a*.75+b*.25,a*.25+b*.75]) for a,b in zip(cs,cs[1:])]+[cs[-1:]])
        e['l']=LineString(cs).simplify(.06)
def lado(l,d):   # desloca para a direita de quem anda (d>0)
    if abs(d)<1e-6: return l
    q=l.offset_curve(d)  # z cresce para baixo: o "esquerdo" do shapely vira o direito de quem anda
    if q.is_empty: return l
    if q.geom_type!='LineString': q=max(q.geoms,key=lambda g:g.length)
    if Point(q.coords[0]).distance(Point(l.coords[0]))>Point(q.coords[-1]).distance(Point(l.coords[0])): q=q.reverse()
    return q
# centro da pista e das faixas, contando a vaga de cada lado
for e in ars:
    w=e['w'];x=-w/2+.35+VG*e['pk'][0]; e['fx']=[]     # x: da esquerda para a direita de quem anda no sentido da rua
    for k in range(e['vo']): e['fx'].append((x+FX*(k+.5),-1))
    x+=FX*e['vo']
    for k in range(e['f']): e['fx'].append((x+FX*(k+.5),1))
asf=unary_union([e['l'].buffer(e['w']/2,cap_style='flat',join_style='round',quad_segs=6) for e in ars]+[Point(NO[v]).buffer(3.2) for v in NO if sum(1 for e in ars if v in(e['a'],e['b']))>1])
asf=asf.buffer(4.2,quad_segs=5).buffer(-4.2,quad_segs=5).buffer(-.2).buffer(.2).simplify(.04)
asf=MultiPolygon([Polygon(g.exterior,[h for h in g.interiors if Polygon(h).area>5]) for g in getattr(asf,'geoms',[asf])if g.area>200])
bor=asf.boundary
# ---------- recuo de cada rua no cruzamento
inc=defaultdict(list)
for e in ars: inc[e['a']].append(e);inc[e['b']].append(e)
for e in ars:
    L=e['l'].length;e['t']=[0,0]
    for k,v in enumerate((e['a'],e['b'])):
        ot=[f for f in inc[v] if f is not e]
        if not ot: continue
        U=unary_union([f['l'].buffer(f['w']/2,cap_style='flat') for f in ot]); t=0
        for s in np.arange(0,min(26,L*.45),.5):
            p=e['l'].interpolate(s if k==0 else L-s)
            if U.distance(p)<e['w']*.32: t=s
        e['t'][k]=min(t+.8,L*.42)
    if len(inc[e['a']])>2 or len(inc[e['b']])>2: pass
# ---------- faixas (caminhos dos carros)
FA=[]
def corta(l,a,b): return substring(l,a,max(a+.5,b))
for e in ars:
    e['fa']=[]
    for off,s in e['fx']:
        l=lado(e['l'],off); L=l.length; a,b=e['t']; far=len(inc[e['a']])>2;fbr=len(inc[e['b']])>2; q=corta(l,min(a+(3.9 if far else 0),L*.45),L-min(b+(3.9 if fbr else 0),L*.45))
        if s<0: q=q.reverse()
        fi=dict(l=q,e=e['i'],s=s,off=off*s,de=e['a'] if s>0 else e['b'],pa=e['b'] if s>0 else e['a'],c=e['c'],id=len(FA)); FA.append(fi); e['fa'].append(fi)
ang=lambda l,f:math.atan2(*(np.subtract(l.coords[-1],l.coords[-2]) if f else np.subtract(l.coords[1],l.coords[0])))
volta=lambda a:math.atan2(math.sin(a),math.cos(a))
sai=defaultdict(list)
for f in FA: sai[f['de']].append(f)
viva=set(range(len(FA))); tf=STRtree([f['l'] for f in FA])
for f in FA:
    if f['id'] not in viva: continue
    for j in tf.query(f['l'].buffer(2.4)):
        g=FA[int(j)]
        if g['id']==f['id'] or g['e']==f['e'] or g['id'] not in viva: continue
        if f['l'].buffer(2.2,cap_style='flat').intersection(g['l']).length>1.2: viva.discard((f if (f['c'],f['l'].length)<(g['c'],g['l'].length) else g)['id'])
        if f['id'] not in viva: break
def ligacoes():
    C=[]
    for f in FA:
        if f['id'] not in viva: continue
        ps=[]
        for g in sai[f['pa']]:
            if g['id'] not in viva or g['e']==f['e']: continue
            a=volta(ang(g['l'],0)-ang(f['l'],1))
            if abs(a)>2.45: continue
            ps.append((g,a))
        # de cada rua de saída, a faixa que combina com o lado da curva
        por=defaultdict(list)
        for g,a in ps: por[g['e'],g['s']].append((g,a))
        for (ei,s),L in por.items():
            a=L[0][1]; irm=sorted([x for x in FA if x['e']==f['e'] and x['s']==f['s'] and x['id'] in viva],key=lambda x:x['off']); L.sort(key=lambda x:x[0]['off'])
            pos=irm.index(f) # 0 = mais à esquerda
            if a<-.6 and pos!=len(irm)-1 and len(irm)>1: continue  # direita só da faixa da direita
            if a>.6 and pos!=0 and len(irm)>1: continue
            g=L[-1][0] if a<-.6 else L[0][0] if a>.6 else L[min(len(L)-1,round(pos*(len(L)-1)/max(1,len(irm)-1)) if len(irm)>1 else len(L)-1)][0]
            C.append((f,g,a))
            # na avenida da orla, em alguns cruzamentos, dá para trocar de faixa; sem isso a faixa de dentro ficava isolada
            if abs(a)<.5 and len(L)>1 and len(irm)>1 and f['pa']%2==0 and OL.distance(Point(f['l'].coords[-1]))<9 and OL.distance(Point(g['l'].coords[0]))<9:
                C+=[(f,h,a) for h,_ in L if h is not g]
    return C
while True:
    C=ligacoes(); tem=defaultdict(int);vem=defaultdict(int)
    for f,g,a in C: tem[f['id']]+=1;vem[g['id']]+=1
    mata=[i for i in viva if not tem[i] and not borda(NO[FA[i]['pa']]) or not vem[i] and not borda(NO[FA[i]['de']])]
    if not mata: break
    viva-=set(mata)
FV=[f for f in FA if f['id'] in viva]; 
for k,f in enumerate(FV): f['n']=k
def bez(p,a,q,b,n=9):
    d=math.dist(p,q)*.42; c1=(p[0]+math.sin(a)*d,p[1]+math.cos(a)*d); c2=(q[0]-math.sin(b)*d,q[1]-math.cos(b)*d); t=np.linspace(0,1,n)[:,None]
    return np.array(p)*(1-t)**3+3*np.array(c1)*t*(1-t)**2+3*np.array(c2)*t*t*(1-t)+np.array(q)*t**3
LG=[dict(de=f['n'],pa=g['n'],a=a,v=f['pa'],p=bez(f['l'].coords[-1],ang(f['l'],1),g['l'].coords[0],ang(g['l'],0))) for f,g,a in C]
for l in LG: l['L']=LineString(l['p'])
for l in LG: l['x']=[]
porv=defaultdict(list)
for i,l in enumerate(LG): porv[l['v']].append(i)
for v,I in porv.items():
    for a in I:
        for b in I:
            if a<b and LG[a]['de']!=LG[b]['de'] and LG[a]['L'].distance(LG[b]['L'])<2.7: LG[a]['x'].append(b);LG[b]['x'].append(a)
# sinal: cruzamento com rua grande. A fase é o sentido da via maior ou o outro
SIN={}; 
for v,es in inc.items():
    ent=[f for f in FV if f['pa']==v]; ruas={f['e'] for f in ent}
    if len(es)<3 or max(e['c'] for e in es)<2 or len(ruas)<2 or borda(NO[v]): continue
    big=max(ent,key=lambda f:(f['c'],f['l'].length)); a0=ang(big['l'],1); fase={}
    for f in ent: fase[f['n']]=0 if abs(math.sin(ang(f['l'],1)-a0))<.72 else 1
    if len(set(fase.values()))<2: continue
    SIN[v]=(len(SIN),fase)
for f in FV: f['sinal']=(SIN[f['pa']][0]*2+SIN[f['pa']][1][f['n']]) if f['pa'] in SIN else -1
# ---------- quadras e lotes
CALC={4:5.2,3:3.7,2:3.1,1:2.6}
pas=unary_union([e['l'].buffer(e['w']/2+CALC[e['c']],cap_style='flat',quad_segs=6) for e in ars]+[asf.buffer(2.3,quad_segs=4)]).buffer(1.5).buffer(-1.5)
mi=DENTRO.difference(pas).buffer(-.6).buffer(.6,join_style='mitre'); BL=[g.simplify(.12) for g in getattr(mi,'geoms',[mi]) if g.area>40]
classe=STRtree([e['l'] for e in ars]); naorla=lambda x,z:min(BEIRA.distance(Point(x,z)),RIO.distance(Point(x,z)))<24; dpraia=lambda x,z:BEIRA.distance(Point(x,z))
def rua_de(x,z): i=classe.nearest(Point(x,z)); return ars[int(i)]
pr=[]; 
for e,c_ in ((e,c_) for e in J_('pred') if len(e['geometry'])>3 for c_ in RC.corta(e['geometry'],True)):
    t=e.get('tags',{})
    if 'building' not in t or len(c_)<4: continue
    g=Polygon(c_); 
    if not g.is_valid: g=g.buffer(0)
    try: h=float(str(t.get('height','')).split()[0]) if t.get('height') else float(t['building:levels'])*3.05
    except Exception: h=0
    if h==0: h=6 if g.area<250 else 9
    if not g.is_empty: pr.append((g,h))
ap=STRtree([g for g,_ in pr])
def alto_real(g): 
    m=0
    for j in ap.query(g):
        if pr[j][0].intersection(g).area>g.area*.12: m=max(m,pr[j][1])
    return m
def ret(p,u,w,d): # frente em p..p+u*w ; dentro é à esquerda de u no plano (x,z), ver abaixo
    n=(-u[1],u[0]); return Polygon([p,(p[0]+u[0]*w,p[1]+u[1]*w),(p[0]+u[0]*w+n[0]*d,p[1]+u[1]*w+n[1]*d),(p[0]+n[0]*d,p[1]+n[1]*d)])
MARCOS=[('Yachthouse',(-120,985),76,1),('Yachthouse',(-95,1010),76,1),('One Tower',(105,1075),74,2),('Epic Tower',(20,1010),54,3),('Infinity Coast',(330,-1000),62,4),('Boreal Tower',(185,-930),64,5),('Millennium Palace',(-285,330),46,6),('Sky Tower',(480,-1100),40,7)]
TR=STRtree([]);LOTES=[];OC=[];MURO=[];ESP=[]
# lugares especiais primeiro: o morro, a praça e o posto. Procura o retângulo que cabe com a frente numa rua
def procura(B,w,d,ok,nota,passo=4):
    best=None
    for b in B:
        if b.area<w*d*.98: continue
        cs=list(shapely.geometry.polygon.orient(b,1).exterior.simplify(.5).coords)
        for a,c in zip(cs,cs[1:]):
            L=math.dist(a,c)
            if L<min(w*.45,20): continue
            u=((c[0]-a[0])/L,(c[1]-a[1])/L)
            for s in np.arange(-w*.3,L-w*.6,passo):
                p=(a[0]+u[0]*s-u[1]*.02,a[1]+u[1]*s+u[0]*.02); r=ret(p,u,w,d)
                if max(map(lambda q:max(abs(q[0]),abs(q[1])),r.exterior.coords))>LIM-6: continue
                if r.difference(b).area>w*d*.004 or any(r.intersects(o) for o in OC): continue
                if not ok(p,u): continue
                n=nota(p,u); 
                if best is None or n>best[0]: best=(n,p,u,r,b)
    return best
def achata(r,y,borda=26):
    global H
    dd=shapely.distance(shapely.points(XX.ravel(),ZZ.ravel()),r).reshape(XX.shape); k=np.clip(1-dd/borda,0,1);k=k*k*(3-2*k); H=H*(1-k)+y*k
def especial(nome,w,d,ok,nota,h=None,onde=None):
    b=procura(onde or BL,w,d,ok,nota)
    if not b: print('nao coube',nome); return
    n,p,u,r,_=b; y=float(alt(p[0]+u[0]*w/2,p[1]+u[1]*w/2))
    achata(ret((p[0]+u[1]*7,p[1]-u[0]*7),u,w,(8 if nome=='favela' else d+7)),y); OC.append(r.buffer(-.05)); ESP.append(dict(n=nome,x=p[0],z=p[1],u=u,w=w,d=d,r=r)); print(nome,[round(v) for v in p],'nota',round(n,2))
def sobe(p,u): n=(-u[1],u[0]); f=lambda s,t:float(alt(p[0]+u[0]*s+n[0]*t,p[1]+u[1]*s+n[1]*t)); return -abs(np.mean([f(s,54) for s in(10,38,66)])-np.mean([f(s,0) for s in(10,38,66)])-7)
longe_de=lambda n,p,m:-1e3*sum(1 for e in ESP if e['n']==n and math.dist((e['x'],e['z']),p)<m)
_enc=OL.buffer(84).difference(DENTRO.buffer(15.75)).intersection(CAIXA)
for c in((-735,-640),(60,-1250),(-840,340)): especial('favela',76.8,55.5,lambda p,u:OL.distance(Point(p))<17.5 and OL.distance(Point(p[0]+u[0]*76.8,p[1]+u[1]*76.8))<17.5+6,lambda p,u:-math.dist(p,c)/50-OL.distance(Point(p[0]+u[0]*38,p[1]+u[1]*38)),onde=[g for g in [_enc.intersection(Point(c).buffer(150)).simplify(.4)] for g in getattr(g,'geoms',[g])])
for cx,cz in((-330,-250),(-430,330),(120,-1100),(-560,-450)): especial('praca',38,40,lambda p,u:math.dist(p,(cx,cz))<330,lambda p,u:-math.dist(p,(cx,cz))/100+rua_de(p[0]+u[0]*19,p[1]+u[1]*19)['c'])
for cx,cz in((-330,-60),(-560,560),(-150,-700),(300,-1130),(-60,1040)): especial('posto',32,34,lambda p,u:rua_de(p[0]+u[0]*16,p[1]+u[1]*16)['c'] in(3,4),lambda p,u:-math.dist(p,(cx+60,cz-20))/100+longe_de('posto',p,250))
TR=STRtree(OC); LG_T={'arranha':(17,25),'sobrado':(6.5,11),'casa':(9,12.5),'predio':(17,21),'comercial':(10,15),'galpao':(12,15),'terreno':(9,13),'torre':(16,24)}
MD={'arranha':17,'sobrado':9,'casa':14,'predio':14,'comercial':10,'galpao':10,'terreno':8,'torre':12}
def anda(ring,s): 
    p=ring.interpolate(s); return (p.x,p.y)
for bi,b in enumerate(BL):
    if b.area<150: continue
    b=shapely.geometry.polygon.orient(b,1)
    b2=b.buffer(.22); GOC=OC; OC=[o for o in GOC if o.intersects(b)]; OC0=len(OC); TR=STRtree(OC)   # só interessa o que está na mesma quadra
    for rg in [b.exterior,*b.interiors]:
        cs=np.array(rg.coords); runs=[];cur=[cs[0]]
        dv=[math.atan2(*(cs[i+1]-cs[i])) for i in range(len(cs)-1)]
        quina=[abs(volta(dv[i]-dv[i-1]))>.42 for i in range(len(dv))]; k0=next((i for i,q in enumerate(quina) if q),0); n=len(dv)
        for m in range(n):
            i=(k0+m)%n
            if m and quina[i]: runs.append(cur);cur=[cs[i]]
            cur.append(cs[i+1])
        runs.append(cur)
        for run in runs:
            l=LineString(run); L=l.length; s=0; sol=[]
            if all(max(abs(q[0]),abs(q[1]))>MEIO-.4 for q in run): continue
            if L<1.5: MURO.append(run) if L>.6 else None; continue
            while s<L-.2:
                pm=l.interpolate(min(L,s+7)); rr=rua_de(pm.x,pm.y); c=rr['c']; a0=l.interpolate(max(0,min(L,s+7)-.5));a1=l.interpolate(min(L,min(L,s+7)+.5)); u=np.array([a1.x-a0.x,a1.y-a0.y]);u/=np.hypot(*u)+1e-9
                hr=alto_real(Point(pm.x-u[1]*8,pm.y+u[0]*8).buffer(5)); x=R.random()
                if hr>=24: tp='torre' if c==4 and x<.72 or c==3 and x<.4 or x<.1 else 'predio'
                elif hr>=11: tp='comercial' if c>=2 and x<.55 else 'sobrado' if x<.7 else 'predio'
                else: tp=('sobrado' if x<.52 else 'galpao' if x<.72 else 'comercial' if x<.9 else 'terreno') if c>=2 else ('casa' if x<.52 else 'sobrado' if x<.88 else 'galpao' if x<.93 else 'terreno')
                orla=naorla(pm.x,pm.y); db=dpraia(pm.x,pm.y); y=R.random()   # quanto mais perto da praia, mais alto
                if db<30: tp='arranha' if y<.74 else 'predio' if y<.86 else 'comercial'
                elif db<150: tp='arranha' if y<(.62 if c>=3 else .5) else 'predio' if y<.74 else 'comercial' if y<.9 or c>=2 else 'sobrado'
                elif db<330: tp='arranha' if y<.2 else 'predio' if y<.55 else 'comercial' if y<(.85 if c>=2 else .66) else 'sobrado'
                elif orla: tp='arranha' if y<.5 else 'predio' if y<.7 else 'comercial'
                elif c>=3 and tp in('torre','galpao'): tp='predio'
                feito=False
                for tt in dict.fromkeys([tp,'predio' if tp=='arranha' else 'sobrado','comercial' if tp in('torre','predio','arranha') else 'sobrado','sobrado']):
                    w0=R.uniform(*LG_T[tt]); rest=L-s
                    ws=[w0]
                    if rest-w0<6.5: ws=[rest] if LG_T[tt][0]*.85<=rest<=LG_T[tt][1]*1.35 else [rest/2,rest] if rest/2>=LG_T[tt][0]*.85 else [w0,LG_T[tt][0]]
                    ws.append(LG_T[tt][0])
                    for w in ws:
                        if w>rest+.01: continue
                        p,q=anda(l,s),anda(l,s+w); W=math.dist(p,q)
                        if W<w*.93: continue
                        u=((q[0]-p[0])/W,(q[1]-p[1])/W); des=max([0]+[ (c2[0]-p[0])*-u[1]+(c2[1]-p[1])*u[0] for c2 in run if s<l.project(Point(c2))<s+w])
                        if des>1.2: continue
                        p=(p[0]-u[1]*des,p[1]+u[0]*des)
                        for d in (26,22,18.5,16,14,12,10.5,9):
                            if d<MD[tt]: break
                            r=ret(p,u,W,d)
                            if r.difference(b2).area>.5: continue
                            if any(OC[j].intersection(r).area>.35 for j in (range(len(OC)) if len(OC)<4 else TR.query(r))): continue
                            hr2=alto_real(r) if tt in('predio','torre','comercial') else 0
                            an=0
                            if tt=='predio': an=R.randint(7,14) if db<330 else int(max(4,min(16,hr2/3.05*.9))) if hr2>9 else R.randint(3,7)
                            if tt=='arranha': an=int(max(min(52,alto_real(r)/3.05*.9),(R.triangular(17,46,27) if db<30 else R.triangular(13,40,22) if db<150 else R.randint(12,24))))
                            if tt=='torre': an=int(max(6,min(24,hr2/3.3*.95)))
                            if tt=='comercial': an=int(max(1,min(6,hr2/3.4)))
                            if tt=='torre' and an<6: continue
                            OC.append(r.buffer(-.04)); TR=STRtree(OC); LOTES.append(dict(tp=tt,p=p,u=u,w=W,d=d,an=an,r=r,c=c)); sol.append((s,s+w)); s+=w; feito=True; break
                        if feito: break
                    if feito: break
                if not feito: s+=1.
            # o que sobrou de frente: muro
            pos=0
            for a,z in sol+[(L,L)]:
                if a-pos>.25:
                    m=substring(l,pos,a); n=max(1,int(m.length/2.5)); vai=[]
                    for k in range(n):
                        t=substring(l,pos+(a-pos)*k/n,pos+(a-pos)*(k+1)/n); c2=t.interpolate(.5,normalized=True)
                        if min([OC[j].distance(c2) for j in TR.query(c2.buffer(.6))] or [9])<.35: 
                            if vai: MURO.append(vai);vai=[]
                            continue
                        vai=vai+list(t.coords)[1:] if vai else list(t.coords)
                    if vai: MURO.append(vai)
                pos=max(pos,z)
    # miolo da quadra: torres de condomínio onde sobrou espaço
    livre=b.buffer(-3); 
    if OC: livre=livre.difference(unary_union([o.buffer(3) for o in OC]))
    if livre.area>330:
        cs=np.array(b.minimum_rotated_rectangle.exterior.coords); e=max(range(4),key=lambda i:math.dist(cs[i],cs[i+1])); u=cs[e+1]-cs[e]; u=u/np.hypot(*u); n=np.array([-u[1],u[0]]); c0=np.array(b.centroid.coords[0]); R0=math.hypot(b.bounds[2]-b.bounds[0],b.bounds[3]-b.bounds[1])/2
        for g in getattr(livre,'geoms',[livre]):
            if g.area<330: continue
            for i in np.arange(-R0,R0,6):
                for k in np.arange(-R0,R0,6):
                    p=c0+u*i+n*k; r=ret(p,u,18,18)
                    if not g.contains(r): continue
                    g=g.difference(r.buffer(9,join_style='mitre')); OC.append(r); LOTES.append(dict(tp='arranha' if dpraia(*p)<420 else 'predio',p=tuple(p),u=tuple(u),w=18.,d=18.,an=int(R.randint(14,34) if dpraia(*p)<420 else R.randint(5,11)),r=r,c=0,miolo=1))
    OC=GOC+OC[OC0:]
for nm,q,an,k in MARCOS:   # os prédios famosos entram no lote grande mais perto do lugar de verdade
    c=[l for l in LOTES if not l.get('m') and l['w']>=16 and l['d']>=17]; l=min(c,key=lambda l:math.dist((l['p'][0]+l['u'][0]*l['w']/2,l['p'][1]+l['u'][1]*l['w']/2),q)); l.update(tp='arranha',an=an,m=k); print(nm,[round(v) for v in l['p']],round(l['w']),round(l['d']))
# mais postos no miolo da cidade. Entram depois dos lotes: tiram os prédios que estavam no lugar e o resto da cidade fica igual
def troca_posto(cx,cz,w=32,d=34):
    best=None; at=STRtree([l['r'] for l in LOTES]); fixo=[e['r'] for e in ESP]
    for b in BL:
        if b.area<w*d*1.5 or b.distance(Point(cx,cz))>150: continue
        cs=list(shapely.geometry.polygon.orient(b,1).exterior.simplify(.5).coords)
        for a,c in zip(cs,cs[1:]):
            L=math.dist(a,c)
            if L<w: continue
            u=((c[0]-a[0])/L,(c[1]-a[1])/L)
            for q in np.arange(0,L-w+.01,2.):
                p=(a[0]+u[0]*q-u[1]*.02,a[1]+u[1]*q+u[0]*.02); r=ret(p,u,w,d); m=(p[0]+u[0]*w/2,p[1]+u[1]*w/2); dc=math.dist(m,(cx,cz))
                if dc>150 or r.difference(b).area>w*d*.004 or any(r.intersects(o) for o in fixo) or rua_de(*m)['c']<2: continue
                if min(math.dist(m,(e['x'],e['z'])) for e in ESP if e['n']=='posto')<190: continue
                sai=[LOTES[i] for i in at.query(r) if LOTES[i]['r'].intersection(r).area>.4]
                if any(l.get('m') or l['tp'] in('arranha','torre') for l in sai): continue
                h=alt(p[0]+u[0]*np.linspace(0,w,5),p[1]+u[1]*np.linspace(0,w,5)); perde=unary_union([l['r'] for l in sai]).area-r.area*.9 if sai else 0
                n=-dc/60-perde/160-(h.max()-h.min())*.6+rua_de(*m)['c']*.5
                if best is None or n>best[0]: best=(n,p,u,r,sai)
    if not best: print('posto nao coube',cx,cz); return
    n,p,u,r,sai=best; y=float(alt(p[0]+u[0]*w/2,p[1]+u[1]*w/2)); achata(ret((p[0]+u[1]*7,p[1]-u[0]*7),u,w,d+7),y)
    for l in sai: LOTES.remove(l); OC[:]=[o for o in OC if not o.equals(l['r'].buffer(-.04)) and not o.equals(l['r'])]
    OC.append(r.buffer(-.05)); ESP.append(dict(n='posto',x=p[0],z=p[1],u=u,w=w,d=d,r=r)); rb=r.buffer(.35); mu=[]
    for m in MURO:
        g=LineString(m).difference(rb); mu+=[list(k.coords) for k in getattr(g,'geoms',[g]) if k.length>.6]
    # fecha com muro a frente dos lotes que saíram e não viraram posto
    for l in sai:
        f=LineString([l['p'],(l['p'][0]+l['u'][0]*l['w'],l['p'][1]+l['u'][1]*l['w'])]).difference(rb); mu+=[list(k.segmentize(2.5).coords) for k in getattr(f,'geoms',[f]) if k.length>.6]
    MURO[:]=mu; print('posto novo',[round(v) for v in p],'saem',len(sai),'nota',round(n,2))
for c in((-430,-330),(-640,-120),(-520,140),(-330,130),(-760,300),(-330,560),(-190,760),(-270,-520),(20,-960)): troca_posto(*c)
OCU=unary_union([o.buffer(.05) for o in OC]); ASF6=asf.buffer(6.5); shapely.prepare(ASF6); shapely.prepare(OCU)
for l in LOTES:
    p,u=l['p'],l['u']; t=np.linspace(0,l['w'],7); l['y']=float(alt(p[0]+u[0]*t,p[1]+u[1]*t).max()); n=(-u[1],u[0]); a,bb=np.meshgrid(np.linspace(0,l['w'],5),np.linspace(0,l['d'],5)); h=alt(p[0]+u[0]*a+n[0]*bb,p[1]+u[1]*a+n[1]*bb); l['mn']=float(h.min());l['mx']=float(h.max())
    fora=lambda s,o:ASF6.intersects(Point(p[0]+u[0]*s+n[0]*l['d']/2+u[0]*o,p[1]+u[1]*s+n[1]*l['d']/2+u[1]*o)) and not OCU.contains(Point(p[0]+u[0]*(s+o*2)+n[0]*l['d']/2,p[1]+u[1]*(s+o*2)+n[1]*l['d']/2))
    l['canto']=(1 if fora(0,-1) else 0)|(2 if fora(l['w'],1) else 0)
_as=asf.buffer(-1.5); shapely.prepare(_as); MURO=[m for m in MURO if not _as.intersects(LineString(m))]
# ---------- chão em malha: corta tudo numa grade para acompanhar o relevo
def malha(pol,passo,tile=150):
    out=defaultdict(lambda:[{}, [], []]); shapely.prepare(pol); x0,z0,x1,z1=pol.bounds; g=[box(x,z,x+passo,z+passo) for x in np.arange(-MEIO+passo*math.floor((x0+MEIO)/passo),x1,passo) for z in np.arange(-MEIO+passo*math.floor((z0+MEIO)/passo),z1,passo)]; g=np.array(g); m=shapely.intersects(pol,g); g=g[m]; de=shapely.contains_properly(pol,g); it=np.where(de,g,None)
    f=np.where(~de)[0]; C=shapely.centroid(g[f]); cx=shapely.get_x(C); cz=shapely.get_y(C)
    def parte(p,k,b):   # corta o polígono ao meio até ficar pequeno; cada quadradinho só conversa com o pedaço dele
        if not len(k): return
        x0,z0,x1,z1=b; q=p.intersection(box(x0-passo,z0-passo,x1+passo,z1+passo))
        if len(k)<=40 or max(x1-x0,z1-z0)<=passo*2: it[f[k]]=shapely.intersection(q,g[f[k]]); return
        if x1-x0>=z1-z0: m=(x0+x1)/2; l=cx[k]<m; parte(q,k[l],(x0,z0,m,z1)); parte(q,k[~l],(m,z0,x1,z1))
        else: m=(z0+z1)/2; l=cz[k]<m; parte(q,k[l],(x0,z0,x1,m)); parte(q,k[~l],(x0,m,x1,z1))
    parte(pol,np.arange(len(f)),(x0,z0,x1,z1))
    for q,o in zip(it,g):
        c=o.centroid; T=out[(int((c.x+MEIO)//tile),int((c.y+MEIO)//tile))]
        for r in getattr(q,'geoms',[q]):
            if r.geom_type!='Polygon' or r.area<.004: continue
            an=[np.array(r.exterior.coords)[:-1]]+[np.array(h.coords)[:-1] for h in r.interiors]; v=np.vstack(an); tri=earcut.triangulate_float64(v,np.cumsum([len(a) for a in an]))
            ix=[]
            for p in v:
                k=(round(p[0]*K40),round(p[1]*K40))
                if k not in T[0]: T[0][k]=len(T[1]);T[1].append(k)
                ix.append(T[0][k])
            for t in tri.reshape(-1,3):
                a,b,c3=(v[i] for i in t); s=(b[0]-a[0])*(c3[1]-a[1])-(b[1]-a[1])*(c3[0]-a[0])
                T[2]+= [ix[t[0]],ix[t[2]],ix[t[1]]] if s>0 else [ix[i] for i in t]   # de cima, y para cima
    return out
_l=max((BEIRA.buffer(v,single_sided=True) for v in(102.+FAIXA,-102.-FAIXA)),key=lambda g:g.difference(DENTRO).area)
AREIA=_l.buffer(0).difference(CIDADE).intersection(CAIXA)
grande=unary_union([e['l'].buffer(e['w']/2+9,cap_style='flat') for e in ars if e['c']>=3])
calc=CIDADE.difference(asf).difference(unary_union(BL)); calcP=calc.intersection(grande);calcC=calc.difference(grande); miolo=unary_union(BL).difference(OCU)
MA={}
for n,pol,ps in (('asfalto',asf,3),('paulista',calcP,3),('calcada',calcC,3),('grama',miolo,6),('areia',AREIA,5)): MA[n]=malha(pol,ps); print(n,round(pol.area),'m2',sum(len(t[2])//3 for t in MA[n].values()),'triangulos')
# distância até a guia (positiva na rua), 1 m por ponto
NS=int(2*MEIO)+1; s=np.linspace(-MEIO,MEIO,NS); SX,SZ=np.meshgrid(s,s); seg=[]
for g in getattr(bor,'geoms',[bor]):
    cs=list(g.coords); seg+=[LineString([a,b]) for a,b in zip(cs,cs[1:]) if not(max(abs(a[0]),abs(b[0]))>MEIO-.05 and abs(a[0]-b[0])<.01 or max(abs(a[1]),abs(b[1]))>MEIO-.05 and abs(a[1]-b[1])<.01)]
pp=shapely.points(SX.ravel(),SZ.ravel()); ts=STRtree(seg); d=np.full(len(pp),7.); (ia,_),dd=ts.query_nearest(pp,max_distance=7,return_distance=True,all_matches=False); d[ia]=dd; shapely.prepare(asf); den=shapely.contains(asf,pp); SD=np.where(den,d,-d).reshape(NS,NS)
GUIA=[]
for g in getattr(bor,'geoms',[bor]):
    l=g.segmentize(2.4); cs=list(l.coords); cur=[]
    for a in cs:
        if max(abs(a[0]),abs(a[1]))>MEIO-.03:
            if len(cur)>1: GUIA.append(cur)
            cur=[]
        else: cur.append(a)
    if len(cur)>1: GUIA.append(cur)
# ---------- pintura: [ax,az,bx,bz,largura,cor]
PT=[]
def tr(l,a,b,w,c):
    if b-a<.3: return
    q=substring(l,a,b).segmentize(1.3).simplify(.01) if False else substring(l,a,b); cs=list(q.coords)
    for p,r in zip(cs,cs[1:]): 
        if math.dist(p,r)>.05: PT.append((*p,*r,w,c))
LOMB=[]
for e in ars:
    l=e['l'];L=l.length;j=[len(inc[e['a']])>2,len(inc[e['b']])>2]; a=e['t'][0]+(5 if j[0] else 0);b=L-e['t'][1]-(5 if j[1] else 0)
    if b-a>4:
        fx=e['fx']
        for (o1,s1),(o2,s2) in zip(fx,fx[1:]):
            m=lado(l,(o1+o2)/2); k=m.length/L
            if s1!=s2:
                if e['f']>1:
                    for q2 in(-.13,.13): tr(lado(l,(o1+o2)/2+q2),a*k,b*k,.11,1)
                else:
                    for s in np.arange(a+1,b-2,5): tr(m,s*k,(s+2)*k,.11,1)
            else:
                for s in np.arange(a+1,b-2,6): tr(m,s*k,(s+2.4)*k,.11,0)
    for k,v in enumerate((e['a'],e['b'])):
        if not j[k]: continue
        s=e['t'][k]+1.9
        if L<s+4: continue
        for o in np.arange(-e['w']/2+.55,e['w']/2-.4,.95):
            m=lado(l,o);q=m.length/L; tr(m,*( (s-1.45,s+1.45) if k==0 else (m.length-s-1.45,m.length-s+1.45)),.46,0)
        ent=[o for o,sg in e['fx'] if sg==(1 if k else -1)]
        if ent and e['c']>=1:
            sp=l.interpolate(L-s-2.3 if k else s+2.3);s2=l.interpolate(L-s-2.2 if k else s+2.2); an=math.atan2(s2.x-sp.x,s2.y-sp.y) if k==0 else math.atan2(s2.x-sp.x,s2.y-sp.y)
            if k==0: an=an # direção da rua ao se aproximar do cruzamento
            dx,dz=(s2.x-sp.x),(s2.y-sp.y);n=math.hypot(dx,dz)+1e-9;dx/=n;dz/=n
            if k==0: dx,dz=dx*1,dz*1
            # direita de quem anda no sentido da rua
            f=1 if k else -1; tx,tz=dx*f*(1 if k else -1)*(1),dz
            t2=l.interpolate(min(L,(L-s-2.3 if k else s+2.3)+.5));t1=l.interpolate(max(0,(L-s-2.3 if k else s+2.3)-.5)); dx,dz=t2.x-t1.x,t2.y-t1.y;n=math.hypot(dx,dz);rx,rz=-dz/n,dx/n
            o0,o1=min(ent)-1.45,max(ent)+1.45; PT.append((sp.x+rx*o0,sp.y+rz*o0,sp.x+rx*o1,sp.y+rz*o1,.38,0))
    if e['c']==1 and b-a>55 and R.random()<.6:
        s=(a+b)/2+R.uniform(-8,8); p0=l.interpolate(s-.5);p1=l.interpolate(s+.5);n=math.dist(p0.coords[0],p1.coords[0]); LOMB.append((l.interpolate(s).x,l.interpolate(s).y,(p1.x-p0.x)/n,(p1.y-p0.y)/n,e['w']/2))
        for i,o in enumerate(np.arange(-e['w']/2+.7,e['w']/2-.5,.5)): 
            m=lado(l,o);q=m.length/L; tr(m,s*q-1.6,s*q+1.6,.3,1 if i%2 else 2)
# ---------- mobília da rua: [tipo, x, z, ângulo, extra]
MB=defaultdict(list); fino=[]
asfB=asf.buffer(.32); shapely.prepare(asfB); BLu=unary_union(BL).buffer(-.3); shapely.prepare(BLu)
livre=lambda x,z,d:all(math.hypot(x-a,z-b)>d for a,b in fino)
def ok(x,z): return max(abs(x),abs(z))<MEIO-3 and not asfB.contains(Point(x,z)) and not BLu.contains(Point(x,z)) and not any(o['r'].distance(Point(x,z))<.4 for o in ESP if o['n']!='praca')
def pos(l,s): 
    p=l.interpolate(s);a=l.interpolate(max(0,s-.4));b=l.interpolate(min(l.length,s+.4)); return p.x,p.y,math.atan2(b.x-a.x,b.y-a.y)
postes=[]
for v,(k,fase) in SIN.items():
    ent={}
    for f in FV:
        if f['pa']==v: ent.setdefault((f['e'],f['s']),[]).append(f)
    for (ei,s),fs in ent.items():
        e=ars[ei]; l=e['l'] if s>0 else e['l'].reverse(); L=l.length; t=e['t'][1 if s>0 else 0]; m=lado(l,e['w']/2+.55); x,z,a=pos(m,max(1,m.length-t-3.9)); MB['sinal'].append((x,z,a,SIN[v][0]*2+fase[fs[0]['n']],round(min(6.5,e['w']*.5),1))); fino.append((x,z))
for e in ars:
    l=e['l'];L=l.length;c=e['c']; ant=None
    for sd in (1,-1):
        m=lado(l,sd*(e['w']/2+.62)); ML=m.length; a=e['t'][0]+5.5;b=ML-e['t'][1]-5.5
        if b-a<3: continue
        if sd==(1 if e['i']%2 else -1):
            s=a+R.uniform(0,4);ant=-1
            while s<b:
                x,z,g=pos(m,s)
                if ok(x,z) and livre(x,z,1.6): postes.append((x,z,g+(math.pi/2 if sd>0 else -math.pi/2),ant)); fino.append((x,z)); ant=len(postes)-1
                else: 
                    s+=2; continue
                s+=R.uniform(24,30)
        s=a+R.uniform(0,6); dens=.95 if c>=3 else .62; 
        while s<b:
            x,z,g=pos(lado(l,sd*(e['w']/2+.95)),s) if False else pos(m,s)
            if R.random()<dens and ok(x,z) and livre(x,z,2.7):
                T='coqueiro' if naorla(x,z) or (c==4 or dpraia(x,z)<120) and R.random()<.7 else R.choice(['tipuana','sibipiruna','sibipiruna','oiti'] if c>=3 else ['oiti','sibipiruna','tipuana','figueira']); MB['arvore'].append((x,z,R.random()*6.28,T,round(R.uniform(.68,.98),2))); fino.append((x,z))
            s+=R.uniform(9,15)
        if c>=2:
            s=a+R.uniform(3,20)
            while s<b:
                x,z,g=pos(m,s); q=R.random()
                if ok(x,z) and livre(x,z,1.3): MB['lixeira' if q<.6 else 'orelhao' if q<.75 else 'saco'].append((x,z,g+(math.pi/2 if sd>0 else -math.pi/2))); fino.append((x,z))
                s+=R.uniform(16,30)
        elif R.random()<.6:
            x,z,g=pos(m,R.uniform(a,b)); 
            if ok(x,z) and livre(x,z,1.2): MB['saco'].append((x,z,g)); fino.append((x,z))
        if sd==1 and c>=3 and b-a>60:
            m2=lado(l,e['w']/2+1.15);s=(a+b)/2;x,z,g=pos(m2,s)
            if ok(x,z) and livre(x,z,3): MB['ponto'].append((x,z,g+math.pi/2)); fino.append((x,z))
    for k,sd in ((0,-1),(1,1)):
        if not e['pk'][k]: continue
        m=lado(l,sd*(e['w']/2-1.12)); a=e['t'][0]+8;b=m.length-e['t'][1]-8; s=a+2.5
        while s<b-2.5:
            x,z,g=pos(m,s)
            if R.random()<.66 and bor.distance(Point(x,z))<1.5 and not any(math.hypot(x-q[0],z-q[1])<4.4 for q in LOMB) and max(abs(x),abs(z))<MEIO-6: MB['vaga'].append((x,z,g+(math.pi if e['vo'] and sd<0 else 0)))
            s+=R.uniform(5.5,7.6)
def curto(n): 
    for a,b in(('Avenida ','AV. '),('Rua ','RUA '),('Alameda ','AL. '),('Travessa ','TV. ')): n=n.replace(a,b)
    n=n.upper(); return n if len(n)<21 else ' '.join(p if i in(0,len(n.split())-1) or len(p)<4 else p[0]+'.' for i,p in enumerate(n.split()))[:22]
nomes=sorted({curto(e['nm']) for e in ars if e['nm']}); nomes=nomes+['RUA SEM NOME']; _ix={n:i for i,n in enumerate(nomes)}
for v,es in inc.items():
    if len(es)<3 or borda(NO[v]): continue
    e=max(es,key=lambda e:e['c']);f=min(es,key=lambda e:e['c']); k=1 if e['b']==v else 0; l=e['l'] if k else e['l'].reverse(); m=lado(l,e['w']/2+.7); x,z,g=pos(m,max(.5,m.length-e['t'][k]-1.2))
    def nome(e): return _ix[curto(e['nm']) if e['nm'] else 'RUA SEM NOME']
    f2=next((q for q in sorted(es,key=lambda q:q['c']) if nome(q)!=nome(e)),f); ge=g; gf=ang(f2['l'],0)
    if ok(x,z) and livre(x,z,.8): MB['nome'].append((x,z,ge,nome(e),gf,nome(f2))); fino.append((x,z))
# árvores no miolo das quadras
liv=miolo.buffer(-3)
for g in getattr(liv,'geoms',[liv]):
    if g.is_empty or g.area<25: continue
    x0,z0,x1,z1=g.bounds
    for _ in range(int(min(14,g.area/110+1))):
        x,z=R.uniform(x0,x1),R.uniform(z0,z1)
        if g.contains(Point(x,z)): MB['quintal'].append((x,z,R.random()*6.28,R.choice(['figueira','tipuana','sibipiruna']),round(R.uniform(.55,.95),2)))
# fundo: prédios de verdade em volta, só como caixas
LON=[];DEN=[];cx=box(-MEIO-6,-MEIO-6,MEIO+6,MEIO+6); mb=miolo.buffer(-1.2); shapely.prepare(mb)
for g,h in pr:
    c=g.centroid; D2=max(abs(c.x),abs(c.y))
    if cx.contains(g):
        r=g.minimum_rotated_rectangle
        if g.area<45 or r.geom_type!='Polygon' or not mb.contains(r) or OL.distance(r)<20: continue
    else: continue   # fora da cidade é mar
    r=g.minimum_rotated_rectangle
    if r.geom_type!='Polygon': continue
    q=np.array(r.exterior.coords); a,b2=q[1]-q[0],q[2]-q[1]; DEN.append(D2<MEIO); LON.append((r.centroid.x,r.centroid.y,math.atan2(a[0],a[1]),np.hypot(*a),np.hypot(*b2),max(4,h*ESC*1.05)))
# ---------- grava
blob=b'';IDX={}
def poe(n,a):
    global blob
    while len(blob)%4: blob+=b'\0'
    IDX[n]=[a.dtype.name,len(blob),int(a.size)]; blob+=a.tobytes()
poe('alt',np.round(H*100).astype('<u2'));poe('sd',np.clip(np.round(SD*18),-127,127).astype('i1'))
mal=[]
for n,T in MA.items():
    for (i,j),t in sorted(T.items()):
        k=f'{n}_{i}_{j}'; poe('p_'+k,np.array(t[1],'<i2').ravel()); big=len(t[1])>65535; poe('i_'+k,np.array(t[2],'<u4' if big else '<u2')); mal.append([n,i,j])
poe('pintura',np.round(np.array([[*(v*K40 for v in p[:4]),p[4]*1000,p[5]] for p in PT])).astype('<i2').ravel())
poe('longe',np.round(np.array([[x*20,z*20,a*5000,w*20,d*20,h*50,float(alt(x,z))*50] for x,z,a,w,d,h in LON])).astype('<i2').ravel())
poe('serra',np.round((SERRA+20)*50).astype('<u2'))
r2=lambda v:round(float(v),2); r4=lambda v:round(float(v),4); pl=lambda l:[round(float(v),2) for c in l for v in c]
J=dict(meio=MEIO,lim=LIM,ng=NG,ns=NS,k40=K40,mar=MAR,av=AVN,lav=LAV,calcadao=CALCADAO,orla=pl(ORLA[:-1]),tipo=[int(v) for v in TIPO],faixa=FAIXA,nse=NSE,ser=SER,malhas=mal,guias=[pl(g) for g in GUIA],muros=[pl(m) for m in MURO],nomes=nomes,
 lotes=[[l['tp'],r2(l['p'][0]),r2(l['p'][1]),r4(math.atan2(l['u'][1],-l['u'][0])),r2(l['w']),r2(l['d']),l['an'],r2(l['y']),r2(l['mn']),r2(l['mx']),l['canto'],l['c'],l.get('m',0)] for l in LOTES],
 esp=[dict(n=o['n'],x=r2(o['x']),z=r2(o['z']),a=r4(math.atan2(o['u'][1],-o['u'][0])),w=o['w'],d=o['d'],y=r2(alt(o['x']+o['u'][0]*o['w']/2,o['z']+o['u'][1]*o['w']/2))) for o in ESP],
 faixas=[dict(p=pl(f['l'].coords),c=f['c'],s=f['sinal'],b=(1 if borda(NO[f['de']]) else 0)|(2 if borda(NO[f['pa']]) else 0)) for f in FV],
 lig=[dict(de=l['de'],pa=l['pa'],a=r2(l['a']),p=pl(l['p']),x=l['x']) for l in LG], nsinal=len(SIN), lomb=[[r4(v) for v in l] for l in LOMB],
 postes=[[r2(p[0]),r2(p[1]),r4(p[2]),p[3]] for p in postes], mob={k:[[x if isinstance(x,(str,int)) else r4(x) for x in m] for m in v] for k,v in MB.items()}, arq=IDX)
js=json.dumps(J,separators=(',',':'),ensure_ascii=False).encode(); js+=b' '*(-(len(js)+4)%4); open(sys.argv[2],'wb').write(struct.pack('<I',len(js))+js+blob)
print('ruas',len(ars),'faixas',len(FV),'de',len(FA),'ligacoes',len(LG),'sinais',len(SIN),'lotes',len(LOTES),{t:sum(l['tp']==t for l in LOTES) for t in LG_T},'muros',round(sum(LineString(m).length for m in MURO)),'m; pintura',len(PT),'postes',len(postes),{k:len(v) for k,v in MB.items()},'longe',len(LON),'altura',H.min().round(1),H.max().round(1),'MB',round((len(js)+len(blob))/1e6,2),len(js))
gz_,gx_=np.gradient(H,4); den2=shapely.contains(asf,shapely.points(XX.ravel(),ZZ.ravel())).reshape(XX.shape); inc_=[abs(float(alt(*f['l'].interpolate(s+6).coords[0])-alt(*f['l'].interpolate(s).coords[0])))/6 for f in FV for s in np.arange(0,f['l'].length-6,6)]; print('subida ao longo das faixas: max %.0f%% p95 %.0f%%'%(100*max(inc_),100*np.percentile(inc_,95)))
print('ladeira max nas ruas %.0f%% media %.0f%%'%(100*np.hypot(gx_,gz_)[den2].max(),100*np.hypot(gx_,gz_)[den2].mean()),'degrau do lote: max',max(round(l['y']-l['mn'],1) for l in LOTES))
if len(sys.argv)>3:
    from PIL import Image,ImageDraw
    K=2.2; im=Image.new('RGB',(int(2*MEIO*K),)*2,(90,140,170)); dr=ImageDraw.Draw(im); f=lambda cs:[((x+MEIO)*K,(z+MEIO)*K) for x,z in cs]
    for g in calc.geoms if hasattr(calc,'geoms') else [calc]: dr.polygon(f(g.exterior.coords),fill=(190,185,175))
    for g in BL: dr.polygon(f(g.exterior.coords),fill=(120,135,100))
    for g in asf.geoms: 
        dr.polygon(f(g.exterior.coords),fill=(85,85,85)); 
        for h in g.interiors: 
            pass
    for g in shapely.polygonize([CAIXA.boundary]).geoms: pass
    im2=Image.new('RGB',im.size,(90,140,170));dr=ImageDraw.Draw(im2)
    for n,cor in(('grama',(120,140,95)),('calcada',(200,195,185)),('paulista',(225,220,215)),('areia',(235,215,165)),('asfalto',(80,80,82))):
        for t in MA[n].values():
            for k in range(0,len(t[2]),3): dr.polygon([((t[1][q2][0]/K40+MEIO)*K,(t[1][q2][1]/K40+MEIO)*K) for q2 in t[2][k:k+3]],fill=cor)
    TC={'sobrado':(200,150,100),'casa':(190,110,90),'predio':(110,130,190),'comercial':(150,150,150),'galpao':(170,170,110),'terreno':(130,110,80),'torre':(60,80,170),'arranha':(30,60,220)}
    for l in LOTES: dr.polygon(f(l['r'].exterior.coords),fill=TC[l['tp']],outline=(50,40,40))
    for o in ESP: dr.polygon(f(o['r'].exterior.coords),fill=(230,80,40) if o['n']=='favela' else (60,200,80) if o['n']=='praca' else (240,210,40))
    for m in MURO: dr.line(f(m),fill=(255,0,200),width=2)
    for p in PT: dr.line(f([p[:2],p[2:4]]),fill=((255,255,255),(250,190,40),(20,20,20))[p[5]],width=max(1,int(p[4]*K)))
    for l in LG: dr.line(f(l['p']),fill=(0,220,220))
    for x,z,*_ in MB['arvore']: dr.ellipse([(x-2+MEIO)*K,(z-2+MEIO)*K,(x+2+MEIO)*K,(z+2+MEIO)*K],outline=(20,110,30))
    for x,z,*_ in MB['vaga']: dr.ellipse([(x-1+MEIO)*K,(z-1+MEIO)*K,(x+1+MEIO)*K,(z+1+MEIO)*K],fill=(200,30,30))
    im2.save(sys.argv[3])
