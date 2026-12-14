import json, sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as apk:
    data=json.loads(apk.read("assets/public/world/catalog.json"))
    assert len(data["clubs"])==4121
    assert len(data["players"])==65581
    assert len(data["competitions"])==467
    assert sum(p["rating"]>=90 for p in data["players"])==10
    assert max(p["rating"] for p in data["players"])==92
    cor={p["name"]:p for p in data["players"] if p["club"]==428}
    assert len(cor)==39
    for n,r,p in [("Hugo Souza",80,81),("Kaio César",80,76),("Memphis Depay",75,81),("Matheus Bidu",77,82)]:
        assert cor[n]["rating"]==r and cor[n]["potential"]==p
    names=set(apk.namelist())
    for c in data["clubs"]:
        assert "assets/public"+c["logoPath"] in names, c["name"]
print("Official catalog, approved ratings and all club logos verified inside APK.")
