"""Use MAP=library, MAP=post (foreground), or MAP=studio with blender -b -P art/day_maps.py."""
import bpy,os,sys,random,math
from mathutils import Vector
from math import pi,cos,sin
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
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

variant=os.getenv('MAP','library')
assert variant in ('library','post','studio')
r=random.Random(93 if variant=='studio' else 145)
def streets(edges,radius=.87):
 # Union axis-aligned paths before smoothing. The loops include holes,
 # so islands of grass are not painted over at the intersections.
 from mathutils.geometry import tessellate_polygon
 rects=[(min(x,X)-radius,min(y,Y)-radius,max(x,X)+radius,max(y,Y)+radius) for x,y,X,Y in edges]
 xs=sorted({x for a,b,c,d in rects for x in [a,c]})
 ys=sorted({y for a,b,c,d in rects for y in [b,d]})
 border=set()
 for x,X in zip(xs,xs[1:]):
  for y,Y in zip(ys,ys[1:]):
   if not any(a<=x and X<=c and b<=y and Y<=d for a,b,c,d in rects):continue
   corners=[(x,y),(X,y),(X,Y),(x,Y)]
   for a,b in zip(corners,corners[1:]+corners[:1]):
    if (b,a) in border:border.remove((b,a))
    else:border.add((a,b))
 next_pt=dict(border)
 loops=[]
 while next_pt:
  p=min(next_pt)
  loop=[]
  while p in next_pt:
   loop.append(p)
   p=next_pt.pop(p)
  loop=[b for a,b,c in zip(loop[-1:]+loop[:-1],loop,loop[1:]+loop[:1]) if a[0]!=c[0] and a[1]!=c[1]]
  points=[]
  for a,b,c in zip(loop[-1:]+loop[:-1],loop,loop[1:]+loop[:1]):
   def inset(v):
    t=min(.42,.36/math.dist(v,b))
    return tuple(x+(y-x)*t for x,y in zip(b,v))
   u,v=inset(a),inset(c)
   for i in range(6):
    f=i*.2
    points.append(Vector([*((1-f)**2*p+2*f*(1-f)*q+f*f*r for p,q,r in zip(u,b,v)),.017]))
  loops.append(points)
 faces=tessellate_polygon(loops)
 vs=[v[:] for loop in loops for v in loop]
 g.mesh(vs,[tuple(tri) for tri in faces],(0,0,0),'9db6c3')

def meadow(points,colors):
 for i,(x,y,rx,ry) in enumerate(points):
  patch([(x+rx*d*cos(a*pi/4),y+ry*d*sin(a*pi/4)) for a,d in enumerate([1,.98,.85,.88,.87,1.08,.95,1.02])],.005,colors[i%len(colors)])

def garden(x,y,w,h,palette):
 for i in (-1,1):
  box(x,y+i*h*.5,.167,w+.36,.38,.367,'759243',.16)
  box(x+i*w*.5,y,.178,.366,h,.386,'729343',.15)
 for k in range(round(w/.52)):
  for j in range(round(h/.52)):
   flowers(x-.5*w+.35+.52*k,y-.5*h+.3+.52*j,r.choice(palette))

def hedge_curve(x,y,dx,dy,colors):
 n=round(math.hypot(dx,dy)/.51)
 for i in range(n):
  crown(x+dx*i/n,y+dy*i/n,-.045,.36+r.random()*.09,.47+r.random()*.16,r.choice(colors))

def greenery(roads,palette,bounds=(-11.6,-6.8,11.6,6.65)):
 for i in range(215):
  x=r.uniform(bounds[0],bounds[2]);y=r.uniform(bounds[1],bounds[3])
  if any(min(a,c)-1.43<x<max(a,c)+1.18 and min(b,d)-1.38<y<max(b,d)+1.28 for a,b,c,d in roads):continue
  if i%4==0:flowers(x,y,r.choice(palette))
  else:grass(x,y)

def fence(x,y,n,dir=0):
 for j in range(n+1):
  u=x+cos(dir)*j;v=y+sin(dir)*j
  box(u,v,.323,.108,.108,.67,'f9eed7',.008)
 for a in [.225,.51]:box(x+cos(dir)*n*.5,y+sin(dir)*n*.5,a,n+.11,.068,.091,'fff4df',0,dir)

def lamp(x,y,h):
 for z,w,d,col in [(.12,.123,.24,'3b5a60'),(.288,.092,.078,'f6bf5b'),(h/2,.048,h,'315265'),(h-.22,.172,.105,'335465'),(h,.147,.35,'ffedaa'),(h+.18,.21,.075,'304c59')]:
  cylinder(x,y,z,w,d,col,n=8)
 cylinder(x,y,h+.31,.23,.225,'456975',.052,8);ball(x,y,h+.44,.055,'f8c25c')
 for a in range(4):cylinder(x+cos(pi*a/2)*.132,y+sin(pi*a/2)*.132,h,.017,.37,'41535b')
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

def island(points,tint):
 coast=soften(points,2)
 prism([(x*1.046,y*1.065) for x,y in coast],-.56,-.49,'9ed8ce')
 prism([(x*1.012,y*1.022) for x,y in coast],-.51,-.27,'e6d2a3')
 prism(coast,-.32,0,tint)

def flowers(x,y,color='fff3ca',n=3):
 for i in range(n):
  a=x+i*.126;b=y+r.random()*.18
  h=r.uniform(.136,.22)
  cylinder(a,b,h*.5,.014,h,'618d4d',n=5)
  cylinder(a,b,h,.063,.057,color,.068,n=8)

