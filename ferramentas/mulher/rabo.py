import numpy as np
from base import *
RZ=np.array([0.,.128,1.650]);NS=13;SEG=.034;IH=OS.index('Head')
un=lambda a:a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-9)
def cadeia(Q,fps,sub=12,mole=1.,P0=None,folga=0.):  # Q: poses; devolve pontos (quadros,NS,3) e a base de cada quadro
    if P0 is None:P0=RZ+np.array([[0,.012*i,.004*i] if i<3 else [0,.024+.012*(i-2)**.5,.008-.03*(i-2)] for i in range(NS)])
    h=np.c_[P0,np.ones(len(P0))]
    cap=[('Head',[0,.045,1.60],[0,.03,1.66],.088),('Neck',[0,.06,1.40],[0,.05,1.53],.060),('Spine2',[-.09,.06,1.20],[-.09,.055,1.36],.078),('Spine2',[.09,.06,1.20],[.09,.055,1.36],.078),('Spine2',[0,.055,1.12],[0,.06,1.38],.080)]
    L=np.linalg.norm(np.diff(P0,axis=0),axis=1);p=(h@Q[0][IH].T)[:,:3];v=np.zeros_like(p);R=[];dt=1/fps/sub
    for i in range(len(Q)):
        A=Q[max(0,i-1)];B=Q[i]
        for s in range(sub):
            k=(s+1)/sub;M=A*(1-k)+B*k;alvo=(h@M[IH].T)[:,:3];v*=np.exp(-dt*2.2);v[:,2]-=9.8*dt;q=p+v*dt;q[:2]=alvo[:2]
            rig=np.clip(.30-.03*np.arange(len(P0)),0.0,1)[:,None]*.06/mole;q+=(alvo-q)*rig # o elástico segura a raiz
            for _ in range(10):
                q[:2]=alvo[:2];d=np.diff(q,axis=0);l=np.linalg.norm(d,axis=1,keepdims=True);c=d*(1-L[:,None]/l)*.5
                for a0 in(0,1):
                    d=q[a0+1::2]-q[a0:-1:2];l=np.linalg.norm(d,axis=1,keepdims=True);c=d*(1-L[a0::2,None]/l)*.5;q[a0:-1:2]+=c;q[a0+1::2]-=c
                e=q[2:]-q[:-2];l=np.linalg.norm(e,axis=1,keepdims=True);mi=(L[1:]+L[:-1])[:,None]*.93;c=np.where(l<mi,e*(1-mi/l)*.25,0);q[:-2]+=c;q[2:]-=c
                for b,x,y,r in cap:
                    m=M[OS.index(b)];x=(m@np.append(x,1))[:3];y=(m@np.append(y,1))[:3];t=np.clip(((q-x)@(y-x))/((y-x)@(y-x)),0,1)[:,None];c=x+(y-x)*t;d=q-c;l=np.linalg.norm(d,axis=1,keepdims=True);o=np.maximum(0,r+.022+(0 if b=='Head' else folga)-l);o[:2]=0;q+=d/l*o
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

# ---- cabelo comprido solto: uma cortina que abraça a nuca por baixo do boné e cai nas costas, mais mechas de ponta fina e uma mecha na frente
PL=np.array([[0,.136+.006*min(i,2)+(.012 if 4<i<11 else .006*(i>3)),1.655-.041*i] for i in range(14)]);LR=22;LK=12;LC=16
def malhaL():
    U=[];F=[];T=[];w=LK+1;X0=.8;L=.2
    for i in range(LR):
        for j in range(w):U.append((X0+L*(.02+.93*i/(LR-1)),.012+.215*j/LK));T.append(.49*max(0,(i/(LR-1)-.25)/.75)**1.4)
    for i in range(LR-1):
        for j in range(LK):a=i*w+j;F+=[[a,a+1,a+w],[a+1,a+w+1,a+w]]
    for c in range(LC):
        b=len(U);y=.262+.013*(c*7%LC)
        for i in range(6):
            for j in(0,1):U.append((X0+L*(.05+.93*i/5),min(.49,y+(.045 if j else 0))));T.append(.3+.19*i/5)
        for i in range(5):a=b+i*2;F+=[[a,a+1,a+2],[a+1,a+3,a+2]]
    for lado in(0,1):
        b=len(U)
        for i in range(10):
            for j in range(4):U.append((X0+L*(.03+.93*i/9),.27+.1*lado+.03*j));T.append(.35*(i/9)**2)
        for i in range(9):
            for j in range(3):a=b+i*4+j;F+=[[a,a+1,a+4],[a+1,a+5,a+4]]
    return np.array(U),np.array(F),np.array(T)
