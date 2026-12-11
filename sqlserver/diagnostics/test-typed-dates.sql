-- Synthetic fixtures. The runner rolls back the entire transaction.
SET NOCOUNT ON; SET XACT_ABORT OFF;
IF DB_NAME()<>N'APP_ABENCOADA' OR @@TRANCOUNT=0 THROW 51720,N'Teste exige banco e transação esperados.',1;
DECLARE @alias nvarchar(320)=N'TESTE-NOMES-'+CONVERT(nvarchar(36),NEWID()),@fleet int;
DECLARE @local nvarchar(320)=N'9'+CONVERT(nvarchar(30),ABS(CONVERT(bigint,CHECKSUM(NEWID()))));
DECLARE @user uniqueidentifier=(SELECT TOP(1) UsuId FROM app_auth.USUARIOS ORDER BY UsuId);
DECLARE @refuel uniqueidentifier=NEWID(),@transfer uniqueidentifier=NEWID(),@occurrence uniqueidentifier=NEWID(),@check uniqueidentifier=NEWID(),@command uniqueidentifier=NEWID();
DECLARE @question nvarchar(320)=CONVERT(nvarchar(36),NEWID());
INSERT [app].[FROTAS]([FroCodApp],[FroNome],[FroTipo],[FroAtivo],[FroModeloDescricao],[FroTanqueLitros],[FroTeste],[FroVersaoReferencia],[FroMedExiste],[FroMedKm],[FroMedMot],[FroMedEle],[FroRefExiste],[FroRefKm],[FroRefMot],[FroRefEle],[FroRefOri],[FroRefDat],[FroTanExiste],[FroTanMan],[FroTanLit],[FroTanDat]) SELECT TOP(1) @alias,N'Teste sintético da migração',s.[FroTipo],s.[FroAtivo],s.[FroModeloDescricao],s.[FroTanqueLitros],1,0,s.[FroMedExiste],s.[FroMedKm],s.[FroMedMot],s.[FroMedEle],s.[FroRefExiste],s.[FroRefKm],s.[FroRefMot],s.[FroRefEle],s.[FroRefOri],s.[FroRefDat],s.[FroTanExiste],s.[FroTanMan],s.[FroTanLit],s.[FroTanDat] FROM [app].[FROTAS] s;
SET @fleet=(SELECT FroId FROM app.FROTAS WHERE FroCodApp=@alias);
IF @fleet IS NULL THROW 51721,N'Inserção de frota por IDENTITY/trigger falhou.',1;
UPDATE app.FROTAS SET FroRefKm=ISNULL(FroRefKm,0)+1 WHERE FroId=@fleet AND [FroVersaoReferencia]=0;
UPDATE app.FROTAS SET FroRefKm=FroRefKm+1 WHERE FroId=@fleet AND [FroVersaoReferencia]=0;
IF @@ROWCOUNT<>0 THROW 51722,N'Versão antiga sobrescreveu a frota.',1;
IF NOT EXISTS(SELECT 1 FROM app.FROTAS WHERE FroId=@fleet AND [FroVersaoReferencia]=1) THROW 51723,N'Versões dos detalhes não preservadas.',1;
UPDATE app.FROTAS SET [FroTanqueLitros]=999.125 WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.FROTAS WHERE FroId=@fleet AND FroTanMan=1 AND FroTanLit=999.125) THROW 51724,N'Metadados de tanque não atualizados.',1;
INSERT [app].[LOCAIS_MATERIAIS]([LomLocalCodigoApp],[LomMaterialCodigoApp],[LomNome],[LomMaterialDescricao],[LomRegistradoraLeitura],[LomAtualizadoEm],[LomRegistradoraConferida],[LomTeste],[LomMedidorSimulado],[LomVersaoReferencia]) SELECT TOP(1) @local,s.[LomMaterialCodigoApp],s.[LomNome],s.[LomMaterialDescricao],100,s.[LomAtualizadoEm],100,1,s.[LomMedidorSimulado],0 FROM [app].[LOCAIS_MATERIAIS] s;
UPDATE app.LOCAIS_MATERIAIS SET [LomRegistradoraLeitura]=101.125 WHERE [LomLocalCodigoApp]=@local;
IF NOT EXISTS(SELECT 1 FROM app.LOCAIS_MATERIAIS WHERE [LomLocalCodigoApp]=@local AND [LomRegistradoraConferida]=101.125 AND [LomVersaoReferencia]=1) THROW 51725,N'Trigger da registradora falhou.',1;
DECLARE @material nvarchar(320)=(SELECT TOP(1) [LomMaterialCodigoApp] FROM app.LOCAIS_MATERIAIS WHERE [LomLocalCodigoApp]=@local);
INSERT [app].[ABASTECIMENTOS]([AbaId],[FroId],[AbaData],[AbaOperadorNome],[UsuId],[AbaHorimetroMotor],[AbaHorimetroElevador],[AbaQuilometragem],[AbaLitros],[AbaAssinaturaLegada],[AbaObservacoes],[AbaCapturadoEm],[AbaRecebidoEm],[AbaOrigemAssinaturaLegada],[AbaModoCapturaLegado],[AbaAbastecimentoAnteriorId],[AbaLocalCodigoApp],[AbaMaterialCodigoApp],[AbaRegistradoraInicial],[AbaRegistradoraFinal],[AbaTanqueLitrosNaCaptura],[AbaExcessoTanqueConfirmado],[AbaTeste],[AbaRemovidoEm],[AbaRemovidoPorId],[AbaRemovidoPorNome],[AbaMotivoRemocao],[AbaModoAbastecimento],[AbaFrenteTrabalhoDescricao],[AbaMedExiste],[AbaMedKm],[AbaMedMot],[AbaMedEle],[AbaAntExiste],[AbaAntKm],[AbaAntMot],[AbaAntEle],[AbaAntDat]) SELECT TOP(1) @refuel,@fleet,CONVERT(date,GETDATE()),N'Teste sintético',@user,1000.5,100.25,100.75,12.375,NULL,s.[AbaObservacoes],s.[AbaCapturadoEm],s.[AbaRecebidoEm],NULL,NULL,NULL,@local,@material,NULL,NULL,s.[AbaTanqueLitrosNaCaptura],s.[AbaExcessoTanqueConfirmado],s.[AbaTeste],NULL,NULL,NULL,NULL,'manual',s.[AbaFrenteTrabalhoDescricao],s.[AbaMedExiste],s.[AbaMedKm],s.[AbaMedMot],s.[AbaMedEle],s.[AbaAntExiste],s.[AbaAntKm],s.[AbaAntMot],s.[AbaAntEle],s.[AbaAntDat] FROM [app].[ABASTECIMENTOS] s;
DECLARE @defaultRefuel uniqueidentifier=NEWID();
INSERT [app].[ABASTECIMENTOS]([AbaId],[FroId],[AbaData],[AbaOperadorNome],[UsuId],[AbaHorimetroMotor],[AbaHorimetroElevador],[AbaQuilometragem],[AbaLitros],[AbaAssinaturaLegada],[AbaObservacoes],[AbaCapturadoEm],[AbaRecebidoEm],[AbaOrigemAssinaturaLegada],[AbaAbastecimentoAnteriorId],[AbaLocalCodigoApp],[AbaMaterialCodigoApp],[AbaRegistradoraInicial],[AbaRegistradoraFinal],[AbaTanqueLitrosNaCaptura],[AbaExcessoTanqueConfirmado],[AbaTeste],[AbaRemovidoEm],[AbaRemovidoPorId],[AbaRemovidoPorNome],[AbaMotivoRemocao],[AbaModoAbastecimento],[AbaFrenteTrabalhoDescricao],[AbaMedExiste],[AbaMedKm],[AbaMedMot],[AbaMedEle],[AbaAntExiste],[AbaAntKm],[AbaAntMot],[AbaAntEle],[AbaAntDat]) SELECT TOP(1) @defaultRefuel,@fleet,CONVERT(date,GETDATE()),N'Teste sintético',@user,1000.5,100.25,100.75,12.375,NULL,s.[AbaObservacoes],s.[AbaCapturadoEm],s.[AbaRecebidoEm],NULL,NULL,@local,@material,NULL,NULL,s.[AbaTanqueLitrosNaCaptura],s.[AbaExcessoTanqueConfirmado],s.[AbaTeste],NULL,NULL,NULL,NULL,'manual',s.[AbaFrenteTrabalhoDescricao],s.[AbaMedExiste],s.[AbaMedKm],s.[AbaMedMot],s.[AbaMedEle],s.[AbaAntExiste],s.[AbaAntKm],s.[AbaAntMot],s.[AbaAntEle],s.[AbaAntDat] FROM [app].[ABASTECIMENTOS] s;
IF NOT EXISTS(SELECT 1 FROM app.ABASTECIMENTOS WHERE AbaId=@defaultRefuel AND AbaModoCapturaLegado='quick') THROW 51944,N'Default de compatibilidade inválido.',1;

