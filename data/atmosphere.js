'use strict'
function atmosphere(scene,hero,game,sun){
 const T=THREE
 // 在物件座標取樣，材質顆粒會跟著關節移動。
 let seed=9127
 function rand(){seed=Math.imul(seed,1664525)+1013904223>>>0;return seed/4294967296}
 const pixels=new Uint8Array(256*256)
 for(let i=0;i<pixels.length;i++)pixels[i]=rand()*255
 const tex=new T.DataTexture(pixels,256,256,T.RedFormat)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.needsUpdate=true
 const done=new WeakSet()
 function finish(o){
  const m=o.material
  if(!m?.isMeshStandardMaterial||m.userData.clean||done.has(m))return
  done.add(m)
  m.onBeforeCompile=s=>{
   s.uniforms.grain={value:tex}
   s.vertexShader='varying vec3 localStone; varying vec3 worldStone;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec4 pStone=vec4(position,1.);
    #ifdef USE_INSTANCING
      pStone=instanceMatrix*pStone;
    #endif
    localStone=pStone.xyz;
    worldStone=(modelMatrix*pStone).xyz;`)
   s.fragmentShader='uniform sampler2D grain; varying vec3 localStone; varying vec3 worldStone;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec2 uvRock=localStone.xz+localStone.y*vec2(.57,.76);
    float n1=texture2D(grain,uvRock*.028).r-.5;
    float n2=texture2D(grain,uvRock*.22).r-.5;
    float n3=texture2D(grain,uvRock*.006).r-.5;
    float patina=n1*.32+n2*.48+n3*.22;
    diffuseColor.rgb*=max(.38,1.+patina);
    float wet=1.-smoothstep(.02,.18,worldStone.y);
    diffuseColor.rgb*=mix(vec3(.77,.72,.8),vec3(1.),smoothstep(.0,.6,worldStone.y));
    diffuseColor.rgb*=1.-wet*.18;`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
      roughnessFactor=clamp(roughnessFactor+patina*.32-wet*.39,.19,.95);`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=normalize(normal+vec3(n1,n2,n3)*(.09+.11*wet));`).replace('#include <opaque_fragment>',`float edgeStone=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
    outgoingLight+=edgeStone*vec3(.105,.079,.06)+metalnessFactor*(.055+.23*max(0.,normal.y))*vec3(.71,.87,1.);
    #include <opaque_fragment>`)
   m.userData.after?.(s)
  }
  m.needsUpdate=true
 }
 scene.traverse(finish)
 const smudge=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:`
 varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;void main(){gl_FragColor=vec4(.046,.029,.06,.69*pow(max(0.,1.-length(q)),1.55));}`})
 const disc=new T.PlaneGeometry(1,1)
 function shade(root,x,z,r,y=.065){
  const obj=new T.Mesh(disc,smudge);root.add(obj);obj.rotation.x=-Math.PI/2
  obj.position.set(x,y,z);obj.scale.set(2*r,r*1.48,1)
 }
 shade(hero,0,0,1.24,.087)
 for(const persons of game.actors)for(const a of persons)shade(a.root,0,0,1.37)
 const village=game.actors[0][0].root.parent
 shade(village,0,0,6.4)
 for(const s of [-1,1]){
  for(const z of [-5.6,3.55,9.6])shade(village,s*4.1,z,1.35)
  for(const [x,z] of [[7,-9],[12,.4],[9,11]])shade(village,s*x,z,7.4)
 }
 const light=new T.DirectionalLight(0x9ac3ff,1.08)
 light.position.set(5,6,6);scene.add(light)
 const focus=new T.PointLight(0xffcb81,10,6)
 scene.add(focus)
 const sparks=new T.InstancedMesh(new T.OctahedronGeometry(),new T.MeshBasicMaterial({color:0xffc397,transparent:true,opacity:.82}),235)
 sparks.frustumCulled=false;scene.add(sparks)
 const spots=Array.from({length:235},()=>[rand()*30-15,rand()*11,rand()*30-15,rand()*5])
 const proxy=new T.Object3D()
 // 亮窗及燈火的柔光由光源位置投影，不使用整張底圖。
 const glowGeo=new T.PlaneGeometry(1,1)
 const halo=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
 vertexShader:`varying vec2 q;void main(){q=uv*2.-1.;vec4 v=modelViewMatrix*vec4(0.,0.,0.,1.);v.xy+=position.xy*2.75;gl_Position=projectionMatrix*v;}`,
 fragmentShader:`varying vec2 q;void main(){float a=pow(max(0.,1.-length(q)),4.);gl_FragColor=vec4(1.,.49,.12,a*.82);}`})
 for(const s of [-1,1])for(const z of [-5.6,3.55,9.6]){
  const g=new T.Mesh(glowGeo,halo);g.position.set(s*4.1,3.28,z);village.add(g)
 }
 let prev=-1
 return t=>{
  const id=[0,1,2,1,0,1,2,2][game.zone]
  if(game.zone!==prev){
   prev=game.zone;sun.intensity=[2.45,3.15,1.25][id];sun.color.setHex([0xffc584,0xffe8c6,0x88b8ff][id])
   scene.fog.density=game.zone?[.021,.032,.037][id]:.012
   sparks.material.color.setHex([0xffc38b,0xffbcd9,0x81dcff][id])
   focus.color.setHex([0xffc183,0xffdcad,0x84bdff][id])
   const a=game.arena;if(a){sun.color.setHex(a.light);sparks.material.color.setHex(a.glow);focus.color.setHex(a.light)}
  }

  focus.position.copy(hero.position);focus.position.y=3.6;focus.position.z+=1.65
  for(let i=0;i<spots.length;i++){
   const [x,y,z,a]=spots[i],size=id===1?.059:.026
   proxy.position.set(x+Math.sin(a+t*.8)*1.85,11-(y+t*(.48+a*.1))%11,z+Math.sin(t+a)*.96)
   proxy.rotation.set(a+t,t*.7,a);proxy.scale.set(size,size*.37,size*.6);proxy.updateMatrix();sparks.setMatrixAt(i,proxy.matrix)
  }
  sparks.instanceMatrix.needsUpdate=true
 }
}
