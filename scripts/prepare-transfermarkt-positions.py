"""Build a position-only reference from publicly published football datasets."""
import csv,gzip,json,io,urllib.request,pathlib,re
target=pathlib.Path("src/lib/game/data/transfermarkt-positions.json")
sources=[
 ("https://pub-e682421888d945d684bcae8890b0ec20.r2.dev/data/players.csv.gz","2026-07-06","dcaribou"),
 ("https://raw.githubusercontent.com/salimt/football-datasets/da9227e1f42baf74561324290dbf1ad2e3c00edd/datalake/transfermarkt/player_profiles/player_profiles.csv","snapshot date unspecified","salimt")
]
for url,date,kind in sources:
    try:
        with urllib.request.urlopen(url,timeout=45) as response:
            raw=response.read(64*1024*1024+1)
        if len(raw)>64*1024*1024: raise ValueError("Unexpectedly large input")
        if raw[:2]==b"\x1f\x8b": raw=gzip.decompress(raw)
        rows=[]
        for row in csv.DictReader(io.StringIO(raw.decode("utf-8-sig"))):
            if kind=="dcaribou":
                ident,name,club,birth,position=(row.get(k,"") or "" for k in ("player_id","name","current_club_name","date_of_birth","sub_position"))
                secondary=""
            else:
                ident,name,club,birth,position,secondary=(row.get(k,"") or "" for k in ("player_id","player_name","Current club","Date of birth","player_main_position","player_sub_position"))
                name=re.sub(r"\s*\(\d+\)$","",name)
                position=position or row.get("Position","")
            years=re.findall(r"\b(?:19|20)\d{2}\b",birth)
            if ident and name and club and position and years and club.lower() not in ("retired","without club","n/a","-"):
                rows.append([ident,name,club,years[0],position,secondary])
        clubs=len({r[2] for r in rows})
        if len(rows)<10000 or clubs<300: raise ValueError(f"Incomplete snapshot: {len(rows)} players, {clubs} clubs")
        target.write_text(json.dumps({"source":url,"date":date,"rows":rows},ensure_ascii=False,separators=(",",":")),encoding="utf-8")
        print(f"Transfermarkt snapshot: {len(rows)} position records embedded, {clubs} clubs ({kind})")
        break
    except Exception as exc:
        print(f"::warning::Transfermarkt snapshot {kind} unavailable: {exc}")
else:
    raise SystemExit("International position reference unavailable; do not publish a Corinthians-only update.")
