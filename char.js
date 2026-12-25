// Personnages : maillages MakeHuman (CC0) convertis, squelette de 22 os
import * as T from 'three';
const BASE='assets/c/';
export async function bmp(url,srgb,flip=true){const b=await (await fetch(url)).blob();const i=await createImageBitmap(b,{imageOrientation:flip?'flipY':'none',premultiplyAlpha:'none',colorSpaceConversion:'none'});const t=new T.Texture(i);t.flipY=false;t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t}
const LOOK={
adrien:{skin:['adrien_skin',null,.52],coat:['adrien_coat','casual5_n',.82],shoes:['shoes',null,.45],hair:['hair2',null,.6],brow:['brow',null,.7],eyes:['eye',null,.12]},
noye:{skin:['noye_skin',null,.36],coat:['noye_coat','casual1_n',.52],hair:['hair4',null,.25],eyes:['eye_dead',null,.1]},
temoin:{skin:['temoin_skin',null,.42],coat:['temoin_coat',null,.6],shoes:['shoes',null,.3],eyes:['eye_dead',null,.08]},
passeur:{skin:['passeur_skin',null,.3],coat:['passeur_coat','work_n',.35],shoes:['shoes',null,.4]}};
const lib={};
export async function loadHuman(k){const ab=await (await fetch(BASE+k+'.bin')).arrayBuffer(),hl=new DataView(ab).getUint32(0,true),H=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,4,hl))),B=4+hl;const L=lib[k]={H,parts:[]};
await Promise.all(H.meshes.map(async m=>{let o=B+m.o;const g=new T.BufferGeometry(),n=m.n,at=(N,C,s,nm,z)=>{g.setAttribute(nm,new T.BufferAttribute(new C(ab,o,N),s,z));o+=N*C.BYTES_PER_ELEMENT};at(n*3,Float32Array,3,'position');at(n*2,Float32Array,2,'uv');at(n*3,Int8Array,3,'normal',true);o+=(4-n*3%4)%4;at(n*4,Uint8Array,4,'skinIndex');at(n*4,Uint8Array,4,'skinWeight',true);g.setIndex(new T.BufferAttribute(new Uint32Array(ab,o,m.i),1));
const [d,nm,r]=LOOK[k][m.t],M=new T.MeshStandardMaterial({map:await bmp(BASE+d+'.webp',true),roughness:r,metalness:0});if(nm){M.normalMap=await bmp(BASE+nm+'.webp');M.normalScale.set(1.3,1.3)}if(m.t==='hair'||m.t==='brow'){M.alphaTest=m.t==='hair'?.42:.3;M.side=T.DoubleSide;M.alphaToCoverage=true}if(m.t==='coat')M.side=T.DoubleSide;L.parts.push({g,M,t:m.t})}));return L}
export function human(k){const L=lib[k],root=new T.Group(),B=L.H.bones,bones=B.map(b=>{const j=new T.Bone();j.name=b[0];return j}),r={root,b:{}};
B.forEach((b,i)=>{const p=b[1];if(p<0){bones[i].position.set(b[2],b[3],b[4]);root.add(bones[i])}else{const q=B[p];bones[i].position.set(b[2]-q[2],b[3]-q[3],b[4]-q[4]);bones[p].add(bones[i])}r.b[b[0]]=bones[i];r[b[0]]=bones[i]});
root.updateMatrixWorld(true);const sk=new T.Skeleton(bones);for(const p of L.parts){const m=new T.SkinnedMesh(p.g,p.M);m.castShadow=p.t!=='brow'&&p.t!=='eyes';m.receiveShadow=true;m.frustumCulled=false;m.name=p.t;root.add(m);m.bind(sk,new T.Matrix4())}
r.hy=B[0][3];r.o={leg:.42*r.hy/.97,shin:0};r.o.shin=r.hy-.06-r.o.leg;return r}
