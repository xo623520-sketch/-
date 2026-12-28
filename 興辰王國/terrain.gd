extends Node3D

# 圖形與尋路共用公尺座標。每個方塊的底面中心為定位點。
const HALF := 24
const CELL := 0.5
const RADIUS := 0.36
const BRIDGE_Z := -6
var grid := AStarGrid2D.new()
var bounds: Array[Rect2] = []
var kinds: Array[String] = []
var batches := {}

func box(pos: Vector3, size: Vector3, tint: String, kind := ""):
	var center := pos + Vector3.UP * size.y / 2
	if tint != "":
		if not batches.has(tint):
			batches[tint] = []
		batches[tint].append(Transform3D(Basis.from_scale(size), center))
	if kind == "":
		return
	var body := StaticBody3D.new()
	body.name = kind
	var shape := CollisionShape3D.new()
	var cube := BoxShape3D.new()
	cube.size = size
	shape.shape = cube
	body.position = center
	body.add_child(shape)
	add_child(body)
	if kind == "地板":
		return
	var span := Vector2(size.x, size.z)
	var area := Rect2(Vector2(pos.x,pos.z)-span/2,span)
	bounds.append(area)
	kinds.append(kind)
	var safe := area.grow(RADIUS + 0.06)
	for x in range(ceili(safe.position.x/CELL),floori(safe.end.x/CELL)+1):
		for z in range(ceili(safe.position.y/CELL),floori(safe.end.y/CELL)+1):
			if grid.is_in_bounds(x,z):
				grid.set_point_solid(Vector2i(x,z))

func bake():
	for tint in batches:
		var mesh := BoxMesh.new()
		var mat := StandardMaterial3D.new()
		mat.albedo_color = Color(tint)
		mat.roughness = 0.85
		mesh.material = mat
		var batch := MultiMesh.new()
		batch.transform_format = MultiMesh.TRANSFORM_3D
		batch.mesh = mesh
		batch.instance_count = batches[tint].size()
		for i in batch.instance_count:
			batch.set_instance_transform(i,batches[tint][i])
		var node := MultiMeshInstance3D.new()
		node.multimesh = batch
		add_child(node)
	batches.clear()

func build():
	grid.region = Rect2i(-47,-47,95,95)
	grid.cell_size = Vector2.ONE * CELL
	grid.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	grid.update()
	# 村南、村北各一塊實地，橋外兩段水面有獨立阻擋體。
	for side in [-1,1]:
		var length: float = HALF - side * BRIDGE_Z - 2
		var mid: float = BRIDGE_Z + side * (2 + length/2)
		box(Vector3(0,-0.45,mid),Vector3(48,0.45,length),"609573","地板")
		box(Vector3(13*side,-0.55,BRIDGE_Z),Vector3(22,0.34,4),"3196ab")
		box(Vector3(13*side,-1,BRIDGE_Z),Vector3(22,4,4),"","河流")
		box(Vector3(side*1.91,0,BRIDGE_Z),Vector3(0.18,0.58,4),"ded1ad","橋欄")
		for bank in [-1,1]:
			box(Vector3(13*side,-0.24,BRIDGE_Z+1.95*bank),Vector3(22,0.27,0.12),"a5c6ae")
		box(Vector3(side*24.5,0,0),Vector3(1,4,48),"","邊界")
		box(Vector3(0,0,side*24.5),Vector3(50,4,1),"","邊界")
	box(Vector3(0,-0.35,BRIDGE_Z),Vector3(4,0.35,4),"c6ad8a","地板")
	for z in range(-24,24):
		for x in range(-24,24):
			if z >= -8 and z < -4:
				continue
			if x in [-2,-1,0,1] or z in [2,3,4,5,-16,-15,-14,-13] or (x >= -6 and x < 6 and z >= -2 and z < 10):
				box(Vector3(x+0.5,0,z+0.5),Vector3(0.986,0.014,0.986),["d9c59f","d0bd98","dac9ac"][posmod(x*7+z*13+x*z,3)])
	for side in [-1,1]:
		for z in [-19,-10,0,9,18]:
			var p := Vector3(side*13,0,z)
			box(p,Vector3(6,3.6,3.5),"f4d5a4","房屋")
			box(p+Vector3.UP*3.6,Vector3(6.2,0.75,3.7),"765065" if z%2 else "3a5977")
			box(p+Vector3(-3.02*side,0,0),Vector3(0.06,2.3,1.35),"744740")
		for z in [-11,0,8]:
			var p := Vector3(7*side,0,z)
			box(p,Vector3(2.8,1,2),"915c42","攤位")
			for corner in [-1,1]:
				box(p+Vector3(1.2*corner,1,0),Vector3(0.14,1.25,0.14),"653e38")
			box(p+Vector3.UP*2.25,Vector3(3,0.24,2.1),"bd5254" if side>0 else "315b87")
		for z in [-18,-10,-2,10,17]:
			var p := Vector3(3.4*side,0,z)
			box(p,Vector3(0.3,2.15,0.3),"374558","路燈")
			box(p+Vector3.UP*2.15,Vector3(0.52,0.67,0.52),"ffe09a")
		for z in [-21,-17,-2,11,16,21]:
			for x in [5,20]:
				var p := Vector3(side*x,0,z)
				box(p,Vector3(0.9,2.1,0.9),"78503c","樹木")
				box(p+Vector3.UP*2.1,Vector3(2.25,2.15,2.25),"e798a6" if x==5 else "2d6a59")
				box(p+Vector3(side*1.5,0,0),Vector3(1.6,0.65,0.95),"488257","草叢")
	box(Vector3(0,0,4),Vector3(3.6,0.62,3.6),"edddbf","噴泉")
	box(Vector3(0,0.62,4),Vector3(3.25,0.09,3.25),"49b6cc")
	box(Vector3(0,0.71,4),Vector3(0.75,1.5,0.75),"eee1c6")
	bake()

func route(from: Vector3, to: Vector3) -> PackedVector2Array:
	var start := Vector2(from.x,from.z)
	var goal := Vector2(to.x,to.z)
	var end_id := Vector2i((goal/CELL).round())
	if not grid.is_in_boundsv(end_id) or grid.is_point_solid(end_id):
		return []
	var source := Vector2i((start/CELL).round())
	var best := INF
	var nearest := source
	for dx in [-1,0,1]:
		for dz in [-1,0,1]:
			var cell := source+Vector2i(dx,dz)
			if not grid.is_in_boundsv(cell) or grid.is_point_solid(cell):
				continue
			var dest := Vector2(cell)*CELL
			var distance := start.distance_squared_to(dest)
			if distance < best and clear_line(start,dest):
				best = distance
				nearest = cell
	if best == INF:
		return []
	var path := grid.get_point_path(nearest,end_id)
	var result := PackedVector2Array()
	var i := 0
	while i < path.size():
		var j := path.size()-1
		while j>i and not clear_line(start,path[j]):
			j-=1
		start = path[j]
		result.append(start)
		i=j+1
	return result

func clear_line(a: Vector2,b: Vector2) -> bool:
	for area in bounds:
		var r := area.grow(RADIUS+0.005)
		var volume := AABB(Vector3(r.position.x,-1,r.position.y),Vector3(r.size.x,2,r.size.y))
		if volume.intersects_segment(Vector3(a.x,0,a.y),Vector3(b.x,0,b.y))!=null:
			return false
	return true
