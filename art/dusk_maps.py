"""Orthographic festival and harbor scenery.
MAP=festival blender -b -t 3 --python art/dusk_maps.py
MAP=harbor blender -b -t 3 --python art/dusk_maps.py
"""
import bpy, os, sys, random
from math import pi, sin, cos, atan2, hypot
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from architecture import _Prop

bpy.ops.wm.read_factory_settings(use_empty=True)
stage=os.getenv('MAP','festival')
port=stage=='harbor'
scene=bpy.context.scene
g=_Prop(stage,0,0)
r=random.Random(7)
cream='fff3d8'
timber='935447'
ink='404560'
bulb='fffca2'
fire='ffb463'
pink='ee6677'
teal='65b9b4'
gold='ffbe53'
deep='38485b'
plumage='fdfdff'
mantle='b9cbe1'
bill='ffae29'
ball=g.ball

def box(x,y,z,w,d,h,c,b=0,t=0):
    return g.box((x,y,z),(w,d,h),c,b,(0,0,t))

def cyl(x,y,z,rad,h,c,top=None,n=14,axis='z'):
    return g.cyl((x,y,z),rad,h,c,n=n,r2=top,axis=axis)

def rod(a,b,radius,c):
    a,b=Vector(a),Vector(b)
    v=b-a
    o=cyl(*((a+b)/2),radius,v.length,c,n=8)
    o.rotation_euler=v.to_track_quat('Z','Y').to_euler()
    return o

def soften(loop):
    for _ in range(2):
        loop=[tuple(a*(1-t)+b*t for a,b in zip(p,q)) for p,q in zip(loop,loop[1:]+loop[:1]) for t in [.24,.76]]
    return loop

def layer(points,z0,z1,c):
    n=len(points)
    g.mesh([(x,y,z) for z in [z0,z1] for x,y in points],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]+[tuple(range(n-1,-1,-1)),tuple(range(n,2*n))],(0,0,0),c)

def grass(x,y,w,d,c):
    layer(soften([(x+w*a,y+d*b) for a,b in [(-.5,-.3),(-.16,-.48),(.38,-.44),(.52,-.1),(.48,.5),(-.3,.45),(-.5,.24)]]),-.02,.008,c)

def coast(points,c,rock,wave):
    points=soften(points)
    for s,b,h,hue in [(1.042,-.53,-.47,wave),(1.013,-.49,-.27,rock),(1,-.32,0,c)]:
        layer([(s*x,s*y) for x,y in points],b,h,hue)

def path(x1,y1,x2,y2,w=1.42,backstage=False):
    a=min(x1,x2)-w/2; b=min(y1,y2)-w/2
    x=max(x1,x2)+w/2; y=max(y1,y2)+w/2
    u=.16
    # Cooler quay stones and muted festival paving leave the character's
    # unshod legs legible even under the low sunlight.
    color='b7ceda' if port else ('c88ca1' if backstage else 'a7bedf')
    z=(.018 if x1==x2 else .016) + (.004 if backstage else 0)
    layer([(a+u,b),(x-u,b),(x,b+u),(x,y-u),(x-u,y),(a+u,y),(a,y-u),(a,b+u)],-.02,z,color)

def bush(x,y,z,w,h,c):
    vs=[];fs=[]
    n=10
    for j,(radius,dz) in enumerate([(.47,0),(.88,.11),(1,.35),(.86,.66),(.56,.9),(.23,1)]):
        for i in range(n):
            a=2*pi*i/n
            rr=w*radius*r.uniform(.962,1.04)
            vs.append((x+rr*cos(a),y+rr*sin(a),z+h*dz))
            k=j*n+i
            if j:
                b=j*n+(i+1)%n
                fs.append((k-n,b-n,b,k))
    fs.extend([tuple(reversed(range(n))),tuple(range(5*n,6*n))])
    g.mesh(vs,fs,(0,0,0),c)

def tree(x,y,h,c):
    cyl(x,y,h*.33,h*.064,h*.66,'855743',h*.034,9)
    for d in [-1,1]:
        rod((x,y,h*.34),(x+d*h*.17,y,h*.59),.068,'86554a')
    bush(x,y,h*.416,h*.30,h*.584,c)

def garden(points,c):
    for x,y,s in points:
        bush(x,y,-.065,s,s*1.30,r.choice(c))
        bush(x+.52*s,y-.77*s,-.06,s*.61,s*.86,r.choice(c))

def flowers(points):
    for x,y in points:
        for i in [-1,0,1]:
            u=x+i*.16; v=y+r.uniform(-.10,.10)
            cyl(u,v,.11,.018,.22,'537252',n=6)
            cyl(u,v,.23,.059,.064,r.choice([cream,gold,pink]),.079,7)
            g.box((u+.04,v,.09),(.113,.04,.034),'77a552',0,(0,-.71,0))

