import * as T from 'three';
import {ren,scene,cam,post,air,calm,coarse,draw as paint,pace,env} from './gfx.js';
import {human} from './char.js';
import {files,pbr,PB,has,model,facades} from './assets.js';
const $=i=>document.getElementById(i),{sin,cos,PI,abs,min,max,hypot,random:rnd,floor,atan2}=Math;
const clamp=(v,a,b)=>max(a,min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,V=(x,y,z)=>new T.Vector3(x,y,z);
const angd=(a,b)=>{let d=(b-a)%(2*PI);if(d>PI)d-=2*PI;if(d<-PI)d+=2*PI;return d};

// ───────── Textures procédurales
const HL=new Float32Array(65536);{let s=7;for(let i=0;i<65536;i++){s=(s*16807)%2147483647;HL[i]=s/2147483647}}
const ha=(x,y,z)=>HL[(x*73+y*7919+z*3571&65535)>>>0];
const sm=t=>t*t*(3-2*t);
function vn(x,y,p,z){const X=floor(x),Y=floor(y),f=sm(x-X),g=sm(y-Y),m=a=>((a%p)+p)%p,a=m(X),b=m(X+1),c=m(Y),d=m(Y+1);return lerp(lerp(ha(a,c,z),ha(b,c,z),f),lerp(ha(a,d,z),ha(b,d,z),f),g)}
function fbm(u,v,p,z=0,o=4){let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vn(u*p,v*p,p,z+i*13);n+=a;a*=.5;p*=2}return s/n}
const TX={};
function mk(name,N,fn){const c=document.createElement('canvas'),b=document.createElement('canvas');c.width=c.height=b.width=b.height=N;const g=c.getContext('2d'),h=b.getContext('2d'),I=g.createImageData(N,N),J=h.createImageData(N,N);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,o=fn(x/N,y/N,x,y);I.data[i]=o[0];I.data[i+1]=o[1];I.data[i+2]=o[2];I.data[i+3]=255;const e=o[3]??o[1];J.data[i]=J.data[i+1]=J.data[i+2]=e;J.data[i+3]=255}
g.putImageData(I,0,0);h.putImageData(J,0,0);const nd=h.createImageData(N,N),at=(x,y)=>J.data[(((y+N)%N)*N+(x+N)%N)*4];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,dx=(at(x-1,y)-at(x+1,y))/60,dy=(at(x,y+1)-at(x,y-1))/60,l=hypot(dx,dy,1);nd.data[i]=(dx/l*.5+.5)*255;nd.data[i+1]=(dy/l*.5+.5)*255;nd.data[i+2]=(1/l*.5+.5)*255;nd.data[i+3]=255}h.putImageData(nd,0,0);TX[name]={c,g,m:tx(c,1),b:tx(b,0)}}
function tx(c,srgb){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const mix3=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
const sh=(c,k,h)=>[c[0]*k,c[1]*k,c[2]*k,h];
const crack=(u,v,p,z)=>{const n=abs(fbm(u,v,p,z,4)-.5);return n<.012?1-n/.012:0};
function textures(){
mk('platre',256,(u,v)=>{const n=fbm(u,v,3,61),d=max(0,fbm(u,v,2,66)-.5)*2.4;return sh(mix3([150,148,138],[80,68,46],clamp(d,0,1)),.75+n*.35,n*200)});
mk('beton',256,(u,v)=>{const n=fbm(u,v,4,91),c=crack(u,v,2,95),d=max(0,fbm(u,v,2,97)-.5)*1.6;return sh([118,118,112],.65+n*.5-c*.35-d*.5,n*210-c*120)});
mk('chair',512,(u,v)=>{const a=fbm(u,v,5,121,4),w=abs(fbm(u,v,6,125,4)-.5)*2,ve=w<.07?1:0,n=fbm(u,v,2,128);let c=mix3([128,52,42],[52,14,16],clamp(a*1.5-.2,0,1));c=mix3(c,[40,6,18],ve*.7);c=mix3(c,[134,108,78],clamp((n-.6)*4,0,1));return [...sh(c,.6+w*.8),70+w*180]});
mk('tissu',256,(u,v,x,y)=>{const n=fbm(u,v,4,151),t=((x+y)%4<2?1:.85);return sh([150,150,150],(t*.3+.7)*(.65+n*.5),n*160)});
mk('eau',256,(u,v)=>{const n=fbm(u,v,4,171,4);return [20+n*10,30+n*10,32+n*10,n*255]});
}
function label(txt,w,h,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle=o.bg||'#39413c';g.fillRect(0,0,w,h);g.fillStyle=o.fg||'#c9c3a6';g.textAlign='center';g.textBaseline='middle';const L=txt.split('\n');L.forEach((l,i)=>{g.font=(o.f||h*.5/L.length)+'px '+(o.font||'Georgia');g.fillText(l,w/2,h*(i+.5)/L.length)});g.globalAlpha=.4;g.globalCompositeOperation='multiply';g.drawImage(TX.beton.c,0,0,w,h);return new T.MeshStandardMaterial({map:tx(c,1),roughness:.9})}
const MC={};
function M(n,color=0xffffff,shin=8,o={}){const k=n+color+shin+JSON.stringify(o);if(MC[k])return MC[k];if(PB[n])return MC[k]=pbr(n,color,{...o,wet:shin>=60?.45:shin>=40?.7:1});
const t=TX[n],m=new T.MeshStandardMaterial({map:t.m,normalMap:t.b,color,roughness:shin>=60?.4:shin>=40?.55:shin>=15?.7:.95,side:o.ds?T.DoubleSide:T.FrontSide});m.normalScale.setScalar((o.bump??2)*.28);m.userData.s=o.s||t.s||2;return MC[k]=m}
const flat=(c,o={})=>MC['f'+c+JSON.stringify(o)]??=(o.basic?new T.MeshBasicMaterial({color:c,fog:o.fog??true}):new T.MeshStandardMaterial({color:c,roughness:o.sh>=100?.08:o.sh>=60?.3:o.sh>=25?.55:.85,metalness:o.me||0}));

// ───────── Monde
let W;const world=new T.Group();scene.add(world);
const hemi=new T.HemisphereLight(0xffffff,0x444444,1);scene.add(hemi);
const spot=new T.SpotLight(0xffecd2,0,26,.5,.8,1.25);spot.castShadow=true;spot.shadow.mapSize.set(coarse?1024:2048,coarse?1024:2048);spot.shadow.radius=3;spot.shadow.camera.near=.25;spot.shadow.bias=-.0012;spot.shadow.normalBias=.025;scene.add(spot,spot.target);
const bounce=new T.PointLight(0xffe2c0,0,9,1.5);scene.add(bounce);
const pts=[0,1,2,3].map(()=>{const p=new T.PointLight(0xffffff,0,12,1.6);scene.add(p);return p});
const add=(m,x,y,z,p=world)=>{m.position.set(x,y,z);p.add(m);return m};
function uvb(g,w,h,d,s){const a=g.attributes.uv,D=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let i=0;i<24;i++){const q=D[i>>2];a.setXY(i,a.getX(i)*q[0]/s,a.getY(i)*q[1]/s)}return g}
// Objet réaliste posé dans la zone
function prop(n,x,y,z,ry=0,o={}){const g=model(n,o);add(g,x,y,z,o.p||world);g.rotation.y=ry;return g}
const col=(x0,x1,z0,z1,h=3)=>{const c={x0,x1,z0,z1,h};W.cols.push(c);return c};
// Boîte posée au sol : x,z au centre, y à la base
function box(x,y,z,w,h,d,mat,o={}){const g=new T.BoxGeometry(w,h,d);if(mat.userData?.s)uvb(g,w,h,d,mat.userData.s);const m=new T.Mesh(g,mat);m.castShadow=o.cast??true;m.receiveShadow=true;add(m,x,y+h/2,z,o.p||world);if(o.ry)m.rotation.y=o.ry;if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;if(o.solid)col(x-w/2,x+w/2,z-d/2,z+d/2,y+h);return m}
function cyl(x,y,z,r0,r1,h,mat,o={}){const m=new T.Mesh(new T.CylinderGeometry(r0,r1,h,o.n||10),mat);m.castShadow=true;m.receiveShadow=true;add(m,x,y+h/2,z,o.p||world);if(o.rx)m.rotation.x=o.rx;if(o.rz)m.rotation.z=o.rz;if(o.solid)col(x-r1,x+r1,z-r1,z+r1,h);return m}
function plane(x,y,z,w,h,mat,ry=0,rx=0){const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);m.receiveShadow=true;add(m,x,y,z);m.rotation.set(rx,ry,0,'YXZ');return m}
function room(id,name,x0,x1,z0,z1,o={}){const r={id,name,x0,x1,z0,z1,...o};W.rooms.push(r);return r}
function buildRoom(r,wall,floor,ceil,H=2.7){const w=r.x1-r.x0,d=r.z1-r.z0,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;box(cx,-.1,cz,w+.2,.1,d+.2,floor,{cast:false});if(ceil)box(cx,H,cz,w+.2,.1,d+.2,ceil,{cast:false});
for(const [ax,p,a,b] of [['z',r.z0-.05,r.x0-.1,r.x1+.1],['z',r.z1+.05,r.x0-.1,r.x1+.1],['x',r.x0-.05,r.z0-.1,r.z1+.1],['x',r.x1+.05,r.z0-.1,r.z1+.1]]){
const ds=W.doors.filter(q=>q.ax===ax&&abs((ax==='z'?q.z:q.x)-p)<.12&&(ax==='z'?q.x:q.z)>a&&(ax==='z'?q.x:q.z)<b).map(q=>ax==='z'?q.x:q.z).sort((m,n)=>m-n);
const seg=(s,e,y,h)=>{if(e-s<.02)return;const c=(s+e)/2;if(ax==='z')box(c,y,p,e-s,h,.1,wall,{cast:false,solid:!y});else box(p,y,c,.1,h,e-s,wall,{cast:false,solid:!y})};
let s=a;for(const q of ds){seg(s,q-.55,0,H);seg(q-.55,q+.55,2.12,H-2.12);s=q+.55}seg(s,b,0,H)}}
function door(id,ax,x,z,a,b,o={}){const d={id,ax,x,z,a,b,open:o.gap||S.flags['open_'+id]||false,...o};W.doors.push(d);return d}
function buildDoor(d,mat,frame){if(d.gap)return;const g=new T.Group();add(g,d.x,0,d.z);if(d.ax==='x')g.rotation.y=PI/2;
for(const s of [-1,1])box(s*.54,0,0,.08,2.14,.26,frame,{p:g});box(0,2.08,0,1.14,.08,.26,frame,{p:g});
const piv=new T.Group();add(piv,-.5,0,0,g);const l=box(.5,.01,0,1,2.07,.06,mat,{p:piv});
for(const y of [.3,1.15])for(const s of [-1,1])box(.5,y,s*.035,.66,.62,.015,frame,{p:piv,cast:false});
for(const s of [-1,1]){const k=new T.Mesh(new T.SphereGeometry(.035,8,6),flat(0x8a7a4a,{sh:60}));add(k,.9,1.02,s*.075,piv)}
if(d.num){const m=label(d.num,64,48,{bg:'#2b2a26',f:32});for(const s of [1,-1]){const p=new T.Mesh(new T.PlaneGeometry(.2,.14),m);add(p,.5,1.86,s*.045,piv);if(s<0)p.rotation.y=PI}}
d.piv=piv;d.t=d.open?1:0;piv.rotation.y=d.t*-1.75;if(!d.open)d.col=d.ax==='z'?col(d.x-.5,d.x+.5,d.z-.1,d.z+.1):col(d.x-.1,d.x+.1,d.z-.5,d.z+.5);
W.upd.push(dt=>{if(d.open&&d.t<1){d.t=min(1,d.t+dt*1.6);piv.rotation.y=-1.75*sm(d.t)}});
if(!d.open){d.it=inter(d.x,1.05,d.z,()=>d.lab||'Ouvrir',async()=>{if(d.act){if(await d.act(d))openDoor(d)}else openDoor(d)},{r:1.35,when:()=>!d.open})}}
function openDoor(d){if(d.open)return;d.open=true;S.flags['open_'+d.id]=1;W.cols=W.cols.filter(c=>c!==d.col);snd.door(d.x,d.z)}
function inter(x,y,z,lab,act,o={}){const i={x,y,z,lab,act,r:1.5,...o};W.inter.push(i);return i}
const glT=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const g=c.getContext('2d'),q=g.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(.25,'#fff6');q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(0,0,32,32);return new T.CanvasTexture(c)})();
const glM=new T.SpriteMaterial({map:glT,color:0xd8e0d0,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
function pickup(id,x,y,z,mesh,lab,fn){if(S.flags['got_'+id])return;add(mesh,x,y,z);const s=new T.Sprite(glM);add(s,x,y+.08,z);const p=rnd()*6;W.upd.push(()=>s.scale.setScalar(.12+.1*max(0,sin(W.t*2+p))));
const it=inter(x,y,z,()=>lab,async()=>{S.flags['got_'+id]=1;world.remove(mesh,s);it.off=true;snd.pick();await fn()});return it}
const roomAt=p=>W.rooms.find(r=>p.x>r.x0-.12&&p.x<r.x1+.12&&p.z>r.z0-.12&&p.z<r.z1+.12);
function nav(f,t,force){const a=roomAt(f),b=roomAt(t);if(!a||!b||a===b)return t;const q=[[a.id,null]],seen={[a.id]:1};while(q.length){const [r,d0]=q.shift();if(r===b.id){const d=d0,s=d.a===a.id?1:-1,X=d.ax==='x',side=X?abs(f.z-d.z):abs(f.x-d.x),k=side<.22?.75*s:-.7*s;return X?{x:d.x+k,z:d.z}:{x:d.x,z:d.z+k}}
for(const d of W.doors)if(d.open||(force&&!d.never)){const n=d.a===r?d.b:d.b===r?d.a:null;if(n&&!seen[n]){seen[n]=1;q.push([n,d0||d])}}}return null}
function collide(p,r){for(let k=0;k<2;k++)for(const c of W.cols){const x=clamp(p.x,c.x0,c.x1),z=clamp(p.z,c.z0,c.z1),dx=p.x-x,dz=p.z-z,d=dx*dx+dz*dz;if(d<r*r){if(d>1e-8){const l=Math.sqrt(d);p.x=x+dx/l*r;p.z=z+dz/l*r}else{const e=[p.x-c.x0,c.x1-p.x,p.z-c.z0,c.z1-p.z],i=e.indexOf(min(...e));if(i===0)p.x=c.x0-r;if(i===1)p.x=c.x1+r;if(i===2)p.z=c.z0-r;if(i===3)p.z=c.z1+r}}}}
function ray(ax,az,bx,bz,h,pad=0){let t=1;const dx=bx-ax,dz=bz-az;for(const c of W.cols){if(c.h<h)continue;let a=0,b=1;for(const [o,d,l,u] of [[ax,dx,c.x0-pad,c.x1+pad],[az,dz,c.z0-pad,c.z1+pad]]){if(abs(d)<1e-7){if(o<l||o>u){a=2;break}}else{let p=(l-o)/d,q=(u-o)/d;if(p>q)[p,q]=[q,p];a=max(a,p);b=min(b,q)}}if(a<=b&&a<t)t=a}return t}
const los=(a,b)=>ray(a.x,a.z,b.x,b.z,1.6)>=1;
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z);

// ───────── Son synthétisé
const snd={ok:false,init(){if(this.ok){this.c.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.c=new C();this.ok=true;const o=this.out=c.createGain();o.gain.value=set.vol/100;const k=c.createDynamicsCompressor();o.connect(k).connect(c.destination);
const L=c.sampleRate*2,b=this.nb=c.createBuffer(1,L,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<L;i++)d[i]=rnd()*2-1;
const ir=c.createBuffer(2,c.sampleRate*3,c.sampleRate);for(let q=0;q<2;q++){const e=ir.getChannelData(q);for(let i=0;i<e.length;i++)e[i]=(rnd()*2-1)*(1-i/e.length)**3}const cv=this.rev=c.createConvolver();cv.buffer=ir;const rg=c.createGain();rg.gain.value=.5;cv.connect(rg).connect(o);
const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;const F=c.createBiquadFilter();F.type=type;F.frequency.value=f;F.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(F).connect(g).connect(o);s.start();return{g:g.gain,f:F.frequency}};
this.wind=loop('bandpass',300,.8);this.rad=loop('bandpass',2300,1.4);this.rum=loop('lowpass',90,1);this.drip=0;
this.rt=c.createOscillator();this.rt.type='sawtooth';this.rt.frequency.value=900;const rg2=c.createGain();rg2.gain.value=0;this.rtg=rg2.gain;const rf=c.createBiquadFilter();rf.type='bandpass';rf.frequency.value=1800;this.rt.connect(rf).connect(rg2).connect(o);this.rt.start();
this.dr=[0,1,2].map(i=>{const s=c.createOscillator();s.type=i?'sawtooth':'sine';s.frequency.value=[43,43.4,64.8][i];const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=140;const g=c.createGain();g.gain.value=0;s.connect(f).connect(g).connect(o);s.start();return g.gain});this.nm=c.currentTime+2;this.nc=c.currentTime+5},
at(x,z){if(x==null)return[1,0];const dx=x-P.x,dz=z-P.z,d=hypot(dx,dz);return[1/(1+d*d*.03),d<.3?0:clamp((dx*-cos(cam$.yaw)+dz*sin(cam$.yaw))/max(d,1),-1,1)*.7]},
n(f,q,g,d,o={}){if(!this.ok)return;const c=this.c,t=c.currentTime+(o.w||0),[v,p]=this.at(o.x,o.z),s=c.createBufferSource();s.buffer=this.nb;const F=c.createBiquadFilter();F.type=o.type||'bandpass';F.frequency.setValueAtTime(f,t);if(o.to)F.frequency.exponentialRampToValueAtTime(o.to,t+d);F.Q.value=q;const G=c.createGain();G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g*v,t+(o.a||.004));G.gain.exponentialRampToValueAtTime(1e-4,t+d);const pn=c.createStereoPanner();pn.pan.value=p;s.connect(F).connect(G).connect(pn);pn.connect(this.out);if(o.rv!==0)pn.connect(this.rev);s.start(t,rnd()*1.5);s.stop(t+d+.05)},
o(f,g,d,o={}){if(!this.ok)return;const c=this.c,t=c.currentTime+(o.w||0),[v,p]=this.at(o.x,o.z),s=c.createOscillator();s.type=o.type||'sine';s.frequency.setValueAtTime(f,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d*(o.tt||1));const F=c.createBiquadFilter();F.type='lowpass';F.frequency.value=o.lp||6000;const G=c.createGain();G.gain.setValueAtTime(0,t);G.gain.linearRampToValueAtTime(g*v,t+(o.a||.005));G.gain.exponentialRampToValueAtTime(1e-4,t+d);const pn=c.createStereoPanner();pn.pan.value=p;s.connect(F).connect(G).connect(pn);pn.connect(this.out);pn.connect(this.rev);s.start(t);s.stop(t+d+.05)},
step(s,run,x,z){const g=run?.17:.09;if(s==='eau'){this.n(700,1,g*1.4,.22,{x,z,to:300});return}if(s==='grille'){this.n(1800,5,g*.8,.12,{x,z});this.o(210+rnd()*40,g*.5,.16,{x,z,type:'triangle'});return}this.n(s==='bois'?260:900,1.2,g*(s==='bois'?1.8:.8),.09,{x,z,rv:s==='bois'?1:0})},
door(x,z){this.o(120,.12,.7,{x,z,type:'sawtooth',to:210,lp:900,a:.1});this.n(500,2,.25,.12,{x,z});this.n(180,1,.4,.2,{x,z,w:.6})},lock(){this.n(1500,6,.2,.06);this.n(1300,6,.2,.06,{w:.12});this.n(300,2,.25,.1,{w:.12})},
pick(){this.n(1200,2,.12,.08);this.o(330,.05,.5,{w:.05})},swing(){this.n(500,1,.16,.22,{to:1500,a:.08})},hit(x,z){this.n(260,1,.7,.18,{x,z,type:'lowpass'});this.o(90,.5,.15,{x,z,to:45});this.n(1500,1,.15,.12,{x,z})},clang(x,z){for(const f of [310,523,871,1333])this.o(f*(.9+rnd()*.2),.07,1.4,{x,z,type:'triangle'});this.n(2000,2,.2,.06,{x,z})},
gun(){this.n(1200,.5,1,.28,{type:'lowpass',to:200});this.o(150,.7,.18,{to:40});this.n(3000,1,.25,.8)},click(){this.n(2500,5,.2,.04)},reload(){this.click();this.n(1800,5,.25,.05,{w:.35});this.n(1200,5,.3,.06,{w:.7})},
hurt(){this.n(320,1,.7,.2,{type:'lowpass'});this.o(170,.25,.35,{type:'sawtooth',to:95,lp:700})},gurgle(x,z){const f=70+rnd()*30;for(let i=0;i<6;i++)this.o(f+rnd()*50,.18,.16,{x,z,w:i*.11+rnd()*.05,type:'sawtooth',to:f*.8,lp:500});this.n(500,2,.15,.7,{x,z,a:.2})},
scream(x,z){for(const f of [900,1210,1530])this.o(f,.16,1.9,{x,z,type:'sawtooth',to:f*1.35,a:.3,lp:4000});this.n(2600,3,.35,1.9,{x,z,a:.3})},chain(x,z,g=.2){for(let i=0;i<4;i++)this.n(2600+rnd()*2500,9,g,.09,{x,z,w:i*.07+rnd()*.05});this.n(160,1,g*2,.5,{x,z,type:'lowpass',a:.1})},
siren(){this.o(210,.24,9,{type:'sawtooth',to:480,tt:.5,a:2.5,lp:1300});this.o(213,.2,9,{type:'triangle',to:488,tt:.5,a:2.5});this.n(200,1,.4,8,{a:3})},heart(){this.o(58,.55,.16,{to:38});this.o(52,.4,.18,{to:34,w:.2})},
voice(n,low){if(!this.ok)return;let w=.3;this.n(1700,.7,.05,n*.2+.8,{a:.1,rv:0});for(let i=0;i<n;i++){const f=(low?98:205)*(1+.16*sin(i*.9)+rnd()*.07);for(const m of [1,2.02,3.1])this.o(f*m,.05/m,.17+rnd()*.07,{w,type:'sawtooth',to:f*m*(.88+rnd()*.2),lp:900+rnd()*1400,a:.03});w+=.15+rnd()*.07+(i%6===5?.3:0)}},
note(m,g=.05,w=0,d=4.5){const f=440*2**((m-69)/12);this.o(f,g,d,{w,a:.02});this.o(f*2.003,g*.25,d*.5,{w});this.o(f*.999,g*.5,d,{w,type:'triangle',lp:700,a:.03})},
tick(){if(!this.ok||!W)return;const c=this.c,t=c.currentTime,a=W.snd||{},to=(p,v,k=.4)=>p.setTargetAtTime(v,t,k);this.out.gain.setTargetAtTime(set.vol/100,t,.1);to(this.wind.g,a.wind||0);to(this.wind.f,260+180*sin(t*.23)+90*sin(t*.61));to(this.rum.g,a.rum||0);this.dr.forEach((d,i)=>to(d,(a.drone||0)*[1,.3,.22][i]));
const st=mode==='play'&&S.flags.got_radio?stat:0;to(this.rad.g,st*.17*(.6+rnd()*.7),.04);to(this.rtg,st>.35?(st-.3)*.05*rnd():0,.03);to(this.rt.frequency,500+rnd()*1200,.05);
if(a.mus&&t>this.nm){const pr=[[50,57,65,69],[46,58,62,65],[43,55,62,70],[45,57,60,64]][this.mi=((this.mi??-1)+1)%4];pr.forEach((m,i)=>this.note(m,.035,i*.42));if(rnd()<.7)this.note([77,74,81,76][this.mi]-(rnd()<.5?0:5),.03,2.3);this.nm=t+5.4+rnd()*1.5}
if(a.metal&&t>this.nc){const x=P.x+(rnd()-.5)*24,z=P.z+(rnd()-.5)*24;rnd()<.5?this.clang(x,z):this.o(60+rnd()*50,.35,3,{x,z,type:'sawtooth',to:40+rnd()*70,a:1,lp:350});this.nc=t+4+rnd()*8}
if(a.drip&&rnd()<.02)this.o(900+rnd()*900,.04,.12,{x:P.x+(rnd()-.5)*12,z:P.z+(rnd()-.5)*12,to:500})}};

