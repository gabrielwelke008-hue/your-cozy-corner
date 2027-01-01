import numpy as np
from base import *
RZ=np.array([0.,.128,1.650]);NS=13;SEG=.034;IH=OS.index('Head')
un=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def cadeia(Q,fps,sub=12,mole=1.):  # Q: poses; devolve pontos (quadros,NS,3) e a base de cada quadro
    P0=RZ+np.array([[0,.012*i,.004*i] if i<3 else [0,.024+.012*(i-2)**.5,.008-.03*(i-2)] for i in range(NS)]);h=np.c_[P0,np.ones(NS)]
    cap=[('Head',[0,.045,1.60],[0,.03,1.66],.088),('Neck',[0,.06,1.40],[0,.05,1.53],.060),('Spine2',[-.09,.06,1.20],[-.09,.055,1.36],.078),('Spine2',[.09,.06,1.20],[.09,.055,1.36],.078),('Spine2',[0,.055,1.12],[0,.06,1.38],.080)]
    L=np.linalg.norm(np.diff(P0,axis=0),axis=1);p=(h@Q[0][IH].T)[:,:3];v=np.zeros_like(p);R=[];dt=1/fps/sub
    for i in range(len(Q)):
        A=Q[max(0,i-1)];B=Q[i]
        for s in range(sub):
            k=(s+1)/sub;M=A*(1-k)+B*k;alvo=(h@M[IH].T)[:,:3];v*=np.exp(-dt*2.2);v[:,2]-=9.8*dt;q=p+v*dt;q[:2]=alvo[:2]
            rig=np.clip(.30-.03*np.arange(NS),0.0,1)[:,None]*.06/mole;q+=(alvo-q)*rig # o elástico segura a raiz
            for _ in range(10):
                q[:2]=alvo[:2];d=np.diff(q,axis=0);l=np.linalg.norm(d,axis=1,keepdims=True);c=d*(1-L[:,None]/l)*.5
                for a0 in(0,1):
                    d=q[a0+1::2]-q[a0:-1:2];l=np.linalg.norm(d,axis=1,keepdims=True);c=d*(1-L[a0::2,None]/l)*.5;q[a0:-1:2]+=c;q[a0+1::2]-=c
                e=q[2:]-q[:-2];l=np.linalg.norm(e,axis=1,keepdims=True);mi=(L[1:]+L[:-1])[:,None]*.93;c=np.where(l<mi,e*(1-mi/l)*.25,0);q[:-2]+=c;q[2:]-=c
                for b,x,y,r in cap:
                    m=M[OS.index(b)];x=(m@np.append(x,1))[:3];y=(m@np.append(y,1))[:3];t=np.clip(((q-x)@(y-x))/((y-x)@(y-x)),0,1)[:,None];c=x+(y-x)*t;d=q-c;l=np.linalg.norm(d,axis=1,keepdims=True);o=np.maximum(0,r+.022-l);o[:2]=0;q+=d/l*o
                q[2:,2]=np.maximum(q[2:,2],.022)
            v=(q-p)/dt;v=np.clip(v,-6,6);p=q
        R.append(p.copy())
    return np.array(R)
NC2=0
PER=np.array([.016,.0165,.021,.026,.029,.030,.029,.027,.024,.020,.015,.010,.004]);NK=8;NC=16
def malha():  # índices, uv
    U=[];F=[]
    for i in range(NS):
        for j in range(NK+1):U.append((.75+.25*(.02+.9*i/(NS-1)),.5+.02+.20*j/NK))
    w=NK+1
    for i in range(NS-1):
        for j in range(NK):a=i*w+j;F+=[[a,a+1,a+w],[a+1,a+w+1,a+w]]
    for c in range(NC):
        b=len(U);y=.755+.008+.012*(c%5)
        for i in range(NS):
            for j in(0,1):U.append((.75+.25*(.01+.98*i/(NS-1)),y+(.17 if j else 0)))
        for i in range(NS-1):a=b+i*2;F+=[[a,a+1,a+2],[a+1,a+3,a+2]]
    b=len(U) # elástico
    for i in range(3):
        for j in range(NK+1):U.append((.2500,.035))
    for i in range(2):
        for j in range(NK):a=b+i*w+j;F+=[[a,a+1,a+w],[a+1,a+w+1,a+w]]
    return np.array(U),np.array(F)
