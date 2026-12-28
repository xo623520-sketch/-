extends Node3D
# TODO 待拍板：出生間距、無敵、仇恨、招式半徑、前搖與傷害、所有掉落和成長值。
const SAFE := 8.0
const GRACE := 2.0
const MOVES := [["海嘯衝擊",3.4],["水牢束縛",1.8],["觸手拍擊",2.5],["海妖歌聲",4.0]]
const RANGE := [[0,0],[2,7],[10,14],[15,18],[20,27],[24,31],[36,45],[50,50]]
const DROPS := ["","花蜜","水晶碎片","獸皮","砂晶","冰晶","魔核","海妖鱗片"]
var g
var c: Dictionary
var zone := 0
var sites := {}
var npcs := {}
var pets
var mobs := []
var target := {}
var approach := ""
var registered := false
var total := 0
var grace := 0.0
var clock := 0.0
var attacking := false
var cooldown := 0.0
var signup := false
var pending := -1
var warning
var impact := Vector3.ZERO
var phase := 0
var alarm := 0.0
var effects := {}
var cd := {}
var auto := false
var drops := []
var log_lines := []
var queued := -1
var fallen := []
var boss_timer := 3.0
var regen_at := 0.0

func reset_map(index: int):
	g.stop_input()
	for node in get_children():
		remove_child(node)
		node.queue_free()
	c=g.db.active
	zone=index
	c.zone=zone
	registered=false
	signup=false
	pending=-1
	total=0
	phase=0
	alarm=0
	warning=null
	target={}
	approach=""
	auto=false
	attacking=false
	queued=-1
	cd.clear()
	cooldown=0
	mobs.clear()
	fallen.clear()
	npcs.clear()
	drops.clear()
	effects.clear()
	sites=preload("res://compass.gd").SITES.duplicate(true) if zone==0 else {"傳送師":[Vector2(4,13),"4ccaff"]}
	if zone==7:
		sites["世界 BOSS 報名員"]=[Vector2(-3,12),"ff8475"]
	g.populate()
	g.hero.position=Vector3(0,0,12)
	g.hero.rotation=Vector3.ZERO
	g.yaw=0
	g.zoom=24
	grace=GRACE
	if zone>0 and zone<7:
		var names=preload("res://dashboard.gd").ZONES[zone][2].split("、")
		for i in 4:
			spawn(names[i],[Vector3(-6,0,3),Vector3(6,0,3),Vector3(-6,0,-5),Vector3(6,0,-5)][i],i)
	pets=preload("res://companions.gd").new()
	add_child(pets)
	pets.prepare(g)
	g.follow()

func spawn(title:String,at:Vector3,i:int):
	if at.distance_to(g.hero.position)<SAFE or at.distance_to(Vector3(0,0,12))<SAFE:
		return
	var level := roundi(lerpf(RANGE[zone][0],RANGE[zone][1],i/3.0))
	var hp := 800 if zone==7 else 30+level*5
	var body:=CharacterBody3D.new()
	body.collision_layer=2
	body.collision_mask=3
	body.position=at
	var col:=CollisionShape3D.new()
	var shape:=CapsuleShape3D.new()
	shape.radius=0.35
	shape.height=1.8
	col.shape=shape
	col.position.y=0.9
	body.add_child(col)
	add_child(body)
	var visual:=MeshInstance3D.new()
	var mesh:=CapsuleMesh.new()
	mesh.height=3.2 if zone==7 else 1.6
	mesh.radius=0.76 if zone==7 else 0.35
	visual.mesh=mesh
	visual.position.y=mesh.height/2
	var mat:=StandardMaterial3D.new()
	mat.albedo_color=Color("243456") if zone==7 else Color(["cf7094","684783","7b5142","d88839"][i])
	visual.material_override=mat
	body.add_child(visual)
	visual.transparency=1
	visual.create_tween().tween_property(visual,"transparency",0.0,0.7)
	var label:=Label3D.new()
	label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	label.position.y=mesh.height+0.65
	label.font_size=36
	label.pixel_size=0.014
	label.outline_size=9
	body.add_child(label)
	var m={"title":title,"level":level,"hp":hp,"max":hp,"body":body,"visual":visual,"label":label,"home":at,"next":0.0,"aggro":false,"active":i%2==1,"born":clock,"move":i,"fx":{},"burn":0.0}
	mobs.append(m)
	nameplate(m)

