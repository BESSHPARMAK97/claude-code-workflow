from lib3d import *
import time
from scenes import st,key,ridge,PEONY,arch
BOX=[(-5,-6.5),(5,-6.5),(5,6.5),(-5,6.5)]
def plane(m,z=0): return mesh([(-6,-7,z),(6,-7,z),(6,7,z),(-6,7,z)],[(0,1,2,3)],m)
def ribbon(P,W):
    P=np.array(P,float); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]+1e-9; N=np.stack([-T[:,1],T[:,0]],1); W=np.asarray(W)[:,None]/2; return [tuple(p) for p in np.concatenate([P+N*W,(P-N*W)[::-1]])]
def flathorn(x,y,s,rot,m,z,th=.07):
    """қошқар мүйіз, вырезанный из войлока"""
    for f in (1,-1):
        P=[(0.0,-.02)]; R=.44
        for k in range(1,71): t=k/70; a=t*1.18*2*pi; q=R*(1-.62*t); P.append((R-q*math.cos(a),q*math.sin(a)))
        n=len(P); shape([[tr(p,x,y,s,rot,f) for p in ribbon(P,[.24-.10*(i/n) for i in range(n)])]],m,z,th,.02)
    shape([[tr(p,x,y,s,rot) for p in ((-.12,.06),(.12,.06),(.12,-.7),(-.12,-.7))]],m,z+.004,th,.02); shape([[tr(p,x,y,s,rot) for p in ((0,-1.05),(.2,-.78),(0,-.5),(-.2,-.78))]],m,z,th,.02)
def stitches(P,m,z,step=.17,cyc=True):
    P=np.array(P+[P[0]] if cyc else P,float); d=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    for s in np.arange(0,d[-1]-step*.6,step): tube([(np.interp(q,d,P[:,0]),np.interp(q,d,P[:,1]),h) for q,h in ((s,0),(s+step*.3,.03),(s+step*.6,0))],.016,m,z=z)
def rrect(a,b,c): return [(sx*(a-c)+c*math.cos(a0+k*pi/16),sy*(b-c)+c*math.sin(a0+k*pi/16)) for sx,sy,a0 in ((1,1,0),(-1,1,pi/2),(-1,-1,pi),(1,-1,3*pi/2)) for k in range(9)]
def felt(c): return mat('felt',c,.97,sheen=.9,sheencol='#ffffff',bump=1.0,bscale=38)
def syrmaq():
    st(world=.5,bg='#fff0dc'); key(1000); plane(felt('#f3e6cd')); red,blk,crm=felt('#a81e22'),felt('#17332f'),felt('#f6ead2'); th=mat('t','#e8b04a',.6)
    shape([BOX,rrect(2.95,3.95,.5)],red,.1,.1,.03); shape([rrect(3.08,4.08,.55),rrect(2.93,3.93,.48)],blk,.17,.06,.02); stitches(rrect(2.82,3.82,.45),th,.03); stitches(rrect(3.2,4.2,.6),th,.17)
    for sy in (1,-1):
        for i in range(5): flathorn((i-2)*1.32,sy*4.56,.62,0 if sy>0 else pi,crm,.19)
    for sx in (1,-1):
        for i in range(6): flathorn(sx*3.6,(i-2.5)*1.36,.58,-sx*pi/2,crm,.19)
    save('syrmaq')
