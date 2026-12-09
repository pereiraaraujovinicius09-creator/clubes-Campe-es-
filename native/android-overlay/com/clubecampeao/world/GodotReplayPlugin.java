package com.clubecampeao.world;
import android.content.Intent;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name="GodotReplay")
public class GodotReplayPlugin extends Plugin {
 @PluginMethod public void open(PluginCall call) {
  String payload=call.getString("payload");
  if(payload==null||payload.length()>420000){call.reject("Invalid replay payload");return;}
  getActivity().runOnUiThread(()->{
   try {
    Intent intent=new Intent(getActivity(),ReplayActivity.class);
    intent.putExtra("replay",payload);
    getActivity().startActivity(intent);
    call.resolve();
   }catch(Exception ex){call.reject("Cannot open native replay",ex);}
  });
 }
}
