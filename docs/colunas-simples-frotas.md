> **Atualização após a aplicação de 10/12/2026:** o APP_ABENCOADA já usa a [persistência padronizada atual](api-v1/persistencia-20261210.md), com 24 tabelas e 270 colunas. Os relatos anteriores de nomes e propostas neste arquivo permanecem históricos. O padrão estrutural do ERP continua como referência, sem acesso ou cópia de dados na execução da migração.

# Colunas simples para medidores e referências das frotas

## Estado aplicado em 08/12/2026

O armazenamento JSON foi [substituído pelo modelo relacional](api-v1/armazenamento-relacional.md), após autorização explícita do usuário. As oito colunas abaixo agora são campos normais graváveis, sem dependência de JSON. A API hospedada precisa ser adaptada; o login após a conversão respondeu HTTP 503.

| Coluna | Tipo atual | Origem anterior removida |
| --- | --- | --- |
| FroMedKm | bit | meter_fields.km |
| FroMedMot | bit | meter_fields.engine |
| FroMedEle | bit | meter_fields.elevator |
| FroRefKm | decimal(28,8) | gmais_readings.km |
| FroRefMot | decimal(28,8) | gmais_readings.engine |
| FroRefEle | decimal(28,8) | gmais_readings.elevator |
| FroRefOri | nvarchar(max) | gmais_readings.source |
| FroRefDat | datetimeoffset(7) | gmais_readings.recordedAt |

Nos indicadores, 1 significa habilitado e 0 significa desabilitado. Ausência de leitura continua NULL. Valores não conversíveis ou com precisão incompatível bloquearam a migração. FroRefDatTxt preserva o texto ISO original, inclusive quando continha somente uma data. Os demais campos de existência, capacidade, origem e datas estão no dicionário completo.

Esses nomes com prefixo Fro identificam extensões do aplicativo. Não são uma reprodução exata dos campos oficiais de FROTAS do GMAIS nem definem unidade, situação ou fonte autoritativa das leituras do ERP.

## Gravação e compatibilidade

As colunas não são mais COMPUTED PERSISTED. A API deve gravar os campos físicos e os detalhes relacionais. meter_fields, gmais_readings e tank_reference não existem mais em app.fleets. As consultas e gravações anteriores precisam ser adaptadas.

Os medidores simulados de simulatedFields foram preservados por ordem em dbo.APPFROSIM. Alterações nesse detalhe incrementam reference_version. A trigger da frota mantém as regras de configuração por tipo de veículo, as versões de referência e o registro de capacidade manual. O indicador is_test, a origem e os históricos continuam relevantes; a conversão não transforma referências de teste em dados oficiais.

O corpo HTTP do aplicativo pode continuar serializado conforme o contrato da API, sem exigir armazenamento JSON no SQL. Os campos, tabelas e regras necessários ao responsável pela API estão no [dicionário do modelo relacional](api-v1/armazenamento-relacional.md).

## Consulta no SQL Server Management Studio

Abrir e executar a [consulta de colunas simples](../sqlserver/diagnostics/frotas-colunas-simples.sql). Consultas antigas que selecionam os campos JSON removidos precisam ser atualizadas. Atualizar o nó Colunas no pesquisador de objetos para mostrar a estrutura atual.

## Histórico e validação

A [migração inicial de projeções](../sqlserver/migrations/20261208-fleet-scalar-columns.sql) é histórica e foi substituída pela [conversão relacional](../sqlserver/migrations/20261208-relational-storage.sql). Não reaplicar a migração de projeções. As migrações aplicadas são imutáveis.

Foi realizado backup SQL COPY_ONLY/CHECKSUM, validado com RESTORE VERIFYONLY. A conversão foi ensaiada com rollback, conferiu cada valor convertido e preservou as demais colunas por comparação SHA-256 antes do commit. Testes transacionais confirmaram escrita escalar, incremento de versão, capacidade e avisos; suas alterações foram revertidas.

O banco atual contém 24 tabelas e 269 colunas, sem os 16 campos JSON antigos, sem colunas calculadas e sem rotinas SQL persistidas dependentes de JSON. A retirada anterior das 16 estruturas vazias está registrada [separadamente](retirada-estrutura-gmais.md).
