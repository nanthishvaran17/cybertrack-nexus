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
 WebView w; long paused; volatile Access session; byte[] export; ValueCallback<Uri[]> picker;
 static final String BASE="https://appassets.androidplatform.net/";
 public void onCreate(Bundle b){
  super.onCreate(b);ReportProvider.purge(this);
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
 int dp(int v){return Math.round(v*getResources().getDisplayMetrics().density);}
 void drawer(Access a,String current){
  if(a==null||a!=session)return;
  Dialog d=new Dialog(this,android.R.style.Theme_Material_Light_NoActionBar);
  Window win=d.getWindow();
  win.addFlags(WindowManager.LayoutParams.FLAG_SECURE|WindowManager.LayoutParams.FLAG_DIM_BEHIND);
  win.setDimAmount(.43f);win.setGravity(Gravity.START);
  win.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(0xfff7f8fe));
  ScrollView scroll=new ScrollView(this);
  LinearLayout col=new LinearLayout(this);col.setOrientation(LinearLayout.VERTICAL);
  scroll.addView(col);
  TextView title=new TextView(this);title.setText("CyberTrack Nexus\n"+a.role+"  ·  On this device");title.setTextSize(17);title.setTextColor(0xffffffff);
  title.setPadding(dp(22),dp(42),dp(12),dp(26));title.setBackgroundColor(0xff201d4e);
  col.addView(title);
  ArrayList<String> pages=new ArrayList<>(Arrays.asList("Home","Students","Records","Platforms","Reports"));
  if(a.manages())pages.addAll(Arrays.asList("Mentors","Data","History"));
  if(a.owner())pages.add("Access");
  pages.add("More");pages.add("Refresh");pages.add("Close");
  for(String p:pages){
   TextView t=new TextView(this);t.setText("Data".equals(p)?"Import & backup":"Refresh".equals(p)?"Refresh local data":p);
   t.setTextSize(16);t.setGravity(Gravity.CENTER_VERTICAL);t.setPadding(dp(23),0,dp(10),0);
   t.setTextColor(p.equals(current)?0xff5341cd:0xff201d4e);
   if(p.equals(current))t.setBackgroundColor(0xffebe8ff);
   col.addView(t,new LinearLayout.LayoutParams(-1,dp(51)));
   t.setOnClickListener(v->{d.dismiss();if(session==a&&!"Close".equals(p))w.evaluateJavascript("window.navigatePhone("+JSONObject.quote(p)+")",null);});
  }
  d.setContentView(scroll);d.setCanceledOnTouchOutside(true);
  d.show();win.setLayout(Math.min(dp(320),getResources().getDisplayMetrics().widthPixels*83/100),-1);
 }
 Access exporting;
 void saveFile(Access a,byte[] bytes,String name,String mime){
  if(a!=session||a==null)return;
  if(export!=null){msg("Finish the previous export first");return;}
  export=bytes;exporting=a;
  try{startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(mime).addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,name),3);}
  catch(Exception e){export=null;exporting=null;msg("Cannot open file manager");}
 }
 void sendPdf(Access a,Uri uri){
  if(session!=a)return;
  Intent send=new Intent(Intent.ACTION_SEND).setType("application/pdf").putExtra(Intent.EXTRA_STREAM,uri);
  send.setClipData(ClipData.newUri(getContentResolver(),"Student report",uri));
  send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
  try{startActivity(Intent.createChooser(send,"Share student report"));}catch(Exception e){msg("No app available to share this PDF");}
 }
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
  @JavascriptInterface public void menu(String page){
   Access a=session;runOnUiThread(()->drawer(a,page));
  }
  @JavascriptInterface public void report(String id,String action){
   Access a=session;
   if(a==null||!Arrays.asList("csv","pdf","share").contains(action))return;
   new Thread(()->{
    try{
     Report r=new Report(a,db(),id);
     boolean csv="csv".equals(action);
     byte[] bytes=csv?r.csv().getBytes(StandardCharsets.UTF_8):new ReportPdf(r).render();
     if(session!=a)return;
     if("share".equals(action)){
      Uri uri=ReportProvider.create(Main.this,bytes);
      runOnUiThread(()->sendPdf(a,uri));
     }else{
      String file="CyberTrack-"+r.reg.replaceAll("[^a-zA-Z0-9_-]","_")+(csv?".csv":".pdf");
      runOnUiThread(()->saveFile(a,bytes,file,csv?"text/csv":"application/pdf"));
     }
    }catch(Exception e){msg("Cannot create report. Check access and storage.");}
   }).start();
  }
  @JavascriptInterface public void write(String data,String name){
   Access a=session;if(a==null||!a.manages())return;
   byte[] bytes=data.getBytes(StandardCharsets.UTF_8);
   runOnUiThread(()->saveFile(a,bytes,name,name.endsWith(".csv")?"text/csv":"application/json"));
  }

 }
 protected void onActivityResult(int n,int c,Intent i){
  super.onActivityResult(n,c,i);
  if(n==1&&c==RESULT_OK){session=new Access(Access.OWNER,"","Device owner");w.reload();}
  if(n==2 && picker!=null){picker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(c,i));picker=null;}
  if(n==3){
   byte[] data=export;Access a=exporting;export=null;exporting=null;
   if(c!=RESULT_OK||i==null||data==null)return;
   if(session==null||session!=a){msg("Session expired. Sign in and export again.");return;}
   new Thread(()->{
    try(OutputStream out=getContentResolver().openOutputStream(i.getData(),"wt")){out.write(data);out.flush();}
    catch(Exception e){msg("Export failed. Check storage.");return;}msg("File saved");
   }).start();
  }
 }
 public void onBackPressed(){w.evaluateJavascript("window.goBack && window.goBack()",r->{if(!"true".equals(r))finish();});}
}
