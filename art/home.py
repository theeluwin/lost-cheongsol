"""A walk past the pond with Munchi. Run from the project root with blender -b -P art/home.py."""
import bpy,os,sys,random,math
from mathutils import Vector
from math import pi,cos,sin
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from architecture import _Prop
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
g=_Prop('Midnight',0,0)
rng=random.Random(97)
def add(obj):
 scene.collection.objects.link(obj)
 return obj
def box(x,y,z,w,d,h,c,b=.012,t=0):
 return g.box((x,y,z),(w,d,h),c,b,(0,0,t))
def cyl(x,y,z,r,h,c,top=None,n=12):
 return g.cyl((x,y,z),r,h,c,r2=top,n=n)
def ball(x,y,z,s,c):
 return g.ball((x,y,z),s,c)
def prism(loop,a,b,c):
 n=len(loop)
 return g.mesh([(x,y,z) for z in [a,b] for x,y in loop],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],(0,0,0),c)
def rounded(loop):
 for _ in range(2):
  loop=[(x*(1-t)+u*t,y*(1-t)+v*t) for (x,y),(u,v) in zip(loop,loop[1:]+loop[:1]) for t in [.21,.79]]
 return loop
# Re-render just the foliage that can hide feet or a crossing animal.
# The rest of the diorama stays in the scene for the same shadows.
foliage={name:set() for name in ('porch','yard','nest','bed','reeds')}
def collect(branch,first):
 foliage[branch].update(list(scene.objects)[first:])
lanterns=[]
def light(x,y,z,power):
 lanterns.append((x,y,z,power))
coast=rounded([(-13.7,-5.9),(-12.5,-7.3),(-9.7,-7.95),(-6.7,-7.56),(-4.1,-8.4),(.35,-8.05),(4.25,-8.6),(9.5,-7.83),(11.1,-6.18),(11.24,-4.12),(13.3,-2.87),(12.61,1.9),(13.11,4.8),(10.45,8.99),(7.6,9.42),(4.7,8.48),(.1,8.94),(-4.42,8.14),(-8.88,10.08),(-12.32,9.6),(-13.42,6.84),(-12.68,3.8),(-14.04,1.22),(-13.03,-2)])
for k,z,a,c in [(1.05,-.61,-.48,'6479a8'),(1.02,-.48,-.25,'a792a8'),(1,-.25,0,'558e88')]:
 prism([(x*k,y*k) for x,y in coast],z,a,c)
def road(x,y,w,d,z=.015):
 w/=2;d/=2;t=.21
 prism([(x+a,y+b)for a,b in [(-w+t,-d),(w-t,-d),(w,-d+t),(w,d-t),(w-t,d),(-w+t,d),(-w,d-t),(-w,-d+t)]],z-.045,z,'dfc9b4')
# The main junctions are four columns by four rows. Each overlapping road
# has a distinct height so Cycles cannot produce seams at the corners.
def across(a,b,y,z=.015):road((a+b)/2,y,b-a+1.85,1.84,z)
def down(x,a,b):road(x,(a+b)/2,1.84,b-a+1.85,.018)
across(-10.6,8.5,-6.25)
across(-9.9,11.65,-2.1)
across(-9.9,8.5,2.3)
across(-9.9,-4,6.4)
down(-9.9,2.3,6.4)
down(-4,-6.25,6.4)
down(2.4,-6.25,2.3)
down(8.5,-6.25,5.85)
# Branch leading to the courtyard. This waterway is tucked under two
# crossings; wooden boards are animated in the matching projection.
def stream(x,y,w,d):
 for dx,dy,z,c in [(0,0,.027,'5e7084'),(-.24,-.24,.033,'2f5c83')]:
  box(x,y,z-.034,w+dx,d+dy,.068,c,.016)
stream(-7.,3.145,1.45,3.79)
# Meet the vertical arm inside its water surface, with no shared face.
box(-5.052,4.32,-.009,3.64,1.45,.066,'5e7084')
box(-5.221,4.32,.001,3.74,1.21,.07,'2f5c83')
for x,y,s in [(-7.12,3.67,1),(-6.91,4.78,-1),(-5.42,4.27,1),(-6.09,4.51,-1)]:
 box(x,y,.041,.43,.037,.013,'839bb4',.001)
 box(x+s*.13,y+.12,.04,.19,.03,.013,'6f9bb3',.001)
