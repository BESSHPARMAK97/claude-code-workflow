"""Тюльпаны распускаются на закате: python tulips.py <масштаб> <кадры>"""
from lib3d import *
import os,time
N=78; Q=float(sys.argv[1]); a=sys.argv[2]; FR=list(range(*map(int,a.split(':')))) if ':' in a else [int(q) for q in a.split(',')]
S=start(int(540*Q),int(960*Q),bg='#ffcfb0',world=.75,samples=14); S.view_settings.exposure=.35; S.cycles.max_bounces=5
cam=S.camera; cam.data.type='PERSP'; cam.data.lens=34; cam.data.sensor_fit='VERTICAL'; cam.data.sensor_height=36; cam.data.clip_end=300; cam.data.dof.use_dof=True; cam.data.dof.aperture_fstop=.55
from steppe import *
scatter(130000,2,hole=False); scatter(60000,4,True)
sun=bpy.data.lights.new('s','SUN'); sun.energy=5.5; sun.angle=.03; sun.color=srgb('#ffc890')[:3]; so=bpy.data.objects.new('s',sun); S.collection.objects.link(so); so.rotation_euler=Vector((.22,-.80,-.46)).to_track_quat('-Z','Y').to_euler()
fl=bpy.data.lights.new('f','SUN'); fl.energy=1.1; fl.angle=.8; fl.color=srgb('#ffe2d6')[:3]; fo=bpy.data.objects.new('f',fl); S.collection.objects.link(fo); fo.rotation_euler=Vector((-.3,.8,-.5)).to_track_quat('-Z','Y').to_euler()
pm=mat('pt','#fff',.38,attr=True,sss=.35,sheen=.25); pm.node_tree.nodes['Principled BSDF'].inputs['Subsurface Radius'].default_value=(.06,.02,.01)
gm=mat('stem','#6f9440',.55,sss=.1); lm=mat('leafm','#fff',.5,attr=True,sss=.15); ym=mat('ty','#e9b62c',.8); dk=mat('tk','#2a1218',.7)
R=random.Random(8); sm=lambda x:(lambda q:q*q*(3-2*q))(min(1,max(0,x)))
def bloom(open_,seed,nu=17,nv=26):
    """вершины цветка: шесть лепестков, раскрытие от 0 (бутон) до 1"""
    r_=random.Random(seed); V=[]
    for k in range(6):
        az=k*pi/3+r_.uniform(-.08,.08); inn=k%2; L=.30*r_.uniform(.95,1.05); W=.235*r_.uniform(.95,1.06); r=.012; h=0; th0=(72,86); tip=(-20,34+8*r_.random()); ph=r_.random()*6
        for j in range(nv):
            v=j/(nv-1); th=lambda A,B:A*(1-min(1,v/.45))**1.4+B*min(1,v/.55)**1.2; t=math.radians(th(th0[0],tip[0])*(1-open_)+th(th0[1],tip[1])*open_-inn*5*open_)
            if j: r+=L/(nv-1)*math.sin(t); h+=L/(nv-1)*math.cos(t)
            w=W*(math.sin(pi*min(1,v**.82*.90+.055))**.62)*(1-.25*v**5); cup=(.62*(1-open_)+.34*open_)
            for i in range(nu):
                u=-1+2*i/(nu-1); lat=u*w/2*(1-.10*u*u); off=-cup*w*u*u*.55-inn*.008; ed=.006*open_*math.sin(u*4+ph+v*7)*v*v; rr=r+off*math.cos(t)+ed; hh=h-off*math.sin(t)*.6+.012*(1-u*u)*v**6; V.append((math.cos(az)*rr-math.sin(az)*lat,math.sin(az)*rr+math.cos(az)*lat,hh))
    return V,nu,nv
def flower_data(cols,seed):
    V,nu,nv=bloom(0,seed); F=[(p*nu*nv+x_,p*nu*nv+y_,p*nu*nv+z_,p*nu*nv+w_) for p in range(6) for x_,y_,z_,w_ in grid_faces(nu,nv)]; c0,c1,c2=map(srgb,cols); C=[]
    for p in range(6):
        for j in range(nv):
            for i in range(nu):
                v=j/(nv-1); e=abs(-1+2*i/(nu-1)); q=mixc(c1,c2,min(1,e**2.5*.75+max(0,v-.8)*1.6)); vein=1-.10*abs(math.sin(i*2.1)); q=tuple(z*vein for z in q[:3])+(1,); C.append(mixc(c0,q,min(1,v/.20)**1.5))
    o=mesh(V,F,pm,cols=C); o.shape_key_add(name='b'); k=o.shape_key_add(name='o'); W_,_,_=bloom(1,seed); k.data.foreach_set('co',np.array(W_,np.float32).ravel()); return o
RED,ORG,YEL=(('#e8b52e','#c3121b','#f0532c'),('#f0c640','#e4511f','#ffa63c'),('#d9d84a','#f3b81f','#ffe27a'))
def tleaf(L,W,lift):
    V,F,nx,ny=petal(L,W,.55,.16,1.0,.02,R); M=Matrix.Rotation(lift,4,'X'); C=[mixc(srgb('#40632e'),srgb('#a6c46a'),j/(ny-1)*.7+.12*abs(i/(nx-1)*2-1)) for j in range(ny) for i in range(nx)]; return mesh(put(V,M),F,lm,cols=C,solid=.004)
