package org.nandhaengg.cybertrack.hod;
import org.json.*;

public class AccessTest {
    interface Attempt {void run() throws Exception;}
    static void deny(Attempt call) throws Exception {
        try {call.run();} catch(IllegalArgumentException expected){return;}
        throw new AssertionError("Expected denial");
    }
    static void check(boolean ok){if(!ok)throw new AssertionError();}
    public static void main(String[] args) throws Exception{
        JSONObject db=new JSONObject("{students:[{id:'s1',mentor:'m1'},{id:'s2',mentor:'m2'}],mentors:[{id:'m1'},{id:'m2'}],records:[],log:[]}");
        Access hod=new Access("HOD","","Owner");
        Access admin=new Access("Admin","","admin");
        Access staff=new Access("Staff","m1","staff");
        Access student=new Access("Student","s1","learner");
        check(!student.scope(db).has("targets"));
        db.put("targets",new JSONArray("[12,13,14,15]"));
        for(Access a:new Access[]{student,staff,admin,hod})
            check(a.scope(db).getJSONArray("targets").toString().equals("[12,13,14,15]"));
        check(hod.owner()&&hod.manages()&&admin.manages()&&!admin.owner());
        check(!student.manages()&&!staff.manages());
        for(Access a:new Access[]{admin,staff,student}){
            String pass=java.util.UUID.randomUUID().toString();
            JSONObject entry=Access.account(a.role,a.link,a.name,pass,db);
            check(Access.authenticate(entry,pass).role.equals(a.role));
            deny(()->Access.authenticate(entry,"wrong"));
        }
        deny(()->Access.account("HOD","","another","longpassword",db));
        deny(()->Access.account("Staff","unknown","someone","longpassword",db));
        check(staff.scope(db).getJSONArray("students").length()==1);
        check(student.scope(db).getJSONArray("students").length()==1);
        check(student.scope(db).getJSONArray("mentors").length()==0);
        check(student.scope(db).getJSONArray("students").getJSONObject(0).getString("mentor").isEmpty());
        for(String p:new String[]{"TryHackMe","Hack The Box","PortSwigger","Cisco NetAcad"}){
            JSONObject item=new JSONObject("{student:'s1',title:'Test',kind:'Platform account',status:'Pending',progress:'12'}");
            item.put("id","001-"+db.getJSONArray("records").length()).put("platform",p);
            student.submit(db,item);
            deny(()->student.submit(db,item));
            item.put("status","Verified");
            staff.submit(db,item);
            item.put("id","123-456");
            deny(()->student.submit(db,item));
            item.put("student","s2").put("status","Pending");
            deny(()->staff.submit(db,item));
            deny(()->student.submit(db,item));
        }
        JSONObject note=new JSONObject("{student:'s1',id:'902',title:'internal',kind:'Mentor note',platform:'TryHackMe',status:'Pending'}");
        deny(()->student.submit(db,note));
        staff.submit(db,note);
        check(student.scope(db).getJSONArray("records").length()==4);
        check(staff.scope(db).getJSONArray("records").length()==5);
        check(new Access("Staff","m2","other").scope(db).getJSONArray("records").length()==0);
        check(student.scope(db).getJSONArray("log").length()==0);
        check(hod.scope(db).getJSONArray("log").length()==9);
        System.out.println("PASS native authorization and four platform submissions");
    }
}