func nameplate(m):
	var filled:=ceili(10.0*m.hp/m.max)
	m.label.text="%s Lv.%d\n%s%s"%[m.title,m.level,"█".repeat(filled),"░".repeat(10-filled)]
	m.label.modulate=Color("ffaaa0") if m.aggro else Color.WHITE

func near(key: String) -> bool:
	return npcs.has(key) and flat(g.hero.position,npcs[key].position)<2.7

func flat(a:Vector3,b:Vector3)->float:
	return Vector2(a.x,a.z).distance_to(Vector2(b.x,b.z))

func pick(point:Vector2)->bool:
	if pets.wild and g.camera.unproject_position(pets.wild.position).distance_to(point)<52:
		g.dash.pet_page()
		return true
	for key in npcs:
		if g.camera.unproject_position(npcs[key].position).distance_to(point)<44:
			walk_to(key)
			return true
	for m in mobs:
		if g.camera.unproject_position(m.body.position+Vector3.UP).distance_to(point)<47:
			target=m
			approach=""
			attacking=true
			g.path.clear()
			return true
	return false

func walk_to(key):
	stop()
	approach=key
	if near(key):
		interact(key)
	else:
		g.go(npcs[key].position)

func stop():
	attacking=false
	auto=false
	queued=-1
	approach=""
	g.path.clear()

func interact(key):
	if not near(key):
		return
	stop()
	g.dash.npc(key)

func pay(dest:int,hour:int) -> String:
	if dest!=pending or dest<0 or dest>8:
		return "請先選擇目的地"
	pending=-1
	var boss:=dest==8
	if boss:
		if zone!=7 or not near("世界 BOSS 報名員"):
			return "請找祭壇報名員"
		if registered:
			return "在場不可重複報名"
		if hour!=20:
			return "每天晚上 8 點開放報名"
		if flat(g.hero.position,Vector3.ZERO)<SAFE:
			return "請退至祭壇外圍"
	elif dest==zone or not near("傳送師"):
		return "請找傳送師"
	var fee:=25000 if boss else 5000
	if c.coin<fee:
		return "金幣不足"
	c.coin-=fee
	if boss:
		registered=true
		spawn("深海海妖王",Vector3.ZERO,0)
		boss_timer=3
		log_event("深海海妖王已在祭壇現身")
		g.persist()
		return "報名成功，扣除 $25000"
	g.travel(dest)
	return "回到村莊，生命與魔力已恢復" if dest==0 else "傳送成功，扣除 $5000"

func warn():
	if is_instance_valid(warning):
		warning.queue_free()
	var size:float=MOVES[phase][1]
	impact=Vector3.ZERO if phase in [2,3] else g.hero.position
	impact.y=0.07
	alarm=2.0
	warning=MeshInstance3D.new()
	var disc:=CylinderMesh.new()
	disc.top_radius=size
	disc.bottom_radius=size
	disc.height=0.025
	warning.mesh=disc
	var mat:=StandardMaterial3D.new()
	mat.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	mat.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	mat.albedo_color=Color("ff251c98")
	warning.material_override=mat
	warning.position=impact
	add_child(warning)
	g.dash.say("%s　半徑 %.1f 公尺，離開紅區！"%[MOVES[phase][0],size])

func resolve():
	if not is_instance_valid(warning):
		return
	warning.queue_free()
	warning=null
	if flat(impact,g.hero.position)<=MOVES[phase][1] and grace<=0:
		hurt(mini(24,maxi(0,c.hp-1)))
		if phase==1:
			effects["定身"]=clock+1
	phase=(phase+1)%4
	boss_timer=4

func log_event(msg):
	log_lines.append(msg)
	if log_lines.size()>12:
		log_lines.pop_front()
	g.dash.say(msg)

