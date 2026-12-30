import json,sys,glob,collections as c
R=[];N=0
for f in glob.glob(sys.argv[1]+'_[0-9].json'):
    j=json.load(open(f));R+=j['res'];N+=j['N'];P=j['poses']
print(N,'imagens;',len(P),'poses',P)
k=c.Counter();cp=c.Counter();rp=c.defaultdict(c.Counter)
for n,a,r,p,v in R: k[a]+=n;cp[p]+=n;rp[a][r]+=n
print('total px',sum(k.values()));print(k.most_common());print(cp.most_common())
for a,_ in k.most_common(9):print(a,rp[a].most_common(6))
print(sorted(R,reverse=True)[:14])
