'use strict'
// 主角模型：Tripo 綁骨角色（Mixamo 骨架），含待機、走路、奔跑三段動作。
function heroine(hero){
 const m=window.StarModels?.heroine
 if(!m)return null
 const T=THREE,bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes(m.p).buffer),3))
 g.setAttribute('normal',new T.BufferAttribute(new Int8Array(bytes(m.n).buffer),3,true))
 g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(bytes(m.u).buffer),2,true))
 g.setAttribute('skinIndex',new T.BufferAttribute(bytes(m.j),4))
 g.setAttribute('skinWeight',new T.BufferAttribute(bytes(m.k),4,true))
 g.setIndex(new T.BufferAttribute(new (m.w?Uint32Array:Uint16Array)(bytes(m.i).buffer),1))
 const image=new Image(),map=new T.Texture(image)
 image.onload=()=>{map.needsUpdate=true};image.src='data:image/jpeg;base64,'+m.t
 map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 const material=new T.MeshStandardMaterial({map,roughness:.8,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.22})
 material.userData.clean=true // 不套石紋，避免臉和衣服出現斑點。
 // root 刻意不用 Group，護盾等特效才不會和角色本體混在一起。
 const root=new T.Object3D();root.rotation.y=Math.PI;root.scale.setScalar(2.7)
 const bone=new Set(m.bones)
 const nodes=m.nodes.map((n,i)=>{
  const o=bone.has(i)?new T.Bone():new T.Object3D()
  o.name=n.n;o.position.fromArray(n.t);o.quaternion.fromArray(n.r);o.scale.fromArray(n.s);return o
 })
 m.nodes.forEach((n,i)=>{if(!n.mesh)(n.p<0?root:nodes[n.p]).add(nodes[i])})
 const skin=new T.SkinnedMesh(g,material);skin.castShadow=true;skin.frustumCulled=false;root.add(skin)
 const ibm=new Float32Array(bytes(m.ibm).buffer)
 skin.bind(new T.Skeleton(m.bones.map(i=>nodes[i]),m.bones.map((_,k)=>new T.Matrix4().fromArray(ibm,k*16))),new T.Matrix4())
 hero.add(root)
 const mixer=new T.AnimationMixer(root),actions={}
 for(const [name,c] of Object.entries(m.clips)){
  const r=new Int16Array(bytes(c.r).buffer),times=Array.from({length:c.frames},(_,f)=>f/c.fps),count=m.bones.length
  const tracks=m.bones.map((node,k)=>{
   const v=new Float32Array(c.frames*4)
   for(let f=0;f<c.frames;f++)for(let q=0;q<4;q++)v[f*4+q]=r[(f*count+k)*4+q]/32767
   return new T.QuaternionKeyframeTrack(nodes[node].uuid+'.quaternion',times,v)
  })
  const hips=nodes.find(o=>o.name==='Hips')
  tracks.push(new T.VectorKeyframeTrack(hips.uuid+'.position',times,new Float32Array(bytes(c.h).buffer)))
  actions[name]=mixer.clipAction(new T.AnimationClip(name,-1,tracks))
  actions[name].play();actions[name].setEffectiveWeight(name==='idle'?1:0)
 }
 const arm=nodes.find(o=>o.name==='RightArm'),weight={idle:1,walk:0,run:0},last=hero.position.clone()
 let speed=0,lifted=null
 return {root,update(dt,body,swing){
  if(!(dt>0))return
  const moved=Math.min(12,last.distanceTo(hero.position)/dt);last.copy(hero.position)
  speed+=(moved-speed)*(1-Math.exp(-dt*12))
  const state=speed<.25?'idle':speed<1.8?'walk':'run'
  for(const name in weight){
   weight[name]+=((name===state?1:0)-weight[name])*(1-Math.exp(-dt*10))
   actions[name].setEffectiveWeight(weight[name])
  }
  actions.run.timeScale=Math.min(1.3,Math.max(.7,speed/4.6));actions.walk.timeScale=Math.max(.8,speed/1.3)
  if(lifted){arm.quaternion.copy(lifted);lifted=null}
  mixer.update(dt)
  // 攻擊沒有獨立動作：沿用原本的轉身節奏，再把持物的手臂揮起。
  const attacking=Math.abs(swing.rotation.z)>.001,amount=attacking?Math.min(1,Math.abs(swing.rotation.x)/1.85):0
  root.rotation.y=Math.PI+(attacking?body.rotation.y*1.5:0)
  if(amount){lifted=arm.quaternion.clone();arm.rotateX(-amount*1.5)}
 }}
}
