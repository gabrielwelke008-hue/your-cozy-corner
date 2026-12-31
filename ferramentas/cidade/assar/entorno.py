# Desenha, visto de cima, o chão em volta da cidade (ruas e quadras que só se veem de longe): python entorno.py ruas.json relevo.npy chao_longe.webp
import json,sys,math,numpy as np
from PIL import Image,ImageDraw,ImageFilter
D=json.load(open(sys.argv[1]));REL=np.load(sys.argv[2],allow_pickle=True).item();LAT,LON=REL['centro'];E=.8;ML=1160;N=2048
KX=111320*math.cos(math.radians(LAT))*E;KZ=110900*E;f=lambda q:(((q['lon']-LON)*KX+ML)/(2*ML)*N,(-(q['lat']-LAT)*KZ+ML)/(2*ML)*N)
r=np.random.default_rng(3);b=Image.fromarray((r.random((128,128))*255).astype('u1')).resize((N,N),3).filter(ImageFilter.GaussianBlur(5));b=np.asarray(b)/255.
c=np.zeros((N,N,3));c[:]=[150,146,134];v=(b>.52)[...,None];c=np.where(v,[108,118,80],c)*(.86+.28*r.random((N,N,1)));im=Image.fromarray(c.clip(0,255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2));d=ImageDraw.Draw(im)
L={'trunk':17,'motorway':18,'primary':17,'secondary':14,'tertiary':11,'residential':9,'unclassified':9,'living_street':8,'primary_link':8,'secondary_link':8,'motorway_link':8,'trunk_link':8}
W=[(L[e['tags']['highway']],[f(p) for p in e['geometry']]) for e in D['elements'] if e.get('tags',{}).get('highway') in L and not e['tags'].get('tunnel')]
for extra,cor in((5,(188,183,172)),(0,(122,119,114))):
    for w,p in W:
        k=(w+extra)*N/(2*ML);d.line(p,fill=cor,width=max(2,round(k)),joint='curve')
im.save(sys.argv[3],quality=72)
