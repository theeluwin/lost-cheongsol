"""Two small campus buildings. World axes are X east, Y north and Z up."""
from math import cos, sin, pi, atan2, hypot
import bpy

INK = '34506A'
ROOF = '4B6A7E'
IVORY = 'FFF3DB'
CREAM = 'FFFBEF'
TRIM = 'EAD6B6'
GLASS = '80B2C8'
DOOR = 'B95842'
RED = 'DD6752'
STONE = 'C1B7A7'


def _linear(c):
    c /= 255
    return ((c+.055) / 1.055)**2.4 if c > .04045 else c/12.92


class Solid:
    def __init__(self, name, x, y):
        self.name, self.x, self.y = name, x, y
        self.materials = {}

    def prism(self, x, y, z, profile, length, tint, rotation=(0, 0, 0)):
        # Counterclockwise profile in the facade plane.
        v = [(a, b, c) for b in (-length*.5, length*.5) for a,c in profile]
        n = len(profile)
        f = [tuple(range(n)), tuple(range(n, n*2))[::-1]]
        f += [(i, i+n, (i+1)%n+n, (i+1)%n) for i in range(n)]
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(v, [], f)
        mesh.update()
        if tint not in self.materials:
            mat = bpy.data.materials.new('Paint.'+tint)
            mat.diffuse_color = tuple(_linear(c) for c in bytes.fromhex(tint))+(1.,)
            mat.roughness = 1
            self.materials[tint] = mat
        mesh.materials.append(self.materials[tint])
        obj = bpy.data.objects.new(self.name,mesh)
        obj.location = (self.x+x,self.y+y,z)
        obj.rotation_euler = rotation
        bpy.context.scene.collection.objects.link(obj)
        return obj

    def box(self, x,y,z, w,d,h, tint, rot=(0,0,0)):
        a,b = w*.5, h*.5
        return self.prism(x,y,z,[(-a,-b),(a,-b),(a,b),(-a,b)],d,tint,rot)

    def disk(self, x,y,z,r,d,tint):
        return self.prism(x,y,z,[(r*cos(i*pi/16),r*sin(i*pi/16)) for i in range(32)],d,tint)


def laboratory():
    a = Solid('Seminar hall', 3.5,2.1)
    b = a.box
    b(0,1.395,1.21, 4.4,2.61,2.42, IVORY)
    b(0,1.395,.136, 4.45,2.66,.272, STONE)
    # Ridge runs across the building. The slightly projecting central bay
    # carries its own transverse gable and the campus clock.
    a.prism(0,1.395,2.416,[(-1.305,0),(1.305,0),(0,.98)],4.4,IVORY,(0,0,pi*.5))
    wing=[(-1.48,-.13),(0,.98),(1.48,-.13),(1.48,.025),(0,1.135),(-1.48,.025)]
    for side in (-1,1):
        a.prism(side*1.5625,1.395,2.416,wing,1.635,ROOF,(0,0,pi*.5))
    # The eave stops on each side of the clock bay.
    a.prism(0,1.395,2.416,[(-1.28,.02),(0,.98),(1.48,-.13),(1.48,.025),(0,1.135),(-1.28,.175)],1.49,ROOF,(0,0,pi*.5))
    for side in [-1,1]:
        # A single tall window on each wing.
        x=side*1.466
        b(x,.069,1.37, .86,.07,1.47, INK)
        b(x,.026,1.37, .733,.024,1.35, GLASS)
        b(x,.005,1.72, .82,.033,.059, CREAM)
        b(x,.005,1.18, .048,.031,1.045, CREAM)
        b(x,.006,.622, .952,.18,.09, TRIM)
    for y in [.81,1.98]:
        b(2.217,y,1.37,.059,.72,1.47, INK)
        b(2.252,y,1.37,.023,.61,1.35, GLASS)
        b(2.273,y,1.72,.03,.68,.059, CREAM)
    a.prism(0,.70,0,[(-.745,0),(.745,0),(.745,3.19),(0,3.81),(-.745,3.19)],1.42,IVORY)
    a.prism(0,.655,0,[(-.888,3.075),(0,3.81),(.888,3.075),(.888,3.255),(0,3.99),(-.888,3.255)],1.68,ROOF)
    z=2.742
    a.disk(0,-.052,z,.46,.115, INK)
    a.disk(0,-.116,z,.389,.019, CREAM)
    for angle,length in [(-.94,.219),(.49,.292)]:
        b(.5*length*sin(angle),-.134,z+.5*length*cos(angle),.049,.022,length,INK,(0,angle,0))
    a.disk(0,-.156,z,.049,.032,DOOR)
    b(0,-.014,1.094,1.08,.08,1.78,'8D4434')
    b(0,-.062,1.091,.94,.029,1.655,DOOR)
    b(0,-.083,1.51,.71,.021,.604,'B9DCE1')
    a.disk(.329,-.104,1.024,.049,.072,'FFC565')
    b(0,-.09,2.041,1.305,.285,.092,ROOF)
    b(0,-.275,.059,1.398,.61,.118,STONE)
    b(0,-.158,.17,1.286,.38,.114,'D6CBBB')


def store():
    a = Solid('Snack kiosk',6.35,-1.77)
    b = a.box
    b(0,.92,.85,2.28,1.34,1.70,IVORY)
    b(0,.915,1.924,2.31,1.36,.472,RED)
    b(0,.91,2.174,2.446,1.548,.11,'B85242')
    b(0,.224,1.278,1.954,.081,1.06,'434F59')
    b(0,.155,.405,2.15,.301,.81,'DEA469')
    b(0,.127,.818,2.299,.448,.106,'A66643')
    # Five broad fabric panels with a short valance.
    depth=.639
    drop=.383
    for i in range(-2,3):
        tint=RED if i%2==0 else CREAM
        b(i*.494,.278-depth/2,2.10-drop/2,.494,hypot(depth,drop),.086,tint,(atan2(drop,depth),0,0))
        b(i*.494,-.336,1.65,.494,.062,.195,tint)
    b(1.157,.92,1.113,.052,.802,.72,'956043')
    b(1.188,.92,1.113,.024,.684,.613,GLASS)
    b(1.207,.92,1.113,.024,.054,.655,IVORY)
    # A few unlabelled drink bottles and potato-chip packets.
    for i,c in enumerate(('ECA543','F4C25A','ECA543')):
        x=-.71+i*.263
        b(x,.065,1.041,.214,.104,.351,c,(-.136,0,.04))
        a.disk(x,.007,1.04,.067,.024,IVORY)
    for x,c in ((.415,'9CCEB7'),(.655,'EF985F')):
        b(x,.064,1.006,.164,.136,.268,c)
        b(x,.064,1.171,.094,.086,.082,IVORY)


def build_architecture():
    laboratory()
    store()
