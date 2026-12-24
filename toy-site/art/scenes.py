from lib3d import *
import time
Q=float(sys.argv[2]) if len(sys.argv)>2 else 1
def st(w=1080,h=1350,s=56,**k): return start(int(w*Q),int(h*Q),samples=int(s*(1 if Q==1 else .5)),**k)
def key(p=900,c='#fff1dc',f=1): light((-7,8,9),3,p,c); light((8,-3,10),9,p*.35*f,'#dfe8ff'); light((1,11,7),2.2,p*.30,'#ffffff'); light((-3,-11,6),1.6,p*.16,'#ffe9c4')
def cloth(col,sheencol,amp=.05,seed=1): return field(9,11,260,320,silk(random.Random(seed),amp,.8),mat('v',col,.8,sheen=1,sheencol=sheencol,bump=.5,bscale=130))
def barqyt():
    st(world=.25); key(1100); cloth('#083a2d','#4fb08f',.26,3); g=gold(); z=.22
    for i,(o,r) in enumerate(((.36,.045),(.62,.018))):
        a,b,c=4-o,5-o,.55; P=[]
        for sx,sy,a0 in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)): P+=[(sx*(a-c)+c*math.cos(a0+k*pi/20),sy*(b-c)+c*math.sin(a0+k*pi/20)) for k in range(11)]
        tube(P,r,g,z=z,cyclic=True)
    shanyrak(0,3.35,.78,g,z+.05,.042)
    for sx in (1,-1):
        horn(sx*2.05,3.72,1.0,-sx*pi/2*1.0,g,.055,z); horn(sx*3.02,3.9,.8,-sx*pi/4,g,.06,z)
        horn(sx*2.75,-3.75,1.25,-sx*pi*.75,g,.055,z); horn(sx*1.35,-4.15,.72,-sx*pi/2,g,.06,z); 
    horn(0,-4.0,.95,0,g,.055,z)
    save('barqyt')
def arch(w,h,y0,n=60,wob=0):
    r=w/2; P=[(-r,y0),(r,y0),(r,y0+h-r)]; return P+[(r*math.cos(pi*i/n)*(1+wob*abs(math.sin(i*pi/n*7))),y0+h-r+r*math.sin(pi*i/n)*(1+wob*abs(math.sin(i*pi/n*7)))) for i in range(1,n)]+[(-r,y0+h-r)]
PEONY=[(8,1.0,1.0,8,.22,.10),(8,.92,.95,24,.3,.02),(8,.8,.85,40,.4,-.12),(7,.68,.75,54,.5,-.25),(7,.54,.62,66,.55,-.35),(6,.4,.5,76,.6,-.45),(4,.28,.36,84,.6,-.5)]
def aq():
    st(world=.55,bg='#fff6ea'); key(1050,'#ffe9cf'); R=random.Random(5); box=[(-5,-6),(5,-6),(5,6),(-5,6)]; cols=['#fbf4e8','#f6eadb','#f1dfcb','#fdf8f0']
    mesh([(-6,-7,0),(6,-7,0),(6,7,0),(-6,7,0)],[(0,1,2,3)],paper('#fffaf2'))
    for i,(w,h,wb) in enumerate(((6.0,8.3,.0),(6.55,8.75,.035),(7.05,9.2,.0))): shape([box,arch(w,h,-4.15-i*.18,140,wb)],paper(cols[i]),.28+i*.3,.07)
    g=gold('#d9a648',.28); tube(arch(5.8,8.1,-4.05,140),.018,g,z=.05,cyclic=True)
    p=mat('p','#ffffff',.7,attr=True,sss=.12,sheen=.2); wh,cr,bl=srgb('#fff6ec'),srgb('#efb58c'),srgb('#e8917a'); gr,gl=srgb('#7f9470'),srgb('#c3cfab')
    for x,y,s in ((-3.1,-4.1,1.35),(-1.75,-4.65,.95),(-3.7,-2.75,.85),(3.2,4.25,1.2),(3.75,3.0,.75),(2.0,4.75,.8),(3.5,-4.6,.9)):
        for k in range(7): a=R.random()*2*pi; leaf(x+math.cos(a)*s*.55,y+math.sin(a)*s*.55,1.0,s*R.uniform(.8,1.25),s*.42,a,p,gr,gl,R)
        flower(x,y,1.12,s*.8,p,bl if s<1 else cr,wh,PEONY,R,(R.uniform(-.25,.25),R.uniform(-.25,.25)))
    save('aq')
