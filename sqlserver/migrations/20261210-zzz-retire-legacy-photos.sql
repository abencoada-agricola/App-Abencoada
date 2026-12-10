-- Retire only the empty, blocked legacy table. Images belong exclusively in S3.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0
    THROW 51900,N'Execute no APP_ABENCOADA em transação explícita.',1;
IF NOT EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.FieldSizes')
    THROW 51901,N'Revisão de tamanhos ainda não aplicada.',1;
IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.LegacyPhotosRetired')
    THROW 51902,N'Tabela legada já retirada.',1;
IF OBJECT_ID(N'private.OCORRENCIAS_FOTOS_LEGADO',N'U') IS NULL
    THROW 51903,N'Estrutura legada não encontrada para conferência.',1;
IF EXISTS(SELECT 1 FROM private.OCORRENCIAS_FOTOS_LEGADO WITH(TABLOCKX,HOLDLOCK))
    THROW 51904,N'A tabela contém dados; retirada cancelada.',1;
IF EXISTS(SELECT 1 FROM sys.foreign_keys WHERE referenced_object_id=OBJECT_ID(N'private.OCORRENCIAS_FOTOS_LEGADO'))
    THROW 51905,N'Existem tabelas dependentes; revisar antes de retirar.',1;
IF EXISTS(SELECT 1 FROM sys.sql_expression_dependencies d JOIN sys.objects o ON o.object_id=d.referencing_id
    WHERE d.referenced_id=OBJECT_ID(N'private.OCORRENCIAS_FOTOS_LEGADO')
      AND NOT(o.parent_object_id=d.referenced_id AND o.type IN('C','D','F','PK','UQ')))
    THROW 51906,N'Existe rotina SQL dependente; revisar antes de retirar.',1;
DROP TABLE private.OCORRENCIAS_FOTOS_LEGADO;
EXEC sys.sp_addextendedproperty @name=N'Abencoada.LegacyPhotosRetired',@value=N'20261210-retire-legacy-photos';
