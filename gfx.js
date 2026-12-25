// Rendu : HDR + MSAA, occlusion ambiante, brume volumétrique éclairée par la lampe, halo, étalonnage
import * as T from 'three';
export const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,coarse=matchMedia('(pointer:coarse)').matches;
export const ren=new T.WebGLRenderer({canvas:document.getElementById('c'),antialias:false,powerPreference:'high-performance'});
ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.setPixelRatio(1);
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.06,90);scene.fog=new T.FogExp2(0,.1);scene.background=new T.Color(0);
const H=T.HalfFloatType,L=T.LinearFilter,mk=(o={})=>new T.WebGLRenderTarget(4,4,{type:H,minFilter:L,magFilter:L,depthBuffer:false,...o});
const rt=mk({depthBuffer:true,samples:coarse?2:4});rt.depthTexture=new T.DepthTexture(4,4,T.UnsignedIntType);
const fx=mk(),B=[0,1,2,3,4].map(()=>mk()),U=[0,1,2,3].map(()=>mk());
const V='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}',sm=(u,f)=>new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:u,vertexShader:V,fragmentShader:'varying vec2 v;\n#include <packing>\n'+f}),u=v=>({value:v});
export const air={spotPos:u(new T.Vector3()),spotDir:u(new T.Vector3()),spotCol:u(new T.Color()),cone:u(new T.Vector2(.8,.9)),dens:u(.1),beam:u(1),amb:u(new T.Color()),patch:u(0),time:u(0),pp:u([0,1,2].map(()=>new T.Vector3())),pc:u([0,1,2].map(()=>new T.Color())),halo:u(1)};
const fm=sm({d:u(rt.depthTexture),iP:u(cam.projectionMatrixInverse),P:u(cam.projectionMatrix),W:u(cam.matrixWorld),r:u(new T.Vector2()),sh:u(null),sM:u(new T.Matrix4()),hs:u(0),...air},`
uniform sampler2D d,sh;uniform mat4 iP,P,W,sM;uniform vec2 r,cone;uniform float hs,dens,beam,patch_,time,halo;uniform vec3 spotPos,spotDir,spotCol,amb,pp[3],pc[3];
vec3 vp(vec2 q){vec4 a=iP*vec4(vec3(q,texture2D(d,q).x)*2.-1.,1.);return a.xyz/a.w;}
float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
void main(){vec3 p=vp(v);vec2 px=1./r;float dl=-p.z;
vec3 dx1=vp(v+vec2(px.x,0.))-p,dx0=p-vp(v-vec2(px.x,0.)),dy1=vp(v+vec2(0.,px.y))-p,dy0=p-vp(v-vec2(0.,px.y));
vec3 n=normalize(cross(abs(dx1.z)<abs(dx0.z)?dx1:dx0,abs(dy1.z)<abs(dy0.z)?dy1:dy0));
vec2 g=mod(gl_FragCoord.xy,4.);float j=fract((g.x*4.+g.y)*.618034+.5/16.);
float ao=0.;float R=.55;for(int i=0;i<12;i++){float a=(float(i)+j)*2.39996,q=sqrt((float(i)+.5)/12.);vec2 o=vec2(cos(a),sin(a))*q*R*P[1][1]*.5/max(dl,.3);o.x*=r.y/r.x;vec3 s=vp(v+o)-p;float l=length(s);ao+=max(0.,dot(n,s/max(l,1e-4))-.12)*smoothstep(R*1.6,R*.2,l);}
ao=clamp(1.-ao/12.*2.5,0.,1.);ao=mix(ao,1.,1.-exp(-dl*dl*dens*dens));
vec3 o=W[3].xyz,w=(W*vec4(p,1.)).xyz-o;float D=length(w);w/=D;float M=min(D,16.),st=M/20.;vec3 c=vec3(0.);
for(int i=0;i<20;i++){float t=(float(i)+j)*st;vec3 q=o+w*t;float N=n3(q*.9+vec3(time*.12,-time*.05,time*.07))*.65+n3(q*2.3-vec3(time*.2,0.,0.))*.35;float de=dens*(.35+1.3*N)*exp(-t*dens*.8);
vec3 l=q-spotPos;float ld=length(l);l/=ld;float co=smoothstep(cone.x,cone.y,dot(l,spotDir));if(co>0.){float s=1.;if(hs>.5){vec4 sc=sM*vec4(q,1.);sc.xyz/=sc.w;if(sc.z<1.)s=step(sc.z-.003,unpackRGBAToDepth(texture2D(sh,sc.xy)));}
float ph=.3+.9*pow(max(0.,dot(-l,w)*.5+.5),3.);c+=spotCol*co*s*ph*de*st*beam/(1.+ld*ld*.35);}
c+=amb*patch_*(N-.5)*dens*exp(-t*dens)*st;}
for(int i=0;i<3;i++){vec3 q=o-pp[i];float b=dot(w,q),h=sqrt(max(dot(q,q)-b*b,.0025));c+=pc[i]*(atan((b+D)/h)-atan(b/h))/h*dens*.05*halo;}
gl_FragColor=vec4(c,ao);}`.replaceAll('patch_','patchy'));fm.uniforms.patchy=air.patch;
const dn=sm({t:u(null),r:u(new T.Vector2()),f:u(0)},`uniform sampler2D t;uniform vec2 r;uniform float f;void main(){vec2 p=.5/r;vec3 c=(texture2D(t,v+p*vec2(1,1)).rgb+texture2D(t,v+p*vec2(-1,1)).rgb+texture2D(t,v+p*vec2(1,-1)).rgb+texture2D(t,v+p*vec2(-1,-1)).rgb)*.25;if(f>.5){float l=max(c.r,max(c.g,c.b));c*=smoothstep(.35,1.6,l);c=min(c,vec3(8.));}gl_FragColor=vec4(c,1.);}`);
const up=sm({t:u(null),b:u(null),r:u(new T.Vector2())},`uniform sampler2D t,b;uniform vec2 r;void main(){vec2 p=1./r;vec3 c=vec3(0.);for(int x=-1;x<2;x++)for(int y=-1;y<2;y++)c+=texture2D(t,v+vec2(x,y)*p).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(c/16.+texture2D(b,v).rgb,1.);}`);
export const post=sm({t:u(rt.texture),fx:u(fx.texture),d:u(rt.depthTexture),bl:u(U[0].texture),r:u(new T.Vector2()),hr:u(new T.Vector2()),s:u(0),hurt:u(0),dis:u(0),sat:u(1),ex:u(1),gr:u(calm?.012:.035),tint:u(new T.Color(1,1,1)),bloom:u(.09)},`
uniform sampler2D t,fx,d,bl;uniform vec2 r,hr;uniform float s,hurt,dis,sat,ex,gr,bloom;uniform vec3 tint;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float lz(vec2 q){return 1./(1.-texture2D(d,q).x+1e-4);}
vec3 aces(vec3 x){x=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*x;x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081);return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*x,0.,1.);}
void main(){vec2 u=v;u.x+=dis*.006*(h(vec2(floor(v.y*90.),floor(s*18.)))-.5);vec2 c=u-.5;float ca=dis*.004+.0006;
vec3 k=vec3(texture2D(t,u+c*ca).r,texture2D(t,u).g,texture2D(t,u-c*ca).b);
float z=lz(u),w=0.;vec4 f=vec4(0.);for(int x=0;x<4;x++)for(int y=0;y<4;y++){vec2 q=u+(vec2(x,y)-1.5)/hr;float e=exp(-abs(lz(q)-z)/z*18.)+1e-3;f+=texture2D(fx,q)*e;w+=e;}f/=w;
k=k*f.a+f.rgb;k+=texture2D(bl,u).rgb*bloom;k*=ex*tint;k=aces(k);k=pow(k,vec3(1./2.2));
float l=dot(k,vec3(.3,.59,.11));k=mix(vec3(l),k,sat);k=mix(k,k*k*(3.-2.*k),.18);
float vg=dot(c,c);k*=1.-vg*.75;k=mix(k,vec3(.22,.012,.008)*(.35+l),clamp(hurt*(vg*2.6),0.,.88));
k+=(h(floor(v*r)+fract(s)*91.7)-.5)*gr*(1.1-l*.5);gl_FragColor=vec4(k,1.);}`);
const qs=new T.Scene(),qm=new T.Mesh(new T.PlaneGeometry(2,2),post),qc=new T.Camera();qm.frustumCulled=false;qs.add(qm);
const pass=(m,o)=>{qm.material=m;ren.setRenderTarget(o);ren.render(qs,qc)};
let scale=1,ema=16,W_=0,H_=0;
export function size(){const w=innerWidth||1,h=innerHeight||1,cap=coarse?1:1.5,k=Math.min(devicePixelRatio,cap)*scale*Math.min(1,Math.sqrt(2.6e6/(w*h*Math.min(devicePixelRatio,cap)**2)));W_=Math.max(8,w*k|0);H_=Math.max(8,h*k|0);ren.setSize(W_,H_,false);cam.aspect=w/h;cam.fov=w<h?66:50;cam.updateProjectionMatrix();rt.setSize(W_,H_);const a=W_>>1,b=H_>>1;fx.setSize(a,b);B.forEach((q,i)=>q.setSize(Math.max(1,a>>i),Math.max(1,b>>i)));U.forEach((q,i)=>q.setSize(Math.max(1,a>>i),Math.max(1,b>>i)));post.uniforms.r.value.set(W_,H_);post.uniforms.hr.value.set(a,b);fm.uniforms.r.value.set(a,b)}
addEventListener('resize',size);size();
// Résolution adaptée à la puissance de l'appareil
let cool=0;export function pace(ms){ema+=(Math.min(ms,80)-ema)*.05;if(--cool>0)return;if(ema>25&&scale>.5){scale=Math.max(.5,scale*.86);cool=90;size()}else if(ema<14.5&&scale<1){scale=Math.min(1,scale*1.08);cool=240;size()}}
export function draw(spot){air.time.value=(performance.now()/1000)%900;post.uniforms.s.value=air.time.value%97;ren.setRenderTarget(rt);ren.render(scene,cam);
const m=spot.shadow.map;fm.uniforms.hs.value=m?1:0;if(m){fm.uniforms.sh.value=m.texture;fm.uniforms.sM.value.copy(spot.shadow.matrix)}pass(fm,fx);
let src=rt.texture;B.forEach((q,i)=>{dn.uniforms.t.value=src;dn.uniforms.f.value=i?0:1;dn.uniforms.r.value.set(q.width,q.height);pass(dn,q);src=q.texture});for(let i=3;i>=0;i--){up.uniforms.t.value=src;up.uniforms.b.value=B[i].texture;up.uniforms.r.value.set(B[i+1].width,B[i+1].height);pass(up,U[i]);src=U[i].texture}pass(post,null)}
// Reflets d'environnement : une voûte peinte par zone
const pm=new T.PMREMGenerator(ren),envs={};
export function env(id,top,mid,low,panels=[],k=1){if(!envs[id]){const s=new T.Scene(),m=new T.Mesh(new T.SphereGeometry(20,24,16),new T.ShaderMaterial({side:T.BackSide,uniforms:{a:u(new T.Color(top)),b:u(new T.Color(mid)),c:u(new T.Color(low))},vertexShader:'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b,c;void main(){gl_FragColor=vec4(p.y>0.?mix(b,a,pow(p.y,.7)):mix(b,c,pow(-p.y,.5)),1.);}'}));s.add(m);for(const [x,y,z,w,h,c,i] of panels){const q=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(c).multiplyScalar(i),side:T.DoubleSide}));q.position.set(x,y,z);q.lookAt(0,0,0);s.add(q)}envs[id]=pm.fromScene(s,.03).texture}scene.environment=envs[id];scene.environmentIntensity=k}