// ───────── État
const set={vol:80,sen:100,lum:100};try{Object.assign(set,JSON.parse(localStorage.getItem('rem-set')||'{}'))}catch{}
const fresh=()=>({area:'rue',pos:null,flags:{},docs:[],items:{},hp:100,clip:0,ammo:0,weapon:'',stage:0,stats:{kills:0,tem:0,listen:0,lies:0,low:0,time:0}});
let S=fresh(),mode='title',stat=0,shake=0,hurtFx=0,busy=false,objT=0;
const P={x:0,z:0,yaw:PI,v:0,ph:0,inv:0,stun:0,atk:0,cool:0,lamp:true,aim:false,rel:0,rec:0,idle:0,dead:0};
const cam$={yaw:PI,pitch:-.05,look:0,d:2.5,cine:null};
const save=()=>{S.pos=[P.x,P.z,P.yaw];try{localStorage.setItem('rem-save',JSON.stringify(S))}catch{}saved=JSON.stringify(S)};let saved=null;

// ───────── Personnages
function lathe(p,mat,sz=.7,n=14){const g=new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),n);const m=new T.Mesh(g,mat);m.scale.z=sz;m.castShadow=true;return m}
function lump(g,a,f,s=0){const p=g.attributes.position,q=(x,y,z)=>{const X=floor(x),Y=floor(y),Z=floor(z),u=sm(x-X),v=sm(y-Y),w=sm(z-Z),h=(i,j,k)=>ha(X+i+500,Y+j+500,Z+k+500+s);return lerp(lerp(lerp(h(0,0,0),h(1,0,0),u),lerp(h(0,1,0),h(1,1,0),u),v),lerp(lerp(h(0,0,1),h(1,0,1),u),lerp(h(0,1,1),h(1,1,1),u),v),w)};for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),l=hypot(x,y,z)||1,k=1+(q(x*f,y*f,z*f)-.5)*a/l;p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g}
function ball(r,mat,x=0,y=0,z=0,p,sx=1,sy=1,sz=1,l=0,f=5){const g=new T.SphereGeometry(r,14,10);if(l)lump(g,l,f,(x*99|0)+7);const m=new T.Mesh(g,mat);m.castShadow=true;m.scale.set(sx,sy,sz);m.position.set(x,y,z);p&&p.add(m);return m}
function limb(p,mat,len,a,b){const m=new T.Mesh(new T.CylinderGeometry(a,b,len,9),mat);m.position.y=-len/2;m.castShadow=true;p.add(m);ball(a*1.02,mat,0,0,0,p);ball(b*1.02,mat,0,-len,0,p);return m}

function walk(r,ph,a,k=1){const s=sin(ph),c=cos(ph);r.hL.rotation.x=-s*a-a*.12;r.hR.rotation.x=s*a-a*.12;r.kL.rotation.x=max(0,c)*a*1.55*k+.05+a*.15;r.kR.rotation.x=max(0,-c)*a*1.55*k+.05+a*.15;r.fL.rotation.x=-(r.hL.rotation.x+r.kL.rotation.x)*.75+max(0,-s)*a*.5;r.fR.rotation.x=-(r.hR.rotation.x+r.kR.rotation.x)*.75+max(0,s)*a*.5;r.hips.position.y=r.hy-abs(s)*a*.09-.012;r.hips.rotation.y=-s*a*.16;r.hips.rotation.z=c*a*.05}
const grip=(r,s,k=1)=>{r['fing'+s].rotation.z=(s==='R'?1.35:-1.35)*k};
function adrien(){const r=human('adrien');r.bar=new T.Group();r.bar.position.set(.015,-.085,.035);r.wR.add(r.bar);const b=model('crowbar_01',{mid:1,fit:[0,.78,0],uni:1});b.position.y=.24;r.bar.add(b);r.bar.rotation.x=PI/2;
r.gun=new T.Group();r.gun.position.set(.01,-.1,.05);r.wR.add(r.gun);const g=model('service_pistol',{only:/_a$/,mid:1,fit:[.215,0,0],uni:1}),h=new T.Group();h.add(g);h.applyMatrix4(new T.Matrix4().makeBasis(V(0,-1,0),V(0,0,1),V(-1,0,0)));h.position.set(.012,-.035,.01);r.gun.add(h);
r.lp=new T.Mesh(new T.CylinderGeometry(.018,.023,.055,14),flat(0x15171a,{sh:60}));r.lp.rotation.x=PI/2;r.chest.add(r.lp);r.lp.position.set(.105,.12,.15);r.le=new T.Mesh(new T.CircleGeometry(.017,14),new T.MeshBasicMaterial({color:new T.Color(0xfff4d6).multiplyScalar(6)}));r.le.position.set(.105,.12,.179);r.chest.add(r.le);return r}
function noye(v=0){const r=human('noye');r.root.scale.set(1+(v%3)*.05,.96+(v%4)*.03,1+(v%3)*.05);r.jaw.rotation.x=.42;for(const s of 'RL')r['fing'+s].rotation.z=s==='R'?.6:-.6;return r}
function temoin(){const r=human('temoin');for(const s of 'RL')r['fing'+s].rotation.z=s==='R'?.2:-.2;return r}
function passeur(){const r=human('passeur'),c=M('tissu',0x1a1c18,15,{s:.7,bump:4,ds:1}),net=new T.MeshStandardMaterial({color:0x4a5444,wireframe:true,roughness:.6});
const lg=new T.LatheGeometry([[.60,-1.14],[.55,-.8],[.46,-.45],[.36,-.05],[.33,.2],[.40,.5],[.42,.62],[.30,.74],[.17,.80]].map(q=>new T.Vector2(...q)),72,0,PI*2);{const p=lg.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i),a=atan2(p.getX(i),p.getZ(i)),k=1+(sin(a*9+y*2)*.05+sin(a*17+3)*.03)*clamp((.7-y)/1.2,0,1);p.setX(i,p.getX(i)*k);p.setZ(i,p.getZ(i)*k*.78)}lg.computeVertexNormals()}const cl=new T.Mesh(lg,c);cl.castShadow=cl.receiveShadow=true;r.spine.add(cl);
const hd=new T.Mesh(lump(new T.SphereGeometry(.2,26,20),.06,8,3),c);hd.scale.set(1,1.45,1.12);hd.position.set(0,.09,.0);hd.castShadow=true;r.head.add(hd);ball(.14,new T.MeshBasicMaterial({color:0}),0,.08,.115,r.head,.9,1.35,.7);const n=new T.Mesh(new T.SphereGeometry(.27,22,20),net);n.scale.set(1,1.65,1.05);n.position.y=.0;r.head.add(n);
for(const s of 'RL')grip(r,s,.9);const o=new T.Group();o.position.set(0,-.12,.03);r.wR.add(o);cyl(0,-.7,0,.028,.028,2.2,M('bois',0x8d8070,10),{p:o,n:10});box(0,1.4,0,.26,.75,.035,M('bois',0x7d7060,10),{p:o});o.rotation.x=1.5;r.oar=o;return r}
function barque(x,z){const g=new T.Group(),m=M('planche',0x9e9a90,45,{ds:1,s:1}),h=new T.Mesh(lump(new T.SphereGeometry(.6,32,20,0,PI*2,PI/2,PI/2),.05,5),m);h.scale.set(1,.85,2.4);h.position.y=.52;h.castShadow=true;h.receiveShadow=true;h.geometry.attributes.uv.array.forEach((v,i,a)=>a[i]=v*(i%2?1.2:3));g.add(h);for(const q of [-.6,.35])box(0,.36,q,.95,.05,.22,m,{p:g});add(g,x,0,z);return g}