IF NOT EXISTS(SELECT 1 FROM app.ABASTECIMENTOS WHERE AbaId=@refuel AND [AbaTeste]=1 AND [AbaLitros]=12.375) THROW 51726,N'Abastecimento/precisão/contexto de teste falhou.',1;
INSERT [app].[MOVIMENTOS]([MovId],[UsuId],[MovOperadorNome],[MovTipo],[MovLocalCodigoApp],[MovMaterialCodigoApp],[MovDestinoCodigoApp],[MovObservacoes],[MovCapturadoEm],[MovRecebidoEm],[MovRegistradoraInicial],[MovRegistradoraFinal],[MovLitrosTransferidos],[MovTemFoto],[MovTeste],[MovRemovidoEm],[MovRemovidoPorId],[MovRemovidoPorNome],[MovMotivoRemocao],[FroId]) SELECT TOP(1) @transfer,@user,N'Teste sintético','transfer',@local,@material,@local,N'Teste sintético com rollback',s.[MovCapturadoEm],s.[MovRecebidoEm],100.125,110.375,10.25,0,s.[MovTeste],NULL,NULL,NULL,NULL,@fleet FROM [app].[MOVIMENTOS] s;
INSERT [app].[MOVIMENTOS]([MovId],[UsuId],[MovOperadorNome],[MovTipo],[MovLocalCodigoApp],[MovMaterialCodigoApp],[MovDestinoCodigoApp],[MovObservacoes],[MovCapturadoEm],[MovRecebidoEm],[MovRegistradoraInicial],[MovRegistradoraFinal],[MovLitrosTransferidos],[MovTemFoto],[MovTeste],[MovRemovidoEm],[MovRemovidoPorId],[MovRemovidoPorNome],[MovMotivoRemocao],[FroId]) SELECT TOP(1) @occurrence,@user,N'Teste sintético','occurrence',NULL,NULL,NULL,N'Teste sintético com rollback',s.[MovCapturadoEm],s.[MovRecebidoEm],NULL,NULL,NULL,0,s.[MovTeste],NULL,NULL,NULL,NULL,@fleet FROM [app].[MOVIMENTOS] s;
IF NOT EXISTS(SELECT 1 FROM app.MOVIMENTOS WHERE MovId=@transfer AND [MovTeste]=1 AND [MovLitrosTransferidos]=10.25) THROW 51727,N'Transferência/contexto de teste falhou.',1;
INSERT [app].[CHECKLIST_MODELOS]([FroId],[CmoVersao],[CmoCriadoEm],[CmoCriadorId],[CmoPerguntasInformadas]) SELECT TOP(1) @fleet,1,s.[CmoCriadoEm],@user,1 FROM [app].[CHECKLIST_MODELOS] s;
INSERT app.CHECKLIST_PERGUNTAS(FroId,CmoVersao,CpeOrdem,CpePerguntaId,CpeTexto) VALUES(@fleet,1,1,@question,N'Pergunta sintética');
INSERT [app].[CHECKLISTS]([ChkId],[FroId],[CmoVersao],[UsuId],[ChkOperadorNome],[ChkCapturadoEm],[ChkRecebidoEm],[ChkClassificacao],[ChkRespostasInformadas],[ChkProvidenciasInformadas]) SELECT TOP(1) @check,@fleet,1,@user,N'Teste sintético',s.[ChkCapturadoEm],s.[ChkRecebidoEm],N'PERFEITO',1,1 FROM [app].[CHECKLISTS] s;
INSERT app.CHECKLIST_RESPOSTAS(ChkId,CreOrdem,CreRespostaIdLegado,CrePerguntaId,CrePerguntaTexto,CreSituacao) VALUES(@check,1,NULL,@question,N'Pergunta sintética',N'OK');
INSERT app.CHECKLIST_PROVIDENCIAS(ChkId,CprPerguntaChave,CprObservacoes,CprResponsavelNome,CprResponsavelId,CprResolvidoEm) VALUES(@check,@question,N'Teste',N'Teste',@user,SYSDATETIMEOFFSET());
INSERT [private].[ENVIOS_RECIBOS]([UsuId],[EnvComandoId],[EnvOperacaoId],[EnvTipo],[EnvNormalizacaoVersao],[EnvComandoDigest],[EnvRecebidoEm],[EnvAvisosInformados]) SELECT TOP(1) @user,@command,@refuel,'refuel',1,HASHBYTES('SHA2_256',N'Teste sintético'),s.[EnvRecebidoEm],1 FROM [private].[ENVIOS_RECIBOS] s;
INSERT private.ENVIOS_AVISOS(UsuId,EnvComandoId,EavOrdem,EavCodigo) VALUES(@user,@command,1,N'TANK_CAPACITY_EXCEEDED');
DECLARE @duplicateRejected bit=0;
BEGIN TRY
INSERT [private].[ENVIOS_RECIBOS]([UsuId],[EnvComandoId],[EnvOperacaoId],[EnvTipo],[EnvNormalizacaoVersao],[EnvComandoDigest],[EnvRecebidoEm],[EnvAvisosInformados]) SELECT TOP(1) @user,@command,@refuel,'refuel',1,HASHBYTES('SHA2_256',N'Teste sintético'),s.[EnvRecebidoEm],1 FROM [private].[ENVIOS_RECIBOS] s;
END TRY BEGIN CATCH IF ERROR_NUMBER() NOT IN(2601,2627) THROW; SET @duplicateRejected=1; END CATCH;
IF @duplicateRejected=0 THROW 51728,N'Recibo duplicado aceito.',1;
INSERT private.MEDIDORES_CORRECOES([CorTipo],[FroId],[CorMotivo],[CorAutorId],[CorAutorNome],[CorVersaoAnterior],[CorVersaoPosterior],[CorAntExiste],[CorPosExiste]) VALUES('fleet',@fleet,N'Teste com rollback',@user,N'Teste',0,4,0,0);
DECLARE @audit bigint=SCOPE_IDENTITY(),@rejected int=0;
BEGIN TRY UPDATE private.MEDIDORES_CORRECOES SET [CorVersaoPosterior]=0 WHERE CorId=@audit; END TRY BEGIN CATCH IF ERROR_NUMBER()<>547 THROW; SET @rejected+=1; END CATCH;
BEGIN TRY
 IF OBJECT_ID(N'private.OCORRENCIAS_FOTOS_LEGADO',N'U') IS NULL SET @rejected+=1;
 ELSE EXEC sys.sp_executesql N'INSERT private.OCORRENCIAS_FOTOS_LEGADO(MovId,ArqConteudoLegado) VALUES(@id,N''Teste bloqueado'')',N'@id uniqueidentifier',@occurrence;
