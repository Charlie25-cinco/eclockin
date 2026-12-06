"""Customize the Capacitor-generated Android project after cap sync."""
from pathlib import Path
import xml.etree.ElementTree as ET
import subprocess
import re

root = Path("android/app/src/main")
res = root / "res"
package = "com.eclockin.app"
ns = "http://schemas.android.com/apk/res/android"
ET.register_namespace("android", ns)
a = lambda key: "{"+ns+"}"+key
themes = {"default": ("icon.svg", "#0B1F3A"), "christmas": ("icons/theme-christmas.svg", "#14532d"), "halloween": ("icons/theme-halloween.svg", "#431c57"), "dry": ("icons/theme-dry.svg", "#854d0e"), "rainy": ("icons/theme-rainy.svg", "#164e63")}
# Generate opaque legacy launcher icons and safe-zone adaptive foregrounds from the real brand assets.
for theme, (source, color) in themes.items():
    svg = Path(source).read_text()
    inner = re.sub(r"^.*?<svg[^>]*>|</svg>.*$", "", svg, flags=re.S)
    foreground = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 108 108"><g transform="translate(22 22)">' + inner + '</g></svg>'
    legacy = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="'+color+'"/>'+inner+'</svg>'
    for density, size in {"mdpi":48,"hdpi":72,"xhdpi":96,"xxhdpi":144,"xxxhdpi":192}.items():
        folder = res / ("mipmap-"+density)
        folder.mkdir(parents=True, exist_ok=True)
        for name, data, pixels in [(f"season_{theme}",legacy,size),(f"season_{theme}_fg",foreground,int(size*2.25))]:
            subprocess.run(["rsvg-convert","-w",str(pixels),"-h",str(pixels),"-o",str(folder/(name+".png"))],input=data.encode(),check=True)
    folder=res/"mipmap-anydpi-v26"
    folder.mkdir(exist_ok=True)
    (folder/f"season_{theme}.xml").write_text(f'<adaptive-icon xmlns:android="{ns}"><background android:drawable="@color/season_{theme}_bg"/><foreground android:drawable="@mipmap/season_{theme}_fg"/></adaptive-icon>')
    drawable=res/"drawable-nodpi"
    drawable.mkdir(exist_ok=True)
    # Splash artwork excludes the launcher tile and retains seasonal decoration.
    splash_inner=re.sub(r'^\s*<rect\b[^>]*width="64"[^>]*height="64"[^>]*/>',"",inner,count=1)
    if splash_inner==inner: raise ValueError("Expected launcher tile in "+source)
    splash_svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><g transform="translate(16 16)">'+splash_inner+'</g></svg>'
    subprocess.run(["rsvg-convert","-w","288","-h","288","-o",str(drawable/f"splash_{theme}.png")],input=splash_svg.encode(),check=True)
    # Small notification icons use a transparent monochrome clock and seasonal motif.
    motif={
        "default":"",
        "christmas":'<path d="M18 1 14 7h2l-3 4h10l-3-4h2z" fill="white"/>',
        "halloween":'<path d="M18 2v3" stroke="white" stroke-width="1.5"/><ellipse cx="18" cy="8" rx="5" ry="4" fill="white"/>',
        "dry":'<circle cx="18" cy="6" r="3" fill="white"/><path d="M18 0v2m0 8v2M12 6h2m8 0h2m-10-4 2 2m4 4 2 2m-8 0 2-2m4-4 2-2" stroke="white" stroke-width="1.2"/>',
        "rainy":'<path d="M13 7a3 3 0 0 1 3-3 4 4 0 0 1 7 3 2 2 0 0 1-1 4h-8a2 2 0 0 1-1-4z" fill="white"/><path d="m16 13-1 2m5-2-1 2" stroke="white" stroke-width="1.5"/>'
    }[theme]
    clock='<circle cx="9" cy="15" r="7" fill="none" stroke="white" stroke-width="2"/><path d="M9 10v5l3 2" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"/>'
    icon_svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'+clock+motif+'</svg>'
    for density,pixels in {"mdpi":24,"hdpi":36,"xhdpi":48,"xxhdpi":72,"xxxhdpi":96}.items():
        icon_dir=res/("drawable-"+density)
        icon_dir.mkdir(exist_ok=True)
        subprocess.run(["rsvg-convert","-w",str(pixels),"-h",str(pixels),"-o",str(icon_dir/f"ic_stat_season_{theme}.png")],input=icon_svg.encode(),check=True)
