package br.com.abencoada.diesel;
import android.content.Context;
import androidx.annotation.NonNull;
import androidx.work.*;
import org.json.JSONObject;
public class OfflineSyncWorker extends Worker {
 public OfflineSyncWorker(@NonNull Context context,@NonNull WorkerParameters params){super(context,params);}
 @NonNull @Override public Result doWork(){
  try {
   synchronized(OfflineStore.LOCK){
    JSONObject state=OfflineStore.read(getApplicationContext());
    // Filas de outra conexão ficam intactas e nunca são reenviadas à API atual.
    if(!"api-v1".equals(state.optString("backendId")))return ApiV1Sync.pending(state)?Result.failure():Result.success();
   }
   return new ApiV1Sync(getApplicationContext()).run();
  }catch(Exception e){return Result.retry();}
 }
}
