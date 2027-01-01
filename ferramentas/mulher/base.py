import numpy as np
D=dict(np.load('./partes.npz'));OS=list(D['os']);REST=D['rest']
def posa(X,v,w):  # X: quadros, ossos, 4,4
    h=np.c_[v,np.ones(len(v))];return np.stack([np.einsum('vo,oij,vj->vi',w,x[:,:3],h,optimize=True) for x in X])
def clip(n):
    z=np.load(f'./mov/{n}.npz');return z['X'],float(z['fps'])
def mistura(A,B,k):  # entre duas poses, osso a osso (polar por svd)
    R=A[:,:3,:3]*(1-k)+B[:,:3,:3]*k;U,_,Vt=np.linalg.svd(R);R=U@Vt;M=np.tile(np.eye(4),(len(A),1,1));M[:,:3,:3]=R
    # mantém a junta no lugar certo
    for i in range(len(A)):
        j=REST[i][:3,3];p=(A[i]@np.append(j,1))[:3]*(1-k)+(B[i]@np.append(j,1))[:3]*k;M[i,:3,3]=p-R[i]@j
    return M
