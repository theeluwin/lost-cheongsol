import bpy,os,sys,random,math
from mathutils import Vector
from math import pi,cos,sin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from hall import build_architecture
from architecture import _Prop
bpy.ops.wm.read_factory_settings(use_empty=True)
r=random.Random(12)
scene=bpy.context.scene
def add(obj):
 scene.collection.objects.link(obj)
 return obj
g=_Prop('Garden',0,0)
def box(x,y,z,w,d,h,c,b=0,t=0):
 return g.box((x,y,z),(w,d,h),c,b,(0,0,t))
def ball(x,y,z,s,c):
 return g.ball((x,y,z),s,c)
def cylinder(x,y,z,rad,h,c,top=None,n=16):
 return g.cyl((x,y,z),rad,h,c,n=n,r2=top)
def prism(poly,z0,z1,c):
 n=len(poly)
 return g.mesh([(x,y,z) for z in [z0,z1] for x,y in poly],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],(0,0,0),c)
def soften(loop,count):
 for j in range(count):
  loop=[tuple(a*(1-t)+b*t for a,b in zip(p,q))for p,q in zip(loop,loop[1:]+loop[:1]) for t in [.24,.76]]
 return loop
def patch(loop,z,c):return prism(soften(loop,2),z-.03,z,c)
r=random.Random(34)
coast=soften([(-8.65,-3.7),(-7.69,-4.96),(-4.6,-4.45),(-2.59,-5.1),(-1.4,-4.46),(1.59,-4.57),(3.05,-5.52),(5.33,-5.46),(8.8,-4.4),(8.4,-2.16),(8.2,-.4),(9.37,2.4),(8.34,4.82),(6.35,5.84),(2.4,5.44),(-.66,5.66),(-2.9,4.96),(-8.44,5.13),(-8.8,3.34),(-8.36,.12),(-9.12,-1.99)],2)
prism([(x*1.046,y*1.065) for x,y in coast],-.56,-.49,'9ed8ce')
prism([(x*1.012,y*1.022) for x,y in coast],-.51,-.27,'e6d2a3')
prism(coast,-.32,0,'97c37d')
def path(x,y,w,d,h):
 v=w/2;u=d/2;t=.18
 return prism([(x+a,y+b) for a,b in [(-v+t,-u),(v-t,-u),(v,-u+t),(v,u-t),(v-t,u),(-v+t,u),(-v,u-t),(-v,-u+t)]],h-.05,h,'9ab3be')
path(-.14,-2.64,14.62,1.49,.016)
path(-1.62,1.68,11.14,1.49,.016)
path(-2.24,-.48,1.38,3.23,.018)
patch([(-8.4,-1.27),(-6.9,-1.68),(-4.18,-.54),(-3.4,.97),(-7.71,.87)],.009,'82b572')
patch([(-8.10,1.8),(-6.05,3.31),(-4.23,2.93),(-2.1,4.75),(-7.24,4.64)],.007,'86bc6f')
patch([(-1.36,3.08),(.88,2.38),(1.9,3.3),(1.24,5.1),(-1.84,5)],.007,'86ba68')
patch([(4.11,1.28),(6.38,.34),(7.98,.77),(8.59,4.22),(5.98,5.28)],.007,'83ba68')
patch([(-1.5,-1.63),(2.18,-1.5),(4.1,.83),(-.98,.75)],.008,'88bf70')
patch([(1.83,-3.64),(3.64,-5.24),(6.25,-5.1),(7.18,-3.67)],.011,'88bf70')
def fence(x,y,n,dir=0):
 for j in range(n+1):
  u=x+cos(dir)*j;v=y+sin(dir)*j
  box(u,v,.323,.108,.108,.67,'f9eed7',.008)
 for a in [.225,.51]:box(x+cos(dir)*n*.5,y+sin(dir)*n*.5,a,n+.11,.068,.091,'fff4df',0,dir)
fence(-7.48,4.55,5);fence(5.9,4.96,2)
fence(-8,-1.6,4,pi/2);fence(7.99,-3.18,4,pi/2)
fence(-5.78,-4.11,3);fence(3.63,-4.14,3)
def bench(x,y):
 for a in [-.87,.87]:
  for d in [-.2,.2]:box(x+a,y+d,.245,.105,.115,.48,'405f61',.03)
  box(x+a,y+.22,.622,.085,.085,.83,'405f61',.02)
  box(x+a,y,.42,.12,.68,.09,'486466',.02)
 for a in [-.21,0,.21]:box(x,y+a,.478,2.23,.193,.091,'ba7149',.025)
 for a in [.725,.953]:box(x,y+.205,a,2.23,.11,.19,'c57849',.023)
