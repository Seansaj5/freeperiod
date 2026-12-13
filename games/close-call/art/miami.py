"""Blender 5.2 source for the Miami prop library.

blender --background --factory-startup --python-exit-code 1 --python art/miami.py -- /path/to/work
The .blend and unpacked GLB go to work/. Only the gzip GLB ships with the game.
Geometry is specified in metres, using the game's Y-up axes. Each mesh has a
single vertex colour layer. Alpha carries a surface class, not transparency.
"""
import bpy
from math import sin, cos, pi, tau
from mathutils import Vector as V
from pathlib import Path
from random import Random
import gzip
import sys

work = Path(sys.argv[sys.argv.index('--')+1])
work.mkdir(exist_ok=True, parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.view_settings.view_transform = 'Standard'
paint = bpy.data.materials.new('Marine enamel • vertex colour')
paint.use_nodes = True
nodes = paint.node_tree.nodes
swatch = nodes.new('ShaderNodeVertexColor')
swatch.layer_name = 'Paint'
swatch.location = (-580, 300)
bsdf = nodes.get('Principled BSDF')
paint.node_tree.links.new(swatch.outputs['Color'], bsdf.inputs['Base Color'])
bsdf.inputs['Roughness'].default_value = 0.38

ivory, white, sand = 0xffe7c3, 0xf6f6ee, 0xd6b18b
wood, teak, bronze = 0x774231, 0xc37848, 0xe4af70
steel, slate, navy = 0xbdcdda, 0x486076, 0x172237
teal, blue, red, lime = 0x14beae, 0x1680b1, 0xff494b, 0xbbe787
pink, gold = 0xff608d, 0xffb03a
def light(c): return (c, 0)
def glass(c): return (c, 0.5)
window = glass(0x183a59)
aqua = light(0x60efff)
warm = light(0xffc684)
def tone(c,k):
    rgb,a = c if isinstance(c,tuple) else (c,1)
    return tuple(min(1, ((rgb>>n)&255)*k/255) for n in (16,8,0))+(a,)

assets = []
def begin(name):
    global verts, faces, colors, title, rand
    title = name
    rand = Random(name)
    verts, faces, colors = [], [], []

def vertex(p,c,k=1):
    x,y,z = p
    verts.append((x,-z,y))
    colors.append(tone(c,k))
    return len(verts)-1

def face(points,c,k=1):
    faces.append([vertex(p,c,k) for p in points])

def finish():
    me = bpy.data.meshes.new(title)
    me.from_pydata(verts,[],faces)
    me.update()
    if me.validate(verbose=True):
        raise ValueError('Invalid geometry: '+title)
    me.shade_smooth()
    me.set_sharp_from_angle(angle=0.89)
    attr = me.color_attributes.new(name='Paint', type='BYTE_COLOR', domain='POINT')
    attr.data.foreach_set('color_srgb',[v for c in colors for v in c])
    me.color_attributes.active_color = attr
    me.materials.append(paint)
    obj = bpy.data.objects.new(title, me)
    scene.collection.objects.link(obj)
    assets.append(obj)
    print('Mesh',title,len(me.vertices),sum(len(f)-2 for f in faces))

# Loft closed cross-sections. The loop direction is clockwise seen from above.
def loft(rows,c,caps=True,shades=None):
    m = len(rows[0])
    prev = None
    for i,row in enumerate(rows):
        ring = [vertex(p,c,shades[i] if shades else 1) for p in row]
        if prev:
            for j in range(m): faces.append((prev[j-1],ring[j-1],ring[j],prev[j]))
        elif caps: faces.append(ring)
        prev = ring
    if caps: faces.append(ring[::-1])

def oval(x,y,z,w,d,n=12):
    return [(x+w*cos(tau*i/n),y,z+d*sin(tau*i/n)) for i in range(n)]

def rect(x,y,z,w,d,r=0,n=3):
    if r==0: return [(x+i*w/2,y,z+j*d/2) for i,j in [(1,1),(-1,1),(-1,-1),(1,-1)]]
    r=min(r,w*0.499,d*0.499)
    row=[]
    for j,(sx,sz) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]):
        for k in range(n+1):
            a=(j+k/n)*pi/2
            row.append((x+sx*(w/2-r)+r*cos(a), y, z+sz*(d/2-r)+r*sin(a)))
    return row

def box(x,y,z,w,h,d,c,r=0,b=0,n=3):
    if b:
        b=min(b,h*0.45,w*0.45,d*0.45)
        profile=[(-h/2,b),(-h/2+b,0),(h/2-b,0),(h/2,b)]
    else: profile=[(-h/2,0),(h/2,0)]
    loft([rect(x,y+a,z,w-2*t,d-2*t,max(0.001,r-t) if r else 0,n) for a,t in profile],c,
         shades=[0.76,0.93,1,1.07] if b else [0.85,1])

def lathe(x,z,sections,c,n=12):
    loft([oval(x,y,z,r,r,n) for y,r in sections],c,shades=[0.8]+[1]*(len(sections)-1))

def ball(x,y,z,w,h,d,c,n=9,levels=6):
    rings=[]
    for i in range(levels+1):
        t=1.52*(i*2/levels-1)
        rings.append(oval(x,y+sin(t)*h,z,w*cos(t),d*cos(t),n))
    loft(rings,c,shades=[0.68+0.36*i/levels for i in range(levels+1)])

