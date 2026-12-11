**Atualização de CHECKs em 11/12/2026:** removidas sete regras duplicadas, preservando uma de cada par. Estado atual: **21 tabelas, 233 campos, 44 CHECKs, 12 FKs, 30 índices e quatro triggers**. Dados e validações preservados. [Pares e orientação para a API](../api-v1/checks-duplicadas-20261211.md). As contagens de 51 CHECKs abaixo são históricas.

**Atualização de medidores e datas em 11/12/2026:** 21 tabelas, 233 campos, 12 FKs, 51 CHECKs, 30 índices e quatro triggers. Retirada a tabela de medidores simulados e consolidadas seis cópias textuais de datas em seus campos datetimeoffset(7), sem alterar os valores mantidos. Backup e arquivo local preservam o conteúdo retirado. A API hospedada precisa aplicar o [mapeamento e as regras de datas](../api-v1/medidores-datas-20261211.md). Os estados de 22 tabelas/243 ou 250 campos abaixo são históricos.

**Estado após a limpeza de 11/12/2026:** 22 tabelas, 243 campos, 13 FKs, 51 CHECKs, 31 índices e cinco triggers. [Catálogo atual](APP_ABENCOADA-20261211-clean.schema.json) e [alterações para a API](../api-v1/limpeza-campos-20261211.md). Os snapshots anteriores permanecem históricos.

> **Histórico anterior à limpeza de sete campos:** private.USUARIOS_REMOVIDOS foi retirada vazia, após backup verificado e testes com rollback. Estado atual: **22 tabelas e 250 colunas**, 13 FKs, 53 CHECKs, 31 índices e cinco triggers. Foram preservados os dados das 22 tabelas por SHA-256. As ações de remover/restaurar usuário e a consulta de removidos foram desativadas no cliente API v1; o provedor deve retirar os usos equivalentes na API hospedada. Não houve acesso ou alteração no GMAIS. A integração ERP continua pendente. Os trechos anteriores abaixo são históricos quando citam a tabela retirada.

> Estado atual conferido: **23 tabelas, 268 colunas, 13 FKs, 53 CHECKs, 32 índices e cinco triggers**. Aplicadas as revisões de tamanhos e retirada da tabela vazia de fotos. Consulte [persistência atual](../api-v1/persistencia-20261210.md). Os números anteriores abaixo registram etapas históricas.

## Estrutura atual aplicada em 10/12/2026

[Catálogo atual sem registros](APP_ABENCOADA-20261210.schema.json): 24 tabelas, 270 colunas e 50 CHECKs. Consulte a [persistência da API](../api-v1/persistencia-20261210.md). Os snapshots datados de 08/12 abaixo são históricos e não devem ser executados para recriar objetos antigos.

# Estrutura documentada — 08/12/2026

Comece pelo [manual completo](../api-v1/manual-banco-APP_ABENCOADA.md). A estrutura foi consultada sem alterar os bancos e corresponde à migração 9791d25. O login da API retornou HTTP 503; adaptar e homologar a API antes de considerar o aplicativo operacional.

- `APP_ABENCOADA-20261208.schema.json`: catálogo completo, sem registros.
- `APP_ABENCOADA-20261208.schema.sql`: DDL documental de estrutura; somente para análise ou banco vazio de homologação. Não executar sobre produção. Não foi homologado por execução nesta entrega.
- `GMAIS-referencias-20261208.schema.json`: metadados de 16 tabelas selecionadas, com 778 colunas; não contém cadastros ou movimentos.
- `API-20261208.openapi.json`: contrato público consultado, 28 caminhos e 33 operações HTTP.
- `API-20261208.status.json`: resultado sanitizado da verificação, sem credenciais ou sessão.

Os arquivos JSON deste diretório são anexos de documentação e contrato HTTP; não recriam armazenamento JSON nas tabelas SQL. Integração de dados com o GMAIS permanece futura e depende de correspondências e interface autorizada.