def grass(x,y):
 for j in range(2):
  b=box(x+.08*j,y,.069,.037,.035,.14,r.choice(['80ab5c','c6d57d','b6d577']))
  b.rotation_euler.y=(j-.5)*1.14

def leaves(x,y,w,d,palette,count=7,z=.022):
 for i in range(count):
  a=x+r.uniform(-w,w);b=y+r.uniform(-d,d)
  col=r.choice(palette)
  obj=ball(a,b,z+r.random()*.014,(.105,.06,.013),col)
  obj.rotation_euler.z=r.random()*pi

def bushes(positions,colors):
 for x,y,s in positions:
  crown(x,y,-.08,s,s*1.46,r.choice(colors),9)

def pads(positions):
 for x,y in positions:
  for j in range(3):
   cylinder(x+r.uniform(-.4,.4),y+r.uniform(-.23,.23),-.462,r.uniform(.115,.24),.033,r.choice(['73ae85','85be90']),n=9)

def gable(p,x,y,z,w,d,h,tint):
 p.prism((x,y,z),[(-w*.5,0),(w*.5,0),(0,h)],d,tint)

def library():
 p=_Prop('Book hall',-8,5.34)
 b=p.box
 chalk='fff2d8';sand='deccb0';stone='c6ac8a';cedar='ae5340';wood='804531';slate='335460'
 # Raised reading hall, limestone portico, and front steps.
 b((0,1.11,1.21),(4.82,2.15,2.42),'dac4a0')
 b((0,1.1,.24),(4.94,2.24,.48),sand)
 b((0,1.1,.074),(5.04,2.31,.148),stone)
 b((0,1.11,2.39),(5.03,2.43,.21),chalk)
 b((0,1.11,2.534),(5.12,2.51,.126),wood)
 p.prism((0,1.1,2.597),[(-1.27,0),(1.27,0),(0,.71)],5.13,cedar,.006).rotation_euler.z=pi/2
 for y,d,h,tint in [(-.33,.86,.125,'d0bda6'),(-.255,.71,.24,'e7d4b8'),(-.18,.55,.35,'f5e4c0')]:
  b((0,y,h/2),(2.9,d,h),tint)
 for sign in (-1,1):
  a=1.874*sign
  b((a,.013,1.353),(.765,.102,1.48),slate)
  b((a,-.048,1.355),(.63,.05,1.31),'94b9bd')
  b((a,-.091,1.352),(.049,.047,1.33),chalk)
  b((a,-.091,1.639),(.735,.047,.06),chalk)
  b((a,-.061,.609),(.908,.21,.08),chalk)
  b((a,-.068,2.111),(.94,.187,.10),chalk)
  for x in (sign*.80,sign*1.25):
   p.cyl((x,-.29,1.343),.113,1.89,chalk,n=12,r2=.098)
   for z,w,h in [(.42,.313,.155),(.535,.278,.081),(2.18,.26,.103),(2.26,.315,.092)]:
    b((x,-.29,z),(w,w,h),chalk)
  a=sign*.317
  b((a,-.005,1.287),(.635,.135,1.896),slate)
  b((a,-.089,1.276),(.592,.073,1.742),'487d79')
  b((a,-.137,1.587),(.461,.033,.823),'abced1')
  b((sign*.087,-.175,1.105),(.037,.045,.267),'ffcd69')
 for y in (.63,1.56):
  b((2.43,y,1.36),(.092,.65,1.47),slate)
  b((2.49,y,1.36),(.042,.535,1.344),'94b9bd')
  b((2.52,y,1.61),(.035,.626,.068),chalk)
 # Front pediment with gilt and ivory book cutout.
 b((0,-.176,2.352),(3.1,.78,.186),sand)
 b((0,-.161,2.488),(3.23,.86,.09),chalk)
 gable(p,0,.29,2.524,3.03,1.62,.811,chalk)
 gable(p,0,-.545,2.589,2.52,.08,.589,slate)
 gable(p,0,-.593,2.637,2.21,.024,.488,'426d74')
 p.prism((0,.339,2.48),[(-1.665,-.02),(0,.848),(1.665,-.02),(1.665,.136),(0,1.004),(-1.665,.136)],1.986,cedar)
 for s in [-1,1]:
  b((s*.166,-.62,2.858),(.347,.052,.26),'ffca63',.009,(0,-.24*s,0))
  b((s*.161,-.657,2.89),(.30,.035,.237),'fffbee',.006,(0,-.24*s,0))
 # Autumn ivy on the side windows.
 for i in range(6):
  y=.116+i*.18
  for k in range([5,4,1,2,3,1][i]):
   s=r.uniform(.104,.161)
   ball(-5.546,y+5.32+r.uniform(-.065,.065),2.23-.168*k,(.121,s,s),r.choice(('a44332','cb5b38','e08e47')))