def pipe(path,r,c,n=6,caps=True):
    pts=list(map(V,path))
    rings=[]
    u=None
    for i,p in enumerate(pts):
        t=(pts[min(i+1,len(pts)-1)]-pts[max(0,i-1)]).normalized()
        if u is None: u=V((1,0,0)) if abs(t.x)<0.95 else V((0,0,1))
        v=u.cross(t).normalized()
        u=t.cross(v).normalized()
        rad=r[i] if isinstance(r,list) else r
        rings.append([p+(cos(j*tau/n)*u+sin(j*tau/n)*v)*rad for j in range(n)])
    loft(rings,c,caps)

def rod(a,b,r,c,n=6):
    pipe([a,b],r,c,n)

def torus(x,y,z,R,r,c,n=18,axis='z'):
    path=[]
    for j in range(n+1):
        a=tau*j/n
        path.append((x+R*cos(a),y+(R*sin(a) if axis=='z' else 0),z+(R*sin(a) if axis=='y' else 0)))
    pipe(path,r,c,6,False)

def sail(path,c):
    # A cambered strip, supporting tapered edges and per-row ambient shade.
    prev=None
    for a,b,k in path:
        pair=(vertex(a,c,k),vertex(b,c,k))
        if prev: faces.append((prev[0],pair[0],pair[1],prev[1]))
        prev=pair


def coconut():
    begin('Palm')
    # Scars widen on the old lower bole. Curve the trunk independently of
    # the leaves so rotating instances gives different silhouettes.
    def bend(t): return (1.15*t*t+0.18*sin(5*t), 9*t, 0.37*sin(t*pi))
    rings=[]; shades=[]
    for i in range(30):
        for v,scale,shade in [(0,1,0.86),(0.82,0.98,1),(0.94,1.05,0.75)]:
            t=(i+v)/30
            radius=(0.223-0.08*t+0.178*(1-t)**26+0.052*t**12)*scale
            rings.append(oval(*bend(t),radius,radius,9))
            shades.append(shade*(0.97-0.19*t**6))
    loft(rings,0x9c806c,shades=shades)
    center=V(bend(1))
    ball(*center,0.29,0.41,0.29,0x68743b)
    for j in range(7):
        a=j*2.4
        ball(*(center+V((0.23*cos(a),-0.18-rand.random()*0.27,0.23*sin(a)))),0.133,0.18,0.13,0xb48b43,7,4)
    for i in range(19):
        a=2.4*i
        f=V((cos(a),0,sin(a))); side=V((-sin(a),0,cos(a)))
        rise=1.72+4.6*i/18
        length=(3.7+rand.random()*1.13)*(1-0.64*(i/18)**5)
        curve=rand.uniform(-0.64,0.64)
        def blade(t):
            return center+f*(length*t)+side*(curve*t*t)+V((0,rise*t-3.68*t*t,0))
        path=[blade(j/9) for j in range(10)]
        pipe(path,[0.104*(1-t/10)**1.5+0.006 for t in range(10)],0x698043,4,False)
        color=rand.choice([0x328455,0x307b48,0x368345,0x528e48,0x2d8154]) if i<14 else 0x75a548
        for sign in [-1,1]:
            # Pairs of folded lanceolate leaflets thinning at the tip.
            for j in range(20):
                t=0.08+(j+0.04*sign)*0.045
                w=0.68*(sin(t*pi)**0.54)*rand.uniform(0.86,1.15)
                a0=blade(t); a1=blade(t+0.064)
                edge=sign*side*w+f*(0.1+0.45*t)
                tip=blade(t+0.077)+edge-V((0,rand.uniform(0.36,0.71)*w+0.24*t,0))
                mid=(a0+tip)*0.5+V((0,0.105,0))
                k=rand.uniform(0.79,1.14)
                # Close the centre of the frond, let sunlight cut through the fringe.
                idx=[vertex(p,color,shade*k) for p,shade in [(a0,0.72),(a1,0.83),(mid,1),(tip,1.13)]]
                faces.extend([(idx[0],idx[1],idx[2]),(idx[2],idx[1],idx[3])])
    finish()

def rosette(x,y,z,length,count,flower=False):
    for i in range(count):
        t=i/count
        a=i*2.4+z*6
        c=rand.choice([0xd92e63,0xff6f6d,0xff8070]) if flower else rand.choice([0x459662,0x31644d,0x44a682,0x7eba67])
        axis=V((sin(a),0,cos(a))); lateral=V((cos(a),0,-sin(a)))
        path=[]
        w=length*rand.uniform(0.12,0.22)
        for k in [0,0.45,0.77,1]:
            p=V((x,y,z))+axis*(length*(1.13-t)*k)+V((0,length*(1.41*k-(1-t)*1.22*k*k),0))
            off=lateral*w*(0.04+sin(pi*k))
            path.append((p-off,p+off,0.51+0.65*k))
        sail(path,c)

