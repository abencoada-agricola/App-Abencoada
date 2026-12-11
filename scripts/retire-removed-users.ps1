#requires -Version 7.2
param([Parameter(Mandatory=$true)][string]$SettingsPath,[ValidateSet('Validate','Apply','Check')][string]$Mode='Validate')
$ErrorActionPreference='Stop';$repo=Split-Path $PSScriptRoot -Parent
$cfg=Get-Content $SettingsPath -Raw|ConvertFrom-Json;if($cfg.server -ne '177.234.159.74' -or $cfg.database -cne 'APP_ABENCOADA'){throw 'Destino fora do escopo.'}
$path=$cfg.credentialPath;if(![IO.Path]::IsPathRooted($path)){$path=Join-Path (Split-Path (Split-Path $SettingsPath -Parent) -Parent) $path}
$cred=Import-Clixml $path;$b=[System.Data.SqlClient.SqlConnectionStringBuilder]::new();$b['Data Source']=$cfg.server;$b['Initial Catalog']='APP_ABENCOADA';$b['User ID']=$cred.UserName;$b['Password']=$cred.GetNetworkCredential().Password;$b['Encrypt']=$true;$b['TrustServerCertificate']=[bool]$cfg.trustServerCertificate
$c=[System.Data.SqlClient.SqlConnection]::new($b.ConnectionString);$b.Clear();$cred=$null;$tx=$null
function Cmd($sql){$x=$c.CreateCommand();$x.CommandText=$sql;$x.CommandTimeout=120;if($tx){$x.Transaction=$tx};$x}
function Scalar($sql){(Cmd $sql).ExecuteScalar()}
function ExecSql($sql){[void](Cmd $sql).ExecuteNonQuery()}
function Json($sql){$r=(Cmd $sql).ExecuteReader();$text=[Text.StringBuilder]::new();try{while($r.Read()){[void]$text.Append($r.GetString(0))}}finally{$r.Close()};$text.ToString()}
$tables=@(Get-Content (Join-Path $repo 'sqlserver/field-sizes-projections.json') -Raw|ConvertFrom-Json|Where-Object { $_.table -notin @('private.OCORRENCIAS_FOTOS_LEGADO','private.USUARIOS_REMOVIDOS') })
function Hashes{$rows=@();foreach($t in $tables){$rows+=($t.table+':'+[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes((Json $t.sql)))))};$rows -join ';'}
try{
$c.Open();if((Scalar 'SELECT DB_NAME()') -cne 'APP_ABENCOADA'){throw 'Banco inesperado.'}
if($Mode -eq 'Apply'){ & $PSCommandPath -SettingsPath $SettingsPath -Mode Validate }
$tx=$c.BeginTransaction([System.Data.IsolationLevel]::Serializable)
foreach($t in $tables){ExecSql ('DECLARE @n bigint;SELECT @n=COUNT_BIG(*) FROM '+(($t.table.Split('.')|ForEach-Object{'['+$_+']'}) -join '.')+' WITH(TABLOCKX,HOLDLOCK);')}
$before=Hashes
if($Mode -ne 'Check'){
 if($Mode -eq 'Apply' -and (Scalar "SELECT COUNT(*) FROM msdb.dbo.backupset WHERE database_name=N'APP_ABENCOADA' AND type='D' AND is_copy_only=1 AND has_backup_checksums=1 AND backup_finish_date>=DATEADD(hour,-24,GETDATE())") -lt 1){throw 'Backup recente ausente.'}
 ExecSql (Get-Content (Join-Path $repo 'sqlserver/migrations/20261211-retire-removed-users.sql') -Raw)
}
foreach($test in @(@('SELECT COUNT(*) FROM sys.tables',22),@('SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id',250),@('SELECT COUNT(*) FROM sys.foreign_keys',13),@('SELECT COUNT(*) FROM sys.check_constraints',53),@('SELECT COUNT(*) FROM sys.indexes i JOIN sys.tables t ON t.object_id=i.object_id WHERE i.index_id>0',31),@('SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped=0',5))){if((Scalar $test[0]) -ne $test[1]){throw 'Contagem estrutural inesperada.'}}
if((Scalar "SELECT COUNT(*) FROM sys.tables WHERE name=N'USUARIOS_REMOVIDOS'") -ne 0){throw 'Tabela legada ainda existe.'}
if((Hashes) -cne $before){throw 'Dados das tabelas mantidas divergiram.'}
if($Mode -eq 'Apply'){$tx.Commit();$tx=$null;Write-Output 'Arquivo vazio de usuários removidos retirado; 22 tabelas e 250 colunas, dados das tabelas mantidas idênticos por SHA-256.'}
else{
ExecSql (Get-Content (Join-Path $repo 'sqlserver/diagnostics/test-naming-storage.sql') -Raw)
ExecSql (Get-Content (Join-Path $repo 'sqlserver/diagnostics/test-field-sizes.sql') -Raw)
$tx.Rollback();$tx=$null;if((Hashes) -cne $before){throw 'Rollback alterou dados.'};Write-Output 'Retirada/conferência validada com rollback, 4 operações, limites Unicode e preservação das 22 tabelas.'
}
}finally{if($tx){$tx.Rollback()};$c.Dispose()}