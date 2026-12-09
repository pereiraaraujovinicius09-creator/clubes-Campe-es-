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
manifest=src/"AndroidManifest.xml"
tree=ET.parse(manifest)
application=tree.getroot().find("application")
assert application is not None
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
