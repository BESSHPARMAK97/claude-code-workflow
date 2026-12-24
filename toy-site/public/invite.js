// Дизайны и текст пригласительных. Перенесено из демо «Той Планер».
const FONT_LOADS = ['700 40px Unbounded','400 40px "Golos Text"','600 40px "Golos Text"','600 40px "Cormorant Garamond"','italic 500 40px "Cormorant Garamond"','italic 600 40px "Cormorant Garamond"','400 40px Lora','italic 400 40px Lora','400 40px Montserrat','600 40px Montserrat','500 40px Oswald','400 40px Forum','700 40px Comfortaa'];
let fontsReady = null;
const loadFonts = () => fontsReady || (fontsReady = Promise.all(FONT_LOADS.map(f=>document.fonts.load(f,'Аәқңөұүі&').catch(()=>{}))));
function mulberry(a){ return ()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; }; }
const setLS = (x,v) => { if('letterSpacing' in x) x.letterSpacing = (v||0)+'px'; };

/* --- орнаменты --- */
function frame(x,W,H,inset,color,lw,alpha=1,r=0){ x.save(); x.globalAlpha=alpha; x.strokeStyle=color; x.lineWidth=lw; x.beginPath(); x.roundRect?x.roundRect(inset,inset,W-2*inset,H-2*inset,r):x.rect(inset,inset,W-2*inset,H-2*inset); x.stroke(); x.restore(); }
function shanyrak(x,cx,cy,r,color){ x.save(); x.translate(cx,cy); x.strokeStyle=color; x.lineWidth=r*0.075; x.lineCap='round';
  x.beginPath(); x.arc(0,0,r,0,7); x.stroke(); x.beginPath(); x.arc(0,0,r*0.32,0,7); x.stroke();
  for(let k=0;k<8;k++){ const a=k*Math.PI/4; x.beginPath(); x.moveTo(Math.cos(a)*r*0.32,Math.sin(a)*r*0.32); x.lineTo(Math.cos(a)*r,Math.sin(a)*r); x.stroke(); }
  for(let k=0;k<16;k++){ const a=k*Math.PI/8+Math.PI/16; x.beginPath(); x.moveTo(Math.cos(a)*r*1.08,Math.sin(a)*r*1.08); x.lineTo(Math.cos(a)*r*1.22,Math.sin(a)*r*1.22); x.stroke(); }
  x.restore(); }
// қошқар мүйіз: стебель и два завитка
function ramHorn(x,cx,cy,s,rot,color,lw){ x.save(); x.translate(cx,cy); x.rotate(rot); x.strokeStyle=color; x.lineWidth=lw||s*0.07; x.lineCap='round'; x.lineJoin='round';
  const h=s*0.45, R=s*0.42;
  x.beginPath(); x.moveTo(0,0); x.lineTo(0,-h); x.stroke();
  [1,-1].forEach(side=>{ x.beginPath(); const C={x:-side*R, y:-h}; const N=60, T=1.55*2*Math.PI;
    for(let k=0;k<=N;k++){ const th=k/N*T, r=R*(1-0.78*k/N); const px=C.x+side*r*Math.cos(th), py=C.y-r*Math.sin(th); k?x.lineTo(px,py):x.moveTo(px,py); } x.stroke(); });
  x.fillStyle=color; x.beginPath(); x.moveTo(0,-s*0.02); x.lineTo(s*0.09,s*0.1); x.lineTo(0,s*0.22); x.lineTo(-s*0.09,s*0.1); x.closePath(); x.fill();
  x.restore(); }
function oyuBand(x,W,y,h,color,bg){ x.save(); x.fillStyle=color; x.fillRect(0,y,W,h); const n=Math.round(W/(h*1.4)), step=W/n;
  for(let i=0;i<n;i++){ ramHorn(x,step*(i+.5),y+h*0.82,h*0.78,0,bg,h*0.06); } x.restore(); }
