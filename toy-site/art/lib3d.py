import bpy, math, random, sys, numpy as np
from mathutils import Vector, Matrix, Euler
pi=math.pi
def srgb(h):
    h=h.lstrip('#'); h=h if len(h)==6 else ''.join(q*2 for q in h); return tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (0,2,4))+(1,)
def start(w=1080,h=1350,width=8,bg='#ffffff',world=.35,samples=96,transparent=False):
    bpy.ops.wm.read_factory_settings(use_empty=True); S=bpy.context.scene; S.render.engine='CYCLES'; c=S.cycles; c.samples=samples; c.use_adaptive_sampling=True; c.adaptive_threshold=.03
    c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=6; c.caustics_reflective=False; c.caustics_refractive=False
    S.render.resolution_x=w; S.render.resolution_y=h; S.render.film_transparent=transparent; S.view_settings.view_transform='AgX'; S.view_settings.look='AgX - Medium High Contrast'; S.view_settings.exposure=.45
    W=bpy.data.worlds.new('w'); S.world=W; W.use_nodes=True; b=W.node_tree.nodes.get('Background') or W.node_tree.nodes.new('ShaderNodeBackground'); b.inputs[0].default_value=srgb(bg); b.inputs[1].default_value=world
    if not W.node_tree.nodes.get('World Output'):
        o=W.node_tree.nodes.new('ShaderNodeOutputWorld'); W.node_tree.links.new(b.outputs[0],o.inputs[0])
    cam=bpy.data.cameras.new('c'); o=bpy.data.objects.new('c',cam); S.collection.objects.link(o); S.camera=o; o.location=(0,0,30); cam.type='ORTHO'; cam.ortho_scale=max(width,width*h/w); return S
def light(loc,size,power,color='#ffffff',target=(0,0,0)):
    l=bpy.data.lights.new('a','AREA'); l.size=size; l.energy=power; l.color=srgb(color)[:3]; o=bpy.data.objects.new('a',l); bpy.context.scene.collection.objects.link(o); o.location=loc
    o.rotation_euler=(Vector(target)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); return o
def mat(name,color,rough=.6,metal=0,sheen=0,sheencol=None,bump=0,bscale=60,sss=0,coat=0,attr=False,var=0,emit=0,aniso=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links; p=n.get('Principled BSDF')
    p.inputs['Base Color'].default_value=srgb(color); p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal; p.inputs['Sheen Weight'].default_value=sheen; p.inputs['Sheen Roughness'].default_value=.35
    if sheencol: p.inputs['Sheen Tint'].default_value=srgb(sheencol)
    p.inputs['Coat Weight'].default_value=coat; p.inputs['Subsurface Weight'].default_value=sss; p.inputs['Subsurface Radius'].default_value=(.15,.08,.05); p.inputs['Anisotropic'].default_value=aniso
    if emit: p.inputs['Emission Color'].default_value=srgb(color); p.inputs['Emission Strength'].default_value=emit
    if attr:
        a=n.new('ShaderNodeVertexColor'); a.layer_name='Col'; L.new(a.outputs[0],p.inputs['Base Color'])
    if bump:
        t=n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=bscale; t.inputs['Detail'].default_value=6; g=n.new('ShaderNodeTexCoord'); L.new(g.outputs['Object'],t.inputs['Vector']); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=bump; b.inputs['Distance'].default_value=.02; L.new(t.outputs[0],b.inputs['Height']); L.new(b.outputs[0],p.inputs['Normal'])
        if var:
            r=n.new('ShaderNodeMapRange'); r.inputs['To Min'].default_value=rough-var; r.inputs['To Max'].default_value=rough+var; L.new(t.outputs[0],r.inputs['Value']); L.new(r.outputs[0],p.inputs['Roughness'])
    return m
gold=lambda c='#f3cd86',r=.22: mat('gold',c,r,1,bump=.12,bscale=9,var=.08)
paper=lambda c,b=.35: mat('paper',c,.85,bump=b,bscale=45,sheen=.1)
def add(o,m=None):
    bpy.context.scene.collection.objects.link(o)
    if m: o.data.materials.append(m)
    return o
def mesh(verts,faces,m=None,smooth=True,cols=None,solid=0,sub=0):
    d=bpy.data.meshes.new('m'); d.from_pydata([tuple(v) for v in verts],[],[tuple(f) for f in faces]); d.update()
    if smooth: d.polygons.foreach_set('use_smooth',[True]*len(d.polygons))
    if cols is not None:
        a=d.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.asarray(cols,dtype=np.float32).ravel())
    o=add(bpy.data.objects.new('m',d),m)
    if solid: x=o.modifiers.new('s','SOLIDIFY'); x.thickness=solid
    if sub: x=o.modifiers.new('u','SUBSURF'); x.levels=x.render_levels=sub
    return o
