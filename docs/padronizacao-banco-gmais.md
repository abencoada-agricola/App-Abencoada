> **Atualização após a aplicação de 10/12/2026:** o APP_ABENCOADA já usa a [persistência padronizada atual](api-v1/persistencia-20261210.md), com 24 tabelas e 270 colunas. Os relatos anteriores de nomes e propostas neste arquivo permanecem históricos. O padrão estrutural do ERP continua como referência, sem acesso ou cópia de dados na execução da migração.

> Referência vigente para futuras alterações: [padrão de construção observado no GMAIS](padrao-gmais/padrao-construcao.md). Os nomes e tipos propostos devem ser reconciliados com essa referência antes da migração; nenhuma renomeação foi aplicada.

# Padronização do APP_ABENCOADA com o GMAIS

Referência técnica para alinhar nomes, tipos e relacionamentos do banco do aplicativo ao padrão utilizado pelo provedor no GMAIS.

## Situação e origem das evidências

O levantamento de 08/12/2026 foi realizado por consultas de leitura nos catálogos dos bancos GMAIS_ABENCOADA e APP_ABENCOADA. Foram examinados objetos, colunas, chaves, índices, restrições, definições SQL e dependências. A planilha de estrutura de frotas fornecida pelo responsável ajudou a identificar a tabela de origem.

Este documento registra a estrutura observada e o mapeamento para a integração com o ERP. A [etapa estrutural inicial](migracao-padrao-gmais.md) criou 16 tabelas vazias, posteriormente [retiradas por autorização](retirada-estrutura-gmais.md). Depois, os campos JSON do app foram [convertidos para colunas graváveis e detalhes relacionais](api-v1/armazenamento-relacional.md). A API hospedada precisa ser adaptada; a verificação de login após essa conversão respondeu HTTP 503. A correspondência completa com os códigos e processos oficiais do ERP continua pendente.

| Estrutura no inventário anterior à migração | GMAIS_ABENCOADA | APP_ABENCOADA |
| --- | ---: | ---: |
| Tabelas | 573 | 19 |
| Colunas | 10.572 | 158 |
| Chaves primárias | 573 | 19 |
| Chaves estrangeiras | 17 | 9 |
| Procedures | 71 | 0 |
| Triggers | 324 | 4 |
| Funções escalares | 0 | 3 |
| Restrições CHECK | 0 | 66 |

Historicamente, a criação inicial levou o banco a 35 tabelas e 936 colunas. A retirada e as projeções temporárias levaram a 19 tabelas e 166 colunas. A conversão relacional aplicada posteriormente resultou no estado atual de 24 tabelas e 269 colunas, sem os 16 campos JSON antigos e sem colunas calculadas. A API ainda precisa usar esse modelo.

As fontes foram `sys.objects`, `sys.columns`, `sys.types`, `sys.indexes`, `sys.index_columns`, `sys.foreign_keys`, `sys.foreign_key_columns`, `sys.check_constraints`, `sys.triggers`, `sys.sql_modules` e `sys.sql_expression_dependencies`. As definições foram consultadas como texto. A análise estrutural e os trechos de regras examinados precisam ser complementados pela confirmação do comportamento no ERP e na API hospedada.

## Padrão observado no GMAIS

- Tabelas de negócio usam nomes como `FROTAS`, `MODELO`, `LOCALI`, `LOCEST` e `MATERI`, no schema `dbo`.
- Os campos usam abreviações e prefixos da entidade, como `FroCod`, `ModCod`, `LocCod`, `MatCod`, `SaiQtd` e `TrlQtd`.
- Empresa e filial participam de muitas identificações. `Empcod` aparece em 312 tabelas e `FilCod` em 260. Os nomes específicos de filial variam conforme a função do campo.
- Há 188 tabelas com chave primária simples e 385 com chave composta. A ordem das colunas faz parte da definição da chave.
- Códigos usam principalmente `smallint` e `int`. Descrições usam frequentemente `char` com tamanho definido. Datas usam `datetime`.
- Leituras e quantidades também usam `money` e `smallmoney`. O tipo SQL, sozinho, não define a unidade ou a finalidade do campo.
- Campos de inclusão e alteração aparecem em pares como `FroDatCad`/`FroUsuCad` e `FroDatAlt`/`FroUsualt`.

