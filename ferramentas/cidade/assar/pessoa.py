# Prepara uma pessoa da coleção Microsoft Rocketbox (licença MIT) para o jogo: ossos com os nomes dos movimentos, três malhas (corpo, cabeca, fios) e texturas.
# uso: python -I pessoa.py pasta_da_pessoa nome saida [tamanho da textura]
import bpy,sys,glob,os,numpy as np
from PIL import Image
d,nome,out=sys.argv[1:4];TAM=int(sys.argv[4]) if len(sys.argv)>4 else 2048
n=os.path.basename(d.rstrip('/'));os.makedirs(f'{out}/{nome}',exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.fbx(filepath=f'{d}/Export/{n}.fbx',use_anim=False)
M={'Pelvis':'Hips','Spine':'Spine','Spine1':'Spine1','Spine2':'Spine2','Neck':'Neck','Head':'Head'}
for s,L in(('L','Left'),('R','Right')):
    for a,b in(('Clavicle','Shoulder'),('UpperArm','Arm'),('Forearm','ForeArm'),('Hand','Hand'),('Thigh','UpLeg'),('Calf','Leg'),('Foot','Foot'),('Toe0','ToeBase')):M[f'{s} {a}']=L+b
    for i,f in enumerate(('Thumb','Index','Middle','Ring','Pinky')):
        for j in range(3):M[f'{s} Finger{i}{j or ""}']=f'{L}Hand{f}{j+1}'
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];m=[o for o in bpy.data.objects if o.type=='MESH'][0]
for o in list(bpy.data.objects):
    if o not in(arm,m):bpy.data.objects.remove(o)
# sobe os grupos do rosto para a cabeça, tudo que não é osso do jogo vai para o pai que é
def dono(b):
    while b and b.name.replace('Bip01 ','') not in M:b=b.parent
    return M[b.name.replace('Bip01 ','')] if b else 'Hips'
para={b.name:dono(b) for b in arm.data.bones};W=np.zeros((len(m.data.vertices),0));nomes=sorted(set(para.values()));W=np.zeros((len(m.data.vertices),len(nomes)));gi={g.index:nomes.index(para.get(g.name,'Hips')) for g in m.vertex_groups}
for v in m.data.vertices:
    for g in v.groups:W[v.index,gi[g.group]]+=g.weight
m.vertex_groups.clear();ids=[m.vertex_groups.new(name=x) for x in nomes]
for i,r in enumerate(W):
    t=np.argsort(-r)[:4];s=r[t].sum() or 1
    for k in t:
        if r[k]>1e-4:ids[k].add([i],float(r[k]/s),'REPLACE')
bpy.context.view_layer.objects.active=arm;arm.select_set(True);m.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
for b in list(arm.data.edit_bones):
    k=b.name.replace('Bip01 ','')
    if k in M:b.name='TMP_'+M[k]
    else:
        arm.data.edit_bones.remove(b)
for b in arm.data.edit_bones:b.name=b.name[4:]
bpy.ops.object.mode_set(mode='OBJECT')
for g in m.vertex_groups:pass
for i,x in enumerate(nomes):m.vertex_groups[i].name=x
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
bpy.ops.object.select_all(action='DESELECT');m.select_set(True);bpy.context.view_layer.objects.active=m;bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.separate(type='MATERIAL');bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.data.objects:
    if o.type!='MESH':continue
    k=o.data.materials[0].name;q='cabeca' if 'head' in k else 'fios' if 'opac' in k else 'corpo';o.name=o.data.name=q;o.data.materials.clear();print(q,len(o.data.polygons),[round(x,2) for x in o.dimensions])
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=f'{out}/{nome}/{nome}.glb',export_format='GLB',export_animations=False,export_skins=True,export_materials='NONE',export_morph=False,export_all_influences=False)
def tga(k):
    l=glob.glob(f'{d}/Textures/*_{k}.tga');return Image.open(l[0]) if l else None
for q,k in(('corpo','body'),('cabeca','head'),('fios','opacity')):
    c=tga(k+'_color')
    if c:c.resize((TAM,TAM) if q!='fios' else (TAM//2,TAM//2),Image.LANCZOS).save(f'{out}/{nome}/{q}.webp',quality=88,exact=True)
    if q=='fios':continue
    r=tga(k+'_normal');s=tga(k+'_specular')
    if r:r.convert('RGB').resize((TAM,TAM),Image.LANCZOS).save(f'{out}/{nome}/{q}_relevo.webp',quality=86)
    if s:
        a=np.asarray(s.convert('L').resize((TAM//2,TAM//2),Image.LANCZOS)).astype(float)/255;Image.fromarray((np.clip((.86 if q=='corpo' else .72)-.6*a,.25,1)*255).astype('uint8')).convert('RGB').save(f'{out}/{nome}/{q}_brilho.webp',quality=82)
