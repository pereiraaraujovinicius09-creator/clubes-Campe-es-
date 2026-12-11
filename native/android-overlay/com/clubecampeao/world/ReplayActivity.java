package com.clubecampeao.world;
import java.util.Collections;
import java.util.Set;
import org.godotengine.godot.Godot;
import org.godotengine.godot.GodotActivity;
import org.godotengine.godot.plugin.GodotPlugin;
import org.godotengine.godot.plugin.UsedByGodot;

public class ReplayActivity extends GodotActivity {
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)DisplayPolicy.apply(this,DisplayPolicy.limit(this));}
 @Override public Set<GodotPlugin> getHostPlugins(Godot engine) {
  return Collections.singleton(new ReplayData(engine));
 }
 public static class ReplayData extends GodotPlugin {
  public ReplayData(Godot engine){super(engine);}
  @Override public String getPluginName(){return "CCWReplay";}
  @UsedByGodot public String getReplay(){
   android.app.Activity activity=getActivity();
   if(activity==null)return "";
   String data=activity.getIntent().getStringExtra("replay");
   return data==null?"":data;
  }
 }
}