colors=ET.Element("resources")
for theme,(_,color) in themes.items(): ET.SubElement(colors,"color",{"name":f"season_{theme}_bg"}).text=color
ET.ElementTree(colors).write(res/"values/season_colors.xml",encoding="utf-8",xml_declaration=True)
# Android notification small icons must be monochrome alpha silhouettes.
notification_drawable=res/"drawable"
notification_drawable.mkdir(exist_ok=True)
(notification_drawable/"ic_stat_eclockin.xml").write_text(f"""<vector xmlns:android="{ns}" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="#FFFFFFFF" android:fillType="evenOdd" android:pathData="M12,2 A10,10 0,1 0,12 22 A10,10 0,1 0,12 2 M12,4 A8,8 0,1 1,12 20 A8,8 0,1 1,12 4"/>
    <path android:fillColor="#FFFFFFFF" android:pathData="M11,6 L13,6 L13,11 L17,14 L15.8,15.6 L11,12 Z"/>
</vector>""")
# Original, finite-duration notification sounds. No external audio assets.
import math
import struct
import wave
raw=res/"raw"
raw.mkdir(exist_ok=True)
for name,duration,alarm in [("attendance_standard",0.8,False),("attendance_alarm",6.0,True),("attendance_silent",0.25,False)]:
    rate=22050
    samples=bytearray()
    for i in range(int(rate*duration)):
        t=i/rate
        cycle=t%0.6
        active=cycle<0.38 if alarm else True
        envelope=min(1.0,cycle/0.025,max(0.0,(0.38-cycle)/0.04)) if alarm else min(1.0,t/0.03,max(0.0,(duration-t)/0.08))
        frequency=740 if not alarm or int(t/0.6)%2==0 else 880
        sample=0 if name=="attendance_silent" or not active else int(8000*envelope*math.sin(2*math.pi*frequency*t))
        samples.extend(struct.pack("<h",sample))
    with wave.open(str(raw/(name+".wav")),"wb") as tone:
        tone.setnchannels(1)
        tone.setsampwidth(2)
        tone.setframerate(rate)
        tone.writeframes(samples)
manifest=root/"AndroidManifest.xml"
tree=ET.parse(manifest)
for permission in ["android.permission.POST_NOTIFICATIONS", "android.permission.ACCESS_COARSE_LOCATION", "android.permission.ACCESS_FINE_LOCATION"]:
    if not any(el.get(a("name"))==permission for el in tree.getroot().findall("uses-permission")):
        tree.getroot().insert(0,ET.Element("uses-permission",{a("name"):permission}))
app=tree.getroot().find("application")
app.set(a("icon"),"@mipmap/season_default")
app.set(a("roundIcon"),"@mipmap/season_default")
main=next(el for el in app.findall("activity") if el.get(a("name"),"").endswith("MainActivity"))
for filt in list(main.findall("intent-filter")):
    if any(x.get(a("name"))=="android.intent.category.LAUNCHER" for x in filt.findall("category")): main.remove(filt)
for el in list(app.findall("activity-alias")):
    if el.get(a("name"),"").startswith(".Launcher"): app.remove(el)