function leafBranch(x,sx,sy,len,ang,color,rnd,dir=1){ x.save(); x.translate(sx,sy); x.rotate(ang); x.strokeStyle=color; x.fillStyle=color; x.lineWidth=4; x.lineCap='round';
  x.beginPath(); x.moveTo(0,0); x.quadraticCurveTo(len*0.5,-len*0.12*dir,len,0); x.stroke();
  for(let i=1;i<9;i++){ const t=i/9, px=len*t, py=-len*0.12*dir*4*t*(1-t)*0.5, s=34*(1-t*0.5);
    [1,-1].forEach(sd=>{ x.save(); x.translate(px,py); x.rotate(sd*0.75+(rnd()-.5)*0.2); x.globalAlpha=0.85; x.beginPath(); x.ellipse(s*0.55,0,s*0.6,s*0.22,0,0,7); x.fill(); x.restore(); }); }
  x.restore(); }
function sprig(x,sx,sy,len,ang,stem,flower,rnd){ x.save(); x.translate(sx,sy); x.rotate(ang); x.strokeStyle=stem; x.lineWidth=3.5; x.beginPath(); x.moveTo(0,0); x.lineTo(0,-len); x.stroke();
  x.fillStyle=flower; for(let i=0;i<14;i++){ const t=0.45+i/14*0.55, y=-len*t; [1,-1].forEach(sd=>{ x.beginPath(); x.ellipse(sd*7*(1-t*0.5),y,7*(1.1-t*0.5),11*(1.1-t*0.5),sd*0.5,0,7); x.globalAlpha=0.75+rnd()*0.25; x.fill(); }); }
  x.restore(); }
function star4(x,cx,cy,r,color){ x.save(); x.fillStyle=color; x.beginPath(); for(let k=0;k<8;k++){ const a=k*Math.PI/4, rr=k%2?r*0.22:r; x.lineTo(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr); } x.closePath(); x.fill(); x.restore(); }
function ruleLine(color,w=110){ return (x,cx,y)=>{ x.save(); x.strokeStyle=color; x.lineWidth=3; x.beginPath(); x.moveTo(cx-w/2,y); x.lineTo(cx+w/2,y); x.stroke(); x.restore(); }; }
function ruleDiamond(color){ return (x,cx,y)=>{ x.save(); x.strokeStyle=color; x.fillStyle=color; x.lineWidth=2.5; x.beginPath(); x.moveTo(cx-150,y); x.lineTo(cx-22,y); x.moveTo(cx+22,y); x.lineTo(cx+150,y); x.stroke(); x.beginPath(); x.moveTo(cx,y-12); x.lineTo(cx+12,y); x.lineTo(cx,y+12); x.lineTo(cx-12,y); x.closePath(); x.fill(); x.restore(); }; }
function ruleHorn(color){ return (x,cx,y)=>{ ramHorn(x,cx,y+26,70,0,color,4); x.save(); x.strokeStyle=color; x.lineWidth=2.5; x.beginPath(); x.moveTo(cx-170,y); x.lineTo(cx-55,y); x.moveTo(cx+55,y); x.lineTo(cx+170,y); x.stroke(); x.restore(); }; }
function ruleStar(color){ return (x,cx,y)=>{ star4(x,cx,y,16,color); x.save(); x.strokeStyle=color; x.globalAlpha=.6; x.lineWidth=2; x.beginPath(); x.moveTo(cx-120,y); x.lineTo(cx-30,y); x.moveTo(cx+30,y); x.lineTo(cx+120,y); x.stroke(); x.restore(); }; }

