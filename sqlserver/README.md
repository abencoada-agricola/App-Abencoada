# Ferramentas SQL Server

O APP_ABENCOADA documentado tem 21 tabelas, 233 campos e 44 CHECKs. A API HTTPS é mantida pelo provedor; este diretório não contém um servidor para hospedá-la.

Para implementar a API, usar o [guia atual](../docs/api-v1/guia-adaptacao-api-20261211.md), o [contrato do cliente](../docs/api-v1/contrato-cliente-atual.openapi.json) e o [mapa de persistência](../docs/api-v1/mapeamento-persistencia-20261210.json).

`migrations/` registra alterações já aplicadas, incluindo renomeações, armazenamento relacional, limites, datas e validações. Os baselines, mapas e geradores associados permitem verificar essas alterações; não são instaladores do banco atual. Não editar nem reaplicar uma migração aplicada. Novas mudanças precisam de outra migração, backup e verificação de dados e regras. `diagnostics/` contém verificações específicas, inclusive testes que devem ser executados em transação revertida conforme as instruções de cada arquivo.

Credenciais, backups, exportações e configurações locais protegidas permanecem fora do Git. Não levar credenciais SQL para Android ou site. Não alterar nem copiar dados do GMAIS. A limpeza do cliente não executa os procedimentos deste diretório.
