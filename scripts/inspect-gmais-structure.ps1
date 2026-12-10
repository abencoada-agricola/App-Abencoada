param(
    [Parameter(Mandatory=$true)][string]$SettingsPath,
    [Parameter(Mandatory=$true)][string]$OutputPath
)
# Read system catalogs only. Never execute ERP procedures or select business rows.
$ErrorActionPreference='Stop'
$cfg=Get-Content -LiteralPath $SettingsPath -Raw|ConvertFrom-Json
if($cfg.server -ne '177.234.159.74'){throw 'Servidor fora do escopo autorizado.'}
$credentialPath=$cfg.credentialPath
if(![IO.Path]::IsPathRooted($credentialPath)){
    $credentialPath=Join-Path (Split-Path (Split-Path $SettingsPath -Parent) -Parent) $credentialPath
}
$credential=Import-Clixml -LiteralPath $credentialPath
$builder=[System.Data.SqlClient.SqlConnectionStringBuilder]::new()
$builder['Data Source']=$cfg.server;$builder['Initial Catalog']='GMAIS_ABENCOADA'
$builder['User ID']=$credential.UserName;$builder['Password']=$credential.GetNetworkCredential().Password
$builder['Encrypt']=$true;$builder['TrustServerCertificate']=[bool]$cfg.trustServerCertificate
$connection=[System.Data.SqlClient.SqlConnection]::new($builder.ConnectionString)
$builder.Clear();$credential=$null
$queries=[ordered]@{
 settings=@'
SELECT DB_NAME() database_name,d.collation_name,d.compatibility_level,d.recovery_model_desc,
d.page_verify_option_desc,d.is_auto_close_on,d.is_auto_shrink_on,d.is_recursive_triggers_on,
d.is_read_committed_snapshot_on,d.state_desc,
HAS_PERMS_BY_NAME(DB_NAME(),'DATABASE','VIEW DEFINITION') can_view_definition
FROM sys.databases d WHERE d.database_id=DB_ID() FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 tables=@'
SELECT s.name schema_name,t.name table_name,COUNT(c.column_id) column_count
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id
JOIN sys.columns c ON c.object_id=t.object_id WHERE t.is_ms_shipped=0
GROUP BY s.name,t.name ORDER BY s.name,t.name FOR JSON PATH
'@
 columns=@'
SELECT s.name schema_name,t.name table_name,c.column_id,c.name column_name,ty.name type_name,
c.max_length,c.precision,c.scale,c.is_nullable,c.is_identity,c.is_computed,c.collation_name,
dc.name default_name,dc.definition default_definition
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.columns c ON c.object_id=t.object_id
JOIN sys.types ty ON ty.user_type_id=c.user_type_id
LEFT JOIN sys.default_constraints dc ON dc.object_id=c.default_object_id
WHERE t.is_ms_shipped=0 ORDER BY s.name,t.name,c.column_id FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 indexes=@'
SELECT s.name schema_name,t.name table_name,i.name index_name,i.type_desc,i.is_unique,
i.is_primary_key,i.is_unique_constraint,i.is_disabled,i.filter_definition,c.name column_name,
ic.key_ordinal,ic.is_included_column,ic.is_descending_key
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.indexes i ON i.object_id=t.object_id
JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
WHERE t.is_ms_shipped=0 AND i.index_id>0 ORDER BY s.name,t.name,i.index_id,ic.index_column_id
FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 foreign_keys=@'
SELECT f.name constraint_name,OBJECT_SCHEMA_NAME(f.parent_object_id) source_schema,
OBJECT_NAME(f.parent_object_id) source_table,COL_NAME(fc.parent_object_id,fc.parent_column_id) source_column,
OBJECT_SCHEMA_NAME(f.referenced_object_id) target_schema,OBJECT_NAME(f.referenced_object_id) target_table,
COL_NAME(fc.referenced_object_id,fc.referenced_column_id) target_column,fc.constraint_column_id,
f.is_disabled,f.is_not_trusted,f.delete_referential_action_desc,f.update_referential_action_desc
FROM sys.foreign_keys f JOIN sys.foreign_key_columns fc ON fc.constraint_object_id=f.object_id
ORDER BY source_schema,source_table,f.name,fc.constraint_column_id FOR JSON PATH
'@
 checks=@'
SELECT OBJECT_SCHEMA_NAME(parent_object_id) schema_name,OBJECT_NAME(parent_object_id) table_name,
name constraint_name,definition,is_disabled,is_not_trusted FROM sys.check_constraints
ORDER BY schema_name,table_name,name FOR JSON PATH
'@
 modules=@'
SELECT s.name schema_name,o.name object_name,o.type,o.type_desc,
OBJECT_SCHEMA_NAME(o.parent_object_id) parent_schema,OBJECT_NAME(o.parent_object_id) parent_table,
tr.is_disabled,tr.is_instead_of_trigger,CASE WHEN m.definition IS NULL THEN 0 ELSE 1 END definition_visible,
CASE WHEN m.definition LIKE '%OPENJSON%' OR m.definition LIKE '%JSON_VALUE%' OR m.definition LIKE '%ISJSON%' THEN 1 ELSE 0 END mentions_json,
CASE WHEN m.definition LIKE '%REPLIC%' THEN 1 ELSE 0 END mentions_replication,
CASE WHEN m.definition LIKE '%GETDATE%' THEN 1 ELSE 0 END mentions_getdate
FROM sys.objects o JOIN sys.schemas s ON s.schema_id=o.schema_id
LEFT JOIN sys.sql_modules m ON m.object_id=o.object_id
LEFT JOIN sys.triggers tr ON tr.object_id=o.object_id
WHERE o.is_ms_shipped=0 AND o.type IN('P','TR','FN','IF','TF','V')
ORDER BY o.type,s.name,o.name FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 dependencies=@'
SELECT OBJECT_SCHEMA_NAME(d.referencing_id) source_schema,OBJECT_NAME(d.referencing_id) source_object,
d.referenced_server_name,d.referenced_database_name,d.referenced_schema_name,d.referenced_entity_name,
d.is_schema_bound_reference,d.is_caller_dependent
FROM sys.sql_expression_dependencies d JOIN sys.objects o ON o.object_id=d.referencing_id
WHERE o.is_ms_shipped=0 ORDER BY source_schema,source_object,d.referenced_entity_name
FOR JSON PATH,INCLUDE_NULL_VALUES
'@
}
try {
    $connection.Open()
    $guard=$connection.CreateCommand();$guard.CommandText='SELECT DB_NAME()'
    if([string]$guard.ExecuteScalar() -cne 'GMAIS_ABENCOADA'){throw 'Banco inesperado.'}
    $result=[ordered]@{captured_at=(Get-Date).ToUniversalTime().ToString('o');scope='System catalogs only; no business rows; no module source exported'}
    foreach($entry in $queries.GetEnumerator()){
        if($entry.Value.TrimStart() -notmatch '^SELECT\b'){throw 'Consulta não permitida.'}
        $cmd=$connection.CreateCommand();$cmd.CommandTimeout=60;$cmd.CommandText=$entry.Value
        $reader=$cmd.ExecuteReader();$json=[Text.StringBuilder]::new()
        try{while($reader.Read()){[void]$json.Append($reader.GetString(0))}}finally{$reader.Close()}
        $result[$entry.Key]=@($json.ToString()|ConvertFrom-Json -Depth 100)
    }
    [IO.File]::WriteAllText($OutputPath,($result|ConvertTo-Json -Depth 100),[Text.UTF8Encoding]::new($false))
    Write-Output ('Catálogo estrutural lido: '+$result.tables.Count+' tabelas; '+$result.columns.Count+' colunas; nenhum dado de negócio.')
}finally{$connection.Dispose()}