def vesteL(P,Q):
    O=[];I2=OS.index('Spine2');s=np.arange(LR)/(LR-1);th=np.linspace(-1.9,1.9,LK+1);rng=np.random.default_rng(3);off=rng.uniform(-1,1,(LC,3));lev=lambda M,v:(np.c_[v,np.ones(len(v))]@M.T)[:,:3]
    for p,M in zip(P,Q):
        C=suave(p,LR);X=un(M[IH][:3,0]*(1-s[:,None])+M[I2][:3,0]*s[:,None]);t=un(np.gradient(C,axis=0));x=un(X-t*(t*X).sum(1)[:,None]);y=np.cross(t,x);y*=np.sign((y*(M[IH][:3,1])).sum(1).mean()+1e-9)
        W=np.interp(s,[0,.3,.5,.75,1],[.085,.080,.092,.082,.050])[:,None,None];Dp=np.interp(s,[0,.3,.5,.75,1],[.10,.075,.030,.018,.008])[:,None,None]
        on=1+.05*np.sin(th*5+s[:,None]*3)[...,None];low=C[:,None]+x[:,None]*W*np.sin(np.clip(th,-1.57,1.57))[None,:,None]*on-y[:,None]*Dp*(1-np.cos(th))[None,:,None]
        yc=.105*np.cos(th);zr=1.662-yc[None]*.24*np.exp(-np.arange(LR)/4)[:,None]-.0258*np.arange(LR)[:,None];ab=.0845+.0105*np.clip((1.648-yc[None]*.24-zr)/.05,0,1);loc=np.stack([ab*np.sin(th)[None],.038+(ab+.019)*np.cos(th)[None]-.012*np.clip((1.57-zr)/.1,0,1),zr],-1);top=lev(M[IH],loc.reshape(-1,3)).reshape(LR,-1,3)
        k=np.clip((s-.16)/.20,0,1);k=(k*k*(3-2*k))[:,None,None];G=top*(1-k)+low*k;G=G-t[:,None]*(.045*(np.abs(th)/1.9)**2)[None,:,None]*np.clip((s-.5)/.5,0,1)[:,None,None]**2;V=[G.reshape(-1,3)];cen=C[:,None]-y[:,None]*.09;Dd=[np.repeat(cen,LK+1,1).reshape(-1,3)]
        for c in range(LC):
            a=-1.35+2.7*c/(LC-1);i=np.linspace(LR*.42,LR-1,6);ii=np.minimum(i.astype(int),LR-1);j=(a+1.9)/3.8*LK;j0=int(j);f=j-j0;q=G[ii,j0]*(1-f)+G[ii,j0+1]*f;e=np.arange(6)/5;tt=t[ii];yy=y[ii];xx=x[ii];q=q+yy*(-.004+.011*np.minimum(1,e*2.5)*(.6+.4*abs(off[c,0])))[:,None]+xx*(.012*off[c,1]*e**2)[:,None]+tt*((.035+.045*abs(off[c,2]))*e**2)[:,None];l=np.array([.012,.014,.014,.012,.009,.005])[:,None];V.append(np.stack([q-xx*l,q+xx*l],1).reshape(-1,3));Dd.append(np.repeat(q-yy*.09,2,0))
        for sg,fim in((1,1.265),(-1,1.40)):
            e=np.arange(10)/9;r=[]
            for j in range(4):
                u=j/3-.5;zz=1.666-e*(1.666-fim);d=np.clip((1.47-zz)/.13,0,1);d=d*d*(3-2*d);a=np.stack([sg*(.0845+.010*np.minimum(1,e*6)+.003*np.sin(e*3)),.004+.062*u+0*e,1.666-e*.22],1);b=np.stack([sg*(.090-.012*d+(.030+.034*d)*u+.006*np.sin(e*5)),-.020-.128*d+.030*u*(1-d)+.010*np.cos(u*3)*d*-1,zz],1);k=np.clip((e-.25)/.45,0,1);k=(k*k*(3-2*k))[:,None];r.append(lev(M[IH],a)*(1-k)+lev(M[I2],b)*k)
            r=np.stack(r,1).reshape(-1,3);V.append(r);Dd.append(r-M[I2][:3,0]*sg*.05+M[I2][:3,1]*.05)
        O.append((np.concatenate(V),np.concatenate(Dd)))
    return np.array([o[0] for o in O]),np.array([o[1] for o in O])
def solto(z,rep): # simula o cabelo comprido em cima de um clipe já pronto; o que repete roda quatro voltas, até o fim encontrar o começo
    X=z['X'];ps=z['passo'];N=len(X);f=float(z['fps'])
    def anda(k):
        q=X.copy();q[...,:3,3]+=ps*k;return q
    if rep:
        n=max(3,int(np.ceil(90/N))+1);R=cadeia(np.concatenate([anda(k) for k in range(n+1)]),f,P0=PL,folga=.045);a=R[(n-1)*N:n*N]-ps*(n-1);e=(R[n*N]-ps*n)-a[0];return a-e*(np.arange(N)/N)[:,None,None]
    return cadeia(np.concatenate([np.repeat(X[:1],20,0),X]),f,P0=PL,folga=.045)[20:]
