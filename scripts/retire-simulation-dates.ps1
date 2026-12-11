#requires -Version 7.2
param([Parameter(Mandatory=$true)][string]$SettingsPath,[ValidateSet('Backup','Validate','Apply','Check')][string]$Mode='Validate')
$ErrorActionPreference='Stop';$repo=Split-Path $PSScriptRoot -Parent
$cfg=Get-Content $SettingsPath -Raw|ConvertFrom-Json;if($cfg.server -ne '177.234.159.74' -or $cfg.database -cne 'APP_ABENCOADA'){throw 'Destino fora do escopo.'}
$path=$cfg.credentialPath;if(![IO.Path]::IsPathRooted($path)){$path=Join-Path (Split-Path (Split-Path $SettingsPath -Parent) -Parent) $path}
$cred=Import-Clixml $path;$b=[System.Data.SqlClient.SqlConnectionStringBuilder]::new();$b['Data Source']=$cfg.server;$b['Initial Catalog']='APP_ABENCOADA';$b['User ID']=$cred.UserName;$b['Password']=$cred.GetNetworkCredential().Password;$b['Encrypt']=$true;$b['TrustServerCertificate']=[bool]$cfg.trustServerCertificate
$c=[System.Data.SqlClient.SqlConnection]::new($b.ConnectionString);$b.Clear();$cred=$null;$tx=$null
function Cmd($sql){$x=$c.CreateCommand();$x.CommandText=$sql;$x.CommandTimeout=120;if($tx){$x.Transaction=$tx};$x}
function Scalar($sql){(Cmd $sql).ExecuteScalar()}
function ExecSql($sql){[void](Cmd $sql).ExecuteNonQuery()}
function Json($sql){$r=(Cmd $sql).ExecuteReader();$text=[Text.StringBuilder]::new();try{while($r.Read()){[void]$text.Append($r.GetString(0))}}finally{$r.Close()};$text.ToString()}

