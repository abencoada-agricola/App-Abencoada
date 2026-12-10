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
