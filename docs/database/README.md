# Estrutura do banco

O [catálogo atual](APP_ABENCOADA-20261211-checks.schema.json) contém somente metadados: **21 tabelas, 233 campos, 44 CHECKs, 12 FKs, 30 índices e quatro triggers**.

Use o [mapa da API](../api-v1/mapeamento-persistencia-20261210.json), o [guia](../api-v1/guia-adaptacao-api-20261211.md) e o [manual Word](../api-v1/downloads/instrucoes-adaptacao-api.docx) para a adaptação.

Os demais snapshots são históricos. Permanecem quando necessários à validação das migrações e à rastreabilidade. Não representam a estrutura atual nem devem ser usados para recriar objetos removidos.

Os arquivos GMAIS contêm referências estruturais anteriores, sem registros operacionais. O padrão atual está em [padrao-gmais](../padrao-gmais/padrao-construcao.md). Não alterar nem importar dados do ERP sem uma interface e autorização específicas.
