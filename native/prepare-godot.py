from pathlib import Path
import shutil
import xml.etree.ElementTree as ET

app = Path("native/android/app")
src = app / "src/main"
java = src / "java"
shutil.copytree("native/android-overlay", java, dirs_exist_ok=True)
assets = src / "assets"
# Godot only reads these project files; the Capacitor public directory is untouched.
for name in ["project.godot", "replay.tscn", "replay.gd"]:
    shutil.copyfile(Path("godot-match") / name, assets / name)
gradle = app / "build.gradle"
with gradle.open("a") as f:
    f.write('\n dependencies { implementation "org.godotengine:godot:4.3.0.stable" }\n')
ns="http://schemas.android.com/apk/res/android"
ET.register_namespace("android",ns)
tools_ns="http://schemas.android.com/tools"
ET.register_namespace("tools",tools_ns)
manifest=src/"AndroidManifest.xml"
tree=ET.parse(manifest)
application=tree.getroot().find("application")
assert application is not None
# Preserve Capacitor FileProvider. Godot replay does not use file sharing.
# The manifest merger combines providers by class name, so override the conflicting metadata only.
for provider in application.findall("provider"):
    for meta in provider.findall("meta-data"):
        if meta.get("{"+ns+"}name") == "android.support.FILE_PROVIDER_PATHS":
            meta.set("{"+tools_ns+"}replace", "android:resource")
# Explicitly register only the intended OAuth callback, not arbitrary web URLs.
main_activity=next(a for a in application.findall("activity") if a.get("{"+ns+"}name","").endswith("MainActivity"))
for existing in main_activity.findall("intent-filter"):
    if any(d.get("{"+ns+"}scheme") in ("@string/custom_url_scheme","com.clubecampeao.world") for d in existing.findall("data")):
        main_activity.remove(existing)
main_activity.set("{"+ns+"}launchMode","singleTask")
# The main game and its embedded renderer both use landscape; retain OAuth intent filters.
main_activity.set("{"+ns+"}screenOrientation","sensorLandscape")
callback=ET.SubElement(main_activity,"intent-filter")
ET.SubElement(callback,"action",{"{"+ns+"}name":"android.intent.action.VIEW"})
for category in ["android.intent.category.DEFAULT","android.intent.category.BROWSABLE"]:
    ET.SubElement(callback,"category",{"{"+ns+"}name":category})
ET.SubElement(callback,"data",{"{"+ns+"}scheme":"com.clubecampeao.world","{"+ns+"}host":"auth","{"+ns+"}path":"/callback"})
activity=ET.SubElement(application,"activity",{
    "{"+ns+"}name":".ReplayActivity",
    "{"+ns+"}exported":"false",
    "{"+ns+"}process":":matchrenderer",
    "{"+ns+"}screenOrientation":"landscape",
    "{"+ns+"}configChanges":"orientation|screenSize|smallestScreenSize|screenLayout|keyboardHidden",
    "{"+ns+"}theme":"@android:style/Theme.Material.NoActionBar.Fullscreen",
})
tree.write(manifest,encoding="utf-8",xml_declaration=True)
print("Embedded Godot renderer configured")
