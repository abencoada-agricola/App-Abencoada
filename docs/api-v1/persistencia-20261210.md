**Atualização de CHECKs em 11/12/2026:** removidas sete regras duplicadas, preservando uma de cada par. Estado atual: **21 tabelas, 233 campos, 44 CHECKs, 12 FKs, 30 índices e quatro triggers**. Dados e validações preservados. [Pares e orientação para a API](checks-duplicadas-20261211.md). As contagens de 51 CHECKs abaixo são históricas.

**Atualização de medidores e datas em 11/12/2026:** 21 tabelas, 233 campos, 12 FKs, 51 CHECKs, 30 índices e quatro triggers. Retirada a tabela de medidores simulados e consolidadas seis cópias textuais de datas em seus campos datetimeoffset(7), sem alterar os valores mantidos. Backup e arquivo local preservam o conteúdo retirado. A API hospedada precisa aplicar o [mapeamento e as regras de datas](medidores-datas-20261211.md). Os estados de 22 tabelas/243 ou 250 campos abaixo são históricos.

**Limpeza aplicada em 11/12/2026:** 22 tabelas e 243 colunas, 13 FKs, 51 CHECKs, 31 índices e cinco triggers. Retirados quatro campos de referência/pesquisa do tanque e três campos legados vazios. Backup COPY_ONLY/CHECKSUM verificado e dados mantidos conferidos por SHA-256. Testes das quatro operações, medidores, versões, recibos e limites passaram com rollback antes e depois. Consulte a [limpeza e adaptação da API](limpeza-campos-20261211.md). GMAIS não foi acessado; a API hospedada ainda precisa aplicar o mapeamento.

> **Histórico anterior à limpeza de sete campos:** private.USUARIOS_REMOVIDOS foi retirada vazia, após backup verificado e testes com rollback. Estado atual: **22 tabelas e 250 colunas**, 13 FKs, 53 CHECKs, 31 índices e cinco triggers. Foram preservados os dados das 22 tabelas por SHA-256. As ações de remover/restaurar usuário e a consulta de removidos foram desativadas no cliente API v1; o provedor deve retirar os usos equivalentes na API hospedada. Não houve acesso ou alteração no GMAIS. A integração ERP continua pendente. Os trechos anteriores abaixo são históricos quando citam a tabela retirada.

> **Modelo conjunto dos bancos:** GMAIS é a origem dos cadastros oficiais; o APP_ABENCOADA é complementar. Consulte a [revisão de responsabilidades e simplificações](modelo-conjunto-gmais-20261210.md). Integração ainda não implementada. Nesta revisão não houve acesso ou importação do GMAIS, alteração física de tabelas nem exclusão de dados.

# Persistência atual do APP_ABENCOADA para adaptação da API

Migração `20261210-gmais-naming-storage` aplicada em 10/12/2026. Este documento e os mapas associados prevalecem sobre os nomes dos manuais, PDFs, Word e snapshots de 08/12 e 09/12. O contrato HTTP existente deve ser preservado quando possível; o código da API hospedada não foi alterado neste repositório.

## Estrutura aplicada

- 23 tabelas e 268 colunas após os ajustes de tamanhos e retirada da tabela vazia de fotos. A chave interna da frota é numérica e seu código público foi preservado.
- 23 PKs, 13 FKs validadas, 53 CHECKs validados, 32 índices e cinco triggers habilitadas.
- Um dos dois índices idênticos dos checklists foi consolidado. Foi acrescentada a unicidade do código textual da frota e, posteriormente, retirada a tabela legada vazia de fotos.
- Sem cópias operacionais das tabelas antigas, sem transferência de dados do ERP e sem acesso ao GMAIS durante a migração.

O [CSV completo](mapeamento-persistencia-20261210.csv) e o [mapa JSON de documentação](mapeamento-persistencia-20261210.json) contêm as 268 colunas atuais, tipos, nulabilidade, identidade, PKs/FKs, defaults, finalidade e tratamento da API. O JSON é somente arquivo de documentação; não recria armazenamento JSON no SQL.

