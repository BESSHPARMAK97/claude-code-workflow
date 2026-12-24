"""Сборка юрты: python yurt.py <масштаб> <кадры через запятую или a:b:шаг>"""
from lib3d import *
import time, os
N=72; Q=float(sys.argv[1]); a=sys.argv[2]; FR=list(range(*map(int,a.split(':')))) if ':' in a else [int(q) for q in a.split(',')]
R0,H0,R1,H1=3.0,1.75,.8,3.45; DG=.20
S=start(int(540*Q),int(960*Q),bg='#f7c9a0',world=.55,samples=12); S.view_settings.exposure=.25; S.cycles.max_bounces=4
cam=S.camera; cam.data.type='PERSP'; cam.data.lens=30; cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=36; cam.data.clip_end=300
sun=bpy.data.lights.new('s','SUN'); sun.energy=3.2; sun.angle=.05; sun.color=srgb('#ffd3a0')[:3]; so=bpy.data.objects.new('s',sun); S.collection.objects.link(so); so.rotation_euler=(math.radians(52),0,math.radians(-38))
wood=mat('wood','#a9552c',.45,bump=.9,bscale=26,coat=.15); red=mat('red','#a11d20',.6,bump=.3,bscale=20); g=gold(); felt=mat('felt','#efe5d2',.97,sheen=.8,sheencol='#ffffff',bump=1.6,bscale=34); crm=mat('crm','#fff0d2',.9)
rnd=random.Random(5)
ground=field(60,60,260,260,lambda X,Y:.35*(fbm(X*.12+3,Y*.12,3)-.5)*np.clip((np.hypot(X,Y)-3.5)/4,0,1),mat('grass','#6b7d38',.95,bump=1.2,bscale=22))
def scatter(n,seed,far=False):
    """трава: каждый стебель изогнут, всё одним объектом"""
    g=np.random.default_rng(seed); y=-13.5+g.random(n)**1.25*19; x=(g.random(n)-.5)*(9+1.0*(y+13.5)); 
    if far: y=5+g.random(n)*20; x=(g.random(n)-.5)*(28+y)
    k=(np.hypot(x,y)>3.42)&~((abs(x)<.55)&(y<-2.8)&(g.random(n)<.85)); x,y=x[k],y[k]; n=len(x)
    cl=fbm(x*.9+7,y*.9,11,3); h=(.05+.20*cl**1.5+.05*g.random(n)); a=g.random(n)*2*pi; b=.35+g.random(n)*.8; w=(.006+.006*g.random(n))*(4 if far else 1); h=h*(1.5 if far else 1); dx,dy=np.cos(a),np.sin(a); T=np.array([0,.35,.7,1.]); V=[];C=[]
    z0=.35*(fbm(x*.12+3,y*.12,3)-.5)*np.clip((np.hypot(x,y)-3.5)/4,0,1); tone=g.random(n); dry=fbm(x*.35,y*.35+4,5,3)
    c0=np.array(srgb('#2f4d1c')[:3]); c1=np.array(srgb('#8fae4a')[:3]); c2=np.array(srgb('#d8c274')[:3])
    for j,t in enumerate(T):
        bend=h*b*t*t; ww=w*(1-t)**.7+.0006
        for sg in (-1,1): V.append(np.stack([x+dx*bend-dy*ww*sg,y+dy*bend+dx*ww*sg,z0+h*t*(1-.15*b*t)],1)); m=np.clip(dry*1.7-.55+tone*.25,0,1)[:,None]; top=c1*(1-m)+c2*m; c=c0*(1-t)+top*t; C.append(np.concatenate([c,np.ones((n,1))],1))
    V=np.stack(V,1).reshape(-1,3); C=np.stack(C,1).reshape(-1,4); base=np.arange(n)[:,None]*8; F=np.concatenate([base+np.array([[2*j,2*j+1,2*j+3,2*j+2]]) for j in range(3)])
    d=bpy.data.meshes.new('g'); d.vertices.add(len(V)); d.vertices.foreach_set('co',V.astype(np.float32).ravel()); d.loops.add(F.size); d.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); d.polygons.add(len(F)); d.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); d.update(calc_edges=True); d.validate(); c=d.color_attributes.new('Col','FLOAT_COLOR','POINT'); c.data.foreach_set('color',C.astype(np.float32).ravel()); add(bpy.data.objects.new('g',d),mat('blade','#fff',.6,attr=True,sss=.15))
