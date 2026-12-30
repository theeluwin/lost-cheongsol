"""Compact parametric props for Cheongsol's campus, metres and sRGB swatches."""
from math import sin, cos, pi, atan2, hypot
from mathutils import Vector
import random
import bpy
from functools import lru_cache

@lru_cache(None)
def _paint(color):
    mat = bpy.data.materials.new('Campus.'+color)
    mat.use_nodes = True
    def linear(c):
        c/=255
        return c/12.92 if c<.04045 else ((c+.055)/1.055)**2.4
    rgba = tuple(linear(c) for c in bytes.fromhex(color)) + (1.,)
    mat.diffuse_color = rgba
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = rgba
    shader.inputs['Roughness'].default_value = .65
    shader.inputs['Specular IOR Level'].default_value=.20
    return mat

class _Prop:
    def __init__(self, name, x, y):
        self.name = name
        self.origin = Vector((x,y,0))
    def mesh(self,points,faces,p,c,bevel=0,rot=(0,0,0),smooth=False):
        d=bpy.data.meshes.new(self.name)
        d.from_pydata(points,(),faces)
        d.materials.append(_paint(c))
        d.update()
        if smooth:
            for f in d.polygons: f.use_smooth=True
        o=bpy.data.objects.new(self.name,d)
        bpy.context.collection.objects.link(o)
        o.location=self.origin+Vector(p)
        o.rotation_euler=rot
        if bevel:
            b=o.modifiers.new('Radius','BEVEL')
            b.width=bevel
            b.segments=2
            b.harden_normals=True
            b.limit_method='ANGLE'
        return o
    def box(self,p,s,c,b=.015,r=(0,0,0)):
        x,y,z=[i*.5 for i in s]
        points=[(a*x,t*y,k*z) for k in [-1,1] for a,t in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        faces=[(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
        return self.mesh(points,faces,p,c,min(min(s)*.44,b),r)
    def prism(self,p,coords,depth,c,b=.012):
        # Anticlockwise outline viewed from front
        n=len(coords)
        pts=[(x,y,z) for y in [-depth/2,depth/2] for x,z in coords]
        fs=[tuple(range(n)),tuple(reversed(range(n,2*n)))]
        fs.extend([(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)])
        return self.mesh(pts,fs,p,c,b)
    def cyl(self,p,r,h,c,axis='z',n=20,b=.009,r2=None):
        points=[(rad*cos(2*pi*j/n),rad*sin(2*pi*j/n),k) for k,rad in [(-h/2,r),(h/2,r2 or r)] for j in range(n)]
        fs=[tuple(reversed(range(n))),tuple(range(n,2*n))]
        fs.extend([(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)])
        return self.mesh(points,fs,p,c,min(h*.4,b),{'x':(0,pi/2,0),'y':(pi/2,0,0),'z':(0,0,0)}[axis])
    def ball(self,p,s,c,r=(0,0,0)):
        if type(s) in (int,float):s=(s,s,s)
        n=9
        points=[(s[0]*cos(a)*cos(b),s[1]*sin(a)*cos(b),s[2]*sin(b)) for b in [pi*(i/6-.5) for i in range(1,6)] for a in [2*pi*j/n for j in range(n)]]
        points.extend([(0,0,-s[2]),(0,0,s[2])])
        fs=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j) for i in range(4) for j in range(n)]
        fs.extend([(j,5*n,(j+1)%n) for j in range(n)])
        fs.extend([(4*n+j,4*n+(j+1)%n,5*n+1) for j in range(n)])
        return self.mesh(points,fs,p,c,0,r,True)
