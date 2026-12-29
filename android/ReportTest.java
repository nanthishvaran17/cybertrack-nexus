package org.nandhaengg.cybertrack.hod;
import org.json.*;
import static org.nandhaengg.cybertrack.hod.AccessTest.*;

public class ReportTest {
 public static void main(String[] args) throws Exception{
  JSONObject db=new JSONObject("{students:[{id:'s1',mentor:'m1',full_name:'Student One',register_number:'CS001'},{id:'s2',mentor:'m2',full_name:'Student Two',register_number:'CS002'}],records:[],targets:[10,20,30,40]}");
  JSONArray rows=db.getJSONArray("records");
  rows.put(new JSONObject("{student:'s1',kind:'Mentor note',title:'CONFIDENTIAL'}"));
  rows.put(new JSONObject("{student:'s2',kind:'Course',title:'Other student'}"));
  for(String site:Report.sites){
   rows.put(new JSONObject("{student:'s1',kind:'Platform account',title:'=A1',status:'Verified',progress:'9',updated:'2026-12-01T12:00:00Z',notes:'hidden'}").put("platform",site));
  }
  Access staff=new Access("Staff","m1","teacher"),student=new Access("Student","s1","student");
  deny(()->new Report(null,db,"s1"));
  for(Access a:new Access[]{staff,student}){
   deny(()->new Report(a,db,"s2"));
   deny(()->new Report(a,db,""));
  }
  for(Access a:new Access[]{new Access("HOD","","hod"),new Access("Admin","","admin"),staff,student}){
   Report r=new Report(a,db,"s1");
   String text=r.csv();
   check(r.rows.size()==4&&text.contains("'=A1")&&!text.contains("CONFIDENTIAL")&&!text.contains("Other student")&&!text.contains("hidden"));
   for(int i=0;i<4;i++)check(r.totals[i][2].equals("9")&&r.totals[i][3].equals(String.valueOf((i+1)*10)));
   if(a.manages())check(new Report(a,db,"s2").rows.size()==1);
   System.out.println("PASS "+a.role+" report scope, exclusions, totals, spreadsheet escaping");
  }
  rows.put(new JSONObject("{student:'s1',kind:'Platform account',platform:'TryHackMe',status:'Pending',progress:'20',updated:'2026-12-02T12:00:00Z'}"));
  Report r=new Report(student,db,"s1");
  check(r.totals[0][2].isEmpty()&&r.totals[0][4].equals("Pending"));
  db.getJSONArray("students").getJSONObject(0).put("mentor","m2");
  deny(()->new Report(staff,db,"s1"));
  System.out.println("PASS latest pending entry and staff reassignment");
 }
}