scatter(150000,2); scatter(60000,4,True)
# горы: рельеф с хребтами, снег на высоте, дымка вдаль
def range_(y0,y1,amp,base,seed,haze,snow):
    X,Y=np.meshgrid(np.linspace(-46,46,520),np.linspace(y0,y1,170)); e=np.sin(np.clip((Y-y0)/(y1-y0),0,1)*pi)**.8; r=fbm(X*.055+seed,Y*.075,seed,7,True); Z=amp*e*(base+(1-base)*r**1.15*1.45)*(.72+.5*fbm(X*.03,Y*0+seed,seed+4,2))-.6
    gx=np.gradient(Z,axis=1); gy=np.gradient(Z,axis=0); st=np.hypot(gx/(92/520),gy/((y1-y0)/170)); A=lambda c:np.array(srgb(c)[:3]); q=np.clip((Z/amp-snow+.12*(fbm(X*.4,Y*.4,9,4)-.5))/.10,0,1)*np.clip(1.9-st*.75,0,1); q=q[...,None]; f=np.clip(1-Z/amp*2.6,0,1)[...,None]
    col=(A('#5f6078')*(1-f)+A('#6f7d45')*f)*(1-q)+A('#fbf3f0')*q; col=col*(1-haze)+A('#a79ac4')*haze; C=np.concatenate([col,np.ones(col.shape[:2]+(1,))],2); o=mesh(np.stack([X,Y,Z],-1).reshape(-1,3),grid_faces(520,170),MT,cols=C.reshape(-1,4)); return o
MT=mat('mt','#fff',.95,attr=True); range_(22,38,4.2,.45,3,.12,2); range_(36,60,14,.30,8,.26,.30)
# небо: градиент, облака и свет вокруг солнца
sk=mat('sky','#fff',1,attr=True); pn=sk.node_tree.nodes; pb=pn['Principled BSDF']; pb.inputs['Base Color'].default_value=(0,0,0,1); [sk.node_tree.links.remove(l) for l in list(pb.inputs['Base Color'].links)]; pb.inputs['Emission Strength'].default_value=1.0; pb.inputs['Specular IOR Level'].default_value=0; sk.node_tree.links.new([q for q in pn if q.type=='VERTEX_COLOR'][0].outputs[0],pb.inputs['Emission Color'])
X,Zz=np.meshgrid(np.linspace(-75,75,700),np.linspace(-2,70,420)); t=np.clip((Zz-7)/48,0,1); G_=[(0,'#ffd7a1'),(.16,'#ffb58a'),(.38,'#ec9595'),(.66,'#9a86c2'),(1,'#4668b4')]; col=np.stack([np.interp(t,[p for p,_ in G_],[srgb(c)[i] for _,c in G_]) for i in range(3)],-1)
sx,sz=-9,19; dd=np.hypot(X-sx,Zz-sz); w=fbm(X*.035+2,Zz*.12,21,6); w2=fbm(X*.035+2+.05,Zz*.12-.06,21,6); m=np.clip((w-.47)/.20,0,1)**1.3*np.clip((Zz-10)/9,0,1); lit=np.clip(.5+(w-w2)*9,0,1)[...,None]; cloud=np.array(srgb('#b3789a')[:3])*(1-lit)+np.array(srgb('#ffe9cf')[:3])*1.15*lit; col=col*(1-m[...,None]*.85)+cloud*m[...,None]*.85
col=col+np.array(srgb('#ffcf8a')[:3])*(.9*np.exp(-dd/6)+.35*np.exp(-dd/16))[...,None]*(1-.4*m[...,None])+np.array([6,5,3.2])*np.clip((2.3-dd)/.35,0,1)[...,None]
mesh(np.stack([X,X*0+62,Zz],-1).reshape(-1,3),grid_faces(700,420),sk,cols=np.concatenate([col,np.ones(col.shape[:2]+(1,))],2).reshape(-1,4))
group=lambda f:(lambda b:(f(),[o for o in bpy.data.objects if o not in b])[1])(set(bpy.data.objects))
D0=-pi/2
# кереге: решётка секциями
ker=[]
for s in range(10):
    a0=D0+DG+(2*pi-2*DG)*s/10; a1=D0+DG+(2*pi-2*DG)*(s+1)/10
    def sec():
        for k in range(-3,7):
            for d in (1,-1):
                P=[]
                for t in np.linspace(0,1,12):
                    u=(k+t*4*1.0)/7 if d>0 else (k+4-t*4)/7
                    if 0<=u<=1: P.append((math.cos(a0+(a1-a0)*u)*(R0+.03*d),math.sin(a0+(a1-a0)*u)*(R0+.03*d),t*H0))
                if len(P)>1: tube(P,.026,red if d>0 else wood)
    ker.append(group(sec))