func number(at: Vector3,msg:String,color:Color,big:=false):
	var l:=Label3D.new()
	l.text=msg
	l.modulate=color
	l.position=at+Vector3.UP*2.7
	l.pixel_size=0.014
	l.font_size=60 if big else 42
	l.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	l.no_depth_test=true
	add_child(l)
	var tw=l.create_tween()
	tw.tween_property(l,"position:y",l.position.y+1.7,0.85)
	tw.tween_callback(l.queue_free)

func hurt(n:int):
	if grace>0 or n<1 or c.hp<=0:
		return
	if "精靈敏捷" in c.skills and randf()<0.08:
		number(g.hero.position,"Miss",Color.GRAY)
		return
	if active("護盾"):
		n=maxi(1,n/2)
	c.hp=maxi(0,c.hp-n)
	number(g.hero.position,"−"+str(n),Color("ff6960"))
	flinch(g.avatar.get_child(0))
	g.dash.refresh()
	if c.hp==0:
		stop()
		g.dash.death()

func flinch(node):
	var mat=node.material_override
	var tw=node.create_tween()
	mat.emission_enabled=true
	mat.emission=Color.RED
	tw.tween_property(node,"rotation:x",0.25,0.07)
	tw.tween_property(node,"rotation:x",0.0,0.12)
	tw.parallel().tween_property(mat,"emission",Color.BLACK,0.12)

func active(key:String)->bool:
	return effects.get(key,0)>clock

func clear_shot(a:Vector3,b:Vector3)->bool:
	return g.terrain.clear_line(Vector2(a.x,a.z),Vector2(b.x,b.z))

func ai(m,dt):
	var b=m.body
	var pos:Vector3=b.position
	var d:=flat(pos,g.hero.position)
	var boss:=zone==7
	if clock-m.born<0.7 or m.fx.get("定身",0)>clock:
		return
	if boss:
		if alarm>0:
			alarm-=dt
			if alarm<=0:
				resolve()
			return
		boss_timer-=dt
		if boss_timer<=0 and grace<=0:
			warn()
			return
	var was=m.aggro
	if grace>0 or d>12 or flat(pos,m.home)>10 or active("隱匿"):
		m.aggro=false
	elif (m.active and d<6) or (boss and d<2):
		m.aggro=true
	if was!=m.aggro:
		nameplate(m)
	var reach:=1.75 if boss else 1.18
	if m.aggro and d<=reach and clear_shot(pos,g.hero.position):
		if clock>=m.next and grace<=0:
			m.next=clock+1.6
			b.rotation.y=atan2(pos.x-g.hero.position.x,pos.z-g.hero.position.z)
			swing(m.visual,reach-0.36)
			hurt(maxi(1,(12 if boss else 5)-int(g.gear_bonus(false)/4.0)))
		return
	if boss:
		return
	var dest:Vector3=g.hero.position if m.aggro else m.home
	if not m.aggro and flat(pos,m.home)<2:
		dest+=Vector3(sin(clock*0.65+m.move),0,cos(clock*0.65+m.move))*1.3
	if flat(dest,pos)<0.2:
		return
	if not clear_shot(pos,dest):
		if clock>=m.get("nav",0):
			m.nav=clock+0.5
			var route=g.terrain.route(pos,dest)
			m.corner=pos if route.is_empty() else Vector3(route[0].x,0,route[0].y)
		dest=m.get("corner",pos)
	var dir:Vector3=(dest-pos).normalized()
	b.rotation.y=lerp_angle(b.rotation.y,atan2(-dir.x,-dir.z),minf(1,dt*9))
	b.velocity=Vector3(dir.x,-1,dir.z)*(2.3 if m.aggro else 0.9)
	b.move_and_slide()

func swing(node,length):
	var arm:=MeshInstance3D.new()
	var box:=BoxMesh.new()
	box.size=Vector3(0.13,0.14,maxf(0.1,length))
	arm.mesh=box
	node.add_child(arm)
	arm.position.z=-length/2
	var tw=node.create_tween()
	tw.tween_property(node,"rotation:y",0.42,0.09)
	tw.tween_property(node,"rotation:y",0.0,0.13)
	tw.tween_callback(arm.queue_free)