/* --- дизайны --- */
const DESIGNS = [
 {id:'shan', name:'Шаңырақ', c:{bg:'#1d5c4d',ink:'#fbf6ea',acc:'#e3b25e'}, fd:'Unbounded', fdw:700, fb:'"Golos Text"', nameSize:82, whenSize:40,
  area:H=>[H*0.24,H-110], rule:c=>ruleLine(c.acc),
  bg(x,W,H,c){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); const g=x.createRadialGradient(W/2,H*0.3,50,W/2,H*0.3,W); g.addColorStop(0,'rgba(255,255,255,.08)'); g.addColorStop(1,'rgba(0,0,0,.12)'); x.fillStyle=g; x.fillRect(0,0,W,H);
    frame(x,W,H,40,c.acc,4,.6,22); frame(x,W,H,56,c.acc,1.5,.35,14); shanyrak(x,W/2,H*0.13,H*0.065,c.acc); }},
 {id:'saray', name:'Ақ сарай', c:{bg:'#fbf8f1',ink:'#2b2a26',acc:'#a9823a',muted:'#6b665c'}, fd:'"Cormorant Garamond"', fdw:600, fds:'italic', names:'stack', nameSize:132, fb:'Lora', greetStyle:'italic', greetW:400,
  area:H=>[150,H-150], rule:c=>ruleDiamond(c.acc),
  bg(x,W,H,c){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); frame(x,W,H,48,c.acc,3); frame(x,W,H,64,c.acc,1);
    [[64,64],[W-64,64],[64,H-64],[W-64,H-64]].forEach(([px,py])=>{ x.save(); x.fillStyle=c.bg; x.fillRect(px-22,py-22,44,44); x.fillStyle=c.acc; x.translate(px,py); x.rotate(Math.PI/4); x.fillRect(-9,-9,18,18); x.restore(); }); }},
 {id:'tun', name:'Түнгі аспан', c:{bg:'#101d3d',ink:'#f4eddb',acc:'#dcbb6c'}, fd:'"Cormorant Garamond"', fdw:600, names:'stack', nameSize:128, fb:'Montserrat', greetUpper:true, greetLs:5, greetSize:28,
  area:H=>[H*0.21,H-120], rule:c=>ruleStar(c.acc),
  bg(x,W,H,c,rnd){ const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#0b1430'); g.addColorStop(1,'#22365f'); x.fillStyle=g; x.fillRect(0,0,W,H);
    for(let i=0;i<170;i++){ x.globalAlpha=.25+rnd()*.6; x.fillStyle='#fff'; x.beginPath(); x.arc(rnd()*W,rnd()*H,rnd()*2.4+.4,0,7); x.fill(); } x.globalAlpha=1;
    for(let i=0;i<7;i++) star4(x,60+rnd()*(W-120),40+rnd()*H*0.18,8+rnd()*10,c.acc);
    const mx=W/2, my=H*0.11, r=H*0.045; x.fillStyle=c.acc; x.beginPath(); x.arc(mx,my,r,0,Math.PI*2); x.arc(mx+r*0.42,my-r*0.18,r*0.86,Math.PI*2,0,true); x.fill('evenodd'); }},
 {id:'oyu', name:'Ою-өрнек', c:{bg:'#6b1d2a',ink:'#f8ecd6',acc:'#e2b866'}, fd:'Forum', fdw:400, upper:true, nameLs:4, nameSize:86, fb:'Montserrat', greetUpper:true, greetLs:5, greetSize:27,
  area:H=>[H*0.22,H-170], rule:c=>ruleHorn(c.acc),
  bg(x,W,H,c){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); const g=x.createRadialGradient(W/2,H/2,80,W/2,H/2,H*0.7); g.addColorStop(0,'rgba(255,220,180,.10)'); g.addColorStop(1,'rgba(0,0,0,.25)'); x.fillStyle=g; x.fillRect(0,0,W,H);
    frame(x,W,H,46,c.acc,3,.9); frame(x,W,H,60,c.acc,1.2,.6);
    ramHorn(x,W/2,H*0.16,H*0.11,0,c.acc,7); const k=100; [[k,k,Math.PI*1.75],[W-k,k,Math.PI*0.25],[k,H-k,Math.PI*1.25],[W-k,H-k,Math.PI*0.75]].forEach(([px,py,a])=>ramHorn(x,px,py,90,a,c.acc,5)); }},
 {id:'kok', name:'Көктем', c:{bg:'#eef2ea',ink:'#28392f',acc:'#5f8455',muted:'#5c6b61'}, fd:'"Cormorant Garamond"', fdw:600, fds:'italic', names:'stack', nameSize:130, fb:'Montserrat', greetUpper:true, greetLs:4, greetSize:26,
  area:H=>[H*0.15,H-H*0.13], rule:c=>ruleLine(c.acc,80),
  bg(x,W,H,c,rnd){ x.fillStyle=c.bg; x.fillRect(0,0,W,H);
    [[90,90,'rgba(155,186,140,.35)',360],[W-80,H-90,'rgba(233,190,160,.35)',380],[W-60,120,'rgba(233,190,160,.25)',220],[60,H-140,'rgba(155,186,140,.28)',240]].forEach(([px,py,col,r])=>{ const g=x.createRadialGradient(px,py,10,px,py,r); g.addColorStop(0,col); g.addColorStop(1,'rgba(255,255,255,0)'); x.fillStyle=g; x.fillRect(0,0,W,H); });
    leafBranch(x,-20,170,420,-0.25,c.acc,rnd); leafBranch(x,W+20,H-170,420,Math.PI-0.25,c.acc,rnd); leafBranch(x,W+10,60,260,Math.PI+0.5,'#a8bf98',rnd,-1); leafBranch(x,-10,H-60,260,-0.5,'#a8bf98',rnd,-1); }},
 {id:'min', name:'Минимал', c:{bg:'#f2f1ed',ink:'#141414',acc:'#141414',muted:'#555'}, fd:'Oswald', fdw:500, upper:true, names:'stack', nameSize:150, nameLs:10, fb:'Montserrat', greetUpper:true, greetLs:6, greetSize:24, bigDate:true, whenSize:30, whenFont:'Montserrat', whenW:600,
  area:H=>[120,H-120], rule:c=>ruleLine(c.acc,60),
  bg(x,W,H,c){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); x.fillStyle=c.ink; x.fillRect(80,80,W-160,3); x.fillRect(80,H-83,W-160,3); }},
 {id:'dala', name:'Дала', c:{bg:'#f6d6a8',ink:'#3b2420',acc:'#9c4a34',muted:'#5d3a31'}, fd:'Lora', fdw:400, fds:'italic', names:'stack', nameSize:118, fb:'Montserrat', greetUpper:true, greetLs:4, greetSize:26,
  area:H=>[H*0.06,H*0.6], rule:c=>ruleLine(c.acc,90),
  bg(x,W,H,c){ const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#fbe7c6'); g.addColorStop(.55,'#f3c08f'); g.addColorStop(1,'#d98b63'); x.fillStyle=g; x.fillRect(0,0,W,H);
    x.fillStyle='rgba(255,240,210,.85)'; x.beginPath(); x.arc(W*0.72,H*0.7,H*0.09,0,7); x.fill();
    [['#c98063',.72,.07],['#a55a47',.78,.06],['#6e3a35',.86,.05]].forEach(([col,base,amp],i)=>{ x.fillStyle=col; x.beginPath(); x.moveTo(0,H); for(let px=0;px<=W;px+=20){ const py=H*base-Math.abs(Math.sin(px/W*Math.PI*(2+i)+i))*H*amp - Math.sin(px/37+i)*6; x.lineTo(px,py); } x.lineTo(W,H); x.fill(); }); }},
 {id:'zhibek', name:'Жібек', c:{bg:'#f1ddd7',ink:'#4a2c2a',acc:'#a8665a',muted:'#7a5550'}, fd:'"Cormorant Garamond"', fdw:500, fds:'italic', names:'stack', nameSize:124, fb:'Lora', greetStyle:'italic', greetW:400,
  area:H=>[H*0.2,H-160], rule:c=>ruleDiamond(c.acc),
  bg(x,W,H,c){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); const L=110,R=W-110,T=H*0.06+ (W-220)/2, B=H-90, cx=W/2, rr=(R-L)/2;
    const arch=(inset)=>{ x.beginPath(); x.moveTo(L+inset,B-inset); x.lineTo(L+inset,T); x.arc(cx,T,rr-inset,Math.PI,0); x.lineTo(R-inset,B-inset); x.closePath(); };
    x.fillStyle='#fbf2ee'; arch(0); x.fill(); x.strokeStyle=c.acc; x.lineWidth=2.5; arch(18); x.stroke(); x.globalAlpha=.5; x.lineWidth=1.2; arch(30); x.stroke(); x.globalAlpha=1; }},
 {id:'altyn', name:'Алтын', c:{bg:'#0e0e10',ink:'#f1e6c8',acc:'#c9a45c'}, fd:'Forum', fdw:400, upper:true, nameLs:6, names:'stack', nameSize:112, fb:'Montserrat', greetUpper:true, greetLs:6, greetSize:24,
  area:H=>[H*0.24,H-H*0.22], rule:c=>ruleDiamond(c.acc),
  bg(x,W,H,c){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); x.strokeStyle=c.acc;
    const fan=(cy,dir)=>{ x.save(); x.globalAlpha=.85; x.lineWidth=2; for(let i=0;i<=18;i++){ const a=Math.PI*(i/18); x.beginPath(); x.moveTo(W/2,cy); x.lineTo(W/2-Math.cos(a)*230,cy+dir*Math.sin(a)*230); x.stroke(); }
      [90,160,230].forEach(r=>{ x.beginPath(); x.arc(W/2,cy,r,dir>0?0:Math.PI,dir>0?Math.PI:Math.PI*2); x.stroke(); }); x.restore(); };
    fan(46,1); fan(H-46,-1);
    x.lineWidth=3; x.strokeRect(46,46,W-92,H-92); x.lineWidth=1.2; x.strokeRect(62,62,W-124,H-124);
    [[46,46,1,1],[W-46,46,-1,1],[46,H-46,1,-1],[W-46,H-46,-1,-1]].forEach(([px,py,sx,sy])=>{ x.lineWidth=2; x.beginPath(); x.moveTo(px+sx*40,py); x.lineTo(px+sx*40,py+sy*40); x.lineTo(px,py+sy*40); x.stroke(); }); }},
 {id:'aspan', name:'Көк аспан', c:{bg:'#147ea3',ink:'#ffffff',acc:'#f6c544'}, fd:'Unbounded', fdw:700, nameSize:80, fb:'"Golos Text"', whenSize:40,
  area:H=>[180,H-180], rule:c=>ruleHorn(c.acc),
  bg(x,W,H,c){ const g=x.createLinearGradient(0,0,0,H); g.addColorStop(0,'#1590b8'); g.addColorStop(1,'#0e6488'); x.fillStyle=g; x.fillRect(0,0,W,H);
    oyuBand(x,W,0,96,c.acc,'#11779c'); x.save(); x.translate(0,H); x.scale(1,-1); oyuBand(x,W,0,96,c.acc,'#11779c'); x.restore();
    x.save(); x.globalAlpha=.08; shanyrak(x,W/2,H/2,W*0.42,'#fff'); x.restore(); }},
 {id:'lav', name:'Лаванда', c:{bg:'#efe9f5',ink:'#3a2f52',acc:'#7b66a8',muted:'#655a7c'}, fd:'"Cormorant Garamond"', fdw:600, fds:'italic', names:'stack', nameSize:128, fb:'Lora', greetStyle:'italic', greetW:400,
  area:H=>[H*0.1,H-H*0.2], rule:c=>ruleLine(c.acc,80),
  bg(x,W,H,c,rnd){ x.fillStyle=c.bg; x.fillRect(0,0,W,H); frame(x,W,H,40,c.acc,1.5,.5,30);
    for(let i=0;i<7;i++) sprig(x,80+i*16,H-40,200+rnd()*120,-0.5+i*0.09,'#7f9a6d','#8e78bf',rnd);
    for(let i=0;i<7;i++) sprig(x,W-80-i*16,H-40,200+rnd()*120,0.5-i*0.09,'#7f9a6d','#a492d0',rnd); }}
];
const designOf = id => DESIGNS.find(d=>d.id===id) || DESIGNS[0];