// ───────── Ennemis
class Foe{constructor(id,type,x,z,o={}){Object.assign(this,{id,type,x,z,yaw:rnd()*6,ph:rnd()*6,hp:{noye:4,temoin:2.5,pass:20}[type],st:'idle',tm:0,cd:0,rise:0,spd:0,hx:x,hz:z,fl:0,...o});this.r=type==='pass'?passeur():type==='temoin'?temoin():noye(id.length+x*3|0);this.g=this.r.root;world.add(this.g);this.rad=type==='pass'?.32:.28;W.foes.push(this);
if(type==='pass'){this.boat=barque(x,z+2);this.links=[...Array(9)].map(()=>{const m=new T.Mesh(new T.TorusGeometry(.05,.016,5,8),flat(0x4a3a30,{sh:30}));world.add(m);return m})}this.pose(0)}
get down(){return this.st==='down'||this.st==='dead'||this.st==='kneel'}
alert(){if(this.st==='idle'){this.st='chase';snd.gurgle(this.x,this.z)}}
hit(d){if(this.st==='dead'||this.st==='kneel')return;snd.hit(this.x,this.z);this.fl=.2;if(this.type==='pass'){if(!this.boss){this.acc=(this.acc||0)+d;if(this.acc>4){this.acc=0;this.st='stag';this.tm=2.4}return}this.hp-=d;if(this.hp<=0){this.st='kneel';this.tm=0;kneel(this)}return}
if(this.st==='down'){this.kill();return}this.hp-=d;const a=atan2(this.x-P.x,this.z-P.z);this.x+=sin(a)*.18;this.z+=cos(a)*.18;this.st='stag';this.tm=.55;if(this.hp<=0){if(this.type==='temoin'||this.rise)this.kill();else{this.st='down';this.tm=0;this.rise=1;snd.n(200,1,.5,.3,{x:this.x,z:this.z,w:.35,type:'lowpass'})}}}
kill(){this.st='dead';this.tm=this.fall||0;S.flags['dead_'+this.id]=1;S.stats.kills++;if(this.type==='temoin')S.stats.tem++;snd.gurgle(this.x,this.z)}
go(t,sp,dt){if(!t){this.spd=0;return}const a=atan2(t.x-this.x,t.z-this.z),d=angd(this.yaw,a);this.yaw+=clamp(d,-3*dt,3*dt);const k=max(0,cos(d))*sp;this.x+=sin(this.yaw)*k*dt;this.z+=cos(this.yaw)*k*dt;this.spd=k;this.ph+=k*dt*(this.type==='pass'?2.6:4.6)}
update(dt){const p=this,d=dist(p,P);p.tm+=0;p.fl=max(0,p.fl-dt);p.cd=max(0,p.cd-dt);p.spd=0;const see=d<(P.lamp?W.open?13:10:3.2)&&los(p,P);
switch(p.st){case'dead':p.fall=min(1,(p.fall||0)+dt*2.2);break;case'kneel':break;
case'down':p.tm+=dt;p.fall=min(1,(p.fall||0)+dt*2.2);if(p.tm>7){p.st='up';p.tm=1;p.hp=2;snd.gurgle(p.x,p.z)}break;
case'up':p.tm-=dt;p.fall=max(0,p.tm);if(p.tm<=0)p.st='chase';break;
case'stag':p.tm-=dt;if(p.tm<=0)p.st='chase';break;
case'idle':if(p.type==='temoin'){if(see&&d<9){p.st='chase'}}else{if(see||d<1.6)p.alert();else{p.tm-=dt;if(p.tm<-4){p.tm=2+rnd()*3;p.gx=p.hx+(rnd()-.5)*3;p.gz=p.hz+(rnd()-.5)*3}if(p.tm>0&&p.gx!=null)p.go({x:p.gx,z:p.gz},.35,dt)}}break;
case'chase':if(p.type==='temoin'){const a=atan2(P.x-p.x,P.z-p.z);p.yaw+=clamp(angd(p.yaw,a),-2*dt,2*dt);p.gaze=clamp((p.gaze||0)+(see?dt*.55:-dt*.4),0,1);if(p.gaze>=1&&p.cd<=0){p.cd=9;p.gaze=.0;p.cry=1.6;shake=.35;snd.scream(p.x,p.z);for(const f of W.foes)if(f!==p&&!f.down)f.alert()}p.cry=max(0,(p.cry||0)-dt);if(!see&&p.gaze<=0)p.st='idle';break}
{const R=p.type==='pass'?2.1:1.05,near=d<R&&los(p,P);if(near&&p.cd<=0){p.st='wind';p.tm=p.type==='pass'?(p.boss?.85:1.05):.6;p.kind=rnd()<.5;snd[p.type==='pass'?'chain':'gurgle'](p.x,p.z);break}
if(!near){p.go(nav(p,P,p.type==='pass'),p.type==='pass'?(p.boss?1.75+S.stats.lies*.12:1.2):(W.other?1.25:1.05)*(p.rise?.8:1),dt)}else{const a=atan2(P.x-p.x,P.z-p.z);p.yaw+=clamp(angd(p.yaw,a),-3*dt,3*dt)}
if(p.type==='pass')for(const q of W.doors)if(!q.open&&!q.never&&hypot(q.x-p.x,q.z-p.z)<1.1){openDoor(q);snd.clang(q.x,q.z);shake=.4}
if(p.type==='noye'&&d>17&&!see){p.st='idle';p.hx=p.x;p.hz=p.z}}break;
case'wind':{p.tm-=dt;const a=atan2(P.x-p.x,P.z-p.z);p.yaw+=clamp(angd(p.yaw,a),-1.2*dt,1.2*dt);if(p.tm<=0){p.st='swing';p.tm=.4;const f=abs(angd(p.yaw,a));if(p.type==='pass'){snd.swing();snd.clang(p.x,p.z);shake=max(shake,.4);if(d<2.65&&f<(p.kind?1.2:.7)&&los(p,P))hurt(p.boss?24:28,p)}else if(d<1.3&&f<.9)hurt(15,p)}}break;
case'swing':p.tm-=dt;if(p.tm<=0){p.st='chase';p.cd=p.type==='pass'?1.1:1.3}break}
if(!p.down&&p.st!=='idle'&&d<p.rad+.24&&d>.01){const k=(p.rad+.24-d);p.x+=(p.x-P.x)/d*k;p.z+=(p.z-P.z)/d*k}
for(const f of W.foes)if(f!==p&&!f.down&&!p.down){const q=dist(f,p);if(q<.6&&q>.01){p.x+=(p.x-f.x)/q*(.6-q)*.5;p.z+=(p.z-f.z)/q*(.6-q)*.5}}
collide(p,p.rad);if(p.type==='pass'){if(p.spd>.1&&(p.ct=(p.ct||0)-dt)<0){p.ct=.75;snd.chain(p.x,p.z,.14);shake=max(shake,.25/(1+d*.4))}}else if(p.spd>.3&&(p.ct=(p.ct||0)-dt)<0){p.ct=1.6+rnd();rnd()<.4?snd.gurgle(p.x,p.z):snd.step('eau',0,p.x,p.z)}p.pose(dt)}
pose(dt){const p=this,r=p.r,t=W.t+p.ph*0;p.g.position.set(p.x,0,p.z);p.g.rotation.set(0,p.yaw,0);const f=p.fall||0,w=p.st==='wind',s=p.st==='swing',sg=p.st==='stag'?1:0;
if(p.type==='noye'){walk(r,p.ph,p.spd>.05?.34:.03);r.spine.rotation.set(.16+(w?-.25:s?.45:0)-sg*.4+sin(t*1.3+p.hx)*.03,0,sin(p.ph)*.13);const reach=p.st==='chase'||w||s?-1.35:-.12;r.aR.rotation.x=lerp(r.aR.rotation.x,reach-(w?.5:0),.12);r.aL.rotation.x=lerp(r.aL.rotation.x,reach*.45-(w?1.3:0),.12);r.eR.rotation.x=-.18+sin(t*2)*.1;r.eL.rotation.x=-.5;r.head.rotation.set(sin(t*.9+p.hz)*.12,0,.28+sin(t*7)*(p.st==='chase'?.05:.01));p.g.rotation.x=f*-1.45;p.g.position.y=f*.18}
if(p.type==='temoin'){const c=p.cry||0;walk(r,0,0);r.spine.rotation.x=c?-.25:.06;r.head.rotation.set(c?-.5:.12,0,(c?rnd()*.5-.25:sin(t*.5)*.18));r.aR.rotation.set(c?-.6:.03,0,c?-1:-.05);r.aL.rotation.set(c?-.6:.03,0,c?1:.05);p.g.rotation.x=f*-1.5;p.g.position.y=f*.1}
if(p.type==='pass'){walk(r,p.ph,p.spd>.05?.3:.02);const k=p.st==='kneel';r.spine.rotation.x=lerp(r.spine.rotation.x,k?.5:.2+(w?-.3:s?.4:0)+sg*.3,.15);r.spine.rotation.y=lerp(r.spine.rotation.y,p.kind?(w?-.9:s?.9:0):0,.2);r.aR.rotation.x=lerp(r.aR.rotation.x,w?(p.kind?-1.2:-2.7):s?-.7:-.35,s?.45:.12);r.aL.rotation.x=.3;r.eR.rotation.x=-.4;r.head.rotation.x=.25+sin(t*.8)*.05;if(k){r.hL.rotation.x=-1.5;r.kL.rotation.x=1.5;r.hR.rotation.x=.1;r.kR.rotation.x=1.6;r.hips.position.y=.75}
const b=p.boat.position,bx=b.x-p.x,bz=b.z-p.z,bd=hypot(bx,bz)||1;if(bd>2.5){b.x=p.x+bx/bd*2.5;b.z=p.z+bz/bd*2.5;p.boat.rotation.y=atan2(-bx,-bz)}p.links.forEach((l,i)=>{const q=(i+.5)/9;l.position.set(lerp(p.x,b.x-bx/bd*1.2,q),.95*(1-q)+.45*q-sin(q*PI)*.35,lerp(p.z,b.z-bz/bd*1.2,q));l.rotation.y=i%2*1.5+p.yaw})}
if(p.fl>0)p.g.position.x+=(rnd()-.5)*.06}}
function hurt(d,f){if(P.inv>0||mode!=='play'||P.dead)return;S.hp-=d;P.inv=.9;P.stun=.4;hurtFx=1;shake=max(shake,.5);snd.hurt();if(f){const a=atan2(P.x-f.x,P.z-f.z);P.x+=sin(a)*.25;P.z+=cos(a)*.25;collide(P,.26)}if(S.hp<=0){S.hp=0;die()}}
async function die(){P.dead=.01;mode='dead';snd.o(70,.5,3,{to:30});await wait(1900);await fade(1);await say(['L\'eau est froide. Tu finis par t\'y habituer.']);S=JSON.parse(saved);S.hp=max(S.hp,65);await load(S.area,S.pos)}