def street():
    begin('Planter')
    box(0,0.12,0,0.99,0.25,4.25,slate,0.31)
    loft([rect(0,h,0,w,d,r,5) for h,w,d,r in [(0.19,1.01,4.34,0.33),(0.52,1.28,4.59,0.48),(0.56,1.22,4.52,0.45)]],0xd9c4b4)
    box(0,0.36,0,1.19,0.03,4.5,bronze,0.42)
    box(0,0.56,0,1.08,0.03,4.4,0x422c32,0.35)
    for i in range(13):
        z=(i-6)*0.312
        rosette(0.15*(-1)**i,0.53,z,rand.uniform(0.42,0.64),13)
        if i%2: rosette(0.21*(-1)**i,0.81,z,rand.uniform(0.21,0.3),10,True)
    finish()
    begin('Bench')
    # A single continuous cast end-frame and individual bent seat slats.
    rail=[(0.4,0.42),(0.34,0.51),(0.19,0.5),(0.05,0.48),(-0.12,0.48),(-0.21,0.53),(-0.26,0.66),(-0.295,0.8),(-0.34,0.94),(-0.38,1.08)]
    for side in [-1,1]:
        z=side*1.07
        pipe([(x,h-0.04,z) for x,h in rail],0.047,slate,8)
        for k in [-1,1]:
            rod((k*0.255,0.03,z),(k*0.134,0.44,z),0.053,navy)
            box(k*0.255,0.05,z,0.28,0.1,0.135,slate,0.044)
        pipe([(0.22,0.46,z),(0.32,0.65,z),(0.32,0.71,z),(0.24,0.77,z),(-0.28,0.77,z)],0.041,slate,8)
        box(0,0.807,z,0.5,0.048,0.107,teak,0.05)
    for i,(x,y) in enumerate(rail):
        slat=rand.choice([0xaf6238,0xb76839,0xd5844b])
        if i<6: box(x,y,0,0.097,0.066,2.78,slat,0.03,0.012,1)
        else: box(x+0.055,y,0,0.076,0.12,2.78,slat,0.021,0.012,1)
        for z in [-1.07,1.07]:
            if i<6: lathe(x,z,[(y+0.034,0.015),(y+0.04,0.01)],steel,6)
    finish()
    begin('Bollard')
    lathe(0,0,[(0,0.17),(0.08,0.17),(0.115,0.131),(0.18,0.118),(0.62,0.107),(0.65,0.123),(0.69,0.12)],navy)
    lathe(0,0,[(0.68,0.103),(0.866,0.103)],warm)
    lathe(0,0,[(0.862,0.135),(0.9,0.121),(0.938,0.04)],slate)
    for i in range(4):
        a=i*pi/2
        box(0.1*sin(a),0.77,0.1*cos(a),0.026,0.21,0.026,navy)
    finish()
    begin('Lamp')
    lathe(0,0,[(0,0.38),(0.22,0.38),(0.32,0.28),(0.9,0.24),(1.14,0.18),(1.22,0.16),(10.12,0.102)],slate)
    for y,r in [(0.23,0.32),(1.08,0.23),(1.22,0.19),(9.64,0.117)]:
        lathe(0,0,[(y,r),(y+0.06,r)],bronze)
    pipe([(1.62-1.62*cos(i*pi/18),10.1+1.62*sin(i*pi/18),0) for i in range(10)]+[(2.72,11.72,0)],0.104,slate,9)
    pipe([(0,10.1,0),(1.06,11.65,0),(1.88,11.72,0)],0.043,steel)
    loft([oval(2.62,11.59,0,0.67,0.265,16),oval(2.62,11.72,0,0.72,0.282,16),oval(2.62,11.92,0,0.39,0.128,16)],navy)
    for j in [-1,0,1]: box(2.59,11.563,0.12*j,0.94,0.044,0.086,light(0xffb0df),0.035)
    finish()


def export():
    # Arrange the source meshes in labelled rows. GLTFLoader uses the local
    # vertex buffers so none of the library spacing reaches the race scene.
    bpy.context.view_layer.update()
    x=y=depth=0
    for obj in assets:
        lo,hi=[min(v.co.x for v in obj.data.vertices),max(v.co.x for v in obj.data.vertices)]
        if x and x+hi-lo>115:
            x=0
            y+=depth+9
            depth=0
        obj.location.x=x-lo
        obj.location.y=y-min(v.co.y for v in obj.data.vertices)
        depth=max(depth,obj.dimensions.y)
        x+=hi-lo+5
    scene.render.engine='BLENDER_EEVEE_NEXT' if bpy.app.version[0]<5 else 'BLENDER_EEVEE'
    scene.world=bpy.data.worlds.new('Studio')
    scene.world.color=(0.35,0.44,0.55)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            area.spaces.active.shading.color_type='VERTEX'
            area.spaces.active.shading.show_cavity=True
            area.spaces.active.overlay.show_overlays=False
            area.spaces.active.region_3d.view_location=(10,3,4)
            area.spaces.active.region_3d.view_distance=24
            area.spaces.active.region_3d.view_rotation=V((-0.36,0.85,-0.32)).to_track_quat('-Z','Y')
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(work/'Neon Keys.blend'),compress=True)
    dest=work/'miami.glb'
    bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_yup=True,
        export_texcoords=False,export_materials='NONE',export_vertex_color='ACTIVE',
        export_normals=True,export_all_vertex_colors=False)
    packed=gzip.compress(dest.read_bytes(),compresslevel=9,mtime=0)
    Path(__file__).with_name('miami.glb.gz').write_bytes(packed)
    print('Packed',len(assets),'models in',len(packed),'bytes')


