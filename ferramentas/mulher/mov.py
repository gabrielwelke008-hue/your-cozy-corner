import bpy,sys,numpy as np,os
A,R,out=sys.argv[1:4];D=dict(np.load('partes.npz'));OS=list(D['os']);REST=D['rest'];bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=f'{A}/Female_Adult_17/Export/Female_Adult_17.fbx',use_anim=False);ar=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
M={'Pelvis':'Hips','Spine':'Spine','Spine1':'Spine1','Spine2':'Spine2','Neck':'Neck','Head':'Head'}
for s,L in(('L','Left'),('R','Right')):
    for a,b in(('Clavicle','Shoulder'),('UpperArm','Arm'),('Forearm','ForeArm'),('Hand','Hand'),('Thigh','UpLeg'),('Calf','Leg'),('Foot','Foot'),('Toe0','ToeBase')):M[f'{s} {a}']=L+b
    for i,f in enumerate(('Thumb','Index','Middle','Ring','Pinky')):
        for j in range(3):M[f'{s} Finger{i}{j or ""}']=f'{L}Hand{f}{j+1}'
inv=np.linalg.inv(REST);so=bpy.context.scene
for f in sys.argv[4:]:
    n=os.path.basename(f).split('.')[0];a0=set(bpy.data.actions);o0=set(bpy.data.objects);bpy.ops.import_scene.fbx(filepath=f);ac=[a for a in bpy.data.actions if a not in a0];no=[o for o in bpy.data.objects if o not in o0];ar2=[o for o in no if o.type=='ARMATURE'][0]
    fps=so.render.fps;a=ar2.animation_data.action;f0,f1=map(int,a.frame_range);RA=max(float(np.abs(np.array(ar2.data.bones[b.name].matrix_local)[:3,3]-np.array(b.matrix_local)[:3,3]).max()) for b in ar.data.bones if b.name in ar2.data.bones)*ar.matrix_world.to_scale()[0]
    X=np.zeros((f1-f0+1,len(OS),4,4))
    for i in range(f0,f1+1):
        so.frame_set(i)
        for k,v in M.items():
            b=ar2.pose.bones['Bip01 '+k];X[i-f0,OS.index(v)]=np.array(ar2.matrix_world@b.matrix)@inv[OS.index(v)]
    h=OS.index('Hips');P=(X[:,h]@np.append(REST[h][:3,3],1))[:,:3];print(n,'fps',fps,'quadros',f1-f0+1,'dif repouso',round(RA,4),'quadril',P[0].round(3),P[-1].round(3),'vel',(np.linalg.norm((P[-1]-P[0])[:2])/((f1-f0)/fps)).round(3))
    E=X.copy();l=(P[-1]-P[0]);e=np.abs(X[-1][:,:3,:3]-X[0][:,:3,:3]).max();print('   fecha?',e.round(3));np.savez(f'{out}/{n}.npz',X=X,fps=fps)
    for o in no:bpy.data.objects.remove(o)
