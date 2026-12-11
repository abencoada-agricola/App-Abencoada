Referência da etapa histórica indicada no título. Para o estado atual, use a [persistência vigente](persistencia-20261210.md) e o [mapa atual](mapeamento-persistencia-20261210.json).

# Armazenamento relacional do APP_ABENCOADA

## Estado aplicado em 08/12/2026

Os 16 campos JSON foram removidos após conversão e conferência dos valores. O banco contém 24 tabelas e 269 colunas. As oito projeções calculadas de frota foram substituídas por colunas normais graváveis. Não foram recriadas as 16 estruturas vazias do ERP anteriormente retiradas, nem alterado o GMAIS_ABENCOADA.

**A API hospedada precisa ser adaptada.** A verificação de login após a conversão respondeu HTTP 503. Contas, hashes de senha e sessões existentes foram preservados, mas esse resultado não comprova login funcional. O código dessa API hospedada não está disponível neste checkout. O site e o APK publicados continuam com o contrato HTTP anterior e não foram substituídos nesta etapa.

Os nomes abaixo são extensões relacionais do aplicativo com prefixos de entidade. Não representam uma cópia exata das tabelas oficiais do ERP nem definem os códigos de empresa/filial, situação ou o catálogo oficial de Frente de Trabalho.

## Contrato de armazenamento

Colunas `...Existe` distinguem um objeto/coleção anteriormente nulo de um objeto/coleção existente. `1` indica existência; `0` indica ausência. Campos numéricos ausentes continuam NULL; não usar zero como substituição automática. Nas colunas de medidores e permissões, os valores bit representam habilitado/desabilitado. Datas possuem também o texto ISO original em coluna `...Txt` para preservar a informação original, inclusive registros que continham somente uma data.

Os campos de existência de objeto e de coleção são obrigatórios, sem default implícito. A API adaptada deve informá-los ao inserir novos registros. As três configurações de medidor da frota e as quatro permissões do membro são verificadas por CHECKs. Leituras mantêm decimal(28,8). Chaves textuais de frota nas tabelas de detalhes usam a mesma collation Latin1_General_100_BIN2 da chave original.

### app.fleets.meter_fields → colunas de app.fleets

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| FroMedExiste | bit NOT NULL | Existência do objeto |
| FroMedKm | bit NULL | km |
| FroMedMot | bit NULL | engine |
| FroMedEle | bit NULL | elevator |

### app.fleets.gmais_readings → colunas de app.fleets

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| FroRefExiste | bit NOT NULL | Existência do objeto |
| FroRefKm | decimal(28,8) NULL | km |
| FroRefMot | decimal(28,8) NULL | engine |
| FroRefEle | decimal(28,8) NULL | elevator |
| FroRefOri | nvarchar(max) NULL | source |
| FroRefDat | datetimeoffset(7) NULL | recordedAt |
| FroRefDatTxt | nvarchar(128) NULL | recordedAt |
| FroSimExiste | bit NULL | Existência de simulatedFields |

### app.fleets.tank_reference → colunas de app.fleets

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| FroTanExiste | bit NOT NULL | Existência do objeto |
| FroTanMan | bit NULL | manual |
| FroTanObs | nvarchar(max) NULL | note |
| FroTanOri | nvarchar(max) NULL | source |
| FroTanLit | decimal(28,8) NULL | referenceLiters |
| FroTanDat | datetimeoffset(7) NULL | updatedAt |
| FroTanDatTxt | nvarchar(128) NULL | updatedAt |
| FroTanPes | datetimeoffset(7) NULL | researchedAt |
| FroTanPesTxt | nvarchar(128) NULL | researchedAt |

### app.members.permissions → colunas de app.members

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| UsuPermExiste | bit NOT NULL | Existência do objeto |
| UsuPermAbas | bit NULL | refuel |
| UsuPermTrans | bit NULL | transfer |
| UsuPermChk | bit NULL | checklist |
| UsuPermOcor | bit NULL | occurrence |

### app.settings.value → colunas de app.settings

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| CfgExiste | bit NOT NULL | Existência do objeto |
| CfgDatFut | bit NULL | futureDate |
| CfgConfMed | bit NULL | matchMeter |
| CfgChkAtv | bit NULL | checklistEnabled |