def coffee():
 p=_Prop('Coffee cart',-8.21,-4.15)
 b=p.box
 green='367565'; cream='fff8dc'; wood='a7542e'
 b((0,.715,.61),(2.145,1.185,1.22),green)
 for x in (-.93,.93):
  b((x,.697,1.258),(.092,1.168,.96),'b07749')
  b((x,.075,1.32),(.093,.082,1.04),wood)
 b((0,.99,1.27),(1.93,.72,1.23),'604236')
 b((0,.082,.402),(2.046,.263,.815),'e5b270')
 b((0,.102,.841),(2.26,.483,.116),wood)
 for i in range(-3,4):
  c=cream if i%2==0 else green
  x=i*.338
  b((x,.551,1.956),(.338,1.785,.084),c,.005,(.178,0,0))
  b((x,-.301,1.735),(.337,.065,.168),c,.012)
 # White cup on the roof and two takeaway cups at the counter.
 p.cyl((-.04,.66,2.321),.301,.50,cream,r2=.393)
 p.cyl((-.04,.66,2.573),.34,.01,'74412c')
 p.cyl((.373,.66,2.363),.174,.122,cream,'y')
 p.cyl((.4,.59,2.363),.098,.052,'754731','y')
 for x in [-.564,-.282]:
  p.cyl((x,.057,1.072),.094,.342,cream,r2=.123)
  p.cyl((x,.057,1.075),.113,.12,green)
  p.cyl((x,.057,1.236),.133,.056,'683f32')
 b((.508,.132,1.091),(.464,.313,.39),'4f5a57')
 b((.52,-.029,1.159),(.326,.021,.075),'ffdb83')
 for y in (.39,.99):
  p.cyl((1.08,y,.259),.259,.155,'37474a','x')
  p.cyl((1.161,y,.259),.093,.042,'dca858','x')

def sculpture(x,y):
 # Patinated bronze open book on a stepped limestone plinth.
 p=_Prop('Open book',x,y)
 for z,w,h,c in [(.09,1.69,.18,'9d9e91'),(.235,1.36,.11,'e4d9b6'),(.54,1.13,.52,'cfc2ab'),(.89,1.37,.18,'fff2d5')]:
  p.box((0,0,z),(w,w,h),c,.034)
 p.box((0,-.574,.54),(.63,.047,.244),'a47747',.015)
 p.box((0,-.602,.545),(.406,.028,.042),'ebcd85')
 for side in (-1,1):
  for angle,span,offset,thick,c in [(.39,1.08,.08,.14,'376865'),(.47,1.01,.174,.086,'76a892'),(.73,.91,.194,.096,'99c6ac'),(1.06,.85,.216,.072,'c1dbb4')]:
   p.box((side*span*.5*cos(angle),0,.99+offset+.5*span*sin(angle)),(span,1.24 if angle<.44 else 1.104,thick),c,.02,(0,-angle*side,0))
 p.cyl((0,0,1.132),.136,1.252,'497a72','y')
 p.cyl((0,-.642,1.132),.082,.04,'e3b264','y')

def book_drop(x,y):
 p=_Prop('Return box',x,y)
 p.box((0,0,.12),(1.105,.794,.22),'586e69',.04)
 p.box((0,0,.652),(.984,.731,1.156),'4c827e',.05)
 p.box((0,0,1.259),(1.11,.831,.156),'335563',.044)
 p.box((0,-.375,.969),(.818,.071,.227),'e1ac63',.026)
 p.box((0,-.422,.971),(.714,.033,.121),'283b45',.01)
 for s in [-1,1]:
  p.box((s*.128,-.383,.544),(.267,.052,.222),'ffca63',.009,(0,-.24*s,0))
  p.box((s*.125,-.413,.577),(.231,.035,.191),'fffbee',.006,(0,-.24*s,0))

def book(x,y,z,a,tint):
 for h,d,c in [(.021,.042,tint),(.097,.125,'fff4d6'),(.176,.04,tint)]:
  box(x,y,z+h,.72 if c==tint else .695,.49 if c==tint else .459,d,c,.013,a)
 box(x+.231*sin(a),y-.231*cos(a),z+.1,.719,.052,.16,tint,.012,a)
 for d in [-.178,.178]:
  box(x+.246*sin(a)+d*cos(a),y-.246*cos(a)+d*sin(a),z+.098,.039,.028,.19,'fac461',.008,a)

def entry_gate():
 # Two posts with a separate foreground render for occlusion. A small
 # horizontal card reader sits above the lights facing the approaching lane.
 for y in (3.04,4.76):
  near=y<3.9
  p=_Prop('Near post' if near else 'Far post',-4.2,y)
  p.box((0,0,.089),(.6,.428,.161),'3b5263',.033)
  p.box((0,0,.568),(.522,.357,.93),'4c827e',.047)
  p.box((0,0,1.003),(.558,.392,.138),'fbeccc',.029)
  p.box((0,0,1.082),(.418,.285,.048),'335465',.019)
  if near:
   p.box((.023,0,1.11),(.127,.16,.022),'ffcd69',.012)
   p.box((0,-.176,.732),(.384,.06,.356),'2d4956',.027)
   p.box((.266,0,.795),(.04,.252,.192),'2d4956',.013)
  else:
   p.cyl((0,-.215,.797),.16,.112,'39536a','y')
   p.cyl((0,-.29,.797),.095,.04,'fcc674','y')

def flagpole(x,y):
 p=_Prop('Campus flag',x,y)
 p.cyl((0,0,.084),.174,.161,'495e68')
 p.cyl((0,0,1.192),.044,2.38,'596876')
 p.cyl((0,0,.23),.093,.202,'e5a840')
 p.ball((0,0,2.417),.087,'f0bc5e')

