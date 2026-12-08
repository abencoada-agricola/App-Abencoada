-- Diagnóstico somente leitura. Não é uma migração nem autoriza a troca da API.
SET NOCOUNT ON;
IF DB_NAME() <> N'APP_ABENCOADA'
    THROW 51210, N'Execute o diagnóstico em APP_ABENCOADA.', 1;

SELECT s.name AS schema_name, t.name AS table_name, c.column_id, c.name AS column_name,
       ty.name AS type_name, c.max_length, c.precision, c.scale, c.is_nullable,
       c.is_identity, c.is_computed
FROM sys.tables t
JOIN sys.schemas s ON s.schema_id=t.schema_id
JOIN sys.columns c ON c.object_id=t.object_id
JOIN sys.types ty ON ty.user_type_id=c.user_type_id
WHERE s.name IN (N'app',N'app_auth',N'private')
ORDER BY s.name,t.name,c.column_id;

SELECT N'fleets' AS entity, COUNT_BIG(*) AS total,
       COALESCE(SUM(CASE WHEN matches=1 THEN 1 ELSE 0 END),0) AS unique_match,
       COALESCE(SUM(CASE WHEN matches=0 THEN 1 ELSE 0 END),0) AS missing_match,
       COALESCE(SUM(CASE WHEN matches>1 THEN 1 ELSE 0 END),0) AS ambiguous_match
FROM (
    SELECT (SELECT COUNT_BIG(*) FROM GMAIS_ABENCOADA.dbo.FROTAS g
            WHERE g.FroCod=TRY_CONVERT(int,f.id)) AS matches
    FROM app.fleets f
) m;

SELECT N'materials' AS entity, COUNT_BIG(*) AS total,
       COALESCE(SUM(CASE WHEN matches=1 THEN 1 ELSE 0 END),0) AS unique_match,
       COALESCE(SUM(CASE WHEN matches=0 THEN 1 ELSE 0 END),0) AS missing_match,
       COALESCE(SUM(CASE WHEN matches>1 THEN 1 ELSE 0 END),0) AS ambiguous_match
FROM (
    SELECT (SELECT COUNT_BIG(*) FROM GMAIS_ABENCOADA.dbo.MATERI g
            WHERE g.MatCod=TRY_CONVERT(int,m.material_code)) AS matches
    FROM app.diesel_materials m
) a;

SELECT N'locations' AS entity, COUNT_BIG(*) AS total,
       COALESCE(SUM(CASE WHEN matches=1 THEN 1 ELSE 0 END),0) AS unique_match,
       COALESCE(SUM(CASE WHEN matches=0 THEN 1 ELSE 0 END),0) AS missing_match,
       COALESCE(SUM(CASE WHEN matches>1 THEN 1 ELSE 0 END),0) AS ambiguous_match
FROM (
    SELECT (SELECT COUNT_BIG(*) FROM GMAIS_ABENCOADA.dbo.LOCEST g
            WHERE g.LocCod=TRY_CONVERT(smallint,m.local_code)) AS matches
    FROM app.diesel_locations m
) a;

SELECT COUNT_BIG(*) AS fleet_model_rows,
       COALESCE(SUM(CASE WHEN TRY_CONVERT(int,f.model)=g.ModCod THEN 0 ELSE 1 END),0)
           AS model_requires_mapping,
       COALESCE(SUM(CASE WHEN g.FroSerCod IS NULL THEN 1 ELSE 0 END),0)
           AS missing_required_series
FROM app.fleets f
JOIN GMAIS_ABENCOADA.dbo.FROTAS g ON g.FroCod=TRY_CONVERT(int,f.id);

SELECT f.name AS constraint_name,
       OBJECT_SCHEMA_NAME(f.parent_object_id) AS source_schema,
       OBJECT_NAME(f.parent_object_id) AS source_table,
       COL_NAME(fc.parent_object_id,fc.parent_column_id) AS source_column,
       OBJECT_SCHEMA_NAME(f.referenced_object_id) AS target_schema,
       OBJECT_NAME(f.referenced_object_id) AS target_table,
       COL_NAME(fc.referenced_object_id,fc.referenced_column_id) AS target_column,
       fc.constraint_column_id, f.is_disabled, f.is_not_trusted
FROM sys.foreign_keys f
JOIN sys.foreign_key_columns fc ON fc.constraint_object_id=f.object_id
WHERE OBJECT_SCHEMA_NAME(f.parent_object_id) IN (N'app',N'app_auth',N'private')
ORDER BY f.name,fc.constraint_column_id;

SELECT SCHEMA_NAME(o.schema_id) AS schema_name,o.name,o.type_desc,
       OBJECT_SCHEMA_NAME(d.referenced_id) AS referenced_schema,
       OBJECT_NAME(d.referenced_id) AS referenced_object,d.is_schema_bound_reference
FROM sys.objects o
LEFT JOIN sys.sql_expression_dependencies d ON d.referencing_id=o.object_id
WHERE o.type IN (N'TR',N'FN',N'IF',N'TF',N'P',N'V') AND o.is_ms_shipped=0
ORDER BY schema_name,o.name,referenced_schema,referenced_object;