### app.records.measured_fields → colunas de app.records

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| RegMedExiste | bit NOT NULL | Existência do objeto |
| RegMedKm | bit NULL | km |
| RegMedMot | bit NULL | engine |
| RegMedEle | bit NULL | elevator |

### app.records.previous_readings → colunas de app.records

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| RegAntExiste | bit NOT NULL | Existência do objeto |
| RegAntKm | decimal(28,8) NULL | km |
| RegAntMot | decimal(28,8) NULL | engine |
| RegAntEle | decimal(28,8) NULL | elevator |
| RegAntDat | datetimeoffset(7) NULL | recordedAt |
| RegAntDatTxt | nvarchar(128) NULL | recordedAt |

### private.removed_members.member_data → colunas de private.removed_members

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| MemRemExiste | bit NOT NULL | Existência do objeto |
| MemRemId | uniqueidentifier NULL | id |
| MemRemNome | nvarchar(max) NULL | name |
| MemRemEmail | nvarchar(320) NULL | email |
| MemRemUsuario | nvarchar(320) NULL | username |
| MemRemPerfil | nvarchar(30) NULL | role |
| MemRemEstado | nvarchar(30) NULL | state |
| MemRemAcao | nvarchar(30) NULL | action |
| MemRemRemovido | bit NULL | removed |
| MemRemPermAbas | bit NULL | permissions.refuel |
| MemRemPermTrans | bit NULL | permissions.transfer |
| MemRemPermChk | bit NULL | permissions.checklist |
| MemRemPermOcor | bit NULL | permissions.occurrence |
| MemRemPermExiste | bit NULL | Existência de permissions |

### private.user_access_audit.previous_access → colunas de private.user_access_audit

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| AcsAntExiste | bit NOT NULL | Existência do objeto |
| AcsAntId | uniqueidentifier NULL | id |
| AcsAntNome | nvarchar(max) NULL | name |
| AcsAntEmail | nvarchar(320) NULL | email |
| AcsAntUsuario | nvarchar(320) NULL | username |
| AcsAntPerfil | nvarchar(30) NULL | role |
| AcsAntEstado | nvarchar(30) NULL | state |
| AcsAntAcao | nvarchar(30) NULL | action |
| AcsAntRemovido | bit NULL | removed |
| AcsAntPermAbas | bit NULL | permissions.refuel |
| AcsAntPermTrans | bit NULL | permissions.transfer |
| AcsAntPermChk | bit NULL | permissions.checklist |
| AcsAntPermOcor | bit NULL | permissions.occurrence |
| AcsAntPermExiste | bit NULL | Existência de permissions |

### private.user_access_audit.new_access → colunas de private.user_access_audit

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| AcsPosExiste | bit NOT NULL | Existência do objeto |
| AcsPosId | uniqueidentifier NULL | id |
| AcsPosNome | nvarchar(max) NULL | name |
| AcsPosEmail | nvarchar(320) NULL | email |
| AcsPosUsuario | nvarchar(320) NULL | username |
| AcsPosPerfil | nvarchar(30) NULL | role |
| AcsPosEstado | nvarchar(30) NULL | state |
| AcsPosAcao | nvarchar(30) NULL | action |
| AcsPosRemovido | bit NULL | removed |
| AcsPosPermAbas | bit NULL | permissions.refuel |
| AcsPosPermTrans | bit NULL | permissions.transfer |
| AcsPosPermChk | bit NULL | permissions.checklist |
| AcsPosPermOcor | bit NULL | permissions.occurrence |
| AcsPosPermExiste | bit NULL | Existência de permissions |

### private.reference_corrections.before_value → colunas de private.reference_corrections

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| CorAntExiste | bit NOT NULL | Existência do objeto |
| CorAntKm | decimal(28,8) NULL | km |
| CorAntMot | decimal(28,8) NULL | engine |
| CorAntEle | decimal(28,8) NULL | elevator |
| CorAntLoc | decimal(28,8) NULL | reading |
| CorAntOri | nvarchar(max) NULL | source |
| CorAntDat | datetimeoffset(7) NULL | recordedAt |
| CorAntDatTxt | nvarchar(128) NULL | recordedAt |

