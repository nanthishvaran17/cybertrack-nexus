package org.nandhaengg.cybertrack.hod;
import android.graphics.*;
import android.graphics.pdf.PdfDocument;
import java.io.*;
import java.time.LocalDate;
import org.json.JSONObject;

final class ReportPdf {
    final PdfDocument doc=new PdfDocument();
    final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG);
    final Report data;
    PdfDocument.Page page;
    Canvas canvas;
    int y,num;
    static final int INK=0xff201d4e,GREEN=0xff006f67,MUTED=0xff475569;
    ReportPdf(Report d){data=d;}
    void text(String s,int x,int top,int size,int color,boolean bold){
        paint.setColor(color);paint.setTextSize(size);paint.setFakeBoldText(bold);
        canvas.drawText(s,x,top,paint);
    }
    void next(){
        if(page!=null)doc.finishPage(page);
        page=doc.startPage(new PdfDocument.PageInfo.Builder(595,842,++num).create());
        canvas=page.getCanvas();
        paint.setColor(INK);canvas.drawRect(0,0,595,72,paint);
        text("CyberTrack Nexus",36,32,18,Color.WHITE,true);
        text("Nandha Engineering College   /   Student progress",36,53,11,0xff90f9df,false);
        text(LocalDate.now().toString(),478,40,12,Color.WHITE,false);
        text("On-device records    /    Private student report",36,817,10,MUTED,false);
        text("Page "+num,502,817,10,MUTED,false);
        y=104;
    }
    void wrap(String value,int size,int color,boolean bold){
        String s=value.replaceAll("[\\p{Cntrl}]"," ");
        paint.setTextSize(size);paint.setFakeBoldText(bold);
        while(!s.isEmpty()){
            if(y>785)next();
            paint.setTextSize(size);paint.setFakeBoldText(bold);
            int n=Math.max(1,paint.breakText(s,true,520,null));
            text(s.substring(0,n),36,y,size,color,bold);
            s=s.substring(n);y+=size+6;
        }
    }
    byte[] render() throws IOException{
        try{
            next();wrap(data.name,17,INK,true);wrap(data.reg+"    /    "+data.group,12,MUTED,false);
            y+=18;
            wrap("Platform progress",15,INK,true);
            int[] x={36,181,272,361,432};
            String[] head={"Platform","Measure","Verified","Goal","Latest status"};
            for(int i=0;i<5;i++)text(head[i],x[i],y,11,GREEN,true);
            for(String[] row:data.totals){
                y+=26;
                paint.setColor(0xfff2f4fb);canvas.drawRect(32,y-16,563,y+6,paint);
                for(int i=0;i<5;i++)text(row[i].isEmpty()?"—":row[i],x[i],y,11,INK,i==0);
            }
            y+=32;wrap("Only the latest verified account counts. A dash means no verified total or goal.",10,MUTED,false);
            y+=16;wrap("Learning records  /  "+data.rows.size(),15,INK,true);
            if(data.rows.isEmpty())wrap("No submissions recorded.",11,MUTED,false);
            for(JSONObject r:data.rows){
                if(y>700)next();
                String date=r.optString("updated").split("T")[0];
                String total=r.optString("progress");
                wrap(date+"   /   "+r.optString("platform")+"   /   "+r.optString("kind")+"   /   "+r.optString("status"),10,GREEN,true);
                wrap(r.optString("title")+(total.isEmpty()?"":"   ·   "+total),12,INK,false);
                y+=9;
            }
            doc.finishPage(page);page=null;
            ByteArrayOutputStream out=new ByteArrayOutputStream();doc.writeTo(out);return out.toByteArray();
        }finally{if(page!=null)doc.finishPage(page);doc.close();}
    }
}