def zhibek():
    st(world=.35,bg='#ffeedd'); key(950,'#ffe6cc'); R=random.Random(11); field(10,12,420,500,silk(R,.75,.85,.7),mat('s','#dcb393',.3,sheen=.6,sheencol='#fff0e0',aniso=.5,coat=.15),-.9)
    a,b=3.05,4.05; c=shape([[(-a,-b),(a,-b),(a,b),(-a,b)]],paper('#fffaf1'),.75,.07,.02); g=gold()
    for o,r in ((.22,.016),(.32,.007)): tube([(-a+o,-b+o),(a-o,-b+o),(a-o,b-o),(-a+o,b-o)],r,g,z=.80,cyclic=True)
    horn(0,3.15,.62,0,g,.045,.81)
    p=mat('p','#fff',.7,attr=True,sss=.12); 
    for x,y,s in ((3.0,-4.0,1.15),(2.0,-4.55,.7),(3.55,-2.9,.7),(-3.2,4.15,.9),(-2.35,4.6,.6)):
        for k in range(6): t=R.random()*2*pi; leaf(x+math.cos(t)*s*.55,y+math.sin(t)*s*.55,1.0,s*1.1,s*.4,t,p,srgb('#6c7f5a'),srgb('#b3bf93'),R)
        flower(x,y,1.12,s*.8,p,srgb('#c7705d'),srgb('#f7cdb9'),PEONY,R,(R.uniform(-.3,.3),R.uniform(-.3,.3)))
    save('zhibek')
def ridge(R,y,amp,n=90,rough=.5):
    H=np.zeros(n); 
    for o in range(1,6): k=2**o; H+=np.interp(np.linspace(0,k,n),range(k+1),[R.uniform(-1,1) for _ in range(k+1)])*rough**(o-1)
    return [(5.5,-7),]+[(5.5-11*i/(n-1),y+amp*H[i]) for i in range(n)]+[(-5.5,-7)]
