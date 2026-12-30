import json,struct,numpy as np
CT={5126:('<f4',4),5123:('<u2',2),5122:('<i2',2),5121:('u1',1),5125:('<u4',4),5120:('i1',1)};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class G:
  def __init__(s,f):
    d=open(f,'rb').read();n=struct.unpack('<I',d[12:16])[0];s.j=json.loads(d[20:20+n]);s.b=d[28+n:]
    s.N=s.j['nodes'];s.nome=[x.get('name') for x in s.N];s.pai=[-1]*len(s.N)
    for i,x in enumerate(s.N):
      for c in x.get('children',[]): s.pai[c]=i
  def acc(s,i):
    a=s.j['accessors'][i];v=s.j['bufferViews'][a['bufferView']];t,z=CT[a['componentType']];n=NC[a['type']];o=v.get('byteOffset',0)+a.get('byteOffset',0)
    r=np.frombuffer(s.b,t,a['count']*n,o).reshape(-1,n).astype(float)
    return r/{'<i2':32767,'i1':127,'<u2':65535}.get(t,1) if a.get('normalized') else r
  def anim(s,k=0,fps=30):
    A=s.j['animations'][k];T=max(s.j['accessors'][x['input']]['max'][0] for x in A['samplers']);t=np.arange(0,T,1/fps);F=len(t);n=len(s.N)
    q=np.zeros((F,n,4));p=np.zeros((F,n,3))
    for i,x in enumerate(s.N): q[:,i]=x.get('rotation',[0,0,0,1]);p[:,i]=x.get('translation',[0,0,0])
    for c in A['channels']:
      S=A['samplers'][c['sampler']];ti=s.acc(S['input'])[:,0];o=s.acc(S['output']);i=c['target']['node']
      if S.get('interpolation')=='CUBICSPLINE': o=o[1::3]
      a=np.clip(np.searchsorted(ti,t,'right')-1,0,max(0,len(ti)-2));b=np.minimum(a+1,len(ti)-1);u=np.clip((t-ti[a])/np.maximum(ti[b]-ti[a],1e-9),0,1)[:,None]
      x,y=o[a],o[b]
      if c['target']['path']=='rotation': y=y*np.where((x*y).sum(1,keepdims=True)<0,-1,1);r=x*(1-u)+y*u;q[:,i]=r/np.linalg.norm(r,axis=1,keepdims=True)
      elif c['target']['path']=='translation': p[:,i]=x*(1-u)+y*u
    return q,p
def mul(a,b):
  x,y,z,w=np.moveaxis(a,-1,0);X,Y,Z,W=np.moveaxis(b,-1,0)
  return np.stack([w*X+x*W+y*Z-z*Y,w*Y-x*Z+y*W+z*X,w*Z+x*Y-y*X+z*W,w*W-x*X-y*Y-z*Z],-1)
def inv(a): return a*np.array([-1,-1,-1,1])
def rot(q,v): u=q[...,:3];t=2*np.cross(u,v);return v+q[...,3:]*t+np.cross(u,t)
def fk(pai,q,p):
  Q=np.zeros_like(q);P=np.zeros_like(p);feito=[False]*len(pai)
  def f(i):
    if feito[i]: return
    if pai[i]<0: Q[:,i]=q[:,i];P[:,i]=p[:,i]
    else: f(pai[i]);Q[:,i]=mul(Q[:,pai[i]],q[:,i]);P[:,i]=P[:,pai[i]]+rot(Q[:,pai[i]],p[:,i])
    feito[i]=True
  for i in range(len(pai)): f(i)
  return Q,P
