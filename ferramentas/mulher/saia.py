# forma da saia em repouso. NA em volta, NL linhas. Devolve v, f, uv, pesos
import numpy as np
NA,NL=88,50;ZB=.150
def faz(D):
    ZC=float(D['ZC']);V=np.concatenate([D['quadril_v'],D['tronco_v'][(D['tronco_v'][:,2]<ZC+.06)&(abs(D['tronco_v'][:,0])<.2)]]);P=D['perna_v'];cy=.022;th=np.arange(NA)/NA*2*np.pi
    def raio(pts):
        # envoltória convexa em polar: distância máxima de apoio
        d=np.stack([np.cos(th),np.sin(th)],1);h=(pts@d.T).max(0);r=np.full(NA,9.)
        for i in range(NA):
            c=d@d[i];k=c>.12;r[i]=(h[k]/c[k]).min()
        return r
    T=D['tronco_v'];b=T[(abs(T[:,2]-ZC)<.004)&(abs(T[:,0])<.2)];cin=raio(b[:,:2]-[0,cy])+.001
    zs=ZC+.004-(ZC+.004-ZB)*np.linspace(0,1,NL);R=[];a=None
    for z in zs:
        t=(ZC-z)/(ZC-ZB);q=V[abs(V[:,2]-z)<.03];
        if z>.80:
            r=raio(q[:,:2]-[0,cy])+.010;a=r if a is None else np.maximum(a*.995,r)
        r=a.copy();u=np.clip((.88-z)/(.88-ZB),0,1);hem=1/np.sqrt((np.cos(th)/.345)**2+(np.sin(th)/.330)**2);r=r*(1-u)+np.maximum(hem,a*.9)*u
        k=np.clip((ZC-z)/.15,0,1);k=k*(2-k);r=cin*(1-k)+r*k;R.append(r)
    R=np.array(R)
    for _ in range(3):R[4:-1]=(R[3:-2]+2*R[4:-1]+R[5:])/4
    R=(np.roll(R,1,1)+2*R+np.roll(R,-1,1))/4
    v=np.stack([R*np.cos(th),cy+R*np.sin(th),np.repeat(zs[:,None],NA,1)],-1).reshape(-1,3);i=np.arange(NA);j=(i+1)%NA;f=np.concatenate([np.stack([l*NA+i,(l+1)*NA+i,(l+1)*NA+j,l*NA+j],1) for l in range(NL-1)])
    return v,f