bench(-6.17,2.8)
def lamp(x,y,h):
 for z,w,d,col in [(.12,.123,.24,'3b5a60'),(.288,.092,.078,'f6bf5b'),(h/2,.048,h,'315265'),(h-.22,.172,.105,'335465'),(h,.147,.35,'ffedaa'),(h+.18,.21,.075,'304c59')]:
  cylinder(x,y,z,w,d,col,n=8)
 cylinder(x,y,h+.31,.23,.225,'456975',.052,8);ball(x,y,h+.44,.055,'f8c25c')
 for a in range(4):cylinder(x+cos(pi*a/2)*.132,y+sin(pi*a/2)*.132,h,.017,.37,'41535b')
lamp(-5.44,-.25,1.65);lamp(4.55,-1.32,1.62);lamp(.79,2.85,1.67)
def crown(x,y,z,w,h,c,n=10):
 v=[];f=[]
 for j,(rad,dz) in enumerate([(.43,.00),(.89,.10),(1,.35),(.85,.65),(.56,.9),(.23,1)]):
  for i in range(n):
   a=2*pi*i/n
   rr=w*rad*(1+r.uniform(-.042,.042))
   v.append((x+rr*cos(a),y+rr*sin(a),z+h*dz))
   k=j*n+i
   if j:
    b=j*n+(i+1)%n; f.append((k-n,b-n,b,k))
 f.extend([tuple(reversed(range(n))),tuple(range(5*n,6*n))])
 return g.mesh(v,f,(0,0,0),c)
def tree(x,y,h,c,aspect=1):
 cylinder(x,y,.31*h,.063*h,h*.63,'856451',.035*h,9)
 for side in [-1,1]:
  branch=cylinder(x+side*.092*h,y,.466*h,.029*h,h*.32,'856451',.015*h,7)
  branch.rotation_euler.y=.77*side
 crown(x,y,h*.424,h*.325*aspect,h*.576,c,11)
for args in [(-6.92,3.90,3.45,'de909a',1.12),(-4.15,4.05,2.64,'6da65d',.92),(-.63,4.28,3.75,'559d69'),(6.98,3.37,3.33,'69a965',1.16),(-7.03,.13,2.93,'659f5c',1.08),(7.24,1.72,2.19,'91b554',.91)]:
 tree(*args)
for x,y,w in [(-7.54,-.76,.56),(-6.74,-.95,.32),(-5.37,.16,.48),(-4.56,.26,.33),(-3.59,3.43,.5),(-2.9,3.48,.34),(-.41,3.24,.48),(.43,3.56,.59),(1.2,3.73,.47),(5.8,2.72,.47),(6.32,1.88,.54),(6.82,1.61,.33),(7.42,.87,.56),(4.64,.14,.57),(4.09,-.15,.43),(-.76,-.96,.41),(-.81,-.48,.28),(6.6,-3.97,.28),(-7.71,-3.45,.42),(-7.19,-3.91,.28),(2.59,-4.12,.41),(3.24,-4.26,.47)]:
 crown(x,y,-.08,w,w*1.4,r.choice(['669f56','4f965c','579e6a','75ae56']),8)
p=soften([(.05,-.99),(1.01,-1.51),(2.47,-1.27),(3.38,-1.31),(3.92,-.27),(3.36,.52),(2.14,.64),(1.86,.16),(.29,.32)],2)
prism(p,-.08,.017,'6eb4ad')
prism([(1.96+(x-1.96)*.954,-.5+(y+.5)*.9) for x,y in p],-.03,.023,'86cacc')
for x,y in [(.68,-.39),(1.02,-.5),(2.87,-.14),(3.21,-.18),(2.86,-.43)]:
 cylinder(x,y,.039,.14,.02,'659d63',n=10)
