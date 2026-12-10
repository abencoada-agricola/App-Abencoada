-- Boundary fixtures, rolled back by the runner. Never persists test material.
SET NOCOUNT ON; SET XACT_ABORT OFF;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0 THROW 51820,N'Teste exige transação com rollback no banco correto.',1;
DECLARE @emoji nvarchar(2)=NCHAR(0xD83D)+NCHAR(0xDE9C);
DECLARE @material nvarchar(30)=N'98'+CONVERT(nvarchar(28),ABS(CONVERT(bigint,CHECKSUM(NEWID()))));
DECLARE @local nvarchar(30)=N'97'+CONVERT(nvarchar(28),ABS(CONVERT(bigint,CHECKSUM(NEWID()))));
INSERT app.MATERIAIS(MatMaterialCodigoApp,MatMaterialDescricao) VALUES(@material,REPLICATE(@emoji,70));
IF NOT EXISTS(SELECT 1 FROM app.MATERIAIS WHERE MatMaterialCodigoApp=@material AND private.text_length(MatMaterialDescricao)=70 AND DATALENGTH(MatMaterialDescricao)=280) THROW 51821,N'Unicode de material não preservado.',1;
INSERT app.LOCAIS_MATERIAIS(LomLocalCodigoApp,LomMaterialCodigoApp,LomNome,LomMaterialDescricao,LomRegistradoraLeitura,LomAtualizadoEm,LomRegistradoraConferida,LomTeste,LomMedidorSimulado,LomVersaoReferencia)
VALUES(@local,@material,REPLICATE(@emoji,40),REPLICATE(@emoji,70),100,SYSDATETIMEOFFSET(),100,1,0,0);
IF NOT EXISTS(SELECT 1 FROM app.LOCAIS_MATERIAIS WHERE LomLocalCodigoApp=@local AND private.text_length(LomNome)=40) THROW 51822,N'Unicode do local não preservado.',1;
DECLARE @rejected int=0;
BEGIN TRY UPDATE app.MATERIAIS SET MatMaterialDescricao=REPLICATE(N'x',71) WHERE MatMaterialCodigoApp=@material; END TRY BEGIN CATCH IF ERROR_NUMBER()<>547 THROW; SET @rejected+=1; END CATCH;
-- Test tables without AFTER triggers for committable CHECK rejection paths.
DECLARE @fleet int=(SELECT MAX(FroId) FROM app.FROTAS WHERE FroCodApp LIKE N'TESTE-NOMES-%');
UPDATE app.MOVIMENTOS SET MovObservacoes=REPLICATE(@emoji,2000) WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.MOVIMENTOS WHERE FroId=@fleet AND private.text_length(MovObservacoes)=2000 AND DATALENGTH(MovObservacoes)=8000) THROW 51823,N'Observação válida Unicode foi reduzida.',1;
UPDATE p SET CprObservacoes=REPLICATE(@emoji,1000) FROM app.CHECKLIST_PROVIDENCIAS p JOIN app.CHECKLISTS c ON c.ChkId=p.ChkId WHERE c.FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.CHECKLIST_PROVIDENCIAS p JOIN app.CHECKLISTS c ON c.ChkId=p.ChkId WHERE c.FroId=@fleet AND private.text_length(p.CprObservacoes)=1000) THROW 51824,N'Providência Unicode foi reduzida.',1;
UPDATE app.ABASTECIMENTOS SET AbaLitros=1000000000.00000000 WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.ABASTECIMENTOS WHERE FroId=@fleet AND AbaLitros=1000000000.00000000) THROW 51825,N'Limite numérico deixou de caber.',1;
UPDATE app.ABASTECIMENTOS SET AbaLitros=0.12345678 WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.ABASTECIMENTOS WHERE FroId=@fleet AND AbaLitros=0.12345678) THROW 51826,N'Oito casas decimais não preservadas.',1;
DECLARE @catalogo nvarchar(30)=N'000'+CONVERT(nvarchar(27),ABS(CONVERT(bigint,CHECKSUM(NEWID()))));
INSERT app.MATERIAIS(MatMaterialCodigoApp,MatMaterialDescricao) VALUES(@catalogo,N'PEÇAS E MATERIAIS GERAIS');
IF NOT EXISTS(SELECT 1 FROM app.MATERIAIS WHERE MatMaterialCodigoApp=@catalogo AND LEFT(MatMaterialCodigoApp,3)=N'000' AND DATALENGTH(MatMaterialCodigoApp)=DATALENGTH(@catalogo)) THROW 51827,N'Código perdeu zeros à esquerda.',1;
IF @rejected<>1 THROW 51828,N'Limite acima de 70 não foi rejeitado.',1;
SELECT N'passed' result,4 operation_types,70 material_unicode_characters,40 local_unicode_characters,2000 occurrence_unicode_characters,1000 resolution_unicode_characters,8 decimal_places,N'rollback required' persistence;
