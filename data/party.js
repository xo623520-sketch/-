'use strict'
const trialJobs=['騎士','妖精','刺客','法師','白夜']
const loadout=['長劍','長弓','雙刃','月杖','妖刀']
const strikes=['重擊斬','連射','背刺','月光彈','月爪斬']
function dressKnight(body,arms,piece,silver,gold,red){
 const initial=[arms[0].children.filter((m,i)=>[4,8,9].includes(i)),arms[1].children.slice(4,6)]
 const extra=arms.map(a=>{const g=new THREE.Group();a.add(g);return g})
 const hair=piece(body,0x8e562d,0,1.69,.28,.39,.66,.21,new THREE.SphereGeometry(.5,12,10))
 const palette=[red,0x1c734e,0x543077,0x504abc,0x71374f]
 const armor=[silver,0xa8c996,0x605d71,0xded2ff,0xf5f3ff]
 const details=[]
 body.traverse(m=>{
  if(!m.isMesh)return
  const c=m.material.color.getHex()
  if(c===silver||c===red)details.push([m,c===red?palette:armor])
 })
 const equipment=initial.flat(),cloth=body.children.find(m=>m.geometry?.type==='PlaneGeometry')
 function wear(job){
  const worn=StarStore.d.worn
  equipment.forEach(m=>m.visible=!job&&!!worn[0])
  for(const g of extra)g.visible=!!worn[0]
  if(cloth)cloth.visible=!!worn[5]
  for(const arm of arms)arm.children[3].visible=!!worn[3]
 }
 body.userData.wear=wear
 return (job,female)=>{
  body.scale.x=female?.92:1;hair.visible=!!female||job===4;hair.material.color.setHex(job===4?0xeeeaff:0x8e562d);hair.scale.y=job===4?1.35:.66
  for(const [m,colors] of details)m.material.color.setHex(colors[job])
  wear(job)
  for(const g of extra){for(const m of [...g.children]){m.geometry.dispose();m.material.dispose()}g.clear()}
  if(job===4){
   piece(extra[1],gold,0,-.58,-.18,.25,.045,.09)
   piece(extra[1],silver,0,-.58,-.85,.06,.075,1.34)
  }else if(job===1){
   const bow=piece(extra[0],gold,0,-.54,-.26,1,1,1,new THREE.TorusGeometry(.88,.04,6,22,2.6))
   bow.rotation.set(0,Math.PI/2,-1.3)
   piece(extra[0],silver,0,-.54,-.49,.02,1.7,.02)
   piece(extra[1],gold,0,-.55,-.52,.045,.045,1.16)
  }else if(job===2){
   for(const g of extra){
    piece(g,gold,0,-.58,-.16,.26,.055,.06)
    piece(g,silver,0,-.58,-.48,.096,.072,.59)
   }
  }else if(job===3){
   piece(extra[1],gold,0,-.38,-.17,.065,2.32,.065)
   piece(extra[1],0x75d7ff,0,.87,-.17,.2,.31,.2,new THREE.OctahedronGeometry(1))
  }
 }
}
function mantle(hero){
 const T=THREE
 const field=new T.Group();hero.add(field);field.position.y=1.19
 const shell=new T.Mesh(new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:{pulse:{value:1}},
  vertexShader:'varying vec3 n,v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-p.xyz;gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying vec3 n,v;uniform float pulse;void main(){float rim=pow(1.-abs(dot(normalize(n),normalize(v))),2.);gl_FragColor=vec4(1.,.84,.46,(.035+.79*rim)*pulse);}'
 }))
 shell.scale.set(1.08,1.42,1.08);field.add(shell)
 const halo=new T.Mesh(new T.TorusGeometry(.91,.025,8,64),new T.MeshBasicMaterial({color:0xffde8a,transparent:true,opacity:.83,depthWrite:false}))
 halo.rotation.x=Math.PI/2;field.add(halo)
 field.visible=false
 return (active,t)=>{field.visible=active;shell.material.uniforms.pulse.value=.9+.1*Math.sin(4*t);halo.position.y=-.7+.12*Math.sin(t*3)}
}
