extends Node3D

const Terrain := preload("res://terrain.gd")
const SPEED := 4.2 # TODO 待拍板：移動速度
var battle := preload("res://battle.gd").new()
var yaw:=0.0
var zoom:=24.0
var terrain := Terrain.new()
var hero := CharacterBody3D.new()
var camera := Camera3D.new()
var avatar := Node3D.new()
var path := PackedVector2Array()
var stick := Vector2.ZERO
var finger := -1
var pad: Control
var knob: Control
var status := Label.new()
var stride := 0.0
var stuck := 0.0

func _ready():
	add_child(terrain)
	terrain.build()
	var env := WorldEnvironment.new()
	env.environment = Environment.new()
	env.environment.background_mode = Environment.BG_COLOR
	env.environment.background_color = Color("3196ab")
	env.environment.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	env.environment.ambient_light_color = Color("e7efff")
	env.environment.ambient_light_energy = 0.55
	add_child(env)

	sun.rotation_degrees = Vector3(-52,-35,0)
	sun.light_color = Color("ffe2b8")
	sun.light_energy = 1.22
	sun.shadow_enabled = true
	sun.shadow_blur = 0.55
	sun.directional_shadow_max_distance = 54
	add_child(sun)
	add_child(hero)
	hero.position = Vector3(0,0,12)
	hero.floor_snap_length = 0.22
	var shape := CollisionShape3D.new()
	var capsule := CapsuleShape3D.new()
	capsule.radius = Terrain.RADIUS
	capsule.height = 1.8
	shape.shape = capsule
	shape.position.y = 0.9
	hero.add_child(shape)
	hero.add_child(avatar)
	var body := CapsuleMesh.new()
	body.radius = 0.36
	body.height = 1.8
	visual(body,Vector3(0,0.9,0),"253d75")
	var front := BoxMesh.new()
	front.size = Vector3(0.28,0.18,0.13)
	visual(front,Vector3(0,1.28,-0.335),"ffd26b")
	add_child(camera)
	camera.projection = Camera3D.PROJECTION_PERSPECTIVE
	camera.fov = 38
	camera.rotation_degrees.x = -45
	camera.current = true
	var outline:=avatar.get_child(0).duplicate()
	outline.material_override=StandardMaterial3D.new()
	outline.material_override.shading_mode=BaseMaterial3D.SHADING_MODE_UNSHADED
	outline.material_override.transparency=BaseMaterial3D.TRANSPARENCY_ALPHA
	outline.material_override.albedo_color=Color("95bfff44")
	outline.material_override.no_depth_test=true
	outline.cast_shadow=GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	avatar.add_child(outline)
	add_child(battle)
	battle.g=self
	follow()
	start_ui()
	if "--check-village" in OS.get_cmdline_user_args():
		var suite := preload("res://verify.gd").new()
		add_child(suite)
		suite.run.call_deferred(self)

func visual(mesh: Mesh,at: Vector3,tint: String):
	var part := MeshInstance3D.new()
	part.mesh = mesh
	part.position = at
	var mat := StandardMaterial3D.new()
	mat.albedo_color = Color(tint)
	part.material_override = mat
	avatar.add_child(part)

func panel(parent: Node, size: Vector2, color: Color, radius: int) -> Panel:
	var p := Panel.new()
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_color = Color("ddb66b")
	style.set_border_width_all(2)
	style.set_corner_radius_all(radius)
	p.add_theme_stylebox_override("panel",style)
	p.size = size
	p.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(p)
	return p

var db := preload("res://profiles.gd").new()
var gate := preload("res://gate.gd").new()
var layer := CanvasLayer.new()
var dash
var paused := true
var sun := DirectionalLight3D.new()
var autosave := 0.0

func start_ui():
	add_child(layer)
	layer.add_child(status)
	status.hide()
	status.text="點地面尋路　·　拖曳搖桿移動"
	pad=panel(layer,Vector2(184,184),Color("0a183687"),92)
	knob=panel(pad,Vector2(66,66),Color("f1c577da"),33)
	pad.hide()
	layer.add_child(gate)
	gate.entered.connect(enter_world)
	get_viewport().size_changed.connect(layout)
	layout()
	if "--check-village" in OS.get_cmdline_user_args():
		gate.hide()
		paused=false
		pad.show()
		return
	if "--check-ui" in OS.get_cmdline_user_args():
		db.file="user://test-ui-"+str(OS.get_process_id())+".json"
	db.restore()
	gate.start(db)
	if "--check-ui" in OS.get_cmdline_user_args():
		var test=preload("res://ui_check.gd").new()
		add_child(test)
		test.run.call_deferred(self)