def grid_faces(nx,ny): return [(j*nx+i,j*nx+i+1,(j+1)*nx+i+1,(j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
def field(w,h,nx,ny,f,m,z=0):
    X,Y=np.meshgrid(np.linspace(-w/2,w/2,nx),np.linspace(-h/2,h/2,ny)); Z=f(X,Y)+z; return mesh(np.stack([X,Y,Z],-1).reshape(-1,3),grid_faces(nx,ny),m)
def tube(pts,r,m,radii=None,z=0,cyclic=False):
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=cyclic; s.use_smooth=True
    for i,p in enumerate(pts): s.points[i].co=(p[0],p[1],(p[2] if len(p)>2 else 0)+z,1); s.points[i].radius=radii[i] if radii is not None else 1
    return add(bpy.data.objects.new('t',c),m)
def shape(outlines,m,z=0,th=.06,bev=.012):
    """плоская вырезка: первый контур внешний, остальные дырки"""
    c=bpy.data.curves.new('s','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=th/2; c.bevel_depth=bev; c.bevel_resolution=2
    for pts in outlines:
        s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for i,p in enumerate(pts): s.points[i].co=(p[0],p[1],0,1)
    o=add(bpy.data.objects.new('s',c),m); o.location.z=z; return o
def circle(r,cx=0,cy=0,n=120,a0=0,a1=2*pi): return [(cx+r*math.cos(a0+(a1-a0)*i/n),cy+r*math.sin(a0+(a1-a0)*i/n)) for i in range(n)]
BALL={}
def ball(x,y,z,r,m):
    k=m.name; d=BALL.get(k)
    try: d and d.name
    except ReferenceError: d=None
    if not d:
        V=[(math.sin(pi*j/20)*math.cos(2*pi*i/36),math.sin(pi*j/20)*math.sin(2*pi*i/36),math.cos(pi*j/20)) for j in range(21) for i in range(36)]
        o=mesh(V,[(j*36+i,j*36+(i+1)%36,(j+1)*36+(i+1)%36,(j+1)*36+i) for j in range(20) for i in range(36)],m); BALL[k]=o.data
    else: o=add(bpy.data.objects.new('b',d))
    o.location=(x,y,z); o.scale=(r,r,r); return o
def tr(p,x,y,s,rot,flip=1): c,q=math.cos(rot),math.sin(rot); return (x+s*(flip*p[0]*c-p[1]*q),y+s*(flip*p[0]*q+p[1]*c))
def horn(x,y,s,rot,m,r=.05,z=0,turns=1.5,stem=.55):
    """қошқар мүйіз: стебель и два сужающихся завитка с шариками"""
    for f in (1,-1):
        P=[(0,-stem*(1-i/12)) for i in range(12)]; N=90; R=.42
        for k in range(N+1):
            t=k/N; th=t*turns*2*pi; q=R*(1-.8*t); P.append((R-q*math.cos(th),q*math.sin(th)*1.02))
        n=len(P); tube([tr(p,x,y,s,rot,f) for p in P],r*s,m,[.55+.75*math.sin(pi*min(1,i/n*1.15+.1))**.8 if i<n*.8 else max(.35,.9-(i/n-.8)*2) for i in range(n)],z)
        e=tr(P[-1],x,y,s,rot,f); ball(e[0],e[1],z,r*s*1.35,m)
    a=tr((0,-stem-.12),x,y,s,rot); ball(a[0],a[1],z,r*s*1.6,m)
def shanyrak(x,y,R,m,z=0,r=.06):
    tube(circle(R,x,y),r*1.7,m,z=z,cyclic=True); tube(circle(R*.86,x,y),r*.6,m,z=z,cyclic=True)
    for a in (0,pi/2):
        for k in (-1,0,1):
            d=k*R*.17; h=math.sqrt(R*R-d*d); P=[(-h+2*h*i/40,d,.35*R*(1-(-1+2*i/40)**2)) for i in range(41)]; c,s=math.cos(a),math.sin(a)
            tube([(x+p[0]*c-p[1]*s,y+p[0]*s+p[1]*c,p[2]) for p in P],r*.8,m,z=z)
    for k in range(32):
        a=(k+.5)*2*pi/32; tube([(x+math.cos(a)*q,y+math.sin(a)*q) for q in (R*1.07,R*1.3)],r*.55,m,z=z); ball(x+math.cos(a)*R*1.33,y+math.sin(a)*R*1.33,z,r*.95,m)
def petal(L,Wd,cup=.25,curl=.2,tip=.0,ruff=0,rnd=random,nx=19,ny=25,notch=0):
    V=[]; ph=rnd.random()*6
    for j in range(ny):
        v=j/(ny-1); w=Wd*(math.sin(pi*min(1,(v**1.45)*.84+.07))**.7)*(1-tip*v**3)
        for i in range(nx):
            u=-1+2*i/(nx-1); yy=v*L*(1-.10*u*u*v)-(notch*L*math.exp(-(u*4)**2)*v**6); V.append((u*w/2,yy,cup*Wd*u*u+curl*L*v*v+ruff*math.sin(u*5+ph+v*4)*v*v*Wd))
    return V,grid_faces(nx,ny),nx,ny
def mixc(a,b,t): return tuple(a[i]*(1-t)+b[i]*t for i in range(4))
def put(V,M): return [M@Vector(v) for v in V]
def flower(x,y,z,s,m,c0,c1,rings,rnd,tilt=(0,0),notch=0,ruff=.05):
    """rings: [(кол-во, длина, ширина, подъём в градусах, cup, curl)]"""
    B=Matrix.Translation((x,y,z))@Euler((tilt[0],tilt[1],rnd.random()*6)).to_matrix().to_4x4()@Matrix.Scale(s,4)
    for ri,(n,L,Wd,up,cup,curl) in enumerate(rings):
        for k in range(n):
            V,F,nx,ny=petal(L*(.94+rnd.random()*.12),Wd,cup,curl,0,ruff,rnd,notch=notch); M=B@Matrix.Rotation(2*pi*k/n+ri*.6+rnd.uniform(-.08,.08),4,'Z')@Matrix.Translation((0,.04,ri*.035+k*.004))@Matrix.Rotation(math.radians(up+rnd.uniform(-5,5)),4,'X')
            a=.92+rnd.random()*.12; C=[tuple(min(1,q*a) for q in mixc(c0,c1,(j/(ny-1))**.8)[:3])+(1,) for j in range(ny) for i in range(nx)]; mesh(put(V,M),F,m,cols=C,solid=.012)
    return B
def leaf(x,y,z,L,Wd,rot,m,c0,c1,rnd,lift=.15):
    V,F,nx,ny=petal(L,Wd,.35,rnd.uniform(-.05,.18),.75,.03,rnd); M=Matrix.Translation((x,y,z))@Matrix.Rotation(rot-pi/2,4,'Z')@Matrix.Rotation(lift,4,'X')@Matrix.Rotation(rnd.uniform(-.4,.4),4,'Y')
    C=[mixc(c0,c1,j/(ny-1)*.7+(.3 if abs(i-nx//2)<1 else 0)) for j in range(ny) for i in range(nx)]; return mesh(put(V,M),F,m,cols=C,solid=.01)
def fbm(X,Y,seed=1,oct=6,ridged=False):
    """гладкий многослойный шум: рельеф, облака"""
    g=np.random.default_rng(seed); Z=np.zeros_like(X,float); a=1.0; n=0
    for o in range(oct):
        T=g.random((256,256)); x=X*2**o+o*17.3; y=Y*2**o+o*9.7; i=np.floor(x).astype(int); j=np.floor(y).astype(int); u=x-i; v=y-j; u=u*u*u*(u*(u*6-15)+10); v=v*v*v*(v*(v*6-15)+10)
        q=lambda p,k:T[(j+k)%256,(i+p)%256]
        w=(q(0,0)*(1-u)+q(1,0)*u)*(1-v)+(q(0,1)*(1-u)+q(1,1)*u)*v
        if ridged: w=(1-abs(2*w-1))**1.6
        Z+=a*w; n+=a; a*=.5
    return Z/n
def silk(rnd,amp=.5,freq=1.0,ang=.6):
    a=[(rnd.uniform(.5,1.4)*freq,rnd.uniform(0,6),rnd.uniform(-.5,.5)) for _ in range(6)]
    def f(X,Y):
        c,s=math.cos(ang),math.sin(ang); U=X*c+Y*s; V=-X*s+Y*c; W=U+.7*np.sin(V*.55+1)+.35*np.sin(V*1.1+U*.4+2); Z=0*X
        for i,(k,p,t) in enumerate(a): q=np.sin(W*k*(1+i*.25)+p+V*t); Z=Z+(1-np.sqrt(q*q+.03))*(.9/(1+i*.6))
        return amp*(Z-Z.mean())
    return f
def save(name,q=90):
    S=bpy.context.scene; t=S.render.film_transparent; S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGBA' if t else 'RGB'; S.render.filepath=f'{__import__("os").getcwd()}/o/{name}.png'; bpy.ops.render.render(write_still=True); print('OK',name,flush=True)