for x,y,s in [(2.13,-.75,1),(1.59,-.73,.57)]:
 ball(x,y,.04+s*.096,(.258*s,.149*s,.136*s),'fffaf1')
 ball(x+.16*s,y-.012*s,.04+s*.3,.126*s,'fffaf1')
 box(x+.283*s,y-.016*s,.04+s*.279,.152*s,.11*s,.046*s,'e99236',.009)
 ball(x+.194*s,y-.133*s,.04+s*.32,.021*s,'302d32')
for x,y in [(1.27,-1.16),(2.16,-.32),(2.48,-1.12),(.61,-.91)]:
 box(x,y,.041,.26,.029,.009,'c5e8dc')
patch([(-3.1,.06),(-2.47,-.27),(-1.39,.06),(-1.45,.6),(-2.02,.56),(-2.69,.88),(-3.08,.41)],.028,'99cccf')
for x in [-3.47,-1.01]:
 cylinder(x,.28,.136,.113,.268,'3d6977')
 cylinder(x,.28,.26,.149,.112,'315966')
 cylinder(x,.28,.335,.10,.07,'efb345')
for i in range(140):
 x=r.uniform(-7.8,7.79);y=r.uniform(-4.1,4.4)
 if abs(y+2.64)<.88 or (-7.66<x<4.35 and abs(y-1.68)<.89) or (-3.37<x<-1 and y<1.55) or (0<x<4.17 and -1.54<y<.61):continue
 if i%3:
  for j in range(2):
   b=box(x+.08*j,y,.071,.037,.035,.14,r.choice(['7aa858','c0d678','b6d577']))
   b.rotation_euler.y=(j-.5)*1.14
 else:
  for j in range(3):
   px=x+.14*j;py=y+r.uniform(-.12,.12)
   cylinder(px,py,.116,.012,.228,'5a9455',n=5)
   cylinder(px,py,.23,.055,.064,'fffae5' if i%2==0 else 'ffd666',.068,7)
for x,y in [(-8,-5.32),(-6.1,-6.6),(-5.34,-6.24),(-2.05,-5.93),(-1.6,-6.57),(2.96,6.62),(6.86,5.82),(9.32,1.33),(-9,-4.27),(7.65,-5.36)]:
 for j in range(3):
  cylinder(x+r.uniform(-.44,.44),y+r.uniform(-.23,.23),-.462,r.uniform(.12,.254),.031,r.choice(['70ae85','85be90']),n=9)
build_architecture()
for material in bpy.data.materials:
 col=tuple(material.diffuse_color)
 material.use_nodes=True
 nodes=material.node_tree.nodes;link=material.node_tree.links.new
 nodes.clear()
 out=nodes.new('ShaderNodeOutputMaterial')
 emit=nodes.new('ShaderNodeEmission');emit.inputs[0].default_value=col;emit.inputs[1].default_value=.58
 diff=nodes.new('ShaderNodeBsdfDiffuse');diff.inputs[0].default_value=col
 both=nodes.new('ShaderNodeAddShader')
 link(emit.outputs[0],both.inputs[0]);link(diff.outputs[0],both.inputs[1]);link(both.outputs[0],out.inputs[0])
 material.cycles.emission_sampling='NONE'
cam=add(bpy.data.objects.new('Camera',bpy.data.cameras.new('cam')))
scene.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=20.30
cam.location=Vector((.435,-.9,.77))*22+Vector((0,0,.62))
cam.rotation_euler=Vector((-.435,.90,-.77)).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Sky');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(0,0,0,1);bg.inputs[1].default_value=.85
sun=add(bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')))
sun.data.energy=1.67;sun.data.angle=.022;sun.data.color=(1,.981,.922)
sun.rotation_euler=Vector((.62,.18,-1.08)).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=0
scene.cycles.samples=int(os.getenv("SPP",4));scene.cycles.use_denoising=False
scene.cycles.max_bounces=0;scene.cycles.diffuse_bounces=2
scene.render.film_transparent=True
w=int(os.getenv('PIX',1200))
scene.render.resolution_x=w;scene.render.resolution_y=round(w*.71)
scene.render.resolution_percentage=100
scene.render.image_settings.file_format="WEBP" if os.getenv("OUT","public/campus.webp").endswith("webp") else "PNG"
scene.render.image_settings.quality=97
scene.render.filepath=os.path.abspath(os.getenv('OUT','public/campus.webp'))
bpy.ops.render.render(write_still=True)
