package com.clubecampeao.world;
import android.os.Bundle;
import android.os.Build;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
 @Override public void onCreate(Bundle savedInstanceState){
  registerPlugin(GodotReplayPlugin.class);
  registerPlugin(GameFeedbackPlugin.class);
  super.onCreate(savedInstanceState);
  // Keep the game canvas at the intended CSS scale, not a desktop-sized web page.
  if(getBridge()!=null && getBridge().getWebView()!=null){
   getBridge().getWebView().getSettings().setTextZoom(100);
   getBridge().getWebView().setOverScrollMode(View.OVER_SCROLL_NEVER);
   getBridge().getWebView().setHorizontalScrollBarEnabled(false);
  }
  immersive();
 }
 @Override public void onWindowFocusChanged(boolean hasFocus){
  super.onWindowFocusChanged(hasFocus);
  if(hasFocus){immersive();DisplayPolicy.apply(this,DisplayPolicy.limit(this));}
 }
 private void immersive(){
  if(Build.VERSION.SDK_INT>=30){
   WindowInsetsController controller=getWindow().getInsetsController();
   if(controller!=null){
    controller.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    controller.hide(WindowInsets.Type.systemBars());
   }
  }else{
   getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
  }
 }
}