for x,y in [(-7,2.3),(-4,4.32)]:
 for s in [-1,1]:
  a=x+(.77*s if x==-7 else 0)
  b=y+(.77*s if x==-4 else 0)
  box(a,b,.05,.14 if x==-7 else 1.88,1.88 if x==-7 else .14,.083,'b18b70')
  for u in [-1,1]:
   px=a+(.87*u if x==-4 else 0); py=b+(.87*u if x==-7 else 0)
   cyl(px,py,.175,.096,.35,'916458',n=8)
   cyl(px,py,.331,.107,.06,'e1b571',n=8)
# Night market stall and a row of red paper lanterns
def lantern(x,y,z,r=.16):
 cyl(x,y,z,r,r*2.42,'ff8764',n=10)
 for s in [-1,1]:
  cyl(x,y,z+s*r*1.23,r*.73,.054,'763e42')
  cyl(x,y,z+s*r*.9,r*1.025,.023,'e65543')
 cyl(x,y,z+r*1.8,.012,r,'43314a')
 cyl(x,y,z-r*1.65,.025,.12,'d84d55')
def market():
 x=8.5
 box(x,3.21,.45,2.43,1.33,.89,'b15054',.05)
 box(x,3.05,.94,2.68,1.56,.11,'d17b56')
 for s in [-1,1]:
  for y in [2.56,3.91]:
   box(x+1.15*s,y,1.48,.09,.09,1.36,'633748')
  box(x+s*.61,2.25,.47,.4,.35,.08,'a6564e')
  cyl(x+s*.61,2.25,.23,.061,.43,'282743')
 box(x,3.82,1.43,2.32,.06,1.11,'fca35d')
 for i in range(4):
  cyl(x-.84+i*.44,2.71,1.09,.135,.15,'fff5ce',.192)
  cyl(x-.84+i*.44,2.71,1.17,.162,.02,'d36c48')
 for i in range(3):lantern(x-.82+i*.83,2.4,1.85,.142)
 box(x,3.23,2.37,2.94,1.99,.115,'ac3c4a',.03).rotation_euler.x=.21
 for i in range(5):
  box(x-1.16+.58*i,3.23,2.433,.57,2.0,.028,'d94553' if i%2==0 else 'ff956a').rotation_euler.x=.21
  box(x-1.16+.58*i,2.25,2.06,.57,.045,.28,'e05c56' if i!=2 else 'faac67')
 light(x,2.12,1.34,65)
count=len(scene.objects)
market()
for o in list(scene.objects)[count:]:o.location.y+=4.15
lanterns[-1]=(8.5,6.27,1.34,65)
# Hanok-inspired house. The two slopes curve up at the ends of the eaves.
def roof(x,y,z,w,d,h):
 for s in [-1,1]:
  for j in range(2):
   a=j*.5;b=a+.5
   dz=(.62 if j==0 else .38)*h
   v=z+h-dz/2-(0 if j==0 else .62*h)
   slope=-s*math.atan2(dz,d/4)
   length=math.hypot(dz,d/4)
   n=round(w/.184)
   for k in range(n):
    u=(k+.5)/n-.5
    rise=(2*u)**6*.24
    px=x+u*w;py=y+s*d*.25*(a+b)
    box(px,py,v+rise,w/n+.013,length+.06,.13,'293247').rotation_euler.x=slope
    tile=g.cyl((px,py,v+rise+.064),.071,length+.046,'556e9d',axis='y',n=9)
    tile.rotation_euler.x=pi/2+slope
    if j==1:
     ball(px,y+s*d*.5,z+rise+.059,(.074,.052,.074),'7085af')
 box(x,y,z+h+.1,w+.1,.22,.2,'51648a',.04)
 for s in [-1,1]:box(x+s*w*.48,y,z+h+.21,.46,.23,.17,'7787b1',.04).rotation_euler.y=-.36*s
count=len(scene.objects)
for x,y,w,d,h in [(-4.66,3.69,4.29,2.55,2.09),(-1.91,4.07,2.1,1.61,1.53)]:
 box(x,y,.14,w+.3,d+.29,.31,'708399')
 box(x,y,h/2,w,d,h,'cfb290')
 f=y-d/2
 for k in range(4):
  a=x+w*((k+.5)/4-.5)
  box(a,f-.027,h*.55,w*.215,.08,h*.57,'ffce70')
  box(a,f-.08,h*.55,.034,.048,h*.57,'94614d')
  for j in [-1,1]:box(a,f-.08,h*(.55+j*.12),w*.216,.05,.042,'8f5544')
 for j in range(5):box(x+w*(j/4-.5),f-.06,h*.54,.105,.155,h,'784843')
 box(x,f-.07,h*.24,w+.2,.16,.12,'a56551')
 box(x,f-.07,h-.088,w+.26,.14,.14,'7e4b51')
 roof(x,y,h+.13,w+.51,d+.65,.71 if w>3 else .44)