| Tabela anterior | Tabela atual | Finalidade |
| --- | --- | --- |
| app.fleets | app.FROTAS | Cadastro, medidores, capacidade e referências |
| app.diesel_materials | app.MATERIAIS | Catálogo de materiais |
| app.diesel_locations | app.LOCAIS_MATERIAIS | Referência de registradora por local/material |
| app.records | app.ABASTECIMENTOS | Abastecimentos e seus estados históricos |
| app.diesel_operations | app.MOVIMENTOS | Transferências e ocorrências |
| app.diesel_checklist_templates | app.CHECKLIST_MODELOS | Versões de questionários por frota |
| app.diesel_checklists | app.CHECKLISTS | Checklists respondidos |
| dbo.APPCHKPER | app.CHECKLIST_PERGUNTAS | Perguntas e ordem por versão |
| dbo.APPCHKRES | app.CHECKLIST_RESPOSTAS | Respostas e texto histórico |
| dbo.APPCHKACO | app.CHECKLIST_PROVIDENCIAS | Providências e responsáveis |
| dbo.APPFROSIM | app.FROTAS_MEDIDORES_SIMULADOS | Detalhes de simulação de medidores |
| app.members | app.USUARIOS_PERFIS | Login operacional, perfil e permissões |
| app.settings | app.CONFIGURACOES | Regras tipadas |
| app_auth.users | app_auth.USUARIOS | UUID, e-mail e hash de senha |
| app_auth.sessions | app_auth.SESSOES | Hash e validade das sessões |
| private.diesel_devices | private.DISPOSITIVOS | Credenciais de envio por dispositivo |
| private.login_attempts | private.TENTATIVAS_LOGIN | Contadores e janela de tentativas |
| private.submissions | private.ENVIOS_RECIBOS | Idempotência e confirmação |
| dbo.APPENVAVI | private.ENVIOS_AVISOS | Avisos associados aos recibos |
| private.record_control_audit | private.REGISTROS_AUDITORIA | Remoção e restauração de registros |
| private.reference_corrections | private.MEDIDORES_CORRECOES | Auditoria de correções de medidores |
| private.removed_members | private.USUARIOS_REMOVIDOS | Estado necessário à restauração de perfis |
| private.user_access_audit | private.USUARIOS_ACESSOS_AUDITORIA | Alterações de acesso e permissões |

## Identidade da frota e contrato HTTP

`app.FROTAS.FroId` é int IDENTITY e a nova PK interna. `FroCodApp` preserva exatamente o antigo `app.fleets.id`, em texto, com UNIQUE. O valor da identidade interna não deve ser confundido com código ERP nem enviado no lugar do código que os celulares já conhecem.

A API recebe e devolve `fleet_code`/`code` como string. Resolve esse valor por FroCodApp e utiliza FroId nas relações SQL. Todas as referências físicas e lógicas de frota existentes foram convertidas pelo mesmo mapa. Não usar CAST(fleet_code AS int), não renumerar QR Codes e não modificar comandos offline já congelados.

```sql
SELECT FroId, FroCodApp AS code, FroNome AS name,
       FroTipo AS type, FroAtivo AS active,
       FroVersaoReferencia AS version
FROM app.FROTAS
WHERE FroCodApp = @fleet_code;
```

FroNome usa nvarchar(50), FroTipo usa varchar(15) e FroAtivo continua bit. FroCodApp permanece imutável pela trigger. Para inserir uma frota, fornecer FroCodApp e os demais campos obrigatórios, sem preencher FroId. Consultar o resultado final por FroCodApp; a tabela usa INSTEAD OF e o ORM precisa respeitar as restrições de OUTPUT/returning.

Modelo continua uma descrição preservada em FroModeloDescricao, limitada a 120 caracteres. Não foi inventada correspondência com ModCod. Empresa/filial, códigos oficiais e integração ERP continuam pendentes de mapeamento autorizado.

## Login, perfil e sessões

As contas, hashes, sessões e permissões foram preservados. A relação de conta/perfil continua por e-mail; nenhuma senha foi redefinida e o UUID do usuário não mudou.

Consulta parametrizada interna de referência:

```sql
SELECT u.UsuId, u.UsuEmail, u.UsuSenhaHash,
       u.UsuTrocaSenhaObrigatoria, u.UsuSenhaTemporariaExpiraEm,
       p.PrfLogin, p.PrfNome, p.PrfPerfil,
       p.PrfPermiteAbastecimento, p.PrfPermiteTransferencia,
       p.PrfPermiteChecklist, p.PrfPermiteOcorrencia
FROM app_auth.USUARIOS AS u
JOIN app.USUARIOS_PERFIS AS p ON p.PrfEmail = u.UsuEmail
WHERE p.PrfLogin = @username;
```

UsuSenhaHash fica no servidor. Manter o algoritmo atual, limites de tentativas, sessão, expiração, troca obrigatória e autorização de cada função. A identidade do autor vem da sessão validada, não do payload. Homologar login e bootstrap conjuntamente.

## Escrita e leitura das quatro operações

Abastecimento usa app.ABASTECIMENTOS e FroId interno. Campo HTTP `readings.km` corresponde a AbaQuilometragem; `readings.engine`, a AbaHorimetroMotor; `readings.elevator`, a AbaHorimetroElevador; `liters`, a AbaLitros. As seis leituras/quantidades limitadas de abastecimento usam decimal(18,8), mantendo a faixa e oito casas sem arredondamento. Outros campos mantêm seus tipos conforme o mapa.

Transferência e ocorrência usam app.MOVIMENTOS e MovTipo com os valores do contrato. Leituras da transferência ficam em MovRegistradoraInicial, MovRegistradoraFinal e MovLitrosTransferidos. A ocorrência preserva texto e vínculos opcionais; não gravar conteúdo da foto no SQL.

Checklist usa app.CHECKLISTS, vinculado à frota e à versão original do modelo. Perguntas, respostas e providências continuam separadas e ordenadas, com IDs e textos históricos preservados. Não trocar questionários antigos pelo cadastro atual ao ler um checklist.

Os campos legados de captura, assinatura e estado anterior foram mantidos e renomeados. Consultar o mapa: modo full/quick não equivale a manual/recorder; campos de início/fim legados não equivalem automaticamente às leituras da registradora. Preencher indicadores obrigatórios de presença de objeto/coleção e respeitar a diferença entre ausente, NULL, zero e lista vazia.

## Recibos e reenvio offline

Em private.ENVIOS_RECIBOS, a PK continua representando usuário/comando: UsuId e EnvComandoId. EnvOperacaoId é o identificador da operação aceita; sua tabela depende de EnvTipo. Não substituí-lo por FroId nem pelo código de frota.

Manter EnvNormalizacaoVersao e EnvComandoDigest dos comandos existentes. Recebimento, operação, detalhes e avisos precisam da mesma fronteira de confirmação SQL. O reenvio do mesmo comando não cria outra operação; a consulta do recibo deve continuar restrita ao autor. Não recalcular digests antigos nem limpar filas/rascunhos/recibos dos aparelhos.

## Medidores, versões e triggers

A regra corrigida de auditoria foi preservada: CorVersaoAnterior >= 0 e CorVersaoPosterior > CorVersaoAnterior. A API deve bloquear e conferir a versão esperada, executar as alterações e ler a versão final real depois das triggers. Gravar referência e auditoria na mesma transação; não calcular a versão final somando 1.

Triggers atuais:

- app.TRG_FROTAS_REFERENCIAS: normalização dos medidores, capacidade, imutabilidade do código e controle de referência.
- app.TRG_FROTAS_SIMULADOS_REFERENCIA: avança a versão ao alterar detalhes simulados.
- app.TRG_LOCAIS_MATERIAIS_REFERENCIA: mantém leitura conferida e versão por local/material.
- app.TRG_ABASTECIMENTOS_TESTE: mantém contexto de teste e restrição entre frota/local.
- app.TRG_MOVIMENTOS_TESTE: mantém contexto e separação de transferências reais/de teste.

PKs, FKs, CHECKs, defaults e índices receberam nomes da estrutura atual. Não programar a API para depender dos nomes antigos dos objetos de erro. Não desabilitar regras para contornar uma gravação rejeitada.

