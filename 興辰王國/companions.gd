extends Node3D
# TODO 待拍板：出沒區、捕捉率、餵食、忠誠、攻擊、復活規則、跟隨距離。
const NAMES := ["小霜狼","暗影貓","小獵犬","兔子","杜賓狗"]
const AREAS := [5,2,3,1,4]
var g
var animal
var wild
var pet: Dictionary={}
var next_attack:=0.0
var next_walk:=0.0
var waypoint:=Vector3.ZERO

func body(title:String,p:Vector3):
	var b:=CharacterBody3D.new()
	b.collision_layer=4
	b.collision_mask=1
	var mesh:=MeshInstance3D.new()
	var cap:=CapsuleMesh.new()
	cap.radius=0.27
	cap.height=0.7
	mesh.mesh=cap
	mesh.position.y=0.35
	b.add_child(mesh)
	var collision:=CollisionShape3D.new()
	var form:=CapsuleShape3D.new()
	form.radius=0.25
	form.height=0.7
	collision.shape=form
	collision.position.y=0.35
	b.add_child(collision)
	var label:=Label3D.new()
	label.text=title
	label.position.y=1.15
	label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
	label.pixel_size=0.013
	label.font_size=38
	label.outline_size=9
	b.add_child(label)
	add_child(b)
	b.position=p
	return b

func prepare(world):
	g=world
	var c=g.db.active
	var idx:=AREAS.find(g.battle.zone)
	if idx>=0 and not c.pets.any(func(p):return p.kind==idx):
		wild=body("野生 · "+NAMES[idx],Vector3(-4,0,11))
	for p in c.pets:
		if p.out and p.hp>0:
			summon(p)
			break

func summon(p):
	if animal:
		animal.queue_free()
	animal=null
	if pet:
		pet.out=false
	pet=p
	if pet:
		pet.out=true
		animal=body(NAMES[int(p.kind)],g.hero.position)
		next_walk=0

func capture(food:String)->String:
	if not wild or g.battle.flat(wild.position,g.hero.position)>2.5:
		return "請靠近野生寵物"
	var c=g.db.active
	if food not in ["肉","胡蘿蔔"] or c.items.get(food,0)<1:
		return "誘餌不足"
	c.items[food]-=1
	if randf()>0.65:
		return "捕捉未成功"
	var idx:=AREAS.find(g.battle.zone)
	c.pets.append({"kind":idx,"hp":50,"level":1,"xp":0,"loyal":60,"mode":0,"out":false})
	wild.queue_free()
	wild=null
	return "獲得 "+NAMES[idx]+" 項圈"

func reward(xp:int):
	if pet and pet.level<30:
		pet.xp+=xp
		while pet.xp>=100 and pet.level<30:
			pet.xp-=100
			pet.level+=1

func tick():
	if not animal or pet.mode==2:
		return
	var a=g.battle
	var enemy=a.target if pet.mode==1 else {}
	var dest:Vector3=g.hero.position if enemy.is_empty() else enemy.body.position
	if a.flat(dest,animal.position)<1.45 and a.clear_shot(animal.position,dest):
		if not enemy.is_empty() and a.clock>=next_attack:
			next_attack=a.clock+1.5
			a.hit(enemy,3+int(pet.level))
			pet.hp=maxi(0,pet.hp-1)
			if pet.hp<=0:
				summon({})
		return
	if a.clock>=next_walk:
		next_walk=a.clock+0.35
		var route=g.terrain.route(animal.position,dest)
		waypoint=animal.position if route.is_empty() else Vector3(route[0].x,0,route[0].y)
	var dir:Vector3=(waypoint-animal.position).normalized()
	animal.velocity=Vector3(dir.x*4.4,-2,dir.z*4.4)
	animal.move_and_slide()
