"""Tiny island for the title screen. Render from the project root with
blender -b -t 4 --python art/intro.py
The path's centre line is (x, 0, .016) in metres.
"""
import bpy, os, random, sys
from math import cos, sin, tan, pi, radians
from mathutils import Vector
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from architecture import _Prop

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
g = _Prop('Footpath', 0, 0)
rng = random.Random(24)


def soften(loop):
    for _ in range(2):
        loop = [tuple(a*(1-t) + b*t for a,b in zip(p,q))
                for p,q in zip(loop,loop[1:]+loop[:1]) for t in (.24,.76)]
    return loop


def extrude(poly, bottom, top, color):
    n = len(poly)
    faces = [(i, (i+1)%n, (i+1)%n+n, i+n) for i in range(n)]
    faces += [tuple(reversed(range(n))), tuple(range(n,n+n))]
    return g.mesh([(x,y,z) for z in (bottom,top) for x,y in poly],faces,(0,0,0),color)


def crown(x,y,z,w,d,h,color,n=9):
    verts, faces = [], []
    for j,(rad,dz) in enumerate(((.43,0),(.89,.10),(1,.35),(.85,.65),(.56,.9),(.23,1))):
        for i in range(n):
            a = 2*pi*(i/n + j*.016)
            rr = rad*(1+rng.uniform(-.061,.061))
            verts.append((x+w*rr*cos(a),y+d*rr*sin(a),z+h*dz))
            k = j*n+i
            if j:
                b = j*n+(i+1)%n
                faces.append((k-n,b-n,b,k))
    faces.extend([tuple(reversed(range(n))),tuple(range(5*n,6*n))])
    g.mesh(verts,faces,(0,0,0),color)


def branch(p,q,r):
    axis = Vector(q)-Vector(p)
    stem = g.cyl((Vector(p)+Vector(q))*.5, r, axis.length, '87634c', n=9, r2=r*.54)
    stem.rotation_euler = axis.to_track_quat('Z','Y').to_euler()


def fence(x,y,n):
    for i in range(n+1):
        g.box((x+i*.79,y,.30),(.105,.095,.61),'f9eed7',.006)
    for z in (.21,.47):
        g.box((x+.395*n,y-.055,z),(.79*n+.118,.061,.086),'fff4df',.005)


def flowers(x,y,color):
    for dx,dy,h in [(-.125,.05,.211),(.0,-.06,.184),(.121,.051,.262)]:
        px,py = x+dx, y+dy
        branch_end = (px,py,h)
        g.cyl((px,py,h*.5),.011,h,'52894e',n=5,b=0)
        for side in (-1,1):
            g.ball((px+side*.029,py,h*.43),(.032,.016,.07),'659e52',(0,.76*side,0))
        g.cyl(branch_end,.049,.062,color,n=7,r2=.073)
        g.cyl((px,py,h+.032),.032,.012,'f4ad3f',n=7)


def lilies(x,y,size):
    for dx,dy,rad,color in [(0,0,.20,'63a780'),(.38,.08,.131,'72b483'),(-.25,.27,.126,'7fbb89')]:
        u,v = x+dx*size,y+dy*size
        angle = rng.uniform(.04,2.66)
        loop = [(u+size*rad*cos(i*pi/6 + angle),v+size*rad*sin(i*pi/6 + angle)) for i in range(12)]
        extrude(loop+[(u,v)],-.374,-.354,color)


coast = soften([(-3.93,-.46),(-3.36,-1.32),(-2.29,-1.57),(-1.74,-1.26),
                (-.82,-1.58),(.05,-1.58),(.58,-1.29),(1.62,-1.63),
                (2.34,-1.42),(2.93,-1.65),(3.75,-.93),(3.39,-.45),
                (3.89,.44),(3.30,1.48),(2.47,1.82),(1.60,1.63),
                (.82,1.93),(-.46,1.52),(-1.32,1.62),(-2.3,1.84),(-3.44,1.65),(-3.64,.34)])
extrude([(x*1.064,y*1.107) for x,y in coast],-.42,-.375,'92cec4')
extrude([(x*1.018,y*1.044) for x,y in coast],-.39,-.20,'e6d2a3')
extrude(coast,-.24,0,'97c37d')
extrude(soften([(-3.57,.27),(-2.42,.47),(-1.73,.52),(-.72,1.25),
                (-1.93,1.56),(-2.96,1.64),(-3.39,1.22)]),-.07,.008,'82b672')
extrude(soften([(1.13,1.18),(1.76,.60),(3.39,.08),(3.45,.74),
                (2.83,1.46),(2.05,1.55)]),-.07,.009,'86b769')
extrude(soften([(-3.64,-.61),(-2.47,-1.46),(-1.18,-1.19),(-.97,-.71),
                (-1.85,-.5),(-3.18,-.39)]),-.06,.009,'8ebc6a')
extrude([(-2.60,-.61),(2.70,-.61),(2.95,-.40),(2.95,.41),
         (2.72,.61),(-2.61,.61),(-2.87,.39),(-2.87,-.38)],-.072,.016,'9ab3be')

