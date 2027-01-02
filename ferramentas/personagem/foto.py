"""Estúdio: luz de três pontos e fundo liso, igual às fotos de referência."""
import bpy, math
from mathutils import Vector
def limpa(): bpy.ops.wm.read_factory_settings(use_empty=True)
def malha(nome, V, F, uv=None, mat=None, sub=0, liso=True):
    """V em (x, y cima, z frente) → Blender (x, -z, y)"""
    m = bpy.data.meshes.new(nome); m.from_pydata([(float(v[0]), -float(v[2]), float(v[1])) for v in V], [], [list(map(int, f)) for f in F]); m.update()
    if uv is not None:
        u = m.uv_layers.new(name='uv'); k = 0
        for f in uv:
            for c in f: u.data[k].uv = (float(c[0]), float(c[1])); k += 1
    o = bpy.data.objects.new(nome, m); bpy.context.scene.collection.objects.link(o)
    if liso: m.shade_smooth()
    if mat: m.materials.append(mat)
    if sub: s = o.modifiers.new('s', 'SUBSURF'); s.levels = s.render_levels = sub
    return o
def tinta(nome, cor=(.8, .8, .8), rug=.5, img=None, sss=0, normal=None, forca=1, nc=False, brilho=.5, rimg=None, aniso=0, verniz=0, lanugem=0):
    m = bpy.data.materials.new(nome); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (*cor, 1); b.inputs['Roughness'].default_value = rug; b.inputs['Specular IOR Level'].default_value = brilho
    def im(p, nc): t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(p, check_existing=True); t.image.colorspace_settings.name = 'Non-Color' if nc else 'sRGB'; return t
    if img: l.new(im(img, False).outputs[0], b.inputs['Base Color'])
    if rimg: l.new(im(rimg, True).outputs[0], b.inputs['Roughness'])
    if normal: q = n.new('ShaderNodeNormalMap'); q.inputs[0].default_value = forca; l.new(im(normal, True).outputs[0], q.inputs[1]); l.new(q.outputs[0], b.inputs['Normal'])
    if sss: b.inputs['Subsurface Weight'].default_value = sss; b.inputs['Subsurface Radius'].default_value = (1, .35, .2); b.inputs['Subsurface Scale'].default_value = .008
    if verniz: b.inputs['Coat Weight'].default_value = verniz; b.inputs['Coat Roughness'].default_value = .08
    if lanugem: b.inputs['Sheen Weight'].default_value = lanugem; b.inputs['Sheen Roughness'].default_value = .5
    if aniso: b.inputs['Anisotropic'].default_value = aniso
    return m
def pano(nome, cor, rug=.85, escala=900, forca=.12, lanugem=.25, mancha=.05):
    """tecido: trama fina em relevo e leve variação de tom"""
    m = tinta(nome, cor, rug, lanugem=lanugem, brilho=.25); n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; g = n.new('ShaderNodeNewGeometry'); c = n.new('ShaderNodeTexCoord')
    r = n.new('ShaderNodeTexNoise'); r.inputs['Scale'].default_value = escala; l.new(c.outputs['Object'], r.inputs['Vector']); u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = forca; u.inputs['Distance'].default_value = .0006; l.new(r.outputs[0], u.inputs['Height']); l.new(u.outputs[0], b.inputs['Normal'])
    q = n.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 9; l.new(c.outputs['Object'], q.inputs['Vector']); x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[6].default_value = (*[a * (1 - mancha) for a in cor], 1); x.inputs[7].default_value = (*[min(1, a * (1 + mancha)) for a in cor], 1); l.new(q.outputs[0], x.inputs[0]); l.new(x.outputs[2], b.inputs['Base Color']); return m
def estudio(fundo=(.09, .30, .22), chao=0):
    s = bpy.context.scene; w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.75, .85, 1, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .32
    def luz(p, e, t, c):
        d = bpy.data.lights.new('l', 'AREA'); d.energy = e; d.size = t; d.color = c; o = bpy.data.objects.new('l', d); s.collection.objects.link(o); o['rel'] = p; return o
    L = [luz((-1.8, -2.4, 1.9), 150, 1.5, (1, .95, .88)), luz((2.4, -1.6, .6), 62, 2, (.8, .9, 1)), luz((1.3, 2.3, 1.7), 130, .9, (1, .97, .92)), luz((-1.9, 1.9, 1), 60, .8, (.85, .95, 1))]
    m = bpy.data.materials.new('f'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*fundo, 1); b.inputs['Roughness'].default_value = .9
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, chao)); bpy.context.object.data.materials.append(m)
    s['L'] = 1; return L
def foto(saida, alvo, dist, ang=0, alt=0, w=700, h=900, lente=70, am=40, L=None, fundo=(.09, .30, .22)):
    s = bpy.context.scene; a = math.radians(ang); A = Vector((alvo[0], -alvo[2], alvo[1])); c = s.camera
    if not c: c = bpy.data.objects.new('c', bpy.data.cameras.new('c')); s.collection.objects.link(c); s.camera = c
    c.data.lens = lente; c.data.sensor_fit = 'VERTICAL'; c.data.sensor_height = 36; c.location = A + Vector((math.sin(a) * dist, -math.cos(a) * dist, alt)); c.rotation_euler = (A - c.location).to_track_quat('-Z', 'Y').to_euler()
    f = bpy.data.objects.get('painel')
    if not f:
        bpy.ops.mesh.primitive_plane_add(size=30); f = bpy.context.object; f.name = 'painel'; m = bpy.data.materials.new('p'); m.use_nodes = True; n = m.node_tree; n.nodes.clear(); e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = (*fundo, 1); e.inputs[1].default_value = .8; o = n.nodes.new('ShaderNodeOutputMaterial'); n.links.new(e.outputs[0], o.inputs[0]); f.data.materials.append(m); f.visible_diffuse = f.visible_glossy = f.visible_shadow = False
    f.location = A - (c.location - A).normalized() * 6; f.rotation_euler = c.rotation_euler
    for o in L or []:
        p = Vector(o['rel']); q = Vector((p.x * math.cos(a) - p.y * math.sin(a), p.x * math.sin(a) + p.y * math.cos(a), p.z)); o.location = A + q; o.rotation_euler = (A - o.location).to_track_quat('-Z', 'Y').to_euler()
    s.render.engine = 'CYCLES'; s.cycles.samples = am; s.cycles.use_denoising = True; s.cycles.max_bounces = 5; s.render.resolution_x = w; s.render.resolution_y = h; s.render.resolution_percentage = 100; s.view_settings.view_transform = 'AgX'; s.view_settings.look = 'AgX - Punchy'; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 93; s.render.filepath = saida; bpy.ops.render.render(write_still=True)