// ───────── Interface
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const fade=async v=>{$('fade').style.opacity=v;await wait(900)};
const show=(id,v=true)=>$(id).classList.toggle('on',v);
let adv=null;
function setMode(m){mode=m;document.body.classList.toggle('play',m==='play');if(m!=='play'){keys.clear();$('hint').style.display='none'}}
async function say(lines,o={}){const prev=mode;setMode('text');$('sub').classList.add('w');for(const l of lines){$('sub').innerHTML='';const p=document.createElement('div');p.className='n';p.textContent=l;$('sub').append(p);await wait(180);await new Promise(r=>adv=r);adv=null}$('sub').innerHTML='';$('sub').classList.remove('w');await wait(60);setMode(o.keep?'text':prev==='play'||prev==='text'&&!o.keep?'play':prev)}
function choice(q,opts){setMode('text');$('sub').classList.add('w');return new Promise(r=>{$('sub').innerHTML='';const p=document.createElement('div');p.textContent=q;$('sub').append(p);opts.forEach((o,i)=>{const b=document.createElement('button');b.textContent=o;b.onclick=e=>{e.stopPropagation();$('sub').innerHTML='';$('sub').classList.remove('w');setMode('play');r(i)};$('sub').append(b);if(!i)b.focus()});unlock()})}
const unlock=()=>{if(document.pointerLockElement)document.exitPointerLock()};
const DOCS={
plan:['Plan de Valombre','Station thermale de Valombre, saison d\'été.\n\nRue des Thermes : café du Lac, pharmacie, résidence des Aulnes (n° 14).\n\nAu bout de la rue, la route de l\'hôtel.\n\nQuelqu\'un a entouré le n° 14 au stylo rouge et écrit : « On passe d\'abord à la maison. »'],
avis:['Avis','DISPARU\n\nLéo, 11 ans. Vu pour la dernière fois sur le ponton de l\'hôtel du Lac, un 14 août.\n\nPull jaune, une montre d\'enfant au poignet gauche.\n\nToutes les affiches de la rue sont récentes. L\'encre est encore humide.'],
rapport:['Gendarmerie : audition du frère aîné','« Je devais le surveiller à partir de cinq heures. J\'ai été retenu en ville. Quand je suis arrivé au ponton, il était 17 h 40 et il n\'y avait plus personne. »\n\nQuestion : Vous êtes certain de l\'heure ?\n\n« Oui. J\'ai regardé la pendule. »\n\nEn marge, au crayon : quelle pendule ?'],
photo:['Photographie','Léo sur le ponton, de dos, un pied déjà au-dessus de l\'eau.\n\nLa photo a été prise depuis la rive. L\'ombre de celui qui tient l\'appareil s\'étire sur les planches. Elle est grande. Elle porte ton manteau.\n\nImprimé au dos : 14/08, 17:10.'],
montre:['Montre d\'enfant','Une montre à quartz, bracelet jaune. Le verre est plein d\'eau.\n\nElle s\'est arrêtée à 17:25.\n\nC\'est l\'heure où l\'eau s\'est tue.'],
lettre:['Carnet de la concierge','L\'aîné est revenu hier. Il a remonté la pendule du 14, il fait ça tous les ans.\n\nIl la règle toujours sur la même heure, 17 h 40. Puis il pleure et il s\'en va.\n\nCette pendule n\'est pas cassée. Elle attend qu\'on lui dise la bonne.'],
mur:['Écrit à l\'intérieur du placard','Il m\'a fait signe.\nJe croyais qu\'il jouait.\n\nIl m\'a fait signe encore.\nJe ne croyais plus qu\'il jouait.\n\n(C\'est ton écriture.)'],
registre:['Registre trempé','15 minutes.\n\nLe temps d\'une cigarette et demie. Le temps d\'un aller-retour à la nage, deux fois.\n\nPersonne ne t\'a rien demandé, Adrien. C\'est toi qui as donné l\'heure en premier.']};
function doc(id){const add=!S.docs.includes(id);if(add)S.docs.push(id);const prev=mode;setMode('doc');unlock();$('dt').textContent=DOCS[id][0];$('db').textContent=DOCS[id][1];show('doc');snd.n(2500,.6,.1,.25);return new Promise(r=>{$('dx').onclick=()=>{show('doc',false);setMode(prev==='inv'?'inv':'play');r()}})}
const ITEMS={soda:['Boisson énergisante','Rend un peu de forces.'],kit:['Trousse de secours','Soigne presque tout.'],barre:['Pied-de-biche','Lourd, lent, sûr.'],pistolet:['Pistolet','Il n\'a pas l\'air d\'avoir servi.'],radio:['Radio de poche','Elle grésille quand quelque chose approche.'],cle12:['Clé de l\'appartement 12','Étiquette bleue.'],cle14:['Clé de l\'appartement 14','Tu avais la même, enfant.'],corde:['Cordage','Mouillé. Personne ne l\'a lancé.'],rame:['Rame brisée','Elle était à portée de main.'],chaussure:['Chaussure d\'enfant','La gauche. Lacet défait.']};
const give=(k,n=1)=>S.items[k]=(S.items[k]||0)+n;
function heal(k){if(!S.items[k])return false;if(S.hp>=100){say(['Je n\'en ai pas besoin.']);return false}S.items[k]--;S.hp=min(100,S.hp+(k==='kit'?90:35));snd.pick();return true}
const etat=()=>S.hp>70?'Tu tiens debout.':S.hp>40?'Tu as mal, tu marches moins vite.':'Tu perds beaucoup de sang.';
function openInv(){setMode('inv');unlock();show('inv');drawInv()}
function drawInv(){const g=$('ig');g.innerHTML='';const c=t=>{const d=document.createElement('div'),h=document.createElement('h3');h.textContent=t;d.append(h);g.append(d);return d},ln=(d,a,b,f)=>{const e=document.createElement(f?'button':'p');e.textContent=a;const s=document.createElement('small');s.textContent=b;e.append(s);if(f)e.onclick=f;d.append(e)};
const a=c('État');ln(a,etat(),'');for(const k of ['soda','kit'])if(S.items[k])ln(a,ITEMS[k][0]+' × '+S.items[k],ITEMS[k][1]+' Toucher pour utiliser.',()=>{if(S.hp<100){heal(k);drawInv()}});
const w=c('Objets');for(const k in S.items)if(S.items[k]&&!'soda kit'.includes(k)){const wp=k==='barre'||k==='pistolet';ln(w,ITEMS[k][0]+(S.weapon===k?' (en main)':''),k==='pistolet'?`${S.clip} dans le chargeur, ${S.ammo} en réserve.`:ITEMS[k][1],wp?()=>{S.weapon=k;drawInv()}:null)}
const d=c('Papiers');for(const k of S.docs)ln(d,DOCS[k][0],'',()=>doc(k));if(!S.docs.length)ln(d,'Rien encore.','')}
function openMap(){setMode('map');unlock();show('map');$('mt').textContent=W.name;const g=$('mapc').getContext('2d'),w=1100,h=620;g.fillStyle='#cfc8b2';g.fillRect(0,0,w,h);g.globalAlpha=.25;g.drawImage(TX.platre.c,0,0,w,h);g.globalAlpha=1;
const R=W.rooms.filter(r=>!r.hide),rot=W.open,ex=r=>rot?[-r.z1,-r.z0,r.x0,r.x1]:[r.x0,r.x1,r.z0,r.z1],E=R.map(ex),x0=min(...E.map(e=>e[0])),x1=max(...E.map(e=>e[1])),y0=min(...E.map(e=>e[2])),y1=max(...E.map(e=>e[3])),k=min((w-90)/(x1-x0),(h-150)/(y1-y0)),ox=(w-(x1-x0)*k)/2-x0*k,oy=(h-(y1-y0)*k)/2-y0*k,pt=(x,z)=>rot?[-z*k+ox,x*k+oy]:[x*k+ox,z*k+oy];
g.lineWidth=4;g.textAlign='center';R.forEach((r,i)=>{const e=E[i],v=S.flags['vu_'+W.id+r.id];g.strokeStyle='#3b342a';g.fillStyle=v?'#e2dcc8':'#a9a18a';g.fillRect(e[0]*k+ox,e[2]*k+oy,(e[1]-e[0])*k,(e[3]-e[2])*k);g.strokeRect(e[0]*k+ox,e[2]*k+oy,(e[1]-e[0])*k,(e[3]-e[2])*k);g.fillStyle='#3b342a';g.font='19px Spectral,Georgia';g.fillText(r.name,(e[0]+e[1])/2*k+ox,(e[2]+e[3])/2*k+oy+6)});
for(const d of W.doors){const [x,y]=pt(d.x,d.z);g.strokeStyle=d.open?'#4a6a4a':S.flags['try_'+d.id]?'#a3301c':'#3b342a';g.lineWidth=S.flags['try_'+d.id]&&!d.open?5:9;if(S.flags['try_'+d.id]&&!d.open){g.beginPath();g.moveTo(x-9,y-9);g.lineTo(x+9,y+9);g.moveTo(x+9,y-9);g.lineTo(x-9,y+9);g.stroke()}else{g.beginPath();g.moveTo(x-(rot?0:0)-8,y);g.lineTo(x+8,y);g.stroke()}}
const mk=W.mark&&W.mark();if(mk){const [x,y]=pt(...mk);g.strokeStyle='#a3301c';g.lineWidth=5;g.beginPath();g.ellipse(x,y,30,24,.3,0,6.6);g.stroke()}
const [x,y]=pt(P.x,P.z),q=rot?atan2(sin(P.yaw),-cos(P.yaw)):atan2(cos(P.yaw),sin(P.yaw));g.save();g.translate(x,y);g.rotate(q);g.fillStyle='#a3301c';g.beginPath();g.moveTo(15,0);g.lineTo(-10,9);g.lineTo(-10,-9);g.fill();g.restore()}
function objective(t){S.obj=t;$('obj').textContent=t;$('obj').style.opacity=1;objT=7}
const MSG=[
['Adrien ? C\'est Léo.','Je t\'attends à l\'hôtel du lac. Tu sais lequel.'],
['Adrien ? C\'est Léo.','Il fait froid. Je t\'attends à l\'hôtel du lac.','Passe par la maison.'],
['Adrien. C\'est Léo.','Tu leur as dit que tu étais en retard.','Je t\'attends.'],
['Tu étais là.','Je t\'ai fait signe. Tu étais là.'],
['Pourquoi tu n\'as pas bougé ?','(Derrière la voix, une autre respire. C\'est la tienne.)']];
async function phone(){if(busy)return;busy=true;S.stats.listen++;for(const [i,l] of MSG[S.stage].entries()){snd.voice(l.length/3|0,S.stage===4&&i);$('sub').textContent='« '+l+' »';await wait(2600+l.length*26);if(mode!=='play')break}if(mode==='play')$('sub').textContent='';busy=false}
let clkR,H=5,Mn=40;function clock(){setMode('clock');unlock();show('clock');drawClk();return new Promise(r=>clkR=r)}
function drawClk(){const a=(H%12+Mn/60)*30,b=Mn*6;$('cs').innerHTML='<circle r="104" fill="#2d2118"/><circle r="94" fill="#d6cfb8"/>'+[...Array(12)].map((_,i)=>`<text transform="rotate(${i*30+30}) translate(0,-76) rotate(${-i*30-30})" text-anchor="middle" dy="6" font-size="17" fill="#2a241b" font-family="Georgia">${['I','II','III','IIII','V','VI','VII','VIII','IX','X','XI','XII'][i]}</text>`).join('')+`<path transform="rotate(${a})" d="M-4 10L-3-48 0-56 3-48 4 10Z" fill="#1a1613"/><path transform="rotate(${b})" d="M-2.5 14L-2-76 0-84 2-76 2.5 14Z" fill="#1a1613"/><circle r="6" fill="#1a1613"/>`}
$('ch').onclick=()=>{H=H%12+1;snd.click();drawClk()};$('cm').onclick=()=>{Mn=(Mn+5)%60;snd.click();drawClk()};
const clkEnd=v=>{show('clock',false);setMode('play');clkR(v)};$('cv').onclick=()=>clkEnd(H*100+Mn);$('cq').onclick=()=>clkEnd(0);
for(const b of document.querySelectorAll('.cl'))b.onclick=()=>{show('inv',false);show('map',false);setMode('play')};