func layout():
	var size=get_viewport().get_visible_rect().size
	layer.offset=(size-Vector2(1280,720))*0.5
	pad.position=Vector2(40,496)
	knob.position=Vector2(59,59)

func enter_world():
	var c=db.active
	gate.hide()
	gate.wipe()
	var saved:=Vector3(c.x,0,c.z)
	db.upgrade(c)
	travel(int(c.zone),true)
	if c.zone==0:
		hero.position=saved
	elif c.zone!=7 and battle.mobs.all(func(m):return battle.flat(m.home,saved)>=battle.SAFE):
		hero.position=saved
	persist()
	hero.rotation.y=0
	follow()
	paused=false
	pad.show()
	dash=preload("res://dashboard.gd").new()
	layer.add_child(dash)
	dash.begin(self,db)
	if c.hp<=0:
		dash.death()
	autosave=0

func stop_input():
	path.clear()
	finger=-1
	stick=Vector2.ZERO
	layout()

func persist() -> bool:
	if db.active.is_empty():
		return true
	db.active.x=hero.position.x
	db.active.z=hero.position.z
	if db.save():
		return true
	if dash:
		dash.say("存檔失敗，請檢查可用空間")
	return false

func leave(logout: bool):
	if not persist():
		return
	stop_input()
	paused=true
	pad.hide()
	layer.remove_child(dash)
	dash.queue_free()
	dash=null
	db.active={}
	gate.show()
	if logout:
		gate.logout()
	else:
		gate.listing()

func go(dest: Vector3):
	stuck=0
	path=terrain.route(hero.position,dest)
	status.text="此處無法通行" if path.is_empty() else "正在尋路　·　推動搖桿可取消"

func populate():
	for key in battle.sites:
		var site=battle.sites[key]
		var mark := MeshInstance3D.new()
		var mesh := CapsuleMesh.new()
		mesh.radius=0.33
		mesh.height=1.75
		mark.mesh=mesh
		var mat := StandardMaterial3D.new()
		mat.albedo_color=Color(site[1])
		mark.material_override=mat
		mark.position=Vector3(site[0].x,0.88,site[0].y)
		battle.add_child(mark)
		battle.npcs[key]=mark
		var label := Label3D.new()
		label.text="！"+key
		label.position.y=1.4
		label.billboard=BaseMaterial3D.BILLBOARD_ENABLED
		label.font_size=38
		label.pixel_size=0.012
		label.outline_size=9
		mark.add_child(label)

func follow():
	var eye:=hero.position+Vector3.UP*0.8
	var offset:=Vector3(0,1,1).normalized().rotated(Vector3.UP,yaw)
	var distance:=zoom
	if battle.zone==7:
		eye.x*=0.6
		eye.z*=0.6
	if is_inside_tree() and get_world_3d() and Engine.is_in_physics_frame():
		var query:=PhysicsRayQueryParameters3D.create(eye,eye+offset*zoom,1,[hero.get_rid()])
		var ray:=get_world_3d().direct_space_state.intersect_ray(query)
		if ray and ray.collider is StaticBody3D and not str(ray.collider.name).begins_with("河流") and not str(ray.collider.name).begins_with("邊界"):
			var hit_distance:float=eye.distance_to(ray.position)
			if hit_distance>3.5:
				distance=hit_distance-0.45
			else:
				distance=minf(zoom,11)
	camera.position=eye+offset*distance
	camera.rotation=Vector3(-PI/4,yaw,0)

func travel(index:int,restoring:=false):
	remove_child(terrain)
	terrain.queue_free()
	terrain=Terrain.new()
	add_child(terrain)
	terrain.build_zone(index)
	battle.reset_map(index)
	gate.visible=false
	if index==0 and not restoring:
		var stats=preload("res://profiles.gd").STATS[int(db.active.job)]
		db.active.hp=max_hp()
		db.active.mp=stats[1]
	if dash:
		dash.refresh()
	if not restoring:
		persist()

func max_hp()->int:
	return preload("res://profiles.gd").STATS[int(db.active.job)][0]+(20 if "騎士體魄" in db.active.skills else 0)

func gear_bonus(attack:bool)->int:
	var value:=0
	for item in db.active.gear:
		if item.worn and (item.slot<2)==attack:
			value+=int(item.tier)+1+int(item.plus)
	return value

func reset_camera():
	yaw=0
	zoom=24
	follow()