A quantidade de FKs formais é pequena em relação ao número de tabelas. Identificadores coincidentes e índices ajudam a localizar relações lógicas, que precisam ser confirmadas pelo comportamento do ERP.

## Cadastros de referência

| Origem GMAIS | Chave confirmada | Campos relevantes | Aplicação na padronização |
| --- | --- | --- | --- |
| `EMPRES` | `Empcod` | Identificação da empresa | Definir o escopo dos cadastros e lançamentos |
| `FILIAL` | `Empcod, FilCod` | Identificação da filial | Associar cada operação à empresa e filial corretas |
| `FROTAS` | `Empcod, FroCod` | `ModCod`, `FroFilCod`, `FroPla`, `LcbCod`, `FroSta`, `FroOpe` | Cadastro de frotas com identificação externa preservada |
| `MODELO` | `ModCod` | `ModDes`, `ModDis`, `ModOdoAdi`, `ModSta` | Modelo, unidade e configuração de medidores |
| `LOCALI` | `LcbCod` | `LcbDes`, `LcbSta` | Localizações de frotas, incluindo registros descritos como frentes |
| `FROLOC` | `Empcod, FroCod, FloDat` | `FloLcbCod` | Histórico de localização da frota |
| `LOCEST` | `Empcod, FilCod, LocCod` | `LocDes`, `LocInfLei`, `LocSta` | Tanques, almoxarifados e outros locais de estoque |
| `MATERI` | `MatCod` | `MatDes`, `UniCod`, `MatLei`, `MatBomb`, `MatOdo`, `MatOdoElev` | Material, unidade e configurações relacionadas à captura |
| `UNIDAD` | `UniCod` | `UniDes` | Unidade do material |

Em `FROTAS`, `FroFilCod` é um atributo adicional. A chave da frota é formada por empresa e código da frota. A relação lógica entre `FROTAS.ModCod` e `MODELO.ModCod` teve correspondência conferida por consulta; o inventário não mostrou uma FK formal entre essas tabelas.

### Campos iniciais para o cadastro de frotas

| Campo de origem | Tipo SQL observado | Obrigatoriedade na origem | Uso a confirmar na adaptação |
| --- | --- | --- | --- |
| `Empcod` | `smallint` | Obrigatório, parte da PK | Código da empresa |
| `FroCod` | `int` | Obrigatório, parte da PK | Código externo da frota |
| `FroFilCod` | `smallint` | Aceita NULL | Filial relacionada à frota |
| `ModCod` | `smallint` | Aceita NULL | Identificador do modelo |
| `FroPla` | `char(8)` | Aceita NULL | Placa |
| `LcbCod` | `smallint` | Aceita NULL | Localização cadastrada |
| `FroSta` | `smallint` | Aceita NULL | Situação, com dicionário de valores a confirmar |
| `FroOpe` | `smallint` | Aceita NULL | Indicador cuja regra operacional precisa ser confirmada |
| `FroOdo` | `money`, escala 4 | Aceita NULL | Leitura cuja unidade e prioridade precisam ser confirmadas |
| `FroOdo1Red` | `money`, escala 4 | Aceita NULL | Leitura adicional ou tratamento específico a esclarecer |
| `FroDatOdo` | `datetime` | Aceita NULL | Data relacionada à leitura |
| `FroDatCad`, `FroDatAlt` | `datetime` | Aceitam NULL | Rastreabilidade do cadastro |
| `FroUsuCad`, `FroUsualt` | `char(20)` | Aceitam NULL | Responsáveis registrados pelo ERP |