x=-4.66
box(x,2.42,1.09,.86,.29,1.76,'803f40')
box(x,2.23,1.24,.64,.11,.86,'ffae52')
for i in [-1,0,1]:box(x+i*.16,2.166,1.24,.036,.04,.86,'965542')
ball(x+.31,2.2,.69,.058,'ffc95e')
for s in [-1,1]:lantern(x+1.91*s,2.12,1.61)
box(x,2.17,.12,1.27,.43,.19,'cfa78c');light(x,1.79,1.5,74)
for o in list(scene.objects)[count:]:
 o.location.x-=5.24
 o.location.y+=4.76
lanterns[-1]=(-9.9,6.55,1.5,80)
def tree(x,y,h,c):
 cyl(x,y,.33*h,.056*h,.65*h,'523c50',.024*h,8)
 for j,k in enumerate([.42,.63,.80]):
  cyl(x,y,k*h,(.28-j*.05)*h,.48*h,c,.02*h,9)
def lamp(x,y):
 cyl(x,y,.82,.065,1.64,'363755')
 cyl(x,y,.16,.134,.31,'333454')
 cyl(x,y,1.66,.195,.4,'ffda85',.217,6)
 cyl(x,y,1.99,.29,.22,'353654',.044,6)
 cyl(x,y,1.47,.215,.085,'3e4261')
 light(x,y,1.54,76)
for x,y in [(-11.8,4.44),(-5.62,6.84),(-10.29,-5.05),(11.78,-.61),(10.83,3.55),(6.74,5.61)]:lamp(x,y)
for x,y,h in [(-12.43,6.5,2.75),(-12.18,5.7,1.88),(-6.02,7.5,1.97),(-4.6,7.83,2.71),(-3.46,7.51,1.87),(-2.13,6.66,3.56),(-.73,6.91,2.77),(3.54,6.4,3.61),(4.82,6.93,2.9),(6.07,6.86,1.74),(10.81,6.24,2.15),(11.27,5.84,3.0),(12.0,4.15,1.86),(11.65,.81,2.67),(10.62,.82,1.75),(10.19,-5.56,1.95),(-11.93,1.92,2.91),(-12.78,1.35,1.91),(-11.32,-.12,1.67),(-12.58,-4.14,2.8),(-11.88,-4.89,1.71)]:
 tree(x,y,h,rng.choice(['245e64','438273','345a6c']))
def pond(x,y,w,d):
 for k,z,c in [(1.075,.011,'40757e'),(1,.021,'3c7398')]:
  prism([(x+cos(i*pi/12)*w*k,y+sin(i*pi/12)*d*k) for i in range(24)],0,z,c)
 for j in range(10):
  a=j*.26+.48
  cyl(x+w*.83*cos(a),y+d*.81*sin(a),.038,rng.uniform(.08,.18),.023,'66a694',n=8)
 for j in range(6):box(x+.26*sin(j*1.65),y+.14*j-.52,.036,.56-.06*j,.03,.011,'acd0ce')
pond(5.51,.09,1.81,.96)
# A circular fountain in the centre of the south garden.
x,y=5.46,-4.18
cyl(x,y,.061,1.01,.12,'546589',n=14)
cyl(x,y,.144,1.09,.09,'96abc5',n=14)
cyl(x,y,.192,.93,.034,'3d86af',n=14)
cyl(x,y,.39,.23,.38,'7993ad',.16)
cyl(x,y,.59,.36,.26,'8fa5c0',.53)
cyl(x,y,.73,.48,.048,'4a97b3')
ball(x,y,.816,(.139,.139,.158),'76becf')
for i in range(6):
 a=i*pi/3
 for j in range(6):
  k=j/6;r=.468+.29*k**.55
  cyl(x+r*cos(a),y+r*sin(a),.718-.59*k,.032,.115,'80c2cf',n=7)
 ball(x+.74*cos(a),y+.74*sin(a),.214,(.102,.087,.07),'cdebea')