def beach():
    begin('Lifeguard')
    # Rounded lookout cabin, layered parasol and heat-shield roof.
    for s in [-1,1]:
        for z in [-1,1]:
            rod((s*2,-1,z*1.72),(s*1.31,2.35,z*1.27),0.14,ivory,9)
            rod((s*1.96,-0.2,z*1.62),(-s*1.44,2.1,z*1.29),0.058,teal)
    box(0,2.26,0,6.07,0.35,5.36,teal,0.7,0.08)
    box(0,2.46,0,6.1,0.14,5.41,ivory,0.7)
    for i in range(8):
        box(0,2.57+i*0.133,-0.22,3.93,0.128,3.27,teal if i<5 else ivory,0.42)
    loft([rect(0,3.57,-0.22,3.88,3.23,0.44,6),rect(0,4.83,-0.22,4.28,3.66,0.51,6)],window)
    for s in [-1,1]:
        for z in [-1,1]:
            for u in range(0 if s==-1 else 1,2):
                rod((s*(1.6 if u else 0),3.54,z*1.59-0.22),(s*(1.76 if u else 0),4.84,z*1.79-0.22),0.066,ivory)
            rod((s*1.93,3.54,z*1.11-0.22),(s*2.13,4.84,z*1.25-0.22),0.077,ivory)
        for h in [2.91,3.4]:
            rod((-2.61,h,s*2.5),(2.61,h,s*2.5),0.056,red)
        for x in range(-3,4): rod((x*0.87,2.5,s*2.5),(x*0.87,3.41,s*2.5),0.036,ivory)
        box(0,3.15,s*2.56,1.16,0.99,0.12,ivory,0.05)
        for w,h in [(0.715,0.225),(0.225,0.715)]: box(0,3.15,s*2.633,w,h,0.07,red)
    box(0,4.87,0,5.89,0.19,5.13,ivory,1,0.07,6)
    loft([oval(0,4.94,0,3.48,3.09,28),oval(0,5.15,0,3.37,3.05,28),oval(0,5.68,0,1.04,0.91,28)],red)
    lathe(0,0,[(5.65,1.12),(5.77,1.04),(5.87,0.75)],ivory,20)
    rod((0,5.4,0),(0,8.56,0),0.044,steel)
    for k in range(8):
        a=k*0.262; b=a+0.262
        def edge(u,v): return (u,v+0.1*sin(u*5)-0.07*u,0.16*sin(u*3))
        face([edge(a,7.42),edge(b,7.42),edge(b,8.49),edge(a,8.49)],gold if k<2 else red)
    for j in range(14):
        box(3+j*0.334,2.42-j*0.19,0,0.36,0.13,1.55,ivory,0.03)
    for k in [-1,1]:
        rod((2.75,2.16,k*0.72),(7.7,-0.55,k*0.72),0.1,teal)
        rod((2.71,3.49,k*0.72),(7.63,0.69,k*0.72),0.06,red)
        for i in range(5): rod((2.75+i*1.21,2.19-i*0.69,k*0.72),(2.75+i*1.21,3.47-i*0.69,k*0.72),0.041,teal)
    torus(-1.7,3.05,2.59,0.387,0.093,0xff6633)
    for j in [-1,1]: box(-1.7+0.38*j,3.05,2.59,0.2,0.12,0.2,white)
    finish()
    begin('Parasol')
    rod((0,-0.38,0),(0,2.61,0),0.041,ivory)
    for i in range(10):
        c=ivory if i%2 else 0xffffff
        for j in range(4):
            def panel(k,r,lower=False):
                a=tau*(i+k/4)/10
                y=2.69-0.55*r*r-0.06*r-0.064*r*sin(k*pi/4)
                return (1.73*r*cos(a),y-(0.135+0.04*sin(k*pi/4) if lower else 0),1.73*r*sin(a))
            sail([(panel(j,t),panel(j+1,t),1 if i%2 else 0.42) for t in [0.009,0.46,0.76,1]],c)
            face([panel(j,1),panel(j+1,1),panel(j+1,1,True),panel(j,1,True)],c,0.78 if i%2 else 0.35)
        pipe([panel(0,t) for t in [0.01,0.46,0.76,1]],0.016,ivory,4)
    ball(0,2.71,0,0.08,0.07,0.08,ivory)
    for sign in [-1,1]:
        x=sign*1.03
        for k in [-1,1]:
            pipe([(x+0.36*k,-0.06,1.1),(x+0.36*k,0.33,1.12),(x+0.36*k,0.33,-0.17),(x+0.36*k,0.76,-0.96)],0.034,white,5)
            rod((x+0.36*k,-0.06,-0.43),(x+0.36*k,0.33,-0.51),0.035,ivory)
        for i in range(7):
            p=x-0.35+i*0.1
            sail([((p,h,z),(p+0.1,h,z),0.6 if i%2 else 1) for z,h in [(-0.95,0.75),(-0.17,0.33),(1.11,0.33)]],ivory)
    finish()
    begin('Flamingo')
    rose=0xff7692
    ball(0,1.04,0,0.24,0.21,0.45,rose,10,6)
    for i in [-1,1]:
        ball(0.148*i,1.04,-0.094,0.117,0.157,0.34,0xfa556a,7,5)
    pipe([(0,1.11,0.21),(0,1.19,0.37),(0,1.28,0.43),(0,1.4,0.4),
          (0,1.55,0.32),(0,1.71,0.34),(0,1.79,0.45),(0,1.8,0.51)],
         [0.11,0.072,0.053,0.047,0.044,0.04,0.04,0.05],0xff9baf,7)
    ball(0,1.8,0.53,0.083,0.096,0.104,0xff94a6)
    rod((0,1.8,0.6),(0,1.782,0.695),0.045,ivory)
    pipe([(0,1.782,0.69),(0,1.738,0.731),(0,1.66,0.739)],[0.05,0.039,0.008],navy)
    for i in [-1,1]: ball(i*0.072,1.819,0.568,0.016,0.016,0.016,navy,5,3)
    rod((0.08,0,0),(0.08,0.96,0),0.019,rose,5)
    pipe([(-0.065,0.99,0.05),(-0.08,0.5,-0.16),(-0.08,0.77,0.18),(-0.08,0.83,0.21)],0.017,rose,5)
    finish()


