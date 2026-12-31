# Balneário Camboriú no tamanho do jogo: gira o mapa (a praia fica para leste), tira o miolo repetido do Centro e costura as avenidas.
import math,numpy as np
LA,LO=-26.9880,-48.6300; ESC=.8; TH=math.radians(38.2); KX=111320*math.cos(math.radians(LA))*ESC; KZ=110900*ESC; _c,_s=math.cos(TH),math.sin(TH)
Y0,Y1=-345.,838.; DX,DZ=-120.,205.   # tudo entre Y0 e Y1 sai; e, na península da Barra Sul, tudo entre Y2 e Y3
Y2,Y3,XB=830.-DZ+Y1-Y0,1180.-DZ+Y1-Y0,-210.
_px=[-1400,-1020,-710,-285,-195]; _pd=[0,-20,-2,55,112]
def _f(z): t=np.clip((np.asarray(z,float)-Y1)/420,0,1); return 1-t*t*(3-2*t)
def gira(lat,lon): x=(np.asarray(lon,float)-LO)*KX; z=-(np.asarray(lat,float)-LA)*KZ; return x*_c-z*_s,x*_s+z*_c
def norte(x,z): return x+DX,z+DZ
def sul(x,z): return x+np.interp(x,_px,_pd)*_f(z)+DX,z-(Y1-Y0)+DZ
def barra(x,z): return x+DX+XB,z-(Y1-Y0)-(Y3-Y2)+DZ
def volta(X,Z):  # do jogo para latitude e longitude
    X=np.asarray(X,float)-DX;Z=np.asarray(Z,float)-DZ; s=Z>Y0; z=np.where(s,Z+(Y1-Y0),Z); b3=z>Y2; z=np.where(b3,z+(Y3-Y2),z); X=np.where(b3,X-XB,X); x=X.copy()
    for _ in range(12): x=np.where(s,X-np.interp(x,_px,_pd)*_f(z),X)
    a=x*_c+z*_s; b=-x*_s+z*_c; return LA-b/KZ,LO+a/KX
def corta(g,fechado=False):  # lista de pontos do mapa -> lista de linhas (ou polígonos) no jogo
    from shapely.geometry import LineString,Polygon,box
    x,z=gira([p['lat'] for p in g],[p['lon'] for p in g]); 
    if len(x)<2: return []
    o=(Polygon if fechado and len(x)>3 else LineString)(np.stack([x,z],1)); r=[]
    if fechado and not o.is_valid: o=o.buffer(0)
    for cx,f in((box(-9e3,-9e3,9e3,Y0),norte),(box(-9e3,Y1,9e3,Y2),sul),(box(-9e3,Y3,9e3,9e3),barra)):
        q=o.intersection(cx)
        for k in getattr(q,'geoms',[q]):
            if k.is_empty or k.geom_type not in('LineString','Polygon'): continue
            if k.geom_type=='LineString': k=k.segmentize(12); c=np.array(k.coords)
            else: c=np.array(k.exterior.coords)
            r.append(np.stack(f(c[:,0],c[:,1]),1))
    return r
