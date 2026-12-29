package org.nandhaengg.cybertrack.hod;
import android.app.*;
import org.json.*;
import java.util.*;
import android.os.*;
import android.content.*;
import android.net.Uri;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
public class Main extends Activity {
 WebView w; long paused; volatile Access session; String export; ValueCallback<Uri[]> picker;
 static final String BASE="https://appassets.androidplatform.net/";
 public void onCreate(Bundle b){
  super.onCreate(b);
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
  getWindow().setStatusBarColor(0xff201D4E);getWindow().setNavigationBarColor(0xff201D4E);
  FrameLayout frame=new FrameLayout(this);frame.setBackgroundColor(0xff201D4E);
  frame.setOnApplyWindowInsetsListener((v,i)->{v.setPadding(i.getSystemWindowInsetLeft(),i.getSystemWindowInsetTop(),i.getSystemWindowInsetRight(),i.getSystemWindowInsetBottom());return i.consumeSystemWindowInsets();});
  w=new WebView(this);w.setBackgroundColor(0xff201D4E);frame.addView(w);setContentView(frame);
  WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setDomStorageEnabled(true);
  w.setWebViewClient(new WebViewClient(){
   public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
   public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
    String url=r.getUrl().toString();
    if(url.startsWith(BASE)){
     String path=url.substring(BASE.length());
     if(path.matches("(index[.]html|assets/[a-zA-Z0-9_.-]+)"))try{
      String mime=path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".woff2")?"font/woff2":"text/html";
      return new WebResourceResponse(mime,mime.startsWith("font")?null:"UTF-8",getAssets().open(path));
     }catch(Exception ignored){}
    }
    return new WebResourceResponse("text/plain","UTF-8",null);
   }
  });
  w.setWebChromeClient(new WebChromeClient(){
   public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){
    if(session==null||!session.manages()){cb.onReceiveValue(null);return true;}picker=cb;
    try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*").addCategory(Intent.CATEGORY_OPENABLE),2);}
    catch(Exception e){picker=null;cb.onReceiveValue(null);msg("File picker unavailable");}return true;
   }
  });
  w.addJavascriptInterface(new Store(),"Phone");w.loadUrl(BASE+"index.html");
 }
 void msg(String s){runOnUiThread(()->Toast.makeText(this,s,Toast.LENGTH_LONG).show());}
 void lock(){
  session=null;
  KeyguardManager k=getSystemService(KeyguardManager.class);
  Intent i=k.createConfirmDeviceCredentialIntent("CyberTrack Nexus","Unlock the HOD workspace");
  if(i!=null)startActivityForResult(i,1);
  else new AlertDialog.Builder(this).setTitle("Set a screen lock").setMessage("Add a phone PIN, password or pattern before using student records.").setPositiveButton("Security settings",(d,n)->{startActivity(new Intent(android.provider.Settings.ACTION_SECURITY_SETTINGS));finish();}).setNegativeButton("Exit",(d,n)->finish()).setOnCancelListener(d->finish()).show();
 }
 protected void onStop(){super.onStop();paused=SystemClock.elapsedRealtime();}
 protected void onStart(){super.onStart();if(session!=null && paused>0 && SystemClock.elapsedRealtime()-paused>60000){session=null;w.reload();}paused=0;}
 public final class Store {
  private SharedPreferences prefs(){return getPreferences(0);}
  private JSONObject db() throws Exception {
   return new JSONObject(prefs().getString("records","{\"version\":1,\"students\":[],\"mentors\":[],\"records\":[],\"log\":[]}"));
  }
  private JSONObject accounts() throws Exception {return new JSONObject(prefs().getString("accounts","{}"));}
  @JavascriptInterface public String role(){Access a=session;return a==null?"":a.role;}
  @JavascriptInterface public void ownerLogin(){runOnUiThread(()->{if(session==null)lock();});}
  @JavascriptInterface public void logout(){session=null;runOnUiThread(()->{w.clearHistory();w.reload();});}
  @JavascriptInterface public String login(String user,String password){
   long now=System.currentTimeMillis();
   if(session!=null)return "Sign out first";
   if(now<prefs().getLong("until",0))return "Please wait a minute before trying again.";
   try {
    Access a=Access.authenticate(accounts().getJSONObject(user),password);
    prefs().edit().remove("tries").remove("until").commit();
    session=a;return "";
   }catch(Exception e){
    int n=prefs().getInt("tries",0)+1;
    prefs().edit().putInt("tries",n%5).putLong("until",n>=5?now+60000:0).commit();
    return "Check username and password.";
   }
  }
  @JavascriptInterface public String users(){
   try{
    Access a=session;Access.require(a!=null&&a.owner());
    JSONObject list=accounts();JSONArray out=new JSONArray();
    for(Iterator<String> it=list.keys();it.hasNext();){
     JSONObject u=list.getJSONObject(it.next());
     u.remove("hash");u.remove("salt");out.put(u);
    }
    return out.toString();
   }catch(Exception e){return "[]";}
  }
  @JavascriptInterface public boolean grant(String user,String password,String role,String link){
   try{
    Access a=session;Access.require(a!=null&&a.owner());
    JSONObject list=accounts();Access.require(!list.has(user));
    list.put(user,Access.account(role,link,user,password,db()));
    return session==a&&prefs().edit().putString("accounts",list.toString()).commit();
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public boolean revoke(String user){
   try{
    Access a=session;Access.require(a!=null&&a.owner());
    JSONObject list=accounts();list.remove(user);
    return prefs().edit().putString("accounts",list.toString()).commit();
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public String read(){
   try{Access a=session;return a==null?"null":a.scope(db()).toString();}
   catch(Exception e){return "null";}
  }
  @JavascriptInterface public boolean save(String data,boolean restore){
   try{
    Access a=session;Access.require(a!=null&&a.manages()&&(!restore||a.owner()));
    JSONObject next=new JSONObject(data),list=accounts();
    if(restore)list=new JSONObject();
    else for(Iterator<String> it=list.keys();it.hasNext();){
     JSONObject account=list.getJSONObject(it.next());
     String role=account.getString("role");
     if(!Access.ADMIN.equals(role)&&Access.find(next.getJSONArray(Access.STAFF.equals(role)?"mentors":"students"),account.getString("link"))==null)it.remove();
    }
    return prefs().edit().putString("accounts",list.toString()).putString("records",data).commit();
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public boolean submit(String item){
   try{
    Access a=session;Access.require(a!=null&&!a.manages());
    JSONObject updated=a.submit(db(),new JSONObject(item));
    return session==a&&prefs().edit().putString("records",updated.toString()).commit();
   }catch(Exception e){return false;}
  }
  @JavascriptInterface public void visit(String url){
   if(session==null)return;
   Uri u=Uri.parse(url);
   if(!"https".equals(u.getScheme())||!Arrays.asList("tryhackme.com","app.hackthebox.com","portswigger.net","www.netacad.com").contains(u.getEncodedAuthority()))return;
   runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){msg("No browser available");}});
  }
  @JavascriptInterface public void write(String data,String name){Access a=session;if(a==null||!a.manages())return;runOnUiThread(()->{
   export=data;try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(name.endsWith(".csv")?"text/csv":"application/json").addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,name),3);}catch(Exception e){msg("Cannot open file manager");}
  });}
 }
 protected void onActivityResult(int n,int c,Intent i){
  super.onActivityResult(n,c,i);
  if(n==1&&c==RESULT_OK){session=new Access(Access.OWNER,"","Device owner");w.reload();}
  if(n==2 && picker!=null){picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(c,i));picker=null;}
  if(n==3 && c==RESULT_OK && i!=null && export!=null){
   String data=export;export=null;new Thread(()->{
    try(OutputStream out=getContentResolver().openOutputStream(i.getData(),"wt")){out.write(data.getBytes(StandardCharsets.UTF_8));out.flush();}
    catch(Exception e){msg("Export failed. Check storage.");return;}msg("File saved");
   }).start();
  }
 }
 public void onBackPressed(){w.evaluateJavascript("window.goBack && window.goBack()",r->{if(!"true".equals(r))finish();});}
}