def veste(P,Q):  # pontos -> vértices da malha
    O=[]
    for p,M in zip(P,Q):
        X=M[IH][:3,0];t=un(np.gradient(p,axis=0));x=un(X-t*(t@X)[:,None]);y=np.cross(t,x);V=[]
        an=np.arange(NK+1)/NK*2*np.pi;V.append((p[:,None]+PER[:,None,None]*(x[:,None]*np.cos(an)[None,:,None]*1.15+y[:,None]*np.sin(an)[None,:,None]*.85)).reshape(-1,3))
        for c in range(NC):
            a=c/NC*2*np.pi+.3;n=x*np.cos(a)+y*np.sin(a);s=np.cross(t,n);lar=np.interp(np.arange(NS)/(NS-1),[0,.2,.6,1],[.008,.019,.021,.013])[:,None];f=(PER*.96+.004+.014*(np.arange(NS)/(NS-1))**2*(.5+.5*np.sin(c*2.4)))[:,None];V.append(np.stack([p+n*f-s*lar,p+n*f+s*lar],1).reshape(-1,3))
        r=.0185;V.append((p[1]+t[1]*np.array([-.008,0,.008])[:,None,None]+np.array([.9,1.05,.9])[:,None,None]*r*(x[1]*np.cos(an)[None,:,None]*1.1+y[1]*np.sin(an)[None,:,None])).reshape(-1,3));O.append(np.concatenate(V))
    return np.array(O)

def suave(p,n):
    from scipy.interpolate import CubicSpline
    return CubicSpline(np.arange(len(p)),p)(np.linspace(0,len(p)-1,n))
TR=34;TK=6;TF=9 # anéis, lados, cartas do tufo
SOL=[(s*.058,-.022+dy,1.655-dz,s,c) for s in(-1,1) for dy,dz,c in((0,0,.15),(.008,.004,.12),(-.007,-.003,.17),(.018,.010,.10))]
def malhaT():
    U=[];F=[];T=[];w=TK+1;X0=.8;L=.2
    for k in range(3):
        b=len(U)
        for i in range(TR):
            for j in range(w):U.append((X0+L*(.02+.9*i/(TR-1)),.01+.07*k+.06*j/TK));T.append(.5*i/(TR-1)*.35)
        for i in range(TR-1):
            for j in range(TK):a=b+i*w+j;F+=[[a,a+1,a+w],[a+1,a+w+1,a+w]]
    for c in range(TF):
        b=len(U)
        for i in range(4):
            for j in(0,1):U.append((X0+L*(.35+.64*i/3),.26+(.23 if j else 0)*(.5+.5*((c%3)/2)) ));T.append(.2+.29*i/3)
        for i in range(3):a=b+i*2;F+=[[a,a+1,a+2],[a+1,a+3,a+2]]
    for c,_ in enumerate(SOL):
        b=len(U);y=.27+.025*c
        for i in range(6):
            for j in(0,1):U.append((X0+L*(.1+.88*i/5),y+(.05 if j else 0)));T.append(.49*(i/5)**1.3)
        for i in range(5):a=b+i*2;F+=[[a,a+1,a+2],[a+1,a+3,a+2]]
    return np.array(U),np.array(F),np.array(T)
def vesteT(P,Q):
    O=[];an=np.arange(TK+1)/TK*2*np.pi
    for p,M in zip(P,Q):
        X=M[IH][:3,0];C=suave(p,TR+8)[3:];C=C[:TR+4];t=un(np.gradient(C,axis=0));x=un(X-t*(t@X)[:,None]);y=np.cross(t,x);V=[];s=np.arange(len(C));env=np.interp(s/(TR-1),[0,.15,.7,1],[.55,1,.85,.45])
        D=[]
        for k in range(3):
            f=s*.62+k*2*np.pi/3;c=C+x*(np.sin(f)*.0165*env)[:,None]+y*(np.sin(2*f)*.0085*env)[:,None];c=c[:TR];tt=un(np.gradient(c,axis=0));n=un(y[:TR]-tt*(tt*y[:TR]).sum(1)[:,None]);b=np.cross(tt,n);rr=(.0128*env[:TR])[:,None,None];V.append((c[:,None]+rr*(b[:,None]*np.cos(an)[None,:,None]*1.1+n[:,None]*np.sin(an)[None,:,None])).reshape(-1,3));D.append(np.repeat(c,TK+1,0))
        e=C[TR-1];te=t[TR-1]
        for c in range(TF):
            a=c/TF*2*np.pi;n=x[TR-1]*np.cos(a)+y[TR-1]*np.sin(a);sd=np.cross(te,n);z=np.array([0,.03,.06,.09])[:,None];f=np.array([.003,.011,.010,.003])[:,None];l=np.array([.005,.012,.011,.004])[:,None];q=e+te*z+n*f;V.append(np.stack([q-sd*l,q+sd*l],1).reshape(-1,3));D.append(np.repeat(e+te*z,2,0)-n*0)
        for (sx,sy,sz,sg,cm) in SOL:
            i=np.arange(6)/5;loc=np.stack([sx+sg*(.014*np.sin(i*2.6)),np.full(6,sy)-.004*i+.012*np.sin(i*3),sz-cm*i],1);loc=np.c_[loc,np.ones(6)]@M[IH].T;loc=loc[:,:3];w=M[IH][:3,1]*.0022*(1-.5*i)[:,None];V.append(np.stack([loc-w,loc+w],1).reshape(-1,3));D.append(np.repeat(loc-X*sg*.05,2,0))
        O.append((np.concatenate(V),np.concatenate(D)))
    return np.array([o[0] for o in O]),np.array([o[1] for o in O])
