-- Keep reference versions monotonic when simulated-meter detail rows change.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'APP_ABENCOADA' THROW 51530,N'Destino diferente de APP_ABENCOADA.',1;
IF @@TRANCOUNT=0 THROW 51531,N'Execute em transação explícita.',1;
IF OBJECT_ID(N'dbo.APPFROSIM',N'U') IS NULL THROW 51532,N'Modelo relacional ausente.',1;
EXEC sys.sp_executesql N'
CREATE OR ALTER TRIGGER dbo.APPFROSIM_REFERENCIA ON dbo.APPFROSIM
AFTER INSERT,UPDATE,DELETE AS
BEGIN
    SET NOCOUNT ON;
    UPDATE f SET reference_version=f.reference_version+1
    FROM app.fleets f
    WHERE f.id IN (SELECT FroId FROM inserted UNION SELECT FroId FROM deleted);
END;';