# шаңырақ
def sh():
    for r,q,m in ((R1,.085,red),(R1-.1,.025,g)): tube(circle(r),q,m,cyclic=True)
    for ax in (0,1):
        for k in (-1,0,1):
            d=k*.15; hh=math.sqrt(.76**2-d*d); P=[((-hh+2*hh*i/20),d,.3*(1-(-1+2*i/20)**2)) for i in range(21)]; tube([p if ax==0 else (p[1],p[0],p[2]) for p in P],.03,wood)
shan=group(sh); pole=group(lambda:tube([(0,0,0),(0,0,H1)],.045,wood))
prof=lambda t:(R0+(R1-R0)*t**1.05,H0+(H1-H0)*math.sin(t*pi/2)**.95)
uy=[]; n=44
for k in range(n):
    a=2*pi*(k+.5)/n; uy.append((a,group(lambda:tube([(math.cos(a)*prof(t)[0],math.sin(a)*prof(t)[0],prof(t)[1]) for t in np.linspace(0,1,10)],.032,red if k%2 else wood))[0]))
# дверь
fr=group(lambda:([shape([[(-.62,0),(.62,0),(.62,1.9),(-.62,1.9)],[(-.48,.08),(.48,.08),(.48,1.76),(-.48,1.76)]],red,0,.16,.02)],[horn(x,1.83,.10,0,g,.09,.12,1.1,.2) for x in (-.36,0,.36)]))
E=bpy.data.objects.new('fr',None); S.collection.objects.link(E); E.rotation_euler=(pi/2,0,0); E.location=(0,-R0-.13,0)
for o in fr: o.parent=E
lv=[]
for f in (1,-1):
    e=bpy.data.objects.new('lv',None); S.collection.objects.link(e); e.location=(f*.48,-R0-.13,0); e.rotation_mode='XYZ'
    def leafd():
        shape([[(0,.09),(-f*.475,.09),(-f*.475,1.75),(0,1.75)]],wood,0,.05,.01); shape([[(-f*.05,.18),(-f*.425,.18),(-f*.425,1.66),(-f*.05,1.66)]],red,.03,.02,.006)
        for y in (.48,.92,1.36): horn(-f*.237,y+.02,.17,0,g,.08,.055,1.2,.4)
    for o in group(leafd): o.parent=e
    lv.append((f,e))
