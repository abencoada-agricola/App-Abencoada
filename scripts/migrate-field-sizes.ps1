#requires -Version 7.2
param([Parameter(Mandatory=$true)][string]$SettingsPath,[ValidateSet('Backup','Preflight','Validate','Apply','Check')][string]$Mode='Validate')
$ErrorActionPreference='Stop';$repo=Split-Path $PSScriptRoot -Parent
$cfg=Get-Content -LiteralPath $SettingsPath -Raw|ConvertFrom-Json
if($cfg.server -ne '177.234.159.74' -or $cfg.database -cne 'APP_ABENCOADA'){throw 'Destino fora do escopo.'}
$path=$cfg.credentialPath;if(![IO.Path]::IsPathRooted($path)){$path=Join-Path (Split-Path (Split-Path $SettingsPath -Parent) -Parent) $path}
$cred=Import-Clixml -LiteralPath $path;$b=[System.Data.SqlClient.SqlConnectionStringBuilder]::new()
$b['Data Source']=$cfg.server;$b['Initial Catalog']='APP_ABENCOADA';$b['User ID']=$cred.UserName;$b['Password']=$cred.GetNetworkCredential().Password;$b['Encrypt']=$true;$b['TrustServerCertificate']=[bool]$cfg.trustServerCertificate
$connection=[System.Data.SqlClient.SqlConnection]::new($b.ConnectionString);$b.Clear();$cred=$null;$transaction=$null
function Cmd($sql){$x=$connection.CreateCommand();$x.CommandText=$sql;$x.CommandTimeout=120;if($transaction){$x.Transaction=$transaction};$x}
function Scalar($sql){(Cmd $sql).ExecuteScalar()}
function Execute($sql){[void](Cmd $sql).ExecuteNonQuery()}
function Json($sql){$r=(Cmd $sql).ExecuteReader();$s=[Text.StringBuilder]::new();try{while($r.Read()){[void]$s.Append($r.GetString(0))}}finally{$r.Close()};$s.ToString()}
$projections=Get-Content (Join-Path $repo 'sqlserver/field-sizes-projections.json') -Raw|ConvertFrom-Json
function Fingerprint{$hashes=@();foreach($t in $projections){$data=Json $t.sql;$hashes+=($t.table+':'+[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($data))))};$hashes -join ';'}
function Permissions {Json 'SELECT class,major_id,minor_id,state,permission_name,grantee_principal_id,grantor_principal_id FROM sys.database_permissions ORDER BY class,major_id,minor_id,permission_name,grantee_principal_id,grantor_principal_id FOR JSON PATH'}
function Shape {
 foreach($check in @(@('SELECT COUNT(*) FROM sys.tables',$(if($removedUsers){22}elseif($retired){23}else{24})),@('SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id',$(if($removedUsers){250}elseif($retired){268}else{270})),@('SELECT COUNT(*) FROM sys.foreign_keys',$(if($retired){13}else{14})),@('SELECT COUNT(*) FROM sys.check_constraints',$(if($retired){53}else{55})),@('SELECT COUNT(*) FROM sys.indexes i JOIN sys.tables t ON t.object_id=i.object_id WHERE i.index_id>0',$(if($removedUsers){31}elseif($retired){32}else{33})),@('SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped=0',5))){if((Scalar $check[0]) -ne $check[1]){throw 'Contagem de estrutura inesperada.'}}
 if((Scalar 'SELECT COUNT(*) FROM sys.foreign_keys WHERE is_disabled=1 OR is_not_trusted=1') -ne 0 -or (Scalar 'SELECT COUNT(*) FROM sys.check_constraints WHERE is_disabled=1 OR is_not_trusted=1') -ne 0 -or (Scalar 'SELECT COUNT(*) FROM sys.triggers WHERE is_disabled=1 AND is_ms_shipped=0') -ne 0){throw 'Regra desabilitada ou sem validação.'}
}
try{
 $connection.Open();if((Scalar 'SELECT DB_NAME()') -cne 'APP_ABENCOADA'){throw 'Banco inesperado.'}
 $retired=(Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.LegacyPhotosRetired'") -gt 0
 if($retired){$projections=@($projections|Where-Object table -ne 'private.OCORRENCIAS_FOTOS_LEGADO')}
 $removedUsers=(Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.RemovedUsersRetired'") -gt 0
 if($removedUsers){$projections=@($projections|Where-Object table -ne 'private.USUARIOS_REMOVIDOS')}
 $applied=(Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.FieldSizes'") -gt 0
 if($applied -and $Mode -notin @('Backup','Check')){throw 'Tamanhos já aplicados. Use Check.'}
 if(!$applied -and $Mode -eq 'Check'){throw 'Migração de tamanhos ainda não aplicada.'}
 if($Mode -eq 'Backup'){
  $last=[string](Scalar "SELECT TOP(1) physical_device_name FROM msdb.dbo.backupmediafamily m JOIN msdb.dbo.backupset s ON s.media_set_id=m.media_set_id WHERE s.database_name=N'APP_ABENCOADA' AND s.type='D' ORDER BY s.backup_finish_date DESC")
  if(!$last.Contains('\')){throw 'Diretório de backup não confirmado.'}
  $backup=$last.Substring(0,$last.LastIndexOf('\')+1)+'APP_ABENCOADA_pre_tamanhos_'+(Get-Date -Format 'yyyyMMdd_HHmmss')+'_'+[guid]::NewGuid().ToString('N').Substring(0,8)+'.bak'
  $cmd=Cmd 'BACKUP DATABASE [APP_ABENCOADA] TO DISK=@path WITH COPY_ONLY,CHECKSUM,NO_COMPRESSION; RESTORE VERIFYONLY FROM DISK=@path WITH CHECKSUM;';$cmd.CommandTimeout=300;[void]$cmd.Parameters.Add('@path',[System.Data.SqlDbType]::NVarChar,4000);$cmd.Parameters['@path'].Value=$backup;[void]$cmd.ExecuteNonQuery();Write-Output ('Backup e VERIFYONLY aprovados: '+$backup)
 }else{
  if($Mode -eq 'Apply'){
   if((Scalar "SELECT COUNT(*) FROM msdb.dbo.backupset WHERE database_name=N'APP_ABENCOADA' AND type='D' AND is_copy_only=1 AND has_backup_checksums=1 AND backup_finish_date>=DATEADD(hour,-24,GETDATE())") -lt 1){throw 'Backup recente com CHECKSUM ausente.'}
   & $PSCommandPath -SettingsPath $SettingsPath -Mode Validate
  }
  $transaction=$connection.BeginTransaction([System.Data.IsolationLevel]::Serializable)
  foreach($t in $projections){Execute ('DECLARE @n bigint; SELECT @n=COUNT_BIG(*) FROM '+(($t.table.Split('.')|ForEach-Object{'['+$_+']'}) -join '.')+' WITH(TABLOCKX,HOLDLOCK);')}
  $before=Fingerprint;$permissions=Permissions
  if($Mode -eq 'Preflight'){
   Execute "INSERT app.MATERIAIS(MatMaterialCodigoApp,MatMaterialDescricao) VALUES(N'99'+CONVERT(nvarchar(30),ABS(CONVERT(bigint,CHECKSUM(NEWID())))),REPLICATE(N'x',71));"
   $rejected=$false;try{Execute (Get-Content (Join-Path $repo 'sqlserver/migrations/20261210-zz-field-sizes.sql') -Raw)}catch{if($_.Exception.ToString() -match 'Texto excede o domínio'){$rejected=$true}else{throw}}
   if(!$rejected){throw 'Limite inválido não foi rejeitado.'};$transaction.Rollback();$transaction=$null
   if((Fingerprint) -cne $before){throw 'Dados divergiram após rollback.'};Write-Output 'Preflight rejeitou descrição acima de 70 sem corte e preservou as 24 tabelas.'
  }else{
   if($Mode -ne 'Check'){Execute (Get-Content (Join-Path $repo 'sqlserver/migrations/20261210-zz-field-sizes.sql') -Raw)}
   Shape
   if((Fingerprint) -cne $before -or (Permissions) -cne $permissions){throw 'Dados ou permissões divergiram; rollback obrigatório.'}
   if($Mode -eq 'Apply'){$transaction.Commit();$transaction=$null;Write-Output '43 ajustes aplicados; 270 colunas preservadas nas 24 tabelas por SHA-256 e permissões mantidas.'}
   else{
    Execute (Get-Content (Join-Path $repo 'sqlserver/diagnostics/test-naming-storage.sql') -Raw)
    $result=Json ((Get-Content (Join-Path $repo 'sqlserver/diagnostics/test-field-sizes.sql') -Raw).TrimEnd().TrimEnd(';')+' FOR JSON PATH;')
    $transaction.Rollback();$transaction=$null
    if((Fingerprint) -cne $before -or (Permissions) -cne $permissions){throw 'Rollback não preservou dados/permissões.'}
    Write-Output ('Testes com rollback e SHA-256 de '+$projections.Count+' tabelas: '+$result)
   }
  }
 }
}finally{if($transaction){$transaction.Rollback()};$connection.Dispose()}