def tun():
    st(world=.18,bg='#5a78c8'); key(980,'#dfe8ff'); R=random.Random(8); g=gold('#f0c46a'); mesh([(-6,-7,0),(6,-7,0),(6,7,0),(-6,7,0)],[(0,1,2,3)],paper('#0c1a44'))
    box=[(-5,-6.5),(5,-6.5),(5,6.5),(-5,6.5)]
    for i,(r,c) in enumerate(((3.55,'#13265c'),(4.35,'#1a3273'),(5.25,'#24418c'))): shape([box,[(x*(1+.05*math.sin(7*math.atan2(y,x)+i)),y*1.12+.7) for x,y in circle(r,0,0,200)]],paper(c),.22+i*.24,.06)
    m=mat('moon','#ffe2a0',.5,emit=1.3); A=1.0; o1=[(2.75+.66*math.cos(t),4.0+.66*math.sin(t)) for t in np.linspace(A,2*pi-A,70)]; p0,p1=o1[0],o1[-1]; hx,hy=p0[0],(p0[1]-p1[1])/2; r2=.557; cx=hx+math.sqrt(max(0,r2*r2-hy*hy))-.0; g2=math.asin(hy/r2); o2=[(cx+r2*math.cos(t),4.0+r2*math.sin(t)) for t in np.linspace(pi+g2,pi-g2,50)]; shape([o1+o2],m,1.05,.05)
    for i in range(46):
        x,y=R.uniform(-3.9,3.9),R.uniform(-.5,4.9); s=R.choice([.03,.04,.05,.10]); 
        if abs(x)<2.7 and y<3.1: s=.018
        shape([[(x+math.cos(k*pi/4)*s*(1 if k%2==0 else .35),y+math.sin(k*pi/4)*s*(1 if k%2==0 else .35)) for k in range(8)]],g,.95,.02,.004)
    for i,(y,a,c) in enumerate(((-2.0,1.15,'#a9bdf0'),(-2.95,.75,'#6f8cd6'),(-3.65,.4,'#3f5fb4'),(-4.2,.16,'#20408a'))):
        P=ridge(R,y,a,120 if i<2 else 60,.5 if i<2 else .35); shape([P],paper(c),1.25+i*.26,.07)
        if i<2: tube(P[1:-1],.012,g,z=1.30+i*.26)
    w=paper('#f4ead8'); warm=mat('w','#ffb14a',.6,emit=5); red=paper('#a8322f')
    for x,y,s in ((-2.1,-4.62,1.0),(.95,-4.72,.76),(2.75,-4.5,.52)):
        z=2.25; top=[(x+s*(1.08-.86*t**1.25),y+s*(.58+.62*math.sin(t*pi/2)**.9)) for t in np.linspace(0,1,24)]; mir=[(2*x-a_,b_) for a_,b_ in top[::-1]]
        shape([[(x-s,y),(x+s,y),(x+s*1.02,y+s*.55)]+top+[(x+s*.14,y+s*1.31),(x-s*.14,y+s*1.31)]+mir+[(x-s*1.02,y+s*.55)]],w,z,.1,.02)
        shape([[(x-s*1.05,y+s*.5),(x+s*1.05,y+s*.5),(x+s*1.09,y+s*.64),(x-s*1.09,y+s*.64)]],red,z+.09,.04)
        for k in range(9): ball(x+(k-4)*s*.235,y+s*.57,z+.12,.028*s,g)
        for f in (-1,1): tube([(x+f*s*.98,y+s*.66),(x+f*s*.55,y+s*.86),(x+f*s*.2,y+s*1.2)],.016*s,paper('#a8322f'),z=z+.08)
        shape([[(x-s*.2,y),(x+s*.2,y),(x+s*.2,y+s*.46),(x-s*.2,y+s*.46)]],warm,z+.09,.05); tube([(x-s*.2,y),(x-s*.2,y+s*.46),(x+s*.2,y+s*.46),(x+s*.2,y)],.022*s,red,z=z+.13)
        l=bpy.data.lights.new('p','POINT'); l.energy=26*s; l.color=(1,.55,.2); l.shadow_soft_size=.2; o=bpy.data.objects.new('p',l); bpy.context.scene.collection.objects.link(o); o.location=(x,y-.2,z+.7)
    shape([ridge(R,-4.72,.07,60,.4)],paper('#0c1c46'),2.75,.07); save('tun')
def tulip(x,y,z,s,rot,m,R,c0,c1):
    B=Matrix.Translation((x,y,z))@Matrix.Rotation(rot-pi/2,4,'Z')@Matrix.Scale(s,4)
    for k,(a,rad,up) in enumerate(((180,.05,-8),(130,.1,-3),(-130,.1,-3),(62,.16,4),(-62,.16,4),(0,.2,9))):
        V,F,nx,ny=petal(1.25,.88,-.42,0,.5,.03,R); t=math.radians(a); M=B@Matrix.Translation((math.sin(t)*.2,0,math.cos(t)*.24))@Matrix.Rotation(t*.62,4,'Y')@Matrix.Rotation(-math.sin(t)*.10,4,'Z')@Matrix.Rotation(math.radians(up*.6),4,'X')
        C=[mixc(c0,c1,min(1,(j/(ny-1))**.7*.85+.15*abs(i/(nx-1)*2-1))) for j in range(ny) for i in range(nx)]; mesh(put(V,M),F,m,cols=C,solid=.012)