def kumis():
    st(world=.35); key(1250,'#fff6ea'); field(9,11,220,280,silk(random.Random(6),.14,.7),mat('v','#24101f',.8,sheen=1,sheencol='#c98bb0',bump=.4,bscale=120)); s=mat('silver','#e9edf0',.26,1,bump=.15,bscale=12,var=.08); r=mat('carn','#b3200f',.12,coat=1,sss=.35)
    def dome(x,y,z,R,k=.5): o=ball(x,y,z,R,r); o.scale=(R,R,R*k); tube(circle(R*1.04,x,y,60),R*.09,s,z=z,cyclic=True); [ball(x+math.cos(a)*R*1.24,y+math.sin(a)*R*1.24,z,R*.085,s) for a in np.linspace(0,2*pi,30)[:-1]]
    def disc(x,y,R,z=.3,n=8):
        shape([circle(R,x,y)],mat('sd','#aeb4ba',.42,1,bump=.5,bscale=25),z-.05,.08,.03); tube(circle(R,x,y),R*.05,s,z=z,cyclic=True); tube(circle(R*.9,x,y),R*.018,s,z=z,cyclic=True); dome(x,y,z+.05,R*.3)
        for k in range(n): a=2*pi*k/n; horn(x+math.cos(a)*R*.66,y+math.sin(a)*R*.66,R*.30,a-pi/2,s,.075,z+.03,1.2,.35)
        for k in range(40): a=2*pi*k/40; ball(x+math.cos(a)*R*1.09,y+math.sin(a)*R*1.09,z,R*.04,s)
    def chain(x,y,n,step=.15,sg=.052,z=.3): [ball(x,y-i*step,z,sg,s) for i in range(n)]
    disc(0,3.75,1.0)
    for sx in (1,-1):
        P=[(sx*(1.05+t*2.3),4.15-.75*math.sin(t*pi)*.9+.35*t) for t in np.linspace(0,1,26)]; [ball(x,y,.3,.055,s) for x,y in P]; disc(sx*3.15,3.95,.62,n=6)
        for k,l in ((-1,5),(0,8),(1,5)): x=sx*3.15+k*.34; chain(x,3.18,l); y=3.18-l*.15; dome(x,y-.1,.3,.12); shape([[(x-.13,y-.28),(x+.13,y-.28),(x,y-.62)]],s,.3,.05,.02)
        disc(sx*3.3,-4.05,.85); disc(sx*1.55,-4.5,.42,n=6); [ball(sx*3.62,y,.3,.05,s) for y in np.arange(-2.9,1.35,.17)]
    dome(0,-4.5,.32,.3); save('kumis')
def vitraj():
    st(world=.35,bg='#fff1d8'); key(600); R=random.Random(12); plane(mat('d','#0c0a10',.6)); lead=mat('lead','#1b1a1e',.42,.9,bump=.6,bscale=20); cache={}
    def gl(c,e=1.0):
        c=c if isinstance(c,str) else c
        if (c,e) not in cache: cache[(c,e)]=mat('g'+c,c,.12,coat=1,emit=e,bump=.7,bscale=5)
        return cache[(c,e)]
    def arc(w,h,y0,n=48):
        r=w/2; L=[(-r,y0+(h-r)*i/16) for i in range(16)]+[(-r*math.cos(pi*i/24),y0+h-r+r*math.sin(pi*i/24)) for i in range(25)]+[(r,y0+(h-r)*(1-i/16)) for i in range(1,17)]; return L
    A,B,C=arc(5.7,7.9,-3.9),arc(6.6,8.55,-4.1),arc(7.7,9.4,-4.4); shape([A],gl('#fff3da',.55),.05,.05); jew=['#c81d33','#e8871e','#1c5fb8','#0f8a74','#e2b52b','#7a2a8c','#d8443c']
    for (P,Q),off,step in (((A,B),0,2),((B,C),3,3)):
        ks=list(range(0,len(P),step)); ks=ks if ks[-1]==len(P)-1 else ks+[len(P)-1]
        for i,(a,b) in enumerate(zip(ks,ks[1:])): shape([[P[k] for k in range(a,b+1)]+[Q[k] for k in range(b,a-1,-1)]],gl(jew[(i*(3 if off else 2)+off)%7]),.05,.05); tube([P[a],Q[a]],.045,lead,z=.12)
    for P,r in ((A,.075),(B,.06),(C,.09)): tube(P,r,lead,z=.13)
    top=[(-4.1,5.2)]+[(-4.1,-.2)]+[p for p in C if p[1]>-.2]+[(4.1,-.2),(4.1,5.2)]; shape([top],gl('#143b7a',.7),.03,.04)
    for sx in (1,-1):
        for k in range(5): a=.25+k*.33; tube([(sx*(3.0*math.cos(a)+.75),1.6+3.0*math.sin(a)+.6),(sx*6*math.cos(a),1.3+6*math.sin(a))],.04,lead,z=.1)
        shape([circle(.36,sx*3.35,4.35)],gl('#f2c53a',1.4),.1,.05); tube(circle(.36,sx*3.35,4.35),.05,lead,z=.15,cyclic=True)
        for k in range(5): a=2*pi*k/5+.3; x,y=sx*3.05+math.cos(a)*.33,-4.15+math.sin(a)*.33; e=[(x+.30*math.cos(t)*math.cos(a)-.2*math.sin(t)*math.sin(a),y+.30*math.cos(t)*math.sin(a)+.2*math.sin(t)*math.cos(a)) for t in np.linspace(0,2*pi,30)[:-1]]; shape([e],gl('#e02b3c'),.2,.05); tube(e,.03,lead,z=.25,cyclic=True)
        o=shape([circle(.17,sx*3.05,-4.15)],gl('#ffd23f',1.3),.27,.05); tube(circle(.17,sx*3.05,-4.15),.03,lead,z=.31,cyclic=True)
    shape([[(-4.1,-5.2),(4.1,-5.2),(4.1,-3.86),(-4.1,-3.86)]],gl('#0f6b52',.8),.04,.04); tube([(-4.1,-3.86),(4.1,-3.86)],.07,lead,z=.13)
    for x in np.arange(-3.5,4,1): tube([(x,-3.86),(x+.4,-5.2)],.04,lead,z=.1)
    save('vitraj')
