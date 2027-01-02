'use strict'
function wildZone(id){
 const T=THREE,zone=new T.Group(),solids=[],batch=new Map()
 const boss=id===2,cave=id>=6,forest=id===1
 const base=[0,0x627740,0x254458,0x799248,0xe6b275,0xc5dfeb,0x464158,0x403744][id]
 let seed=328+id*37
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function put(kind,c,x,y,z,w,h,d,ry=0,rz=0){
  if(!batch.has(kind))batch.set(kind,[])
  batch.get(kind).push({c,x,y,z,w,h,d,ry,rz})
 }
 put('box',base,0,-.24,0,1020,.45,1020)
 for(let i=0;i<2600;i++){
  const a=rand()*6.283,r=rand()*54,x=Math.cos(a)*r,z=Math.sin(a)*r
  if(boss||cave||r<3||Math.abs(x)<2)continue
  put('rock',i%6?base:forest?0xff9fba:id===4?0xffdfae:0xecfaff,x,.04,z,.11,.11+rand()*.19,.1,a)
 }
 for(let i=0;i<48;i++){
  const a=i*Math.PI/24,x=Math.sin(a),z=Math.cos(a),r=14+rand()*35
  put('rock',boss?0x474662:0x58717a,(boss?216:480)*x,-.2,(boss?216:480)*z,4,4+rand()*10,5,a)
  if(!boss&&Math.abs(x*r)<5&&z*r>7)continue
  if(boss){
   put('box',0x70627b,x*9.6,.11,z*9.6,1.4,.26,1.5,a)
   // 正面兩根不立，入口讓出視野看首領。
   if(i%4===2&&z<.9){
    put('pillar',0x454052,x*9.6,3,z*9.6,.78,6,.78,a)
    for(let k=0;k<4;k++)put('pillar',k%2?0x987655:0x39394a,x*9.6,1+k*1.34,z*9.6,.81-k*.036,.12,.81-k*.036)
    for(const y of [.45,5.8])put('pillar',0xb88555,x*9.6,y,z*9.6,1.15,.54,1.15)
    if(z<.3)put('rock',0x52bcea,x*9.6,6.8,z*9.6,.42,1,.42)
    solids.push({x:x*9.6,z:z*9.6,w:1.15,d:1.15,high:8})
   }
  }else if(cave||id===4||id===5){
   const h=2+rand()*6
   const X=x*r,Z=z*r
   if(id===4&&i%3){
    put('pillar',0x507239,X,1.6,Z,.39,3.2,.39)
    for(const side of [-1,1]){
     put('pillar',0x638044,X+.43*side,1.45,Z,.18,1.25,.18,0,side*1.25)
     put('pillar',0x638044,X+.94*side,2,Z,.19,1.3,.19)
    }
   }else{
    put('rock',id===4?0xb36944:id===5?0x93cdec:id===6?0x735699:0x49323a,X,h*.32,Z,1.3,h*.7,1.3,a)
    put('rock',id===4?0xe59864:id===5?0xf6faff:id===6?0x9e91ff:0xf47a48,X+.8,h*.19,Z,.65,h*.48,.65,a)
   }
   solids.push({x:X,z:Z,w:1.52,d:1.35})
  }else{
   put('pillar',0x583733,x*r,2.6,z*r,.4,5.3,.4,a,.18)
   for(let k=0;k<4;k++)put('pillar',0x573435,x*r+Math.sin(k*1.57),3.63,z*r+Math.cos(k*1.57),.18,3,.18,k*1.57,-.72)
   for(let j=0;j<12;j++)put('rock',forest?[0xdd6695,0xffb0c7,0xf598af,0xffd3c7][j%4]:[0x508544,0x86ac47,0x3e7c4d][j%3],x*r+rand()*4-2,4+rand()*3,z*r+rand()*4-2,1.8,1.56,1.84,rand()*4)
   solids.push({x:x*r,z:z*r,w:.57,d:.57})
  }
 }
 if(boss){
  for(let i=0;i<60;i++){
   const a=i*Math.PI/30,x=57*Math.sin(a),z=57*Math.cos(a)
   put('pillar',0x454052,x,2,z,1,4,1,a)
   put('pillar',0xb88555,x,4,z,1.2,.3,1.2,a)
   solids.push({x,z,w:1.2,d:1.2,round:true,high:4.3})
  }
  for(let j=0;j<23;j++){
   const n=6+j*6,r=.55+j
   for(let i=0;i<n;i++){const a=i*6.283/n;put('box',j%3?0x52556a:0x716474,Math.sin(a)*r,.007,Math.cos(a)*r,6.24*r/n,.05,1,a)}
  }
 }else if(forest){
  for(let i=0;i<32;i++){
   const z=i-16,x=8+.6*Math.sin(z*.43)
   put('box',0x318d9b,x,.012,z,3,.07,1.05)
   for(const s of [-1,1])put('rock',0x6d7567,x+1.58*s,.03,z,.64,.34,.68,i)
   if(Math.abs(z)>1)solids.push({x,z,w:1.75,d:.53,low:true})
  }
  for(let i=0;i<16;i++)put('box',0x855242,5+i*.36,.11,0,.35,.17,3)
  for(let i=0;i<700;i++)put('rock',0xffbfcf,rand()*20-12,.019,rand()*24-12,.047,.012,.088,rand()*5)
 }
 if(id===7){
  for(const side of [-1,1]){
   put('box',0x3a3547,side*9,3,-10,12,6,2)
   put('pillar',0x433a50,side*4,4,-9,2,8,2)
   solids.push({x:side*4,z:-9,w:2,d:2,high:10},{x:side*9,z:-10,w:6,d:1,high:8})
   for(let i=0;i<6;i++)put('box',0x696279,side*(4+i*2),6,-10,1,1.65,2)
   put('box',0x291d29,side*1.5,2.4,-10,3,4.8,.6)
   put('rock',0xffaa41,side*4,3,-6.95,.35,.85,.35)
   const lamp=new T.PointLight(0xff631c,18,6);lamp.position.set(side*4,3,-6.4);zone.add(lamp)
  }
  solids.push({x:0,z:-10,w:3,d:.35,high:6})
 }
 if(!forest&&!boss){
  for(let i=0;i<95;i++){
   const x=rand()*22-11,z=rand()*22-11
   put('rock',i%2?base:0xa8a09a,x,-.055,z,.4+rand(),.08,.37+rand(),i)
  }
 }
 {
  for(let i=0;i<(boss?190:940);i++){
   const a=i*2.4,r=boss?27+rand()*174:18+rand()*437,x=Math.sin(a)*r,z=Math.cos(a)*r
   if(Math.min(Math.abs(x),Math.abs(z))<3||solids.some(o=>Math.hypot(o.x-x,o.z-z)<4))continue
   const h=2+rand()*4
   if(boss||cave||id===4||id===5){
    put('rock',cave?0x73578c:id===4?0xb56540:0x99cbd9,x,h*.33,z,1,h*.8,1,a)
    put('rock',cave?0xb997dc:0xeeeecc,x+.6,.65,z,.6,1.3,.58)
   }else{
    put('pillar',0x624537,x,2,z,.45,4,.45)
    for(let j=-1;j<=1;j++)put('rock',forest?0xffa7c4:0x588445,x+j,4.7-j*j,z,2,1.8,1.9,a)
   }
   solids.push({x,z,w:1.14,d:1.05})
  }
 }
 const painted=[]
 for(const [k,arr] of batch){
  const geo=k==='box'?new T.BoxGeometry():k==='pillar'?new T.CylinderGeometry(.72,1,1,12):new T.DodecahedronGeometry(1)
  const mesh=new T.InstancedMesh(geo,new T.MeshStandardMaterial({roughness:.74}),arr.length),o=new T.Object3D()
  arr.forEach(({c,x,y,z,w,h,d,ry,rz},i)=>{
   o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(0,ry,rz);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c))
  })
  mesh.castShadow=mesh.receiveShadow=true;zone.add(mesh);if(boss)painted.push([mesh,arr])
 }
 if(boss){
  // 世界 BOSS 競技場三主題（定案：深海、熔火、雷霆），同一場地換色。
  const roles=[base,0x52556a,0x716474,0x70627b,0x454052,0x39394a,0x987655,0xb88555,0x52bcea,0x474662,0x99cbd9,0xeeeecc]
  const themes=[
   {name:'深海',fog:0x123a66,sky:0x0c2a52,light:0x88c8ff,glow:0x4fc8ff,colors:[0x14324f,0x465a7a,0x6078a0,0x6a82a8,0x34466a,0x283858,0x7890b8,0x9ab4d8,0x5fd0ff,0x2c3e66,0x4a78c0,0xb8e0ff]},
   {name:'熔火',fog:0x4a140c,sky:0x2c0a08,light:0xffa070,glow:0xff7a1e,colors:[0x2a100c,0x3c2a2c,0x50332f,0x5a3830,0x382026,0x2c181c,0x8a4a2a,0xb86a38,0xff5a28,0x341a1a,0x8a2e22,0xff9a4a]},
   {name:'雷霆',fog:0x2a2050,sky:0x181234,light:0xc0a8ff,glow:0xb58cff,colors:[0x1c1534,0x494268,0x615690,0x6c619c,0x352c55,0x2a2346,0x8a7ab0,0xb0a0d8,0xc48cff,0x2e2750,0x6f55b0,0xd6c4ff]}]
  const glow=new T.MeshBasicMaterial({transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false})
  for(const [a,b] of [[23.5,24.2],[24.6,24.75]]){const ring=new T.Mesh(new T.RingGeometry(a,b,128),glow);ring.rotation.x=-Math.PI/2;ring.position.y=.06;zone.add(ring)}
  for(let i=2;i<48;i+=4){const a=i*Math.PI/24;if(Math.cos(a)>.3)continue
   const c=new T.Mesh(new T.OctahedronGeometry(1),glow);c.scale.set(.5,1.15,.5);c.position.set(Math.sin(a)*9.6,6.8,Math.cos(a)*9.6);zone.add(c)}
  const color=new T.Color()
  zone.userData.theme=n=>{
   const t=themes[n%themes.length];glow.color.setHex(t.glow)
   for(const [mesh,arr] of painted){arr.forEach((o,i)=>{const r=roles.indexOf(o.c);mesh.setColorAt(i,color.setHex(r<0?o.c:t.colors[r]))});mesh.instanceColor.needsUpdate=true}
   return t
  }
  zone.userData.theme(0)
 }
 return {zone,solids}
}
