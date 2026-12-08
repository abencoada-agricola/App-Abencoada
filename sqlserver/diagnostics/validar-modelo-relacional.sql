-- Conferência somente leitura do armazenamento normalizado.
USE APP_ABENCOADA;
SELECT COUNT(*) AS [Total de tabelas] FROM sys.tables;
SELECT COUNT(*) AS [Total de colunas] FROM sys.columns c JOIN sys.tables t ON t.object_id=c.object_id;
SELECT COUNT(*) AS [Colunas calculadas] FROM sys.computed_columns;
SELECT COUNT(*) AS [Restrições JSON] FROM sys.check_constraints WHERE definition LIKE '%ISJSON%';
SELECT COUNT(*) AS [Rotinas SQL dependentes de JSON]
FROM sys.sql_modules
WHERE definition LIKE '%JSON_VALUE%' OR definition LIKE '%JSON_MODIFY%'
   OR definition LIKE '%OPENJSON%' OR definition LIKE '%ISJSON%';
SELECT t.name AS [Tabela de detalhes],f.name AS [Chave estrangeira],f.is_disabled,f.is_not_trusted
FROM sys.tables t
JOIN sys.foreign_keys f ON f.parent_object_id=t.object_id
WHERE SCHEMA_NAME(t.schema_id)=N'dbo'
  AND t.name IN(N'APPFROSIM',N'APPCHKPER',N'APPCHKRES',N'APPCHKACO',N'APPENVAVI')
ORDER BY t.name;
SELECT c.name AS [Campo de frota],TYPE_NAME(c.user_type_id) AS [Tipo],c.is_computed
FROM sys.columns c WHERE c.object_id=OBJECT_ID(N'app.fleets')
  AND c.name IN(N'FroMedKm',N'FroMedMot',N'FroMedEle',N'FroRefKm',N'FroRefMot',N'FroRefEle',N'FroRefOri',N'FroRefDat')
ORDER BY c.column_id;
