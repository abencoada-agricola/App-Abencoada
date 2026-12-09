-- One logical correction may execute several reference-changing statements.
-- Record the actual final version, never a fabricated before_version + 1.
SET NOCOUNT ON;
SET XACT_ABORT ON;
IF DB_NAME()<>N'APP_ABENCOADA' THROW 51620,N'Destino diferente de APP_ABENCOADA.',1;
IF @@TRANCOUNT=0 THROW 51621,N'Execute em transação explícita.',1;
IF OBJECT_ID(N'private.reference_corrections',N'U') IS NULL
    THROW 51622,N'Auditoria relacional ausente.',1;
IF NOT EXISTS(SELECT 1 FROM sys.check_constraints
    WHERE parent_object_id=OBJECT_ID(N'private.reference_corrections')
    AND name=N'reference_corrections_version_check')
    THROW 51623,N'Restrição de versão ausente; revisar estrutura.',1;
ALTER TABLE private.reference_corrections DROP CONSTRAINT reference_corrections_version_check;
ALTER TABLE private.reference_corrections WITH CHECK
ADD CONSTRAINT reference_corrections_version_check
CHECK (before_version>=0 AND after_version>before_version);
ALTER TABLE private.reference_corrections CHECK CONSTRAINT reference_corrections_version_check;