def pennants(x,y,end,h,n,flag=True):
    distance=end-x
    for u in (x,end):
        cyl(u,y,h*.5,.047,h,timber)
        ball((u,y,h+.03),.091,fire)
    curve=lambda t:(x+distance*t,y,h-.06-1.26*t*(1-t))
    for j in range(n):
        a=curve(j/n);b=curve((j+1)/n)
        rod(a,b,.015,ink)
        u,v,z=curve((j+.5)/n)
        if flag and j%2==0:
            w=distance/n*.427
            g.prism((u,v,z),[(-w,0),(0,-w*2),(w,0)],.024,[pink,teal,gold,'ed95d0'][j//2%4],0)
        else:
            cyl(u,v,z-.055,.023,.11,ink)
            ball((u,v,z-.145),.088,bulb)

def balloons(x,y,z):
    for i,c in enumerate([teal,gold,pink]):
        p=(x+(i-1)*.24,y+i*.05,z+1.34+[0,.31,-.12][i])
        rod((x,y,z),p,.011,cream)
        ball(p,(.185,.185,.234),c)

def bear(x,y,z,c):
    ball((x,y,z+.16),(.171,.171,.19),c)
    ball((x,y,z+.41),.212,c)
    for i in [-1,1]:
        ball((x+.145*i,y,z+.57),.085,c)
        ball((x+.074*i,y-.186,z+.436),.025,ink)
        ball((x+.163*i,y-.101,z+.109),.086,c)
    ball((x,y-.215,z+.356),.076,cream)
    ball((x,y-.287,z+.382),.025,ink)

def toys(x,y):
    # Open-faced claw cabinet. The crane sits behind the playfield.
    mint='58bdb3'
    box(x,y+.67,.37,2.47,1.44,.74,mint,.072)
    box(x,y+.68,.75,2.48,1.44,.126,'a7e5d0',.03)
    box(x,y+1.30,1.51,2.37,.11,1.49,'636a9a')
    for i in [-1,1]:
        for j in [.065,1.302]:
            box(x+i*1.15,y+j,1.51,.134,.133,1.49,mint,.022)
        box(x+i*1.15,y+.664,1.578,.121,1.22,1.403,'9ddccd')
    for u,v,c in [(-.337,.95,'fdb458'),(.308,.91,'f6e6cb'),(-.668,.46,'d98258'),(.693,.478,'ec817c'),(.003,.31,'ffba5b')]:
        bear(x+u,y+v,.805,c)
    box(x,y+.68,2.352,2.59,1.541,.456,mint,.067)
    box(x,y-.088,2.369,2.22,.088,.308,'486a8b',.024)
    for i in range(-3,4):
        ball((x+i*.285,y-.144,2.381),.076,[gold,bulb,'ef8790'][i%3])
    rod((x-.37,y+.195,2.133),(x-.37,y+.195,1.937),.042,ink)
    cyl(x-.37,y+.195,1.896,.104,.144,gold,.10,9)
    for side in [-1,1]:
        a=(x-.37,y+.195,1.872)
        b=(x-.37+side*.198,y+.195,1.726)
        c=(x-.37+side*.124,y+.195,1.593)
        rod(a,b,.037,cream)
        rod(b,c,.037,cream)
    box(x-.552,y-.118,.647,.894,.37,.151,cream,.022)
    box(x+.534,y-.062,.39,.897,.077,.395,ink,.034)
    box(x+.534,y-.116,.321,.795,.065,.089,'6a7892',.021)
    cyl(x-.735,y-.145,.834,.038,.22,ink)
    ball((x-.735,y-.145,.934),.093,pink)
    cyl(x-.381,y-.145,.764,.089,.095,'eb685e')

def stall(x,y,color,fish):
    # Stall fronts are set back from the road. The popcorn cart has a lower canopy
    # so that its silhouette never cuts across the upper stage approaches.
    h=2.24 if fish else 1.88
    box(x,y+.54,.405,2.34,1.082,.811,'d88254',.022)
    box(x,y+.54,.835,2.49,1.23,.117,timber,.023)
    box(x,y-.02,.471,2.068,.075,.515,color,.011)
    for i in [-1,1]:
        for j in [0,1]:
            cyl(x+1.076*i,y+j*1.041,(h+.89)*.5,.046,h-.89,'82503e')
    box(x,y+1.023,(h+.89)*.5,2.15,.095,h-.89,cream)
    for j in range(-3,4):
        q=cream if j%2 else color
        for d in [-1,1]:
            g.box((x+j*.378,y+(.495 if fish else .683)+d*(.415 if fish else .302),h+.109),(.378,.953 if fish else .695,.09),q,.008,(-d*.506,0,0))
        box(x+j*.378,y-(.335 if fish else -.076),h-(.177 if fish else .089),.378,.067,.164,q,.021)
    if fish:
        for i in range(-2,3):
            ball((x+i*.452,y-.295,h-.312),.055,bulb)
        box(x-.282,y+.19,.954,1.234,.497,.148,'58566e',.012)
        box(x-.282,y+.186,1.033,1.122,.398,.03,'b46138')
        for i in range(-2,3):
            u=x-.282+i*.187
            rod((u,y+.035,1),(u+.077,y+.23,1.627),.015,'8f552e')
            for j in range(3):
                q=box(u+.027*j,y+.085+j*.052,1.084+j*.123,.153,.152,.118,'fcad57' if j!=1 else 'ffd680',.029)
                q.rotation_euler.y=.394*(-1 if j==1 else 1)
        for i,c in enumerate(['ea6153',gold]):
            cyl(x+.593+i*.225,y+.141,1.073,.089,.35,c)
            cyl(x+.593+i*.225,y+.141,1.294,.047,.115,cream)
    else:
        for i in range(-2,3):
            box(x+i*.397,y-.071,.471,.116,.037,.51,cream)
        for i in [-1,1]:
            cyl(x+.981*i,y-.082,.287,.275,.154,timber,n=14,axis='y')
            cyl(x+.981*i,y-.168,.287,.163,.046,'ffba4d',n=14,axis='y')
        for i in range(-1,2):
            u=x+i*.599
            cyl(u,y+.179,1.102,.181,.415,cream,.237,10)
            for j in range(6):
                t=2*pi*j/6
                s=box(u+.203*cos(t),y+.179+.203*sin(t),1.098,.045,.103,.411,color,.005,t)
                s.rotation_euler.y=.125
                ball((u+.144*cos(t),y+.179+.144*sin(t),1.341+.021*(j%2)),.118,'ffc963' if j%2 else 'ffe392')
            ball((u,y+.168,1.429),.126,'fff5a2')

def band(x,y):
    # Low timber platform, indigo proscenium and coral curtains.
    box(x,y+1.17,.19,4.8,2.29,.38,'9c5364',.044)
    box(x,y+1.17,.395,4.87,2.37,.105,'d9966a',.015)
    for i in [0,1,2]:
        box(x,y-.19*i,.057+.103*(2-i),1.65,.383,.124,'cc865a',.012)
    box(x,y+2.162,1.838,4.6,.138,2.93,'484678',.02)
    for d in [-1,1]:
        for i in range(3):
            cyl(x+d*(2.21-i*.245),y+1.91,1.798,.177,2.72,'b44664' if i==1 else 'd6506d',.177,9)
        for j in [0,1]:
            cyl(x+d*2.29,y+.131+j*1.962,1.85,.098,2.847,ink,n=12)
        # Speaker and woofer
        box(x+d*1.874,y+.39,1.053,.63,.63,1.23,'383958',.04)
        for z,rad in [(.871,.23),(1.389,.154)]:
            cyl(x+d*1.874,y+.061,z,rad,.042,'67638b',axis='y')
            cyl(x+d*1.874,y+.03,z,rad*.54,.056,'262b4a',axis='y')
    # Central bass drum, rack toms and cymbals.
    x0=x-.33
    cyl(x0,y+1.15,.878,.457,.45,'ca5158',n=28,axis='y')
    cyl(x0,y+.923,.878,.437,.04,cream,n=28,axis='y')
    cyl(x0,y+.892,.878,.295,.03,'515477',n=24,axis='y')
    for i in [-1,1]:
        cyl(x0+.26*i,y+1.15,1.39,.229,.229,'ed7057')
        cyl(x0+.26*i,y+1.15,1.502,.231,.035,cream)
        u=x0+.732*i;v=y+1.3
        cyl(u,v,1.122,.026,1.377,deep)
        cyl(u,v,1.83+.12*i,.342,.097,gold,.082)
    # Microphone and instrument.
    cyl(x+.30,y+.365,1.151,.025,1.427,'424260')
    cyl(x+.30,y+.365,.47,.163,.074,'424260')
    ball((x+.30,y+.365,1.86),.104,'383950')
    u=x+1.20;v=y+.92
    ball((u,v,.767),(.287,.101,.309),gold)
    ball((u+.073,v,1.038),(.21,.102,.224),gold)
    cyl(u+.058,v-.104,.957,.103,.044,'824348',axis='y')
    rod((u+.067,v,1.079),(u+.3,v,1.941),.064,'803d4f')
    rod((u+.26,v,1.795),(u+.333,v,2.014),.092,'da8c42')
    # Star backdrop and curved awning.
    for u,z,size in [(0,2.011,.324),(-1.097,1.999,.177),(1.213,2.003,.187)]:
        g.prism((x+u,y+2.064,z),[(sin(j*pi/5)*size*(1 if j%2==0 else .51),cos(j*pi/5)*size*(1 if j%2==0 else .51)) for j in reversed(range(10))],.037,bulb)
    for z,c,d in [(3.23,'644c7a',1.45),(3.393,'a9698d',1.51)]:
        box(x,y+1.555,z,5.178,d,.198,c,.05)
    box(x,y-.052,3.227,4.89,.21,.184,ink,.011)
    for i in range(-4,5):
        u=x+i*.549
        cyl(u,y-.093,3.06,.095,.185,ink)
        cyl(u,y-.093,2.953,.108,.079,[bulb,'ff8977','87f3fd'][i%3])

def festival():
    coast([(-14.98,-6.62),(-13.21,-8.51),(-8.44,-8.35),(-4.48,-9.14),(.99,-8.26),(6.81,-9.35),(13.09,-8.41),(14.34,-6.95),(14.81,-2.12),(14.33,1.41),(14.46,8.25),(12.93,9.33),(5.71,9.66),(.42,8.62),(-4.46,9.5),(-8.18,8.88),(-13.93,9.20),(-14.68,6.78),(-14.02,2.45),(-15.10,-.44)],'a7be7b','e9b782','efbda0')
    # Dusty rose paving begins just beyond the pass readers. The equipment
    # cases physically separate the central dead end from the public road.
    path(-12.47,-5.6,5.6,-5.6,1.65)
    path(-11.58,-.65,11.28,-.65,1.65)
    path(-11.58,5,10.48,5,1.65,True)
    for x,y in [(-7.6,-5.6),(5.3,-.65)]:
        path(x,y,x,2.41,1.64)
        path(x,3.51,x,5,1.64,True)
    path(-1.25,-5.6,-1.25,-.65,1.64)
    path(-1.25,1.241,-1.25,5,1.64,True)
    for x,y,w,d in [(-11.33,-3.15,4.73,3.22),(-4.5,-3.14,4.76,3.17),(1.94,-3.14,4.56,3.26),(9.93,-4.47,6.93,5.42),(-4.27,2.18,4.59,3.52),(2.01,2.21,4.41,3.77),(9.73,2.26,6.21,3.61),(-1.16,7.52,9.33,2.55),(-2.4,-7.72,12.96,1.53)]:
        grass(x,y,w,d,r.choice(['92b171','8daa68','97b265','86ac73','98b366']))
    for a in [(-13.43,-2.78,2.27,'db8865'),(-12.112,-3.867,1.79,'e4b56e'),(-6.99,7.612,3.51,'dc8a68'),(-5.36,7.642,2.81,'e6ab68'),(-.319,7.57,3.704,'729358'),(2.081,7.332,2.863,'df9966'),(6.1,7.644,3.17,'ea9960'),(13.41,4.451,2.55,'df9966'),(13.653,1.99,2.415,'819754'),(11.91,-5.948,3.318,'e68f60'),(10.57,-6.133,2.733,'e5ad64'),(13.409,-4.138,2.038,'9dad55'),(-5.02,-3.647,1.665,'dc915b'),(2.482,1.759,1.847,'de8854'),(1.201,1.509,1.211,'91a35a')]:
        tree(*a)
    garden([(-13.301,-4.036,.596),(-10.51,-3.28,.725),(-9.412,-3.771,.455),(-5.642,7.202,.577),(-2.282,7.121,.829),(.955,7.305,.728),(4.50,7.341,.655),(7.13,7.519,.533),(12.98,2.822,.636),(12.40,-4.11,.776),(11.928,-6.257,.754),(9.437,-5.512,.715),(9.19,-3.699,.894),(8.29,-3.076,.586),(-10.677,-7.469,.49),(-3.628,-7.645,.542),(3.498,-7.578,.539),(7.969,-7.407,.671),(7.202,2.31,.529),(8.402,1.978,.515),(2.864,3.1,.446),(-5.403,-2.672,.475),(-13.231,3.117,.674),(-12.537,2.642,.396),(-10.381,3.074,.369)],['6b9654','80a456','97ad54'])
    flowers([(-10.245,-2.592),(-10.223,-3.977),(-8.798,6.824),(-3.901,6.782),(-1.831,6.821),(3.767,-2.793),(3.946,-3.267),(6.718,-2.475),(7.257,-3.241),(8.35,-5.238),(-2.161,-7.114),(-1.731,-7.178),(6.031,-7.383),(-3.736,-3.678),(1.47,2.734),(2.33,3.255),(-11.447,3.13),(9.637,3.544),(10.00,3.05),(6.777,1.565)])
    toys(-11.58,6.21)
    stall(11.28,.562,'e26353',False)
    balloons(-12.732,6.435,1.822)
    balloons(12.395,.657,1.121)
    band(10.48,6.108)
    pennants(-8.337,6.523,-2.13,2.81,13)
    pennants(-2.13,6.523,5.37,2.81,15)
    pennants(-9.567,-7.132,-5.554,.908,9,False)
    pennants(4.617,-7.407,7.028,.984,5,False)
    pennants(-6.13,-3.851,-2.635,.79,7,False)
    pennants(6.633,1.318,9.018,1.146,5,True)
    # Balloon cart at the western end of the audience avenue.
    x=-11.58;y=.61
    box(x,y+.58,.507,2.32,1.13,.934,'5d88ad',.07)
    box(x,y+.58,.978,2.398,1.199,.16,'f6cf8b',.025)
    for i in [-1,1]:
        cyl(x+.91*i,y-.021,.31,.29,.144,timber,n=14,axis='y')
        cyl(x+.91*i,y-.109,.31,.153,.051,'e6aa55',n=14,axis='y')
    for i in [-1,0,1]:
        balloons(x+i*.719,y+.57+i*.214,.94-(i*i)*.34)
        cyl(x+i*.718,y+.57+i*.214,1.143,.19,.271,'e27c70',.239,9)
    # Sound desk with two lights and twin vinyl turntables.
    x=-4.33;y=1.264
    box(x,y,.415,2.458,1.15,.815,'65596f',.06)
    box(x,y,.873,2.585,1.221,.164,'3b3f5b',.043)
    for i in [-1,1]:
        u=x+i*.71
        cyl(u,y,.961,.461,.063,'293348',n=22)
        cyl(u,y,.991,.228,.023,'eb796b' if i<0 else '6bb5b3')
        cyl(u,y,1.009,.047,.036,cream)
        rod((u+.398,y+.48,.998),(u+.227,y+.153,1.052),.033,cream)
        box(u,y-.574,.458,.838,.062,.498,'343558',.029)
        for j in [-2,-1,0,1,2]:
            box(u+.123*j,y-.609,.401,.077,.02,.178+.117*cos(j*1.44+i),[teal,fire,pink][j%3])
    for i in [-1,0,1]:
        box(x+i*.123,y,.972,.061,.723,.036,'616283')
        box(x+i*.123,y+.19*i,.996,.079,.148,.046,cream)
    # Steel-trimmed cases face the crowd. They make it clear why the
    # rear of the desk can be reached only after passing a ribbon gate.
    for x,size in [(-2.351,.962),(-1.25,1.1),(-.143,.969)]:
        y=.457
        box(x,y,.316,size,.491,.576,'3c415b',.028)
        for z in [.084,.524,.592]:
            box(x,y,z,size+.015,.509,.055,'8b8d9e',.009)
        for d in [-1,1]:
            box(x+d*(size*.5-.063),y,.321,.052,.505,.57,'929ba5')
            box(x+d*.231,y-.259,.482,.08,.043,.112,'f7b961',.009)
        box(x,y-.27,.287,.307,.051,.126,'262b44',.014)
        box(x,y-.304,.31,.272,.034,.033,'a9adb9')
    # Red picnic blanket sits away from the end of the stone path.
    x=5.21;y=-3.194
    box(x,y,.028,2.738,1.987,.035,'e9807f',.014)
    for i in [-1,1]:
        box(x+i*1.178,y,.052,.076,1.993,.015,cream)
        box(x,y+i*.829,.051,2.737,.071,.016,cream)
    cyl(x-.485,y-.381,.08,.35,.04,cream)
    for j in [-1,0,1]:
        ball((x-.512+.157*j,y-.412+j*j*.143,.173),.129,'dc4d53')
    box(x+.277,y+.221,.218,.827,.64,.343,'d88747',.04)
    box(x+.277,y+.221,.389,.883,.682,.057,'f9b967',.014)
    for j in [-1,1]:
        box(x+.277+j*.198,y+.221,.479,.057,.063,.168,timber)
    box(x+.277,y+.221,.573,.452,.064,.058,timber)
    for x,y in [(-12.371,-9.243),(-10.811,-9.752),(-1.53,-9.622),(.43,-9.19),(6.377,-9.818),(11.51,-8.957),(14.381,-6.796),(-15.091,2.327)]:
        cyl(x,y,-.505,.273,.022,'eda282',n=12)
        cyl(x,y,-.419,.137,.161,fire,.183,8)
        ball((x,y,-.3),(.101,.101,.139),bulb)

def render():
    for material in bpy.data.materials:
        color=tuple(material.diffuse_color)
        c=material.name.split('.')[-1]
        material.use_nodes=True
        nodes=material.node_tree.nodes
        link=material.node_tree.links.new
        nodes.clear()
        out=nodes.new('ShaderNodeOutputMaterial')
        emit=nodes.new('ShaderNodeEmission')
        emit.inputs[0].default_value=tuple(a*b for a,b in zip(color,(.54,.615,.89,1) if port else (1,.84,.91,1)))
        emit.inputs[1].default_value=.61 if port else .55
        diff=nodes.new('ShaderNodeBsdfDiffuse')
        diff.inputs[0].default_value=color
        if c in [bulb,fire,'ff8977','87f3fd']:
            emit.inputs[0].default_value=color
            emit.inputs[1].default_value=1.45 if c==bulb else 1
        # The white feathers keep a neutral fill in the cool evening light.
        if c in (plumage,mantle,bill):
            emit.inputs[0].default_value=color
            emit.inputs[1].default_value=.74
        both=nodes.new('ShaderNodeAddShader')
        link(emit.outputs[0],both.inputs[0])
        link(diff.outputs[0],both.inputs[1])
        link(both.outputs[0],out.inputs[0])
        material.cycles.emission_sampling='NONE'
    def add(name,data):
        obj=bpy.data.objects.new(name,data)
        scene.collection.objects.link(obj)
        return obj
    cam=add('Camera',bpy.data.cameras.new('Camera'))
    scene.camera=cam
    cam.data.type='ORTHO'
    cam.data.ortho_scale=35.6
    direction=Vector((.435,-.9,.77))
    cam.location=direction*22+Vector((0,0,.62))
    cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler()
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(0,0,0)
    sun=add('Sun',bpy.data.lights.new('Sun','SUN'))
    sun.data.energy=.95 if port else 1.87
    sun.data.angle=.022
    sun.data.color=(.91,.91,1) if port else (1,.78,.54)
    sun.rotation_euler=Vector((.68,.18,-.88)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine='CYCLES'
    scene.view_settings.view_transform='Standard'
    scene.cycles.samples=int(os.getenv('SPP',40))
    scene.cycles.use_denoising=False
    scene.cycles.filter_width=1.19
    scene.cycles.max_bounces=0
    scene.render.film_transparent=True
    width=int(os.getenv('PIX',4300))
    scene.render.resolution_x=width
    scene.render.resolution_y=round(width*.71)
    scene.render.resolution_percentage=100
    out=os.path.abspath(os.getenv('OUT','public/'+stage+'.webp'))
    scene.render.image_settings.file_format='WEBP' if out.endswith('.webp') else 'PNG'
    scene.render.image_settings.color_mode='RGBA'
    scene.render.image_settings.quality=97
    scene.render.filepath=out
    bpy.ops.render.render(write_still=True)


def lamp(x,y,h):
    cyl(x,y,h*.5,.048,h,ink)
    cyl(x,y,.1,.107,.2,ink)
    cyl(x,y,h,.128,.279,bulb,.19,8)
    cyl(x,y,h+.19,.228,.121,deep,.048,8)
    cyl(x,y,h-.136,.155,.061,deep,n=8)
    for j in range(4):
        t=j*pi/2
        rod((x+.13*cos(t),y+.13*sin(t),h-.151),(x+.187*cos(t),y+.187*sin(t),h+.14),.016,ink)

def booth(x,y):
    # Four-cut photo booth with an oversized compact camera and a sample strip.
    body='e68b9a'
    curtain='aa4871'
    glass='4e5574'
    box(x,y+.795,1.247,2.597,1.591,2.492,body,.072)
    box(x,y+.774,.102,2.667,1.684,.209,cream,.027)
    box(x,y+.749,2.435,2.789,1.834,.199,cream,.037)
    box(x-.324,y-.055,1.14,1.521,.098,2.123,glass)
    for i in range(6):
        cyl(x-.938+.241*i,y-.117,1.319,.145,1.751,curtain if i%2 else 'c95876',.14,9)
    box(x-.324,y-.145,2.157,1.698,.17,.133,cream,.021)
    box(x+.843,y-.09,1.316,.628,.112,1.591,cream,.009)
    for j in range(4):
        z=.765+.373*j
        box(x+.844,y-.156,z,.505,.027,.308,['e7a5b0','7dc0c9'][j%2])
        for side in [-1,1]:
            u=x+.842+.103*side
            h=z+.027*side*(1 if j%2 else -1)
            ball((u,y-.176,h-.08),(.097,.025,.059),glass)
            ball((u,y-.18,h+.028),(.085,.025,.083),glass)
            ball((u,y-.20,h+.015),(.066,.025,.055),'ffddb6')
    box(x+.846,y-.074,.365,.52,.059,.085,glass)
    for u in [-.65,-.34,-.03,.28,.59]:
        ball((x+u,y-.186,2.395),.058,bulb)
    box(x,y+.526,2.842,1.137,.495,.628,cream,.048)
    box(x-.011,y+.53,3.198,.429,.371,.133,glass,.026)
    cyl(x,y+.197,2.859,.254,.221,glass,n=24,axis='y')
    cyl(x,y+.059,2.859,.167,.074,'798ab6',n=24,axis='y')
    cyl(x,y+.019,2.859,.092,.028,deep,n=20,axis='y')
    box(x+.373,y+.261,2.982,.168,.049,.093,body,.013)

def pig_sign(x,y,z):
    # The restaurant's only sign is a small sculpted pig on the parapet.
    box(x,y+.12,z,2.07,.27,1.24,'c94343',.126)
    for i in [-1,1]:
        g.prism((x+i*.326,y-.086,z+.278),[(-.151,-.173),(.151,-.173),(i*.133,.255)],.147,'ffb298')
        g.prism((x+i*.326,y-.18,z+.278),[(-.085,-.114),(.085,-.114),(i*.073,.133)],.036,'ed7a78')
    ball((x,y-.184,z),(.575,.14,.45),'ffb69b')
    ball((x,y-.302,z-.107),(.294,.086,.183),'eb7770')
    for i in [-1,1]:
        ball((x+i*.238,y-.316,z+.072),.048,'493045')
        ball((x+i*.102,y-.398,z-.099),.038,'8d4b48')

def grill(x,y):
    # Roof cut away over the seating so the dining room is visible in play.
    # The dynamic charcoal brazier sits on the right of the entrance.
    wood='ae6041'
    iron='414962'
    metal='b6bac1'
    enamel='f7e8c8'
    box(x,y+1.723,.011,7.74,3.752,.066,'ad7963',.055)
    for j in range(12):
        box(x,y+.152+j*.294,.052,7.57,.284,.032,'cf8a56' if j%3 else 'd6905e')
    box(x,y+3.411,1.344,7.72,.214,2.694,wood,.017)
    box(x,y+3.281,1.736,7.612,.064,1.587,'ffba71')
    for i in range(-5,6):
        box(x+i*.644,y+3.219,1.74,.076,.076,1.644,wood)
    for h in [.953,2.524]:
        box(x,y+3.201,h,7.654,.081,.107,'814032')
    for i in [-1,1]:
        u=x+i*3.754
        box(u,y+1.647,.387,.166,3.522,.741,wood)
        box(u,y+1.628,.756,.234,3.576,.094,'834740')
        for d in [1.65,3.375]:
            box(u,y+d,1.368,.174,.164,2.734,'70393a',.011)
        box(u,y+2.513,1.721,.117,1.571,1.54,'ffc374')
        box(u,y+2.522,2.679,.262,1.931,.196,iron)
    # Roof edge, timber rafters and front-facing pig.
    box(x,y+3.149,2.724,7.945,1.043,.181,iron,.017)
    box(x,y+2.617,2.638,7.942,.154,.287,'c44647',.022)
    for j in range(-15,16):
        box(x+j*.249,y+3.134,2.836,.137,1.039,.085,'61647b',.027)
    pig_sign(x,y+2.468,3.118)
    # Low kitchen counter, sauce bottles and stacked plates.
    box(x,y+2.924,.461,2.24,.656,.841,'a44e3b',.03)
    box(x,y+2.913,.889,2.323,.783,.091,enamel,.016)
    for j in range(4):
        cyl(x+.606,y+2.849,.938+j*.047,.237,.047,enamel,.263,16)
    for i,c in enumerate(['598353','e05743','497956']):
        u=x-.866+i*.211
        cyl(u,y+2.817,1.133,.078,.372,c)
        cyl(u,y+2.817,1.362,.04,.142,c)
        box(u,y+2.735,1.13,.119,.016,.153,enamel)
    for i in [-1,1]:
        u=x+i*2.039
        v=y+1.93
        # Stainless exhaust hoods suspended over two circular gas grills.
        box(u,y+2.162,2.641,.112,1.451,.115,iron)
        cyl(u,v,2.303,.131,.8,metal)
        for j in range(5):
            cyl(u,v,2.069+j*.086,.145,.043,'8c909f')
        cyl(u,v,1.804,.358,.317,metal,.132)
        cyl(u,v,1.641,.377,.082,iron)
        cyl(u,v,1.594,.321,.04,bulb)
        # A row of low red stools with dark metal legs.
        for dx,dy in [(-1.115,.083),(1.115,.083),(-.402,-.815),(.63,-.909)]:
            a=u+dx;b=v+dy
            cyl(a,b,.326,.229,.481,iron,.185,10)
            cyl(a,b,.568,.268,.132,'d65046')
        box(u,v,.426,1.397,.938,.722,wood,.024)
        box(u,v,.816,1.859,1.503,.126,'ec9e5e',.049)
        cyl(u,v,.907,.481,.079,metal,n=20)
        cyl(u,v,.954,.417,.041,iron,n=20)
        for j in [-1,0,1]:
            box(u+j*.185,v,.987,.131,.463-.042*j*j,.059,'b96843' if i>0 else 'f68a6b',.021,.22)
        for j,c in enumerate(['8fc262','dd5444','fff0c7','7cb65f']):
            a=u+(.661 if j<2 else -.658); b=v+(-.268 if j%2 else .237)
            cyl(a,b,.944,.127,.11,enamel,.183,12)
            cyl(a,b,1.004,.141,.026,c,n=10)
        # Pendant lights with a short copper shade.
        a=x+i*3.325;b=y+2.828
        cyl(a,b,2.319,.019,.652,iron)
        cyl(a,b,1.967,.242,.208,'bd594e',.08)
        ball((a,b,1.847),.116,bulb)
    box(x-.284,y+.278,.078,1.293,.559,.047,'b24e48',.013)

def hull(x,y,size,paint):
    shape=[(-1.02,-.347),(.398,-.417),(.911,-.24),(1.261,0),(.911,.24),(.398,.417),(-1.02,.347)]
    n=len(shape)
    for a,b,z0,z1,c in [(.71,.94,-.508,-.202,paint),(.94,1,-.202,-.046,cream),(1,1,-.047,0,paint)]:
        vs=[(x+u*s*size,y+v*s*size,h*size) for s,h in [(a,z0),(b,z1)] for u,v in shape]
        fs=[(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
        g.mesh(vs,fs+[tuple(range(n,2*n))],(0,0,0),c)
    layer([(x+u*size*.914,y+v*size*.881) for u,v in shape],0,.023,'c38e6e')

def sailboat(x,y,s,c):
    hull(x,y,s,c)
    cyl(x,y,s*.903,.028,s*1.92,deep)
    for d,color in [(1,cream),(-1,c)]:
        g.prism((x,y,.21*s),[(.062*s*d,0),(.86*s*d,.037*s),(.062*s*d,s*(1.51 if d<0 else 1.235))],.027,color,0)
    g.prism((x,y,1.769*s),[(0,.164),(-.371,.094),(0,.004)],.021,'e56066',0)
    for i in [-1,0,1]:
        box(x+i*.81,y-.88,-.433,.47,.043,.016,'b6d2df')

def ferry(x,y):
    hull(x,y,1.37,'536e99')
    box(x-.089,y,.426,1.632,.883,.818,cream,.039)
    for j in [-1,0,1]:
        box(x-.09+j*.493,y-.456,.517,.351,.033,.338,'416785',.02)
    box(x+.736,y,.523,.079,.63,.338,'416785')
    box(x-.125,y,.893,1.95,1.012,.139,'dd595e',.016)
    cyl(x-.347,y,1.104,.157,.401,'e5af55')
    cyl(x-.347,y,1.325,.168,.087,deep)
    cyl(x+.258,y,1.115,.026,.375,deep)
    ball((x+.258,y,1.337),.096,bulb)
    for j in [-1,1]:
        ball((x+j*.92,y-.47,-.094),(.151,.143,.225),deep)
    for i in [-1,0,1]:
        box(x+i*.87,y-.951,-.438,.45,.055,.016,'b1d6df')

def rails(x,y,end):
    n=round(end-x)
    for i in range(n+1):
        u=x+(end-x)*i/n
        cyl(u,y,.31,.066,.633,'566583')
        cyl(u,y,.621,.071,.091,cream)
    for z in [.29,.522]:
        box((x+end)*.5,y,z,end-x,.06,.062,'f4d3be')

def ring(x,y):
    # Dockside lifesaver, aligned with the path rather than the screen.
    cyl(x,y,.529,.052,1.083,deep)
    box(x,y,.956,.669,.068,.084,deep)
    for i in range(24):
        a,b=pi*i/12,pi*(i+1)/12
        rod((x+.327*cos(a),y-.071,.671+.327*sin(a)),(x+.327*cos(b),y-.071,.671+.327*sin(b)),.089,cream if i%6 in (0,5) else 'fb6c32')

def dock():
    # The plank promenade is continuous between the two outer crossings.
    for u in [-1.35,5.6]:
        box(u,-5.27,-.255,1.65,2.974,.524,'bc8768')
        for i in range(11):
            box(u,-3.941-.267*i,.017,1.638,.251,.026,'efb282' if i%3 else 'e2a476')
    box(2.125,-7.53,-.247,8.612,1.652,.521,'bb8965')
    for i in range(32):
        box(-2.047+i*.269,-7.53,.021,.251,1.627,.035,'efb282' if i%4 else 'e3a777')
    for u,v in [(-2.126,-5.29),(6.36,-5.29),(.24,-6.745),(4.09,-6.745),(-2.119,-8.313),(-.432,-8.313),(1.254,-8.313),(2.953,-8.313),(4.656,-8.313),(6.349,-8.313)]:
        cyl(u,v,-.081,.113,.721,'8e5b56',n=10)
        cyl(u,v,.258,.124,.112,'f8e1bf',n=10)
    box(-2.248,-6.884,-.247,.45,.455,.521,'bb8965')
    ring(-2.31,-6.874)
    ferry(2.016,-10.371)

def gull(x,y,h):
    for s in (-1,1):
        cyl(x,y+s*.048,h+.046,.015,.092,bill,n=7)
        ball((x+.016,y+s*.048,h+.013),(.05,.03,.015),bill)
    ball((x,y,h+.178),(.226,.143,.125),plumage)
    ball((x+.135,y,h+.311),.129,plumage)
    ball((x+.167,y-.105,h+.349),.025,'24273f')
    ball((x-.205,y-.071,h+.206),(.111,.076,.044),'465572',(0,.17,0))
    ball((x-.066,y-.077,h+.206),(.181,.098,.087),mantle,(0,.14,0))
    g.prism((x+.225,y,h+.307),[(0,-.032),(.142,-.018),(.122,.022),(0,.045)],.093,bill,.009)

def harbor():
    coast([(-14.583,-4.44),(-13.778,-5.837),(-8.578,-6.089),(-4.32,-5.623),(-2.772,-4.438),(.46,-4.434),(3.641,-4.468),(7.161,-4.489),(10.107,-5.6),(14.32,-4.518),(14.93,-2.16),(14.47,6.14),(12.39,8.36),(10.44,8.331),(10.217,10.137),(3.536,9.956),(-1.324,9.135),(-5.273,9.677),(-11.523,9.171),(-14.678,7.995),(-14.157,2.238)],'92b697','eed8bc','93c6cf')
    for x,y,w,d in [(-11.126,-1.056,4.931,2.716),(-4.317,-1.127,4.113,2.671),(-4.416,3.296,4.258,2.65),(2.25,-1.183,5.018,2.797),(9.766,-1.01,5.517,2.512),(10.665,4.917,5.561,4.965),(-5.281,7.602,4.591,2.509)]:
        grass(x,y,w,d,r.choice(['83ad85','77a98d','7aad8e']))
    path(-12.43,-3.25,5.6,-3.25,1.68)
    path(-11.61,1.15,11.38,1.15,1.68)
    path(-10.67,5.4,-1.35,5.4,1.68)
    for u,d in [(-7.4,5.4),(-1.35,5.4),(5.6,6.07)]:
        path(u,-3.25,u,d,1.651)
    dock()
    booth(-10.67,6.62)
    grill(5.6,6.055)
    stall(11.38,2.357,'d95749',True)
    sailboat(-8.77,-8.68,1.46,'e37369')
    sailboat(-4.791,-9.721,1.08,'8dc2c5')
    for a in [(-13.112,3.461,2.58,'518974'),(-7.385,7.811,3.112,'729e81'),(-5.982,7.322,2.761,'6c8f6d'),(-.922,7.762,3.383,'518974'),(11.494,6.278,3.18,'4a8d83'),(12.821,5.885,2.453,'709d7b'),(1.19,3.458,2.09,'53846e'),(2.449,3.368,1.65,'588b71'),(11.818,-1.92,1.83,'46836f'),(13.364,-1.985,2.08,'719a74'),(-11.879,-1.296,1.926,'53967b')]:
        tree(*a)
    garden([(-12.371,.379,.488),(-11.922,3.233,.662),(-8.873,7.574,.465),(-4.936,7.211,.643),(-2.636,7.451,.824),(.094,6.96,.541),(3.325,3.324,.522),(.698,2.684,.479),(10.418,5.347,.586),(11.114,4.911,.574),(12.91,2.912,.583),(-9.698,-1.259,.576),(9.531,-2.312,.552),(-4.625,-1.22,.523),(-4.716,3.492,.499),(-5.213,3.017,.431),(-9.938,3.155,.331),(1.991,-1.182,.431),(2.973,-.772,.341)],['59866d','508a73','65956c'])
    flowers([(-10.717,-1.62),(-10.182,-.922),(-2.919,3.451),(-4.631,-1.669),(-3.794,-.912),(7.583,-1.675),(-6.812,-4.677),(-3.671,6.861),(.934,-1.778),(3.761,2.798),(9.751,3.318)])
    rails(-12.394,-5.061,-4.783)
    rails(-12.651,2.474,-9.492)
    rails(7.26,-4.103,12.844)
    lamp(-8.84,2.569,1.441)
    lamp(-3.33,7.167,1.969)
    lamp(4.08,-1.658,1.406)
    lamp(7.55,3.411,1.781)
    lamp(13.112,1.371,1.711)
    lamp(-9.394,-1.884,1.505)
    for u,v,z in [(-13.391,-3.989,.309),(-13.347,-4.671,.31),(-13.361,-4.332,.909),(-3.293,3.471,.309),(8.737,-2.508,.316),(8.192,-2.63,.31),(8.434,-2.564,.91)]:
        box(u,v,z,.592,.597,.573,'a36f58',.031)
        for i in [-1,1]:
            box(u+.19*i,v,z,.064,.638,.619,'e9a975',.013)
    for x,y,s in [(-14.826,-3.398,.382),(-15.089,-2.882,.288),(-15.105,-2.393,.261),(8.357,-6.451,.447),(8.965,-6.213,.275),(13.077,-5.524,.397),(12.484,-5.848,.301),(12.395,-6.264,.238)]:
        bush(x,y,-.57,s,s*1.225,'677e97')
    # Place each pair of feet on a cap, the upper rail or the paving.
    for x,y,h in [(-12.34,2.474,.553),(-11.598,2.474,.667),(-10.545,2.474,.667),(-9.955,1.924,.016),(-11.16,1.927,.016),(-5.37,-5.061,.553),(8.934,-4.103,.553),(8.058,-4.103,.553)]:
        gull(x,y,h)
    for x,y in [(-12.618,-7.619),(-5.753,-7.392),(-.55,-9.816),(.766,-11.264),(7.341,-8.825),(9.749,-6.968),(13.776,-4.968),(14.889,1.976)]:
        for j in range(2):
            box(x+j*.177,y+j*.136,-.483,.373*(1-.353*j),.047,.012,'a4cfde')

if port:
    harbor()
else:
    festival()
render()