def leaves(x,y,z,h,s):
    o=[]
    for f in range(2): a=R.random()*6; o.append(tleaf(h*R.uniform(.75,1.05),.10*s,R.uniform(1.15,1.35))); q=o[-1]; q.rotation_euler=(0,0,a); q.location=(x,y,z)
    return o
gz=lambda x,y:float(.35*(fbm(np.array([x*.12+3]),np.array([y*.12]),3)[0]-.5)*min(1,max(0,(math.hypot(x,y)-3.5)/4)))
near=[]
spots=[(.02,-8.35,1.12),(-.33,-8.55,.94),(.35,-8.62,.97),(-.17,-8.95,.70),(.20,-9.02,.68),(-.62,-8.1,1.0),(.66,-8.0,1.04),(-.2,-7.7,.95),(.28,-7.5,1.0),(-.95,-7.5,1.05),(.98,-7.35,1.0),(-.55,-7.0,1),(.55,-6.7,1),(0,-6.6,1),(-.62,-9.15,.8),(.66,-9.2,.82),(-1.3,-6.8,1),(1.3,-6.6,1),(-1,-6.2,1),(1,-6,1),(.1,-5.9,1),(-1.7,-6.0,1),(1.75,-5.8,1)]
for n_,(x,y,s) in enumerate(spots):
    h=R.uniform(.50,.64)*s; z=gz(x,y); bx,by=R.uniform(-.06,.06),R.uniform(-.05,.05); o=flower_data(RED if n_%4 not in(1,) else (ORG if n_%8==1 else YEL),n_); top=Vector((x+bx,y+by,z+h)); o.location=top; o.rotation_euler=(R.uniform(-.14,.14)-by,R.uniform(-.16,.16)+bx,R.random()*6)
    st=tube([(bx*q*q,by*q*q,h*q) for q in np.linspace(0,1,14)],.0125*s,gm); st.location=(x,y,z); c=[ball(0,0,.03,.016,dk)]+[ball(.028*math.cos(w),.028*math.sin(w),.055,.010,ym) for w in np.arange(6)*pi/3]
    for b in c: b.parent=o
    near.append((o,st,leaves(x,y,z,h,s),x,y,z,h,s,bx,by,.10+.10*R.random()+.05*max(0,(y+8.7))))
far=[]; D=[flower_data(c,50+i) for i,c in enumerate((RED,RED,ORG,YEL,RED))]; sd=tube([(0,0,q) for q in (0,.5,1)],.014,gm); lf=tleaf(.5,.10,1.2)
for o in D+[sd,lf]: o.location=(0,0,-50)
g_=np.random.default_rng(3)
for i in range(1500):
    y=-5.6+30*g_.random()**1.7; x=(g_.random()-.5)*(4+1.15*(y+9)); cl=fbm(np.array([x*.35]),np.array([y*.25]),31,3)[0]
    if cl<.46: continue
    k=int(g_.integers(0,5)); h=.42+.2*g_.random(); z=gz(x,y); s=1+.25*g_.random(); 
    o=add(bpy.data.objects.new('f',D[k].data)); o.location=(x,y,z+h); o.scale=(s,)*3; o.rotation_euler=(g_.normal()*.1,g_.normal()*.1,g_.random()*6)
    t_=add(bpy.data.objects.new('s',sd.data)); t_.location=(x,y,z); t_.scale=(1,1,h); l_=add(bpy.data.objects.new('l',lf.data)); l_.location=(x,y,z); l_.rotation_euler=(0,0,g_.random()*6)
du=mat('dust','#ffdf9a',.5,emit=5); dust=[(ball(0,0,0,R.uniform(.0025,.006),du),R.uniform(-1.3,1.3),R.uniform(-9.4,-6),R.uniform(.2,1.6),R.random()*6,R.uniform(.10,.3)) for _ in range(70)]
t0=time.time()
for i in FR:
    t=i/(N-1)
    for o,st,lv,x,y,z,h,s,bx,by,d in near:
        g1=.30+.70*sm((t-d*.6)/.42); op=sm((t-d-.14)/.50); sway=.03*math.sin(t*7+x*3); o.location=(x+bx*g1+sway*h*g1,y+by*g1,z+h*g1); o.scale=(s*(.45+.55*g1),)*3; st.scale=(1,1,g1); st.rotation_euler=(0,sway,0); o.data.shape_keys.key_blocks['o'].value=op*(.78+.2*((x*7)%1))
        for q in lv: q.scale=(.4+.6*g1,)*3
    for k,o in enumerate(D): o.data.shape_keys.key_blocks['o'].value=.75*sm((t-.18-.05*k)/.5)
    for o,x,y,z,p,v in dust: o.location=(x+.08*math.sin(t*5+p),y,z+v*t+.03*math.sin(t*9+p))
    c=sm(t); cam.location=(.42-.42*c,-10.5+.62*c,.34+.22*c); tg=Vector((.02,-8.0,.50+.44*c)); cam.rotation_euler=(tg-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.dof.focus_distance=(Vector((.02,-8.35,.5))-cam.location).length
    S.render.image_settings.file_format='PNG'; S.render.image_settings.color_mode='RGB'; S.render.filepath=f'{os.getcwd()}/tl/{i:03d}.png'; bpy.ops.render.render(write_still=True)
print('сек/кадр',round((time.time()-t0)/len(FR),1))