def book_fair(x,y):
 p=_Prop('Book fair',x,y)
 for w,d,z,c in [(3.45,2.3,.03,'e79073'),(3.12,2.02,.048,'fff3d5'),(2.99,1.89,.061,'f2a579')]:
  p.box((0,0,z),(w,d,.018),c)
 for i in range(-2,3):
  for j in range(-1,2):
   p.box((.505*i,.467*j,.073),(.19,.19,.013),'ffc789',0,(0,0,pi/4))
 for i,c in enumerate(['456c7d','d45c45','638f82']):
  book(x-.892,y+.224,.083+i*.196,[.11,-.037,.152][i],c)
 # Crate of second-hand textbooks. Their coloured spines face the path.
 p.box((.418,.36,.156),(1.628,.628,.136),'ab6239')
 for dx in [-.36,1.187]:
  p.box((dx,.36,.369),(.105,.625,.529),'c98754')
 for j,c in enumerate(['41627a','ebbd5b','c66851','468a8b','865f7e','c55641','406078']):
  z=[.693,.794,.735,.622,.79,.64,.68][j]
  xx=-.206+j*.206
  p.box((xx,.331,.224+z*.5),(.19,.528,z),c,.014)
  p.box((xx,.315,.224+z),(.15,.415,.023),'ffe7be')
  p.box((xx,.063,.758),(.139,.022,.063),'ffe2aa')
 p.box((.415,.051,.33),(1.62,.055,.165),'d89861')
 for dx,angle,c in [(.735,-.153,'bf6258'),(-.238,.09,'447a8a')]:
  book(x+dx,y-.514,.084,angle,c)
  p.box((dx,-.514,.286),(.34,.122,.015),'ffdf98',0,(0,0,angle))

def campus_library():
 island([(-13.4,-3.9),(-11.82,-6.54),(-8.0,-7.72),(-5.55,-7.49),(-1.64,-7.05),(1.87,-8.3),(5.34,-7.75),(10.14,-7.96),(12.47,-6.57),(13.31,-3.19),(12.95,-.41),(13.28,2.16),(11.41,5.46),(8.22,6.73),(5.7,7.5),(2.19,7.51),(-1.81,8.77),(-4.2,8.03),(-8,8.51),(-11.2,7.52),(-12.91,4.25),(-12.45,1.33)],'b6c56e')
 meadow([(-8,-4.37,4.2,2.03),(-7,1.1,5.31,2.43),(5.38,5.17,5.13,1.93),(8.33,1.42,4.26,2.38),(-7.41,5.64,5.27,1.95),(4.11,-3.64,2.8,1.6),(6.61,-6.56,2.63,.88)],['a8b960','a2b75e','a8b852','a5b657'])
 roads=[(-8.65,-5.3,11.34,-5.3),(5.8,-5.3,5.8,-1),(-6.86,-1,9.92,-1),(0,-5.3,0,3.9),(-9.52,3.9,5.96,3.9)]
 streets(roads)
 library()
 coffee()
 book_drop(-9.44,4.468)
 entry_gate()
 flagpole(-1.29,.433)
 lamp(-10.4,-4.83,1.81)
 lamp(1.99,5.28,1.914)
 lamp(11.48,1.21,1.803)
 fence(-11.51,-2.516,4,pi/2)
 fence(-9.73,-6.48,5)
 fence(2.65,-6.812,6)
 fence(3.3,6.99,3)
 fence(11.97,-4.124,5,pi/2)
 fence(-11.009,5.296,2,pi/2)
 amber='edac40';gold='ffd658';russet='d87245'
 for data in [(-11.268,4.13,3.248,amber,.95),(-4.52,6.311,3.311,russet,.95),(-1.29,6.047,3.94,gold),(.856,6.447,2.66,'8fab55'),(8.311,4.941,4.1,amber,1.05),(10.312,3.72,3.61,russet),(11.88,-2.96,2.684,'9fad53'),(-10.408,-1.893,3.56,russet),(-10.076,1.236,2.64,gold),(-7.58,.847,1.88,'83a25c')]:
  tree(*data)
 green=('729747','819d47','668d53','729a57','85ac52')
 bushes([(-11.41,-4.03,.542),(-11.188,-3.348,.582),(-10.66,-3.04,.388),(-9.827,-2.622,.619),(-11.4,.67,.415),(-10.7,2.024,.638),(-10.111,1.44,.579),(-10.442,5.54,.5),(-4.87,5.523,.491),(-4.047,5.611,.589),(-3.737,5.322,.387),(-2.411,5.65,.578),(-.38,5.83,.386),(3.101,6.28,.516),(7.811,3.953,.546),(9.14,3.607,.386),(10.459,2.619,.596),(10.813,2.15,.424),(11.87,-3.583,.578),(11.064,-3.322,.369),(10.661,-3.201,.424),(9.414,-7.077,.589),(8.842,-6.993,.39),(-3.307,-6.795,.457),(-2.688,-6.811,.338),(-2.136,-6.789,.392)],green)
 # A topiary court and bronze book mark the lost card branch.
 for rad,z,col in [(1.57,.025,'a9bd67'),(1.34,.054,'ddc89c'),(1.188,.072,'f4e5c4')]:
  cylinder(5.62,5.49,z-.04,rad,.08,col,n=20)
 sculpture(5.62,5.49)
 for i in range(10):
  a=pi*(i/9)*1.12-.13
  crown(5.62+1.51*cos(a),5.49+1.394*sin(a),-.036,.329,.529,'7f9d46')
 book_fair(9.27,1.155)
 # Sheltered flower beds at both sides of the wind tunnel.
 colors=('fff0c7','fff5d7','ffb542','dc6644')
 garden(-4.739,1.457,3.22,1.38,colors)
 garden(3.671,-3.08,2.229,1.031,colors)
 hedge_curve(-7.888,-1.97,0,2.36,green)
 hedge_curve(-6.133,-2.463,4.418,0,green)
 hedge_curve(7.632,-3.497,2.481,0,green)
 hedge_curve(1.477,1.987,4.828,0,green)
 for x,y in [(-3.47,-3.44),(2.787,.908),(4.631,1.081),(5.81,.758),(9.332,-2.671)]:
  bushes([(x-.36,y,.367),(x+.2,y+.17,.488),(x+.49,y-.181,.287)],green)
 for x,y,w,d in [(-10.16,3.6,1.3,.9),(-7.516,.321,1.23,.812),(-1.98,4.823,1.33,.9),(-5.33,5.016,1.26,.663),(3.831,3.441,.94,.775),(7.363,3.153,1.1,.62),(10.841,-2.002,1.095,.374),(-9.696,-3.114,.91,1.624),(-3.468,-5.896,.834,.621),(2.326,-4.12,.684,.5)]:
  leaves(x,y,w,d,('ffd25c','e28e40','ffd950','e8ac38'),9)
 leaves(.083,.787,1.713,.91,('ffd25c','e28e40','ffd950','e8ac38'),14,.026)
 greenery(roads,colors)
 pads([(-12.97,-5.566),(-11.911,-6.647),(-5.198,-8.371),(-3.016,-8.202),(-1.96,-8.19),(5.764,-8.534),(9.346,-8.617),(13.823,-.71),(8.83,7.322)])

