# junta as partes da mulher num arquivo só: corpo.npz (malha visível, colisor, saia e rabo em repouso, pesos por osso)
import bpy,sys,numpy as np,bmesh
A=sys.argv[1];M={'Pelvis':'Hips','Spine':'Spine','Spine1':'Spine1','Spine2':'Spine2','Neck':'Neck','Head':'Head'}
for s,L in(('L','Left'),('R','Right')):
    for a,b in(('Clavicle','Shoulder'),('UpperArm','Arm'),('Forearm','ForeArm'),('Hand','Hand'),('Thigh','UpLeg'),('Calf','Leg'),('Foot','Foot'),('Toe0','ToeBase')):M[f'{s} {a}']=L+b
    for i,f in enumerate(('Thumb','Index','Middle','Ring','Pinky')):
        for j in range(3):M[f'{s} Finger{i}{j or ""}']=f'{L}Hand{f}{j+1}'
OS=sorted(M.values());OI={n:i for i,n in enumerate(OS)};REST=None;PAI={}
def pega(n,f,corta=None):
    global REST
    a=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=f'{A}/{n}/Export/{n}.fbx',use_anim=False);N=[o for o in bpy.data.objects if o not in a];m=[o for o in N if o.type=='MESH'][0];ar=[o for o in N if o.type=='ARMATURE'][0]
    def dono(b):
        while b and b.name.replace('Bip01 ','') not in M:b=b.parent
        return M[b.name.replace('Bip01 ','')] if b else 'Hips'
    para={b.name:dono(b) for b in ar.data.bones}
    if REST is None:
        REST=np.zeros((len(OS),4,4))
        for b in ar.data.bones:
            k=b.name.replace('Bip01 ','')
            if k in M:REST[OI[M[k]]]=np.array(ar.matrix_world@b.matrix_local);PAI[M[k]]=dono(b.parent) if b.parent else ''
    b=bmesh.new();b.from_mesh(m.data);b.transform(m.matrix_world);uv=b.loops.layers.uv.active;dl=b.verts.layers.deform.active;mats=[q.name for q in m.data.materials]
    if corta:
        for z,acima in corta:bmesh.ops.bisect_plane(b,geom=b.verts[:]+b.edges[:]+b.faces[:],plane_co=(0,0,z),plane_no=(0,0,1))
    bmesh.ops.delete(b,geom=[q for q in b.faces if not f(mats[q.material_index],q.calc_center_median())],context='FACES')
    gi={g.index:OI[para.get(g.name,'Hips')] for g in m.vertex_groups};return b,uv,dl,gi
def solta(b,uv,dl,gi,parte,ox,oy,sx,sy):
    b.normal_update();bmesh.ops.triangulate(b,faces=b.faces[:]);d={};V=[];U=[];W=[];F=[];NM=[]
    for q in b.faces:
        t=[]
        for l in q.loops:
            k=(l.vert.index,round(l[uv].uv.x,5),round(l[uv].uv.y,5))
            if k not in d:
                d[k]=len(V);V.append(l.vert.co[:]);NM.append(l.vert.normal[:]);U.append((ox+l[uv].uv.x%1.00001*sx,oy+(1-l[uv].uv.y)*sy));w=np.zeros(len(OS))
                for g,x in l.vert[dl].items():w[gi[g]]+=x
                W.append(w/max(w.sum(),1e-9))
            t.append(d[k])
        F.append(t)
    return dict(v=np.array(V),n=np.array(NM),uv=np.array(U),w=np.array(W),f=np.array(F),p=np.full(len(V),parte))
bpy.ops.wm.read_factory_settings(use_empty=True);ZC=1.045
B=pega('Female_Adult_03',lambda k,c:'body' in k and (c.z>ZC or abs(c.x)>.3),[(ZC,1)]);H=pega('Female_Adult_17',lambda k,c:'head' in k and not(c.z>1.545 and c.y>.135 and False))
# coque: as ilhas de uv do canto de baixo à direita
uv=H[1];r=[]
for q in H[0].faces:
    u=sum(l[uv].uv.x for l in q.loops)/len(q.loops);v=sum(l[uv].uv.y for l in q.loops)/len(q.loops);c=q.calc_center_median()
    if c.z>1.5 and c.y>.07 and u>.49 and v<.38:r.append(q)
bmesh.ops.delete(H[0],geom=r,context='FACES');bmesh.ops.remove_doubles(H[0],verts=H[0].verts[:],dist=2e-4)
# fecha o buraco do coque com um leque que usa o cabelo da borda
bor=[e for e in H[0].edges if e.is_boundary and e.verts[0].co.z>1.5 and e.verts[0].co.y>.07];print('borda do coque',len(bor),np.array([e.verts[0].co[:] for e in bor]).mean(0).round(3))
nf=bmesh.ops.holes_fill(H[0],edges=bor,sides=0)['faces'];print('tampa',len(nf))
for q in nf:
    for l in q.loops:
        o=[x for x in l.vert.link_loops if x.face not in nf]
        if o:l[uv].uv=o[0][uv].uv
# costura do pescoço: a borda da cabeça vai para a borda do corpo, com queda suave
# borda do corpo: a boca do pescoço
def bp(b,lim):return [v for v in b.verts if any(e.is_boundary for e in v.link_edges) and lim(v.co)]
bb=bp(B[0],lambda c:c.z>1.35 and abs(c.x)<.12);hb=bp(H[0],lambda c:c.z<1.5);print('borda',len(bb),len(hb));bb=[v for v in bb]
be=[(np.array(e.verts[0].co),np.array(e.verts[1].co)) for e in B[0].edges if e.is_boundary and min(x.co.z for x in e.verts)>1.35 and max(abs(x.co.x) for x in e.verts)<.12]
P0=np.array([v.co[:] for v in hb]);D=[]
for p in P0:
    me=None
    for a,c in be:
        t=np.clip(np.dot(p-a,c-a)/max(np.dot(c-a,c-a),1e-12),0,1);q=a+(c-a)*t;d=np.linalg.norm(q-p)
        if me is None or d<me[0]:me=(d,q)
    D.append(me[1]-p)
D=np.array(D);print('vão do pescoço',np.linalg.norm(D,axis=1).max().round(4),np.linalg.norm(D,axis=1).mean().round(4))
for v in H[0].verts:
    p=np.array(v.co)
    if p[2]>1.47:continue
    d=np.linalg.norm(P0-p,axis=1);j=d.argmin();k=np.exp(-(d[j]/.022)**2);w=np.exp(-(d/.02)**2)+1e-9;v.co=p+(D[j] if d[j]<1e-6 else (w[:,None]*D).sum(0)/w.sum())*k
ini=solta(*B,0,.5,0,.25,.5);cab=solta(*H,3,0,0,.5,1)
for q in(ini,):pass
L=pega('Female_Party_02',lambda k,c:'body' in k and c.z<.66 and abs(c.x)<.3);per=solta(*L,0,.75,0,.25,.5)
K=pega('Female_Adult_17',lambda k,c:'body' in k and .6<c.z<ZC and abs(c.x)<.25,[(ZC,1)]);col=solta(*K,9,0,0,1,1)
np.savez('partes.npz',os=np.array(OS),rest=REST,pai=np.array([PAI[o] for o in OS]),ZC=ZC,**{f'{a}_{k}':q[k] for a,q in(('tronco',ini),('cabeca',cab),('perna',per),('quadril',col)) for k in q})
for a,q in(('tronco',ini),('cabeca',cab),('perna',per),('quadril',col)):print(a,len(q['v']),len(q['f']),q['v'].min(0).round(3),q['v'].max(0).round(3))
