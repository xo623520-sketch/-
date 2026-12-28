extends Node

var errors := []
func check(ok: bool, label: String):
	if not ok:
		errors.append(label)
		push_error(label)

func run(g):
	var t = g.terrain
	var hero = g.hero
	await get_tree().physics_frame
	await get_tree().physics_frame
	check(is_equal_approx(g.camera.rotation_degrees.x,-45.0),"45 度鏡頭")
	check(g.pad.global_position.y>0 and g.pad.global_position.y<get_viewport().get_visible_rect().size.y,"搖桿範圍")
	if DisplayServer.get_name()!="headless":
		await RenderingServer.frame_post_draw
		var img := get_viewport().get_texture().get_image()
		img.resize(850,478)
		img.save_png("res://../village-check.png")
	for i in t.bounds.size():
		var r: Rect2=t.bounds[i]
		var center := r.get_center()
		check(t.route(hero.position,Vector3(center.x,0,center.y)).is_empty(),t.kinds[i]+"不可落腳")
		for j in range(i):
			check(not r.intersects(t.bounds[j]),"重疊 %s %s %s"%[t.kinds[i],t.kinds[j],center])
	var start: Vector3=hero.position
	var click := InputEventMouseButton.new()
	click.button_index=MOUSE_BUTTON_LEFT
	click.pressed=true
	click.position=g.camera.unproject_position(Vector3(2,0,11))
	g._unhandled_input(click)
	check(not g.path.is_empty() and g.path[-1].distance_to(Vector2(2,11))<0.1,"滑鼠點地")
	var tap := InputEventScreenTouch.new()
	tap.pressed=true
	tap.position=g.camera.unproject_position(Vector3(-2,0,10))
	g._unhandled_input(tap)
	check(not g.path.is_empty() and g.path[-1].distance_to(Vector2(-2,10))<0.1,"觸控點地")
	var target := Vector3(4,0,-14)
	g.path=t.route(start,target)
	check(g.path.size()>=2,"繞噴泉過橋")
	var bridge := false
	for i in 650:
		await get_tree().physics_frame
		if abs(hero.position.z+6)<1.9:
			bridge=true
			check(abs(hero.position.x)<1.6,"不可走水面")
		if g.path.is_empty():
			break
	check(bridge and hero.position.distance_to(target)<0.1,"跨河抵達 "+str(hero.position))
	check((g.camera.position-hero.position).is_equal_approx(Vector3(0,0.8,0)+Vector3(0,1,1).normalized()*24),"跟隨鏡頭")
	for n in 8:
		var v := Vector2.RIGHT.rotated(n*PI/4)
		hero.position=start
		var e := InputEventScreenTouch.new()
		e.pressed=true
		e.position=g.layer.offset+g.pad.position+Vector2(92,92)
		g._unhandled_input(e)
		g.steer(e.position+v*60)
		for k in 16:
			await get_tree().physics_frame
		check((-hero.basis.z).dot(Vector3(v.x,0,v.y))>0.99 and hero.position.distance_to(start)>0.2,"搖桿朝向 "+str(n))
		e.pressed=false
		g._unhandled_input(e)
		check(g.stick==Vector2.ZERO,"放手停止")
	for kind in ["河流","房屋","攤位","草叢","樹木","噴泉","路燈","橋欄"]:
		var idx: int=t.kinds.find(kind)
		var area: Rect2=t.bounds[idx]
		var at := area.get_center()
		var edge := Vector3(at.x,0,area.end.y)
		var push := Vector2.UP
		if kind=="橋欄":
			edge=Vector3(area.end.x,0,at.y)
			push=Vector2.LEFT
		hero.position=edge-Vector3(push.x,0,push.y)*0.8
		g.stick=push
		g.finger=0
		for k in 25:
			await get_tree().physics_frame
		g.pointer(0,Vector2.ZERO,false)
		var gap: float=hero.position.distance_to(edge)
		check(gap>0.33 and gap<0.45,kind+" 推撞 "+str(gap))
	print("VILLAGE CHECK obstacles=",t.bounds.size()," errors=",errors," renderer=",RenderingServer.get_current_rendering_method())
	get_tree().quit(0 if errors.is_empty() else 1)
