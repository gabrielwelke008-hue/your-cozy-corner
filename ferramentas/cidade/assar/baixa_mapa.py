# Baixa o pedaço do mapa (OpenStreetMap, licença ODbL) e o relevo. uso: python baixa_mapa.py ruas.json relevo.npy
import sys,io,math,subprocess,numpy as np
from PIL import Image
S,W,N,E=-23.5778,-46.6628,-23.5496,-46.6322; CENTRO=(-23.56371,-46.64753); z=15
if sys.argv[1]!='-':
    B=f'{S},{W},{N},{E}'; Q=f'[out:json][timeout:110];(way[highway~"^(primary|secondary|tertiary|residential|unclassified|trunk|living_street|steps|motorway|primary_link|secondary_link)$"]({B});way[building]({B});way[leisure=park]({B}););out tags geom;'
    subprocess.run(['curl','-sS','-m','115','--data-urlencode','data='+Q,'https://overpass.kumi.systems/api/interpreter','-o',sys.argv[1]],check=True)
n=2**z; tx=lambda lo:(lo+180)/360*n; tz=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
X=range(int(tx(W)),int(tx(E))+1);Y=range(int(tz(N)),int(tz(S))+1);M=np.zeros((256*len(Y),256*len(X)))
for i,a in enumerate(X):
    for j,b in enumerate(Y):
        d=subprocess.run(['curl','-sS','-m','20',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a}/{b}.png'],capture_output=True,check=True).stdout; p=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(float); M[j*256:(j+1)*256,i*256:(i+1)*256]=p[...,0]*256+p[...,1]+p[...,2]/256-32768
m=40075016.7/n/256*math.cos(math.radians(CENTRO[0])); x=(np.arange(M.shape[1])+.5+(X[0]-tx(CENTRO[1]))*256)*m; zz=(np.arange(M.shape[0])+.5+(Y[0]-tz(CENTRO[0]))*256)*m
np.save(sys.argv[2],dict(alt=M,x=x,z=zz,centro=CENTRO),allow_pickle=True)
