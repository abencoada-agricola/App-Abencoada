param(
    [Parameter(Mandatory=$true)][System.Data.SqlClient.SqlConnection]$Connection,
    [Parameter(Mandatory=$true)][string]$OutputPath,
    [switch]$ReferenceOnly
)
# Read-only catalog extraction. No business records, credentials or hashes.
$queries=[ordered]@{
 settings=@'
SELECT DB_NAME() database_name,CONVERT(nvarchar(128),SERVERPROPERTY('ProductVersion')) product_version,
CONVERT(nvarchar(128),SERVERPROPERTY('ProductLevel')) product_level,CONVERT(nvarchar(128),SERVERPROPERTY('Edition')) edition,
d.collation_name,d.compatibility_level,d.recovery_model_desc,d.page_verify_option_desc,d.snapshot_isolation_state_desc,
d.is_read_committed_snapshot_on,d.is_recursive_triggers_on,d.is_auto_close_on,d.is_auto_shrink_on,d.state_desc,d.user_access_desc,
(SELECT local_tcp_port FROM sys.dm_exec_connections WHERE session_id=@@SPID) connection_tcp_port,
(SELECT encrypt_option FROM sys.dm_exec_connections WHERE session_id=@@SPID) connection_encrypted,
(SELECT net_transport FROM sys.dm_exec_connections WHERE session_id=@@SPID) connection_transport,
(SELECT COUNT(*) FROM sys.security_policies) row_security_policy_count,
(SELECT value_in_use FROM sys.configurations WHERE name='nested triggers') nested_triggers
FROM sys.databases d WHERE d.database_id=DB_ID() FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 tables=@'
SELECT s.name schema_name,t.name table_name,t.object_id,t.create_date,t.modify_date,
COUNT(c.column_id) column_count,CONVERT(nvarchar(max),ep.value) description
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.columns c ON c.object_id=t.object_id
LEFT JOIN sys.extended_properties ep ON ep.class=1 AND ep.major_id=t.object_id AND ep.minor_id=0 AND ep.name='MS_Description'
GROUP BY s.name,t.name,t.object_id,t.create_date,t.modify_date,CONVERT(nvarchar(max),ep.value)
ORDER BY s.name,t.name FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 columns=@'
SELECT s.name schema_name,t.name table_name,c.column_id,c.name column_name,ty.name type_name,c.max_length,c.precision,c.scale,
c.is_nullable,c.is_identity,c.is_computed,c.collation_name,dc.name default_name,dc.definition default_definition,
CONVERT(nvarchar(128),ic.seed_value) identity_seed,CONVERT(nvarchar(128),ic.increment_value) identity_increment,
cc.definition computed_definition,cc.is_persisted,CONVERT(nvarchar(max),ep.value) description
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.columns c ON c.object_id=t.object_id
JOIN sys.types ty ON ty.user_type_id=c.user_type_id
LEFT JOIN sys.default_constraints dc ON dc.object_id=c.default_object_id
LEFT JOIN sys.identity_columns ic ON ic.object_id=c.object_id AND ic.column_id=c.column_id
LEFT JOIN sys.computed_columns cc ON cc.object_id=c.object_id AND cc.column_id=c.column_id
LEFT JOIN sys.extended_properties ep ON ep.class=1 AND ep.major_id=t.object_id AND ep.minor_id=c.column_id AND ep.name='MS_Description'
ORDER BY s.name,t.name,c.column_id FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 indexes=@'
SELECT s.name schema_name,t.name table_name,i.name index_name,i.index_id,i.type_desc,i.is_unique,i.is_primary_key,
i.is_unique_constraint,i.has_filter,i.filter_definition,i.is_disabled,c.name column_name,
ic.key_ordinal,ic.is_included_column,ic.is_descending_key,ic.index_column_id
FROM sys.tables t JOIN sys.schemas s ON s.schema_id=t.schema_id JOIN sys.indexes i ON i.object_id=t.object_id
JOIN sys.index_columns ic ON ic.object_id=i.object_id AND ic.index_id=i.index_id
JOIN sys.columns c ON c.object_id=ic.object_id AND c.column_id=ic.column_id
WHERE i.index_id>0 ORDER BY s.name,t.name,i.index_id,ic.key_ordinal,ic.index_column_id FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 foreign_keys=@'
SELECT f.name constraint_name,OBJECT_SCHEMA_NAME(f.parent_object_id) source_schema,OBJECT_NAME(f.parent_object_id) source_table,
COL_NAME(fc.parent_object_id,fc.parent_column_id) source_column,OBJECT_SCHEMA_NAME(f.referenced_object_id) target_schema,
OBJECT_NAME(f.referenced_object_id) target_table,COL_NAME(fc.referenced_object_id,fc.referenced_column_id) target_column,
fc.constraint_column_id,f.delete_referential_action_desc,f.update_referential_action_desc,f.is_disabled,f.is_not_trusted
FROM sys.foreign_keys f JOIN sys.foreign_key_columns fc ON fc.constraint_object_id=f.object_id
ORDER BY source_schema,source_table,f.name,fc.constraint_column_id FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 checks=@'
SELECT OBJECT_SCHEMA_NAME(parent_object_id) schema_name,OBJECT_NAME(parent_object_id) table_name,name constraint_name,
definition,is_disabled,is_not_trusted FROM sys.check_constraints ORDER BY schema_name,table_name,name FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 modules=@'
SELECT s.name schema_name,o.name object_name,o.type,o.type_desc,OBJECT_SCHEMA_NAME(o.parent_object_id) parent_schema,
OBJECT_NAME(o.parent_object_id) parent_table,tr.is_instead_of_trigger,tr.is_disabled,m.definition
FROM sys.objects o JOIN sys.schemas s ON s.schema_id=o.schema_id JOIN sys.sql_modules m ON m.object_id=o.object_id
LEFT JOIN sys.triggers tr ON tr.object_id=o.object_id WHERE o.is_ms_shipped=0
ORDER BY o.type,s.name,o.name FOR JSON PATH,INCLUDE_NULL_VALUES
'@
 properties=@'
SELECT ep.class,CASE WHEN ep.class=1 THEN OBJECT_SCHEMA_NAME(ep.major_id) END schema_name,
CASE WHEN ep.class=1 THEN OBJECT_NAME(ep.major_id) END object_name,ep.minor_id,ep.name,
CONVERT(nvarchar(max),ep.value) value FROM sys.extended_properties ep
WHERE ep.class IN(0,1) AND ep.name LIKE 'Abencoada.%' ORDER BY ep.class,ep.major_id,ep.name FOR JSON PATH,INCLUDE_NULL_VALUES
'@
}
if($Connection.State -ne [System.Data.ConnectionState]::Open){throw 'A conexão deve estar aberta.'}
$guard=$Connection.CreateCommand();$guard.CommandText='SELECT DB_NAME()';$database=[string]$guard.ExecuteScalar()
if($database -notin @('APP_ABENCOADA','GMAIS_ABENCOADA')){throw 'Banco fora do escopo da documentação.'}
if($database -eq 'GMAIS_ABENCOADA'){
    if(!$ReferenceOnly){throw 'Para GMAIS, use somente o inventário das tabelas de referência.'}
    $names="N'EMPRES',N'FILIAL',N'MODELO',N'UNIDAD',N'LOCALI',N'MATERI',N'LOCEST',N'FROTAS',N'FROLOC',N'FROODO',N'DOCSAI',N'DOCSIT',N'TRALOC',N'SALMAT',N'MATLOC',N'MATDIA'"
    $predicate="s.name=N'dbo' AND t.name IN ($names)"
    $queries.tables=$queries.tables.Replace('GROUP BY',"WHERE $predicate GROUP BY")
    $queries.columns=$queries.columns.Replace('ORDER BY',"WHERE $predicate ORDER BY")
    $queries.indexes=$queries.indexes.Replace('WHERE i.index_id>0',"WHERE i.index_id>0 AND $predicate")
    $queries.foreign_keys=$queries.foreign_keys.Replace('ORDER BY',"WHERE OBJECT_SCHEMA_NAME(f.parent_object_id)=N'dbo' AND OBJECT_NAME(f.parent_object_id) IN($names) ORDER BY")
    $queries.checks=$queries.checks.Replace('ORDER BY',"WHERE OBJECT_SCHEMA_NAME(parent_object_id)=N'dbo' AND OBJECT_NAME(parent_object_id) IN($names) ORDER BY")
    $queries.modules="SELECT OBJECT_SCHEMA_NAME(tr.object_id) schema_name,tr.name object_name,N'TR' type,OBJECT_SCHEMA_NAME(tr.parent_id) parent_schema,OBJECT_NAME(tr.parent_id) parent_table,tr.is_disabled FROM sys.triggers tr WHERE OBJECT_SCHEMA_NAME(tr.parent_id)=N'dbo' AND OBJECT_NAME(tr.parent_id) IN($names) ORDER BY parent_table,tr.name FOR JSON PATH,INCLUDE_NULL_VALUES"
    $queries.properties='SELECT name,CONVERT(nvarchar(max),value) value FROM sys.extended_properties WHERE 1=0 FOR JSON PATH'
    $queries.inventory='SELECT (SELECT COUNT(*) FROM sys.tables) tables,(SELECT COUNT(*) FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id) columns,(SELECT COUNT(*) FROM sys.procedures WHERE is_ms_shipped=0) procedures,(SELECT COUNT(*) FROM sys.triggers WHERE is_ms_shipped=0) triggers FOR JSON PATH'
}
$result=[ordered]@{captured_at=(Get-Date).ToUniversalTime().ToString('o');source='SQL Server system catalogs';database=$database}
foreach($entry in $queries.GetEnumerator()){
    $cmd=$Connection.CreateCommand();$cmd.CommandTimeout=60;$cmd.CommandText=$entry.Value
    $reader=$cmd.ExecuteReader();$json=[System.Text.StringBuilder]::new()
    try{while($reader.Read()){[void]$json.Append($reader.GetString(0))}}finally{$reader.Close()}
    $result[$entry.Key]=@($json.ToString()|ConvertFrom-Json -Depth 100)
}
[System.IO.File]::WriteAllText($OutputPath,($result|ConvertTo-Json -Depth 100),[System.Text.UTF8Encoding]::new($false))
Write-Output ('Metadados exportados: '+$database+'; '+$result.tables.Count+' tabelas; '+$result.columns.Count+' colunas; nenhum registro operacional.')
