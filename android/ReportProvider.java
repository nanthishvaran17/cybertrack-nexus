package org.nandhaengg.cybertrack.hod;
import android.content.*;
import android.database.*;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.*;
import java.util.UUID;

/** Read-only, temporary PDF grants for the Android share sheet. */
public final class ReportProvider extends ContentProvider {
    static final String AUTH="org.nandhaengg.cybertrack.hod.reports";
    static final long TTL=3600000L;
    static File folder(Context c){return new File(c.getCacheDir(),"student-reports");}
    static void purge(Context c){
        File[] files=folder(c).listFiles();
        if(files!=null)for(File f:files)if(System.currentTimeMillis()-f.lastModified()>TTL)f.delete();
    }
    static Uri create(Context c,byte[] bytes)throws IOException{
        purge(c);
        File dir=folder(c);dir.mkdirs();
        File f=new File(dir,UUID.randomUUID()+".pdf");
        try(FileOutputStream out=new FileOutputStream(f)){out.write(bytes);}
        return new Uri.Builder().scheme("content").authority(AUTH).appendPath(f.getName()).build();
    }
    File file(Uri u){
        String n=u.getLastPathSegment();
        if(!AUTH.equals(u.getAuthority())||n==null||!n.matches("[a-f0-9-]{36}[.]pdf"))throw new SecurityException();
        File f=new File(folder(getContext()),n);
        if(!f.isFile()||System.currentTimeMillis()-f.lastModified()>TTL)throw new SecurityException();
        return f;
    }
    public boolean onCreate(){return true;}
    public String getType(Uri u){return "application/pdf";}
    public ParcelFileDescriptor openFile(Uri u,String mode)throws FileNotFoundException{
        if(!"r".equals(mode))throw new SecurityException();
        return ParcelFileDescriptor.open(file(u),ParcelFileDescriptor.MODE_READ_ONLY);
    }
    public Cursor query(Uri u,String[] cols,String where,String[] args,String order){
        File f=file(u);
        if(cols==null)cols=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor c=new MatrixCursor(cols);MatrixCursor.RowBuilder r=c.newRow();
        for(String key:cols){if(OpenableColumns.DISPLAY_NAME.equals(key))r.add("CyberTrack-progress.pdf");else if(OpenableColumns.SIZE.equals(key))r.add(f.length());else r.add(null);}
        return c;
    }
    public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}