// ───────── Décors
const papers=()=>{const w=model('clipboard',{fit:[.23,0,0],uni:1});box(0,.013,.02,.2,.003,.27,flat(0xcfc8b2),{p:w});return w};
const can=()=>{const g=new T.Group();cyl(0,.002,0,.031,.031,.115,flat(0x7c2a1c,{sh:80,me:.8}),{p:g,n:24});cyl(0,.0,0,.029,.029,.12,flat(0xb9bcbc,{sh:80,me:1}),{p:g,n:24});cyl(0,.035,0,.0314,.0314,.03,flat(0xd0c8b0),{p:g,n:24});return g};
const kit=()=>model('medical_box',{fit:[.34,0,0],uni:1});
const key=()=>{const g=new T.Group(),m=flat(0xb09a50,{sh:60,me:1});const t=new T.Mesh(new T.TorusGeometry(.016,.004,8,18),m);t.rotation.x=PI/2;g.add(t);cyl(0,0,.045,.0035,.0035,.06,m,{p:g,rx:PI/2});box(.007,-.002,.065,.012,.004,.012,m,{p:g});box(-.05,-.004,-.01,.05,.006,.028,flat(0x27406a),{p:g});return g};
const ammoB=()=>model('ammo_box',{fit:[0,.15,0],uni:1});
function heals(id,x,y,z,k='soda'){pickup(id,x,y,z,k==='kit'?kit():can(),k==='kit'?'Prendre la trousse':'Prendre la boisson',async()=>{give(k)})}
function bullets(id,x,y,z,n){pickup(id,x,y,z,ammoB(),'Prendre les balles',async()=>{S.ammo+=n;await say([`${n} balles.`])})}
function foe(id,t,x,z,o){if(!S.flags['dead_'+id])return new Foe(id,t,x,z,o)}
let carG;function car(x,z,ry,own){let g;if(!own)g=model('covered_car');else{g=new T.Group();if(!carG){const s=new T.Shape();s.moveTo(-2.05,.34);s.lineTo(-2.1,.72);s.quadraticCurveTo(-2.05,.9,-1.6,.93);s.lineTo(-1.25,.95);s.quadraticCurveTo(-.95,1.36,-.6,1.4);s.lineTo(.35,1.4);s.quadraticCurveTo(.75,1.34,1.15,.94);s.quadraticCurveTo(1.9,.86,2.08,.68);s.lineTo(2.1,.36);for(const w of [1.3,-1.3]){s.lineTo(w+.4,.3);s.absarc(w,.32,.4,0,PI,false)}s.lineTo(-2.05,.34);const w=new T.Shape();w.moveTo(-1.08,.97);w.quadraticCurveTo(-.85,1.3,-.55,1.32);w.lineTo(.3,1.32);w.quadraticCurveTo(.6,1.28,.92,.97);carG=[s,w].map((q,i)=>new T.ExtrudeGeometry(q,{depth:i?1.5:1.42,bevelEnabled:true,bevelSize:i?.02:.12,bevelThickness:i?.02:.13,bevelSegments:4,curveSegments:14}).translate(0,0,i?-.75:-.71).rotateY(-PI/2))}
const p=flat(0x26323a,{sh:60,me:.5}),b=new T.Mesh(carG[0],p),w=new T.Mesh(carG[1],flat(0x050708,{sh:100}));w.scale.x=1.045;for(const m of [b,w]){m.castShadow=m.receiveShadow=true;g.add(m)}for(const s of [-1,1])for(const q of [-1.3,1.3]){const t=model('old_tyre',{mid:1});t.position.set(s*.76,.31,q);t.rotation.y=PI/2;g.add(t);cyl(s*.8,.31-.05,q,.18,.18,.1,flat(0x6a6d6e,{sh:60,me:1}),{p:g,rz:PI/2,n:16}).position.y=.31}
for(const s of [-.58,.58]){const e=new T.Mesh(new T.SphereGeometry(.11,16,10),new T.MeshBasicMaterial({color:new T.Color(0xffe6bc).multiplyScalar(14)}));e.scale.set(1.3,.8,.4);e.position.set(s,.68,2.2);g.add(e);box(s*1.05,.62,-2.21,.3,.13,.05,flat(0x5a0d08,{sh:60}),{p:g})}}
add(g,x,0,z);g.rotation.y=ry;const s=abs(sin(ry))>.7,w=s?2.15:.92,d=s?.92:2.15;col(x-w,x+w,z-d,z+d,1.3);return g}
const G_=()=>{W.pools=(x,z,r)=>{const m=new T.Mesh(new T.CircleGeometry(r,18),W.pm||=new T.MeshStandardMaterial({color:0x0a0d0e,roughness:.06,transparent:true,opacity:.72,normalMap:TX.eau.b,normalScale:new T.Vector2(.08,.08)}));m.rotation.x=-PI/2;m.scale.y=.6+rnd()*.5;m.position.set(x,.012,z);m.receiveShadow=true;world.add(m);return m}};
const AREAS={
rue(){Object.assign(W,{name:'Valombre, rue des Thermes',open:1,surf:'dur',H:30,snd:{wind:.22,mus:1,drone:.05},fogc:0x5d6567,fogd:.082,amb:[0xb9c4c8,0x4a4a44,.55],sat:.86,tint:[1,1.0,.98],lamp:22,env:[0xc4ced2,0x8c9698,0x2a2b2a,[],1.5],patch:1.6,beam:.16,ex:1.75,mark:()=>S.flags.got_barre?[-6.5,-70]:S.flags.got_radio?[13,-38]:S.docs.includes('plan')?[-6.5,-70]:null});
room('rue','Rue des Thermes',-6.5,6.5,-86,4);room('ruelle','Ruelle',6.7,20,-40,-36);door('r','x',6.6,-38,'rue','ruelle',{gap:1});
box(0,-.1,-41,7,.1,96,M('asphalt',0xffffff,46),{cast:false});for(const s of [-1,1]){box(s*5,-.1,-41,3,.2,96,M('trottoir'),{cast:false});}
for(let z=0;z>-84;z-=5)box(0,.001,z,.12,.003,2,flat(0x8c8c80),{cast:false});
const T3=[0xd9d2c4,0xb9b3a6,0xc7b9ab,0xa9b0b2,0xcfc6b0].map(q=>new T.Color(q)),bays=[],wall=(s,z0,z1,o)=>{let i=0;for(let z=z0;z>z1;z-=3,i++){const c=T3[(z/9|0)%5&&abs(z/9|0)%5],q=abs(z*7+s*3)%5|0,f=(k,y)=>bays.push({k,x:s*6.5,y,z:z-1.5,ry:-s*PI/2,c});f(o?.(z-1.5)||['porte','mur','porte2','mur','porte'][q],0);f('corniche',2.9);f(['large1','double1','petit1','double1','large1'][q],3.1);f(['large2','double2','petit2','double2','large2'][q],6.1);f('couronne',9.1)}col(s>0?6.5:-7.5,s>0?7.5:-6.5,z1,z0,9)};
wall(-1,6,-90,z=>abs(z+70)<2.6?'mur':null);wall(1,6,-36);wall(1,-40,-91);facades(world,bays);
for(const z of [-36,-40]){box(13.3,0,z+(z===-36?.15:-.15),13.6,7,.3,M('enduit',0xd8d0c8),{solid:1})}box(20.2,0,-38,.4,7,4.4,M('enduit'),{solid:1});box(13.3,-.1,-38,13.6,.1,4,M('asphalt',0xc0c0c0,60),{cast:false});
const sign=(t,x,z,s,w=3)=>{const m=box(s*6.38,3.05,z,.12,.55,w,label(t,512,96,{bg:'#2f3a38'}));return m};sign('CAFÉ DU LAC',0,-12,-1,3.6);sign('PHARMACIE',0,-22,1);sign('PÊCHE & CANOTAGE',0,-52,1,4);
for(const [i,z] of [-6,-24,-42,-60,-78].entries())for(const s of [i%2?1:-1]){prop('street_lamp_01',s*3.85,0,z,0,{fit:[0,4.1,0],uni:1});col(s*3.85-.12,s*3.85+.12,z-.12,z+.12,4)}
W.heads=car(1.9,-1.5,PI+.12,1);for(const a of []){const e=new T.Sprite(new T.SpriteMaterial({map:glT,color:0xffe8b8,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));e.scale.setScalar(1.5);add(e,1.9+a,.62,-3.7)}W.lights=[[1.9,.7,-4.6,0xffe2b0,9]];
col(-7,7,4,4.5,9);for(let x=-5.4;x<7;x+=1.75)prop('concrete_road_barrier',x,0,4.2,rnd()*.12);
car(-2.5,-19,0);car(2.6,-33,PI);car(-1,-57,1.35);car(2.8,-71,.05);prop('metal_trash_can',5.6,.1,-13.5,-1.4);for(const [x,z] of [[-5.9,-33],[-5.4,-33.6],[5.8,-46],[-5.8,-62.5]])prop('trashbag',x,.1,z,rnd()*6);prop('power_box_01',-6.3,1.4,-27,PI/2);
inter(1,.9,-2.6,()=>'Examiner la voiture',async()=>say(['Le moteur est encore chaud. Le réservoir est plein.','Je pourrais repartir. Je n\'y ai même pas pensé.']),{r:1.9});
// abribus, banc et radio
{const gl=new T.MeshStandardMaterial({color:0x6a7a7c,roughness:.12,transparent:true,opacity:.35,side:T.DoubleSide});for(const [x,z,w,r] of [[-5.95,-9,2.6,PI/2],[-5.3,-10.35,1.3,0],[-5.3,-7.65,1.3,0]]){plane(x,1.25,z,w,2.2,gl,r);}for(const [x,z] of [[-5.95,-10.35],[-5.95,-7.65],[-4.65,-10.35],[-4.65,-7.65]])cyl(x,0,z,.035,.035,2.42,M('metal',0x50565a))}box(-5.2,2.4,-9,1.6,.08,2.8,M('metal',0x6a7070));box(-5.7,.42,-9,.4,.06,2,M('bois'),{solid:1});W.cols.at(-1).z0=-10.3;W.cols.at(-1).z1=-7.7;
if(!S.docs.includes('plan'))plane(-5.85,1.5,-8.6,.7,.9,label('VALOMBRE\nplan',200,256,{bg:'#b9b094',fg:'#333',f:34}),PI/2);inter(-5.6,1.4,-8.8,()=>'Lire le plan de la ville',async()=>{const n=!S.docs.includes('plan');await doc('plan');if(n){await say(['Le n° 14. La résidence des Aulnes. Chez nous.']);objective('Rejoindre la résidence des Aulnes, au n° 14, sur la gauche.')}},{r:1.8});
box(5.3,.42,-28,.5,.07,1.9,M('bois'),{solid:1});box(5.55,.6,-28,.06,.5,1.9,M('bois'));for(const s of [-.8,.8])box(5.3,0,-28+s,.4,.42,.06,M('metal'));
{const g=model('portable_cassette_player',{only:/player$|lid/,fit:[0,.2,0],uni:1});g.rotation.y=-1.3;
pickup('radio',5.2,.49,-28,g,'Prendre la radio',async()=>{give('radio');S.stage=1;await say(['Une radio de poche. Elle est trempée, et elle marche.','Elle grésille... plus fort du côté de la ruelle.']);objective('La radio réagit à quelque chose dans la ruelle, à droite.');W.foes.forEach(f=>f.st==='hid'&&(f.st='idle'));save()})}
for(const [x,z] of [[-6.44,-16],[6.44,-31.5],[-6.44,-47],[6.44,-60]])plane(x,1.55,z,.45,.62,label('DISPARU\n\nLéo\n11 ans',180,248,{bg:'#c4bda6',fg:'#3a2a22',f:30}),x<0?PI/2:-PI/2);
inter(-6.2,1.4,-16,()=>'Lire l\'affiche',()=>doc('avis'));inter(6.2,1.4,-31.5,()=>'Lire l\'affiche',()=>doc('avis'));
// ruelle
prop('metal_trash_can',11,0,-36.7,.2);col(10.1,11.9,-37,-36.4,.9);prop('wooden_crate_01',15.4,0,-39.4,.1,{fit:[1.1,.5,.8]});prop('wooden_crate_01',16.7,0,-39.45,-.12,{fit:[1.1,.5,.8]});col(14.9,17.2,-39.8,-38.95,.5);for(const [x,z] of [[18.6,-36.7],[19.2,-36.6],[18.9,-37.2]])prop('Barrel_01',x,0,z,rnd()*6,{mat:m=>m.color.set(0x7a7068)});col(18.2,19.6,-37.5,-36.2,.9);prop('old_tyre',13.1,.0,-36.6,0,{});prop('trashbag',12.6,0,-39.5,1);prop('trashbag',9,0,-39.4,3);prop('cardboard_box_01',9.7,0,-39.5,.5);prop('industrial_wall_lamp',14.6,2.6,-36.22,PI,{mid:1});for(const x of [14,17.4])for(const z of [-36.4,-39.6])cyl(x,0,z,.03,.03,5,M('metal'));box(15.7,3,-38,3.8,.08,3.3,M('bois'));
for(let i=0;i<9;i++)W.pools(5.5+i*1.35,-37.6-rnd()*.8,.25+rnd()*.5);
{const g=new T.Group(),q=model('crowbar_01',{mid:1,fit:[0,.78,0],uni:1});q.rotation.set(PI/2,0,PI/2);g.add(q);g.rotation.y=.5;pickup('barre',16,.55,-39.2,g,'Prendre le pied-de-biche',async()=>{give('barre');S.weapon='barre';await say(['Un pied-de-biche. Lourd, froid.','Derrière moi, quelque chose respire de l\'eau.']);for(const f of W.foes)if(f.id==='n1'){f.x=10.5;f.z=-38;f.st='chase';snd.gurgle(f.x,f.z)}if(!touch)$('sub').textContent='Clic gauche ou Espace pour frapper.';else $('sub').textContent='« Frapper » pour attaquer.';setTimeout(()=>{if(mode==='play')$('sub').textContent=''},5000);objective('Utiliser le pied-de-biche pour forcer la porte du n° 14.')})}
if(!S.flags.got_barre||!S.flags.dead_n1){const f=foe('n1','noye',19.2,-38.6);if(f&&!S.flags.got_barre)f.st='down',f.fall=1,f.tm=-1e9,f.g.visible=true}
foe('n2','noye',-3.6,-52);foe('n3','noye',2.6,-64);
heals('s1',-5.6,.12,-20.5);heals('s2',12,.02,-39.5);heals('s3',5.4,.12,-66,'kit');
// silhouette
if(!S.flags.sil){const g=temoin().root;add(g,-1.2,0,-46);W.upd.push(()=>{if(!S.flags.sil){g.rotation.y=atan2(P.x-g.position.x,P.z-g.position.z);if(P.z<-36.5&&P.x<6||P.z<-39){S.flags.sil=1;world.remove(g);snd.o(1100,.05,1.5,{to:500});snd.n(3000,2,.15,.6)}}})}
// résidence
box(-6.35,0,-70,.3,2.7,1.9,M('beton',0x8a857a),{});const dm=M('planche',0xa0a89a,20);for(const s of [-.42,.42]){box(-6.17,.12,-70+s,.08,2.2,.8,dm);for(const y of [.35,1.3])box(-6.12,y,-70+s,.03,.75,.55,dm);}box(-6.38,3.1,-70,.16,.5,4.2,label('14  RÉSIDENCE DES AULNES',640,80,{bg:'#3b352c',f:38}));box(-5.8,0,-70,1,.13,2.4,M('beton'),{});
const ch=[];for(let i=0;i<9;i++){const t=new T.Mesh(new T.TorusGeometry(.05,.014,5,8),M('metal'));add(t,-6.1,1.15-abs(i-4)*.02,-70.32+i*.08);t.rotation.set(i%2*1.5,PI/2*(i%2),0);ch.push(t)}
prop('street_lamp_02',-6.35,2.2,-68.4,PI/2,{fit:[0,1.1,0],uni:1});W.lights.push([-5.75,2.95,-68.4,0xffb870,9,1],[14.6,2.5,-36.7,0xffc890,5,2]);
inter(-6.1,1.1,-70,()=>S.items.barre?'Forcer la chaîne':'Examiner la porte',async()=>{if(!S.items.barre){snd.lock();await say(['Une chaîne neuve sur une vieille porte.','Il me faut quelque chose pour faire levier.']);if(!S.flags.got_radio)objective('Trouver de quoi forcer la chaîne du n° 14.');return}snd.clang();await wait(500);snd.clang();await say(['La chaîne cède.']);S.stage=max(S.stage,1);go('imm',[-5.4,1.3,PI/2],'La résidence n\'a pas changé. C\'est ça qui ne va pas.')},{r:1.7});
// gouffre
col(-7,7,-82.3,-81.8,9);for(let x=-5.4;x<7;x+=1.75)prop('concrete_road_barrier',x,0,-82,rnd()*.3-.15);for(let i=0;i<14;i++)box(-6+i*.95,-.3-rnd()*.6,-83.5-rnd()*2,1+rnd(),.4,1+rnd(),M('asphalt'),{rx:rnd()-.5,rz:rnd()-.5});inter(0,1,-81.9,()=>'Regarder en bas',async()=>say(['La route s\'arrête ici. On entend de l\'eau, très loin en dessous.','L\'hôtel est de l\'autre côté.']),{r:6});
W.parts=[.5,.12,0xc8c8c0]},
imm(){immeuble(false)},autre(){immeuble(true)},
lac(){Object.assign(W,{name:'Le ponton',other:1,surf:'eau',H:14,snd:{rum:.7,drone:.2,metal:1,drip:1},fogc:0x05090a,fogd:.055,amb:[0x7f979c,0x4a3e36,.5],sat:.9,tint:[1,1,1],lamp:60,env:[0x1a2628,0x222a2a,0x0c0806,[[0,5,-14,8,4,0xffc080,1.4]],2.6],patch:.5,beam:.3,ex:1.7,parts:[.7,.35,0x7a8a90]});
room('lac','Le ponton',-11,11,-11,11);const r=W.rooms[0];for(const [x,z,w,d] of [[0,-11.4,24,.8],[0,11.4,24,.8],[-11.4,0,.8,24],[11.4,0,.8,24]])box(x,-.5,z,w,9,d,M('chair',0x8a7a78,70,{s:4,bump:7}),{solid:1});
box(0,-.5,0,23,.1,23,M('rouille'),{cast:false});const wm=new T.MeshStandardMaterial({color:0x070c0d,roughness:.07,transparent:true,opacity:.9,normalMap:TX.eau.b.clone(),normalScale:new T.Vector2(.35,.35)});wm.normalMap.repeat.set(7,7);const w=plane(0,.05,0,23,23,wm,0,-PI/2);W.upd.push(()=>{wm.normalMap.offset.set(W.t*.02,W.t*.013)});
for(const [x,z] of [[-7,-7],[7,-7],[-7,7],[7,7]]){cyl(x,-.5,z,.45,.6,9,M('chair',0x9a6a60,80,{bump:6}),{solid:1,n:12});for(let i=0;i<4;i++){const q=cyl(x,0,z,.05,.12,3,M('chair',0x7a4a44,80),{rx:rnd()-.5,rz:(rnd()-.5)*1.6});q.position.y=.8}}
for(let i=0;i<13;i++)box((rnd()-.5)*.08,.06,-10.4+i*.42,2,.07,.36,M('planche',0xffffff,45),{ry:(rnd()-.5)*.06});for(const s of [-.95,.95])for(const z of [-10,-7.7,-5.3])cyl(s,-.4,z,.07,.08,1.5,M('bois'));
const lm=new T.Sprite(glM.clone());lm.scale.setScalar(1.6);lm.material.color.set(0xffd9a0);add(lm,0,1.7,-10.2);prop('street_lamp_02',0,.9,-10.75,0,{fit:[0,1.3,0],uni:1});prop('lifebuoy',.9,.6,-10.6,.2,{mid:1});W.lights=[[0,1.9,-9.8,0xffc080,26,1],[-7,3,3,0xb04a2c,26],[7,3,3,0xb04a2c,26]];
for(const [i,p] of [[-9.5,3],[9.5,-3],[0,10]].entries())i<2?bullets('lb'+i,p[0],.1,p[1],6):heals('lk',p[0],.1,p[1],'kit');
const b=foe('boss','pass',0,-4,{boss:1,hp:20});b.st='kneel';W.boss=b;W.intro=async()=>{cam$.cine={p:V(2.6,1.1,1.5),l:V(0,2,-4)};await say(['Le ponton. L\'été. L\'odeur de vase et de crème solaire.','Il est entre la lumière et moi. Comme ce jour-là, il attend que je dise l\'heure.']);cam$.cine=null;b.st='chase';snd.chain(b.x,b.z,.5);objective('Affronter le Passeur.')}}
};
let _f;function fogT(){if(_f)return _f;const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),I=g.createImageData(128,128);for(let y=0;y<128;y++)for(let x=0;x<128;x++){const i=(y*128+x)*4,d=hypot(x-64,y-64)/64;I.data[i]=I.data[i+1]=I.data[i+2]=255;I.data[i+3]=max(0,1-d)**1.2*fbm(x/128,y/128,4,7)*255}g.putImageData(I,0,0);return _f=new T.CanvasTexture(c)}