for i in [-1,1]:
 for j in [-1,1]:
  ball(x+i*1.403,y+j*.53,.132,(.357,.305,.279),'528579')
pond(-.76,-4.21,1.78,.98)
# The inner garden beds are low so the path behind stays visible.
flower_bed=len(scene.objects)
for x,y,h in [(-1.57,.24,.89),(-.68,.13,.66),(.11,.27,1.04)]:
 cyl(x,y,.13,.078,.27,'704738',n=8)
 for a in [-.25,.24]:
  ball(x+a,y,h*.39,(.49,.46,.39),'3c786a')
 ball(x,y,h*.64,(.482,.459,.425),'538776')
 for j in range(4):
  a=j*1.49
  ball(x+.413*cos(a),y+.403*sin(a),h*.69+.14*sin(2*a),(.081,.075,.088),'e9bda9' if j%2 else 'ffd7d2')
collect('bed',flower_bed)
pond(-7.73,-4.19,2.38,.96)
pond(1.26,5.18,1.47,1.33)
for x,y in [(5.29,.1),(5.94,.36),(-7.38,-4.22),(.81,4.97),(1.77,5.47)]:
 for j in range(6):
  a=j*pi/3
  ball(x+.092*cos(a),y+.092*sin(a),.108,(.083,.083,.123),'f9bfd2' if j%2==0 else 'f4adbe')
 ball(x,y,.179,.079,'ffda85')
# Warm little sparks over the water lure her towards the quiet pier.
for x,y in [(-7.73,-4.19),(-.76,-4.21),(1.26,5.18),(5.51,.09)]:
 for j in range(6):
  a=x+rng.uniform(-1.46,1.46); b=y+rng.uniform(-.61,.61)
  ball(a,b,rng.uniform(.2,.88),.047,'ffda85')
for x,y,n in [(-10.73,-7.43,4),(-.84,-7.56,3),(5.94,-7.57,2),(1.92,3.72,3),(-12.15,3.94,1)]:
 for j in range(n+1):box(x+j,y,.32,.128,.128,.64,'8996ab')
 for z in [.23,.51]:box(x+n*.5,y,z,n,.071,.086,'8b9bad')
# A lit rail catches the eye at the end of the south walk.
for i in range(4):
 box(-11.67,-7.24+i*.67,.34,.12,.12,.68,'8297b6')
 ball(-11.67,-7.24+i*.67,.733,.087,'ffda85')
for h in [.22,.51]:box(-11.67,-6.235,h,.072,2.07,.096,'a1aebb')
for x,y in [(-11.91,-6.62),(-10.54,-3.99),(-12.36,-2.14),(-10.02,.65),(-8.62,.41),(-7.48,.85),(-5.86,1.13),(-12.31,3.32),(-10.97,5.62),(-8.24,3.93),(-5.71,5.57),(-2.64,4.89),(-1.21,5.41),(-2.37,-7.51),(3.12,-7.6),(4.28,-7.67),(7.74,-7.51),(9.92,-6.31),(10.54,-4.79),(11.68,-.49),(10.03,1.63),(6.15,4.11),(5.39,4.8),(3.95,5.59),(3.86,-4.18)]:
 shrubs=len(scene.objects)
 for j in range(4):
  w=rng.uniform(.22,.52)
  ball(x+rng.uniform(-.46,.46),y+rng.uniform(-.29,.27),w*.41,(w,w*.92,w*.88),rng.choice(['41796c','346f69','699588']))
 if x==-5.71:collect('porch',shrubs)
 if x==-5.86:collect('nest',shrubs)
 if x in [-10.97,-8.24,-8.62,-7.48,-10.02]:collect('yard',shrubs)
for x,y in [(-8.72,-8.76),(-7.19,-8.88),(-6.41,-8.61),(1.71,-9.18),(8.18,-8.84),(10.61,-7.71),(13.61,1.15),(-14.32,-2.8)]:
 for j in range(3):cyl(x+rng.uniform(-.46,.46),y+rng.uniform(-.26,.26),-.462,rng.uniform(.12,.27),.031,'387883',n=10)