def ships():
    # Bow points down +X. Drawn stations give a raked stem, concave
    # waterline, widening chines, sheer and a nearly square stern.
    for yacht in [True,False]:
        begin('Yacht' if yacht else 'Liner')
        n=24
        def rail(t,rise,scale,stern,bow):
            x=stern+(bow-stern)*t
            h=rise+max(0,t-0.58)**2*16
            w=scale*(1-0.99*t**5)*(1-0.23*max(0,1-18*t)**2)
            return (x,h,w)
        def deck(h,r,s,b):
            pts=[rail(i/n,h,r,s,b) for i in range(n+1)]
            return pts[::-1]+[(x,y,-z) for x,y,z in pts]
        loft([deck(-5,9,-67,60),deck(-0.3,11.7,-72,69),deck(1.1,12.7,-73,70.5)],navy)
        loft([deck(1,12.72,-73,70.5),deck(2,13.13,-73,71)],teal if yacht else red)
        loft([deck(1.98,13.11,-73,71),deck(7.6,14,-74,77),deck(8.1,13.91,-73.8,76.8)],white if yacht else navy)
        loft([deck(8.02,14.1,-74,77),deck(8.48,14,-74,77)],ivory)
        loft([deck(8.45,13.62,-73,76),deck(8.57,13.62,-73,76)],teak)
        for k in [-1,1]:
            for i in range(24):
                t=(i+1)/25
                x,h,w=rail(t,5.03,13.66,-73.2,74.32)
                ball(x,h,w*k,1.12,0.74,0.31,window if yacht else warm,7,4)
            for height in [9.15,10]:
                path=[]
                for j in range(n+1):
                    x,h,w=rail(j/n,height,13.62,-73,76)
                    path.append((x,h,k*w))
                    if height==10: rod((x,h-1.86,k*w),path[-1],0.087,steel,4)
                pipe(path,0.089,white,4)
        if yacht:
            # Raked panoramic glazing between white sculpted flying decks.
            for j in range(3):
                y=8.68+5.46*j
                def floor(a,dw,dx,shift):
                    return rect(-9-j*4+shift,y+a,0,94-j*22+dx,21-j*2.4+dw,7,6)
                loft([floor(0,0,0,0),floor(1.73,-0.2,-2,-1)],white)
                loft([floor(1.69,-0.3,-2,-1),floor(4.95,-2,-11,-4)],glass(0x143147))
                loft([floor(4.9,1,1,-1),floor(5.31,2,3,-1),floor(5.63,0,1,-1)],ivory)
                for k in [-1,1]:
                    for x in range(-43+j*7,24-j*13,10):
                        rod((x,y+1.6,k*(10.35-1.2*j)),(x-2,y+5,k*(9.55-1.2*j)),0.21,steel)
                    rod((-48+j*7,y+5.25,k*(11.5-j*1.2)),(23-j*14,y+5.25,k*(11.5-j*1.2)),0.13,aqua)
            for j in range(5): box(-68-j*1.6,8-j*1.11,0,12,1.13,18,ivory,1)
            box(40,9.5,0,16,2.25,12,sand,2.9)
            rod((-14,24,0),(-22,37,0),0.62,white)
            for h in [28,32]: box(-19,h,0,2,0.45,17,steel,0.78)
            for k in [-1,1]:
                ball(-17,31,6*k,2,2,2,white)
                rod((-31,25,4*k),(-35,35,4*k),0.15,slate)
            ball(-22,37,0,0.59,0.59,0.59,light(red))
        else:
            for j in range(8):
                y=8.59+j*3.04
                w=127-5*max(0,j-3)
                x0=-6-0.68*max(0,j-3)
                box(x0,y+1.45,0,w,2.98,24,ivory,4)
                box(x0,y+1.86,0,w+0.16,1.84,24.32,window,4)
                box(x0,y+2.95,0,w+1.97,0.31,26.12,white,4)
                for k in [-1,1]:
                    # Balcony door recesses, bright rooms and glass balustrades.
                    for bay in range(int((w-10)/4)):
                        x=x0-w/2+5+4*bay
                        def panel(x,y,w,h,z,c):
                            face([(x-w/2,y-h/2,z*k),(x+w/2,y-h/2,z*k),(x+w/2,y+h/2,z*k),(x-w/2,y+h/2,z*k)],c)
                        panel(x,y+1.71,0.32,2.33,12.19,white)
                        if rand.random()<0.35: panel(x+1.7,y+1.77,2.33,1.75,12.24,warm)
                    panel(x0,y+0.58,w-6,0.73,12.92,glass(0x3f708c))
                    panel(x0,y+0.98,w-6,0.118,12.99,white)
            for k in [-1,1]:
                for i in range(9):
                    x=i*10.3-47
                    loft([rect(x,y,k*13.59,w,d,1,2) for y,w,d in [(11.2,6.1,1.49),(12.7,8.6,3.1),(13.91,8,2.86)]],0xff6331)
                    box(x,13.49,k*13.62,7.44,0.36,3.12,navy,1,0,2)
                    box(x,14,k*13.6,7.41,0.29,2.58,white,1,0,2)
                rod((-61,8.3,k*14),(43,8.8,k*13),0.14,aqua)
            loft([rect(40,32,0,15,27,3),rect(42,35.76,0,16,34,4)],white)
            loft([rect(41,33.5,0,16.11,31.01,3),rect(42.1,35.44,0,16.2,34.65,4)],window)
            box(42,35.8,0,16.68,0.47,35,white,4)
            for x in [-48,6,26]:
                lathe(x,0,[(32,1.22),(36.18,0.93)],white)
                ball(x,37.18,0,2.91,2.96,2.91,white,12)
            for j,c in enumerate([red,white,red,navy]):
                loft([rect(-27-h*0.28,h+32,0,12,8.1,3.4,4) for h in [j*3,(j+1)*3]],c)
            for k in [-1,1]:
                pipe([(-23,37,k*2),(-31,42,k*6),(-37,45,k*10)],0.91,red,9)
            for i in range(11): box(-44+i*5,33.6,8,0.24,2,0.22,ivory)
            box(-19,34.58,8,51,0.21,3.7,white,1)
        finish()


