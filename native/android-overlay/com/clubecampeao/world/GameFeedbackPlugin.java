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