def music_house():
 p=_Prop('Dance hall',4.45,4.29)
 b=p.box
 lavender='af93d9'; violet='795b9e'; lilac='d7b8ed'; glass='81b7cc'; ink='465573'; milk='fff3dd'; accent='ffce61'
 # The rehearsal hall has a copper-trimmed, folded veranda and a high window bay.
 b((.23,1.22,1.443),(4.15,2.256,2.79),lavender,.054)
 b((.23,1.22,.186),(4.21,2.35,.373),violet)
 b((.23,1.22,2.786),(4.32,2.44,.19),milk,.044)
 b((.23,1.22,2.945),(4.36,2.48,.19),violet,.042)
 b((.23,1.22,3.058),(4.05,2.17,.08),'9878bb')
 # Tall glass studio windows with a continuous band of transoms.
 for x in [-1.309,1.213,1.911]:
  w=.696
  b((x,.073,1.375),(w,.098,1.928),ink)
  b((x,.008,1.361),(w-.084,.052,1.803),glass)
  b((x,-.033,1.871),(w-.023,.056,.058),milk)
  b((x,-.022,.416),(w+.016,.171,.08),milk)
 for y in (.531,1.214,1.897):
  b((2.318,y,1.375),(.095,.679,1.93),ink)
  b((2.366,y,1.361),(.036,.6,1.8),glass)
  b((2.397,y,1.871),(.043,.654,.057),milk)
 b((2.354,1.211,.416),(.176,2.062,.08),milk)
 # Narrow clerestory with a projecting round sign.
 b((0,.657,1.863),(1.74,1.407,3.662),'bfa2e5',.08)
 b((0,.655,3.736),(1.83,1.488,.165),violet,.073)
 b((0,.664,3.821),(1.59,1.266,.05),'947bc3',.039)
 b((0,-.079,1.213),(1.322,.131,2.102),ink,.029)
 for s in (-1,1):
  b((s*.307,-.148,1.244),(.577,.076,1.926),'4e8f9c')
  b((s*.307,-.19,1.478),(.499,.032,1.241),'b7dfe2')
  b((s*.118,-.235,1.07),(.04,.058,.336),milk)
 b((0,-.331,2.33),(1.926,.747,.137),milk,.046)
 b((0,-.387,2.435),(1.964,.843,.092),accent,.044)
 b((0,-.269,.067),(1.72,.81,.134),'b8a8ae',.023)
 b((0,-.169,.182),(1.604,.632,.103),'f1ddcf')
 p.cyl((0,-.129,3.078),.585,.23,milk,'y',n=24)
 p.cyl((0,-.254,3.078),.524,.055,violet,'y',n=24)
 for s in [-1,1]:
  x=s*.197;z=3.078+.062*s
  p.ball((x-.079,-.309,z-.186),(.135,.065,.104),accent,(0,-.18,0))
  b((x+.012,-.307,z+.042),(.081,.062,.503),accent,.005)
 b((0,-.311,3.33),(.452,.068,.137),accent,.006,(0,-.302,0))
 # Three little skylights over the side studio.
 for i in range(3):
  b((1.579,.474+.58*i,3.13),(.843,.393,.11),milk,.015,(.166,0,0))
  b((1.579,.456+.58*i,3.186),(.728,.314,.046),glass,.008,(.166,0,0))

def busking():
 p=_Prop('Busking',-2.28,5.25)
 c='3d4163'
 # A low dais inset with a row of piano keys.
 p.box((0,0,.164),(2.117,1.591,.329),'bd666e',.11)
 p.box((0,0,.364),(2.159,1.626,.105),'ec988d',.08)
 for j in range(12):
  x=(j-5.5)*.177
  p.box((x,-.791,.226),(.162,.034,.158),'fff6de')
  if j in [0,1,3,4,5,7,8,10]:
   p.box((x+.089,-.816,.278),(.084,.036,.11),c)
 for s in [-1,1]:
  x=s*.737
  p.box((x,.144,.97),(.561,.503,1.118),c,.039)
  for h,rad in [(.775,.222),(1.271,.136)]:
   p.cyl((x,-.11,h),rad,.045,'eac268','y')
   p.cyl((x,-.148,h),rad*.788,.055,'262d45','y')
   p.cyl((x,-.186,h),rad*.412,.041,'67657c','y')
 p.cyl((0,-.282,.444),.242,.072,c)
 p.cyl((0,-.282,1.021),.026,1.168,c)
 p.cyl((0,-.282,1.63),.054,.31,c,'y').rotation_euler.x=1.317
 p.ball((0,-.464,1.702),(.106,.132,.113),'b4d1d8')