def qyz():
    st(world=.5,bg='#fff3e2'); key(1050,'#ffe8cc'); R=random.Random(21); mesh([(-6,-7,0),(6,-7,0),(6,7,0),(-6,7,0)],[(0,1,2,3)],paper('#fbf1e0')); p=mat('p','#fff',.55,attr=True,sss=.1,sheen=.2); g=gold(); st_=paper('#5f7a3c')
    red,org,yel=srgb('#8f0f14'),srgb('#e23a24'),srgb('#f4a92e'); gr,gl=srgb('#3f6132'),srgb('#9cb469')
    for side in (1,-1):
        for i in range(9):
            t=i/8; x=(-3.95+t*3.3); y=-5.45+R.uniform(.2,.6)+1.9*(1-t)**1.5+R.uniform(-.15,.4); rot=pi/2+(.5-t*.42)*1+R.uniform(-.12,.12); z=.7+R.random()*.5
            if side<0: x,y,rot=-x,-y,rot+pi; 
            if side<0: x,y=x,y
            d=(math.cos(rot),math.sin(rot)); s=R.uniform(.68,.95)
            tube([(x-d[0]*q+.08*math.sin(q*2),y-d[1]*q) for q in np.linspace(0,3,16)],.045,st_,z=z-.1); tulip(x,y,z,s,rot,p,R,red if i%3 else org,org if i%3 else yel)
            for k in range(2): leaf(x-d[0]*R.uniform(1.0,1.9)+R.uniform(-.2,.2),y-d[1]*R.uniform(1.0,1.9),z-.25,R.uniform(1.5,2.3),.42,rot+R.uniform(-.5,.5),p,gr,gl,R)
    save('qyz')
def alma():
    st(world=.55,bg='#ffeef0'); key(980,'#ffe6da'); R=random.Random(31); mesh([(-6,-7,0),(6,-7,0),(6,7,0),(-6,7,0)],[(0,1,2,3)],paper('#f9e4e1')); p=mat('p','#fff',.65,attr=True,sss=.15); bark=mat('b','#5d4037',.9,bump=1,bscale=14); y_=mat('y','#e9b53c',.5); pk,wh=srgb('#e88fa0'),srgb('#fff7f6'); gr,gl=srgb('#5c7a45'),srgb('#b4c78b')
    def blossom(x,y,z,s):
        T=(R.uniform(-.5,.5),R.uniform(-.5,.5)); B=flower(x,y,z,s,p,pk,wh,[(5,.62,.62,14,.28,.12)],R,T,notch=.06)
        for k in range(12): a=k*2*pi/12; q=B@Vector((math.cos(a)*.13,math.sin(a)*.13,.26)); o=B@Vector((0,0,.02)); tube([o,q],.006*s,y_); ball(q[0],q[1],q[2],.03*s,y_)
    def branch(P,r,n,seed,sz=1):
        P=np.array(P,float); t=np.linspace(0,1,50); C=np.stack([np.interp(t,np.linspace(0,1,len(P)),P[:,i]) for i in range(2)],1); k=np.ones(9)/9; C=np.stack([np.convolve(np.pad(C[:,i],4,'edge'),k,'valid') for i in range(2)],1); tube([tuple(c) for c in C],r,bark,[1-.75*q for q in t],z=.6)
        for i in range(n):
            q=R.uniform(.12,1); c=C[int(q*49)]; a=R.random()*2*pi; d=R.uniform(.05,.55)*sz; x,y=c[0]+math.cos(a)*d,c[1]+math.sin(a)*d
            if d>.25: tube([(c[0],c[1],.6),(x,y,.75)],.02,bark)
            if R.random()<.45: leaf(x,y,.7,R.uniform(.55,.9),.32,a,p,gr,gl,R)
            if R.random()<.8: blossom(x,y,.85+R.random()*.35,R.uniform(.62,.95)*sz)
            else: ball(x,y,.85,.1,mat('bud','#e27d92',.6))
    branch([(-4.6,2.0),(-3.4,3.5),(-1.8,4.1),(.6,4.45)],.13,34,1); branch([(-3.7,3.2),(-3.3,1.9),(-3.5,.6)],.06,10,2,.8)
    branch([(4.6,-2.2),(3.5,-3.6),(1.8,-4.25),(-.8,-4.5)],.13,34,3); branch([(3.7,-3.3),(3.35,-2.0),(3.55,-.7)],.06,10,4,.8)
    for i in range(12):
        V,F,nx,ny=petal(.42,.36,.35,.2,0,.05,R); M=Matrix.Translation((R.uniform(-3.6,3.6),R.uniform(-3.4,3.2),.06))@Euler((R.uniform(-.3,.3),R.uniform(-.3,.3),R.random()*6)).to_matrix().to_4x4()
        if abs(M.translation.x)>2.6: mesh(put(V,M),F,p,cols=[wh]*len(V),solid=.01)
    save('alma')
