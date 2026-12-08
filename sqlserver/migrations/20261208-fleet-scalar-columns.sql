-- Scalar projections of the existing fleet JSON for SQL inspection/reporting.
-- PERSISTED computed columns are read-only and follow the current API writes.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME() <> N'APP_ABENCOADA' THROW 51400, N'Destino diferente de APP_ABENCOADA.', 1;
IF @@TRANCOUNT = 0 THROW 51401, N'Execute em uma transação explícita.', 1;
IF OBJECT_ID(N'app.fleets',N'U') IS NULL THROW 51402, N'Cadastro operacional de frotas ausente.', 1;
DECLARE @scalar_lock int;
EXEC @scalar_lock=sys.sp_getapplock @Resource=N'AbencoadaFleetScalarColumns',
    @LockMode=N'Exclusive',@LockOwner=N'Transaction',@LockTimeout=15000;
IF @scalar_lock<0 THROW 51403, N'Não foi possível bloquear a migração.', 1;
IF EXISTS (SELECT 1 FROM sys.columns WHERE object_id=OBJECT_ID(N'app.fleets')
    AND name IN(N'FroMedKm',N'FroMedMot',N'FroMedEle',N'FroRefKm',N'FroRefMot',N'FroRefEle',N'FroRefOri',N'FroRefDat'))
    AND NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1
        AND major_id=OBJECT_ID(N'app.fleets') AND minor_id=0 AND name=N'Abencoada.FleetScalarColumns'
        AND CONVERT(nvarchar(4000),value)=N'20261208-fleet-scalar-columns')
    THROW 51404, N'Coluna existente sem a assinatura esperada.', 1;

IF COL_LENGTH(N'app.fleets',N'FroMedKm') IS NULL
    ALTER TABLE app.fleets ADD FroMedKm AS
        CONVERT(bit,CASE JSON_VALUE(meter_fields,'$.km') WHEN 'true' THEN 1 WHEN 'false' THEN 0 END) PERSISTED;
IF COL_LENGTH(N'app.fleets',N'FroMedMot') IS NULL
    ALTER TABLE app.fleets ADD FroMedMot AS
        CONVERT(bit,CASE JSON_VALUE(meter_fields,'$.engine') WHEN 'true' THEN 1 WHEN 'false' THEN 0 END) PERSISTED;
IF COL_LENGTH(N'app.fleets',N'FroMedEle') IS NULL
    ALTER TABLE app.fleets ADD FroMedEle AS
        CONVERT(bit,CASE JSON_VALUE(meter_fields,'$.elevator') WHEN 'true' THEN 1 WHEN 'false' THEN 0 END) PERSISTED;

IF COL_LENGTH(N'app.fleets',N'FroRefKm') IS NULL
    ALTER TABLE app.fleets ADD FroRefKm AS TRY_CONVERT(decimal(28,8),JSON_VALUE(gmais_readings,'$.km')) PERSISTED;
IF COL_LENGTH(N'app.fleets',N'FroRefMot') IS NULL
    ALTER TABLE app.fleets ADD FroRefMot AS TRY_CONVERT(decimal(28,8),JSON_VALUE(gmais_readings,'$.engine')) PERSISTED;
IF COL_LENGTH(N'app.fleets',N'FroRefEle') IS NULL
    ALTER TABLE app.fleets ADD FroRefEle AS TRY_CONVERT(decimal(28,8),JSON_VALUE(gmais_readings,'$.elevator')) PERSISTED;
IF COL_LENGTH(N'app.fleets',N'FroRefOri') IS NULL
    ALTER TABLE app.fleets ADD FroRefOri AS JSON_VALUE(gmais_readings,'$.source') PERSISTED;
IF COL_LENGTH(N'app.fleets',N'FroRefDat') IS NULL
    ALTER TABLE app.fleets ADD FroRefDat AS TRY_CONVERT(datetimeoffset(7),JSON_VALUE(gmais_readings,'$.recordedAt'),127) PERSISTED;

IF EXISTS (
    SELECT 1 FROM (VALUES
        (N'FroMedKm',N'bit'),(N'FroMedMot',N'bit'),(N'FroMedEle',N'bit'),
        (N'FroRefKm',N'decimal'),(N'FroRefMot',N'decimal'),(N'FroRefEle',N'decimal'),
        (N'FroRefOri',N'nvarchar'),(N'FroRefDat',N'datetimeoffset')) e(name,type_name)
    LEFT JOIN sys.computed_columns c ON c.object_id=OBJECT_ID(N'app.fleets') AND c.name=e.name
    WHERE c.name IS NULL OR c.is_persisted<>1 OR TYPE_NAME(c.user_type_id)<>e.type_name
       OR (e.type_name=N'decimal' AND (c.precision<>28 OR c.scale<>8))
       OR (e.type_name=N'datetimeoffset' AND c.scale<>7))
    THROW 51405, N'Estrutura das colunas simples divergente.', 1;
IF NOT EXISTS (SELECT 1 FROM sys.extended_properties WHERE class=1
    AND major_id=OBJECT_ID(N'app.fleets') AND minor_id=0 AND name=N'Abencoada.FleetScalarColumns')
    EXEC sys.sp_addextendedproperty @name=N'Abencoada.FleetScalarColumns',@value=N'20261208-fleet-scalar-columns',
        @level0type=N'SCHEMA',@level0name=N'app',@level1type=N'TABLE',@level1name=N'fleets';