def snack_van():
 p=_Prop('Food truck',11.65,-3.458)
 b=p.box
 paprika='d95645';cream='fff2cc';ink='414459';window='78adbb';trim='f7ac46'
 b((0,0,.74),(3.588,1.535,.944),paprika,.076)
 b((-.569,0,1.64),(2.389,1.485,1.197),cream,.07)
 b((-.569,0,2.272),(2.469,1.568,.161),paprika,.055)
 b((1.189,0,1.399),(1.148,1.43,.899),cream,.137)
 b((1.19,-.71,1.431),(.87,.046,.587),window,.055)
 b((1.759,0,1.444),(.037,1.177,.545),window,.019)
 b((1.84,0,.683),(.161,1.454,.209),cream,.05)
 b((1.804,0,.936),(.08,.68,.163),ink,.048)
 b((1.26,-.782,.993),(.21,.048,.059),cream,.02)
 for i in [-1,1]:
  x=1.199*i
  for sign in [-1,1]:
   p.cyl((x,.767*sign,.371),.352,.24,ink,'y',n=14)
   p.cyl((x,.896*sign,.371),.18,.041,cream,'y',n=14)
   p.cyl((x,.926*sign,.371),.083,.042,trim,'y',n=14)
  p.cyl((1.799,.531*i,.922),.129,.093,'ffe89b','x')
 b((-.569,-.747,1.618),(2.086,.063,.937),ink)
 b((-.569,-.819,1.16),(2.16,.362,.111),cream)
 for j in range(-3,4):
  x=-.569+.335*j
  c=trim if j%2 else cream
  b((x,-.971,2.092),(.334,.583,.073),c,.008,(.305,0,0))
  b((x,-1.24,1.91),(.334,.033,.181),c,.007)
 for j in range(3):
  x=-1.241+.249*j
  b((x,-.827,1.34),(.208,.163,.248),paprika)
  for i in [-1,0,1]:
   b((x+i*.063,-.827,1.51),(.055,.094,.216),trim,.008,(0,i*.157,0))
 for x,c in [(-.294,'f19e3f'),(-.032,'94cc9d')]:
  p.cyl((x,-.857,1.375),.095,.312,c)
  p.cyl((x,-.857,1.543),.113,.052,'fff7df')
 # Faceted hamburger sign.
 for z,rad,h,c in [(2.429,.437,.156,'efa43c'),(2.56,.471,.124,'6e382d'),(2.693,.452,.085,'dc5b46'),(2.765,.464,.077,'92b850')]:
  p.cyl((-.569,0,z),rad,h,c,n=12)
 b((-.569,0,2.624),(.816,.816,.05),'ffd34b',.018,(0,0,.35))
 p.ball((-.569,0,2.826),(.446,.446,.213),'f5ab42')
 for dx,dy in [(.24,-.13),(-.14,.16),(-.26,-.097),(.098,.25),(.039,-.14)]:
  p.ball((-.569+dx,dy,2.826+.212*math.sqrt(1-(dx*dx+dy*dy)/.446**2)),(.052,.023,.014),cream)

def notes_garden():
 # A fan of piano keys shapes a small recital green.
 center=(-10.13,0.03)
 def point(rad,angle):return (center[0]+rad*sin(angle),center[1]+rad*cos(angle))
 def key(a,b,r0,r1,z,c):
  prm=[point(r0,a),point(r0,b),point(r1,b),point(r1,a)]
  prism(prm,-.02,z,c)
 key(-1.443,1.443,1.269,2.183,.072,'46536d')
 for j in range(15):
  a=(j-7)*.188
  key(a-.083,a+.083,1.302,2.146,.116,'fff5e4')
  if j in (0,1,3,4,5,7,8,10,11,12):
   key(a+.059,a+.129,1.667,2.112,.201,'424562')
 bushes([(-10.13,.53,.422),(-10.63,.41,.251),(-9.587,.45,.347)],('5e9e64','67a652'))
 for x,y,c in [(-10.15,.48,'fcc4be'),(-9.577,.45,'ffb3c7'),(-10.66,.46,'ffdae1')]:
  for j in range(5):
   a=2*pi*j/5
   ball(x+.176*cos(a),y+.151*sin(a),(.493 if x==-10.15 else .312),.093,c)

def tumbler():
 # Both ends rest on the paving. Tilt the tumbler by the slope of
 # its side, and model the inner wall, the rolled lip and the paper sleeve.
 p=_Prop('Spilled coffee',3.905,1.16)
 tilt=math.atan((.23-.157)/.615)
 yaw=1.746
 a=Vector((cos(tilt)*cos(yaw),cos(tilt)*sin(yaw),-sin(tilt)))
 b=Vector((-sin(yaw),cos(yaw),0))
 c=a.cross(b)
 org=Vector((0,0,.017+.23*cos(tilt)))
 n=16
 def shell(x1,r1,x2,r2,tint):
  points=[org+x*a+r*cos(pi*i*2/n)*b+r*sin(pi*i*2/n)*c for x,r in [(x1,r1),(x2,r2)] for i in range(n)]
  p.mesh(points,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],(0,0,0),tint)
 shell(.0,.222,.615,.149,'ffedd5')
 shell(.216,.204,.46,.175,'d75c4f')
 shell(.615,.149,.615,.001,'dfb593')
 shell(.0,.229,.045,.226,'fff4dd')
 shell(.0,.194,.0,.229,'fff4dd')
 shell(.183,.171,.0,.194,'b07658')
 shell(.183,.001,.183,.171,'75412d')