def almaty():
    st(world=.45,bg='#ffd9c4'); key(1050,'#ffd2b0'); R=random.Random(17); plane(paper('#ffc9a0'))
    for i,(r,c) in enumerate(((3.9,'#ffb98c'),(2.9,'#ffa777'))): shape([BOX,circle(r+1.2,0,.9,160)],paper(('#f79a78','#ffb591')[i]),.55-i*.2,.06)
    shape([circle(.62,2.5,3.7,80)],mat('sun','#ffe9b0',.6,emit=1.2),.9,.06); w=paper('#fff7ef')
    def mount(y,a,c,z,seed,cap):
        R2=random.Random(seed); P=ridge(R2,y,a,110,.52); shape([P],w,z,.06); top=max(p[1] for p in P); Q=[(x,(yy-max(0,yy-(top-cap))*(.55+.45*abs(math.sin(x*9+seed))) if 0<i<len(P)-1 else yy)) for i,(x,yy) in enumerate(P)]; shape([Q],paper(c),z+.12,.06)
    mount(-2.25,1.3,'#8d6a9f',1.05,5,.95); mount(-2.9,.75,'#6b4b86',1.4,2,.45)
    shape([ridge(R,-3.3,.2,60,.35)],paper('#4d3a73'),1.75,.06); tx=2.55; m=paper('#f4e4d8'); shape([[(tx-.10,-3.2),(tx+.10,-3.2),(tx+.045,-1.55),(tx-.045,-1.55)]],m,1.95,.05); shape([[(tx-.2,-1.75),(tx+.2,-1.75),(tx+.14,-1.5),(tx-.14,-1.5)]],m,2.0,.06); tube([(tx,-1.55),(tx,-.75)],.025,paper('#c0392b'),z=1.98)
    win=mat('win','#ffd27a',.5,emit=2.4); x=-4.2
    while x<4.2:
        b=R.uniform(.42,.75); h=R.uniform(.5,1.5)*(1.15-abs(x)*.07); y=-4.35; shape([[(x,y),(x+b,y),(x+b,y+h),(x,y+h)]],paper(R.choice(['#3a2c5e','#46356d','#2f2450'])),2.05+R.random()*.18,.08)
        for ix in range(int(b/.15)-1):
            for iy in range(int(h/.2)-1):
                if R.random()<.42: a,c=x+.11+ix*.15,y+.14+iy*.2; shape([[(a,c),(a+.07,c),(a+.07,c+.1),(a,c+.1)]],win,2.34,.01,.002)
        x+=b+R.uniform(.02,.12)
    g=[paper('#1d3d3a'),paper('#28504a')]
    for i in range(46): x=R.uniform(-4.2,4.2); s=R.uniform(.35,.8); y=-5.15+R.uniform(0,.25); [shape([[(x-s*.32*(1-k*.22),y+s*k*.36),(x+s*.32*(1-k*.22),y+s*k*.36),(x,y+s*(k*.36+.62))]],g[i%2],2.55+i*.006+k*.01,.03,.006) for k in range(3)]
    save('almaty')
