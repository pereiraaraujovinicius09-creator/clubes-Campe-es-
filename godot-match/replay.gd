extends Node2D
var frames: Array = []
var home: Dictionary = {}
var away: Dictionary = {}
var cursor = 0.0
var playing = true
var bridge
var font: Font = ThemeDB.fallback_font
var field = Rect2(80,120,1120,520)
var error_text = ""
var play_btn: Button
var restart_btn: Button

func _ready():
	bridge = Engine.get_singleton("CCWReplay") if Engine.has_singleton("CCWReplay") else null
	if bridge:
		var parsed = JSON.parse_string(bridge.getReplay())
		if parsed is Dictionary and parsed.get("version") == 1 and parsed.get("frames") is Array:
			Engine.max_fps=clampi(int(parsed.get("fps",60)),30,120)
			frames=parsed.frames
			home=parsed.get("home",{})
			away=parsed.get("away",{})
	if frames.is_empty():
		error_text="Nenhum lance recebido. Volte à partida original."
	play_btn=make_button("PAUSAR",Vector2(390,658),toggle_play)
	restart_btn=make_button("REPETIR",Vector2(560,658),restart)
	make_button("VOLTAR À PARTIDA",Vector2(730,658),close_replay,240)

func make_button(text: String, pos: Vector2, action: Callable, width: float=150) -> Button:
	var b=Button.new()
	b.text=text
	b.position=pos
	b.size=Vector2(width,48)
	b.add_theme_font_size_override("font_size",20)
	add_child(b)
	b.pressed.connect(action)
	return b

func toggle_play():
	playing=not playing
	play_btn.text="PAUSAR" if playing else "CONTINUAR"

func restart():
	cursor=0.0
	playing=true
	play_btn.text="PAUSAR"

func close_replay():
	get_tree().quit()

func _notification(what):
	if what==NOTIFICATION_WM_GO_BACK_REQUEST:
		close_replay()

func _process(delta):
	if playing and frames.size()>1:
		cursor=minf(cursor+delta*8.33,float(frames.size()-1))
		if cursor>=float(frames.size()-1):
			playing=false
			play_btn.text="CONTINUAR"
	queue_redraw()

func field_point(x: float,y: float) -> Vector2:
	return field.position+Vector2(clampf(x,0,100)/100.0*field.size.x,clampf(y,0,100)/100.0*field.size.y)

func text_at(pos: Vector2, value: String, size_px: int, color: Color=Color.WHITE):
	draw_string(font,pos,value,HORIZONTAL_ALIGNMENT_LEFT,-1,size_px,color)

func center_text(x: float,y: float,value: String,size_px: int,color: Color=Color.WHITE):
	var w=font.get_string_size(value,HORIZONTAL_ALIGNMENT_LEFT,-1,size_px).x
	text_at(Vector2(x-w/2.0,y),value,size_px,color)

func _draw():
	draw_rect(Rect2(0,0,1280,720),Color("#0a1524"))
	draw_rect(Rect2(0,0,1280,103),Color("#101e30"))
	draw_rect(Rect2(0,101,1280,2),Color("#d9b66c"))
	text_at(Vector2(80,35),"CLUBE CAMPEÃO WORLD  /  CENTRAL DE LANCES",21,Color("#e6bc70"))
	text_at(Vector2(995,35),"REPLAY 2D",20,Color("#9eb5cf"))
	draw_rect(Rect2(44,106,1192,548),Color("#27354a"))
	for seat in range(60):
		var sx=52.0+seat*19.6
		var seat_color=Color("#52647c") if seat%3==0 else Color("#35465f")
		draw_rect(Rect2(sx,109,12,6),seat_color)
		draw_rect(Rect2(sx,645,12,6),seat_color)
	for i in range(10):
		var stripe=Rect2(field.position+Vector2(field.size.x*i/10.0,0),Vector2(field.size.x/10.0,field.size.y))
		draw_rect(stripe,Color("#286d49") if i%2==0 else Color("#327d54"))
	var line_color=Color("#dceee3")
	draw_rect(field,line_color,false,3)
	var c=field.get_center()
	draw_line(Vector2(c.x,field.position.y),Vector2(c.x,field.end.y),line_color,3,true)
	draw_arc(c,73,0,TAU,80,line_color,3,true)
	draw_circle(c,4,line_color)
	for x in [field.position.x,field.end.x-170]:
		draw_rect(Rect2(x,c.y-165,170,330),line_color,false,3)
	for x in [field.position.x,field.end.x-65]:
		draw_rect(Rect2(x,c.y-80,65,160),line_color,false,3)
	draw_rect(Rect2(field.position.x-22,c.y-57,22,114),line_color,false,3)
	draw_rect(Rect2(field.end.x,c.y-57,22,114),line_color,false,3)
	if frames.is_empty():
		center_text(640,385,error_text,28)
		return
	var i=int(floor(cursor))
	var j=mini(i+1,frames.size()-1)
	var alpha=cursor-float(i)
	var a=frames[i]
	var b=frames[j]
	center_text(640,88,"%s    %d  ×  %d    %s  |  %d′" % [str(home.get("name","Casa")),int(a.score[0]),int(a.score[1]),str(away.get("name","Fora")),int(a.minute)],30)
	var next_positions={}
	for p in b.players:
		next_positions[p.id]=p
	for p in a.players:
		var q=next_positions.get(p.id,p)
		var pos=field_point(lerpf(float(p.x),float(q.x),alpha),lerpf(float(p.y),float(q.y),alpha))
		var team=home if p.side=="home" else away
		var shirt=Color.from_string(str(team.get("color","")),Color("#3475d9") if p.side=="home" else Color("#bd3b4d"))
		var border=Color("#d8eaff") if p.side=="home" else Color("#ffcc6a")
		draw_ellipse_shadow(pos)
		draw_circle(pos,16,Color("#122332"))
		draw_circle(pos,14,border)
		var kit=PackedVector2Array([pos+Vector2(-7,-11),pos+Vector2(-14,-6),pos+Vector2(-10,1),pos+Vector2(-7,-1),pos+Vector2(-7,11),pos+Vector2(7,11),pos+Vector2(7,-1),pos+Vector2(10,1),pos+Vector2(14,-6),pos+Vector2(7,-11)])
		draw_colored_polygon(kit,shirt)
		center_text(pos.x,pos.y+5,str(int(p.n)),12,Color.BLACK if shirt.get_luminance()>0.6 else Color.WHITE)
	var ball_pos=field_point(lerpf(float(a.ball[0]),float(b.ball[0]),alpha),lerpf(float(a.ball[1]),float(b.ball[1]),alpha))
	var height=clampf(lerpf(float(a.ball[2]),float(b.ball[2]),alpha)*3,0,20)
	draw_ellipse_shadow(ball_pos)
	draw_circle(ball_pos-Vector2(0,height),7,Color.WHITE)
	draw_circle(ball_pos-Vector2(0,height),2.8,Color("#263445"))
	draw_arc(ball_pos-Vector2(0,height),7,0,TAU,24,Color("#17202a"),1.5,true)
	text_at(Vector2(80,686),"LANCE %d / %d" % [i+1,frames.size()],19,Color("#9eb5cf"))

func draw_ellipse_shadow(pos: Vector2):
	draw_set_transform(pos+Vector2(3,7),0,Vector2(1.0,0.52))
	draw_circle(Vector2.ZERO,15,Color(0,0,0,0.28))
	draw_set_transform(Vector2.ZERO)
