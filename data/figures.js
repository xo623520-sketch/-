'use strict'
// 依設計圖製作的關節原型。各模型共用幾何與材質。
const Figures=(()=>{
 const T=THREE,ball=new T.SphereGeometry(1,12,8),rock=new T.DodecahedronGeometry(1),spike=new T.ConeGeometry(1,1,8),block=new T.BoxGeometry(2,2,2),mats=new Map()
 const iron=0x333644,steel=0x8393a6,gold=0xd59a49,blue=0x305995,glow=0x72eaff,skin=0xe4ae84
 function group(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
 function part(p,c,x,y,z,w,h,d,geo=ball,roll=0){
  if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,emissive:c===glow?0x00bbee:0,metalness:[iron,steel,gold].includes(c)?.45:.04,roughness:.48}))
  const m=new T.Mesh(geo,mats.get(c));m.position.set(x,y,z);m.scale.set(w,h,d);m.rotation.z=roll;m.castShadow=m.receiveShadow=true;p.add(m);return m
 }
 function blossom(p,x,y,z,r){
  for(let i=0;i<5;i++){const a=i*1.257;part(p,0xff9ebc,x+Math.sin(a)*r,y+Math.cos(a)*r,z,r*.69,r,r*.5,ball,-a)}
  part(p,gold,x,y,z+r*.36,r*.66,r*.66,r*.4)
 }
 function actor(parent,type,x,z){
  const root=group(parent,x,0,z),torso=group(root),joints=[]
  const titan=type==='雷霆泰坦',tree=type==='櫻樹精',bee=type==='櫻花蜜蜂',slime=type==='櫻花史萊姆',fairy=type==='櫻花花妖精'
  const npc=!titan&&!tree&&!bee&&!slime&&!fairy
  const mage=type==='傳送師',smith=type==='武器商人'
  const robe=mage?0x1a407c:smith?0x723f29:0x8d3444
  if(npc||fairy){
   part(torso,fairy?0xff8cb5:robe,0,.81,0,.5,1.58,.39,spike)
   part(torso,fairy?0x7ba863:robe,0,1.26,0,.36,.39,.27)
   part(torso,skin,0,1.72,0,.245,.29,.228)
   part(torso,fairy?0xec8597:mage?0xded6c8:0x402627,0,1.88,-.03,.29,.19,.28)
   if(!fairy)part(torso,mage?0xe2ded6:0x432c24,0,1.55,.16,.21,.29,.134)
   part(torso,gold,0,1.04,0,.35,.063,.31)
   for(const s of [-1,1]){
    part(torso,iron,s*.096,1.74,.208,.028,.035,.029)
    part(torso,fairy?0xa4bd65:robe,s*.35,1.25,.06,.12,.35,.128,ball,s*.32)
    part(torso,skin,s*.458,1,.09,.091,.11,.093)
    if(fairy){
     const wing=group(torso,s*.15,1.4,-.2);joints.push(wing)
     part(wing,0x9feadf,s*.35,.23,0,.205,.59,.067,ball,-s*.76)
     part(wing,0xffc1da,s*.31,-.18,0,.18,.4,.071,ball,s*.85)
    }else{
     part(torso,gold,s*.26,1.44,0,.178,.104,.235)
     part(torso,iron,s*.18,.132,0,.137,.136,.186)
    }
   }
   if(fairy)blossom(torso,.16,1.98,.12,.094)
   else{
    part(torso,0x5b3929,.5,1.03,.16,.04,1.04,.04,block)
    if(smith)part(torso,steel,.5,2,.16,.24,.15,.15,block)
    else part(torso,mage?glow:gold,.5,2.12,.16,.16,.24,.16,rock)
    part(torso,gold,0,1.39,.26,.078,.1,.05,rock)
   }
  }else if(slime){
   part(torso,0xee629b,0,.51,0,.79,.64,.7)
   part(torso,0xffa2cc,0,.216,0,.85,.21,.76)
   for(const s of [-1,1]){
    part(torso,0x281e3d,s*.26,.61,.66,.079,.108,.046)
    part(torso,0xffffff,s*.26+.022,.653,.7,.023,.027,.023)
   }
   blossom(torso,.425,1,.32,.142)
  }else if(bee){
   part(torso,0x34232a,0,0,0,.49,.48,.72)
   for(let j=-1;j<2;j++)part(torso,0xfeb741,0,0,j*.32,.515-Math.abs(j)*.05,.508-Math.abs(j)*.05,.14)
   for(const s of [-1,1]){
    part(torso,iron,s*.22,.06,.58,.121,.154,.129)
    const wing=group(torso,s*.18,.32,0);joints.push(wing)
    part(wing,0xd4f6ff,s*.38,0,0,.58,.048,.24)
   }
   blossom(torso,0,.45,.46,.1)
  }else{
   const base=tree?0x60432e:iron,trim=tree?0x79913f:gold
   part(torso,base,0,1.38,0,.69,.87,.42,rock)
   part(torso,base,0,2.12,0,.388,.45,.36,rock)
   for(const s of [-1,1]){
    part(torso,tree?0xff5487:glow,s*.13,2.15,.33,.093,.036,.042,rock,s*.21)
    part(torso,base,s*.32,.51,0,.267,.56,.308,rock)
    part(torso,base,s*.31,.183,.1,.33,.214,.402,rock)
    const arm=group(torso,s*.76,1.86,0);joints.push(arm)
    part(arm,base,s*.095,-.51,.06,.219,.593,.278,rock,s*.25)
    part(arm,base,s*.21,-.96,.16,.26,.295,.27,rock)
    part(arm,base,0,0,0,.427,.372,.418,rock)
    if(tree){
     for(let j=0;j<4;j++)part(torso,j%2?0xf785a4:0xffbad0,s*(.19+j*.2),2.72-j*.137,.22*Math.cos(j),.51,.44,.51,rock,j)
     for(let j=0;j<3;j++)part(arm,base,s*(.05+j*.12),-1.26,.28,.07,.25,.08,rock)
    }else{
     for(let j=0;j<3;j++){
      part(arm,steel,s*j*.13,.37,0,.106,.43+j*.1,.16,spike,-s*(.15+j*.28))
      part(torso,j===0?steel:iron,s*.27,1.78-j*.27,.28,.39,.17,.17,rock,s*.27)
      part(torso,trim,s*.27,1.67-j*.27,.39,.32,.032,.04,block,s*.27)
     }
     part(arm,gold,0,.03,.356,.295,.05,.067,block)
     part(torso,steel,s*.31,2.5,0,.142,.65,.19,spike,-s*.31)
     part(torso,steel,s*.32,.48,.25,.25,.32,.155,rock)
    }
   }
   if(titan){
    const fist=joints[0]
    part(fist,0x734529,-.21,-.92,.4,.048,.85,.05,block)
    part(fist,iron,-.21,-1.64,.4,.5,.263,.24,block)
    for(const s of [-1,1])part(fist,gold,-.21+s*.37,-1.64,.4,.06,.28,.254,block)
    part(fist,glow,-.21,-1.64,.655,.11,.11,.025,block,.785)
    part(torso,glow,0,1.68,.476,.096,.21,.092,rock)
    // 分層肩鎧、額冠、腰帶及胸甲電紋
    for(const s of [-1,1]){
     const arm=joints[s>0?1:0]
     for(let i=0;i<4;i++){
      part(arm,i%2?iron:steel,s*.085*i,.18-i*.098,.12,.37-i*.035,.13,.31,rock,s*.22)
      part(arm,gold,s*(.01+.082*i),.139-i*.096,.374-i*.018,.226-i*.029,.027,.038,block,s*.21)
      part(torso,i%2?steel:iron,s*(.15+.10*i),.87-.046*i,.24,.15,.32,.17,rock,s*.2)
     }
     part(torso,iron,s*.125,2.31,.306,.209,.061,.106,rock,s*.32)
     part(torso,gold,s*.258,2.35,.245,.043,.231,.046,rock,-s*.46)
     part(torso,steel,s*.21,2,.281,.096,.191,.087,rock,-s*.45)
     for(let j=0;j<7;j++){
      const u=.093+j*.062
      part(torso,glow,s*u,1.63+j*.047+(j%2)*.038,.45-.12*u,.046,.013,.012,block,s*(j%2?-.19:.87))
     }
     part(torso,iron,s*.51,1.36,-.4,.39,1.17,.12,rock,s*.32)
    }
    part(torso,gold,0,2.4,.339,.055,.245,.065,rock)
    part(torso,gold,0,1.03,.414,.157,.14,.089,rock)
    part(torso,glow,0,1.03,.491,.072,.076,.039,rock)
    root.scale.setScalar(1.82)
   }
  }
  const actor={root,type,npc,titan,torso,hit:0,attack:0,animate(t,dt){
   const a=Math.sin(this.attack*Math.PI)
   this.hit=Math.max(0,this.hit-dt);this.attack=Math.max(0,this.attack-dt*2.3)
   torso.rotation.x=-this.hit*1.1+a*.28
   torso.position.y=(bee?1.45:fairy?.54:0)+Math.sin(t*(bee?5:2.6)+x)*(bee||fairy?.15:.022)
   if(slime)torso.scale.y=1+.086*Math.sin(t*4)-a*.24
   joints.forEach((j,i)=>{
    if(bee||fairy)j.rotation.z=(i?1:-1)*Math.sin(t*(bee?39:12))*.62
    else j.rotation.x=-.15+Math.sin(t*2+i*3)*.12-a*1.84
   })
  }}
  root.userData.actor=actor
  return actor
 }
 return {actor,part,group}
})()