def swan(): aqqu(True)
def aqqu(solo=False):
    st(world=.35,bg='#cfe4f5'); key(850,'#e9f2ff'); R=random.Random(4); plane(paper('#cfe0ea'))
    for i,(r,c) in enumerate(((3.1,'#b9d2e0'),(3.75,'#a2c1d3'),(4.55,'#8bafc5'))): shape([BOX,[(x,y*1.18+.9) for x,y in circle(r,0,0,200)]],paper(c),.25+i*.25,.06)
    for i,(y,c) in enumerate(((-2.35,'#7fa8bf'),(-3.35,'#5b8ba6'),(-4.25,'#3f6f8b'))): shape([[(5,-7)]+[(5-10*k/120,y+.10*math.sin(k*.42+i*2)+.05*math.sin(k*.17+i)) for k in range(121)]+[(-5,-7)]],paper(c),1.0+i*.5,.07)
    wh=paper('#ffffff',.2); p=mat('p','#fff',.75,attr=True,sss=.1); W,G=srgb('#ffffff'),srgb('#dfe6ec'); org=paper('#e8862b'); blk=mat('blk','#15161a',.4)
    if solo:
        for o in list(bpy.data.objects):
            if o.type in ('MESH','CURVE'): bpy.data.objects.remove(o)
        bpy.context.scene.render.film_transparent=True
    keep=set(bpy.data.objects)
    for f in ((-1,) if solo else (1,-1)):
        X=lambda P:[(f*(q[0]),q[1]) for q in P]
        body=[(.55+1.25*math.cos(t)*(1.0 if math.cos(t)<0 else 1.15),-3.05+.62*math.sin(t)*(1 if math.sin(t)<0 else .75)) for t in np.linspace(0,2*pi,80)[:-1]]; body=[(x+.55,y) for x,y in body]; shape([X(body)],wh,1.72+.012*(f>0),.2,.06)
        t=np.linspace(0,1,50); cp=np.array([(.35,-2.95),(-.12,-2.35),(.52,-1.55),(1.02,-.75),(.62,-.22),(.18,-.62)]); B=sum(np.outer(math.comb(5,i)*t**i*(1-t)**(5-i),cp[i]) for i in range(6)); tube([(f*x,y) for x,y in B],.16,wh,[1.5-.85*q**.6 for q in t],z=1.85)
        e=B[-1]; o=ball(f*e[0],e[1]+.02,1.87,.17,wh); o.scale=(.2,.17,.15); shape([X([(e[0]-.1,e[1]+.05),(e[0]-.38,e[1]-.22),(e[0]-.02,e[1]-.12)])],org,1.88,.08,.02); ball(f*(e[0]-.09),e[1]+.06,2.02,.028,blk)
        for k in range(16):
            V,F,nx,ny=petal(1.5-.05*k,.40,.25,.10,.45,.02,R); a=math.radians((-62+k*5.2)); M=Matrix.Translation((f*(.75+.045*k),-3.05+.03*k,1.95+.028*k))@Matrix.Rotation(f*a,4,'Z')@Matrix.Rotation(math.radians(8),4,'X'); mesh(put(V,M),F,p,cols=[mixc(W,G,1-j/(ny-1)) for j in range(ny) for i in range(nx)],solid=.012)
    if solo: save('swan'); return
    M=Matrix.Translation((0,-.95,0))@Matrix.Diagonal((.8,.8,1,1)); bpy.context.view_layer.update()
    for o in set(bpy.data.objects)-keep: o.matrix_world=M@o.matrix_world
    g=paper('#5d7f52')
    for sx in (1,-1):
        for i in range(12): x=sx*R.uniform(2.75,4.1); h=R.uniform(1.6,3.6); b=R.uniform(-.25,.25); P=[(x+b*q*q,-5.3+h*q) for q in np.linspace(0,1,12)]; tube(P,.03,g,z=2.3); 
        for i in range(5): x=sx*R.uniform(2.9,4.0); y=R.uniform(-2.9,-1.5); tube([(x,-5.3),(x,y)],.028,g,z=2.35); tube([(x,y+.5*q) for q in np.linspace(0,1,8)],.085,paper('#7a4a2b'),[.5,.95,1,1,1,1,.9,.4],z=2.35)
    save('aqqu')
