param(
    [Parameter(Mandatory=$true)][string]$SettingsPath,
    [ValidateSet('Reproduce','Validate','Apply')][string]$Mode='Validate'
)
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot -Parent
$cfg=Get-Content -LiteralPath $SettingsPath -Raw|ConvertFrom-Json
if($cfg.server -ne '177.234.159.74' -or $cfg.database -cne 'APP_ABENCOADA'){throw 'Destino fora do escopo.'}
$credentialPath=$cfg.credentialPath
if(![IO.Path]::IsPathRooted($credentialPath)){
    $credentialPath=Join-Path (Split-Path (Split-Path $SettingsPath -Parent) -Parent) $credentialPath
}
$credential=Import-Clixml -LiteralPath $credentialPath
$builder=[System.Data.SqlClient.SqlConnectionStringBuilder]::new()
$builder['Data Source']=$cfg.server;$builder['Initial Catalog']=$cfg.database
$builder['User ID']=$credential.UserName;$builder['Password']=$credential.GetNetworkCredential().Password
$builder['Encrypt']=$true;$builder['TrustServerCertificate']=[bool]$cfg.trustServerCertificate
$connection=[System.Data.SqlClient.SqlConnection]::new($builder.ConnectionString)
$builder.Clear();$credential=$null;$transaction=$null
function Read-Scalar([string]$sql){
    $cmd=$connection.CreateCommand();$cmd.CommandTimeout=60;$cmd.CommandText=$sql
    if($transaction){$cmd.Transaction=$transaction}
    $cmd.ExecuteScalar()
}
function Read-Json([string]$sql){
    $cmd=$connection.CreateCommand();$cmd.CommandTimeout=60;$cmd.CommandText=$sql
    if($transaction){$cmd.Transaction=$transaction}
    $reader=$cmd.ExecuteReader();$text=[Text.StringBuilder]::new()
    try{while($reader.Read()){[void]$text.Append($reader.GetString(0))}}finally{$reader.Close()}
    $text.ToString()
}
function Fingerprint {
    $tables=Read-Json @'
SELECT QUOTENAME(s.name)+'.'+QUOTENAME(t.name) table_name,
(SELECT STRING_AGG(CONVERT(nvarchar(max),QUOTENAME(c.name)),',') WITHIN GROUP(ORDER BY ic.key_ordinal)
FROM sys.indexes i JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
WHERE i.object_id=t.object_id AND i.is_primary_key=1) key_columns
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id ORDER BY s.name,t.name FOR JSON PATH
'@ | ConvertFrom-Json
    $fingerprints=@()
    foreach($table in $tables){
        if(!$table.key_columns){throw 'Tabela sem PK: conferir antes de comparar.'}
        $data=Read-Json ("SELECT * FROM "+$table.table_name+" ORDER BY "+$table.key_columns+" FOR JSON PATH,INCLUDE_NULL_VALUES")
        $hash=[Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($data))
        $fingerprints+=($table.table_name+':'+[Convert]::ToHexString($hash))
        $data=$null
    }
    $fingerprints -join ';'
}
$migration=Get-Content -LiteralPath (Join-Path $repo 'sqlserver/migrations/20261209-reference-audit-monotonic.sql') -Raw
$test=Get-Content -LiteralPath (Join-Path $repo 'sqlserver/diagnostics/test-reference-audit.sql') -Raw
try {
    $connection.Open()
    if((Read-Scalar 'SELECT DB_NAME()') -cne 'APP_ABENCOADA'){throw 'Banco inesperado.'}
    $before=Fingerprint
    $transaction=$connection.BeginTransaction([System.Data.IsolationLevel]::Serializable)
    if($Mode -ne 'Reproduce'){[void](Read-Scalar $migration)}
    $reproduced=$false
    try{
        $result=Read-Json ($test.TrimEnd().TrimEnd(';')+"`nFOR JSON PATH;")
    }catch{
        if($Mode -eq 'Reproduce' -and $_.Exception.ToString() -match 'reference_corrections_version_check'){$reproduced=$true}
        else{throw}
    }
    $transaction.Rollback();$transaction=$null
    if((Fingerprint) -cne $before){throw 'Dados divergiram após rollback.'}
    if($Mode -eq 'Reproduce'){
        if(!$reproduced){throw 'O conflito original não foi reproduzido.'}
        Write-Output 'Conflito original reproduzido; rollback conferido nas 24 tabelas.'
    }else{
        Write-Output ('Testes com rollback: '+$result)
        if($Mode -eq 'Apply'){
            $transaction=$connection.BeginTransaction([System.Data.IsolationLevel]::Serializable)
            [void](Read-Scalar $migration)
            if((Fingerprint) -cne $before){throw 'Dados divergiram antes do commit.'}
            $transaction.Commit();$transaction=$null
            Write-Output 'Migração aplicada; dados das 24 tabelas preservados por SHA-256.'
        }
        Write-Output (Read-Scalar "SELECT definition FROM sys.check_constraints WHERE parent_object_id=OBJECT_ID(N'private.reference_corrections') AND name=N'reference_corrections_version_check'")
    }
}finally{
    if($transaction){$transaction.Rollback()}
    $connection.Dispose()
}