inside=bpy.data.lights.new('in','POINT'); inside.color=srgb('#ffbd66')[:3]; inside.shadow_soft_size=.5; io=bpy.data.objects.new('in',inside); S.collection.objects.link(io); io.location=(0,-.6,2.3)
vel=mat('vel','#7d121f',.9,sheen=1,sheencol='#ff9a8a',bump=.8,bscale=60); cr=mat('cr','#f2e2c4',.95,sheen=.6,bump=1,bscale=50)
def tus():
    shape([[(-2.1,0),(2.1,0),(2.1,2.5),(-2.1,2.5)]],vel,0,.02); shape([[(-.78,.12),(.78,.12),(.78,2.02),(-.78,2.02)]],cr,.02,.02)
    for e,q in ((.80,.022),(.88,.01)): tube([(-e,.10-(e-.8)),(e,.10-(e-.8)),(e,2.04+(e-.8)),(-e,2.04+(e-.8))],q,g,z=.05,cyclic=True)
    for k in range(6):
        for f in (1,-1): horn(f*1.12,.28+k*.34,.20,-f*pi/2,g,.08,.05,1.2,.4); horn(f*1.62,.28+k*.34,.24,-f*pi/2,cr,.10,.04,1.15,.4)
    for k in range(5): horn((k-2)*.36,2.24,.19,0,g,.08,.05,1.2,.4)
back=group(tus)
for o in back: o.matrix_world=Matrix.Translation((0,1.9,0))@Matrix.Rotation(pi/2,4,'X')@o.matrix_basis
def rugf():
    shape([circle(2.8)],mat('rug','#7a1a20',.95,sheen=.7,bump=1.2,bscale=45),.03,.03); shape([[(-1,-2.6),(1,-2.6),(1,1.6),(-1,1.6)]],cr,.055,.02); shape([[(-.86,-2.46),(.86,-2.46),(.86,1.46),(-.86,1.46)]],vel,.075,.02)
    for k in range(7):
        for f in (1,-1): horn(f*.42,-2.1+k*.55,.26,-f*pi/2,cr,.10,.09,1.15,.4)
rug=group(rugf); [setattr(o,'hide_render',False) for o in rug]
orn=[]; m_=34
for k in range(m_):
    a=D0+DG+.1+(2*pi-2*DG-.2)*k/(m_-1)
    if math.sin(a)>.25: continue
    def one(): horn(0,0,.23,0,red,.11,0,1.1,.4)
    G=group(one); nr=Vector((math.cos(a),math.sin(a),0)); up=Vector((0,0,1)); X=up.cross(nr); M=Matrix((X,up,nr)).transposed().to_4x4(); M.translation=Vector((math.cos(a)*(R0+.215),math.sin(a)*(R0+.215),1.28))
    for o in G: o.matrix_world=M@o.matrix_basis
    orn.append((abs(((a-D0+pi)%(2*pi))-pi)/pi,[(o,o.scale.copy()) for o in G]))
rope=[]; rm=mat('rope','#7d5a34',.9,bump=1.5,bscale=60)
for k in range(12):
    for d in (1,-1):
        a=2*pi*(k+.5)/12; P=[(math.cos(a+d*.42*(1-t))*(prof(t)[0]+.165),math.sin(a+d*.42*(1-t))*(prof(t)[0]+.165),prof(t)[1]+.115) for t in np.linspace(.0,.93,40)]; rope.append(tube(P,.014,rm))