O código interno `FroCod` é numérico. Uma identificação alfanumérica utilizada pelo aplicativo ou por outro cadastro precisa de correspondência explícita com esse código. Valores ausentes devem preservar seu significado durante a sincronização.

### Unidade e medidor adicional

`MODELO.ModDis` é `char(2)` e apresentou unidades `KM` e `HR`. `ModOdoAdi` é `smallint`. É necessário definir o significado de seus valores e sua associação com motor, elevador ou outro medidor. O vínculo de nomes e unidades deve ser documentado no contrato da API.

Campos como `FroCapKg` e `FroCapM3` exigem a interpretação da grandeza indicada no cadastro. A capacidade do tanque de combustível em litros precisa de uma origem e de uma regra próprias confirmadas pelo provedor.

## Localização da frota, Frente de Trabalho e local do material

`LOCALI` e `LOCEST` têm chaves e funções diferentes. Um mesmo número nesses cadastros pode identificar entidades diferentes.

O requisito anterior de Frente de Trabalho aponta para a tela [Local de Serviço](https://gmaisagro.gmais-sistemas.com.br/operacionais/agricola/prestacao-servicos/local-servico), cuja origem foi informada como outro banco do mesmo servidor. Esse requisito permanece registrado na [documentação da API](api-v1/README.md).

A presença de descrições de frentes em `LOCALI` não confirma sua equivalência ao cadastro dessa tela. Antes de escolher a origem, validar banco, tabela ou view, código, descrição, empresa/filial, situação e relação com a localização da frota.

O futuro contrato deve distinguir a localização da frota, a frente escolhida no lançamento e o local de saída do material. O abastecimento precisa preservar a identificação e a descrição histórica adotadas. O catálogo disponível offline deve respeitar a conta e seu escopo de acesso.

## Movimentos, leituras e saldos

| Estrutura GMAIS | Identificação ou campos relevantes | Evidência para a adaptação |
| --- | --- | --- |
| `DOCSAI` | PK `Empcod, FilCod, SaiDoc, SaiSta` | Cabeçalho de documento de saída |
| `DOCSIT` | PK `Empcod, FilCod, SaiDoc, SaiSta, SaiSeq` | Itens associados ao documento, com material, local e frota |
| `DOCSIT` | `MatCod`, `LocCod`, `SaiFroCod`, `SaiQtd`, `SaiDts` | Correspondência inicial com material, local, frota, quantidade e data |
| `DOCSIT` | `SaiBombI`, `SaiBombF`, `SaiOdoHor`, `SaiOdoHorE` | Leituras da bomba e medidores, com interpretação funcional a confirmar |
| `FROODO` | PK `EmpCod, FroCod, TofDat, TofSeq` | Histórico com `TofOdoIni`, `TofOdoFin` e `TofTipOdo`; FK composta para `FROTAS` |
| `TRALOC` | PK `Empcod, FilCod, TrlSeq, TrlIte` | Transferências com origem, destino, material, quantidade e data |
| `SALMAT` | PK `Empcod, FilCod, KdxCod, MatCod, LocCod` | Saldos por escopo e material/local |
| `MATLOC` | PK `Empcod, FilCod, SdmAno, SdmMes, MatCod, LocCod` | Estrutura de saldo por período |
| `MATDIA` | PK `Empcod, FilCod, MatCod, LocCod, MsdDat` | Saldos e movimentos diários, incluindo `MsdLeiIni` e `MsdLeiFin` |

Foram encontrados movimentos de combustível em `DOCSIT`. A tabela `ABASTECIMENTO` possui outra estrutura, com PK `AbaSeq`, e estava sem registros na consulta anterior. A escolha do destino de integração precisa ser confirmada pelo provedor a partir do fluxo utilizado pelo ERP.

### Referência atual de medidores

Há leituras em `FROTAS`, `FROODO`, `DOCSIT` e apontamentos. `APONT1` contém leituras inicial/final e um conjunto adicional; `APOFROFUN` contém leituras de motor e campos adicionais. Os nomes sugerem funções que precisam ser validadas com o responsável.

A API deverá definir a fonte oficial da referência atual, unidade, data, versão e tratamento de correções. O valor exibido e o valor usado para validar o envio precisam seguir essa regra. O histórico visível ao operador e os metadados `gmais_readings` têm origens próprias e podem representar outro recorte.

Na consulta do OpenAPI realizada em 08/12/2026, `FleetDTO` ainda apresentava `gmais_readings`, mas não definia um campo de referência atual autoritativa. `RefuelData` também precisava evoluir para representar o escopo externo e a frente de forma acordada. O cliente pode apresentar o histórico de operações aceitas disponível para a conta; essa consulta precisa continuar identificada pelo seu alcance.

### Processamento de estoque

A leitura da definição de `StpSalMat` confirmou que a rotina recalcula `MATDIA` e `SALMAT` a partir de documentos de entrada, transferências, saídas e outros movimentos, considerando escopo e período. `StpEstCal` atua em estruturas de estoque e custo, incluindo `KDXDIA` e `KARDEX`.

O provedor deve definir como um lançamento do aplicativo participa desse processamento, incluindo transação, estado do documento, prevenção de duplicidade, saldos e eventual estorno. As procedures foram examinadas como código-fonte durante o levantamento.

## Correspondências propostas para o APP_ABENCOADA

| Estrutura atual do app | Referência GMAIS | Direção da padronização |
| --- | --- | --- |
| `app.fleets` | `FROTAS` e `MODELO` | Acrescentar identificação externa de empresa, frota, filial e modelo, com os nomes e tipos correspondentes acordados |
| `app.diesel_materials` | `MATERI` e `UNIDAD` | Relacionar código, descrição e unidade de material |
| `app.diesel_locations` | `LOCEST` e associação com o material | Representar empresa/filial/local de estoque, material e referência da registradora |
| `app.records` | Identificação e campos correspondentes de `DOCSAI`/`DOCSIT` | Mapear lançamento, documento e item de destino, com escopo, medidores e confirmação de integração |
| `app.diesel_operations` | Campos correspondentes de `TRALOC` e operações autorizadas | Mapear os códigos de origem/destino e seu escopo conforme a operação |
| `app.records.work_front` | Origem oficial do catálogo a confirmar | Evoluir o texto para identificação externa e descrição histórica, com compatibilidade para registros existentes |
| `app_auth` e permissões do app | Identidades e autorizações do ERP | Definir a associação e o alcance de acesso de cada conta |

O alvo físico de cada mudança, incluindo schema, tabela e nomes finais de colunas, será definido no mapeamento aprovado. A padronização dos campos equivalentes deve refletir os tipos e tamanhos da origem. As identidades internas do app e as referências já utilizadas precisam continuar reconhecíveis durante a transição.

O padrão deve ser descrito em um dicionário com origem GMAIS, nome/tipo de destino no APP_ABENCOADA, campo da API, unidade, nulabilidade, transformação, regra de sincronização e uso na tela. Incluir a ordem das chaves compostas e a identificação do documento/item quando houver movimentação.

### Controles existentes que a migração precisa contemplar

- `app.records.id` e `app.diesel_operations.id` são UUIDs utilizados na identificação das operações.
- `private.submissions` usa PK `user_id, submission_id` e unicidade de `operation_id`, com digest e versão de normalização do comando.
- `reference_version` e `private.reference_corrections` registram versões e correções de referência.
- Templates de checklist usam a chave `fleet, version`; os registros vinculam a versão respondida.
- As FKs, os 66 CHECKs e as quatro triggers fazem parte da integridade atual do app.
- Há auditoria de acessos e remoções, além de marcação de contexto de teste.
- Rascunhos, comandos congelados, recibos e registros pendentes nos aparelhos precisam de compatibilidade ao longo da migração.

As triggers atuais do app verificam versões de referência, normalizam configurações de medidores, acompanham mudanças de capacidade e tratam os contextos de teste. Mudanças de colunas ou chaves devem revisar essas dependências e o contrato do cliente em conjunto.

## Tipos de dados, permissões e sincronização

O GMAIS estava em nível de compatibilidade 100, com collation `Latin1_General_CI_AI`. O APP_ABENCOADA estava em nível 150, com `SQL_Latin1_General_CP1_CI_AS`. Consultas entre bancos e regras de correspondência devem tratar a diferença de sensibilidade a acentos e as conversões de texto.

O app armazena leituras e litros em `decimal(28,8)` e usa `date`/`datetimeoffset`. A origem utiliza também `money` com escala 4 e `datetime`. Definir a precisão de ida e volta e o fuso antes de sincronizar, preservando a unidade e o significado de NULL em cada campo.

`USEREM`, `USERFIL`, `USERTAB` e `LOCUSER` representam diferentes escopos de autorização no ERP. O contrato do app deve indicar empresa, filial e locais permitidos, além das permissões de abastecimento, transferência, checklist e ocorrência. A correspondência entre os usuários precisa ser explícita.

A conversa de alinhamento indica o GMAIS como origem dos cadastros. Confirmar quais entidades serão sincronizadas, frequência, data/versão de atualização, tratamento de inclusão/alteração/desativação e comportamento offline. Aplicar a atualização do catálogo preservando o histórico dos lançamentos e a possibilidade de revisar pendências.

## Extensões e rotinas do provedor

`ABAAPLIC`, `CUSFROAPLIC`, `JOBAPI` e `JOBEXEC` foram encontradas como estruturas potencialmente relacionadas a aplicações e processamento de integrações. Os metadados de criação e os nomes dos objetos precisam ser complementados pela confirmação de sua finalidade e autoria.

Muitas triggers `INS_`, `UPD_` e `DLT_` consultam `SEMAFO`/`COMPUT` e alimentam `GERREP`. Algumas procedures possuem dependências entre bancos. O contrato da integração deve considerar os efeitos necessários de processamento, auditoria e replicação do ERP.

## Definições pendentes e sequência de implementação

1. Confirmar as tabelas oficiais de origem e destino com o responsável pelo GMAIS e pela API.
2. Aprovar o dicionário de campos, as chaves, os tipos, as unidades e o significado dos códigos de situação e medidor adicional.
3. Confirmar o cadastro oficial da Frente de Trabalho e sua relação com `LOCALI`/`FROLOC`.
4. Definir a fonte autoritativa das leituras e a resposta de conflito com as referências atualizadas.
5. Especificar a sincronização dos cadastros e o processamento dos movimentos com empresa/filial e permissões.
6. Preparar migrações ordenadas e a compatibilidade de API/cliente, incluindo identidade interna, recibos e filas existentes.
7. Homologar em ambiente de teste a correspondência dos códigos, a desativação de cadastros, os medidores, a precisão, os conflitos e o envio offline sem duplicidade.
8. Publicar a mudança de comportamento conforme o resultado da homologação e o procedimento de atualização acordado.

A etapa atual concentra-se na estrutura e nos campos necessários à integração. Recursos visuais de fotos de frotas pertencem a uma implementação futura.

## Limites da conclusão

O inventário cobre todos os objetos visíveis nos dois bancos na data indicada. A análise examinou a estrutura, as dependências e trechos relevantes das regras SQL. As regras executadas pela aplicação ERP, pela API hospedada e por jobs externos precisam de validação com o provedor. Datas de criação dos objetos fornecem evidência temporal e exigem confirmação para atribuir autoria.

Esta documentação é a base de revisão para a padronização. O aceite final deve relacionar cada alteração proposta à sua origem, à compatibilidade com o app e à evidência de teste correspondente.
