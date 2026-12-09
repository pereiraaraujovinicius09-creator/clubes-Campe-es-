extends SceneTree

func _initialize():
	var db=load("res://data.gd").new()
	db.load_default()
	assert(db.club_count==20)
	assert(db.leagues.size()==1)
	var c=load("res://career.gd").new()
	assert(c.new_career("Teste","corinthians",db.leagues["demo-a"],db.clubs,true,99))
	assert(c.state.fixtures.size()==38)
	for i in range(38):
		c.next_round()
	assert(c.state.history.size()==38)
	assert(c.state.teams["corinthians"].p==38)
	assert(c.save())
	assert(c.read_slot(99).history.size()==38)
	DirAccess.remove_absolute(ProjectSettings.globalize_path(c.slot_path(99)))
	print("GODOT_NATIVE_SMOKE_OK")
	quit()
