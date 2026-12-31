# Baixa o pedaço do mapa (OpenStreetMap, licença ODbL) e o relevo de Balneário Camboriú. uso: python baixa_mapa.py pasta
import sys,io,math,os,time,subprocess,numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
D=sys.argv[1]; S,W,N,E=-27.032,-48.675,-26.945,-48.565; CENTRO=(-26.9880,-48.6300); z=15; B='-27.022,-48.660,-26.955,-48.560'
for n,q in(('ruas',f'way[highway~"^(primary|secondary|tertiary|residential|unclassified|trunk|living_street|motorway|primary_link|secondary_link)$"]({B});'),('pred',f'way[building]({B});')):
    f=f'{D}/{n}.json'
    for _ in range(6):
        if os.path.exists(f) and os.path.getsize(f)>5000: break
        subprocess.run(['curl','-sS','-m','100','--data-urlencode',f'data=[out:json][timeout:90];({q});out tags geom;','https://overpass.kumi.systems/api/interpreter','-o',f]); time.sleep(8)
n=2**z; tx=lambda lo:(lo+180)/360*n; tz=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
X=range(int(tx(W)),int(tx(E))+1);Y=range(int(tz(N)),int(tz(S))+1);M=np.zeros((256*len(Y),256*len(X)))
def um(t):
    i,a,j,b=t; d=subprocess.run(['curl','-sS','--retry','3','-m','30',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a}/{b}.png'],capture_output=True,check=True).stdout; p=np.asarray(Image.open(io.BytesIO(d)).convert('RGB')).astype(float); M[j*256:(j+1)*256,i*256:(i+1)*256]=p[...,0]*256+p[...,1]+p[...,2]/256-32768
with ThreadPoolExecutor(8) as ex: list(ex.map(um,[(i,a,j,b) for i,a in enumerate(X) for j,b in enumerate(Y)]))
np.save(f'{D}/relevo.npy',dict(alt=M,x0=X[0],y0=Y[0],n=n),allow_pickle=True); print(M.shape,M.min(),M.max())