async function locked(d,k,msg){if(S.items[k]){S.items[k]=0;snd.lock();await say(['La clé tourne.']);return true}S.flags['try_'+d.id]=1;snd.lock();await say([msg||'Fermée à clé.']);return false}
const jam=t=>async d=>{S.flags['try_'+d.id]=1;snd.lock();await say([t]);return false};
function immeuble(o){Object.assign(W,{name:o?'Résidence des Aulnes ?':'Résidence des Aulnes',other:o,surf:o?'grille':'bois',H:2.7,snd:o?{rum:.55,drone:.16,metal:1,drip:1}:{drone:.1,wind:.04,drip:1},fogc:o?0x070303:0x06080a,fogd:o?.085:.05,amb:o?[0xa08a80,0x3a2c26,.8]:[0x8fa4b0,0x3a352e,.7],sat:o?.78:.92,tint:o?[1.05,.98,.93]:[.98,1,1.02],lamp:o?52:46,env:o?[0x2a120c,0x1c0c08,0x080302,[[8,3,0,5,2,0xff9060,1]],2.6]:[0x141a1e,0x1c2022,0x0a0806,[[0,4,-14,5,5,0x9fb4c4,1.6]],2.4],patch:.25,beam:.13,ex:o?1.7:1.6,parts:o?[.9,.5,0x9a5a40]:[.25,.03,0xb0b0a0]});
room('hall','Hall',-6.2,-.2,-1.7,4.3);room('couloir','Couloir',0,26,0,2.6);room('loge','Loge',1,6,-4.7,-.2);room('a12','Appt 12',7,13,-6.2,-.2);room('a14','Appt 14',14,20.5,-6.2,-.2);room('chambre','Chambre',14,20.5,-10.4,-6.4);room('laverie','Laverie',1,8,2.8,8.3);room('a13','Appt 13',9,15,2.8,8.3);room('sdb','Bains',16,20,2.8,6.8);
const D=[door('hc','x',-.1,1.3,'hall','couloir',{lab:'Ouvrir'}),
door('loge','z',3.5,-.1,'couloir','loge',{num:'11',act:o?jam('Il n\'y a plus de serrure. Il n\'y a plus de porte, seulement sa peinture.'):null,never:o}),
door('a12','z',10,-.1,'couloir','a12',{num:'12',act:o?null:d=>locked(d,'cle12')}),
door('a14','z',17,-.1,'couloir','a14',{num:'14',act:o?null:d=>locked(d,'cle14','Fermée. C\'est chez nous. Papa laissait un double à la laverie.')}),
door('ch','z',15.5,-6.3,'a14','chambre',{act:o?null:jam('La chambre de Léo. La poignée ne tourne pas. Derrière moi, la pendule bat trop lentement.')}),
door('lav','z',4.5,2.7,'couloir','laverie',{}),
door('a13','z',12,2.7,'couloir','a13',{num:'13',act:o?null:jam('La serrure est cassée. Quelqu\'un marche dans l\'eau, de l\'autre côté.'),never:!o}),
door('sdb','z',18,2.7,'couloir','sdb',{})];
if(o){for(const d of D)if(d.id==='a14'||d.id==='ch')d.open=true}
const w1=o?M('rouille',0xffffff,45,{s:3,bump:5}):M('papier'),w2=o?M('chair',0xffffff,60,{s:3,bump:6}):M('papier',0xb8c4b0),w3=o?M('rouille',0xb0a090,45,{bump:5}):M('enduit'),fl=o?M('grille',0xffffff,40):M('parquet',0xffffff,14),ti=o?M('chair',0xa09080,70,{bump:6}):M('carrelage',0xffffff,42),ce=o?M('chair',0x6a5a58,40,{bump:5}):M('platre',0x9a9a94);
const mat={hall:[w3,o?fl:M('carrelage',0xa09a88,40)],couloir:[w1,fl],loge:[w3,fl],a12:[w2,fl],a14:[o?w2:M('papier',0xe0c4a8),fl],chambre:[o?w2:M('papier',0xa8b8d0),fl],laverie:[o?ti:M('pelure',0xb8d0c8),o?fl:M('carrelage')],a13:[w1,fl],sdb:[ti,ti]};
for(const r of W.rooms)buildRoom(r,mat[r.id][0],mat[r.id][1],ce);
const fr=o?M('rouille',0x8a7a70,40):M('bois',0xc8b090),dm=o?M('rouille',0xc09a80,40,{bump:5}):M('planche',0xb89a78);D.forEach(d=>buildDoor(d,dm,fr));
const B=o?M('rouille',0xa09080,40):M('bois',0xc0a890),B2=o?M('rouille',0x6a5a50,30):M('bois',0x7a6048),C=o?M('chair',0xb08a80,50):M('tissu',0x7a6a58),C2=o?M('chair',0xc0b0a0,50):M('tissu',0xa8a490),me=M('metal',o?0x9a6a50:0xffffff,40);
const RU=o?m=>{m.color.set(0x8a5a48);m.roughness=.55}:null,P$=(n,x,y,z,r=0,q={})=>prop(n,x,y,z,r,{...q,mat:RU}),solid=(x,z,w,d,h)=>col(x-w/2,x+w/2,z-d/2,z+d/2,h);
const bed=(x,z,w=1,l=2)=>{P$('old_bed_frame',x,0,z,PI,{fit:[w,1.15,l]});const m=box(x,.36,z,w-.1,.17,l-.14,C2);box(x,.5,z+.2,w-.04,.05,l*.62,C);box(x,.53,z-l/2+.32,w*.66,.1,.34,C2);solid(x,z,w,l,.8)},table=(x,z,w=1.2,d=.8,h=.74)=>{P$('WoodenTable_01',x,0,z,w<d?PI/2:0,{fit:w<d?[d,h,w]:[w,h,d]});solid(x,z,w,d,h)},chair=(x,z,r=0)=>{P$('painted_wooden_chair_01',x,0,z,r+(rnd()-.5)*.3,{mat:RU});solid(x,z,.4,.4,.8)},shelf=(x,z,w,d,h=1.9)=>{const s=w<d,r=s?(x-(W.rooms.find(q=>x>q.x0&&x<q.x1&&z>q.z0&&z<q.z1)?.x0??0)<1?PI/2:-PI/2):(z>2?PI:0);P$(h>1.5?'wooden_bookshelf_worn':'painted_wooden_cabinet',x,0,z,r,{fit:[max(w,d),h,min(w,d)]});solid(x,z,w,d,h)},sofa=(x,z,r)=>{const s=abs(sin(r))>.5;P$(x>19?'sofa_03':x<9?'sofa_02':'painted_wooden_sofa',x,0,z,r,{fit:[1.95,0,0],uni:1});solid(x,z,s?.85:1.9,s?1.9:.85,.8)};
const win=(x,z,ry)=>{plane(x,1.5,z,1.1,1.2,o?flat(0x2a0806,{basic:1}):flat(0x5f7078,{basic:1}),ry);const s=abs(sin(ry))>.5;box(x,1.47,z,s?.06:1.1,.05,s?1.1:.06,fr);box(x,.9,z,s?.06:.05,1.2,s?.05:.06,fr);for(const a of [-.62,.62])box(x+(s?0:a),.6,z+(s?a:0),s?.1:.28,1.8,s?.28:.1,C2)};
// hall
box(-3.5,.9,-1.55,2,.9,.2,me);for(let i=0;i<12;i++)box(-4.3+i%6*.32,1+(i>5?.4:0),-1.43,.28,.32,.02,flat(o?0x4a2a1e:0x6a6a62,{sh:30}));box(-6.1,0,1.3,.1,2.2,1.4,o?w2:M('bois',0x5a6a5a));shelf(-1,3.95,1.2,.4);chair(-4.8,3.6,2.6);P$('metal_trash_can',-5.2,0,-1.1,.3);solid(-5.4,-1.1,1.2,.5,.8);
// couloir
for(const x of [6.4,13.5,22]){P$('ClassicNightstand_01',x,0,x===13.5?2.38:.22,x===13.5?PI:0,{fit:[.7,.78,.34]});solid(x,x===13.5?2.42:.18,.8,.3,.75)}for(const x of [2,8.5,15,21.5])P$('caged_hanging_light',x,2.02,1.3,PI/2,{fit:[1.1,0,0],uni:1});P$('modular_industrial_pipes_01',25.3,.3,.12,0,{});P$('trashbag',5.6,0,2.2,1);P$('cardboard_box_01',22.9,0,2.25,.4);P$('cardboard_box_01',22.88,.33,2.27,.1);P$('ornate_mirror_01',1.9,1.5,.03,0,{mid:1});if(!o)box(13,.005,1.3,25.6,.01,1.2,M('tapis',0xff9a80),{cast:false});else for(let i=0;i<16;i++){const q=cyl(rnd()*26,rnd()*2,rnd()<.5?.05:2.55,.03+rnd()*.05,.05,1.2+rnd(),M('chair',0x9a5048,80),{rz:(rnd()-.5)*2})}
P$('vintage_cabinet_01',24.6,0,2.33,PI,{fit:[1.6,1.9,.42]});solid(24.6,2.4,1.6,.4,1.9);
// loge
if(!o){table(3,-3.6,1.5,.7);chair(3,-3,PI);shelf(5.75,-2.5,.4,1.8);bed(1.7,-3.4,.9,1.9);win(3.5,-4.68,0);box(1.05,1.2,-1.2,.05,.7,.9,B);for(let i=0;i<8;i++)box(1.1,1.35+(i>3?.25:0),-1.5+i%4*.2,.02,.1,.03,flat(0x9a8850,{sh:60}));
pickupDoc('rapport',2.6,.75,-3.6);pickupDoc('lettre',3.4,.75,-3.7);
pickup('cle12',1.2,1.35,-1.1,key(),'Prendre une clé',async()=>{give('cle12');await say(['Une seule clé au tableau : appartement 12.'])});heals('s4',5.3,.02,-4.3)}
// 12
sofa(8,-3,PI/2);table(9.7,-3.1,1,.6,.45);shelf(12.7,-4.5,.4,2);bed(11.3,-5.1,1.3,2);W.cols.at(-1);win(8.6,-6.18,0);P$('painted_wooden_cabinet',7.55,0,-5.75,0,{fit:[1,.7,.5]});solid(7.55,-5.7,1,.6,.7);P$('Television_01',7.5,.7,-5.72,.25);P$('Barrel_01',12.6,0,-.7,1);solid(12.6,-.7,.5,.5,.9);
if(!o){pickupDoc('photo',9.7,.46,-3.1);foe('i1','noye',11.6,-2.4);{const g=new T.Group(),q=model('service_pistol',{only:/_a$/,mid:1,fit:[.215,0,0],uni:1});q.rotation.x=PI/2;g.add(q);pickup('pistolet',11.2,.54,-4.8,g,'Prendre le pistolet',async()=>{give('pistolet');S.clip=8;S.ammo+=4;S.weapon='pistolet';await say(['Un pistolet sous l\'oreiller. Chargé.',touch?'Maintenir « Viser », puis « Frapper » pour tirer. Le sac permet de changer d\'arme.':'Clic droit pour viser, clic gauche pour tirer. Le sac (I) permet de changer d\'arme, ou les touches 1 et 2.'])})}}
// 14
sofa(19.6,-3.2,-PI/2);table(17.8,-3.2,.8,1.1,.45);win(20.48,-1.4,-PI/2);shelf(14.3,-3.6,.4,1.6);chair(16.2,-1.4,.5);
P$('vintage_grandfather_clock_01',18.2,0,-5.98,0);solid(18.2,-6,.6,.4,2.1);{const f=new T.Mesh(new T.CircleGeometry(.125,32),label('XII\n\nVI',128,128,{bg:'#cfc7ae',fg:'#221c14',f:24}));add(f,18.2,1.8,-5.765);const h=(l,a,w)=>{const q=new T.Mesh(new T.PlaneGeometry(w,l),flat(0x14100c));q.geometry.translate(0,l/2-.01,0);add(q,18.2,1.8,-5.76);q.rotation.z=-a};h(.07,(o||S.flags.pend?5.17:5.67)*PI/6,.012);h(.1,(o||S.flags.pend?10:40)*PI/30,.008)}
if(!o){for(const [x,z] of [[15.2,-6.17],[20.47,-4.4]])plane(x+(x<16?1.6:0),1.6,z,.5,.4,label('Léo et moi',160,128,{bg:'#b3a98c',fg:'#4a3a2a',f:22}),x<16?0:-PI/2);
inter(18.2,1.6,-5.8,()=>'Examiner la pendule',async()=>{if(S.flags.pend){await say(['17 h 10. Elle s\'est arrêtée.']);return}await say(['Une phrase gravée dans le bois :','« Ni l\'heure que tu as dite, ni l\'heure où l\'eau s\'est tue. L\'heure où tu étais là. »']);const h=await clock();if(!h)return;if(h===510){S.flags.pend=1;S.stage=3;snd.clang();const d=W.doors.find(q=>q.id==='ch');await say(['Dix-sept heures dix.','...J\'avais oublié que c\'était moi qui tenais l\'appareil.']);openDoor(d);objective('La porte de la chambre de Léo est ouverte.');save()}else{snd.lock();S.stage=max(S.stage,2);await say([h===540?'17 h 40. L\'heure du rapport. L\'aiguille revient toute seule en arrière.':h===525?'17 h 25. L\'heure de la montre. Trop tard, déjà.':'Rien. Le balancier hésite, puis reprend.'])}},{r:1.6})}
// chambre
bed(19.7,-9.2,1,1.9);table(16.6,-9.95,1.2,.6);chair(16.6,-9.3,PI);shelf(14.3,-8.6,.4,1.2,1.3);win(18,-10.38,0);for(let i=0;i<5;i++)ball(.07,[C,flat(0xa08a30),flat(0x5a2a22)][i%3],17+rnd()*2,.07,-7.4-rnd()*1.5,world);
if(!o)inter(19.2,.7,-9,()=>'S\'asseoir sur le lit',async()=>{await say(['Son oreiller est mouillé.','Le téléphone sonne dans ma poche. Il est éteint depuis ce matin.']);snd.voice(12);await say(['« Tu étais là. »']);setMode('text');snd.siren();P.lamp=false;shake=.6;await wait(2600);await fade(1);await wait(3500);P.lamp=true;S.stage=4;for(const k of Object.keys(S.flags))if(k.startsWith('open_')||k.startsWith('try_'))delete S.flags[k];go('autre',[18.2,-8.4,-PI/2-.4],'Ce n\'est plus la chambre. C\'est ce qu\'il y a dessous.')},{r:1.7});
// laverie
const washer=x=>{const w=o?me:flat(0xb9bdb8,{sh:60});box(x,.02,7.9,.72,.93,.68,w);solid(x,7.9,.75,.7,.95);box(x,.95,7.9,.75,.03,.7,w);box(x,.78,7.55,.72,.15,.03,flat(0x5c6264,{sh:40}));cyl(x+.24,.83,7.52,.03,.03,.04,flat(0xc0c0b8),{rx:PI/2,n:16});const t=new T.Mesh(new T.TorusGeometry(.2,.032,12,32),flat(0x8a8f90,{sh:60,me:1}));add(t,x,.44,7.54);const c=new T.Mesh(new T.SphereGeometry(.19,24,14,0,PI*2,0,PI/2),flat(0x040607,{sh:120}));add(c,x,.44,7.55);c.rotation.x=-PI/2;c.scale.y=.45};for(let i=0;i<4;i++)washer(1.6+i*.85);
table(6.8,5,.8,1.8);W.pools(4,6,1.1);W.pools(2.8,4.6,.7);W.pools(6,7.2,.8);P$('metal_trash_can',1.75,0,4.3,1.5,{});solid(1.5,4.3,.7,1.2,.8);
if(!o){foe('i2','noye',5.8,6.8);pickupDoc('montre',3.3,.97,7.8);pickup('cle14',6.8,.75,4.6,key(),'Prendre une clé',async()=>{give('cle14');await say(['Le double de l\'appartement 14.','Toujours au même endroit.'])});heals('s5',6.9,.75,5.6)}
// 13
sofa(14.4,5,-PI/2);table(10.2,7.2,1.4,.8);shelf(9.3,4.4,.4,1.5);if(o){for(let i=0;i<7;i++){const h=2.7-rnd()*.8;cyl(9.8+rnd()*4.6,h,3.4+rnd()*4.4,.008,.008,2.7-h,me);}W.pools(12,5.5,1.4)}
// bains
{const e=o?M('chair',0xc0a090,70):flat(0xc4c4ba,{sh:70}),pf=[[.0,.1],[.55,.1],[.72,.3],[.82,.58],[.88,.6],[.88,.56],[.78,.3],[.6,.04],[0,.04]].map(q=>new T.Vector2(...q)),t=new T.Mesh(new T.LatheGeometry(pf,40),e);t.material.side=T.DoubleSide;t.scale.z=.45;t.castShadow=t.receiveShadow=true;add(t,17,0,6.25);solid(17,6.25,1.75,.8,.6);W.pools(17,6.25,.7).position.y=.5;}{const b=new T.Mesh(new T.LatheGeometry([[0,.0],[.12,.01],[.26,.1],[.3,.17],[.27,.17],[.22,.11],[0,.04]].map(q=>new T.Vector2(...q)),32),new T.MeshStandardMaterial({color:o?0x7a6a60:0xb8b8ac,roughness:.25,side:T.DoubleSide}));b.scale.x=.8;b.castShadow=b.receiveShadow=true;add(b,19.72,.68,4.4);solid(19.72,4.4,.45,.55,.9);cyl(19.9,.84,4.4,.012,.012,.14,flat(0xb0b0a8,{sh:60,me:1}));}cyl(19.75,0,4.4,.06,.09,.7,flat(0x9a9a90));P$('ornate_mirror_01',19.97,1.6,4.4,-PI/2,{mid:1,fit:[0,.95,0],uni:1});
inter(19.7,1.4,4.4,()=>'Regarder le miroir',async()=>say(o?['Dans le miroir, il y a un petit garçon à ma place.','Il lève la main. Je ne lève pas la mienne.']:['J\'ai l\'air fatigué. J\'ai cet air-là depuis cinq ans.']));
if(!o){heals('k1',17,.58,6.2,'kit');bullets('b1',16.3,.02,3.2,6);inter(-6,1.1,1.3,()=>'Sortir',async()=>say(['Pas maintenant. J\'y suis presque.']));W.lights=[[2,2.3,1.3,0xffcf90,4,1],[15,2.3,1.3,0xc8d8c0,3,2],[3.4,1.6,-3.5,0xffb870,4]];
box(26.05,0,1.3,.1,2.3,1.5,M('rouille'));inter(25.9,1.1,1.3,()=>'Examiner la grille',async()=>say(['L\'escalier est condamné. Des soudures toutes fraîches.']));
W.mark=()=>S.items.cle14||S.flags.open_a14?[17,-3]:null;
W.intro=S.flags.immIn?null:async()=>{S.flags.immIn=1;S.stage=max(S.stage,2);objective('Entrer dans l\'appartement 14.')}}
else{W.lights=[[4,2.2,1.3,0xff8a58,4,1],[20,2.2,1.3,0xff8450,4,2],[25.4,1.9,1.3,0xffc080,6]];
foe('o1','noye',8,1.5);foe('o2','noye',9,-1.8);foe('o3','noye',3,4);foe('o4','noye',6.6,7.4);foe('t1','temoin',21.8,2);foe('t2','temoin',10,4.2);foe('o5','noye',14,7.4);
pickupDoc('mur',14.52,1.25,-3.6);pickupDoc('registre',10.4,.75,7.2);heals('s6',16.7,.75,-9.9);heals('s7',-4.8,.48,3.6);heals('k2',17,.58,6.2,'kit');bullets('b2',17.8,.46,-3.2,6);bullets('b3',12.2,.55,-4.7,6);bullets('b4',19.6,.02,3.1,6);
const got=async(k,l)=>{give(k);await say(l);const n=['corde','rame','chaussure'].filter(q=>S.flags['got_'+q]).length;if(n===2&&!S.flags.pas){S.flags.pas=1;spawnPas();await say(['Des chaînes. Dans le hall.','Quelque chose de très grand traîne quelque chose de très lourd.'])}if(n===3)objective('Rapporter les trois objets à la porte au bout du couloir.');else objective(`Trouver les trois objets (${n} sur 3).`);save()};
{const g=new T.Group();for(let i=0;i<4;i++){const t=new T.Mesh(new T.TorusGeometry(.16-i*.01,.022,6,16),flat(0x8a7a58));t.rotation.x=PI/2;t.position.y=.03+i*.035;g.add(t)}pickup('corde',9.7,.46,-3.1,g,'Prendre le cordage',()=>got('corde',['Un cordage, lové avec soin.','Il pendait à côté de moi, sur la rive.']))}
{const g=new T.Group();box(0,0,0,.18,.03,.5,M('bois'),{p:g});cyl(0,0,.5,.02,.02,.6,M('bois'),{p:g,rx:PI/2});pickup('rame',9.9,.76,7.1,g,'Prendre la rame',()=>got('rame',['Une rame brisée.','Il y avait une barque. Il y avait une rame.']))}
{const g=new T.Group();box(0,0,0,.08,.07,.19,flat(0xa03a28),{p:g});box(0,.05,-.05,.075,.06,.09,flat(0xa03a28),{p:g});pickup('chaussure',5.02,.97,-0+7.8,g,'Prendre la chaussure',()=>got('chaussure',['La machine numéro cinq. Il n\'y en avait que quatre.','Sa chaussure gauche.']));washer(5)}
box(26.05,0,1.3,.12,2.5,1.9,M('chair',0xd0b0a0,80,{bump:7}));['corde','rame','chaussure'].forEach((k,i)=>{cyl(25.95,1.6,.75+i*.55,.02,.02,.16,me,{rz:1.3})});plane(25.98,2.12,1.3,1.5,.34,label('CE QUE TU N\'AS PAS LANCÉ, PAS PRIS, PAS RATTRAPÉ',900,150,{bg:'#3a1410',fg:'#d8b8a0',f:31}),-PI/2);
inter(25.9,1.2,1.3,()=>'Examiner les crochets',async()=>{const n=['corde','rame','chaussure'].filter(k=>S.items[k]).length;if(n<3){await say(['Trois crochets, et une phrase : « Ce que tu n\'as pas lancé, pas pris, pas rattrapé. »',n?`J'en ai ${n}. Il en manque.`:'Trois objets. Ils sont quelque part dans ces appartements.']);objective(`Trouver les trois objets (${n} sur 3).`);return}for(const k of ['corde','rame','chaussure'])S.items[k]=0;snd.clang();await say(['La corde. La rame. La chaussure.','La porte respire, puis s\'ouvre sur de l\'eau.']);go('lac',[0,8,PI])},{r:1.6});W.mark=()=>[25.4,1.3];
function spawnPas(){const f=new Foe('pas','pass',-4.6,1.3);f.st='chase';snd.clang(f.x,f.z)}if(S.flags.pas)spawnPas();
W.intro=S.flags.autIn?null:async()=>{S.flags.autIn=1;await say(['Les murs sont mouillés. Et tièdes.','Il y a une porte au bout du couloir, à l\'est. Elle n\'y était pas avant.']);objective('Atteindre la porte au bout du couloir.')}}}
function pickupDoc(id,x,y,z){const m=papers();add(m,x,y,z);const s=new T.Sprite(glM);s.scale.setScalar(.16);add(s,x,y+.06,z);inter(x,y,z,()=>'Lire',async()=>{await doc(id);if(id==='photo'&&!S.flags.ph){S.flags.ph=1;await say(['Non. Je n\'étais pas encore arrivé, à 17 h 10.'])}},{when:()=>true})}

