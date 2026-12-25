"""Общая степь: земля, трава, горы и закатное небо. Подключать после start()"""
from lib3d import *
ground=field(60,60,260,260,lambda X,Y:.35*(fbm(X*.12+3,Y*.12,3)-.5)*np.clip((np.hypot(X,Y)-3.5)/4,0,1),mat('grass','#6b7d38',.95,bump=1.2,bscale=22))
def scatter(n,seed,far=False,hole=True):
    """трава: каждый стебель изогнут, всё одним объектом"""
    g=np.random.default_rng(seed); y=-13.5+g.random(n)**1.25*19; x=(g.random(n)-.5)*(9+1.0*(y+13.5)); 
    if far: y=5+g.random(n)*20; x=(g.random(n)-.5)*(28+y)
    k=(np.hypot(x,y)>3.42)&~((abs(x)<.55)&(y<-2.8)&(g.random(n)<.85)) if hole else np.ones(n,bool); x,y=x[k],y[k]; n=len(x)
    cl=fbm(x*.9+7,y*.9,11,3); h=(.05+.20*cl**1.5+.05*g.random(n)); a=g.random(n)*2*pi; b=.35+g.random(n)*.8; w=(.006+.006*g.random(n))*(4 if far else 1); h=h*(1.5 if far else 1); dx,dy=np.cos(a),np.sin(a); T=np.array([0,.35,.7,1.]); V=[];C=[]
    z0=.35*(fbm(x*.12+3,y*.12,3)-.5)*np.clip((np.hypot(x,y)-3.5)/4,0,1); tone=g.random(n); dry=fbm(x*.35,y*.35+4,5,3)
    c0=np.array(srgb('#2f4d1c')[:3]); c1=np.array(srgb('#8fae4a')[:3]); c2=np.array(srgb('#d8c274')[:3])
    for j,t in enumerate(T):
        bend=h*b*t*t; ww=w*(1-t)**.7+.0006
        for sg in (-1,1): V.append(np.stack([x+dx*bend-dy*ww*sg,y+dy*bend+dx*ww*sg,z0+h*t*(1-.15*b*t)],1)); m=np.clip(dry*1.7-.55+tone*.25,0,1)[:,None]; top=c1*(1-m)+c2*m; c=c0*(1-t)+top*t; C.append(np.concatenate([c,np.ones((n,1))],1))
    V=np.stack(V,1).reshape(-1,3); C=np.stack(C,1).reshape(-1,4); base=np.arange(n)[:,None]*8; F=np.concatenate([base+np.array([[2*j,2*j+1,2*j+3,2*j+2]]) for j in range(3)])
    d=bpy.data.meshes.new('g'); d.vertices.add(len(V)); d.vertices.foreach_set('co',V.astype(np.float32).ravel()); d.loops.add(F.size); d.loops.foreach_set('vertex_index',F.astype(np.int32).ravel()); d.polygons.add(len(F)); d.polygons.foreach_set('loop_start',np.arange(0,F.size,4,dtype=np.int32)); d.update(calc_edges=True); d.validate(); c=d.color_attributes.new('Col','FLOAT_COLOR','POINT'); c.data.foreach_set('color',C.astype(np.float32).ravel()); add(bpy.data.objects.new('g',d),mat('blade','#fff',.6,attr=True,sss=.15))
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