# Clumps of pale flowers and low islands of soft colour
for x,y,s in [(-10.83,-7.52,.32),(-9.06,-4.81,.23),(-4.92,-7.65,.29),(3.31,-7.6,.31),(-.22,-7.48,.28),(8.34,-7.47,.35),(-8.9,3.82,.26),(-11.61,.34,.54),(10.1,-4.21,.43),(10.64,1.42,.45),(-2.41,.34,.29),(4.08,3.82,.28),(6.81,-.47,.21),(-5.68,-4.75,.23),(-1.8,3.9,.39),(7.03,4.23,.29),(-1.57,5.77,.3)]:
 for j in range(6):
  a=x+rng.uniform(-s,s);b=y+rng.uniform(-s,s)
  for k in [-1,1]:
   v=box(a+.05*k,b,.097,.048,.048,.201,'70a997')
   v.rotation_euler.y=k*.51
  if j%2:ball(a,b,.221,(.074,.071,.071),rng.choice(['bae9ff','efc1de','ffedc7']))
for x,y in [(-10.91,-4.51),(-8.73,4.08),(-2.03,-7.66),(1.5,-7.69),(7.53,-7.53),(4.66,4.65),(-9.67,.48),(-2.,4.77),(10.61,.21)]:
 prism(rounded([(x+cos(k*pi/6)*(1.42+rng.uniform(-.16,.16)),y+sin(k*pi/6)*.46) for k in range(12)]),-.12,.006,'427771')
# A child-sized play yard, a doghouse and paw prints at the west end.
x,y=-9.43,-.36
box(x,y,.365,1.04,.8,.73,'dc9350',.045)
g.prism((x,y,.72),[(-.52,0),(.52,0),(0,.42)],.8,'dc9350')
for t in [-1,1]:
 box(x+t*.31,y,.94,.84,1.07,.12,'e0654c',.02).rotation_euler.y=.682*t
box(x,y-.41,.21,.48,.043,.42,'49394a')
g.cyl((x,y-.41,.416),.24,.044,'49394a','y')
box(x,y-.45,.831,.33,.055,.101,'fff1c2')
for t in [-1,1]:
 for k in [-1,1]:ball(x+t*.162,y-.45,.83+k*.057,.064,'fff1c2')
def footprint(x,y,a):
 ball(x,y,.023,(.106,.117,.009),'aa8a84')
 for j in [-1,0,1]:
  u=.125-.027*abs(j);v=j*.099
  ball(x+cos(a)*u-sin(a)*v,y+sin(a)*u+cos(a)*v,.023,(.044,.044,.009),'aa8a84')
for k in range(5):
 footprint(-8.76+.42*k,-2.27+.23*(k%2),pi)
 footprint(-4.13+.26*(k%2),-3.32-.44*k,-pi/2)
# Explicit hidden nest on a dry bank between the playground and the bridge.
hideout=len(scene.objects)
for j in range(5):
 a=-6.28+.36*j
 ball(a,.67,.24,(.46,.32,.4 if j%2==0 else .32),'4d8c6d')
for j in range(13):
 flower=len(scene.objects)
 a=-5.82+.66*cos(j*1.93);b=.09+.33*sin(j*1.33)
 box(a,b,.18,.038,.041,.34,'416847')
 for k in [-1,1]:
  box(a+.046*k,b,.148,.048,.05,.29,'7db276').rotation_euler.y=k*.50
 ball(a,b,.338,(.084,.084,.097),'dea559')
 if j in (0,3,4,7,8,9):collect('reeds',flower)