async function kneel(b){snd.clang(b.x,b.z);await wait(900);if(mode!=='play')return;const i=await choice('Le Passeur s\'agenouille. Sous le filet, une voix d\'enfant : « Quelle heure était-il ? »',['17 h 40. Je suis arrivé trop tard.','17 h 10. J\'étais là. Je n\'ai rien fait.']);
if(i===0){S.stats.lies++;snd.scream(b.x,b.z);await say(['« Non », dit la voix.']);b.hp=9;b.st='chase';b.cd=1.2;shake=.8;if(!W.foes.some(f=>f.id==='l'+S.stats.lies)){const f=foe('l'+S.stats.lies,'noye',b.x>0?-8:8,9);if(f)f.st='chase'}S.ammo+=4;return}
snd.voice(8);await say(['Il t\'a fait signe. Tu as cru qu\'il jouait. Puis tu as su, et tes jambes n\'ont pas bougé.','Le Passeur pose sa rame. Il te tend la chaîne.','Ce n\'est plus la chaîne d\'une barque. C\'est une petite main, froide, qui serre la tienne.'],{keep:1});ending()}
async function ending(){setMode('text');await fade(1);const s=S.stats,den=s.lies*2+s.tem*1.5+(s.kills>=9?2:0),lac=floor(s.listen/3)*1.5+(s.low>70?2:0),par=2+(S.docs.length>=7?1:0)+(s.lies?0:1);const k=den>par&&den>=lac?0:lac>par?1:2;
$('et').textContent=['Déni','Le lac','Pardon'][k];$('eb').textContent=['Tu te réveilles dans la voiture, moteur allumé. Il fait beau. Tu ne sais plus pourquoi tu es venu.\n\nTon téléphone vibre. Un nouveau message.\n« Adrien ? C\'est Léo. »',
'Tu as écouté sa voix jusqu\'à ne plus entendre la tienne.\n\nL\'eau t\'arrive aux genoux, puis à la taille. Elle n\'est pas si froide. Quelqu\'un, au bout du ponton, te fait signe.\n\nCette fois, tu lui réponds.',
'Tu appelles la gendarmerie depuis la cabine de la rue des Thermes. Tu donnes ton nom, puis l\'heure. La vraie.\n\nQuand tu raccroches, le brouillard s\'est un peu levé. On voit l\'autre rive.\n\nLe téléphone n\'a plus aucun message.'][k];
const m=floor(s.time/60);$('es').textContent=`${m} min ${String(floor(s.time%60)).padStart(2,'0')} s. Message écouté ${s.listen} fois, ${s.kills} créatures tuées, ${S.docs.length} papiers lus sur 8. Il existe trois fins. Fin de la démo : la suite se passe à l'hôtel du lac.`;try{localStorage.removeItem('rem-save')}catch{}W.snd={mus:1,wind:.1};world.clear();W.foes=[];W.inter=[];setMode('end');unlock();show('end')}

// ───────── Chargement d'une zone
const hero={r:null};
function build(id){world.traverse(o=>{o.geometry?.dispose()});world.clear();W={id,rooms:[],doors:[],cols:[],inter:[],foes:[],upd:[],lights:[],t:0};G_();AREAS[id]();world.traverse(o=>{if(o.isMesh)o.matrixAutoUpdate=true});scene.fog.color.set(W.fogc);scene.fog.density=W.fogd;scene.background.set(W.fogc);hemi.color.set(W.amb[0]);hemi.groundColor.set(W.amb[1]);hemi.intensity=W.amb[2];post.uniforms.sat.value=W.sat;env(id,...W.env);air.dens.value=W.fogd;air.patch.value=calm?W.patch*.5:W.patch;air.beam.value=W.beam;air.amb.value.set(W.fogc).multiplyScalar(2.2);post.uniforms.tint.value.setRGB(...W.tint);
pts.forEach((p,i)=>{const l=i<3&&W.lights[i];p.intensity=0;p.userData.l=l;if(l){p.position.set(l[0],l[1],l[2]);p.color.set(l[3])}});
if(W.parts){const n=calm?80:320,g=new T.BufferGeometry(),a=new Float32Array(n*3);for(let i=0;i<n*3;i++)a[i]=rnd()*12;g.setAttribute('position',new T.BufferAttribute(a,3));W.pt=new T.Points(g,new T.PointsMaterial({color:W.parts[2],size:W.open?.02:.011,map:glT,transparent:true,opacity:.75,depthWrite:false}));W.pt.frustumCulled=false;world.add(W.pt)}}
async function load(id,pos,line){build(id);S.area=id;Object.assign(P,{x:pos[0],z:pos[1],yaw:pos[2],v:0,inv:0,stun:0,atk:0,dead:0,aim:false,rel:0});cam$.yaw=P.yaw;cam$.pitch=-.05;cam$.cine=null;snap=true;stat=0;hurtFx=0;busy=false;save();setMode('text');step(0);await wait(150);await fade(0);if(line)await say([line]);setMode('play');if(W.intro)await W.intro();setMode('play');if(S.obj)objective(S.obj)}
async function go(id,pos,line){setMode('text');await fade(1);await load(id,pos,line)}
let snap=true;

// ───────── Entrées
const keys=new Set(),mv={x:0,y:0};let touch=matchMedia('(pointer:coarse)').matches,atkQ=false,mAim=false,mode2='';
document.body.classList.toggle('t',touch);
const DIR={KeyW:[0,1],ArrowUp:[0,1],KeyS:[0,-1],ArrowDown:[0,-1],KeyA:[-1,0],ArrowLeft:[-1,0],KeyD:[1,0],ArrowRight:[1,0]};
function act(k){if(mode!=='play'||P.dead)return;if(k==='use')use();if(k==='atk')atkQ=true;if(k==='lamp'){P.lamp=!P.lamp;snd.click()}if(k==='inv')openInv();if(k==='map')openMap();if(k==='tel')phone();if(k==='heal')heal(S.items.soda?'soda':'kit');if(k==='rel')reload();if(k==='pause'){setMode('pause');show('pause');unlock()}}
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'&&e.key!=='Escape')return;if(DIR[e.code]||e.code==='Space'||e.key==='Tab')if(mode==='play')e.preventDefault();if(e.repeat)return;if(mode==='text'&&adv&&(e.key==='e'||e.key==='E'||e.key==='Enter'||e.code==='Space')){e.preventDefault();adv();return}
const esc=e.key==='Escape',k=e.key.toLowerCase();if(mode==='doc'&&(esc||k==='e')){e.preventDefault();$('dx').click();return}if((mode==='inv'&&(esc||k==='i'||k==='tab'))||(mode==='map'&&(esc||k==='m'))){document.querySelector('.cl').click();e.preventDefault();return}if(mode==='pause'&&esc){$('pr').click();return}if(mode==='clock'&&esc){$('cq').click();return}
if(mode!=='play')return;keys.add(e.code);keys.add(k);if(k==='1'&&S.items.barre)S.weapon='barre';if(k==='2'&&S.items.pistolet)S.weapon='pistolet';const m={e:'use',enter:'use',' ':'atk',f:'lamp',i:'inv',tab:'inv',m:'map',t:'tel',h:'heal',r:'rel',escape:'pause',p:'pause'}[k];if(m)act(m)});
addEventListener('keyup',e=>{keys.delete(e.code);keys.delete(e.key.toLowerCase())});addEventListener('blur',()=>keys.clear());
const lock=()=>{if(!touch)try{$('c').requestPointerLock?.()?.catch?.(()=>{})}catch{}};
let drag=null;const look=(dx,dy,k)=>{cam$.yaw-=dx*k*set.sen/100;cam$.pitch=clamp(cam$.pitch-dy*k*set.sen/100,-.6,.55);cam$.look=2};
let locked$=false;document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(locked$&&!l&&mode==='play')act('pause');locked$=l});
$('c').addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;if(mode==='text'&&adv){adv();return}if(mode!=='play')return;if(!document.pointerLockElement){lock();drag=[e.clientX,e.clientY]}if(e.button===0)act('atk');if(e.button===2)mAim=true});
$('sub').addEventListener('pointerdown',e=>{if(adv&&!e.target.closest('button'))adv()});
addEventListener('pointerup',e=>{if(e.pointerType==='touch')return;drag=null;if(e.button===2)mAim=false});
addEventListener('mousemove',e=>{if(mode!=='play')return;if(document.pointerLockElement)look(clamp(e.movementX,-120,120),clamp(e.movementY,-120,120),.0024);else if(drag){look(e.clientX-drag[0],e.clientY-drag[1],.006);drag=[e.clientX,e.clientY]}});
addEventListener('contextmenu',e=>e.preventDefault());
let sid=null,s0,lid=null,l0;const tb={};
addEventListener('touchstart',e=>{if(!touch){touch=true;document.body.classList.add('t')}if(mode==='text'&&adv&&!e.target.closest('button')){adv();return}if(mode!=='play')return;for(const t of e.changedTouches){if(t.target.closest('button'))continue;if(t.clientX<innerWidth*.45&&sid===null){sid=t.identifier;s0=[t.clientX,t.clientY];const s=$('stick');s.style.display='block';s.style.left=s0[0]+'px';s.style.top=s0[1]+'px'}else if(lid===null){lid=t.identifier;l0=[t.clientX,t.clientY]}}},{passive:true});
addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(t.identifier===sid){let x=(t.clientX-s0[0])/50,y=(t.clientY-s0[1])/50;const l=max(1,hypot(x,y));x/=l;y/=l;mv.x=x;mv.y=-y;$('stick').firstChild.style.transform=`translate(${x*35}px,${y*35}px)`}if(t.identifier===lid){look(t.clientX-l0[0],t.clientY-l0[1],.007);l0=[t.clientX,t.clientY]}}},{passive:true});
const te=e=>{for(const t of e.changedTouches){if(t.identifier===sid){sid=null;mv.x=mv.y=0;$('stick').style.display='none';$('stick').firstChild.style.transform=''}if(t.identifier===lid)lid=null}};addEventListener('touchend',te);addEventListener('touchcancel',te);
for(const b of document.querySelectorAll('#touch button')){const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();if(k==='run'||k==='aim'){tb[k]=!tb[k];b.classList.toggle('on',tb[k])}else act(k)})}
let near=null;async function use(){if(near&&!busy2){busy2=true;try{const n=near;P.yaw=atan2(n.x-P.x,n.z-P.z);await n.act()}finally{busy2=false}}}let busy2=false;
function reload(){if(S.weapon!=='pistolet'||P.rel>0||S.clip>=8||!S.ammo)return;P.rel=1.1;snd.reload()}