def bordo():
    st(world=.25,bg='#ffd9c8'); key(1000); R=random.Random(4); field(10,12,420,500,silk(R,.6,.75,-.7),mat('s','#6d0f22',.34,sheen=.7,sheencol='#ff9a8a',aniso=.4),-.75); g=gold(); z=.9
    c=shape([circle(3.42,0,.1,200)],paper('#4d0a18',.5),z-.1,.1,.03); tube(circle(3.42,0,.1,200),.06,g,z=z,cyclic=True); tube(circle(3.12,0,.1,200),.016,g,z=z,cyclic=True)
    for k in range(20): a=k*2*pi/20+pi/2; horn(math.cos(a)*3.72,.1+math.sin(a)*3.72,.62,a-pi/2,g,.06,z+.03,stem=.3)
    save('bordo')
def qara():
    st(world=.12); key(1000,'#ffe2b8'); mesh([(-6,-7,0),(6,-7,0),(6,7,0),(-6,7,0)],[(0,1,2,3)],mat('k','#0b0b0d',.38,bump=.35,bscale=30,coat=.3)); g=gold('#e6b356',.2); z=.1; R=random.Random(9)
    for sx in (1,-1):
        for sy in (1,-1):
            for i in range(9): 
                r=.75+i*.31; a0=pi if sx>0 else 0; P=[(sx*4-sx*r*math.cos(t),sy*5-sy*r*math.sin(t)) for t in np.linspace(0,pi/2,50)]; 
                if (sx*sy)<0: tube(P,.026 if i%2 else .011,g,z=z)
            if sx*sy<0:
                for i in range(5): t=(i+.5)*pi/10; horn(sx*4-sx*3.55*math.cos(t),sy*5-sy*3.55*math.sin(t),.62,math.atan2(-sy*math.sin(t),-sx*math.cos(t))-pi/2,g,.055,z,stem=.3)
    for i in range(900):
        t=R.random(); x=-3.9+7.8*R.random(); y=R.gauss(0,1.2)+(-4.3 if x<0 else 4.3); s=R.uniform(.008,.05)
        if x*y>0: shape([[(x+R.uniform(-s,s),y+R.uniform(-s,s)) for _ in range(4)]],g,.03,.004,.001)
    save('qara')
def seal():
    st(640,640,width=2.6,transparent=True,world=.3); key(420); from PIL import Image,ImageDraw,ImageFilter
    N=700; im=Image.new('L',(N,N),0); d=ImageDraw.Draw(im); c=N/2; u=N/2.5
    d.ellipse([c-.8*u,c-.8*u,c+.8*u,c+.8*u],outline=255,width=9); q=.44*u; d.ellipse([c-q,c-q,c+q,c+q],outline=255,width=17)
    for k in (-1,0,1): o=k*.13*u; h=math.sqrt(q*q-o*o); d.line([c-h,c+o,c+h,c+o],fill=255,width=11); d.line([c+o,c-h,c+o,c+h],fill=255,width=11)
    for k in range(24): a=k*pi/12; d.line([c+math.cos(a)*.51*u,c+math.sin(a)*.51*u,c+math.cos(a)*.69*u,c+math.sin(a)*.69*u],fill=255,width=11)
    H=np.asarray(im.filter(ImageFilter.GaussianBlur(3)),float)/255; X,Y=np.meshgrid(np.linspace(-1.25,1.25,N),np.linspace(-1.25,1.25,N)); r=np.hypot(X,Y); t=np.arctan2(Y,X); e=1.1+.045*np.sin(3*t+1)+.03*np.sin(5*t+2)+.018*np.sin(9*t); 
    k=np.clip((e-r)/.2,0,1); Z=.26*np.sqrt(1-(1-k)**2)-.13*(1/(1+np.exp((r-.88)*45)))+H*.055+.01*np.sin(X*6+Y*4); keep=(r<e).ravel(); idx=-np.ones(N*N,int); idx[keep]=range(keep.sum()); V=np.stack([X,Y,Z],-1).reshape(-1,3)[keep]
    F=[tuple(idx[i] for i in f) for f in grid_faces(N,N) if all(keep[i] for i in f)]; mesh(V,F,mat('wax','#a01f2b',.32,coat=.35,sss=.05)); save('seal')