def balloon(x,y,z,s,cols,m,R):
    n=48; T=np.linspace(0,1,26); V=[];C=[]
    for t in T:
        a=t*pi*.86; r=math.sin(a)**.92*(1-.10*t); yy=math.cos(a)*1.08 
        for k in range(n):
            q=2*pi*k/n; g=1+.035*abs(math.cos(q*8)); V.append((x+s*r*g*math.cos(q),y+s*yy,z+s*r*g*math.sin(q)*.9)); c=cols[(k//3)%len(cols)]; band=.40<t<.52; C.append(srgb(cols[-1]) if band else srgb(c))
    mesh(V,[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(25) for i in range(n)],m,cols=C)
    b=mat('bask','#8a5a2f',.8,bump=1,bscale=30); by=y-s*1.75; shape([[(x-s*.17,by-s*.16),(x+s*.17,by-s*.16),(x+s*.2,by+s*.12),(x-s*.2,by+s*.12)]],b,z,.3*s,.03)
    for k in (-1,-.33,.33,1): tube([(x+k*s*.18,by+s*.1),(x+k*s*.36,y-s*.86)],.012*s+.004,b,z=z)
    g=gold(); [horn(x+s*q,y+s*.02,s*.21,0,g,.09,z+s*.9*math.sqrt(max(0,1-q*q))+.04,1.2,.3) for q in (-.42,0,.42)]
def sharlar():
    st(world=.6,bg='#e8f4ff'); key(1050,'#fff0d8'); R=random.Random(14); plane(paper('#a8d8ea')); shape([BOX,[(x,y*1.2+.6) for x,y in circle(3.8,0,0,160)]],paper('#8ecbe2'),.2,.05); m=mat('sh','#fff',.6,attr=True,sheen=.4); w=paper('#ffffff',.2)
    for x,y,s in ((-3.1,1.6,.55),(3.3,.9,.6),(3.0,4.55,.7),(-1.4,4.75,.5),(-3.6,-1.4,.5)): [shape([circle(s*r,x+s*dx,y+s*dy,50)],w,.45+i*.03,.12,.04) for i,(dx,dy,r) in enumerate(((0,0,.62),(.7,-.12,.48),(-.7,-.14,.46),(.25,.3,.5),(1.2,-.25,.3),(-1.15,-.26,.3)))]
    balloon(-2.85,3.35,1.6,1.12,['#c62828','#fff3dc','#c62828','#f0b23a'],m,R); balloon(3.15,2.55,1.4,.72,['#0f7f86','#fff3dc','#e8a02c'],m,R); balloon(1.55,4.35,1.3,.42,['#d9552f','#fff3dc','#7a1f4b'],m,R)
    for i,(y,a,c) in enumerate(((-2.7,.5,'#f0a878'),(-3.3,.42,'#dc7f52'),(-3.95,.34,'#c25d3a'),(-4.55,.2,'#8f3b2a'))):
        Q=ridge(random.Random(40+i),y,a,26,.5); P=[Q[0]]; 
        for (x0,y0),(x1,y1) in zip(Q[1:-1],Q[2:-1]): P+=[(x0,y0),((x0+x1)/2+.05,y0-.03),((x0+x1)/2-.05,y1)]
        shape([P+[Q[-2],Q[-1]]],paper(c,.8),1.0+i*.4,.09)
        for k in range(3): tube([(x,yy-.16-.15*k) for x,yy in Q[1:-1]],.012,paper('#fff0df' if k==0 else '#a34a30'),z=1.07+i*.4)
    save('sharlar')
def meruert():
    st(world=.5,bg='#fff4ea'); key(900,'#ffeedd'); R=random.Random(19); f=silk(R,.75,.8,.9); field(9.5,11.5,420,500,lambda X,Y:f(X,Y)*np.clip((np.hypot(X/3.3,Y/4.2)-.55)/.6,.04,1)-.2,mat('s','#e6c9b0',.34,sheen=.5,sheencol='#ffffff',aniso=.4,coat=.1)); p=mat('pearl','#fdf0e6',.16,coat=1,sss=.25,sheen=.6,sheencol='#ffc9d8'); g=gold()
    def string(P,r,z=.75):
        P=np.array(P,float); t=np.linspace(0,1,len(P)); T=np.linspace(0,1,600); C=np.stack([np.interp(T,t,P[:,i]) for i in (0,1)],1); k=np.ones(90)/90; C=np.stack([np.convolve(np.pad(C[:,i],45,'edge'),k,'valid')[:600] for i in (0,1)],1); d=np.r_[0,np.cumsum(np.hypot(*np.diff(C,axis=0).T))]
        for s in np.arange(0,d[-1],r*2.04): ball(np.interp(s,d,C[:,0]),np.interp(s,d,C[:,1]),z,r,p)
    string([(-4.4,2.2),(-3.0,2.9),(-3.2,4.2),(-1.6,3.9),(-.9,5.3)],.15); string([(-4.4,1.0),(-3.5,1.5),(-2.6,3.6),(-1.0,4.4),(1.2,4.3),(2.2,5.4)],.10,.7); string([(4.4,-1.6),(3.3,-2.6),(3.4,-4.1),(1.8,-3.9),(.6,-5.4)],.17); string([(4.4,-.6),(3.6,-1.2),(2.8,-3.4),(.8,-4.3),(-1.2,-4.2),(-2.4,-5.4)],.10,.7)
    for i in range(46):
        a=R.random()*2*pi; x,y=3.55*math.cos(a)*R.uniform(.92,1.15),4.55*math.sin(a)*R.uniform(.92,1.12); r=R.choice([.05,.07,.11,.2]); ball(x,y,.55+r,r,p if R.random()<.8 else g)
    save('meruert')
def malahit():
    st(world=.3); key(1050); m=mat('mal','#0e6b4d',.14,coat=1); n=m.node_tree.nodes; L=m.node_tree.links; P=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=.55; no.inputs['Detail'].default_value=2.5; no.inputs['Distortion'].default_value=.9; L.new(tc.outputs['Object'],no.inputs['Vector']); mm=n.new('ShaderNodeMath'); mm.operation='MULTIPLY'; mm.inputs[1].default_value=95; L.new(no.outputs[0],mm.inputs[0]); s=n.new('ShaderNodeMath'); s.operation='SINE'; L.new(mm.outputs[0],s.inputs[0]); mr=n.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value=-1; L.new(s.outputs[0],mr.inputs[0]); cr=n.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].color=srgb('#03281e'); e[1].color=srgb('#4fc39a'); q=e.new(.45); q.color=srgb('#0b6a4c'); q=e.new(.8); q.color=srgb('#1d9670'); L.new(mr.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],P.inputs['Base Color']); plane(m)
    g=gold(); shape([rrect(2.95,3.95,1.1)],mat('pan','#04211a',.3,coat=.6),.18,.16,.04)
    for a,r in ((0,.075),(.16,.02)): tube(rrect(2.95-a,3.95-a,1.1-a*.8),r,g,z=.3,cyclic=True)
    tube(rrect(3.72,4.72,.3),.04,g,z=.05,cyclic=True)
    for x,y,a in ((0,4.33,0),(0,-4.33,pi),(3.33,0,-pi/2),(-3.33,0,pi/2)): horn(x,y,.85,a,g,.06,.28,stem=.35)
    for sx in (1,-1):
        for sy in (1,-1): horn(sx*3.1,sy*4.1,.8,math.atan2(sy,sx)-pi/2,g,.06,.2,stem=.3)
    save('malahit')