// ───────── Joueur
function pick(range,cone){let b=null,s=9;for(const f of W.foes){if(f.st==='dead'||f.st==='kneel'||f.tm<-1e8)continue;const d=dist(f,P);if(d>range)continue;const a=abs(angd(P.aim?cam$.yaw:P.yaw,atan2(f.x-P.x,f.z-P.z)));if(a>cone&&d>.9)continue;if(!los(P,f))continue;const q=a+d*.06+(f.down?.6:0);if(q<s){s=q;b=f}}return b}
function player(dt){P.inv=max(0,P.inv-dt);P.stun=max(0,P.stun-dt);P.cool=max(0,P.cool-dt);S.stats.time+=dt;if(S.hp<40)S.stats.low+=dt;
let x=mv.x,y=mv.y;for(const k in DIR)if(keys.has(k)){x+=DIR[k][0];y+=DIR[k][1]}let l=hypot(x,y);if(l>1){x/=l;y/=l;l=1}
P.aim=!!((mAim||keys.has('c')||tb.aim)&&S.weapon&&P.rel<=0);const run=(keys.has('ShiftLeft')||keys.has('ShiftRight')||tb.run)&&!P.aim;const h=S.hp>70?1:S.hp>40?.88:.74;let sp=(P.aim?.9:run?3.7:1.75)*h*(W.surf==='eau'?.9:1)*l;if(P.stun>0||P.atk>0)sp*=.2;
const tgt=P.aim||P.atk>0?pick(S.weapon==='pistolet'?12:2.6,.7):null;P.tgt=tgt;
if(l>.08){const a=cam$.yaw+atan2(-x,y),d=angd(P.yaw,a);if(!P.aim&&P.atk<=0)P.yaw+=clamp(d,-9*dt,9*dt);P.v=lerp(P.v,sp,min(1,dt*9));P.x+=sin(a)*P.v*dt;P.z+=cos(a)*P.v*dt;const o=P.ph;P.ph+=P.v*dt*(run?2.75:3.5);if(floor(o/PI+.5)!==floor(P.ph/PI+.5))snd.step(W.surf,run,P.x,P.z);
if(cam$.look<=0&&!P.aim)cam$.yaw+=clamp(angd(cam$.yaw,a),-1,1)*dt*(abs(x)>.2?1.1:.5)*(y<-.5?0:1)}else P.v=lerp(P.v,0,min(1,dt*10));
if(P.aim||P.atk>0){const a=tgt?atan2(tgt.x-P.x,tgt.z-P.z):P.aim?cam$.yaw:P.yaw;P.yaw+=clamp(angd(P.yaw,a),-10*dt,10*dt)}
cam$.look=max(0,cam$.look-dt);collide(P,.26);const R=roomAt(P);if(R)S.flags['vu_'+W.id+R.id]=1;
if(P.rel>0){P.rel-=dt;if(P.rel<=0){const n=min(8-S.clip,S.ammo);S.clip+=n;S.ammo-=n}}
if(atkQ){atkQ=false;if(P.cool<=0&&P.stun<=0&&P.rel<=0){if(S.weapon==='pistolet'&&P.aim){if(S.clip>0){S.clip--;P.cool=.55;P.rec=1;snd.gun();shake=max(shake,.3);pts[3].position.set(P.x+sin(P.yaw)*.7,1.4,P.z+cos(P.yaw)*.7);pts[3].color.set(0xffc070);pts[3].intensity=30;const t=pick(12,.22)||tgt;if(t)t.hit(t.type==='pass'?2.4:2.1);for(const f of W.foes)if(dist(f,P)<14&&f.type==='noye')f.alert()}else{snd.click();if(S.ammo)reload();P.cool=.3}}
else if(S.weapon==='pistolet'){P.atk=.5;P.cool=.75;P.kind=1;P.done=false}else if(S.weapon==='barre'){P.atk=.72;P.cool=.95;P.kind=0;P.done=false;snd.swing()}}}
if(P.atk>0){P.atk-=dt;if(!P.done&&P.atk<(P.kind?.25:.36)){P.done=true;const t=pick(P.kind?1.4:1.85,1.1);if(t){t.hit(P.kind?.5:1.25);shake=max(shake,.25)}else if(!P.kind&&ray(P.x,P.z,P.x+sin(P.yaw)*1.1,P.z+cos(P.yaw)*1.1,1.2)<1)snd.clang(P.x,P.z)}}
near=null;let bd=9;for(const i of W.inter){if(i.off||(i.when&&!i.when()))continue;const d=hypot(i.x-P.x,i.z-P.z);if(d>i.r)continue;const a=abs(angd(P.yaw,atan2(i.x-P.x,i.z-P.z)));if(a>1.5&&d>.6)continue;const k=max(0,d-.45)/(d||1);if(ray(P.x,P.z,lerp(P.x,i.x,k),lerp(P.z,i.z,k),2.05)<1)continue;const q=d+a*.4;if(q<bd){bd=q;near=i}}
const H=$('hint');if(near&&!P.aim){const t=near.lab();if(H.dataset.t!==t){H.dataset.t=t;H.textContent='';const b=document.createElement('b');b.textContent=touch?'':'E  ';H.append(b,t)}H.style.display='block'}else H.style.display='none';
$('ammo').style.display=P.aim&&S.weapon==='pistolet'?'block':'none';$('ammo').textContent=P.rel>0?'…':S.clip+' / '+S.ammo}
function pose(dt){const r=hero.r,t=W.t,run=clamp((P.v-1.9)/1.6,0,1),mvg=clamp(P.v/1.2,0,1),bad=S.hp<=40?1:S.hp<=70?.45:0,k=min(1,dt*14)||1;r.root.position.set(P.x,W.surf==='eau'?-.08:0,P.z);r.root.rotation.set(0,P.yaw,0);r.root.visible=!(mode==='title');
walk(r,P.ph,mvg*lerp(.42,.72,run));if(bad){r.hR.rotation.x*=1-bad*.45;r.spine.rotation.z=sin(P.ph)*.09*bad*mvg}else r.spine.rotation.z=sin(P.ph)*.02*mvg;
r.spine.rotation.x=.03+run*.2+bad*.2+sin(t*(1.6+bad*1.6))*.012*(1+bad*2)-(P.stun>0?.3:0);r.spine.rotation.y=sin(P.ph)*.07*mvg;
const s=sin(P.ph)*mvg*lerp(.35,.8,run);let aR=s,aL=-s,eR=-.18-run*1.1,eL=-.18-run*1.1,zR=-.09,zL=.09;const bar=S.weapon==='barre',gun=S.weapon==='pistolet';r.bar.visible=bar;r.gun.visible=gun;if(bad>.9&&!P.aim){aL=-.5;eL=-1.6;zL=-.25}if(bar&&!run)eR=-.45;
if(P.aim&&gun){aR=-1.42-cam$.pitch*.6-P.rec*.25;eR=-.12;aL=-1.2;eL=-.45;zR=.30;zL=-.52}else if(P.aim&&bar){aR=-1.1;eR=-1.5;aL=-1.0;eL=-1.2;zR=.1;zL=-.35}
if(P.rel>0){aR=-.9;eR=-1.2;aL=-.8;eL=-1.35;zL=-.4}
if(P.atk>0){const q=1-P.atk/(P.kind?.5:.72);const u=q<.45?q/.45:1-(q-.45)/.55;aR=q<.45?lerp(-.4,-2.7,sm(u)):lerp(-.25,-2.7,sm(clamp(1-(q-.45)*4,0,1)));eR=q<.45?-1:-.15;aL=aR*.8;eL=eR;zL=-.4;r.spine.rotation.y+=q<.45?-.35*u:.35*u;r.spine.rotation.x+=q<.45?-.12:.28*u}
P.rec=max(0,P.rec-dt*5);for(const [j,a,z] of [['aR',aR,zR],['aL',aL,zL]]){r[j].rotation.x=lerp(r[j].rotation.x,a,k);r[j].rotation.z=lerp(r[j].rotation.z,z,k)}r.eR.rotation.x=lerp(r.eR.rotation.x,eR,k);r.eL.rotation.x=lerp(r.eL.rotation.x,eL,k);
r.fingR.rotation.z=lerp(r.fingR.rotation.z,(bar||gun)?1.4:.3,k);r.fingL.rotation.z=lerp(r.fingL.rotation.z,P.aim?-1.3:-.3,k);r.wR.rotation.x=0;r.chest.rotation.y=-r.spine.rotation.y*.5;let hy=0,hx=0;if(near&&!P.aim){hy=clamp(angd(P.yaw,atan2(near.x-P.x,near.z-P.z)),-1,1);hx=clamp((1.5-near.y)*.45,-.3,.5)}else hy=clamp(angd(P.yaw,cam$.yaw),-.6,.6)*.5;r.head.rotation.y=lerp(r.head.rotation.y,hy,min(1,dt*5));r.head.rotation.x=lerp(r.head.rotation.x,hx,min(1,dt*5));
if(P.dead){P.dead=min(1,P.dead+dt*1.3);r.root.rotation.x=sm(P.dead)*1.45;r.root.position.y=.12*P.dead}r.le.visible=P.lamp;r.root.updateMatrixWorld();
const f=V(sin(P.yaw),0,cos(P.yaw)),pt=clamp(cam$.pitch,-.4,.4);spot.position.set(P.x+f.x*.32+cos(P.yaw)*.1,1.32,P.z+f.z*.32-sin(P.yaw)*.1);const ly=angd(P.yaw,cam$.yaw),w=clamp(ly,-.5,.5)*.6;spot.target.position.set(P.x+sin(P.yaw+w)*6,1.1+pt*5,P.z+cos(P.yaw+w)*6);{const D=ray(P.x,P.z,P.x+sin(P.yaw+w)*7,P.z+cos(P.yaw+w)*7,1.2)*7;bounce.position.set(P.x+sin(P.yaw+w)*max(.6,D-.7),1.35,P.z+cos(P.yaw+w)*max(.6,D-.7));bounce.intensity=spot.intensity*(W.H<4?.075:W.open?0:.03)/(1+D*.12)}spot.intensity=lerp(spot.intensity,P.lamp&&mode!=='title'?W.lamp*clamp(.3+.7*(min(9,...W.foes.filter(f=>abs(angd(P.yaw,atan2(f.x-P.x,f.z-P.z)))<.8).map(f=>dist(f,P)))-.8)/3.5,.3,1)*(stat>.55&&rnd()<.12?.35:1):0,.6)}
const cp=V(0,0,0),cl=V(0,0,0);
function camera(dt){let p,l;if(mode==='title'){p=V(-.6+sin(W.t*.06)*.35,1.15,-10.2);l=V(cam.aspect>1?5.2:2,cam.aspect>1?1.5:.6,0)}else if(cam$.cine){p=cam$.cine.p;l=cam$.cine.l}
else{const ind=W.H<4,d=P.aim?1.05:ind?1.5:1.85,y=cam$.yaw,s=P.aim?.38:.42,fx=sin(y),fz=cos(y),rx=-cos(y),rz=sin(y);const ax=P.x,az=P.z,bx=ax+rx*s,bz=az+rz*s,t0=ray(ax,az,bx,bz,1.7,.12),cx=lerp(ax,bx,t0),cz=lerp(az,bz,t0),e=cos(cam$.pitch)*d,t=ray(cx,cz,cx-fx*e,cz-fz*e,1.7,.14),q=max(.35,e*t);cam$.d=lerp(cam$.d,q,q<cam$.d?1:min(1,dt*4));const D=cam$.d;p=V(cx-fx*D,clamp(1.56-sin(cam$.pitch)*d+(1-t)*.1,.4,W.H-.2),cz-fz*D);l=V(cx+fx*3,1.45+sin(cam$.pitch)*3.2,cz+fz*3)}
const k=snap||mode==='title'||cam$.cine?1:min(1,dt*16);if(snap||k===1){cp.copy(p);cl.copy(l);snap=false}else{cp.lerp(p,k);cl.lerp(l,min(1,dt*20))}
shake=max(0,shake-dt*1.4);const j=calm?0:shake*.05;cam.position.set(cp.x+(rnd()-.5)*j,cp.y+(rnd()-.5)*j,cp.z+(rnd()-.5)*j);cam.lookAt(cl);if(hero.r)hero.r.root.visible=mode!=='title'&&(cam$.d>.5||!!cam$.cine)}
let hb=0;
function step(dt){W.t+=dt;if(mode==='play'){player(dt);if(mode==='play')for(const f of [...W.foes])f.update(dt)}else for(const f of W.foes)f.pose(dt);for(const u of W.upd)u(dt);pose(dt);camera(dt);
let s=0;for(const f of W.foes)if(f.st!=='dead'&&f.tm>-1e8)s=max(s,1-dist(f,P)/(f.type==='pass'?15:11));stat=lerp(stat,mode==='play'?max(0,s):0,min(1,dt*4));
hurtFx=max(0,hurtFx-dt*.9);const low=clamp((70-S.hp)/70,0,1);post.uniforms.hurt.value=max(hurtFx*1.2,low*(.75+.25*sin(W.t*5)));post.uniforms.dis.value=calm?0:clamp(hurtFx*.9+max(0,stat-.45)*.8,0,1.2);post.uniforms.ex.value=set.lum/100*(W.ex||1.4);
if(mode==='play'&&S.hp<=40&&(hb-=dt)<0){hb=.95;snd.heart()}
pts.forEach((p,i)=>{if(i===3){p.intensity=max(0,p.intensity-dt*300);return}const l=p.userData.l;p.intensity=l?l[4]*(l[5]?(vn(W.t*(calm?1:7)+i*9,1,64,3)>.24?1:.25):1):0});
if(W.pt){const a=W.pt.geometry.attributes.position,v=W.parts,c=cam.position;for(let i=0;i<a.count;i++){let y=a.getY(i)+(W.other?v[0]*.35:-v[0]*.4)*dt,x=a.getX(i)+sin(W.t*.5+i)*v[1]*dt;y=((y%5)+5)%5;a.setY(i,y);a.setX(i,(((x-c.x)%12)+12)%12+c.x-6);const z=a.getZ(i);a.setZ(i,(((z-c.z)%12)+12)%12+c.z-6)}a.needsUpdate=true}
if(objT>0&&mode==='play'&&(objT-=dt)<=0)$('obj').style.opacity=0;snd.tick()}
function draw(){spot.updateMatrixWorld();air.spotPos.value.copy(spot.position);air.spotDir.value.copy(spot.target.position).sub(spot.position).normalize();air.spotCol.value.copy(spot.color).multiplyScalar(spot.intensity);air.cone.value.set(cos(spot.angle),cos(spot.angle*(1-spot.penumbra)));pts.slice(0,3).forEach((p,i)=>{air.pp.value[i].copy(p.position);air.pc.value[i].copy(p.color).multiplyScalar(p.intensity)});paint(spot)}
let last=0;function loop(t){requestAnimationFrame(loop);const raw=t-last,dt=min(.05,raw/1000||0);last=t;if(document.hidden||self.__hold)return;if(mode!=='pause')step(dt);draw();if(raw>0)pace(raw)}

// ───────── Menus et démarrage
$('vol').value=set.vol;$('sen').value=set.sen;$('lum').value=set.lum;for(const k of ['vol','sen','lum'])$(k).oninput=e=>{set[k]=+e.target.value;try{localStorage.setItem('rem-set',JSON.stringify(set))}catch{}if(snd.ok)snd.tick()};
$('pr').onclick=()=>{show('pause',false);setMode('play');lock()};
async function toTitle(){for(const i of ['pause','end'])show(i,false);setMode('title');await fade(1);S=fresh();build('rue');P.x=0;P.z=-6;let sv=null;try{sv=localStorage.getItem('rem-save')}catch{}$('bcont').hidden=!sv;show('title');$('obj').style.opacity=0;await fade(0)}
$('pq').onclick=$('eq').onclick=toTitle;
$('bnew').onclick=async()=>{snd.init();lock();show('title',false);setMode('text');await fade(1);S=fresh();
await say(['Il y a cinq ans, mon frère Léo s\'est noyé dans le lac de Valombre.','Ce matin, il m\'a laissé un message.'],{keep:1});snd.voice(12);await say(['« Adrien ? C\'est Léo. Je t\'attends à l\'hôtel du lac. Tu sais lequel. »'],{keep:1});
S.obj=touch?'Glisser à gauche pour marcher, à droite pour regarder. Remonter la rue.':'ZQSD pour marcher, souris pour regarder, Maj pour courir, E pour agir. Remonter la rue.';await load('rue',[-.6,-3,PI])};
$('bcont').onclick=async()=>{snd.init();lock();try{S=Object.assign(fresh(),JSON.parse(localStorage.getItem('rem-save')))}catch{return}show('title',false);setMode('text');await fade(1);await load(S.area,S.pos)};
$('load').textContent='Chargement… 0 %';textures();{let n=0;const q=[...files];await Promise.all([...Array(8)].map(async()=>{while(q.length){const f=q.shift();await f();$('load').textContent=`Chargement… ${++n*100/files.length|0} %`}}))}W={foes:[],t:0,surf:'dur'};hero.r=adrien();scene.add(hero.r.root);build('rue');P.x=0;P.z=-6;
let sv0=null;try{sv0=localStorage.getItem('rem-save')}catch{}$('bcont').hidden=!sv0;$('load').textContent='Ton frère est mort il y a cinq ans. Ce matin, il t\'a appelé.';$('tnav').hidden=false;$('fade').style.opacity=0;requestAnimationFrame(loop);
self.remanence={get S(){return S},get W(){return W},get mode(){return mode},P,cam$,keys,step,draw,go,load,act,use,snd,nav,pick,get near(){return near},adv:()=>adv&&adv(),set q(v){atkQ=v}};
