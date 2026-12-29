package org.nandhaengg.cybertrack.hod;
import java.util.*;
import org.json.*;
import java.time.Instant;

/** Produce a shareable student report from the phone database, never from caller-supplied rows. */
final class Report {
    static final String[] sites={"TryHackMe","Hack The Box","PortSwigger","Cisco NetAcad"};
    static final String[] units={"rooms","machines","labs","courses"};
    final String name,reg,group;
    final List<JSONObject> rows=new ArrayList<>();
    final String[][] totals=new String[4][];
    Report(Access user,JSONObject db,String id) throws Exception {
        Access.require(user!=null && id!=null && !id.isEmpty());
        JSONObject s=Access.find(db.getJSONArray("students"),id);
        Access.require(user.sees(s));
        name=s.getString("full_name");reg=s.getString("register_number");
        group="Year "+s.optString("academic_year")+" / "+s.optString("section");
        JSONArray a=db.getJSONArray("records"),targets=db.optJSONArray("targets");
        for(int i=0;i<a.length();i++){
            JSONObject r=a.getJSONObject(i);
            if(id.equals(r.optString("student")) && !"Mentor note".equals(r.optString("kind")))rows.add(r);
        }
        Collections.sort(rows,(x,y)->time(y).compareTo(time(x)));
        for(int j=0;j<4;j++){
            JSONObject latest=null;
            for(JSONObject r:rows)if("Platform account".equals(r.optString("kind")) && sites[j].equals(r.optString("platform"))){latest=r;break;}
            String status=latest==null?"No entry":latest.optString("status");
            String value="Verified".equals(status)?latest.optString("progress",""):"";
            int goal=targets==null?0:targets.optInt(j);
            totals[j]=new String[]{sites[j],units[j],value,goal>0?String.valueOf(goal):"",status};
        }
    }
    static Instant time(JSONObject r){
        try{return Instant.parse(r.getString("updated"));}catch(Exception e){return Instant.MIN;}
    }
    static void line(StringBuilder b,String... cells){
        for(int i=0;i<cells.length;i++){
            String v=cells[i].replaceAll("[\\p{Cntrl}]"," ");
            if(v.trim().matches("^[=+@-].*"))v="'"+v;
            if(i!=0)b.append(',');
            b.append('"').append(v.replace("\"","\"\"")).append('"');
        }
        b.append("\r\n");
    }
    String csv(){
        StringBuilder b=new StringBuilder("\ufeff");
        line(b,"Student","Register number","Class");
        line(b,name,reg,group);
        line(b,"Platform","Unit","Verified total","Goal","Latest status");
        for(String[] t:totals)line(b,t);
        line(b,"Updated","Platform","Type","Title","Status","Reported total");
        for(JSONObject r:rows)line(b,r.optString("updated"),r.optString("platform"),r.optString("kind"),r.optString("title"),r.optString("status"),r.optString("progress"));
        return b.toString();
    }
}