def hero(w=1080,h=1500,name='hero'):
    """взгляд вверх сквозь шаңырақ: купол, уыки, луч света"""
    S=start(int(w*Q),int(h*Q),bg='#8fc3ff',world=1.1,samples=int(80*(1 if Q==1 else .6))); c=S.camera; c.data.type='PERSP'; c.data.lens=19 if h>w else 21; c.location=(0,-2.2,.9); c.rotation_euler=Euler((math.radians(142),0,0)); c.data.clip_end=200
    wood=mat('wood','#a4502a',.5,bump=.6,bscale=8,coat=.2); red=mat('red','#8c1c1e',.55,bump=.3,bscale=20); felt=mat('felt','#0f4a3c',.95,sheen=.8,sheencol='#69c9a8',bump=1,bscale=25); g=gold()
    R0,z0,R1,z1=5.0,2.2,1.55,6.6; n=64
    prof=lambda t: (R0+(R1-R0)*t**1.05, z0+(z1-z0)*math.sin(t*pi/2)**.95)
    V=[]; nn=128; T=np.linspace(-.15,1,30)
    for t in T:
        r,z=prof(max(t,0)); z=z if t>=0 else z0+t*20
        for k in range(nn): a=2*pi*k/nn; V.append((math.cos(a)*(r+.14),math.sin(a)*(r+.14),z+.12))
    mesh(V,[(j*nn+i,j*nn+(i+1)%nn,(j+1)*nn+(i+1)%nn,(j+1)*nn+i) for j in range(len(T)-1) for i in range(nn)],felt)
    for k in range(n):
        a=2*pi*k/n; P=[(math.cos(a)*prof(t)[0],math.sin(a)*prof(t)[0],prof(t)[1]) for t in np.linspace(0,1,16)]; tube(P,.055,red if k%2 else wood); tube(P[9:12],.062,g)
    for r,q,m in ((1.55,.13,wood),(1.40,.035,g),(1.72,.03,g)): tube([(x,y,z1) for x,y in circle(r)],q,m,cyclic=True)
    for ax in (0,1):
        for k in (-1,0,1):
            d=k*.27; hh=math.sqrt(1.5**2-d*d); P=[((-hh+2*hh*i/30),d,z1+.55*(1-(-1+2*i/30)**2)) for i in range(31)]; tube([(p[0],p[1],p[2]) if ax==0 else (p[1],p[0],p[2]) for p in P],.05,wood)
    for j,(t,s) in enumerate(((.33,.52),)):
        r,z=prof(t); 
        for k in range(24):
            a=2*pi*(k+.5)/24; bpy.context.view_layer.update(); before=set(bpy.data.objects); horn(0,0,s*1.05,0,g,.07); 
            nrm=Vector((-math.cos(a),-math.sin(a),-.75)).normalized(); up=Vector((-math.cos(a)*.62,-math.sin(a)*.62,.78)); up=(up-nrm*up.dot(nrm)).normalized(); X=up.cross(nrm); M=Matrix((X,up,nrm)).transposed().to_4x4(); M.translation=Vector((math.cos(a)*(r-.09),math.sin(a)*(r-.09),z))
            for o in set(bpy.data.objects)-before: o.matrix_world=M@o.matrix_basis
    l=bpy.data.lights.new('s','SUN'); l.energy=26; l.angle=.012; l.color=(1,.86,.62); o=bpy.data.objects.new('s',l); bpy.context.scene.collection.objects.link(o); o.rotation_euler=Vector((-1.3,3.5,-2.0)).to_track_quat('-Z','Y').to_euler(); light((0,-1,.1),4,420,'#ffb673',(0,1,6)); save(name)
def herow(): hero(1800,1000,'herow')
if __name__=='__main__': t=time.time(); globals()[sys.argv[1]](); print(sys.argv[1],round(time.time()-t),'s')
