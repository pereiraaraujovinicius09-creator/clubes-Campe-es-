"""Apply after cap add/sync and prepare-godot.py to make a parallel ARM64 test build."""
from pathlib import Path
import re

app = Path(__file__).resolve().parent / "android" / "app"
build = app / "build.gradle"
source = build.read_text()
if "org.godotengine:godot" not in source or "applicationIdSuffix" in source:
    raise SystemExit("Start with a fresh Capacitor project configured for Godot")
source = source.replace("defaultConfig {", """defaultConfig {
        applicationIdSuffix ".blue"
        ndk { abiFilters "arm64-v8a" }""", 1)
source = re.sub(r"versionCode 1\b", "versionCode 5", source, count=1)
source = re.sub(r'versionName "1\.0"', 'versionName "1.0-blue.5"', source, count=1)
source = source.replace("android {", 'android {\n    buildToolsVersion "35.0.0"', 1)
# Use the 16 KB aligned ARM64 player on recent Android devices.
source = source.replace("minSdkVersion rootProject.ext.minSdkVersion", "minSdkVersion 24")
source = source.replace("org.godotengine:godot:4.3.0.stable", "org.godotengine:godot:4.5.1.stable")
build.write_text(source)
strings = app / "src/main/res/values/strings.xml"
strings.write_text(strings.read_text().replace("Clube Campeão World", "Club Champions Blue"))
print("Test package com.clubecampeao.world.blue, independent of existing local careers")

# Give the parallel test build its own launcher badge and launch screen.
res = app / "src/main/res"
mark = """<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="108dp" android:height="108dp"
    android:viewportWidth="108" android:viewportHeight="108">
    <path android:fillColor="#71D9FF" android:pathData="M54,23 L80,32 L78,57 Q76,74 54,84 Q32,74 30,57 L28,32 Z"/>
    <path android:fillColor="#092542" android:pathData="M54,27 L76,35 L74,56 Q72,71 54,80 Q36,71 34,56 L32,35 Z"/>
    <path android:fillColor="#155588" android:pathData="M54,27 L76,35 L74,56 Q72,71 54,80 Z"/>
    <path android:fillColor="#FFFFFF" android:pathData="M43,41 H65 V47 Q65,58 57,61 V65 H62 L64,69 H44 L46,65 H51 V61 Q43,58 43,47 Z"/>
    <path android:strokeWidth="3.2" android:strokeColor="#FFFFFF" android:fillColor="#00000000"
        android:pathData="M45,44 H38 Q38,55 48,55 M63,44 H70 Q70,55 60,55"/>
    <path android:fillColor="#71D9FF" android:pathData="M54,29.8 L55.5,33.4 L59.5,33.5 L56.4,36 L57.5,39.6 L54,37.5 L50.5,39.6 L51.6,36 L48.5,33.5 L52.5,33.4 Z"/>
</vector>"""
(res / "drawable/blue_mark.xml").write_text(mark)
(res / "values/blue_colors.xml").write_text(
    '<resources><color name="blue_night">#050D1A</color></resources>'
)
launch = """<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@color/blue_night"/>
    <item android:width="160dp" android:height="160dp" android:gravity="center" android:drawable="@drawable/blue_mark"/>
</layer-list>"""
(res / "drawable/blue_launch.xml").write_text(launch)
adaptive = """<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/blue_night"/>
    <foreground android:drawable="@drawable/blue_mark"/>
</adaptive-icon>"""
icons = res / "mipmap"
icons.mkdir(exist_ok=True)
for icon in ["blue_launcher.xml", "blue_round.xml"]:
    (icons / icon).write_text(launch.replace("160dp", "48dp"))
    (res / "mipmap-anydpi-v26" / icon).write_text(adaptive)
manifest = app / "src/main/AndroidManifest.xml"
manifest.write_text(manifest.read_text().replace("@mipmap/ic_launcher_round", "@mipmap/blue_round")
                    .replace("@mipmap/ic_launcher", "@mipmap/blue_launcher"))
styles = res / "values/styles.xml"
styles.write_text(styles.read_text().replace('@drawable/splash</item>', """@drawable/blue_launch</item>
        <item name="windowSplashScreenBackground">@color/blue_night</item>
        <item name="windowSplashScreenAnimatedIcon">@drawable/blue_mark</item>
        <item name="postSplashScreenTheme">@style/AppTheme.NoActionBar</item>"""))