collect('nest',hideout)
foliage['nest'].difference_update(foliage['reeds'])
for m in bpy.data.materials:
 col=tuple(m.diffuse_color)
 nodes=m.node_tree.nodes;link=m.node_tree.links.new;nodes.clear()
 out=nodes.new('ShaderNodeOutputMaterial')
 emit=nodes.new('ShaderNodeEmission')
 lit=m.name[7:] in ['ff8764','ffce70','ffd262','ffae52','ffda85','fca35d']
 emit.inputs[0].default_value=col if lit else tuple(c*k for c,k in zip(col,[.475,.565,.98,1]))
 emit.inputs[1].default_value=1.12 if lit else .62
 if not lit:
  # A warm pool around each lamp, baked as radial squared falloff for crisp low-poly shading.
  xyz=nodes.new('ShaderNodeNewGeometry').outputs['Position']
  tint=tuple(c*k for c,k in zip(col,[.475,.565,.98,1]))
  prev=None
  for x,y,z,power in lanterns:
   dist=nodes.new('ShaderNodeVectorMath');dist.operation='DISTANCE'
   link(xyz,dist.inputs[0]);dist.inputs[1].default_value=(x,y,z*.65)
   fall=nodes.new('ShaderNodeMapRange');fall.clamp=True
   fall.inputs[1].default_value=.1
   fall.inputs[2].default_value=2.75 if power>70 else 2.13
   fall.inputs[3].default_value=1.37
   fall.inputs[4].default_value=0
   link(dist.outputs['Value'],fall.inputs[0])
   acc=nodes.new('ShaderNodeMath');acc.operation='MULTIPLY_ADD'
   link(fall.outputs[0],acc.inputs[0]);link(fall.outputs[0],acc.inputs[1])
   if prev:link(prev,acc.inputs[2])
   else:acc.inputs[2].default_value=0
   prev=acc.outputs[0]
  warmth=nodes.new('ShaderNodeMixRGB');warmth.blend_type='ADD'
  warmth.inputs[1].default_value=tint
  warmth.inputs[2].default_value=tuple(c*k for c,k in zip(col,[1.57,.73,.125,1]))
  link(prev,warmth.inputs[0]);link(warmth.outputs[0],emit.inputs[0])
 diff=nodes.new('ShaderNodeBsdfDiffuse');diff.inputs[0].default_value=col
 both=nodes.new('ShaderNodeAddShader');link(emit.outputs[0],both.inputs[0]);link(diff.outputs[0],both.inputs[1]);link(both.outputs[0],out.inputs[0])
 m.cycles.emission_sampling='NONE'
cam=add(bpy.data.objects.new('Camera',bpy.data.cameras.new('cam')))
scene.camera=cam
cam.data.type='ORTHO';cam.data.ortho_scale=35.0
cam.location=Vector((.435,-.9,.77))*22+Vector((0,0,.62))
cam.rotation_euler=Vector((-.435,.90,-.77)).to_track_quat('-Z','Y').to_euler()
scene.world=bpy.data.worlds.new('Sky');scene.world.use_nodes=True
bg=scene.world.node_tree.nodes['Background'];bg.inputs[0].default_value=(0,0,0,1);bg.inputs[1].default_value=.85
sun=add(bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN')))
sun.data.energy=1.10;sun.data.angle=.022;sun.data.color=(.44,.77,1)
sun.rotation_euler=Vector((.62,.18,-1.08)).to_track_quat('-Z','Y').to_euler()
scene.render.engine='CYCLES'
scene.view_settings.view_transform='Standard'
scene.view_settings.exposure=0
scene.cycles.samples=int(os.getenv("SPP",36));scene.cycles.use_denoising=False
scene.cycles.max_bounces=0;scene.cycles.diffuse_bounces=2
scene.render.film_transparent=True
w=int(os.getenv("PIX",4200))
scene.render.resolution_x=w;scene.render.resolution_y=round(w*.71)
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP' if os.getenv('OUT','public/home.webp').endswith('webp') else 'PNG'
scene.render.image_settings.quality=97
scene.render.filepath=os.path.abspath(os.getenv('OUT','public/home.webp'))
if os.getenv('COVER'):
 # Single-camera crops in full resolution, transparent except where the
 # named plants are visible. Copy logged crop extents to night.mjs if edited.
 from bpy_extras.object_utils import world_to_camera_view
 bpy.context.view_layer.update()
 scene.render.use_border=scene.render.use_crop_to_border=True
 h=scene.render.resolution_y
 for name,group in foliage.items():
  if os.getenv('COVER') not in ('all',name):continue
  for o in scene.objects:
   if o.type=='MESH':o.is_holdout=o not in group
  xy=[world_to_camera_view(scene,cam,o.matrix_world @ Vector(p)) for o in group for p in o.bound_box]
  l=math.floor(min(p.x for p in xy)*w)-3
  r=math.ceil(max(p.x for p in xy)*w)+3
  t=math.floor(min(1-p.y for p in xy)*h)-3
  b=math.ceil(max(1-p.y for p in xy)*h)+3
  scene.render.border_min_x=(l+.1)/w
  scene.render.border_max_x=(r+.1)/w
  scene.render.border_min_y=(h-b+.1)/h
  scene.render.border_max_y=(h-t+.1)/h
  print('CROP',name,len(group),l,t,r-l,b-t,flush=True)
  scene.render.filepath=os.path.abspath(os.path.join(os.getenv('OUTDIR','public'),'home-'+name+'.webp'))
  bpy.ops.render.render(write_still=True)
else:
 bpy.ops.render.render(write_still=True)