def port():
    begin('Crane')
    orange=0xf87a44
    # Trussed container boom on angled A-frames.
    box(0,0,0,53,5,60,steel,1)
    for k in [-1,1]:
        for j in [-1,1]:
            box(13*k,4,7*j,7.2,2.87,4.6,slate,0.4)
            pipe([(13*k,4,7*j),(12*k,12,7*j),(3*k,40,5*j)],[1.42,1.17,0.93],orange,6)
            rod((12*k,12,7*j),(-5*k,34,5*j),0.33,orange)
            rod((12*k,12,7*j),(12*k,12,-7*j),0.64,orange)
        for y in [38,41.8]: box(0,y,5*k,88,0.78,0.91,orange)
        for t in range(22):
            x=-44+t*4
            a,b=(38,41.8) if t%2 else (41.8,38)
            rod((x,a,5*k),(x+4,b,5*k),0.23,orange,4)
        for j in [-1,1]:
            rod((9*j,42,k*5),(0,71,k*5),0.78,orange)
            for x in [24,41]: rod((j*x,42,k*5),(0,71,k*5),0.146,navy,4)
        box(0,71.9,5*k,0.57,0.8,0.57,light(red))
        box(0,37.75,5*k,87,0.18,0.53,warm)
    for j in range(7): rod((0,42+j*4,-5),(0,42+j*4,5),0.4,orange)
    box(-29,45,0,16,7,12,ivory,1)
    box(-29,46,0,16.12,1.8,12.12,window,1)
    box(27,38,0,11,2,13,slate)
    box(23,35,4,3,5,3.5,orange,0.35)
    box(23,35,4,3.15,3.2,3.6,window,0.45)
    for x in [23,31]:
        for z in [-1,1]: rod((x,37,z),(x,25,z),0.12,navy,4)
    box(27,23,0,12,4,3.5,teal)
    for i in range(20): box(21+i*0.59,23,0,0.18,3.8,3.75,blue)
    for i in range(5):
        for j in range(1+i%3):
            box(-19,4.44+3.84*j,-22+i*4,13,3.8,3.8,[orange,blue,red,teal][(i+j)%4],0.13)
    finish()
    begin('Metromover')
    box(0,8.58,0,98,1.2,4.5,steel,0.15)
    for k in [-1,1]:
        for x in [15*k,39*k]:
            loft([rect(x,h,0,w,d,0.38) for h,w,d in [(-3,2.43,2.55),(6.1,1.7,2.08),(7.6,6.17,4.4),(8.1,6.36,4.5)]],0xb8b9bf)
            for j in [-1,1]: box(x,3.71,j*1.136,0.66,6.32,0.08,slate)
        box(0,9.11,2.26*k,98,0.72,0.19,ivory)
        box(0,8.34,2.285*k,98,0.112,0.12,aqua)
        box(0,8.16,2.28*k,98,0.16,0.14,blue)
        for j in range(29): box(-48+j*3.42,8.72,2.38*k,0.078,1.17,0.09,slate)
    for x in [-9,3.8]:
        box(x,9.66,0,11.66,1,2.67,navy,0.55,0.17)
        profile=[(9.74,11.72,2.91),(10.12,12.34,3.11),(10.74,12.42,3.16),(12.5,11.93,3.12),
                 (12.89,11.62,2.99),(13.1,11.27,2.6)]
        for i,c in enumerate([white,teal,window,white,steel]):
            loft([rect(x,h,0,w,d,0.47,4) for h,w,d in profile[i:i+2]],c)
        box(x,13.18,0,9.67,0.44,2.24,steel,0.27,0.11)
        for j in [-1,1]:
            for k in range(6):
                box(x+j*3+k*0.22,13.42,0,0.13,0.14,1.27,slate)
            for dx in [-4.8,-3.24,-2,-0.07,0.07,2,3.24,4.8]:
                box(x+dx,11.62,1.564*j,0.113,1.79,0.072,ivory)
            for dx in [-3.24,3.24]:
                box(x+dx,11.39,1.597*j,1.83,2.75,0.085,white,0.04)
                for k in [-1,1]:
                    box(x+dx+0.415*k,11.67,1.651*j,0.724,1.46,0.056,window)
                box(x+dx,11.39,1.662*j,0.054,2.75,0.067,slate)
            box(x,10.09,1.59*j,10.92,0.143,0.09,light(0xff8039))
            for k in [-1,1]:
                box(x+6.2*k,10.51,0.96*j,0.1,0.15,0.67,warm)
                box(x+2.86*k,9.69,0,2.7,0.86,3.11,navy,0.27)
    for j in range(5): box(-3.02+j*0.18,11.46,0,0.12,2.83,2.88,slate,0.05)
    finish()
    begin('Signals')
    for k in [-1,1]:
        lathe(k*10,0,[(0,0.35),(0.58,0.31),(0.86,0.164),(7.58,0.12)],slate)
        pipe([(k*10,5.86,0),(k*9.86,6.35,0),(k*9.47,6.78,0),(k*8.2,7.3,0)],0.096,slate)
    for y in [7.17,7.52]: rod((-10,y,0),(10,y,0),0.091,slate)
    for x in [-4,0,4]:
        for j in [-0.62,0.62]: rod((x+j,7.26,0),(x+j,6.62,0.23),0.056,slate)
        box(x,6.62,0.17,2.19,0.86,0.41,gold,0.14,0.08)
        box(x,6.62,0.36,2.09,0.78,0.12,navy,0.046)
        for j,c in enumerate([0x622136,0x675131,light(0x43ff9d)]):
            cx=x+(j-1)*0.645
            torus(cx,6.62,0.46,0.251,0.047,slate,12)
            ball(cx,6.62,0.466,0.226,0.226,0.063,c,10,5)
            sail([((cx+0.28*cos(i*pi/10),6.62+0.28*sin(i*pi/10),0.47),
                   (cx+0.28*cos(i*pi/10),6.62+0.28*sin(i*pi/10),0.79),1) for i in range(11)],navy)
    finish()


