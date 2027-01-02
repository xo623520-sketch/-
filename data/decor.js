'use strict'
// 初見村裝飾（依定案示意圖）：櫻花樹冠、石板路、花瓣、招牌燈籠、遠景樓閣。只改外觀，不改通行範圍。
function villageDecor(group){
 const T=THREE
 let seed=911
 const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647
 function canvas(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'))
  const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t
 }
 const blossom=canvas(64,64,x=>{
  for(let f=0;f<6;f++){
   const cx=13+rnd()*38,cy=13+rnd()*38
   for(let k=0;k<5;k++){const a=k*1.2566+f;x.fillStyle=['#fff0f5','#ffd0e0','#ffb3cd','#f897bb'][rnd()*4|0];x.beginPath();x.ellipse(cx+Math.cos(a)*5.5,cy+Math.sin(a)*5.5,6,4,a,0,7);x.fill()}
   x.fillStyle='#d95f8a';x.fillRect(cx-1,cy-1,3,3)
  }
 })
 // 貼近鏡頭的花叢不畫，避免擋住角色。
 function petalsMat(size,color){
  const m=new T.PointsMaterial({map:blossom,size,color,alphaTest:.45})
  m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <fog_vertex>','#include <fog_vertex>\n if(-mvPosition.z<5.5)gl_PointSize=0.;')}
  return m
 }
 const mats=[[.5,0xffffff],[.5,0xffd9e8],[.5,0xf7b6d0],[1.5,0xffe3ee]].map(([s,c])=>petalsMat(s,c))
 function cloud(n,clumps){
  const g=new T.BufferGeometry(),p=new Float32Array(n*3)
  for(let i=0;i<n;i++){
   const [cx,cy,cz,r]=clumps[i%clumps.length],a=rnd()*6.283,b=Math.acos(2*rnd()-1),d=r*Math.cbrt(rnd())
   p.set([cx+d*Math.sin(b)*Math.cos(a),cy+d*Math.cos(b)*.62,cz+d*Math.sin(b)*Math.sin(a)],i*3)
  }
  g.setAttribute('position',new T.BufferAttribute(p,3));g.computeBoundingSphere();return g
 }
 const bark=new T.MeshStandardMaterial({color:0x4d322c,roughness:1})
 // 鏡頭和角色之間的樹幹不畫。
 // 另立著色器快取鍵，避免角色等其他材質共用到這段裁切。
 bark.customProgramCacheKey=()=>'decorBark'
 bark.userData.after=s=>{s.fragmentShader=s.fragmentShader.replace('void main() {','void main() {\n if(vViewPosition.z<12.5) discard;')}
 function limb(parent,a,b,r0,r1){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),d=v.clone().sub(u)
  const m=new T.Mesh(new T.CylinderGeometry(r1,r0,d.length(),7),bark)
  m.position.copy(u).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());m.castShadow=true;parent.add(m)
 }
 // 三種樹形共用，遠處換少量大花叢。
 const shapes=[0,1,2].map(()=>{
  const clumps=[[0,5.6,0,2.1]],trunk=new T.Group(),mid=[(rnd()-.5)*.7,2.2,(rnd()-.5)*.7]
  limb(trunk,[0,0,0],mid,.42,.27)
  for(let i=0;i<6;i++){
   const a=i*1.05+rnd(),r=1.7+rnd()*1.7,end=[mid[0]+Math.cos(a)*r,4.2+rnd()*1.6,mid[2]+Math.sin(a)*r]
   const bend=[(mid[0]+end[0])/2,3.5+rnd()*.5,(mid[2]+end[2])/2]
   limb(trunk,mid,bend,.23,.14);limb(trunk,bend,end,.14,.05)
   clumps.push([end[0],end[1]+.35,end[2],1.25+rnd()*.7],[end[0]*1.25,end[1]-.35,end[2]*1.25,.8])
  }
  return {trunk,near:cloud(2100,clumps),far:cloud(170,clumps)}
 })
 let planted=0
 function sakura(x,z,k){
  const s=shapes[planted%3],lod=new T.LOD(),near=new T.Group(),far=new T.Group()
  near.add(s.trunk.clone(),new T.Points(s.near,mats[planted%3]))
  far.add(new T.Points(s.far,mats[3]))
  const stem=new T.Mesh(new T.CylinderGeometry(.22,.4,4,5),bark);stem.position.y=2;far.add(stem)
  lod.addLevel(near,0);lod.addLevel(far,48);lod.position.set(x,0,z);lod.scale.setScalar(k);lod.rotation.y=planted*2.4;group.add(lod);planted++
 }
 // 石板路：鋪在噴泉廣場和通往城門、南橋的主街。
 const stone=canvas(512,512,x=>{
  x.fillStyle='#776a70';x.fillRect(0,0,512,512)
  for(let r=0;r<8;r++){let a=-rnd()*70;const off=a;while(a<512+off+70){const w=56+rnd()*54,l=150+rnd()*36|0;x.fillStyle=`rgb(${l+18},${l+2},${l})`;x.beginPath();x.roundRect(a+3,r*64+3,w-6,58,13);x.fill();x.fillStyle='rgba(255,255,255,.12)';x.fillRect(a+9,r*64+7,w-22,5);a+=w}}
  for(let i=0;i<210;i++){x.fillStyle=['#f6bcd0','#eb9dbb','#ffd8e4'][i%3];x.beginPath();x.ellipse(rnd()*512,rnd()*512,5.5,3.2,rnd()*3,0,7);x.fill()}
 })
 stone.wrapS=stone.wrapT=T.RepeatWrapping
 function paved(geo,x,z,y,w,d){
  const uv=geo.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/5,uv.getY(i)*d/5)
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:stone,roughness:.95}))
  m.rotation.x=-Math.PI/2;m.position.set(x,y,z);m.receiveShadow=true;group.add(m)
 }
 paved(new T.CircleGeometry(11.5,64),0,0,.046,23,23)
 paved(new T.PlaneGeometry(6.6,13),0,-14,.044,6.6,13)
 paved(new T.PlaneGeometry(6,21),0,21.4,.044,6,21)
 // 地上落花與飄落花瓣
 const petalGeo=new T.CircleGeometry(.07,5).scale(1,.62,1).rotateX(-Math.PI/2)
 const petal=new T.MeshStandardMaterial({color:0xffbdd2,roughness:.8,side:T.DoubleSide})
 const carpet=new T.InstancedMesh(petalGeo,petal,2400),dot=new T.Object3D()
 for(let i=0;i<2400;i++){
  const side=i%2?1:-1
  dot.position.set(i<1500?side*(3+rnd()*rnd()*8):(rnd()-.5)*22,.056,-18+rnd()*50);dot.rotation.y=rnd()*6.28;dot.scale.setScalar(.6+rnd());dot.updateMatrix();carpet.setMatrixAt(i,dot.matrix)
 }
 group.add(carpet)
 const fall=new T.InstancedMesh(petalGeo,petal,260),drift=[...Array(260)].map(()=>[(rnd()-.5)*30,rnd()*7,-18+rnd()*40,rnd()*6.28])
 fall.frustumCulled=false;group.add(fall)
 // 招牌、直幡、紙燈籠
 const wood=new T.MeshStandardMaterial({color:0x3f251f,roughness:.9}),gold='#e2bd68'
 function board(text,w,h,bg,fg,vertical){
  const paint=x=>{
   const W=w*128,H=h*128;x.fillStyle=bg;x.fillRect(0,0,W,H);x.strokeStyle=gold;x.lineWidth=9;x.strokeRect(7,7,W-14,H-14)
   const n=text.length,f=vertical?Math.min(W*.62,H/(n+.8)):Math.min(H*.64,W/(n+.7))
   x.fillStyle=fg;x.font='bold '+f+'px CanglanKai,serif';x.textAlign='center';x.textBaseline='middle'
   ;[...text].forEach((c,i)=>vertical?x.fillText(c,W/2,H/2+(i-(n-1)/2)*f*1.06):x.fillText(c,W/2+(i-(n-1)/2)*f*1.06,H/2))
  }
  const t=canvas(w*128,h*128,paint)
  // 字型載入後重畫招牌。
  document.fonts?.load('40px CanglanKai',text).then(()=>{paint(t.image.getContext('2d'));t.needsUpdate=true})
  return t
 }
 function box(w,h,d,x,y,z,m=wood){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o}
 function sign(text,x,y,z,w,h,bg,fg,vertical,yaw=0){
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:board(text,w,h,bg,fg,vertical),color:0xe6ded6}))
  m.position.set(x,y,z);m.rotation.y=yaw;group.add(m)
  // 背面另貼一張，兩面都是正字。
  const back=m.clone();back.rotation.y=yaw+Math.PI;back.position.x-=Math.sin(yaw)*.02;back.position.z-=Math.cos(yaw)*.02;group.add(back)
 }
 for(const [x,z,text] of [[-4.5,3.55,'初見村'],[4.5,-5.6,'櫻見通'],[4.5,9.6,'花見茶屋'],[-4.5,-12,'初見村']]){
  box(.15,4.5,.15,x,2.25,z);box(1.15,.1,.1,x,4.4,z);sign(text,x,3.05,z+.13,.8,2.45,'#f3e7d8','#8c2f45',true)
 }
 sign('花見茶屋',7.4,3.1,.4,2.4,.7,'#2f1d17','#f4d796',false,-Math.PI/2)
 sign('初見村',0,5.4,-16.75,2.5,.78,'#3a2118','#f3d38a')
 const paper=new T.MeshStandardMaterial({color:0xffe6c2,emissive:0xff9d45,emissiveIntensity:.75}),globe=new T.SphereGeometry(.27,12,9)
 function lantern(x,y,z){const l=new T.Mesh(globe,paper);l.scale.y=1.35;l.position.set(x,y,z);group.add(l);box(.32,.07,.32,x,y+.38,z);box(.32,.07,.32,x,y-.38,z)}
 for(const x of [-3.9,3.9])for(const z of [-14,-9,-3.6,6,12,22,28]){box(.12,3.1,.12,x,1.55,z);box(.62,.08,.08,x-Math.sign(x)*.28,3.05,z);lantern(x-Math.sign(x)*.55,2.55,z)}
 // 花桶與花叢，貼著建物牆邊
 const barrel=new T.CylinderGeometry(.38,.31,.62,10),hoop=new T.MeshStandardMaterial({color:0x6d4630,roughness:.9})
 const bush=cloud(130,[[0,0,0,.52]]),small=petalsMat(.2,0xffffff),leaf=new T.MeshStandardMaterial({color:0x4f7444,roughness:1,flatShading:true}),tuft=new T.IcosahedronGeometry(.34,0)
 for(const x of [-6.9,6.9])for(const z of [-11,-6.4,-2.6,3.4,7.6,13]){
  const o=new T.Mesh(barrel,hoop);o.position.set(x,.31,z);o.castShadow=true;group.add(o)
  const l=new T.Mesh(tuft,leaf);l.position.set(x,.72,z);group.add(l)
  const f=new T.Points(bush,small);f.position.set(x,.98,z);group.add(f)
 }
 // 遠景：山、樓閣與櫻花林（取代西式尖塔）
 const hillGeo=new T.ConeGeometry(1,1,11),hills=[0x73977c,0x8aa585,0xb692a8].map(c=>new T.MeshStandardMaterial({color:c,roughness:1,flatShading:true}))
 for(let i=0;i<15;i++){
  const m=new T.Mesh(hillGeo,hills[i%3]),h=13+rnd()*15,r=15+rnd()*12
  m.scale.set(r,h,r);m.position.set(-105+i*15+rnd()*8,h/2-1,-92-rnd()*22);group.add(m)
 }
 const wall=new T.MeshStandardMaterial({color:0xefe2cc,emissive:0x5a3515,emissiveIntensity:.25}),tile=new T.MeshStandardMaterial({color:0x2f5473,roughness:.8}),roof=new T.ConeGeometry(1,1,4).rotateY(Math.PI/4)
 for(let i=0;i<4;i++){
  const w=8-i*1.35,y=10+i*4.1
  box(w,3,w,19,y,-62,wall)
  const m=new T.Mesh(roof,tile);m.scale.set(w*1.05,1.8,w*1.05);m.position.set(19,y+2.3,-62);group.add(m)
 }
 box(13,9,13,19,4,-62,hills[0])
 for(let i=0;i<46;i++)sakura(-70+i*3.1+rnd()*2,-31-rnd()*26,.8+rnd()*.5)
 // 主街兩側的大櫻花，樹冠在頭上相接
 for(const [x,z,k] of [[-6.8,14,1.25],[6.8,17,1.2],[-6.2,-14.5,1.2],[6.2,-15.5,1.25],[-7,25,1.15],[7,27,1.2]])sakura(x,z,k)
 function animate(t){
  for(let i=0;i<260;i++){
   const [x,y,z,a]=drift[i]
   dot.position.set(x+Math.sin(t*.7+a)*.9,7-(7-y+t*.55)%7,z+Math.cos(t*.5+a)*.6);dot.rotation.set(t+a,a+t*.6,0);dot.scale.setScalar(1);dot.updateMatrix();fall.setMatrixAt(i,dot.matrix)
  }
  dot.rotation.set(0,0,0);fall.instanceMatrix.needsUpdate=true
 }
 const plaque=(text,x,y,z,w,h,yaw)=>sign(text,x,y,z,w,h,'#f3e4bd','#5a2414',false,yaw)
 return {sakura,animate,plaque}
}