## S3 e foto legada

private.OCORRENCIAS_FOTOS_LEGADO foi retirada após confirmação de que estava vazia e sem dependências externas impeditivas. Não existe tabela substituta de fotos ou metadados SQL nesta etapa. O campo MovTemFoto dos movimentos foi preservado e deve permanecer coerente com o fluxo de arquivos que a API implementar.

O bucket, envio, confirmação e autorização de acesso S3 continuam pendentes na API. Não recriar tabela de fotos nem persistir base64 no SQL. Não foram migradas imagens para o S3 nesta etapa, nem incluídas fotos de frotas.

## Validação e recuperação

Foi criado backup SQL COPY_ONLY/CHECKSUM sem compressão, com RESTORE VERIFYONLY aprovado antes da troca. Não equivale a um ensaio completo de restauração. A migração foi simulada com rollback e aplicada em transação. Projeções lógicas dos nomes e códigos anteriores conferiram por SHA-256 para todas as linhas das 24 tabelas; os segredos não foram exportados para documentação.

As projeções reconstituem o código textual nas FKs de frota por FroCodApp. Isso permite conferir os dados anteriores mesmo após a substituição da chave por int. Também foram conferidas as permissões efetivas de SELECT, INSERT, UPDATE, DELETE, REFERENCES e VIEW DEFINITION para os usuários próprios do banco. Permissões explícitas de objetos são preservadas na transferência de schema.

Testes SQL com fixtures revertidas passaram antes e depois da aplicação: inserção com identidade da frota e trigger, referência e detalhes até versão 4, bloqueio por versão antiga, metadados do tanque, leitura de local, abastecimento fracionado, transferência, ocorrência, checklist com detalhes, recibo/aviso e rejeição de duplicação e foto legada. Preflight rejeitou nome acima de 50 e texto incompatível com varchar. Nenhum registro sintético permaneceu; contadores IDENTITY podem consumir números em testes revertidos.

Esses testes não homologam a API hospedada. Ela ainda deve demonstrar login/bootstraps, permissões, precisão, duas requisições concorrentes, falha parcial, reenvio offline e S3.

Para conferência atual: `scripts/migrate-naming-storage.ps1 -SettingsPath <configuracao-protegida> -Mode Check`. Backup/Validate/Preflight/Apply são modos de preparação/aplicação; após a marca Abencoada.NamingStorage, o runner bloqueia reaplicação e orienta Check. Não executar os instaladores, servidores SQL locais ou migrations históricos sobre esse modelo para recriar os nomes antigos. Recuperação após commit exige procedimento do responsável e consideração de gravações posteriores; não restaurar backup automaticamente.

## Arquivos técnicos

- [Mapa CSV aplicado](mapeamento-persistencia-20261210.csv)
- [Mapa JSON aplicado](mapeamento-persistencia-20261210.json)
- [Catálogo atual sem registros](../database/APP_ABENCOADA-20261210.schema.json)
- [Migração ordenada](../../sqlserver/migrations/20261210-gmais-naming-storage.sql)
- [Teste SQL com rollback](../../sqlserver/diagnostics/test-naming-storage.sql)
- [Padrão de construção com referência no GMAIS](../padrao-gmais/padrao-construcao.md)

## Revisão de tamanhos e retirada de fotos

Aplicadas também `20261210-zz-field-sizes` e `20261210-zzz-retire-legacy-photos`. Consulte a [revisão por cenário](tamanhos-20261210.md) e os [limites de entrada para a API](limites-entrada-20261210.json). Material: 70 caracteres Unicode; local: 40; códigos de local/material: 30. Não truncar. A capacidade UTF-16 física pode ser maior que a quantidade de caracteres. As 270 colunas originais foram revisadas; duas pertenciam à tabela vazia retirada.

A conferência atual passou nas quatro operações, versões, reenvio, limites Unicode e decimais, com rollback e hashes de preservação das 23 tabelas. Não foi acessado o GMAIS. A API hospedada precisa do novo mapeamento; testes SQL e HTTP sintético não comprovam seu funcionamento real.
