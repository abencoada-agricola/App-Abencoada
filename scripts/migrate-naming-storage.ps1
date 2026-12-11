#requires -Version 7.2
param(
    [Parameter(Mandatory=$true)][string]$SettingsPath,
    [ValidateSet('Backup','Validate','Apply','Check','Preflight')][string]$Mode='Validate'
)
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot -Parent
$cfg=Get-Content -LiteralPath $SettingsPath -Raw|ConvertFrom-Json
if($cfg.server -ne '177.234.159.74' -or $cfg.database -cne 'APP_ABENCOADA'){throw 'Destino fora do escopo.'}
$credentialPath=$cfg.credentialPath
if(![IO.Path]::IsPathRooted($credentialPath)){$credentialPath=Join-Path (Split-Path (Split-Path $SettingsPath -Parent) -Parent) $credentialPath}
$credential=Import-Clixml -LiteralPath $credentialPath
$b=[System.Data.SqlClient.SqlConnectionStringBuilder]::new()
$b['Data Source']=$cfg.server;$b['Initial Catalog']='APP_ABENCOADA'
$b['User ID']=$credential.UserName;$b['Password']=$credential.GetNetworkCredential().Password
$b['Encrypt']=$true;$b['TrustServerCertificate']=[bool]$cfg.trustServerCertificate
$connection=[System.Data.SqlClient.SqlConnection]::new($b.ConnectionString);$b.Clear();$credential=$null;$transaction=$null
function Command([string]$sql){$cmd=$connection.CreateCommand();$cmd.CommandText=$sql;$cmd.CommandTimeout=120;if($transaction){$cmd.Transaction=$transaction};return $cmd}
function Scalar([string]$sql){(Command $sql).ExecuteScalar()}
function Execute([string]$sql){[void](Command $sql).ExecuteNonQuery()}
function Json([string]$sql){$r=(Command $sql).ExecuteReader();$text=[Text.StringBuilder]::new();try{while($r.Read()){[void]$text.Append($r.GetString(0))}}finally{$r.Close()};$text.ToString()}
$projections=Get-Content -LiteralPath (Join-Path $repo 'sqlserver/naming-projections.json') -Raw|ConvertFrom-Json
function Fingerprint([bool]$after){
    $rows=@()
    foreach($t in $projections){$data=Json $(if($after){$t.after}else{$t.before});$hash=[Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($data)));$rows+=($t.old+':'+$hash);$data=$null}
    $rows -join ';'
}
function Effective-Permissions([bool]$after){
    $principals=Json "SELECT name FROM sys.database_principals WHERE principal_id>4 AND type IN('S','U','G') ORDER BY name FOR JSON PATH"|ConvertFrom-Json
    $result=@()
    foreach($principal in $principals){
        $queries=@();$index=0
        foreach($table in $projections){
            $name=if($after){$table.target}else{$table.old}
            foreach($permission in @('SELECT','INSERT','UPDATE','DELETE','REFERENCES','VIEW DEFINITION')){
                $queries+=("SELECT "+$index+" table_index,N'"+$permission+"' permission,COALESCE(HAS_PERMS_BY_NAME(N'"+$name.Replace("'","''")+"',N'OBJECT',N'"+$permission+"'),0) allowed")
            };$index++
        }
        $user=$principal.name.Replace("'","''")
        $sql="DECLARE @original sysname=USER_NAME(); BEGIN TRY EXECUTE AS USER=N'$user'; SELECT * FROM ("+($queries -join ' UNION ALL ')+") p ORDER BY table_index,permission FOR JSON PATH; REVERT; END TRY BEGIN CATCH IF USER_NAME()<>@original REVERT; THROW; END CATCH;"
        $result+=($principal.name+':'+(Json $sql))
    }
    $result -join ';'
}
function Assert-Shape {
    if((Scalar 'SELECT COUNT(*) FROM sys.tables') -ne $(if($removedUsers){22}elseif($retired){23}else{24})){throw 'Quantidade inesperada de tabelas.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id') -ne $(if($removedUsers){250}elseif($retired){268}else{270})){throw 'Quantidade inesperada de colunas.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.foreign_keys') -ne $(if($retired){13}else{14})){throw 'Chaves estrangeiras incompletas.'}
    $expectedChecks=if($retired){53}elseif((Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.FieldSizes'") -gt 0){55}else{50}
    if((Scalar 'SELECT COUNT(*) FROM sys.check_constraints') -ne $expectedChecks){throw 'CHECKs incompletos.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped=0') -ne 5){throw 'Triggers incompletas.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.indexes i JOIN sys.tables t ON t.object_id=i.object_id WHERE i.index_id>0') -ne $(if($removedUsers){31}elseif($retired){32}else{33})){throw 'Índices inesperados.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.foreign_keys WHERE is_disabled=1 OR is_not_trusted=1') -ne 0){throw 'FK sem validação.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.check_constraints WHERE is_disabled=1 OR is_not_trusted=1') -ne 0){throw 'CHECK sem validação.'}
    if((Scalar 'SELECT COUNT(*) FROM sys.triggers WHERE is_disabled=1 AND is_ms_shipped=0') -ne 0){throw 'Trigger desabilitada.'}
    if((Scalar 'SELECT COUNT(*) FROM app.FROTAS WHERE FroId IS NULL OR FroCodApp IS NULL') -ne 0){throw 'Identidade de frota incompleta.'}
    if($retired){if((Scalar "SELECT OBJECT_ID(N'private.OCORRENCIAS_FOTOS_LEGADO',N'U')") -isnot [DBNull]){throw 'Tabela de foto inesperada.'}}elseif((Scalar 'SELECT COUNT(*) FROM private.OCORRENCIAS_FOTOS_LEGADO') -ne 0){throw 'Foto legada inesperada.'}
}
try {
    $connection.Open()
    if((Scalar 'SELECT DB_NAME()') -cne 'APP_ABENCOADA'){throw 'Banco inesperado.'}
    $retired=(Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.LegacyPhotosRetired'") -gt 0
    if($retired){$projections=@($projections|Where-Object target -ne 'private.OCORRENCIAS_FOTOS_LEGADO')}
    $removedUsers=(Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.RemovedUsersRetired'") -gt 0
    if($removedUsers){$projections=@($projections|Where-Object target -ne 'private.USUARIOS_REMOVIDOS')}
    if($Mode -notin @('Backup','Check') -and (Scalar "SELECT COUNT(*) FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.NamingStorage'") -gt 0){throw 'Estrutura já padronizada. Use -Mode Check; não reaplique a migração.'}
    if($Mode -eq 'Backup'){
        $last=[string](Scalar "SELECT TOP(1) physical_device_name FROM msdb.dbo.backupmediafamily m JOIN msdb.dbo.backupset s ON s.media_set_id=m.media_set_id WHERE s.database_name=N'APP_ABENCOADA' AND s.type='D' ORDER BY s.backup_finish_date DESC")
        if(!$last -or !$last.Contains('\')){throw 'Diretório de backup não confirmado.'}
        $folder=$last.Substring(0,$last.LastIndexOf('\')+1)
        $backup=$folder+'APP_ABENCOADA_pre_nomes_'+(Get-Date -Format 'yyyyMMdd_HHmmss')+'_'+[guid]::NewGuid().ToString('N').Substring(0,8)+'.bak'
        $cmd=Command 'BACKUP DATABASE [APP_ABENCOADA] TO DISK=@path WITH COPY_ONLY,CHECKSUM,NO_COMPRESSION; RESTORE VERIFYONLY FROM DISK=@path WITH CHECKSUM;'
        $cmd.CommandTimeout=300;[void]$cmd.Parameters.Add('@path',[System.Data.SqlDbType]::NVarChar,4000);$cmd.Parameters['@path'].Value=$backup;[void]$cmd.ExecuteNonQuery()
        Write-Output ('Backup COPY_ONLY/CHECKSUM criado e VERIFYONLY aprovado: '+$backup)
    }elseif($Mode -eq 'Preflight'){
        $before=Fingerprint $false
        foreach($case in @('name','type')){
            $transaction=$connection.BeginTransaction([System.Data.IsolationLevel]::Serializable)
            $base=Get-Content -LiteralPath (Join-Path $repo 'sqlserver/naming-baseline.json') -Raw|ConvertFrom-Json
            $cols=@($base.columns|Where-Object {$_.schema_name -eq 'app' -and $_.table_name -eq 'fleets'}|Sort-Object column_id)
            $names=($cols|ForEach-Object{'['+$_.column_name+']'}) -join ','
            $values=($cols|ForEach-Object{if($_.column_name -eq 'id'){"N'PRECHECK-'+CONVERT(nvarchar(36),NEWID())"}elseif($_.column_name -eq $case){if($case -eq 'name'){"REPLICATE(N'x',51)"}else{"N'机器'"}}else{'['+$_.column_name+']'}}) -join ','
            Execute ("INSERT app.fleets($names) SELECT TOP(1) $values FROM app.fleets;")
            $rejected=$false
            try{Execute (Get-Content -LiteralPath (Join-Path $repo 'sqlserver/migrations/20261210-gmais-naming-storage.sql') -Raw)}catch{if($_.Exception.ToString() -match 'Texto não cabe no novo tipo sem perda'){$rejected=$true}else{throw}}
            $transaction.Rollback();$transaction=$null
            if(!$rejected -or (Fingerprint $false) -cne $before){throw 'Proteção de conversão ou rollback falhou.'}
        }
        Write-Output 'Preflight: nome acima de 50 e texto incompatível com varchar rejeitados sem perda; rollback conferido.'
    }else{
        if($Mode -eq 'Apply'){
            if((Scalar "SELECT COUNT(*) FROM msdb.dbo.backupset WHERE database_name=N'APP_ABENCOADA' AND type='D' AND is_copy_only=1 AND has_backup_checksums=1 AND backup_finish_date>=DATEADD(hour,-24,GETDATE())") -lt 1){throw 'Backup COPY_ONLY/CHECKSUM recente não encontrado.'}
            & $PSCommandPath -SettingsPath $SettingsPath -Mode Validate
        }
        $after=$Mode -eq 'Check';$transaction=$connection.BeginTransaction([System.Data.IsolationLevel]::Serializable)
        # Hold all application rows stable for preservation comparison and DDL.
        foreach($t in $projections){$table=if($after){$t.target}else{$t.old};Execute ('DECLARE @n bigint; SELECT @n=COUNT_BIG(*) FROM '+(($table.Split('.')|ForEach-Object{'['+$_+']'}) -join '.')+' WITH(TABLOCKX,HOLDLOCK);')}
        $before=Fingerprint $after
        $permissions=Effective-Permissions $after
        if(!$after){Execute (Get-Content -LiteralPath (Join-Path $repo 'sqlserver/migrations/20261210-gmais-naming-storage.sql') -Raw)}
        Assert-Shape
        if((Effective-Permissions $true) -cne $permissions){throw 'Permissões efetivas divergiram: rollback obrigatório.'}
        if((Fingerprint $true) -cne $before){throw 'Dados divergiram: rollback obrigatório.'}
        if($Mode -eq 'Apply'){
            $transaction.Commit();$transaction=$null
            Write-Output 'Migração aplicada: 24 tabelas, 270 colunas, 14 FKs, 50 CHECKs, 33 índices e 5 triggers; 24 projeções SHA-256 equivalentes.'
        }else{
            $result=Json ((Get-Content -LiteralPath (Join-Path $repo 'sqlserver/diagnostics/test-naming-storage.sql') -Raw).TrimEnd().TrimEnd(';')+' FOR JSON PATH;')
            $transaction.Rollback();$transaction=$null
            if((Fingerprint $after) -cne $before){throw 'Dados divergiram após rollback.'}
            Write-Output ('Validação com rollback e preservação de '+$projections.Count+' tabelas: '+$result)
        }
    }
}finally{if($transaction){$transaction.Rollback()};$connection.Dispose()}
