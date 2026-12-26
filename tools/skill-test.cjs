const assert=require('node:assert/strict')
const {schools,duel}=require('../data/skills')
assert.equal(schools.length,6)
const titles=new Set()
for(const [j,c] of schools.entries()){
 assert.equal(c.skills.length,10)
 titles.add(c.passive)
 for(const [i,s] of c.skills.entries()){
   titles.add(s.title)
   const d=duel(j,false,()=>.9)
   d.hero.hp-=190
   if(s.key===9)d.ally.hp=0
   const before=JSON.stringify(d.units)
   assert.equal(d.cast(i,0,s.level-1),false)
   assert.ok(d.cast(i),s.title)
   assert.equal(d.cast(i),false)
   for(let n=0;n<17;n++)d.tick(.05)
   assert.ok(d.effects.length,s.title)
   assert.notEqual(JSON.stringify(d.units),before,s.title)
   if(s.key===30||s.key===50)assert.equal(d.mobs[0].hp,291)
   if(s.key===9)assert.equal(d.ally.hp,200)
   if(s.key===32||s.key===54)assert.equal(d.mobs[2].hp,500)
   if(s.key===52){
     const p=duel(5,true,()=>.9);p.cast(2)
     p.tick(.5)
     assert.ok(p.mobs[0].hp>d.mobs[0].hp)
     assert.ok(p.mobs[0].status.定身<d.mobs[0].status.定身)
   }
   d.fight(true)
   for(let n=0;n<260;n++)d.tick(.05)
   for(const u of d.units)assert.ok(u.hp>=0&&u.hp<=u.max&&u.mp>=0,s.title)
 }
}
assert.equal(titles.size,66)
const exec=duel(4);exec.mobs[0].hp=122;exec.cast(9);exec.tick(.6)
assert.equal(exec.mobs[0].hp,0)
const moon=duel(5);moon.mobs[0].hp=100;moon.cast(7);moon.tick(.6)
assert.ok(moon.mobs[1].hp<=215)
console.log('六職 66 種技能名稱、60 招施放、等級、交戰、斬殺、連鎖與光鞭對人差異通過')