func _input(e):
	if paused:
		return
	if e is InputEventScreenTouch and not e.pressed and finger==e.index:
		pointer(e.index,e.position,false)
	if e is InputEventMouseButton and not e.pressed and finger==-2:
		pointer(-2,e.position,false)
	if e is InputEventScreenDrag and e.index==finger:
		steer(e.position)
	if e is InputEventMouseMotion and finger==-2:
		steer(e.position)
	if e is InputEventMouseMotion and e.button_mask&MOUSE_BUTTON_MASK_RIGHT:
		yaw-=e.relative.x*0.008
	if e is InputEventPanGesture:
		yaw-=e.delta.x*0.025
		zoom=clampf(zoom+e.delta.y*0.2,10,30)
	if e is InputEventMagnifyGesture:
		zoom=clampf(zoom/e.factor,10,30)
	if e is InputEventMouseButton and e.pressed and e.button_index in [MOUSE_BUTTON_WHEEL_UP,MOUSE_BUTTON_WHEEL_DOWN]:
		zoom=clampf(zoom+(-2 if e.button_index==MOUSE_BUTTON_WHEEL_UP else 2),10,30)

func steer(point: Vector2):
	stick = ((point-layer.offset-pad.position-Vector2(92,92))/59.0).limit_length()
	knob.position = Vector2(59,59)+stick*59

func pointer(id: int, point: Vector2, down: bool):
	if not down:
		if id==finger:
			finger=-1
			layout()
			stick=Vector2.ZERO
			knob.position=Vector2(59,59)
			status.text="點地面尋路   ·   搖桿或 WASD 移動"
		return
	if finger!=-1:
		return
	path.clear()
	stuck=0
	var local := point-layer.offset
	if local.x<325 and local.y>390:
		pad.position=local-Vector2(92,92)
		finger=id
		if dash:
			dash.step(0)
		steer(point)
		return
	if dash:
		battle.stop()
		if battle.pick(point):
			return
		dash.step(1)
	var dest = Plane(Vector3.UP,0).intersects_ray(camera.project_ray_origin(point),camera.project_ray_normal(point))
	if dest==null:
		return
	go(dest)

func _unhandled_input(e: InputEvent):
	if dash and e is InputEventKey and e.pressed and not e.echo:
		dash.keyboard(e.keycode)
		return
	if paused:
		return
	if e is InputEventScreenTouch:
		pointer(e.index,e.position,e.pressed)
	elif e is InputEventScreenDrag and e.index==finger:
		steer(e.position)
	elif e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and e.device!=-1:
		pointer(-2,e.position,e.pressed)
	elif e is InputEventMouseMotion and finger==-2:
		steer(e.position)

func _notification(what):
	if what in [NOTIFICATION_APPLICATION_FOCUS_OUT,NOTIFICATION_WM_CLOSE_REQUEST,NOTIFICATION_APPLICATION_PAUSED]:
		persist()
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT and finger!=-1:
		pointer(finger,Vector2.ZERO,false)

func _physics_process(dt: float):
	if paused:
		return
	if dash:
		battle.tick(dt)
		if paused:
			return
		autosave+=dt
		if autosave>=10:
			autosave=0
			persist()
	var dir := Vector2(int(Input.is_physical_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT))-int(Input.is_physical_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT)),int(Input.is_physical_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN))-int(Input.is_physical_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP))).normalized()
	if finger!=-1:
		dir=stick
	dir=dir.rotated(-yaw)
	if dir.length()>0.11:
		battle.stop()
		path.clear()
		status.text="手動移動"
	else:
		dir=Vector2.ZERO
		var here := Vector2(hero.position.x,hero.position.z)
		while not path.is_empty() and here.distance_to(path[0])<0.035:
			path.remove_at(0)
			if path.is_empty():
				status.text="已抵達   ·   點地面繼續探索"
		if not path.is_empty():
			dir=((path[0]-here)/(SPEED*dt)).limit_length()
	if battle.active("定身"):
		dir=Vector2.ZERO
	var before := hero.position
	hero.velocity=Vector3(dir.x*SPEED,-2,dir.y*SPEED)
	hero.move_and_slide()
	var delta := hero.position-before
	delta.y=0
	if delta.length()>0.0005:
		hero.rotation.y=lerp_angle(hero.rotation.y,atan2(-delta.x,-delta.z),minf(1.0,dt*16))
		stride+=delta.length()*TAU/1.5
		avatar.position.y=0.045*abs(sin(stride))
		stuck=0
	else:
		avatar.position.y=0
		if not path.is_empty():
			stuck+=dt
			if stuck>0.5:
				path.clear()
				status.text="路線受阻，請重新點地面"
	follow()