/* --- текст --- */
function blocksFor(d,t){ const c=d.c, B=[], ns=d.nameSize||100;
  B.push({text:t.greet,font:d.fb,weight:d.greetW||600,style:d.greetStyle,size:d.greetSize||32,color:c.acc,ls:d.greetLs||0.5,upper:d.greetUpper});
  B.push({gap:26});
  const nm={font:d.fd,weight:d.fdw,style:d.fds,color:c.ink,upper:d.upper,ls:d.nameLs};
  if(d.names==='stack'){ B.push({...nm,text:t.groom,size:ns,lh:1.02}); B.push({...nm,text:'&',size:ns*0.5,color:c.acc,lh:1.15,upper:false,ls:0}); B.push({...nm,text:t.bride,size:ns,lh:1.02}); }
  else B.push({...nm,text:`${t.groom} & ${t.bride}`,size:ns,lh:1.12});
  B.push({gap:30},{rule:d.rule(c),h:30},{gap:30});
  if(d.bigDate){ B.push({text:t.dateNum,font:d.fd,weight:d.fdw,size:96,color:c.ink,ls:4,lh:1.1},{gap:10},{text:t.timeLine,font:d.whenFont||d.fb,weight:600,size:30,color:c.ink,upper:true,ls:4},{gap:30}); }
  B.push({text:t.txt,font:d.fb,size:d.bodySize||31,color:c.ink,lh:1.45});
  B.push({gap:30});
  if(!d.bigDate) B.push({text:t.when,font:d.whenFont||d.fd,weight:d.whenW||d.fdw,style:d.whenFont?'':d.fds,size:d.whenSize||46,color:c.acc,lh:1.2,upper:d.upper,ls:d.upper?2:0},{gap:14});
  B.push({text:t.where,font:d.fb,size:29,color:c.ink,lh:1.35});
  B.push({gap:28},{text:t.hosts,font:d.fb,size:25,color:c.muted||c.ink,lh:1.3,style:d.greetStyle});
  return B; }