Não havia estados anteriores/posteriores preenchidos nessa origem. A migração bloqueia objetos preenchidos não mapeados. A API deve gravar os estados de leitura de frota/local nos campos tipados acima, sem recriar o recipiente JSON.

### private.reference_corrections.after_value → colunas de private.reference_corrections

| Coluna nova | Tipo SQL | Valor anterior |
| --- | --- | --- |
| CorPosExiste | bit NOT NULL | Existência do objeto |
| CorPosKm | decimal(28,8) NULL | km |
| CorPosMot | decimal(28,8) NULL | engine |
| CorPosEle | decimal(28,8) NULL | elevator |
| CorPosLoc | decimal(28,8) NULL | reading |
| CorPosOri | nvarchar(max) NULL | source |
| CorPosDat | datetimeoffset(7) NULL | recordedAt |
| CorPosDatTxt | nvarchar(128) NULL | recordedAt |

Não havia estados anteriores/posteriores preenchidos nessa origem. A migração bloqueia objetos preenchidos não mapeados. A API deve gravar os estados de leitura de frota/local nos campos tipados acima, sem recriar o recipiente JSON.

## Coleções convertidas em detalhes relacionais

### app.fleets.gmais_readings / $.simulatedFields → dbo.APPFROSIM

| Coluna | Tipo SQL | Vínculo ou conteúdo |
| --- | --- | --- |
| FroId | nvarchar(320) NOT NULL | app.fleets.id |
| IteSeq | int NOT NULL | Ordem original, iniciando em 1 |
| SimMed | nvarchar(30) NULL | Valor do item |

A FK aponta para o registro pai existente. Não excluir nem trocar UUIDs ou códigos para recriar os vínculos.

### app.diesel_checklist_templates.questions → dbo.APPCHKPER

| Coluna | Tipo SQL | Vínculo ou conteúdo |
| --- | --- | --- |
| FroId | nvarchar(320) NOT NULL | app.diesel_checklist_templates.fleet |
| ChkVer | int NOT NULL | app.diesel_checklist_templates.version |
| IteSeq | int NOT NULL | Ordem original, iniciando em 1 |
| PerId | nvarchar(320) NULL | id |
| PerTexto | nvarchar(max) NULL | text |

A coluna app.diesel_checklist_templates.ChkPerExiste indica a existência da coleção original. A PK é composta pelos vínculos acima e pela sequência.

A FK aponta para o registro pai existente. Não excluir nem trocar UUIDs ou códigos para recriar os vínculos.

### app.diesel_checklists.answers → dbo.APPCHKRES

| Coluna | Tipo SQL | Vínculo ou conteúdo |
| --- | --- | --- |
| ChkId | uniqueidentifier NOT NULL | app.diesel_checklists.id |
| IteSeq | int NOT NULL | Ordem original, iniciando em 1 |
| ResId | nvarchar(320) NULL | id |
| PerId | nvarchar(320) NULL | question_id |
| PerTexto | nvarchar(max) NULL | text |
| ResSituacao | nvarchar(50) NULL | status |

A coluna app.diesel_checklists.ChkResExiste indica a existência da coleção original. A PK é composta pelos vínculos acima e pela sequência.

A FK aponta para o registro pai existente. Não excluir nem trocar UUIDs ou códigos para recriar os vínculos.

### app.diesel_checklists.resolutions → dbo.APPCHKACO

| Coluna | Tipo SQL | Vínculo ou conteúdo |
| --- | --- | --- |
| ChkId | uniqueidentifier NOT NULL | app.diesel_checklists.id |
| PerChave | nvarchar(320) NOT NULL | Chave da pergunta resolvida |
| AcoObs | nvarchar(max) NULL | notes |
| AcoOperador | nvarchar(max) NULL | operator |
| AcoUsuId | uniqueidentifier NULL | userId |
| AcoDat | datetimeoffset(7) NULL | resolvedAt |
| AcoDatTxt | nvarchar(128) NULL | resolvedAt |

A coluna app.diesel_checklists.ChkAcoExiste indica a existência da coleção original. A PK é composta pelos vínculos acima e pela chave da pergunta.

A FK aponta para o registro pai existente. Não excluir nem trocar UUIDs ou códigos para recriar os vínculos.

