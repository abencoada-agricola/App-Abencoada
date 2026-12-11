-- Retire only the empty archive of independently removed app profiles.
SET NOCOUNT ON; SET XACT_ABORT ON;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0
    THROW 51910,N'Execute no APP_ABENCOADA em transação explícita.',1;
IF NOT EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.LegacyPhotosRetired')
    THROW 51911,N'Estrutura anterior não confirmada.',1;
IF EXISTS(SELECT 1 FROM sys.extended_properties WHERE class=0 AND name=N'Abencoada.RemovedUsersRetired')
    THROW 51912,N'Arquivo de usuários removidos já retirado.',1;
IF OBJECT_ID(N'private.USUARIOS_REMOVIDOS',N'U') IS NULL
    THROW 51913,N'Tabela de origem não encontrada.',1;
IF EXISTS(SELECT 1 FROM private.USUARIOS_REMOVIDOS WITH(TABLOCKX,HOLDLOCK))
    THROW 51914,N'Existem perfis históricos; retirada cancelada sem excluir dados.',1;
IF EXISTS(SELECT 1 FROM sys.foreign_keys WHERE parent_object_id=OBJECT_ID(N'private.USUARIOS_REMOVIDOS') OR referenced_object_id=OBJECT_ID(N'private.USUARIOS_REMOVIDOS'))
    THROW 51915,N'Existe vínculo SQL; revisar antes da retirada.',1;
IF EXISTS(SELECT 1 FROM sys.triggers WHERE parent_id=OBJECT_ID(N'private.USUARIOS_REMOVIDOS'))
    THROW 51916,N'Existe trigger na tabela; retirada cancelada.',1;
IF EXISTS(SELECT 1 FROM sys.sql_expression_dependencies d JOIN sys.objects o ON o.object_id=d.referencing_id
    WHERE d.referenced_id=OBJECT_ID(N'private.USUARIOS_REMOVIDOS')
    AND NOT(o.parent_object_id=d.referenced_id AND o.type IN('C','D','F','PK','UQ')))
    THROW 51917,N'Existe dependência SQL; retirada cancelada.',1;
DROP TABLE private.USUARIOS_REMOVIDOS;
EXEC sys.sp_addextendedproperty @name=N'Abencoada.RemovedUsersRetired',@value=N'20261211-retire-removed-users';
