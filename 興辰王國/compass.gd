extends Control

signal picked(point: Vector2)
const SITES := {
	"村長":[Vector2(-4,4),"61eb95"],
	"雜貨商人":[Vector2(-7,1.8),"ffcb52"],
	"武器商人":[Vector2(7,1.8),"ffcb52"],
	"傳送師":[Vector2(4,-14),"4ccaff"],
	"守衛":[Vector2(-3,17),"fff4df"]
}
var game
var dim := 156.0
var last := Vector3.INF
var turn := INF

func setup(world,side: float):
	game=world
	dim=side
	size=Vector2.ONE*dim
	mouse_default_cursor_shape=Control.CURSOR_POINTING_HAND

func locate(p: Vector2) -> Vector2:
	return (p+Vector2(24,24))*dim/48

func _gui_input(e: InputEvent):
	if e is InputEventMouseButton and e.button_index==MOUSE_BUTTON_LEFT and e.pressed:
		accept_event()
		picked.emit(e.position*48/dim-Vector2(24,24))

func _process(_dt):
	if is_visible_in_tree() and (last!=game.hero.position or turn!=game.hero.rotation.y):
		last=game.hero.position
		turn=game.hero.rotation.y
		queue_redraw()

func _draw():
	if not game:
		return
	draw_rect(Rect2(Vector2.ZERO,size),Color("274b47"))
	for r in ([] if game.battle.zone!=0 else [Rect2(-2,-24,4,48),Rect2(-24,-16,48,4),Rect2(-24,2,48,4),Rect2(-6,-2,12,12)]):
		draw_rect(Rect2(locate(r.position),r.size*dim/48),Color("99866b"))
	for i in game.terrain.bounds.size():
		var r: Rect2=game.terrain.bounds[i]
		var k: String=game.terrain.kinds[i]
		if k=="邊界":
			continue
		var tint := Color("336c91") if k=="河流" else Color("122b37")
		draw_rect(Rect2(locate(r.position),r.size*dim/48),tint)
	var big := dim>200
	for mob in game.battle.mobs:
		draw_circle(locate(Vector2(mob.body.position.x,mob.body.position.z)),5 if big else 3,Color("ff5e51"))
	for key in game.battle.sites:
		var at := locate(game.battle.sites[key][0])
		var color := Color(game.battle.sites[key][1])
		draw_circle(at,6 if big else 3,color)
		if big:
			var text_at := at+Vector2(10,3)
			if key in ["雜貨商人","村長","守衛"]:
				text_at.x-=key.length()*19+22
			draw_string_outline(ThemeDB.fallback_font,text_at,key,HORIZONTAL_ALIGNMENT_LEFT,-1,18,5,Color("121b29"))
			draw_string(ThemeDB.fallback_font,text_at,key,HORIZONTAL_ALIGNMENT_LEFT,-1,18,color)
	draw_rect(Rect2(Vector2.ZERO,size),Color("d8b877"),false,3)
	var a := locate(Vector2(game.hero.position.x,game.hero.position.z))
	var ang: float=-game.hero.rotation.y
	var pts := PackedVector2Array()
	for v in [Vector2(0,-12),Vector2(8,9),Vector2(0,5),Vector2(-8,9)]:
		pts.append(a+v.rotated(ang)*(1.0 if big else 0.72))
	draw_colored_polygon(pts,Color.WHITE)