const Skills := preload("res://abilities.gd")
func closest():
	var best=INF
	var choice={}
	for m in mobs:
		var d=flat(m.body.position,g.hero.position)
		if d<best and d<18:
			best=d
			choice=m
	return choice

func request(i:int):
	if zone==0:
		g.dash.safe()
		return
	var key:String="" if i<0 else Skills.LIST[int(c.job)][i]
	if i>=0:
		if key in Skills.PASSIVE or not c.skills.has(key):
			g.dash.say("請先學習可施放的技能")
			return
		if cd.get(key,0)>clock or cooldown>clock:
			g.dash.say("冷卻中")
			return
		if c.mp<Skills.cost(i):
			g.dash.say("魔力不足")
			return
		if Skills.BUFF.has(key):
			cast(i,key)
			return
	if target.is_empty():
		target=closest()
	if target.is_empty():
		g.dash.say("附近沒有目標")
		return
	queued=i
	attacking=true
	approach=""

func cast(i:int,key:String):
	c.mp-=Skills.cost(i)
	cd[key]=clock+Skills.recovery(i)
	cooldown=clock+0.35
	var tw=g.avatar.create_tween()
	var axis=["rotation:x","rotation:z","rotation:y","position:y"][int(c.job)]
	tw.tween_property(g.avatar,axis,[0.5,-0.4,1.1,0.35][int(c.job)],0.09)
	tw.tween_property(g.avatar,axis,0.0,0.22)
	if Skills.BUFF.has(key):
		effects[Skills.BUFF[key]]=clock+9
	g.dash.say(key)
	g.dash.refresh()

func hit(m,n:int,critical:=false):
	if m.hp<=0:
		return
	var at:Vector3=m.body.position
	m.aggro=true
	if zone==7:
		total+=mini(m.hp,n)
	m.hp=maxi(0,m.hp-n)
	number(at,str(n),Color.GOLD if critical else Color.WHITE,critical)
	nameplate(m)
	flinch(m.visual)
	if m.hp>0:
		return
	mobs.erase(m)
	if zone!=7:
		fallen.append({"title":m.title,"at":m.home,"i":m.move,"when":clock+45}) # TODO 待拍板：重生間隔
	if target==m:
		target={}
		attacking=false
		queued=-1
	m.body.collision_layer=0
	m.body.collision_mask=0
	m.label.hide()
	var tw=m.body.create_tween()
	tw.tween_property(m.visual,"rotation:z",1.57,0.4)
	tw.tween_callback(m.body.queue_free)
	if zone==7 and is_instance_valid(warning):
		warning.queue_free()
		warning=null
	var amount:int=m.level*4
	var money:int=200+m.level*10
	c.coin+=money
	pets.reward(amount)
	c.xp+=amount
	while c.xp>=100 and c.level<50:
		c.xp-=100
		c.level+=1
	if c.level==50:
		c.xp=mini(c.xp,100)
	log_event("%s　經驗 +%d　金幣 +%d"%[m.title,amount,money])
	number(at-Vector3(0,1,0),"經驗 +%d　金幣 +%d"%[amount,money],Color.GOLD)
	var drop:=Label3D.new()
	drop.text="◆ "+DROPS[zone]
	drop.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	drop.pixel_size=0.015
	drop.position=at+Vector3.UP*0.3
	add_child(drop)
	drops.append(drop)
	g.dash.refresh()
	g.persist()

