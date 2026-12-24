import sys,os
from PIL import Image, ImageEnhance
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','public','art'); os.makedirs(D,exist_ok=True)
gain={'syrmaq':1.13,'vitraj':1.13,'sharlar':1.1,'meruert':1.12,'saukele':1.12,'dala':1.1,'bilet':1.14,'aqqu':1.08,'almaty':1.06,'swan':1.1,'aq':1.13,'qyz':1.12,'alma':1.10,'zhibek':1.12,'seal':1.12,'tun':1.05}
for f in sorted(os.listdir('o')):
    n=f[:-4]; i=Image.open('o/'+f); a=i.getchannel('A') if i.mode=='RGBA' else None; i=i.convert('RGB')
    g=gain.get(n,1.0); i=i.point([min(255,int(255*(1-(1-v/255)**g))) if g!=1 else v for v in range(256)]*3); i=ImageEnhance.Color(i).enhance(1.08)
    if n=='seal':
        i.putalpha(a); i.resize((420,420),Image.LANCZOS).save(D+'/seal.webp',quality=86); continue
    if n=='swan':
        i.putalpha(a); b=i.getbbox(); l=min(b[0],i.width-b[2]); i=i.crop((l,b[1],i.width-l,b[3])); i.save(D+'/swan.webp',quality=86); continue
    if n.startswith('hero'): i.resize((1080,1500) if n=='hero' else (1800,1000),Image.LANCZOS).save(f'{D}/{n}.webp',quality=80,method=6); continue
    i=i.resize((1080,1350),Image.LANCZOS); i.save(f'{D}/{n}.webp',quality=84,method=6); i.resize((540,675),Image.LANCZOS).save(f'{D}/{n}-s.webp',quality=80,method=6)