# Blossoming tree and its companion shrubs.
fence(-2.74,1.19,2)
fence(.77,1.23,3)
branch((-2.83,.76,-.04),(-2.86,.76,1.63),.153)
branch((-2.83,.76,.81),(-3.28,.78,1.39),.081)
branch((-2.83,.76,.85),(-2.36,.72,1.32),.071)
crown(-2.83,.78,1.12,.89,.81,1.52,'ec95a3',11)
crown(-3.40,.60,1.16,.49,.55,.89,'e98799')
crown(-2.24,.46,1.20,.58,.57,1.0,'f2a2a9')
for x,y,w,h,c in [(-3.33,.51,.38,.62,'639f61'),(-3.05,.34,.29,.47,'76ad59'),
                  (-2.35,.89,.32,.45,'6ca45e'),(-1.98,.84,.19,.33,'83b95d'),
                  (2.68,1.16,.65,1.43,'619f65'),(2.22,.91,.40,.68,'82b258'),
                  (2.98,.65,.43,.83,'519461'),(3.39,.40,.22,.43,'79af5e'),
                  (2.83,-.85,.26,.38,'73ab60'),(3.05,-.81,.16,.30,'8bbc5b'),
                  (-2.42,-.99,.22,.37,'71a95a')]:
    crown(x,y,-.04,w,w*.87,h,c)

for x,y,col in [(-2.89,-.78,'fff8e6'),(-1.90,-1.1,'ffdb6f'),(-1.57,.90,'fff8e6'),
                (.58,-1.08,'fff8e6'),(1.35,.82,'ffdb6f'),(2.29,-1.02,'fff8e6'),
                (3.22,-.34,'ffdc68')]:
    flowers(x,y,col)
for x,y in [(-3.22,-.37),(-2.04,-.94),(-1.24,-1.02),(-.31,-1.27),
            (1.17,-1.07),(1.34,-.88),(2.06,-1.26),(2.22,-.88),
            (2.75,-1.19),(3.04,.13),(-.58,1.14),(.91,.99),(.25,.94),(1.74,.88)]:
    for side in (-1,1):
        blade = g.box((x+side*.04,y,.063),(.033,.025,rng.uniform(.12,.19)),
                      rng.choice(['73aa59','c0d77d','b2d373']),0)
        blade.rotation_euler.y = .5*side
for _ in range(16):
    px,py = rng.uniform(-3.1,-1.13),rng.uniform(-.61,.65)
    g.ball((px,py,.022),(.052,.036,.011),rng.choice(['f7b2ba','f89caa']),(0,0,px*py*5))

lilies(-2.50,-2.76,1.09)
lilies(-.72,-2.30,.82)
lilies(3.11,3.12,.82)

# Same ambient fill and solar illumination as the game board.
for mat in bpy.data.materials:
    if not mat.name.startswith('Campus.'):
        continue
    nodes, link = mat.node_tree.nodes, mat.node_tree.links.new
    nodes.clear()
    out = nodes.new('ShaderNodeOutputMaterial')
    emit = nodes.new('ShaderNodeEmission')
    emit.inputs[0].default_value = mat.diffuse_color
    emit.inputs[1].default_value = .58
    diffuse = nodes.new('ShaderNodeBsdfDiffuse')
    diffuse.inputs[0].default_value = mat.diffuse_color
    both = nodes.new('ShaderNodeAddShader')
    link(emit.outputs[0],both.inputs[0])
    link(diffuse.outputs[0],both.inputs[1])
    link(both.outputs[0],out.inputs[0])
    mat.cycles.emission_sampling = 'NONE'

def add(name,data):
    obj = bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj

cam = add('Camera',bpy.data.cameras.new('Camera'))
scene.camera = cam
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 8.60
direction = Vector((sin(radians(14)),-cos(radians(14)),tan(radians(25))))
cam.location = direction*20 + Vector((0,0,.99))
cam.rotation_euler = (-direction).to_track_quat('-Z','Y').to_euler()
scene.world = bpy.data.worlds.new('Sky')
scene.world.color = (0,0,0)
sun = add('Sun',bpy.data.lights.new('Sun','SUN'))
sun.data.energy = 1.67
sun.data.angle = .022
sun.data.color = (1,.981,.922)
sun.rotation_euler = Vector((.62,.18,-1.08)).to_track_quat('-Z','Y').to_euler()
scene.render.engine = 'CYCLES'
scene.view_settings.view_transform = 'Standard'
scene.cycles.samples = int(os.getenv('SPP',50))
scene.cycles.use_denoising = False
scene.cycles.max_bounces = 0
scene.render.film_transparent = True
width = int(os.getenv('PIX',2000))
scene.render.resolution_x = width
scene.render.resolution_y = round(width*.55)
scene.render.resolution_percentage = 100
out = os.path.abspath(os.getenv('OUT','public/intro.webp'))
scene.render.image_settings.file_format = 'WEBP' if out.endswith('.webp') else 'PNG'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 96
scene.render.filepath = out
bpy.ops.render.render(write_still=True)
