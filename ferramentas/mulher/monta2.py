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
bpy.ops.wm.read_factory_settings(use_empty=True)
B=pega('Sports_Female_01',lambda k,c:'body' in k);H=pega('Sports_Female_01',lambda k,c:'head' in k);T=pega('Sports_Female_02',lambda k,c:'body' in k and c.z<.17 and abs(c.x)<.3,[(.125,1)])
bmesh.ops.delete(T[0],geom=[q for q in T[0].faces if q.calc_center_median().z>.125 or sum(l[T[1]].uv.y for l in q.loops)/len(q.loops)<.62],context='FACES')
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

b0=solta(*B,0,.4,0,.2,.5);cab=solta(*H,3,0,0,.4,1);te=solta(*T,0,.8,.5,.2,.5)
np.savez('partes2.npz',os=np.array(OS),rest=REST,**{f'{a}_{k}':q[k] for a,q in(('tronco',b0),('cabeca',cab),('tenis',te)) for k in q})
for a,q in(('tronco',b0),('cabeca',cab),('tenis',te)):print(a,len(q['v']),len(q['f']),q['v'].min(0).round(3),q['v'].max(0).round(3))