func strike():
	if target.is_empty():
		return
	var m=target
	var p:Vector3=m.body.position
	var i:=queued
	var key:String="" if i<0 else Skills.LIST[int(c.job)][i]
	var ranged:=int(c.job) in [1,3] or key.contains("飛刀") or key=="毒霧彈"
	var reach:=7.0 if ranged else (1.9 if zone==7 else 1.45)
	if flat(g.hero.position,p)>reach or not clear_shot(g.hero.position,p):
		if g.path.is_empty() or clock>=m.get("chase",0):
			g.go(p)
			m.chase=clock+0.45
		return
	g.path.clear()
	if cooldown>clock:
		return
	var diff:Vector3=g.hero.position-p
	g.hero.rotation.y=lerp_angle(g.hero.rotation.y,atan2(diff.x,diff.z),0.22)
	if (-g.hero.basis.z).dot(-diff.normalized())<0.96:
		return
	queued=-1
	if i>=0:
		if c.mp<Skills.cost(i) or cd.get(key,0)>clock:
			return
		cast(i,key)
	else:
		cooldown=clock+(0.56 if active("加速") else 0.85)
	if not ranged:
		swing(g.avatar.get_child(0),reach-(0.76 if zone==7 else 0.35))
	if i<0 and randf()<0.04:
		number(p,"Miss",Color.GRAY)
		return
	for enemy in mobs.duplicate():
		if enemy!=m and (not key in Skills.AREA or flat(p,enemy.body.position)>4 or not clear_shot(p,enemy.body.position)):
			continue
		if key in ["盾擊","戰吼","冰凍術","暴風雪","冰霜新星","煙霧彈"] and zone!=7:
			enemy.fx["定身"]=clock+2
		if key.contains("毒") or key=="火焰斬":
			enemy.fx["中毒"]=clock+5
		if key=="月蝕詛咒":
			enemy.fx["詛咒"]=clock+7
		if key in ["重擊斬","重擊震波"] and zone!=7:
			enemy.body.move_and_collide(-diff.normalized()*0.65)
		var crit:=randf()<(0.35 if active("鷹眼") or key in ["背刺","致命一擊"] else 0.1)
		var dmg:int=preload("res://profiles.gd").STATS[int(c.job)][2]+c.level+g.gear_bonus(true)
		if i>=0:
			dmg+=i*3+6
		if enemy.fx.get("詛咒",0)>clock:
			dmg+=5
		if key in ["連射","爆裂連箭","飛刀連射","暗影連刺"]:
			dmg*=2
		if key=="割喉" and enemy.hp<enemy.max*0.25:
			dmg*=3
		hit(enemy,dmg*((3 if "暗影之心" in c.skills else 2) if crit else 1),crit)

func tick(dt):
	clock+=dt
	grace=maxf(0,grace-dt)
	if c.hp<=0:
		return
	if approach and near(approach):
		interact(approach)
		return
	for f in fallen.duplicate():
		if clock>=f.when and flat(g.hero.position,f.at)>=SAFE and mobs.all(func(other):return flat(other.body.position,f.at)>2):
			spawn(f.title,f.at,f.i)
			fallen.erase(f)
	pets.tick()
	if zone==0:
		return
	for m in mobs.duplicate():
		if m.fx.get("中毒",0)>clock and clock>=m.burn:
			m.burn=clock+1
			hit(m,4)
			if m.hp<=0:
				continue
		ai(m,dt)
		if c.hp<=0:
			return
	if clock>=regen_at and "月蝕親和" in c.skills:
		c.mp=mini(int(c.mp)+2,preload("res://profiles.gd").STATS[int(c.job)][1])
		regen_at=clock+2
		g.dash.refresh()
	if auto:
		if target.is_empty():
			target=closest()
		attacking=true
		if queued<0 and clock>=cooldown and not target.is_empty():
			for skill in c.buttons:
				var key=Skills.LIST[int(c.job)][int(skill)]
				if key in c.skills and clock>=cd.get(key,0) and c.mp>=Skills.cost(skill) and key not in Skills.BUFF:
					queued=skill
					break
		if c.settings.auto_hp and c.hp<preload("res://profiles.gd").STATS[int(c.job)][0]*0.4 and c.items.get("紅藥水",0)>0:
			g.dash.use(0)
	if attacking:
		strike()
	for drop in drops.duplicate():
		if auto or flat(drop.position,g.hero.position)<2:
			var key=DROPS[zone]
			c.items[key]=c.items.get(key,0)+1
			drops.erase(drop)
			drop.queue_free()
			log_event("已拾取 "+key)
			g.persist()