# Each alias must target an activity with its own launch theme: aliases cannot override android:theme.
for theme in themes:
    if theme == "default": continue
    activity=ET.Element("activity",dict(main.attrib))
    activity.set(a("name"),".Season"+theme.capitalize()+"Activity")
    activity.set(a("theme"),"@style/AppTheme.Season"+theme.capitalize())
    activity.set(a("exported"),"false")
    app.insert(list(app).index(main)+1,activity)
for theme in themes:
    alias=ET.SubElement(app,"activity-alias",{a("name"):".Launcher"+theme.capitalize(),a("targetActivity"):main.get(a("name")) if theme=="default" else ".Season"+theme.capitalize()+"Activity",a("enabled"):"true" if theme=="default" else "false",a("exported"):"true",a("icon"):"@mipmap/season_"+theme,a("roundIcon"):"@mipmap/season_"+theme,a("label"):"@string/app_name"})
    filt=ET.SubElement(alias,"intent-filter")
    ET.SubElement(filt,"action",{a("name"):"android.intent.action.MAIN"})
    ET.SubElement(filt,"category",{a("name"):"android.intent.category.LAUNCHER"})
tree.write(manifest,encoding="utf-8",xml_declaration=True)
# Android 12+ uses dedicated transparent seasonal splash artwork.
styles=res/"values/styles.xml"
st=ET.parse(styles)
launch=next(el for el in st.getroot().findall("style") if el.get("name")=="AppTheme.NoActionBarLaunch")
for key,val in {"windowSplashScreenBackground":"@color/season_default_bg","windowSplashScreenAnimatedIcon":"@drawable/splash_default","windowSplashScreenIconBackgroundColor":"@color/season_default_bg"}.items():
    item=next((el for el in launch.findall("item") if el.get("name")==key),None)
    if item is None: item=ET.SubElement(launch,"item",{"name":key})
    item.text=val
# Separate manifest-selected themes are resolved before the app process starts.
for theme in themes:
    if theme=="default": continue
    style=ET.SubElement(st.getroot(),"style",{"name":"AppTheme.Season"+theme.capitalize(),"parent":"AppTheme.NoActionBarLaunch"})
    ET.SubElement(style,"item",{"name":"windowSplashScreenBackground"}).text="@color/season_"+theme+"_bg"
    ET.SubElement(style,"item",{"name":"windowSplashScreenAnimatedIcon"}).text="@drawable/splash_"+theme
    ET.SubElement(style,"item",{"name":"windowSplashScreenIconBackgroundColor"}).text="@color/season_"+theme+"_bg"
st.write(styles,encoding="utf-8",xml_declaration=True)
java=root/"java/com/eclockin/app"
java.mkdir(parents=True,exist_ok=True)
(java/"MainActivity.java").write_text("""package com.eclockin.app;
import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle state) {
        registerPlugin(SeasonalIconPlugin.class);
        registerPlugin(DocumentsPlugin.class);
        super.onCreate(state);
    }
}
""")
for theme in themes:
    if theme=="default": continue
    name="Season"+theme.capitalize()+"Activity"
    (java/(name+".java")).write_text("package com.eclockin.app;\npublic class "+name+" extends MainActivity {}\n")
