# mostra a roupa nova: ve5.py clipe saida.png angulo quadro z tamanho
import sys;sys.path.insert(0,'.')
import bpy,math
from base import *;import rabo
exec(open('luz.py').read())
n,out=sys.argv[1:3];A=[float(x) for x in sys.argv[3].split(',')];fr=int(sys.argv[4]);z=np.load(f'sim/{n}.npz');E=dict(np.load('partes3.npz'));X=z['X'][fr:fr+1].copy();X[...,:2,3]-=(X[0,OS.index('Hips')]@np.append(REST[OS.index('Hips')][:3,3],1))[:2]
H=rabo.solto(z,1)[fr:fr+1];H=H-np.append((z['X'][fr,OS.index('Hips')]@np.append(REST[OS.index('Hips')][:3,3],1))[:2],0);hv=rabo.vesteL(H,X)[0][0];hu,hf,_=rabo.malhaL()
bpy.ops.wm.read_factory_settings(use_empty=True);cena(1500,760)
im=bpy.data.images.load(bpy.path.abspath('//') + 'atlas3.png' if False else __import__('os').path.abspath('atlas3.png'))
def mat(tinta,alfa,fixa=None):
    m=bpy.data.materials.new('a');m.use_nodes=True;t=m.node_tree;b=t.nodes['Principled BSDF'];i=t.nodes.new('ShaderNodeTexImage');i.image=im;b.inputs['Roughness'].default_value=.75;x=t.nodes.new('ShaderNodeMix');x.data_type='RGBA';x.blend_type='MULTIPLY';x.inputs[0].default_value=1;t.links.new(i.outputs[0],x.inputs[6]);x.inputs[7].default_value=(*tinta,1);t.links.new(x.outputs[2],b.inputs['Base Color'])
    if alfa:t.links.new(i.outputs[1],b.inputs['Alpha'])
    return m
azul=mat((.50,.80,1.13),0);br=mat((1,1,1),0);fio=mat((.34,.25,.23),1);MT=dict(moletom=azul,capuz=azul)
for k,ang in enumerate(A):
    a=math.radians(ang);R=np.array([[math.cos(a),-math.sin(a),0],[math.sin(a),math.cos(a),0],[0,0,1]]);o=np.array([(k-(len(A)-1)/2)*float(sys.argv[7] if len(sys.argv)>7 else .72),0,0])
    L=[(g,posa(X,E[g+'_v'],E[g+'_w'])[0],E[g+'_f'],E[g+'_uv'],MT.get(g,br)) for g in('tronco','cabeca','tenis','moletom','capuz','cordao','bone')]+[('h',hv,hf,hu,fio)]
    for nm,v,f,uv,m in L:
        g=bpy.data.meshes.new(nm);g.from_pydata((v@R.T+o).tolist(),[],f.tolist());ob=bpy.data.objects.new(nm,g);bpy.context.scene.collection.objects.link(ob);g.materials.append(m);u=g.uv_layers.new();li=np.empty(len(g.loops),int);g.loops.foreach_get('vertex_index',li);w=uv[li].copy();w[:,1]=1-w[:,1];u.data.foreach_set('uv',w.ravel());g.polygons.foreach_set('use_smooth',[True]*len(g.polygons));nm=='moletom' and g.normals_split_custom_set_from_vertices((np.einsum('vo,oij,vj->vi',E['moletom_w'],X[0][:,:3,:3],E['moletom_n'])@R.T).tolist())
p=bpy.data.meshes.new('p');p.from_pydata([(-9,-9,0),(9,-9,0),(9,9,0),(-9,9,0)],[],[(0,1,2,3)]);p=bpy.data.objects.new('p',p);bpy.context.scene.collection.objects.link(p)
s.cycles.samples=20;foto(0.,float(sys.argv[5]),float(sys.argv[6]),out)