def islands():
    begin('Villa')
    box(0,0.14,0,29,0.62,22,sand,1.7,0.12)
    for level in [0,1]:
        y=level*3.64
        w=23-level*4
        x=level*2
        box(x,2.2+y,0,w,3.56,14,window,2.03,0,7)
        for side in [-1,1]:
            for i in range(-2,3):
                box(x+side*w/2,y+2.17,i*2.3,0.13,3.5,0.14,ivory)
            for i in range(9):
                box(x+side*(w/2+0.06),y+2.17,-4.15+i*0.33,0.36,3.55,0.16,teak)
        for i in range(-4+level,5):
            box(x+i*2.25,2.23+y,7.02,0.166,3.42,0.18,ivory)
        box(x,y+3.96,0.6,w+3.15,0.53,17.82,ivory,3.51,0.09,6)
        box(x,y+3.68,0.6,w+2.76,0.07,17.44,warm,3.38,0,6)
        box(x,y+3.62,1,w+1.8,0.09,15.93,teak,2.92)
        for j in [-1,1]:
            rod((x+w*0.44*j,y+0.31,8.44),(x+w*0.44*j,y+3.67,8.44),0.106,white)
    for i in range(19): box(-8.06,0.32+i*0.475,1.1,3.32,0.448,14.91,0xb18d78 if i%2 else 0xb6957d,0.14)
    for i in range(15): box(-10.86+i*0.48,8.42,3.6,0.19,0.34,10,teak)
    for j in range(10):
        box(0.65+j,4.77,9.09,0.978,1.05,0.057,glass(0x6599ab))
    rod((0.17,5.31,9.09),(10.26,5.31,9.09),0.056,steel)
    for j in range(3):
        box(0.7,0.14+j*0.13,12.3-j*0.52,5-j*0.23,0.16,1.5,ivory,0.1)
    for i in [-1,1]:
        box(i*9.17,0.57,12,10.16,1.36,1.49,ivory,0.58,0.09)
        for j in range(9):
            rosette(i*(5+j*1.05),1.16,12,0.88,9)
        box(9.17*i,0.93,12.77,9.22,0.059,0.044,warm)
        box(3.66*i,1,12,0.54,2,0.54,teak,0.08)
        box(3.66*i,2.12,12,0.46,0.38,0.46,warm,0.06)
    for i in range(7): box(-2.8+i*0.23,2.13,7.13,0.18,3.22,0.29,teak)
    finish()
    begin('Tender')
    lathe(0,0,[(-10,3.48),(0.45,3.48),(0.77,3.91),(1.1,3.91)],steel,18)
    lathe(0,0,[(1.08,3.14),(5.81,2.9)],ivory,18)
    for i in range(12):
        a=i*tau/12
        x,z=3.04*cos(a),3.04*sin(a)
        rod((x,1,z),(x*0.994,5.72,z),0.123,teal)
        rod((cos(a)*3.59,5.69,sin(a)*3.59),(cos(a)*3.59,6.85,sin(a)*3.59),0.048,white)
    for y in [6.15,6.87]: torus(0,y,0,3.59,0.051,white,24,'y')
    lathe(0,0,[(5.5,3.41),(5.79,3.94),(5.95,3.94)],teal,24)
    lathe(0,0,[(5.95,2.71),(8.23,3.1)],window,16)
    for i in range(16):
        a=i*tau/16
        rod((2.71*cos(a),5.95,2.71*sin(a)),(3.13*cos(a),8.29,3.13*sin(a)),0.091,white)
        rod((4*cos(a),8.62,4*sin(a)),(0.22*cos(a),10.75,0.22*sin(a)),0.083,0xe2754c)
    lathe(0,0,[(8.21,3.8),(8.46,4.1),(8.58,4.1)],ivory,24)
    lathe(0,0,[(8.58,4.13),(10.84,0.31)],0xcc5539,16)
    lathe(0,0,[(10.75,0.16),(13,0.068)],white)
    ball(0,13.09,0,0.13,0.18,0.13,light(red))
    box(-4.41,0.53,0,0.64,1.2,0.77,gold,0.16)
    for j in range(10): box(-4.41,1.36+j*0.65,0,0.18,0.65,0.158,white if j%2 else red)
    finish()

