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
 const npcModels={傳送師:['npcMage',3.2],村長:['npcElder',3.15],武器商人:['npcSmith',3.2],雜貨商人:['npcPotion',3.05],世界BOSS報名員:['npcBoss',3.2]}
 function actor(parent,type,x,z){
  const root=group(parent,x,0,z),torso=group(root),joints=[]
  let skinned=null
  const titan=type==='深海海妖王',tree=type==='櫻樹精',bee=type==='櫻花蜜蜂',slime=type==='櫻花史萊姆',fairy=type==='櫻花花妖精'
  const npc=['傳送師','武器商人','雜貨商人','世界BOSS報名員','村長','守衛'].includes(type)
  const mage=type==='傳送師',smith=type==='武器商人'
  const robe=mage?0x1a407c:smith?0x723f29:0x8d3444
  const beast=/鹿靈|巨牛|劍齒虎|霜狼|冰晶狐|蜥蜴/.test(type)
  const bug=/蜘蛛|毒蠍/.test(type)
  const bat=type==='洞窟蝙蝠'
  if(beast||bug||bat){
   const color=({'翡翠鹿靈':0x52bda1,'荒原巨牛':0x694434,'荒原劍齒虎':0xd69b44,'冰原霜狼':0xc3e2ff,'冰晶狐':0x74b3e9,'水晶蜥蜴':0x7962bb,'森林蜘蛛':0x362943,'沙漠毒蠍':0x9f4525,'洞窟蝙蝠':0x584778})[type]
   const y=bug?.5:bat?0:.92
   part(torso,color,0,y,0,.54,.43,.89,rock)
   part(torso,color,0,y+.24,.71,.39,.39,.46,rock)
   if(type==='荒原劍齒虎')for(const side of [-1,1]){
    part(torso,0xffedc2,side*.17,y-.09,1.06,.068,.4,.08,spike,Math.PI)
    for(let i=0;i<3;i++)part(torso,0x3e251f,side*.41,y+.14,.3-i*.31,.1,.26,.055,rock,.26)
   }
   for(const sign of [-1,1]){
    part(torso,glow,sign*.186,y+.32,1.08,.052,.056,.068)
    if(bat){
     const wing=group(torso,sign*.23,0,0);joints.push(wing)
     part(wing,color,sign*.6,0,0,.9,.08,.72,rock)
    }else{
     for(let i=0;i<(bug?4:2);i++){
      const l=group(torso,sign*.39,y-.07,bug?-.6+i*.39:i-.5)
      joints.push(l)
      part(l,color,bug?sign*.32:0,bug?-.14:-.39,0,.12,bug?.47:.49,.14,rock,bug?sign*.89:0)
     }
    }
    if(!bug)part(torso,/鹿靈|巨牛/.test(type)?gold:color,sign*.26,y+.66,.65,.137,/鹿靈|巨牛/.test(type)?1.14:.54,.15,spike,-sign*.49)
   }
   if(type==='沙漠毒蠍')for(let i=0;i<6;i++)part(torso,i===5?gold:color,0,.6+i*.2,-.4-Math.sin(i*.65)*.68,.19,.22,.22,rock)
   if(type==='冰晶狐')part(torso,0xe9fbff,0,1.12,-.9,.34,.46,.72,rock)
  }else if(/蘑菇|沙蟲/.test(type)){
   const cap=type==='毒蘑菇怪'
   for(let j=0;j<5;j++)part(torso,cap?0xd7c5af:0xb28641,0,.25+j*.29,cap?0:Math.cos(j)*.28,.5,.36,.48)
   part(torso,cap?0x9d448d:0x593124,0,1.55,0,cap?1:.55,.54,.83,cap?ball:rock)
   for(const side of [-1,1])part(torso,glow,side*.18,1,.48,.065,.082,.052)
  }else if(npc&&window.StarModels?.[npcModels[type]?.[0]]){
   // 有立體模型的村民直接換上整尊模型，其餘沿用幾何造型。
   const [key,size]=npcModels[type],m=starModel(key),o=new T.Mesh(m.g,m.mat);o.scale.setScalar(size);o.castShadow=o.receiveShadow=true;torso.add(o)
  }else if(npc||fairy||type==='雪姬'||type==='亡靈法師'){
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
  }else if(titan&&window.StarModels?.kraken){
   const m=starModel('kraken'),o=new T.Mesh(m.g,m.mat);o.scale.setScalar(4.4);o.position.y=2.2;o.castShadow=o.receiveShadow=true;torso.add(o)
   skinned=o;root.scale.setScalar(1.52)
  }else if(titan){
   for(let i=0;i<8;i++){
    const a=i*Math.PI/4,tentacle=group(torso,0,.85,0)
    tentacle.rotation.y=a
    for(let j=0;j<8;j++){
     const r=.28-j*.023
     part(tentacle,j%2?0x167382:0x244568,0,-.66*Math.sin(j*.42),.38+j*.172,r,r,r*1.6)
     part(tentacle,glow,.04,-.66*Math.sin(j*.42)+r,.38+j*.172,.046,.036,.06)
    }
   }
   part(torso,0x146376,0,1.58,0,.71,.98,.52)
   part(torso,0x76cecb,0,2.45,0,.52,.62,.45)
   for(const s of [-1,1]){
    part(torso,glow,.2*s,2.52,.415,.12,.04,.048,rock,.2*s)
    const arm=group(torso,s*.64,2,0);joints.push(arm)
    part(arm,0x268d98,s*.21,-.52,0,.25,.78,.22,ball,s*.34)
    for(let j=0;j<3;j++)part(arm,gold,s*(.4+.12*j),-1.3,.1,.062,.61,.09,spike,3.14)
    for(let j=0;j<4;j++)part(torso,0x389ea5,s*(.46+.16*j),2.38+j*.08,-.15,.2,.83,.09,spike,-s*.73)
   }
   for(let j=-2;j<=2;j++)part(torso,gold,j*.21,3,.22,.14,1-Math.abs(j)*.18,.15,spike,-j*.2)
   part(torso,glow,0,2.85,.45,.11,.18,.1,rock)
   root.scale.setScalar(1.52)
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
   const base=tree?0x60432e:({哥布林酋長:0x51834b,沙漠巨人:0xa07441,沙漠盜墓者:0xb46e37,冰原巨熊:0xb5c9dd,魔族小惡魔:0x953333,魔族士兵:0x512b3b}[type]||iron),trim=tree?0x79913f:gold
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

  }
  const actor={root,type,npc,titan,torso,hit:0,attack:0,charge:0,animate(t,dt){
   const a=Math.sin(this.attack*Math.PI)
   this.hit=Math.max(0,this.hit-dt);this.attack=Math.max(0,this.attack-dt*2.3)
   torso.rotation.x=-this.hit*1.1+a*.28
   torso.position.y=(bee||bat?1.45:fairy?.54:0)+Math.sin(t*(bee?5:2.6)+x)*(bee||fairy?.15:.022)
   if(slime)torso.scale.y=1+.086*Math.sin(t*4)-a*.24
   if(skinned){
    // 整尊模型沒有骨架：以浮沉、搖擺、蓄力後仰與前撲表現動作。
    this.rise=(this.rise||0)+(this.charge-(this.rise||0))*Math.min(1,dt*4)
    const r=this.rise,breathe=Math.sin(t*1.7)
    torso.position.y=.22+breathe*.18+r*.55-a*.25;torso.position.z=a*1.1-r*.35
    torso.rotation.x=-this.hit*.45+a*.42-r*.2;torso.rotation.z=Math.sin(t*.9)*.035+(r>.5?Math.sin(t*26)*.012:0)
    skinned.scale.set(4.4*(1-breathe*.012),4.4*(1+breathe*.018+r*.05),4.4)
   }
   joints.forEach((j,i)=>{
    if(beast||bug)j.rotation.x=Math.sin(t*5+i*3)*.21-a*.32
    else if(bee||fairy||bat)j.rotation.z=(i?1:-1)*Math.sin(t*(bee?39:12))*.62
    else j.rotation.x=-.15+Math.sin(t*2+i*3)*.12-a*1.84
   })
  }}
  root.userData.actor=actor
  return actor
 }
 return {actor,part,group}
})()