E3=lambda x:1-(1-min(1,max(0,x)))**3
sm=lambda x:(lambda q:q*q*(3-2*q))(min(1,max(0,x)))
dyn=[]
def shell(kind,p):
    if p<=0: return
    nn=360; J=40; V=[]; A=np.linspace(D0+DG*(1 if kind=='wall' else 0),D0+2*pi-DG*(1 if kind=='wall' else 0),nn)
    for j in range(J+1):
        for a in A:
            wave=min(1,max(0,p*1.35-.35*(abs(((a-D0+pi)%(2*pi))-pi)/pi))); q=j/J*wave
            if kind=='wall': r,z=R0+.155+.016*math.sin(a*23+2*math.sin(q*3))+.012*math.sin(a*61+q*5)-.03*math.sin(q*pi),q*(H0+.06)
            else: r,z=prof(q*.97-.03 if q>.0 else -.0) if q*.97-.03>0 else (R0+.13,H0-.14+.14*q/.031); r+=.12+.014*math.sin(a*22+q*2)+.012*math.sin(a*9)*(1-q); z+=.07
            V.append((math.cos(a)*r,math.sin(a)*r,z))
    dyn.append(mesh(V,[(j*nn+i,j*nn+i+1,(j+1)*nn+i+1,(j+1)*nn+i) for j in range(J) for i in range(nn-1)],felt,solid=.05))
def belt(z,r,p,w,m):
    if p<=0: return
    for f in (1,-1):
        A=np.linspace(D0+f*DG*1.05,D0+f*(DG+(pi-DG)*p),60); V=[(math.cos(a)*r,math.sin(a)*r,z+s) for s in (-w,w) for a in A]; dyn.append(mesh(V,[(i,i+1,61+i,60+i) for i in range(59)],m,solid=.03))
def frame(i):
    t=i/(N-1)
    for o in dyn:
        d=o.data; bpy.data.objects.remove(o); bpy.data.meshes.remove(d)
    dyn.clear()
    u=E3((t-.02)/.16); z=.12+(H1-.12)*u
    for o in shan: o.location.z=z
    for o in pole: o.scale=(1,1,max(.02,z/H1)); o.hide_render=t>.62
    for k,G in enumerate(ker):
        q=E3((t-.03-.09*(abs(k-4.5)/4.5))/.12)
        for o in G: o.scale=(1,1,max(.012,q))
    E.scale=(1,)*3 if t>.2 else (max(.001,E3((t-.1)/.1)),)*3
    for k,(a,o) in enumerate(uy):
        q=E3((t-.19-.17*((k*17)%n)/n)/.08); o.hide_render=q<=0; o.location=(math.cos(a)*2.6*(1-q),math.sin(a)*2.6*(1-q),2.4*(1-q)**1.2)
    shell('wall',sm((t-.42)/.13)); shell('roof',sm((t-.50)/.15)); b=sm((t-.60)/.12); belt(1.62,R0+.21,b,.05,red); belt(.95,R0+.21,b,.03,red); belt(1.05,R0+.205,b,.012,g); 
    for d,L in orn:
        q=E3((t-.64-.12*d)/.05)
        for o,s in L: o.hide_render=q<=0; o.scale=s*max(.01,q)
    for k,o in enumerate(rope): o.data.bevel_factor_start=1-max(.001,sm((t-.63-.003*(k%6))/.09)); o.hide_render=t<.635
    op=sm((t-.76)/.13)
    for f,e in lv: e.rotation_euler=(pi/2,0,f*1.85*op); q=E3((t-.14)/.08); e.scale=(max(.001,q),)*3
    inside.energy=30+150*sm((t-.55)/.3); [setattr(o,'hide_render',t<.6) for o in back]
    c=sm((t-.77)/.23)**1.25; w=1-c; ang=(-.42+.42*sm(t/.8)); dist=13.2-1.2*sm(t/.75); y=-dist*math.cos(ang)*w+(-.75)*c; x=dist*math.sin(ang)*w; zc=2.5*w+1.12*c; cam.location=(x,y,zc); tg=Vector((0,0,2.05*w+1.12*c)); d=tg-cam.location if c<.98 else Vector((0,1,0)); cam.rotation_euler=d.to_track_quat('-Z','Y').to_euler(); S.view_settings.exposure=.25+.35*sm((t-.88)/.12)
t0=time.time()
for i in FR:
    frame(i); S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'; S.render.filepath=f'{os.getcwd()}/y/{i:03d}.png'; bpy.ops.render.render(write_still=True)
print('сек/кадр',round((time.time()-t0)/len(FR),1))
