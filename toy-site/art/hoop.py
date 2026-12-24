"""Пяльцы с льняной тканью на столе: python hoop.py <масштаб>"""
from lib3d import *
Q=float(sys.argv[1]); S=start(int(1440*Q),int(3120*Q),width=8,bg='#fff0dc',world=.35,samples=int(70*min(1,Q*1.4))); R=random.Random(4)
light((-6,6,7),3.2,1500,'#ffe2b8'); light((6,-3,8),7,260,'#cfe0ff')
def nodes(m): return m.node_tree.nodes,m.node_tree.links
wd=mat('table','#5b3520',.42,coat=.25); n,L=nodes(wd); P=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(1.1,.09,1); no=n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=3.2; no.inputs['Detail'].default_value=9; no.inputs['Distortion'].default_value=1.2; cr=n.new('ShaderNodeValToRGB'); e=cr.color_ramp.elements; e[0].position=.32; e[0].color=srgb('#2e170c'); e[1].position=.70; e[1].color=srgb('#8a5530'); L.new(tc.outputs['Object'],mp.inputs[0]); L.new(mp.outputs[0],no.inputs['Vector']); L.new(no.outputs[0],cr.inputs[0]); L.new(cr.outputs[0],P.inputs['Base Color']); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.25; b.inputs['Distance'].default_value=.02; L.new(no.outputs[0],b.inputs['Height']); L.new(b.outputs[0],P.inputs['Normal'])
for k in range(-3,4): shape([[(k*1.7-.84,-10),(k*1.7+.84,-10),(k*1.7+.84,10),(k*1.7-.84,10)]],wd,-.05,.08,.012)
ln=mat('linen','#efe3cb',.95,sheen=.5,sheencol='#ffffff'); n,L=nodes(ln); P=n['Principled BSDF']; tc=n.new('ShaderNodeTexCoord'); hs=[]
for ax in ('X','Y'):
    w=n.new('ShaderNodeTexWave'); w.bands_direction=ax; w.inputs['Scale'].default_value=9; w.inputs['Distortion'].default_value=.5; w.inputs['Detail'].default_value=2; L.new(tc.outputs['Object'],w.inputs['Vector']); hs.append(w)
ad=n.new('ShaderNodeMath'); ad.operation='ADD'; L.new(hs[0].outputs[1],ad.inputs[0]); L.new(hs[1].outputs[1],ad.inputs[1]); b=n.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.55; b.inputs['Distance'].default_value=.02; L.new(ad.outputs[0],b.inputs['Height']); L.new(b.outputs[0],P.inputs['Normal'])
# ткань: ровная внутри, складками снаружи
def cloth(X,Y):
    r=np.hypot(X,Y); a=np.arctan2(Y,X); o=np.clip((r-3.6)/.5,0,1); return .30-.12*o+o*(.075*np.sin(a*17+r*1.3)+.045*np.sin(a*29+2))*np.clip((r-3.6),0,1)
V=[];NR,NA=90,540; F=[]
for j in range(NR):
    for i in range(NA):
        a=2*pi*i/NA; mx=4.55+.32*math.sin(a*2+1)+.16*math.sin(a*5)+.08*math.sin(a*11); r=mx*j/(NR-1); x,y=r*math.cos(a),r*math.sin(a); V.append((x,y,float(cloth(np.array(x),np.array(y)))))
for j in range(NR-1):
    for i in range(NA): F.append((j*NA+i,j*NA+(i+1)%NA,(j+1)*NA+(i+1)%NA,(j+1)*NA+i))
mesh(V,F,ln,solid=.02)
hw=mat('hoop','#c08a4e',.35,coat=.4,bump=.3,bscale=14)
for r,h in ((3.70,.15),):
    pr=[(-.11,-.17),(.11,-.17),(.13,0),(.11,.17),(-.11,.17),(-.13,0)]; V=[];n_=240
    for i in range(n_):
        a=2*pi*i/n_; V+=[((r+q)*math.cos(a),(r+q)*math.sin(a),.36+z) for q,z in pr]
    o=mesh(V,[(i*6+k,i*6+(k+1)%6,((i+1)%n_)*6+(k+1)%6,((i+1)%n_)*6+k) for i in range(n_) for k in range(6)],hw,sub=2)
g=gold('#e2b45c',.25); shape([[(-.34,3.72),(.34,3.72),(.34,4.0),(-.34,4.0)]],g,.45,.22,.05); tube([(-.62,3.9),(.62,3.9)],.055,g,z=.55); ball(.66,3.9,.55,.13,g); ball(-.62,3.9,.55,.09,g)
# катушка с нитью и наперсток
red=mat('thr','#a5141f',.55,sheen=.8,sheencol='#ff9a90'); x0,y0=-2.7,-5.6
tube([(x0-.75,y0),(x0+.75,y0)],.42,hw,z=.5); [tube([(x0+q-.05,y0),(x0+q+.05,y0)],.62,hw,z=.62) for q in (-.8,.8)]
for i in range(34): x=x0-.68+1.36*i/33; tube([(x,y0+.55*math.cos(w),.62+.55*math.sin(w)) for w in np.linspace(0,2*pi,40)[:-1]],.024,red,cyclic=True)
tube([(x0+.5+q*2.2+.3*math.sin(q*5),y0+.62+.45*math.sin(q*3.4)*q,.04) for q in np.linspace(0,1.5,80)],.022,red)
gt=mat('gthr','#d9a640',.35,.6,sheen=.4); x1,y1=2.7,5.65; tube([(x1-.6,y1),(x1+.6,y1)],.34,hw,z=.45); [tube([(x1+q-.04,y1),(x1+q+.04,y1)],.52,hw,z=.52) for q in (-.64,.64)]
for i in range(28): x=x1-.54+1.08*i/27; tube([(x,y1+.46*math.cos(w),.52+.46*math.sin(w)) for w in np.linspace(0,2*pi,40)[:-1]],.023,gt,cyclic=True)
save('hoop')