def wheel():
    begin('Cab')
    for y,h,w,c in [(-1.09,0.29,2.65,slate),(-0.85,0.26,2.98,light(pink)),(-0.03,1.54,3.02,window),
                    (0.81,0.21,3.14,warm),(0.99,0.22,2.89,ivory)]:
        box(0,y,0,w,h,w+0.19,c,0.72,0.086,4)
    for k in [-1,1]:
        for j in [-1,1]:
            rod((k*0.69,-0.79,j*1.62),(k*0.69,0.82,j*1.62),0.057,ivory,5)
            rod((k*1.52,-0.79,j*0.68),(k*1.52,0.82,j*0.68),0.051,teal,5)
    finish()
    begin('Rim')
    for k in [-1,1]:
        for r,c in [(27,light(pink)),(24.8,aqua),(5.14,warm)]:
            torus(0,0,2.04*k,r,0.161,c,126)
        for j in range(42):
            a=j*tau/42
            p=(27*cos(a),27*sin(a),2.04*k)
            q=(24.8*cos(a+pi/42),24.8*sin(a+pi/42),2.04*k)
            t=(27*cos(a+pi/21),27*sin(a+pi/21),2.04*k)
            pipe([p,q,t],0.094,white,4,False)
            rod((2.21*cos(a+0.32*k),2.21*sin(a+0.32*k),k*1.9),q,0.051,light(0xa8b9f9),4)
            rod(p,(p[0],p[1],0),0.095,steel,4)
            if j%3==0: rod((5.14*cos(a),5.14*sin(a),k*2.04),p,0.085,light(0xff6a89),4)
    rod((0,0,-3.71),(0,0,3.71),2.22,ivory,32)
    for k in [-1,1]: torus(0,0,k*3.73,1.69,0.27,aqua,24)
    finish()


def launch():
    begin('Launch')
    def hull(y,w,keel,bow):
        side=[(w*(1-0.98*t**4),y+0.63*t**4,keel+t*(bow-keel)) for t in [i/12 for i in range(13)]]
        return side+[(-x,h,z) for x,h,z in side[::-1]]
    loft([hull(-0.36,1.34,-4.31,3.86),hull(0.32,1.62,-4.72,5),hull(0.81,1.78,-4.66,5.56)],0x173f6b)
    loft([hull(0.77,1.79,-4.66,5.56),hull(1.14,1.81,-4.66,5.79)],white)
    loft([hull(1.14,1.64,-4.56,5.62),hull(1.18,1.64,-4.56,5.62)],teak)
    for k in [-1,1]:
        pipe([(k*1.78,1.19,-4.57),(k*1.77,1.22,-1.75),(k*1.42,1.39,1.64),
              (k*0.59,1.76,4.77),(0,1.82,5.63)],0.044,steel,5)
        box(0.49*k,0.71,-4.86,0.71,1.31,0.63,slate,0.19,0.112)
        box(0.49*k,0.98,-4.86,0.75,0.12,0.711,teal,0.15)
        rod((k*1.14,1.23,-2.56),(k*1.14,2.93,-1.83),0.097,white)
    box(0,1.48,-2.73,2,0.55,0.72,sand,0.16,0.115)
    loft([rect(0,1.18,0,2.79,4.22,0.7),rect(0,1.71,-0.22,2.76,3.86,0.71)],ivory)
    loft([rect(0,1.71,-0.21,2.64,3.7,0.69),rect(0,2.81,-0.75,2.47,2.77,0.67)],window)
    box(0,2.86,-0.79,3.14,0.245,3.92,white,0.74,0.088)
    lathe(0,-1.02,[(2.84,0.32),(3.21,0.27)],white)
    rod((0.22,3,-1.47),(0.22,4.31,-1.9),0.036,slate)
    finish()

if __name__=='__main__':
    coconut()
    street()
    beach()
    ships()
    port()
    islands()
    wheel()
    launch()
    export()
