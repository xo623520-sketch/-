extends Node3D

const Terrain := preload("res://terrain.gd")
const SPEED := 4.2 # TODO 待拍板：移動速度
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
	var sun := DirectionalLight3D.new()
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
	follow()
	hud()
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

func hud():
	var layer := CanvasLayer.new()
	add_child(layer)
	var title := panel(layer,Vector2(352,86),Color("101d36ee"),12)
	title.position = Vector2(24,22)
	var nameplate := Label.new()
	nameplate.text = "星辰王國   /   新手村"
	nameplate.add_theme_color_override("font_color",Color("ffdb91"))
	nameplate.add_theme_font_size_override("font_size",25)
	nameplate.position = Vector2(18,8)
	title.add_child(nameplate)
	status.position = Vector2(18,45)
	status.add_theme_font_size_override("font_size",19)
	status.text = "點地面尋路   ·   搖桿或 WASD 移動"
	title.add_child(status)
	pad = panel(layer,Vector2(184,184),Color("0a183687"),92)
	pad.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	pad.position = Vector2(40,get_viewport().get_visible_rect().size.y-224)
	knob = panel(pad,Vector2(66,66),Color("f1c577da"),33)
	knob.position = Vector2(59,59)

func follow():
	camera.position = hero.position+Vector3(0,17,17)

func steer(point: Vector2):
	stick = ((point-pad.global_position-Vector2(92,92))/59.0).limit_length()
	knob.position = Vector2(59,59)+stick*59

func pointer(id: int, point: Vector2, down: bool):
	if not down:
		if id==finger:
			finger=-1
			stick=Vector2.ZERO
			knob.position=Vector2(59,59)
			status.text="點地面尋路   ·   搖桿或 WASD 移動"
		return
	if finger!=-1:
		return
	path.clear()
	stuck=0
	if pad.get_global_rect().has_point(point):
		finger=id
		steer(point)
		return
	var dest = Plane(Vector3.UP,0).intersects_ray(camera.project_ray_origin(point),camera.project_ray_normal(point))
	if dest==null:
		return
	path=terrain.route(hero.position,dest)
	status.text="此處無法通行" if path.is_empty() else "正在尋路   ·   推動搖桿可取消"

func _unhandled_input(e: InputEvent):
	if e is InputEventScreenTouch:
		pointer(e.index,e.position,e.pressed)
	elif e is InputEventScreenDrag and e.index==finger:
		steer(e.position)
	elif e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and e.device!=-1:
		pointer(-2,e.position,e.pressed)
	elif e is InputEventMouseMotion and finger==-2:
		steer(e.position)

func _notification(what):
	if what==NOTIFICATION_APPLICATION_FOCUS_OUT and finger!=-1:
		pointer(finger,Vector2.ZERO,false)

func _physics_process(dt: float):
	var dir := Vector2(int(Input.is_physical_key_pressed(KEY_D))-int(Input.is_physical_key_pressed(KEY_A)),int(Input.is_physical_key_pressed(KEY_S))-int(Input.is_physical_key_pressed(KEY_W))).normalized()
	if finger!=-1:
		dir=stick
	if dir.length()>0.11:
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
	var before := hero.position
	hero.velocity=Vector3(dir.x*SPEED,-2,dir.y*SPEED)
	hero.move_and_slide()
	var delta := hero.position-before
	delta.y=0
	if delta.length()>0.0005:
		hero.rotation.y=atan2(-delta.x,-delta.z)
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