function layout(x,B,maxW,s){ return B.map(b=>{ if(b.gap) return {h:b.gap*s}; if(b.rule) return {rule:b.rule,h:b.h*s};
  const size=b.size*s, font=`${b.style||''} ${b.weight||400} ${size}px ${b.font}, "Golos Text", sans-serif`; x.font=font; setLS(x,(b.ls||0)*s);
  const lines=[]; (b.upper?b.text.toUpperCase():b.text).split('\n').forEach(par=>{ let line=''; par.split(' ').forEach(w=>{ const tt=line?line+' '+w:w; if(x.measureText(tt).width>maxW&&line){ lines.push(line); line=w; } else line=tt; }); lines.push(line); });
  const lh=size*(b.lh||1.3); return {b,font,size,lines,lh,h:lines.length*lh}; }); }
function drawInvite(x,W,H,d,t){ const rnd=mulberry(7); x.save(); x.textAlign='left'; d.bg(x,W,H,d.c,rnd); x.restore();
  const [top,bot]=d.area(H), maxW=W-2*(d.pad||150); let s=H>1500?1.3:1, L;
  for(;s>0.45;s-=0.03){ L=layout(x,blocksFor(d,t),maxW,s); if(L.reduce((a,l)=>a+l.h,0)<=bot-top) break; }
  let y=top+(bot-top-L.reduce((a,l)=>a+l.h,0))/2; x.textAlign='center'; x.textBaseline='alphabetic';
  L.forEach(l=>{ if(l.rule){ l.rule(x,W/2,y+l.h/2); } else if(l.lines){ x.font=l.font; x.fillStyle=l.b.color; setLS(x,(l.b.ls||0)*s); l.lines.forEach((ln,i)=>x.fillText(ln,W/2,y+i*l.lh+l.lh*0.76)); } y+=l.h; });
  setLS(x,0); }

