-- Authorized retirement of the 16 unused, empty scaffold tables only.
-- Requires an explicit transaction; caller validates and commits or rolls back.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'APP_ABENCOADA' THROW 51300, N'Destino diferente de APP_ABENCOADA.', 1;
IF @@TRANCOUNT = 0 THROW 51301, N'Execute a retirada em uma transação explícita.', 1;
DECLARE @schema_lock int;
EXEC @schema_lock=sys.sp_getapplock @Resource=N'AbencoadaGmaisSchema',
    @LockMode=N'Exclusive', @LockOwner=N'Transaction', @LockTimeout=15000;
IF @schema_lock<0 THROW 51302, N'Não foi possível bloquear a retirada.', 1;

DECLARE @tables TABLE (seq int NOT NULL PRIMARY KEY, name sysname NOT NULL UNIQUE);
INSERT INTO @tables(seq,name) VALUES
 (1,N'EMPRES'),(2,N'FILIAL'),(3,N'MODELO'),(4,N'UNIDAD'),
 (5,N'LOCALI'),(6,N'MATERI'),(7,N'LOCEST'),(8,N'FROTAS'),
 (9,N'FROLOC'),(10,N'FROODO'),(11,N'DOCSAI'),(12,N'DOCSIT'),
 (13,N'TRALOC'),(14,N'SALMAT'),(15,N'MATLOC'),(16,N'MATDIA');

DECLARE @present int=(SELECT COUNT(*) FROM @tables WHERE OBJECT_ID(N'dbo.'+name,N'U') IS NOT NULL);
IF @present=0 AND EXISTS (
    SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.Gmais.Retired'
    AND CONVERT(nvarchar(4000),value)=N'20261208-retire-empty-gmais-schema') RETURN;
IF @present<>16 THROW 51303, N'As 16 tabelas esperadas não estão presentes. Retirada cancelada.', 1;

DECLARE @name sysname,@qualified nvarchar(300),@sql nvarchar(max),@rows bigint,@seq int=1;
WHILE @seq<=16
BEGIN
    SELECT @name=name FROM @tables WHERE seq=@seq;
    SET @qualified=N'[dbo].'+QUOTENAME(@name);
    IF NOT EXISTS (
        SELECT 1 FROM sys.extended_properties WHERE class=1
        AND major_id=OBJECT_ID(@qualified) AND minor_id=0
        AND name=N'Abencoada.Gmais.Schema'
        AND CONVERT(nvarchar(4000),value)=N'20261208:811009e2e2dcbda7d8bdec062913665fb06e5d88af024d354972486f48f5bc61')
        THROW 51304, N'Tabela sem a assinatura esperada. Retirada cancelada.', 1;
    SET @sql=N'SELECT @count=COUNT_BIG(*) FROM '+@qualified+N' WITH (TABLOCKX,HOLDLOCK);';
    EXEC sys.sp_executesql @sql,N'@count bigint OUTPUT',@count=@rows OUTPUT;
    IF @rows<>0 THROW 51305, N'Uma das tabelas contém dados. Retirada cancelada.', 1;
    SET @seq+=1;
END;

IF EXISTS (
    SELECT 1 FROM sys.sql_expression_dependencies d JOIN @tables t
    ON d.referenced_id=OBJECT_ID(N'dbo.'+t.name)
    OR (d.referenced_entity_name=t.name AND (d.referenced_schema_name=N'dbo' OR d.referenced_schema_name IS NULL)))
    THROW 51306, N'Foi encontrada uma dependência SQL. Retirada cancelada.', 1;
IF EXISTS (
    SELECT 1 FROM sys.foreign_keys f JOIN @tables t ON f.referenced_object_id=OBJECT_ID(N'dbo.'+t.name)
    WHERE NOT EXISTS (SELECT 1 FROM @tables p WHERE f.parent_object_id=OBJECT_ID(N'dbo.'+p.name)))
    THROW 51307, N'Uma tabela externa referencia a estrutura. Retirada cancelada.', 1;
IF EXISTS (SELECT 1 FROM sys.triggers tr JOIN @tables t ON tr.parent_id=OBJECT_ID(N'dbo.'+t.name))
    THROW 51308, N'Foi encontrada uma trigger na estrutura. Retirada cancelada.', 1;
IF EXISTS (SELECT 1 FROM sys.database_permissions p JOIN @tables t ON p.major_id=OBJECT_ID(N'dbo.'+t.name) WHERE p.class=1)
    THROW 51309, N'Foram encontradas permissões específicas. Retirada cancelada.', 1;
IF EXISTS (SELECT 1 FROM sys.synonyms s JOIN @tables t ON PARSENAME(s.base_object_name,1)=t.name)
    THROW 51310, N'Foi encontrado um sinônimo. Retirada cancelada.', 1;

-- Reverse creation order respects the FROODO -> FROTAS foreign key.
DROP TABLE dbo.MATDIA;
DROP TABLE dbo.MATLOC;
DROP TABLE dbo.SALMAT;
DROP TABLE dbo.TRALOC;
DROP TABLE dbo.DOCSIT;
DROP TABLE dbo.DOCSAI;
DROP TABLE dbo.FROODO;
DROP TABLE dbo.FROLOC;
DROP TABLE dbo.FROTAS;
DROP TABLE dbo.LOCEST;
DROP TABLE dbo.MATERI;
DROP TABLE dbo.LOCALI;
DROP TABLE dbo.UNIDAD;
DROP TABLE dbo.MODELO;
DROP TABLE dbo.FILIAL;
DROP TABLE dbo.EMPRES;

IF EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.Gmais.Retired')
    EXEC sys.sp_updateextendedproperty @name=N'Abencoada.Gmais.Retired',@value=N'20261208-retire-empty-gmais-schema';
ELSE
    EXEC sys.sp_addextendedproperty @name=N'Abencoada.Gmais.Retired',@value=N'20261208-retire-empty-gmais-schema';