END TRY BEGIN CATCH IF ERROR_NUMBER()<>547 THROW; SET @rejected+=1; END CATCH;
IF @rejected<>2 THROW 51729,N'Proteções de auditoria/foto legada falharam.',1;
IF NOT EXISTS(SELECT 1 FROM app.CHECKLIST_RESPOSTAS r JOIN app.CHECKLISTS c ON c.ChkId=r.ChkId WHERE c.ChkId=@check AND c.FroId=@fleet) THROW 51730,N'Checklist/detalhes sem vínculo.',1;
SELECT N'passed' result,4 operation_types,4 reference_version,1 duplicate_receipt_rejected,1 legacy_photo_rejected,N'rollback required' persistence;

-- Round trip, offsets and seven fractional digits must survive persistence.
DECLARE @stamp datetimeoffset(7)=CONVERT(datetimeoffset(7),'2026-12-11T23:59:59.1234567-03:00',127);
IF CONVERT(datetimeoffset(7),CONVERT(nvarchar(48),@stamp,127),127)<>@stamp OR DATEPART(TZOFFSET,@stamp)<>-180 OR DATEPART(NANOSECOND,@stamp)<>123456700 THROW 51955,N'Data/fuso/precisão não preservados.',1;
DECLARE @v bigint=(SELECT FroVersaoReferencia FROM app.FROTAS WHERE FroId=@fleet);
UPDATE app.FROTAS SET FroRefDat=@stamp WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.FROTAS WHERE FroId=@fleet AND FroRefDat=@stamp AND DATEPART(TZOFFSET,FroRefDat)=-180 AND FroVersaoReferencia=@v+1) THROW 51956,N'Trigger de data inválida.',1;
UPDATE app.FROTAS SET FroRefDat=SWITCHOFFSET(FroRefDat,'+00:00') WHERE FroId=@fleet;
IF NOT EXISTS(SELECT 1 FROM app.FROTAS WHERE FroId=@fleet AND DATEPART(TZOFFSET,FroRefDat)=0 AND FroVersaoReferencia=@v+2) THROW 51957,N'Mudança de fuso deve avançar versão.',1;