$s=Get-Content (Join-Path $repo 'docs/database/APP_ABENCOADA-20261211-clean.schema.json') -Raw|ConvertFrom-Json
$removed=@('FroSimExiste','FroRefDatTxt','FroTanDatTxt','AbaAntDatTxt','CorAntDatTxt','CorPosDatTxt','CprDataOriginal')
$tables=@();foreach($t in ($s.tables|Where-Object table_name -ne 'FROTAS_MEDIDORES_SIMULADOS')){$cols=@($s.columns|Where-Object {$_.schema_name -eq $t.schema_name -and $_.table_name -eq $t.table_name -and $_.column_name -notin $removed}|ForEach-Object {'['+$_.column_name+']'});$pk=@($s.indexes|Where-Object {$_.schema_name -eq $t.schema_name -and $_.table_name -eq $t.table_name -and $_.is_primary_key}|Sort-Object key_ordinal|ForEach-Object {'['+$_.column_name+']'});$tables+=@{table=($t.schema_name+'.'+$t.table_name);sql=('SELECT '+($cols -join ',')+' FROM ['+$t.schema_name+'].['+$t.table_name+'] ORDER BY '+($pk -join ',')+' FOR JSON PATH,INCLUDE_NULL_VALUES')}}
function Hashes{$rows=@();foreach($t in $tables){$rows+=($t.table+':'+[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes((Json $t.sql)))))};$rows -join ';'}
try{
$c.Open();if((Scalar 'SELECT DB_NAME()') -cne 'APP_ABENCOADA'){throw 'Banco inesperado.'}
if($Mode -eq 'Backup'){
 $last=[string](Scalar "SELECT TOP(1) physical_device_name FROM msdb.dbo.backupmediafamily m JOIN msdb.dbo.backupset s ON s.media_set_id=m.media_set_id WHERE s.database_name=N'APP_ABENCOADA' AND s.type='D' ORDER BY s.backup_finish_date DESC")
 if(!$last -or $last -notmatch '\\'){throw 'Diretório de backup indisponível.'}
 $dest=$last.Substring(0,$last.LastIndexOf('\')+1)+'APP_ABENCOADA_pre_cleanup_'+(Get-Date -Format yyyyMMdd_HHmmss)+'.bak'
 $cmd=Cmd 'BACKUP DATABASE [APP_ABENCOADA] TO DISK=@path WITH COPY_ONLY,CHECKSUM,NO_COMPRESSION; RESTORE VERIFYONLY FROM DISK=@path WITH CHECKSUM;';$cmd.CommandTimeout=300;[void]$cmd.Parameters.Add('@path',[System.Data.SqlDbType]::NVarChar,4000);$cmd.Parameters['@path'].Value=$dest;[void]$cmd.ExecuteNonQuery();Write-Output 'Backup COPY_ONLY/CHECKSUM e VERIFYONLY aprovados.';return
}
if($Mode -eq 'Apply'){ & $PSCommandPath -SettingsPath $SettingsPath -Mode Validate }
$tx=$c.BeginTransaction([System.Data.IsolationLevel]::Serializable)
foreach($t in $tables){ExecSql ('DECLARE @n bigint;SELECT @n=COUNT_BIG(*) FROM '+(($t.table.Split('.')|ForEach-Object{'['+$_+']'}) -join '.')+' WITH(TABLOCKX,HOLDLOCK);')}
$before=Hashes
if($Mode -ne 'Check'){
 if($Mode -eq 'Apply'){
  if((Scalar "SELECT COUNT(*) FROM msdb.dbo.backupset WHERE database_name=N'APP_ABENCOADA' AND type='D' AND is_copy_only=1 AND has_backup_checksums=1 AND backup_finish_date>=DATEADD(hour,-1,GETDATE())") -lt 1){throw 'Backup recente ausente.'}
  $dir=Join-Path $repo ('output/simulation-dates-archive-'+(Get-Date -Format yyyyMMdd_HHmmss));[void](New-Item -ItemType Directory -Path $dir)
  [IO.File]::WriteAllText((Join-Path $dir 'simulation.local.json'),(Json 'SELECT * FROM app.FROTAS_MEDIDORES_SIMULADOS ORDER BY FroId,FmsOrdem FOR JSON PATH,INCLUDE_NULL_VALUES'))
  [IO.File]::WriteAllText((Join-Path $dir 'fleet.local.json'),(Json 'SELECT FroId,FroSimExiste,FroRefDatTxt,FroTanDatTxt FROM app.FROTAS ORDER BY FroId FOR JSON PATH,INCLUDE_NULL_VALUES'))
  [IO.File]::WriteAllText((Join-Path $dir 'refuel.local.json'),(Json 'SELECT AbaId,AbaAntDatTxt FROM app.ABASTECIMENTOS ORDER BY AbaId FOR JSON PATH,INCLUDE_NULL_VALUES'))
  [IO.File]::WriteAllText((Join-Path $dir 'resolution.local.json'),(Json 'SELECT ChkId,CprPerguntaChave,CprDataOriginal FROM app.CHECKLIST_PROVIDENCIAS ORDER BY ChkId,CprPerguntaChave FOR JSON PATH,INCLUDE_NULL_VALUES'))
  [IO.File]::WriteAllText((Join-Path $dir 'correction.local.json'),(Json 'SELECT CorId,CorAntDatTxt,CorPosDatTxt FROM private.MEDIDORES_CORRECOES ORDER BY CorId FOR JSON PATH,INCLUDE_NULL_VALUES'))
 }
 ExecSql (Get-Content (Join-Path $repo 'sqlserver/migrations/20261211-zzzz-retire-simulation-dates.sql') -Raw)
}
if((Scalar 'SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id') -ne 233){throw 'Contagem de colunas inesperada.'}
if((Scalar 'SELECT COUNT(*) FROM sys.check_constraints') -ne 51){throw 'Contagem de regras inesperada.'}
if((Scalar 'SELECT COUNT(*) FROM sys.tables') -ne 21 -or (Scalar 'SELECT COUNT(*) FROM sys.foreign_keys') -ne 12 -or (Scalar 'SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped=0') -ne 4){throw 'Contagem estrutural inesperada.'}
if((Hashes) -cne $before){throw 'Valores mantidos divergiram.'}
if((Scalar 'SELECT COUNT(*) FROM sys.foreign_keys WHERE is_disabled=1 OR is_not_trusted=1') -ne 0 -or (Scalar 'SELECT COUNT(*) FROM sys.check_constraints WHERE is_disabled=1 OR is_not_trusted=1') -ne 0){throw 'Regra não validada.'}
if($Mode -eq 'Apply'){$tx.Commit();$tx=$null;Write-Output 'Aplicado: simulação retirada e datas consolidadas; 21 tabelas/233 campos; SHA-256 dos valores mantidos conferido.'}
else{
ExecSql (Get-Content (Join-Path $repo 'sqlserver/diagnostics/test-typed-dates.sql') -Raw)
ExecSql (Get-Content (Join-Path $repo 'sqlserver/diagnostics/test-field-sizes.sql') -Raw)
$tx.Rollback();$tx=$null;if((Hashes) -cne $before){throw 'Rollback alterou dados.'};Write-Output 'Validação com rollback: 4 operações, medidores, versões, recibos, limites e preservação dos dados aprovada.'
}
}finally{if($tx){$tx.Rollback()};$c.Dispose()}