/* --- текст --- */
const BACK=/[аоұыя]/i, FRONT=/[әөүіеэ]/i;
function genitive(w){ // қазақ тілі: ілік септік
  w=w.trim(); if(!w) return w;
  const vow=[...w.toLowerCase()].reverse().find(c=>/[аоұыяәөүіеэиуюё]/.test(c))||'а';
  const front = FRONT.test(vow) || /[иі]/.test(vow) || /ь$/.test(w);
  let last=w.slice(-1).toLowerCase(); if(last==='ь') last=w.slice(-2,-1).toLowerCase(); let c;
  if(/[аәеоөұүыіэяюиу]|[мнң]/.test(last) && !/[лрйзж]/.test(last)) c='н'; else if(/[лрйзж]/.test(last)) c='д'; else c='т';
  if(/[уи]/.test(last)) c='д';
  return w + c + (front?'ің':'ың');
}
function conj(w){ const l=(w||'').trim().slice(-1).toLowerCase(); return /[аәеиоөуұүыіэюялмнңрй]/.test(l)?'мен':/[жз]/.test(l)?'бен':'пен'; }
const KKM=['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'];
const RUM=['январь','февраль','март','апрель','май','июнь','июль','август','сентябрь','октябрь','ноябрь','декабрь'], RUG=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
function when(w,lang){ const [y,m,d]=w.date.split('-').map(Number);
  if(lang==='kk') return w.approx?`${y} жылғы ${KKM[m-1]}, күні нақтыланады`:`${y} жылғы ${d} ${KKM[m-1]}, сағат ${w.time}`;
  return w.approx?`${RUM[m-1]} ${y}, дата уточняется`:`${d} ${RUG[m-1]} ${y}, в ${w.time}`; }
