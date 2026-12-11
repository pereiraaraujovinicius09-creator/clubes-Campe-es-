package com.clubecampeao.world;
import android.app.Activity;
import android.content.Context;
import android.view.Display;
import android.view.WindowManager;
public final class DisplayPolicy {
 private DisplayPolicy(){}
 public static int limit(Activity a){return a.getSharedPreferences("ccw-display",Context.MODE_PRIVATE).getInt("fps",60);}
 public static void apply(Activity a,int fps){
  Display d=a.getWindowManager().getDefaultDisplay();Display.Mode current=d.getMode(),best=null;
  for(Display.Mode m:d.getSupportedModes()){
   if(m.getPhysicalWidth()!=current.getPhysicalWidth()||m.getPhysicalHeight()!=current.getPhysicalHeight())continue;
   if(m.getRefreshRate()<=fps+.5f&&(best==null||m.getRefreshRate()>best.getRefreshRate()))best=m;
  }
  if(best==null){for(Display.Mode m:d.getSupportedModes()){if(m.getPhysicalWidth()==current.getPhysicalWidth()&&m.getPhysicalHeight()==current.getPhysicalHeight()&&(best==null||m.getRefreshRate()<best.getRefreshRate()))best=m;}}
  WindowManager.LayoutParams p=a.getWindow().getAttributes();p.preferredDisplayModeId=best==null?0:best.getModeId();p.preferredRefreshRate=best==null?fps:best.getRefreshRate();a.getWindow().setAttributes(p);
 }
}
