'use strict'
// 原型模型採世界公尺，Y 向上。靜態物件按材質合併以減少繪圖呼叫。
const villageServices=[[72,83],[-72,83],[118,171],[-118,-41],[0,127],[0,57]]
function buildVillage(scene){
 const T=THREE,group=new T.Group(),solids=[],motions=[],batches=new Map()
 let seed=71
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const cube=new T.BoxGeometry(),gem=new T.IcosahedronGeometry(1,0),cylinders=new Map()
 let skip=false
 function add(geo,c,x,y,z,w,h,d,ry=0,rz=0,rx=0,lit=false){
   if(skip)return
   const a=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d))
   const key=(lit?'light':'stone')+':'+Math.round(x/32)+':'+Math.round(z/32)
   if(!batches.has(key))batches.set(key,{pos:[],norm:[],rgb:[]})
   const b=batches.get(key),col=new T.Color(c),n=new T.Matrix3().getNormalMatrix(a),v=new T.Vector3()
   for(let j=0;j<(geo.index?.count||geo.attributes.position.count);j++){
     const i=geo.index?geo.index.getX(j):j
     v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(a);b.pos.push(v.x,v.y,v.z)
     v.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(n);b.norm.push(v.x,v.y,v.z)
     b.rgb.push(col.r,col.g,col.b)
   }
 }
 const box=(...p)=>add(cube,...p)
 function tube(c,x,y,z,r,h,rt=r,sides=12,light=false){
  const id=rt/r+'-'+sides
  if(!cylinders.has(id))cylinders.set(id,new T.CylinderGeometry(rt/r,1,1,sides))
  add(cylinders.get(id),c,x,y,z,r,h,r,0,0,0,light)
 }
 function joint(a,b,r,c){
   const u=new T.Vector3(...a),v=new T.Vector3(...b),mid=u.clone().lerp(v,.5),d=v.sub(u)
   const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize()),'YXZ')
   box(c,mid.x,mid.y,mid.z,r,d.length(),r,rot.y,rot.z,rot.x)
 }
 const wall=0xc2a18b,stone=0x858196,bronze=0xcc8d48,iron=0x323046,wood=0x542f32,shine=0xffcb69
 function rect(x,z,w,d){solids.push({x,z,w:w/2,d:d/2})}
 // Boss 以 Tripo 製作的模型（assets/models/）。沒有模型的建物維持原本的幾何外觀，替換時仍跑一次原流程，讓亂數排列與通行不變。
 const models={}
 function model(name){
  if(models[name])return models[name]
  const m=window.StarModels?.[name]
  if(!m)return null
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(m.p).buffer),3))
  g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(m.n).buffer),3,true))
  g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bytes(m.u).buffer),2,true))
  g.setIndex(new T.BufferAttribute(new (m.w?Uint32Array:Uint16Array)(bytes(m.i).buffer),1))
  g.computeBoundingBox();g.computeBoundingSphere()
  const image=new Image(),map=new T.Texture(image)
  image.onload=()=>{map.needsUpdate=true};image.src='data:image/jpeg;base64,'+m.t
  map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const size=g.boundingBox.getSize(new T.Vector3())
  return models[name]={g,size,mat:new T.MeshStandardMaterial({map,roughness:.85,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.1})}
 }
 function put(m,x,y,z,ry,sx,sy=sx,sz=sx){
  const o=new T.Mesh(m.g,m.mat);o.position.set(x,y,z);o.rotation.y=ry;o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;group.add(o);return o
 }
 box(0x546446,0,-.23,220,960,.4,837)
 // 廣場石磚、步道與路緣
 for(let j=-27;j<=72;j++)for(let i=-39;i<=39;i++){
  const x=i*1.32+(j%2)*.65,z=j*.94
  if(Math.hypot(x,z)>9.8&&Math.abs(x)>3.3&&Math.abs(z)>3.4&&Math.abs(z-32)>2.8&&Math.abs(z-57)>2.8&&Math.abs(Math.abs(x)-29)>2.4)continue
  const c=[0x8b8693,0x978d91,0xaca1a0,0x867e87,0x9a969b][Math.floor(rnd()*5)]
  box(c,x,-.045+rnd()*.012,z,1.30,.112,.92)
 }
 for(let i=0;i<58;i++){
  const a=i*Math.PI/29
  box(i%3?0xc0ad99:bronze,Math.sin(a)*8,.023,Math.cos(a)*8,.83,.032,.23,a)
 }
 // 遠處的房子換成簡單外形，手機才跑得動。
 const farBox=new T.BoxGeometry(),farRoof=new T.ConeGeometry(.76,1,4).rotateY(Math.PI/4)
 const farWall=new T.MeshStandardMaterial({color:0xcdbda6,roughness:.9}),farTile=new T.MeshStandardMaterial({color:0x37627f,roughness:.8})
 function building(m,x,z,yaw,k){
  const lod=new T.LOD(),near=new T.Mesh(m.g,m.mat),far=new T.Group(),h=m.size.y
  near.castShadow=near.receiveShadow=true
  const wall=new T.Mesh(farBox,farWall),top=new T.Mesh(farRoof,farTile)
  wall.scale.set(m.size.x*.78,h*.58,m.size.z*.78);wall.position.y=h*.29
  top.scale.set(m.size.x,h*.42,m.size.z);top.position.y=h*.79
  far.add(wall,top);lod.addLevel(near,0);lod.addLevel(far,70)
  lod.position.set(x,0,z);lod.rotation.y=yaw;lod.scale.setScalar(k);group.add(lod)
 }
 // 沒指定的房子依序輪用三種民房，通行範圍維持原本大小。
 const homes=[['houseA',0],['houseC',Math.PI/2],['tea',Math.PI/2]]
 let built=0
 function house(x,z,angle,roof,lit=true){
  const slot=slots[x+','+z],m=slot&&model(slot[0])
  if(m){
   const [,width,turn=0]=slot,k=width/Math.max(m.size.x,m.size.z),w=(turn?m.size.z:m.size.x)*k,d=(turn?m.size.x:m.size.z)*k,side=Math.abs(Math.cos(angle))>.5
   building(m,x,z,angle+turn,k);rect(x,z,side?w:d,side?d:w)
   skip=true;shell(x,z,angle,roof,false);skip=false
   solids.pop();return
  }
  const [name,turn]=homes[built%homes.length],home=model(name)
  if(home){
   built++
   const w=turn?home.size.z:home.size.x,d=turn?home.size.x:home.size.z
   building(home,x,z,angle+turn,1.08*Math.min(7.85/w,7.2/d))
   skip=true;shell(x,z,angle,roof,false);skip=false
   return
  }
  shell(x,z,angle,roof,lit)
 }
 function shell(x,z,angle,roof,lit){
  const cs=Math.cos(angle),sn=Math.sin(angle)
  const at=(u,v)=>[x+u*cs+v*sn,z-u*sn+v*cs]
  function b(c,u,y,v,w,h,d,roll=0,bright=false){
   const [X,Z]=at(u*1.19,v*1.19);box(c,X,y*1.38,Z,w*1.19,h*1.38,d*1.19,angle,roll,0,bright)
  }
  rect(x,z,Math.abs(cs)>0.5?7.85:7.2,Math.abs(cs)>0.5?7.2:7.85)
  b(stone,0,.39,0,6.5,.8,5.5);b(wall,0,2.6,0,6.2,3.95,5.2)
  for(let i=0;i<13;i++)b(wall,0,4.55+i*.18,0,6.2-i*.47,.19,5.2)
  for(const s of [-1,1]){
   b(roof,s*1.76,5.62,0,4.51,.28,6.55,-s*.63)
   for(let i=0;i<11;i++)b(i%2?roof:0x593645,s*(.2+i*.337),6.84-i*.245,0,.39,.115,6.64,-s*.63)
   for(const e of [-1,1]){
    b(wood,s*1.74,5.58,e*3.28,4.55,.24,.17,-s*.63)
    b(wood,s*2.98,2.52,e*2.61,.26,4.5,.25)
    b(wood,s*1.21,2.46,2.65,.17,4.4,.2)
    b(wood,0,4.36,e*2.65,6.36,.24,.22)
    b(wood,0,5.47,e*2.66,.22,2.36,.18)
    b(wood,s*3.13,2.1,e*1.1,.15,1.88,1.27)
    b(shine,s*3.22,2.1,e*1.1,.05,1.48,1,0,true)
    b(wood,s*3.27,2.1,e*1.1,.08,1.6,.095)
    b(wood,s*3.27,2.23,e*1.1,.08,.11,1.2)
   }
   b(wood,s*2.1,2.14,2.64,1.42,1.93,.22)
   b(shine,s*2.1,2.14,2.77,1.17,1.5,.058,0,true)
   b(wood,s*2.1,2.14,2.83,.08,1.64,.1)
   b(wood,s*2.1,2.34,2.83,1.25,.09,.1)
   b(wood,s*2.1,1.21,2.9,1.61,.33,.58)
   for(let i=0;i<7;i++){
    const [X,Z]=at((s*2.1+(i-3)*.19)*1.19,3.46)
    add(gem,i%3?0x527440:0xe79398,X,2+rnd()*.13,Z,.24,.2,.21)
   }
  }
  for(const s of [-1,1]){
   for(let i=-3;i<=3;i++){
    const [X,Z]=at((s*2.1+i*.23)*1.19,3.64)
    box(i%2?0x9e2633:0xf7cf92,X,4.49,Z,.276,.085,1.14,angle,0,.31)
    b(i%2?0x9e2633:0xf7cf92,s*2.1+i*.23,3.02,3.51,.23,.18,.078)
   }
  }
  b(wood,0,6.98,0,.32,.31,6.78)
  b(stone,1.98,6.12,-1.31,.82,2.85,.83);b(wood,1.98,7.58,-1.31,1,.23,1)
  b(wood,0,1.52,2.73,1.98,3.03,.23)
  for(let i=-3;i<=3;i++)b(0x96512c,i*.23,1.45,2.88,.21,2.73,.1)
  for(const y of [.44,2.43,3.1])b(iron,0,y,2.98,1.85,.12,.13)
  b(bronze,.53,1.4,3.04,.15,.18,.15)
  b(0x304774,0,3.51,2.79,2.14,.63,.13);b(bronze,0,3.53,2.91,.4,.4,.1,.785)
  const [X,Z]=at(0,4.28)
  if(!lit)return
  const l=new T.PointLight(0xff9c47,12,7);l.position.set(X,2.8,Z);scene.add(l)
 }
 const C=['houseC',8.6,Math.PI/2]
 const slots={'7,-9':['houseA',9],'-9,11':['houseA',9],'12,0.4':['tea',9,Math.PI/2],'-12,0.4':C,'-7,-9':C,'9,11':C,'-11,25':C,'11,41':C,'-11,50':['chief',11],'-79.8,90.5':['weapon',9]}
 house(-7,-9,0,0xa13f33);house(7,-9,0,0x364569)
 house(-12,.4,Math.PI/2,0x9c3f36);house(12,.4,-Math.PI/2,0x376066)
 house(-9,11,Math.PI,0x483d69);house(9,11,Math.PI,0x923b31)
 let bloom
 function tree(x,z,pink=false,k=1){
  solids.push({x,z,w:.46*k,d:.46*k,round:true,high:7*k})
  const m=pink&&Math.abs(x)<25&&z>-16&&z<25&&model('sakura')
  if(m){
   bloom??=blossoms(m)
   const o=put(m,x,-.25*k,z,(x*7+z*3)%6.28,5.2*k);o.add(new T.Points(bloom.g,bloom.mat));skip=true
  }
  crown(x,z,pink,k);skip=false
 }
 // 樹冠再加一層細花瓣，遠看較蓬鬆。
 function blossoms(m){
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647
  const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d')
  for(let f=0;f<5;f++){const cx=14+r()*36,cy=14+r()*36;for(let j=0;j<5;j++){const a=j*1.2566;x.fillStyle=['#ffd3e2','#ffb9d2','#f79bbd','#ffe6ef'][r()*4|0];x.beginPath();x.ellipse(cx+Math.cos(a)*6,cy+Math.sin(a)*6,6,4,a,0,7);x.fill()}x.fillStyle='#d8608c';x.fillRect(cx-1,cy-1,3,3)}
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const p=m.g.attributes.position,top=[],pts=new Float32Array(1500*3)
  for(let i=0;i<p.count;i++)if(p.getY(i)>m.size.y*.42)top.push(i)
  for(let i=0;i<1500;i++){const v=top[r()*top.length|0];pts.set([p.getX(v)+(r()-.5)*.07,p.getY(v)+(r()-.35)*.07,p.getZ(v)+(r()-.5)*.07],i*3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pts,3))
  return {g,mat:new T.PointsMaterial({map,size:.34,alphaTest:.5})}
 }
 function crown(x,z,pink,k){
  tube(wood,x,1.65*k,z,.45*k,3.4*k,.21*k,7)
  for(let i=0;i<6;i++){
   const a=i*2.4,X=x+Math.cos(a)*1.4*k,Z=z+Math.sin(a)*1.4*k,Y=(3.5+rnd()*1.75)*k
   joint([x,1.84*k,z],[X,Y,Z],.24*k,wood)
   for(let j=0;j<5;j++){
    const r=(.71+rnd()*.83)*k
    add(gem,(pink?[0xf598ad,0xffc1c1,0xb95280,0xdb7995]:[0x3c6550,0x284657,0x537e52,0x345b53])[Math.floor(rnd()*4)],X+(rnd()-.5)*k,Y+(rnd()-.5)*k,Z+(rnd()-.5)*k,r,r*.74,r,rnd()*5,rnd())
   }
  }
 }
 for(const x of [-1,1]){
  tree(x*8.3,-4.3,true,1.17);tree(x*6,5.7,true,.93);tree(x*4.6,-13,true)
  for(let j=-3;j<=3;j++)tree(x*(17+rnd()*4),j*5.6,j%3===0,1+rnd()*.55)
  for(let j=0;j<6;j++)tree(x*(3+j*3),18+rnd()*3,j%2===0)
 }
 // 南市街與東西兩條外環路
 for(const side of [-1,1]){
  for(const z of [-9,8,23,42,58])house(side*38,z,-side*Math.PI/2,z%2?0x5c3342:0x34536e)
  for(const z of [25,41,50,64])house(side*11,z,Math.PI,side===1?0x80402b:0x3b4b64)
  for(let i=0;i<12;i++){
   tree(side*(21+Math.sin(i)*2),-12+i*7,i%3!==1,1.15)
   tree(side*46,-12+i*7,i%3===0,1.32)
  }
  for(const z of [24,38,49,64])lamp(side*4,z)
 }
 // 噴泉外圈以放射狀鋪石銜接街道
 for(let i=0;i<12;i++){
  const r=2.68+i*.41,n=Math.round(r*9.7)
  for(let k=0;k<n;k++){
   const angle=(k+(i%2)*.5)*Math.PI*2/n
   box([0xaaa099,0xb4aba1,0xbdb0a7,0x988c81][(k*7+i*3)%4],Math.sin(angle)*r,.024+Math.sin(k*19+i)*.002,Math.cos(angle)*r,.63,.027,.398,angle)
  }
 }
 // 南市集水道，三座橋的橋面和護欄共用通行邊界
 const water=new T.Mesh(new T.PlaneGeometry(111,5.1),new T.MeshStandardMaterial({color:0x2f999d,roughness:.21}))
 water.rotation.x=-Math.PI/2;water.position.set(0,.044,34);scene.add(water)
 for(const [l,r] of [[-55,-31.4],[-26.6,-2.4],[2.4,26.6],[31.4,55]]){
  solids.push({x:(l+r)/2,z:34,w:(r-l)/2,d:2.66,low:true})
  for(const side of [-1,1]){
   box(stone,(l+r)/2,.088,34+side*2.52,r-l,.24,.28)
   for(let x=l+.5;x<r-.3;x+=.81){
    add(gem,rnd()>.55?0x737883:0x938578,x,.08,34+side*(2.28+rnd()*.22),.5,.14+rnd()*.26,.39)
    box(0x91d6cc,x,.052,34+side*rnd()*1.95,.25+rnd()*.61,.008,.026)
   }
  }
 }
 const bridge=model('bridge')
 for(const x of [-29,0,29]){
  if(bridge){put(bridge,x,0,34,Math.PI/2,7,7,12.8);skip=true}
  for(let i=-9;i<=9;i++)box(i%2?0x996042:0xaa7550,x,.04,34+i*.3,4.8,.09,.29)
  for(const s of [-1,1]){
   const X=x+s*2.34
   for(let i=-2;i<=2;i++){
    box(wood,X,.53,34+i*1.36,.18,1.12,.18)
    box(bronze,X,1.1,34+i*1.36,.24,.1,.24)
   }
   for(const y of [.41,.9])box(wood,X,y,34,.14,.15,5.58)
  }
  skip=false
 }
 // 城牆、尖塔與遠山
 const gateModel=model('gate')
 for(let i=0;i<52;i++){
  const a=i*2.4,r=282+rnd()*25
  tube(i%2?0x524968:0x676482,Math.sin(a)*r,0,Math.cos(a)*r,9+rnd()*11,17+rnd()*32,0,6)
 }
 for(const s of [-1,1]){
  box(stone,s*13,3,-20,20,6,2);rect(s*13,-20,20,2)
  for(let i=0;i<15;i++){skip=!!gateModel&&i<2;box(stone,s*(3.4+i*1.38),6.48,-20,.84,1,2);skip=false}
  for(let j=0;j<4;j++){
   skip=!!gateModel&&j===0
   const x=s*(3.75+j*5.9),h=11-j*1.1,z=-20
   tube(0x938b9f,x,h/2,z,2.06,h,1.9,10)
   tube(0x394066,x,h+2.6,z,2.45,5.4,.05,10)
   tube(bronze,x,h,z,2.52,.25,2.52,10)
   box(0x243e76,x,h-2.6,z+1.92,1.3,4,.15)
   box(bronze,x,h-2.4,z+2.02,.68,.68,.1,0,.785)
   skip=false
   rect(x,z,4,4)
  }
 }
 if(gateModel)put(gateModel,0,0,-20,0,11);else{box(stone,0,7,-20,7,2,2);box(wood,0,3,-20,5.1,6,.5)}
 rect(0,-20,6,2)
 for(let i=-3;i<=3;i++){
  const h=21-Math.abs(i)*3
  tube(0x76758c,i*3.8,h/2,-65,2.75,h,2.6,8)
  tube(0x293668,i*3.8,h+4,-65,3,8,.03,8)
  for(let j=0;j<4;j++)box(shine,i*3.8,h-j*2-1,-62.51,.49,1,.1,0,0,0,true)
 }

 function lamp(x,z){
  rect(x,z,.56,.56)
  const m=Math.abs(x)<40&&z<70&&model('lantern')
  if(m){put(m,x,0,z,0,2.4);box(shine,x,1.56,z,.26,.24,.26,0,0,0,true);skip=true}
  post(x,z);skip=false
 }
 function post(x,z){
  const s=Math.sign(x)
  if(z>0){
   const X=x+s*.61
   box(bronze,X,2.72,z,1.32,.055,.055)
   box(0x25437b,X,2.12,z,.86,1.16,.04)
   for(const a of [-1,1]){
    box(bronze,X+.408*a,2.12,z,.04,1.16,.055)
    box(shine,X+.14*a,2.12,z,.085,.46,.065,0,-a*.66)
   }
   box(bronze,X,1.57,z,.87,.07,.058)
   if(z>=24){
    const u=x+s*1.56
    box(wood,u,.22,z,2.1,.47,.73)
    box(0xb27b51,u,.41,z,2.23,.1,.82)
    if(!skip)solids.push({x:u,z,w:1.1,d:.41,low:true})
    for(let i=0;i<22;i++){
     const a=u+(i%11-5)*.183,b=z+(i<11?-.16:.16),h=.59+.12*rnd()
     add(gem,0x4c773c,a,.55,b,.21,.19,.22)
     add(gem,[0xffb131,0xe34967,0xfbd8d0][i%3],a,h+.08,b,.112,.126,.11)
    }
   }
  }
  tube(iron,x,1.49,z,.109,3,.07,8)
  tube(iron,x,.24,z,.33,.51,.2,8)
  tube(bronze,x,2.82,z,.28,.2,.36,6)
  tube(shine,x,3.21,z,.29,.64,.35,6,true)
  tube(iron,x,3.72,z,.47,.41,.03,6)
  for(let i=0;i<6;i++)box(iron,x+.31*Math.cos(i*Math.PI/3),3.23,z+.31*Math.sin(i*Math.PI/3),.04,.73,.04)
 }
 for(const x of [-4.1,4.1])for(const z of [-5.6,3.55,9.6])lamp(x,z)
 for(let i=0;i<460;i++){
  const x=(rnd()-.5)*34,z=(rnd()-.5)*32
  if(Math.abs(x)<3.8||Math.abs(z)<4||Math.hypot(x,z)<9.3)continue
  add(gem,0x517044,x,.15,z,.34,.28,.37)
  add(gem,i%2?0xffbf68:0xf8abb1,x,.39,z,.127,.13,.12)
 }
 solids.push({x:0,z:0,w:2.32,d:2.32,round:true,high:4.5})
 tube(stone,0,.24,0,2.54,.5,2.39,24);tube(0xd7c0a7,0,.6,0,2.42,.27,2.55,24)
 tube(0x2997b1,0,.76,0,2.22,.12,2.22,32)
 tube(stone,0,1.41,0,.65,1.39,.32);tube(bronze,0,2.16,0,.54,.3,1.32,20)
 tube(0x42bcca,0,2.33,0,1.26,.06,1.26,20)
 tube(stone,0,2.63,0,.33,.77,.17)
 for(let i=0;i<20;i++){
  const a=i*Math.PI/10
  for(let j=0;j<8;j++){
   const point=t=>[Math.cos(a)*(1.21+t*.77),2.35+.22*t-1.76*t*t,Math.sin(a)*(1.21+t*.77)]
   joint(point(j/8),point((j+1)/8),.043,0x71d7ed)
  }
 }
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  box(i%3?0xe1c5a7:bronze,2.41*Math.sin(a),.788,2.41*Math.cos(a),.61,.115,.31,a)
  box(0x776477,2.46*Math.sin(a),.33,2.46*Math.cos(a),.083,.31,.13,a)
 }
 for(let i=0;i<3;i++){
  tube(bronze,0,1.01+i*.41,0,.61-i*.09,.077,.61-i*.09,16)
 }
 for(let i=0;i<300;i++){
  const x=(rnd()-.5)*19,z=(rnd()-.5)*17
  if(Math.abs(x)>2.8)box(i%2?0xf59ea6:0xfac6b5,x,.025,z,.038+rnd()*.068,.01,.044,rnd()*6)
 }
 const star=new T.Mesh(new T.OctahedronGeometry(.58),new T.MeshStandardMaterial({color:0x77eaff,emissive:0x148ab4,metalness:.42,roughness:.14}))
 star.position.set(0,3.7,0);star.scale.y=1.62;scene.add(star)
 const lampBlue=new T.PointLight(0x4acfff,17,6);lampBlue.position.set(0,3,0);scene.add(lampBlue)
 // 外城街道繞開舊河道、城門和中央住宅。
 for(const x of [-118,-72,0,72,118]){
  const start=x===0?68:-54
  box(stone,x,-.04,(start+201)/2,5,.1,201-start)
  for(let z=start+10;z<197;z+=22){
   if([83,127,171].some(row=>Math.abs(z-row)<7))continue
   const sign=z%4?1:-1
   house(x+sign*10,z,-sign*Math.PI/2,z%4?0x384e77:0x9b483b)
   lamp(x-sign*4,z)
   tree(x-sign*11,z+3,z%4===0,1.2)
  }
 }
 for(const z of [-41,83,127,171]){
  box(stone,0,-.039,z,294,.1,5)
  for(const x of [-95,-48,-27,27,48,95])tree(x,z+6,true,1.2)
 }
 for(const [x,z] of villageServices){
  // 十字街留通道，建物只放在沒有樹幹、牆體的街角。
  for(const side of [-1,1]){
   const px=x+side*7.8
   for(const offset of [-7.5,7.5]){
    const pz=z+offset
    if(solids.some(b=>Math.abs(b.x-px)<b.w+4.3&&Math.abs(b.z-pz)<b.d+4.6))continue
    house(px,pz,-side*Math.PI/2,side>0?0x33496c:0x933a34,false)
   }
   const clear=(xx,zz)=>!solids.some(b=>Math.abs(b.x-xx)<b.w+1&&Math.abs(b.z-zz)<b.d+1)
   if(clear(x+side*3.2,z-3.6))tree(x+side*3.2,z-3.6,true,.88)
   if(clear(x+side*3.1,z+3.4))lamp(x+side*3.1,z+3.4)
  }
 }
 for(const x of [-366,-235,-118,0,118,235,366]){
  const start=Math.abs(x)<=118?201:-162
  box(stone,x,-.04,(start+603)/2,5,.1,603-start)
  for(let z=start+17;z<600;z+=36){
   tree(x-8,z,true,1.2);tree(x+9,z+4,true,1.1)
   if(z%3===0)lamp(x-4,z+8)
  }
 }
 for(const z of [-120,6,241,356,471,575]){
  if(z===6){
   for(const side of [-1,1])box(stone,side*294,-.04,z,294,.1,5)
  }else box(stone,0,-.039,z,882,.1,5)
  for(let x=-419;x<=419;x+=45){
   if(z===6&&Math.abs(x)<155)continue
   tree(x,z+8,true,1.2)
  }
 }
 const spray=new T.InstancedMesh(gem,new T.MeshBasicMaterial({color:0xa6f5ff}),100)
 const dot=new T.Object3D()
 scene.add(spray)
 motions.push(t=>{
  star.rotation.y=t;star.position.y=3.78+.09*Math.cos(2*t)
  for(let i=0;i<100;i++){
   const a=i*Math.PI/10,u=(i*.373+t*1.4)%1
   dot.position.set(Math.cos(a)*(1.21+u*.77),2.36+.22*u-1.76*u*u,Math.sin(a)*(1.21+u*.77))
   dot.scale.set(.045,.075,.045);dot.updateMatrix();spray.setMatrixAt(i,dot.matrix)
  }
  spray.instanceMatrix.needsUpdate=true
 })
 for(const [key,b] of batches){
  const g=new T.BufferGeometry()
  for(const [name,data] of [['position',b.pos],['normal',b.norm],['color',b.rgb]])g.setAttribute(name,new T.Float32BufferAttribute(data,3))
  const m=new T.Mesh(g,key.startsWith('light:')?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.84,side:T.FrontSide}))
  m.castShadow=!key.startsWith('light:');m.receiveShadow=true;group.add(m)
 }
 scene.add(group)
 // 木橋橋面高度，只用來把角色墊高顯示，通行判定仍在平面上。
 const deck=(x,z)=>bridge&&Math.abs(z-34)<3.5&&[-29,0,29].some(X=>Math.abs(x-X)<2.5)?.8*(1-((z-34)/3.5)**2):0
 return {solids,deck,animate:t=>motions.forEach(f=>f(t))}
}