### private.submissions.warnings → dbo.APPENVAVI

| Coluna | Tipo SQL | Vínculo ou conteúdo |
| --- | --- | --- |
| UsuId | uniqueidentifier NOT NULL | private.submissions.user_id |
| EnvId | uniqueidentifier NOT NULL | private.submissions.submission_id |
| IteSeq | int NOT NULL | Ordem original, iniciando em 1 |
| AviCodigo | nvarchar(max) NULL | Valor do item |

A coluna private.submissions.EnvAviExiste indica a existência da coleção original. A PK é composta pelos vínculos acima e pela sequência.

A FK aponta para o registro pai existente. Não excluir nem trocar UUIDs ou códigos para recriar os vínculos.

## Regras preservadas e adaptação da API

- A trigger de frotas mantém a normalização de medidores por tipo de veículo, impede redução de reference_version, incrementa a versão ao alterar referências e registra capacidade manual, valor e data quando o tanque muda.
- Alterações nos detalhes APPFROSIM incrementam a versão da referência da frota por trigger própria. A API deve retornar a versão final da transação, pois mais de uma alteração na mesma transação pode incrementá-la mais de uma vez.
- Permissões passam a ser lidas/gravadas nos quatro campos UsuPerm*. A API deve compor o objeto HTTP de permissões em memória, inclusive no login/bootstrap.
- Perguntas e respostas mantêm sua ordem por IteSeq. ResId e PerId preservam os dois identificadores que estavam presentes em respostas históricas; não substituir um pelo outro automaticamente.
- Para salvar checklist, resolução, recibo ou aviso, gravar cabeçalho e detalhes na mesma transação. Preservar a chave user_id/submission_id, operation_id, command_digest e normalization_version existentes.
- Não recalcular digests dos comandos antigos nem alterar os comandos congelados, filas ou recibos dos aparelhos. A adaptação SQL deve manter o contrato HTTP aceito pelo site e pelo Android, sempre que possível.
- Auditorias anteriores/posteriores e membros removidos possuem campos próprios para restauração e rastreabilidade. Não transformar os snapshots novamente em texto JSON no banco.
- O corpo HTTP pode continuar usando a serialização exigida pelo contrato da API; essa serialização de transporte não exige campos JSON no SQL.
- O backend SQL local anterior e seus scripts históricos usam o modelo antigo. Não instalá-los sobre este banco nem reaplicar migrações históricas para recriar os JSONs. O responsável deve revisar seus modelos/consultas e seu mecanismo de migrations antes de publicar.

## Validação e recuperação

Foi criado backup SQL COPY_ONLY sem compressão e com CHECKSUM no diretório de backup do próprio servidor; RESTORE VERIFYONLY WITH CHECKSUM foi aprovado. A edição Web recusou compressão, então a execução foi refeita sem ela. Nenhum backup ou registro operacional foi publicado no GitHub.

A migração foi ensaiada com rollback, verificou todas as propriedades mapeadas e comparou cada campo e item convertido antes de retirar os recipientes JSON. Textos foram comparados como bytes para respeitar caixa e acentos. Testes bloquearam propriedades desconhecidas, números inválidos e precisão não representável. As demais colunas das 19 tabelas foram comparadas por SHA-256 antes do commit. Testes de atualização escalar, versões, tanque e avisos foram revertidos.

A conferência final encontrou zero campos JSON antigos, zero CHECKs de ISJSON, zero colunas calculadas e zero módulos SQL persistidos dependentes de JSON_VALUE, JSON_MODIFY, OPENJSON ou ISJSON. O marco Abencoada.RelationalStorage identifica a aplicação e permite reexecução sem repetir a conversão.

As migrações aplicadas são [conversão relacional](../../sqlserver/migrations/20261208-relational-storage.sql) e [versão dos detalhes de simulação](../../sqlserver/migrations/20261208-zz-relational-reference-version.sql). Mudanças posteriores exigem novas migrações. A recuperação do estado anterior exige restaurar o backup com o provedor, considerando gravações posteriores; não executar RESTORE automaticamente.

A [consulta de frotas com valores simples](../../sqlserver/diagnostics/frotas-colunas-simples.sql) continua válida. Consultas antigas que selecionam os campos removidos precisam ser atualizadas.