function one(w,name,lang){ const both=w.format==='single', kk=lang==='kk';
  return kk?{greet:name?`Құрметті ${name}!`:'Құрметті қонақтар!', txt:`Сіздерді ${both?'балаларымыз':'ұлымыз'} ${w.groom} ${conj(w.groom)} ${both?'':'келініміз '}${genitive(w.bride)} үйлену тойына арналған салтанатты ақ дастарханымыздың қадірлі қонағы болуға шақырамыз!`, hosts:w.hosts?`Той иелері: ${w.hosts}`:'', timeLine:`сағат ${w.time}`}
    :{greet:name?`${name}!`:'Дорогие гости!', txt:`Приглашаем вас разделить с нами радость и стать почётными гостями на свадебном тое наших детей ${w.groom} и ${w.bride}.`, hosts:w.hosts?`С уважением, ${w.hosts}`:'', timeLine:`начало в ${w.time}`}; }
export function texts(w,name=''){ const L=w.lang==='ru'?'ru':'kk', t=one(w,name,L), [y,m,d]=w.date.split('-');
  const r={...t, when:when(w,L), where:[w.venue,w.address].filter(Boolean).join('\n'), groom:w.groom, bride:w.bride, dateNum:w.approx?`${m} · ${y}`:`${d} · ${m} · ${y}`};
  if(w.lang==='both'){ const q=one(w,name,'ru'); if(!name) r.greet='Құрметті қонақтар! · Дорогие гости!'; r.txt+='\n'+q.txt; r.when+='\n'+when(w,'ru'); r.timeLine=`сағат ${w.time} · начало в ${w.time}`; }
  return r; }
export const mapUrl = w => w.map || (w.venue||w.address ? `https://2gis.kz/almaty/search/${encodeURIComponent([w.venue,w.address].filter(Boolean).join(', '))}` : '');
export function message(w,name,link){ const t=texts({...w,lang:w.lang==='both'?'kk':w.lang},name), r=w.lang==='both'?texts({...w,lang:'ru'},name):null;
  return [`*${t.greet}*`,t.txt,r&&r.txt,'',t.when,r&&r.when,w.venue,'',`${w.lang==='ru'?'Приглашение и ответ':w.lang==='kk'?'Шақыру және жауап':'Шақыру және жауап / приглашение и ответ'}: ${link}`].filter(x=>x!=null&&x!==false).join('\n').replace(/\n{3,}/g,'\n\n').trim(); }
export const list = DESIGNS.map(({id,name})=>({id,name}));
export async function render(w,name='',scale=1,story=false){ await loadFonts(); const W=1080,H=story?1920:1350,c=document.createElement('canvas'); c.width=Math.round(W*scale); c.height=Math.round(H*scale);
  const x=c.getContext('2d'); x.scale(scale,scale); drawInvite(x,W,H,designOf(w.style),texts(w,name)); return c; }
