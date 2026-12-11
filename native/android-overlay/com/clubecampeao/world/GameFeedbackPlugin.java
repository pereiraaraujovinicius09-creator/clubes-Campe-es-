package com.clubecampeao.world;
import android.os.Build;
import android.view.HapticFeedbackConstants;
import android.view.View;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
@CapacitorPlugin(name="GameFeedback")
public class GameFeedbackPlugin extends Plugin {
 @PluginMethod public void setDisplay(PluginCall call){int fps=call.getInt("fps",60);if(fps!=30&&fps!=60&&fps!=90&&fps!=120){call.reject("Invalid FPS");return;}getActivity().runOnUiThread(()->{try{getActivity().getSharedPreferences("ccw-display",android.content.Context.MODE_PRIVATE).edit().putInt("fps",fps).apply();DisplayPolicy.apply(getActivity(),fps);call.resolve();}catch(Exception e){call.reject("Display mode unavailable",e);}});}
 @PluginMethod public void pulse(PluginCall call){
  String kind=call.getString("kind","tick");
  getActivity().runOnUiThread(()->{
   View view=getActivity().getWindow().getDecorView();
   int effect=HapticFeedbackConstants.CLOCK_TICK;
   if("confirm".equals(kind))effect=Build.VERSION.SDK_INT>=30?HapticFeedbackConstants.CONFIRM:HapticFeedbackConstants.VIRTUAL_KEY;
   if("alert".equals(kind))effect=HapticFeedbackConstants.LONG_PRESS;
   view.performHapticFeedback(effect);
   call.resolve();
  });
 }
}