def hot_pavement():
 # Follow the inner curve of the junction built by streets(). Each entry
 # lies between the final safe step and the first bare-foot crossing.
 from mathutils.geometry import tessellate_polygon
 loop=[(-3.4,-6.32),(.17,-6.32),(.17,-2.6),(-1.57,-2.6)]
 for i in range(6):
  t=i*.2
  loop.append((-1.57-.36*t*t,-4.58+.36*(1-t)**2))
 loop.append((-3.4,-4.58))
 verts=[Vector((x,y,.019)) for x,y in loop]
 g.mesh(verts,tessellate_polygon([verts]),(0,0,0),'655b63')
 # Separate the aggregate flecks from all landscaping randomness.
 gravel=random.Random(702)
 for i in range(95):
  x=gravel.uniform(-3.35,.12)
  y=gravel.uniform(-6.27,-2.65)
  if x<-1.52 and y>-4.63:continue
  tint=gravel.choice(('796b70','75666e','564c5c','867471'))
  box(x,y,.02,gravel.uniform(.035,.112),.045,.002,tint,0,gravel.random()*pi)
 # Saffron sun marks baked into the paving beneath the two heat plumes.
 for x,y in [(-2.53,-5.45),(-.7,-3.49)]:
  cylinder(x,y,.022,.288,.005,'ffba52',n=16)
  for j in range(8):
   a=j*pi*.25
   box(x+.462*cos(a),y+.462*sin(a),.022,.198,.088,.006,'ffba52',0,a)

def tissue_stand(x,y):
 # A small supply shelf with a folded stack of towels.
 p=_Prop('Towels',x,y)
 for dx in [-.75,.75]:
  for dy in [-.39,.39]:p.box((dx,dy,.547),(.086,.082,1.094),'565e7a')
 for z in [.17,.56,1.056]:
  p.box((0,0,z),(1.666,.928,.085),'efb877')
 for i in [-1,0,1]:
  p.box((i*.51,0,.792),(.472,.685,.355),['e98b86','f5dc91','6fbfc1'][i])
  p.box((i*.51,-.349,.849),(.241,.023,.056),'fff3d7')
 for j,c in enumerate(['57a2bd','85d7d6','fcf2cf']):
  p.box((-.324,0,1.166+.127*j),(.808,.607,.124),c,.045)
  p.box((-.59,-.298,1.166+.127*j),(.095,.033,.11),'ffda69')
 p.cyl((.43,0,1.397),.138,.557,'84a7c0',r2=.15)
 p.cyl((.43,0,1.68),.116,.067,'e97b79')
 for i in range(2):
  p.cyl((.325,.201-i*.286,.358),.129,.722,'e8e6e2' if i else 'b7bbde','x')

