package org.nandhaengg.cybertrack.hod;

import org.json.*;
import java.util.*;
import java.security.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.time.Instant;

/** Local permissions. No password verifier or unscoped roster crosses the WebView bridge. */
final class Access {
    static final String OWNER="HOD", ADMIN="Admin", STAFF="Staff", STUDENT="Student";
    final String role, link, name;
    Access(String role,String link,String name) {
        this.role=role; this.link=link; this.name=name;
    }
    boolean owner(){return OWNER.equals(role);}
    boolean manages(){return owner() || ADMIN.equals(role);}
    static void require(boolean ok) {
        if (!ok) throw new IllegalArgumentException("Permission or data check failed");
    }
    static byte[] derive(String password,byte[] salt) throws Exception {
        PBEKeySpec spec=new PBEKeySpec(password.toCharArray(),salt,600000,256);
        try {return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();}
        finally {spec.clearPassword();}
    }
    static JSONObject account(String role,String link,String user,String password,JSONObject data) throws Exception {
        require(user.matches("[a-z0-9._-]{3,48}") && password.length()>=10 && password.length()<=128);
        require(ADMIN.equals(role)||STAFF.equals(role)||STUDENT.equals(role));
        require(ADMIN.equals(role)?link.isEmpty():find(data.getJSONArray(STAFF.equals(role)?"mentors":"students"),link)!=null);
        byte[] salt=new byte[16]; new SecureRandom().nextBytes(salt);
        return new JSONObject().put("name",user).put("role",role).put("link",link)
            .put("salt",Base64.getEncoder().encodeToString(salt))
            .put("hash",Base64.getEncoder().encodeToString(derive(password,salt)));
    }
    static Access authenticate(JSONObject a,String password) throws Exception {
        require(password.length()<=128);
        byte[] salt=Base64.getDecoder().decode(a.getString("salt"));
        require(MessageDigest.isEqual(derive(password,salt),Base64.getDecoder().decode(a.getString("hash"))));
        return new Access(a.getString("role"),a.getString("link"),a.getString("name"));
    }
    static JSONObject find(JSONArray list,String id) throws Exception {
        for(int i=0;i<list.length();i++){
            JSONObject row=list.getJSONObject(i);
            if(id.equals(row.getString("id")))return row;
        }
        return null;
    }
    boolean sees(JSONObject student) throws Exception {
        if(student==null)return false;
        if(manages())return true;
        if(link.isEmpty())return false;
        if(STAFF.equals(role))return link.equals(student.optString("mentor"));
        return STUDENT.equals(role)&&link.equals(student.getString("id"));
    }
    JSONObject scope(JSONObject data) throws Exception {
        if(manages())return data;
        JSONArray students=new JSONArray(),records=new JSONArray(),mentors=new JSONArray();
        HashSet<String> allowed=new HashSet<>();
        JSONArray all=data.getJSONArray("students");
        for(int i=0;i<all.length();i++){
            JSONObject row=all.getJSONObject(i);
            if(sees(row)){
                JSONObject visible=STUDENT.equals(role)?new JSONObject(row.toString()).put("mentor",""):row;
                students.put(visible);allowed.add(row.getString("id"));
            }
        }
        all=data.getJSONArray("records");
        for(int i=0;i<all.length();i++){
            JSONObject row=all.getJSONObject(i);
            if(allowed.contains(row.getString("student"))&&
                !(STUDENT.equals(role)&&"Mentor note".equals(row.getString("kind"))))records.put(row);
        }
        if(STAFF.equals(role)){
            JSONObject mentor=find(data.getJSONArray("mentors"),link);
            if(mentor!=null)mentors.put(mentor);
        }
        return new JSONObject().put("version",1).put("students",students).put("records",records)
            .put("mentors",mentors).put("targets",data.optJSONArray("targets")).put("log",new JSONArray());
    }
    // Restricted users never replace a dataset. Staff can review assigned work and students can submit pending work.
    JSONObject submit(JSONObject data,JSONObject input) throws Exception {
        String student=input.getString("student"),id=input.getString("id");
        require(sees(find(data.getJSONArray("students"),student)));
        JSONArray old=data.getJSONArray("records"), next=new JSONArray();
        JSONObject prior=find(old,id);
        require(id.matches("[0-9-]{3,60}") && find(data.getJSONArray("students"),id)==null && find(data.getJSONArray("mentors"),id)==null);
        JSONObject row=new JSONObject();
        for(String key:new String[]{"id","student","title","platform","kind","notes","status"})
            row.put(key,input.optString(key,""));
        if(input.has("progress")){int completed=Integer.parseInt(input.getString("progress"));require(completed>=0 && completed<=1000000);row.put("progress",String.valueOf(completed));}
        require(!row.getString("title").trim().isEmpty() && row.getString("title").length()<=140 && row.getString("notes").length()<=2000);
        require(Arrays.asList("Certificate","Platform account","Lab evidence","Course","Mentor note").contains(row.getString("kind")));
        require(Arrays.asList("TryHackMe","Hack The Box","PortSwigger","Cisco NetAcad","LeetCode","GitHub","Other").contains(row.getString("platform")));
        require(Arrays.asList("Pending","Verified","Needs revision","Rejected").contains(row.getString("status")));
        if(STUDENT.equals(role)){
            require(prior==null&&!"Mentor note".equals(row.getString("kind"))&&"Pending".equals(row.getString("status")));
        }else{
            require(STAFF.equals(role));
            if(prior!=null)require(student.equals(prior.getString("student")));
        }
        String now=Instant.now().toString();
        next.put(row.put("updated",now));
        for(int i=0;i<old.length();i++){
            JSONObject r=old.getJSONObject(i);
            if(!id.equals(r.getString("id")))next.put(r);
        }
        JSONArray history=new JSONArray(),log=data.getJSONArray("log");
        history.put(new JSONObject().put("time",now).put("action",name+" · "+row.getString("status")+" · "+row.getString("title")));
        for(int i=0;i<Math.min(log.length(),499);i++)history.put(log.get(i));
        return data.put("records",next).put("log",history);
    }
}
