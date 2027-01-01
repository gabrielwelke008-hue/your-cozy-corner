# Versões pequenas das texturas para o celular. uso: gera_leve.py <pasta do jogo> → <pasta>/dados/leve.bin, um arquivo só, lido por leve.js
import sys,os,glob,json
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
b=sys.argv[1];L=[]
def faz(f):
    im=Image.open(f);w,h=im.size;m=max(w,h)
    if m<1024:return
    n=os.path.relpath(f,b);k=(1024 if m>=2048 and '/gente/' in f and '_relevo' not in f and '_brilho' not in f else 512)/m;o=os.path.join(b,'leve',n);os.makedirs(os.path.dirname(o),exist_ok=True);im=im.convert('RGBA' if im.mode in('RGBA','LA','P') else 'RGB')
    im.resize((max(4,round(w*k)),max(4,round(h*k))),Image.LANCZOS).save(o,quality=84,exact=True);return n
with ThreadPoolExecutor(4) as e:L=sorted(x for x in e.map(faz,[f for p in('tex','dados') for f in glob.glob(f'{b}/{p}/**/*.webp',recursive=True)]) if x)
import struct
B=b'';I={}
for x in L: d=open(f'{b}/leve/{x}','rb').read();I[x]=[len(B),len(d)];B+=d
h=json.dumps(I,separators=(',',':')).encode();open(f'{b}/dados/leve.bin','wb').write(struct.pack('<I',len(h))+h+B);print(len(L),'imagens',round(len(B)/1e6,1),'MB')
