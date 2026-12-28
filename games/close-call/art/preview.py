"""Quick studio pictures of parts while modelling: cameras are in the game's frame."""
import bpy, math
import numpy as np
from mathutils import Vector, Matrix
from carkit import *


def materials():
    M = {}
    for k, (me, ro, cc) in SLOTS.items():
        m = bpy.data.materials.new(k); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']
        a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Col'
        if k == 'carbon':
            c = nt.nodes.new('ShaderNodeTexChecker'); c.inputs['Scale'].default_value = 160; c.inputs['Color1'].default_value = (.035, .037, .042, 1); c.inputs['Color2'].default_value = (.012, .013, .015, 1)
            g = nt.nodes.new('ShaderNodeNewGeometry'); nt.links.new(g.outputs['Position'], c.inputs['Vector']); nt.links.new(c.outputs['Color'], b.inputs['Base Color'])
        else: nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Metallic'].default_value = me; b.inputs['Roughness'].default_value = ro; b.inputs['Coat Weight'].default_value = cc
        b.inputs['Coat Roughness'].default_value = 0.05
        if k in ('head', 'tail', 'glow'):
            nt.links.new(a.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 3.0
        if k in ('glass', 'lens'): b.inputs['Alpha'].default_value = 0.45 if k == 'glass' else 0.22
        M[k] = m
    return M


def mesh_of(p, mats, name=None):
    me = bpy.data.meshes.new(name or p.name); me.from_pydata(p.V.tolist(), [], p.F); me.update()
    c = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    c.data.foreach_set('color', np.concatenate([p.C, np.ones((len(p.C), 1))], 1).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    if p.N is not None: me.normals_split_custom_set_from_vertices([tuple(n) for n in p.N])
    else: me.set_sharp_from_angle(angle=math.radians(p.smooth))
    me.materials.append(mats[p.slot])
    ob = bpy.data.objects.new(name or p.name, me); bpy.context.collection.objects.link(ob); ob.matrix_world = UPRIGHT
    return ob


def studio(samples=48, size=(1000, 620), floor=True, key=1.0):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; cy = sc.cycles
    pr = bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type = 'METAL'; pr.get_devices()
    for d in pr.devices: d.use = d.type == 'METAL'
    cy.device = 'GPU'; cy.samples = samples; cy.use_denoising = True; cy.max_bounces = 6
    sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.32, .36, .42, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .7
    def area(loc, rot, sx, sy, e):
        l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y, l.energy = sx, sy, e * key
        o = bpy.data.objects.new('a', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = rot
    area((0, 0, 5), (0, 0, 0), 1.6, 7, 420); area((5, -2, 3), (0, math.radians(62), 0), 1.0, 6, 160); area((-5, 2, 3), (0, math.radians(-62), 0), 1.0, 6, 160); area((0, -7, 2.5), (math.radians(75), 0, 0), 6, .8, 160)
    if floor:
        bpy.ops.mesh.primitive_plane_add(size=40); m = bpy.data.materials.new('floor'); m.use_nodes = True
        m.node_tree.nodes['Principled BSDF'].inputs[0].default_value = (.10, .11, .12, 1); m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = .35; bpy.context.object.data.materials.append(m)


def shoot(path, eye, at, fov=35):
    sc = bpy.context.scene
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o)
    e, t = UPRIGHT @ Vector(eye), UPRIGHT @ Vector(at)
    o.location = e; o.rotation_euler = (t - e).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_start = .01
    sc.camera = o; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