def campus_studio():
 island([(-13.7,-3.794),(-12.446,-5.743),(-9.73,-6.449),(-7.746,-7.696),(-1.802,-7.61),(.79,-8.426),(3.911,-7.516),(7.156,-7.989),(9.106,-7.603),(13.25,-6.867),(14.51,-4.246),(14.063,-2.118),(12.752,1.632),(13.39,4.424),(10.484,6.332),(7.426,7.653),(3.011,8.168),(-1.296,7.376),(-4.35,8.589),(-7.955,7.528),(-11.243,7.121),(-13.145,4.213),(-12.935,.25),(-13.709,-1.71)],'95c77b')
 meadow([(-9.243,5.319,3.52,1.337),(-6.177,-3.426,4.02,2.546),(-9.16,-1.23,3.162,2.37),(.7,5.268,3.533,2.08),(2.281,-2.621,2.836,2.082),(9.074,2.383,3.384,2.219),(-3.139,.602,2.166,1.478)],['85b970','7fbc77','7db575','7fb175'])
 roads=[(-11.57,3.55,-2.254,3.55),(-6.8,3.55,-6.8,-5.45),(-10.85,-.75,-.7,-.75),(-.7,-.75,-.7,-5.45),(-6.8,-5.45,11.32,-5.45),(4.45,-5.45,4.45,3.55),(4.45,-.75,6.26,-.75)]
 streets(roads)
 music_house()
 tumbler()
 busking()
 snack_van()
 notes_garden()
 hot_pavement()
 tissue_stand(7.16,.685)
 pink='e995aa';blush='f2b3bf';mauve='bc91cd'
 for params in [(-11.335,5.574,3.751,pink,1.07),(-7.818,5.743,3.26,'78a961',.921),(-5.858,6.011,3.961,blush,1.049),(8.863,4.79,4.196,mauve,1.026),(11.171,3.16,3.466,'569b66',.991),(-11.777,-3.418,3.402,blush,1.006),(-8.222,-4.678,2.472,'6d9f55',.936),(.421,5.483,3.223,'9f88bb'),(1.52,4.763,2.664,'88b967')]:
  tree(*params)
 # Triangular pennants between the two entry lamps.
 for a in [-10.361,-4.62]:lamp(a,5.043,2.136)
 for j in range(13):
  x=-10.137+.442*j
  z=1.791+.055*(x+7.49)**2
  box(x,5.044,z,.463,.018,.029,'596075').rotation_euler.y=-.11*(x+7.49)
  g.prism((x,5.024,z),[(-.19,0),(0,-.343),(.19,0)],.036,['f9ce64','ffedda','ff8b87','82cbcd'][j%4],.003)
 lamp(6.19,2.923,1.911)
 lamp(11.535,.78,1.994)
 lamp(.919,-3.314,1.834)
 fence(-12.759,1.567,3,pi/2)
 fence(-10.723,-5.663,2)
 fence(-5.382,-6.939,4)
 fence(.227,-7.053,3)
 fence(5.126,-6.873,5)
 fence(11.813,.858,2,pi/2)
 fence(-4.899,6.973,4)
 green=('6bab5d','539566','6fa755','75b165')
 bushes([(-11.67,1.438,.421),(-12.252,1.996,.553),(-9.164,1.99,.351),(-9.777,1.562,.443),(-11.844,-2.707,.541),(-11.717,-3.82,.335),(-10.349,-4.029,.385),(-8.995,-4.902,.524),(-8.452,-5.384,.437),(-7.944,-5.788,.415),(-7.467,5.28,.425),(-6.691,5.847,.423),(-3.516,5.616,.453),(-4.274,6.116,.366),(-.851,4.947,.374),(1.718,3.986,.541),(2.119,3.509,.316),(3.504,3.156,.278),(6.407,3.014,.438),(7.831,3.926,.536),(8.524,3.228,.441),(9.782,2.752,.424),(10.414,2.386,.508),(10.916,1.804,.382),(13.18,-5.145,.404),(13.84,-3.53,.28),(13.16,-2.117,.416),(-1.126,-6.899,.512),(-.534,-6.738,.404),(4.49,-6.883,.496)],green)
 colors=('ffdb68','fff8eb','fff8eb','f4b1b1')
 hedge_curve(-4.906,.811,2.776,0,green)
 hedge_curve(.979,-1.862,2.201,0,green)
 hedge_curve(6.125,1.989,1.422,0,green)
 hedge_curve(-4.866,-4.014,2.121,0,green)
 for x,y in [(-4.712,-2.37),(-3.215,-2.942),(-1.54,1.757),(-.583,1.123),(1.963,-3.609),(6.838,-3.337)]:
  bushes([(x-.347,y,.38),(x+.1,y+.12,.501),(x+.436,y-.148,.318)],green)
 for x,y,w,d in [(-10.946,3.727,1.334,.573),(-5.873,4.48,.612,.364),(-9.994,-3.054,.513,.581),(8.906,3.394,.982,.741),(-10.523,-2.91,.989,.42),(-1.588,4.07,1.12,.71),(-7.844,-4.412,.73,.94)]:
  leaves(x,y,w,d,('ffb8b8','ffb3c7','ffdddb'),10)
 greenery(roads,colors)
 pads([(-13.133,-5.251),(-12.12,-6.266),(-6.246,-8.531),(-5.239,-8.325),(-1.668,-8.637),(3.775,-8.174),(9.192,-8.377),(13.619,-2.141),(10.194,7.12)])

 # A border of pink daisies identifies the flower path at the fork.
 for i,(x,y) in enumerate([(-5.32,-1.994),(-5.32,-2.65),(-5.32,-3.31),(-5.227,-3.885),
                           (-4.766,-4.014),(-4.236,-4.014),(-3.706,-4.014),(-3.176,-4.014),(-2.646,-4.014)]):
  if i<4 or i==8:crown(x,y,-.06,.393,.54,'649956')
  z=.489+.021*(i%3)
  cylinder(x,y,z*.5,.041,z,'6e9854',n=7)
  for j in range(5):
   a=j*2*pi/5
   ball(x+.148*cos(a),y+.148*sin(a),z,(.117,.115,.093),['ff8198','fbede4','ffa8c7'][i%3])
  ball(x,y,z+.062,(.098,.098,.085),'ffcc57')

if variant=='studio': campus_studio()
else: campus_library()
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
cam.data.type='ORTHO';cam.data.ortho_scale=33 if variant=='studio' else 32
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
scene.cycles.samples=int(os.getenv("SPP",28));scene.cycles.use_denoising=False
scene.cycles.max_bounces=0;scene.cycles.diffuse_bounces=2
scene.render.film_transparent=True
w=int(os.getenv('PIX',4200))
scene.render.resolution_x=w;scene.render.resolution_y=round(w*.71)
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='WEBP'
scene.render.image_settings.quality=96
scene.render.filepath=os.path.abspath(os.getenv('OUT',f'public/{variant}.webp'))
if variant=='post':
 # Only the 4 by 5 patch of the 100 by 71 board surrounding the
 # approaching post needs a foreground. CSS coordinates in props.mjs.
 for obj in scene.objects:
  if obj.type=='MESH': obj.hide_render=not obj.name.startswith('Near post')
 scene.render.use_border=True
 scene.render.use_crop_to_border=True
 # Avoid flooring exact border coordinates to the previous pixel.
 scene.render.border_min_x=.405001
 scene.render.border_max_x=.445001
 scene.render.border_min_y=41.5/71+.000001
 scene.render.border_max_y=46.5/71+.000001
 scene.render.image_settings.quality=100
bpy.ops.render.render(write_still=True)