def neon():
    st(world=.05,bg='#5a4aa0'); light((-6,8,9),5,150,'#8f7bff'); m=mat('wall','#3a3050',.8,bump=0); n=m.node_tree.nodes; L=m.node_tree.links; tc=n.new('ShaderNodeTexCoord'); br=n.new('ShaderNodeTexBrick'); br.inputs['Scale'].default_value=1.7; br.inputs['Color1'].default_value=srgb('#4a3d66'); br.inputs['Color2'].default_value=srgb('#382e52'); br.inputs['Mortar'].default_value=srgb('#1a1528'); br.inputs['Mortar Size'].default_value=.022; L.new(tc.outputs['Object'],br.inputs['Vector']); L.new(br.outputs[0],n['Principled BSDF'].inputs['Base Color']); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=1; b.inputs['Distance'].default_value=.05; b.invert=True; L.new(br.outputs[1],b.inputs['Height']); L.new(b.outputs[0],n['Principled BSDF'].inputs['Normal']); plane(m)
    pk,cy,am=[mat('n'+c,c,.4,emit=e) for c,e in (('#ff2f7e',16),('#25d3ff',10),('#ffab2e',11))]
    tube(rrect(3.45,4.45,.7),.05,cy,z=.35,cyclic=True); H=[(.062*16*math.sin(t)**3,3.45+.062*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(.12,2*pi-.12,90)]; tube(H,.055,pk,z=.4); H2=[(x*.62,3.45+(y-3.45)*.62) for x,y in H]; tube(H2,.035,am,z=.4)
    for sx in (1,-1): horn(sx*1.35,-3.75,.85,sx*pi/2*-1,am,.055,.35,1.25); horn(sx*2.55,3.55,.7,-sx*pi/4,pk,.055,.35,1.2)
    horn(0,-3.6,.95,0,pk,.05,.35,1.25); save('neon')
def saukele():
    st(world=.55,bg='#fff3e4'); key(1050,'#fff0dc'); R=random.Random(23); plane(paper('#f5e9d6')); red=mat('v','#8f1220',.8,sheen=1,sheencol='#ff8f8f',bump=.4,bscale=120); g=gold(); s=mat('silver','#e9edf0',.25,1); cor=mat('coral','#d23a24',.25,coat=.8); tq=mat('turq','#1c9c9a',.3,coat=.6); pe=mat('pearl','#fdf0e6',.16,coat=1)
    edge=lambda x:3.72+.42*(1-(x/4)**2)*1.0
    shape([[(-4.6,5.6)]+[(x,edge(x)) for x in np.linspace(-4.6,4.6,60)]+[(4.6,5.6)]],red,.3,.3,.06)
    for d,r in ((.03,.05),(.62,.03)): tube([(x,edge(x)+d) for x in np.linspace(-4.6,4.6,60)],r,g,z=.5)
    for i in range(9): x=(i-4)*.95; horn(x,edge(x)+.36,.40,0,g,.07,.52,1.2,.35); ball(x+.475,edge(x)+.33,.5,.085,cor)
    N=31
    for i in range(N):
        x=-3.92+7.84*i/(N-1); u=abs(x)/3.92; L=.35+6.9*max(0,(u-.62)/.38)**1.15 if u>.62 else .32+.18*math.cos(i*pi); y=edge(x)-.08; k=0
        while L>0:
            r,m=[(.055,g),(.075,cor),(.05,pe),(.05,pe),(.085,cor),(.05,g),(.07,tq)][k%7]; y-=r; ball(x+.02*math.sin(y*2+i),y,.45,r,m); y-=r*1.02; L-=2*r; k+=1
        shape([circle(.13,x,y-.13,30)],g,.45,.03,.012); shape([[(x-.09,y-.27),(x+.09,y-.27),(x,y-.52)]],g,.45,.03,.012)
    save('saukele')
def dala():
    st(world=.6,bg='#fff0cf'); key(1150,'#ffdca6'); R=random.Random(29); plane(paper('#fdeccb')); p=mat('p','#fff',.65,attr=True,sss=.12); ye=mat('y','#f0b52a',.8,bump=1,bscale=40); st_=paper('#6f8f45'); gr,gl=srgb('#4c6f34'),srgb('#c3cf7a')
    H=lambda x:-2.55-1.5*math.cos(x/4*pi/2)**1.0+R.uniform(-.5,.5)
    for i in range(150): x=R.uniform(-4.4,4.4); leaf(x,-5.5,.1+R.random()*1.2,max(1,H(x)+5.5)*R.uniform(.55,1.0),R.uniform(.12,.24),pi/2+R.uniform(-.28,.28),p,gr,gl,R,.05)
    kinds=[([(14,.62,.17,10,.2,.05)],'#fff3e2','#ffffff',.20),([(5,.62,.80,18,.30,.16),(5,.50,.66,40,.36,.06)],'#7a0d10','#e63b22',.13),([(12,.5,.2,24,.3,.1),(9,.34,.16,48,.3,.1)],'#28348f','#5b7be8',.12)]
    for i in range(46):
        x=-4.1+8.2*i/45+R.uniform(-.1,.1); y=H(x)+R.uniform(-.7,.55); k=R.choice([0,0,1,1,2]); rg,c0,c1,b=kinds[k]; s=R.uniform(.55,1.0)*(1.05 if k==1 else .85); z=1.45+R.random()*.7; tube([(x+.10*math.sin(q*3+i)*(1-q),-5.5+(y+5.5)*q) for q in np.linspace(0,1,14)],.028,st_,z=z-.25); T=(R.uniform(-.75,.1),R.uniform(-.4,.4)); B=flower(x,y,z,s,p,srgb(c0),srgb(c1),rg,R,T,ruff=.022); q=B@Vector((0,0,.08)); ball(q[0],q[1],q[2],b*s,ye if k!=1 else mat('c','#1c1210',.9,bump=1,bscale=50))
    for i in range(30): ball(R.uniform(-3.9,3.9),R.uniform(-1.6,4.7),R.uniform(1,2),R.uniform(.012,.03),mat('f','#ffd97a',.5,emit=2) if i==0 else bpy.data.materials['f'])
    save('dala')
def bilet():
    st(world=.55,bg='#eafcff'); key(1100,'#fff0dc'); R=random.Random(33); plane(paper('#0f8b8d',.6)); a,b,yc=3.2,4.35,-2.35; r=.27; P=[(-a,-b),(a,-b)]+[(a-r*math.cos(t),yc+r*math.sin(t)) for t in np.linspace(-pi/2,pi/2,20)]+[(a,b),(-a,b)]+[(-a+r*math.cos(t),yc+r*math.sin(t)) for t in np.linspace(pi/2,-pi/2,20)]
    c=paper('#fff6e4'); shape([P]+[circle(.05,x,yc,16) for x in np.arange(-a+.5,a-.4,.2)],c,.7,.05,.012); red=felt('#c2271f'); g=gold('#e9b651'); shape([[(-a,b-1.05),(a,b-1.05),(a,b),(-a,b)]],red,.75,.04,.01); 
    for i in range(6): flathorn((i-2.5)*1.03,b-.42,.46,0,paper('#fff0d2'),.80,.03)
    tube([(-a+.02,b-1.09),(a-.02,b-1.09)],.03,g,z=.76); ink=paper('#1d2b2b'); x=-1.75
    while x<1.75: w=R.choice([.03,.05,.09]); shape([[(x,-3.95),(x+w,-3.95),(x+w,-3.0),(x,-3.0)]],ink,.74,.01,.001); x+=w+R.choice([.04,.06,.09])
    for sx in (1,-1): shape([[(sx*2.55+.3*math.cos(k*pi/8)*(1 if k%2==0 else .8),-3.47+.3*math.sin(k*pi/8)*(1 if k%2==0 else .8)) for k in range(16)]],red,.75,.03,.006); horn(sx*2.55,-3.47,.26,0,g,.09,.79,1.1,.3)
    cs=[paper(c) for c in ('#f2b134','#e8543f','#fff3dc','#0a5f63')]
    for i in range(150):
        x,y=R.uniform(-4.2,4.2),R.uniform(-5.2,5.2)
        if abs(x)<a+.1 and abs(y)<b+.1: continue
        s=R.uniform(.06,.13); t=R.random()*6; o=shape([[(math.cos(t+k*pi/2+.3*(k%2))*s,math.sin(t+k*pi/2+.3*(k%2))*s) for k in range(4)]],cs[i%4],.15,.01,.002); o.location.x,o.location.y=x,y; o.rotation_euler=(R.uniform(-.7,.7),R.uniform(-.7,.7),0)
    save('bilet')
if __name__=='__main__': t=time.time(); globals()[sys.argv[1]](); print(sys.argv[1],round(time.time()-t),'s')