(java/"SeasonalIconPlugin.java").write_text("""package com.eclockin.app;
import android.content.ComponentName;
import android.content.Context;
import android.content.pm.PackageManager;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

@CapacitorPlugin(name="SeasonalIcon")
public class SeasonalIconPlugin extends Plugin {
    private static final String[] THEMES={"default","christmas","halloween","dry","rainy"};
    private ComponentName component(String season) {
        String name=season.substring(0,1).toUpperCase(Locale.ROOT)+season.substring(1);
        return new ComponentName(getContext(),getContext().getPackageName()+".Launcher"+name);
    }
    @PluginMethod public void setTheme(PluginCall call) {
        String season=call.getString("theme","default");
        boolean valid=false;
        for(String t:THEMES) if(t.equals(season)) valid=true;
        if(!valid){call.reject("Invalid seasonal icon");return;}
        Context ctx=getContext();
        PackageManager pm=ctx.getPackageManager();
        try {
            ComponentName wanted=component(season);
            int state=pm.getComponentEnabledSetting(wanted);
            if(state!=PackageManager.COMPONENT_ENABLED_STATE_ENABLED && !(state==PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && season.equals("default")))
                pm.setComponentEnabledSetting(wanted,PackageManager.COMPONENT_ENABLED_STATE_ENABLED,PackageManager.DONT_KILL_APP);
            for(String t:THEMES) if(!t.equals(season)){
                ComponentName other=component(t);
                int otherState=pm.getComponentEnabledSetting(other);
                if(otherState==PackageManager.COMPONENT_ENABLED_STATE_ENABLED || (otherState==PackageManager.COMPONENT_ENABLED_STATE_DEFAULT && t.equals("default")))
                    pm.setComponentEnabledSetting(other,PackageManager.COMPONENT_ENABLED_STATE_DISABLED,PackageManager.DONT_KILL_APP);
            }
            JSObject result=new JSObject();result.put("theme",season);call.resolve(result);
        } catch(Exception e){call.reject("Launcher icon could not be updated",e);}
    }
}
""")
print("Seasonal Android launcher resources and native plugin generated")

(java/"DocumentsPlugin.java").write_text("""package com.eclockin.app;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.print.PrintManager;
import android.print.PrintAttributes;
import android.content.Context;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.JSObject;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.ActivityCallback;
import java.io.OutputStream;

@CapacitorPlugin(name="Documents")
public class DocumentsPlugin extends Plugin {
    private WebView printView;
    @PluginMethod public void save(PluginCall call){
        Intent intent=new Intent(Intent.ACTION_CREATE_DOCUMENT);
        intent.addCategory(Intent.CATEGORY_OPENABLE);
        intent.setType(call.getString("mime","application/octet-stream"));
        intent.putExtra(Intent.EXTRA_TITLE,call.getString("name","eClockIn-export"));
        startActivityForResult(call,intent,"saveResult");
    }
    @ActivityCallback private void saveResult(PluginCall call,ActivityResult result){
        if(call==null)return;
        JSObject response=new JSObject();
        if(result.getResultCode()!=Activity.RESULT_OK||result.getData()==null){response.put("cancelled",true);call.resolve(response);return;}
        Uri uri=result.getData().getData();
        try(OutputStream out=getContext().getContentResolver().openOutputStream(uri,"w")){
            if(out==null)throw new IllegalStateException("File unavailable");
            out.write(Base64.decode(call.getString("data",""),Base64.DEFAULT));
            response.put("cancelled",false);call.resolve(response);
        }catch(Exception e){call.reject("Unable to write document",e);}
    }
    @PluginMethod public void print(PluginCall call){
        String html=call.getString("html","");
        getActivity().runOnUiThread(()->{
            try{
                printView=new WebView(getActivity());
                printView.getSettings().setJavaScriptEnabled(false);
                printView.setWebViewClient(new WebViewClient(){
                    boolean started=false;
                    @Override public void onPageFinished(WebView view,String url){
                        if(started)return;started=true;
                        try{
                            PrintManager manager=(PrintManager)getActivity().getSystemService(Context.PRINT_SERVICE);
                            PrintAttributes.MediaSize size="letter".equals(call.getString("paper"))?PrintAttributes.MediaSize.NA_LETTER:PrintAttributes.MediaSize.ISO_A4;
                            manager.print("eClockIn DTR",view.createPrintDocumentAdapter("eClockIn DTR"),new PrintAttributes.Builder().setMediaSize(size).build());
                            call.resolve();
                        }catch(Exception e){call.reject("Print unavailable",e);}
                    }
                });
                printView.loadDataWithBaseURL(null,html,"text/html","UTF-8",null);
            }catch(Exception e){call.reject("Print unavailable",e);}
        });
    }
}
""")
