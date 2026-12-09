-- Synthetic integration fixture. Runner MUST roll back the whole transaction.
SET NOCOUNT ON;
SET XACT_ABORT OFF;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0
    THROW 51630,N'Teste exige APP_ABENCOADA e transação com rollback.',1;
DECLARE @fleet nvarchar(320)=N'AUDIT-TEST-'+CONVERT(nvarchar(36),NEWID());
DECLARE @cols nvarchar(max),@values nvarchar(max),@sql nvarchar(max);
SELECT @cols=STRING_AGG(CONVERT(nvarchar(max),QUOTENAME(name)),N',') WITHIN GROUP(ORDER BY column_id),
       @values=STRING_AGG(CONVERT(nvarchar(max),CASE name
           WHEN N'id' THEN N'@fleet' WHEN N'name' THEN N'N''Teste sintético de versão'''
           WHEN N'reference_version' THEN N'CONVERT(bigint,0)' ELSE QUOTENAME(name) END),N',') WITHIN GROUP(ORDER BY column_id)
FROM sys.columns WHERE object_id=OBJECT_ID(N'app.fleets');
SET @sql=N'INSERT app.fleets('+@cols+N') SELECT TOP(1) '+@values+N' FROM app.fleets ORDER BY id;';
EXEC sys.sp_executesql @sql,N'@fleet nvarchar(320)',@fleet;
IF NOT EXISTS(SELECT 1 FROM app.fleets WHERE id=@fleet AND reference_version=0)
    THROW 51631,N'Fixture de frota não criada.',1;
UPDATE app.fleets SET FroRefKm=ISNULL(FroRefKm,0)+1 WHERE id=@fleet AND reference_version=0;
IF NOT EXISTS(SELECT 1 FROM app.fleets WHERE id=@fleet AND reference_version=1)
    THROW 51632,N'Alteração da referência não incrementou versão.',1;
UPDATE app.fleets SET FroRefKm=FroRefKm+1 WHERE id=@fleet AND reference_version=0;
IF @@ROWCOUNT<>0 THROW 51633,N'Versão antiga sobrescreveu referência.',1;
INSERT dbo.APPFROSIM(FroId,IteSeq,SimMed) VALUES(@fleet,1,N'km');
IF NOT EXISTS(SELECT 1 FROM app.fleets WHERE id=@fleet AND reference_version=2)
    THROW 51634,N'Inserção de detalhe não incrementou versão.',1;
UPDATE dbo.APPFROSIM SET SimMed=N'engine' WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.fleets WHERE id=@fleet AND reference_version=3)
    THROW 51639,N'Alteração de detalhe não incrementou versão.',1;
DELETE dbo.APPFROSIM WHERE FroId=@fleet;
DECLARE @after bigint=(SELECT reference_version FROM app.fleets WHERE id=@fleet);
IF @after<>4 THROW 51635,N'Remoção de detalhe não incrementou versão.',1;
DECLARE @id bigint;
INSERT private.reference_corrections(kind,fleet_code,reason,actor_id,actor_name,before_version,after_version,CorAntExiste,CorPosExiste)
VALUES('fleet',@fleet,N'Teste sintético com rollback',NEWID(),N'Teste sintético',0,@after,0,0);
SET @id=SCOPE_IDENTITY();
IF NOT EXISTS(SELECT 1 FROM private.reference_corrections WHERE id=@id AND after_version=@after)
    THROW 51636,N'Auditoria não preservou versão final real.',1;
-- Exercise actual CHECK for +1, no progress, backwards, negative and bigint limit.
UPDATE private.reference_corrections SET before_version=0,after_version=1 WHERE id=@id;
UPDATE private.reference_corrections SET before_version=0,after_version=2 WHERE id=@id;
UPDATE private.reference_corrections SET before_version=9223372036854775806,after_version=9223372036854775807 WHERE id=@id;
DECLARE @cases TABLE(b bigint,a bigint);
INSERT @cases VALUES(1,1),(2,1),(-1,1);
DECLARE @b bigint,@a bigint,@rejected int=0;
DECLARE invalid CURSOR LOCAL FAST_FORWARD FOR SELECT b,a FROM @cases;
OPEN invalid; FETCH NEXT FROM invalid INTO @b,@a;
WHILE @@FETCH_STATUS=0
BEGIN
    BEGIN TRY
        UPDATE private.reference_corrections SET before_version=@b,after_version=@a WHERE id=@id;
        THROW 51637,N'Auditoria aceitou versão inválida.',1;
    END TRY
    BEGIN CATCH
        IF ERROR_NUMBER()<>547 THROW;
        SET @rejected+=1;
    END CATCH;
    FETCH NEXT FROM invalid INTO @b,@a;
END;
CLOSE invalid; DEALLOCATE invalid;
IF @rejected<>3 THROW 51638,N'Casos negativos incompletos.',1;
SELECT N'passed' result,4 actual_version,3 invalid_versions_rejected,
       N'rollback required' persistence;
