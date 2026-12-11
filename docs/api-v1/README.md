# Integração da API

Estado do banco: **21 tabelas, 233 campos e 44 CHECKs**. O cliente usa HTTPS; a API externa ainda precisa ser adaptada e validada.

- [Manual Word](downloads/instrucoes-adaptacao-api.docx)
- [Funcionamento completo e responsabilidades](funcionamento-completo-api.md)
- [Roteiro de adaptação](guia-adaptacao-api-20261211.md)
- [Contrato OpenAPI de referência atual](contrato-cliente-atual.openapi.json) · [Requisitos do cliente](contrato-cliente-atual.json)
- [Mapa CSV](mapeamento-persistencia-20261210.csv) · [Mapa estruturado](mapeamento-persistencia-20261210.json)
- [Catálogo SQL atual](../database/APP_ABENCOADA-20261211-checks.schema.json)
- [Limites de entrada](limites-entrada-20261210.json) · [Padrão do GMAIS](../padrao-gmais/padrao-construcao.md)

O contrato de referência representa o comportamento esperado do cliente; não comprova que o servidor externo já o implementou. A cópia openapi-luiz.json permanece somente como referência histórica utilizada pelos testes de compatibilidade.

Para conferir um OpenAPI recebido:

~~~sh
node scripts/check-api-v1.mjs --contract caminho/openapi.json
~~~

O comando confere rotas e tipos essenciais. A validação funcional de login, operações, autorização, SQL, ERP, S3 e aparelho deve ser realizada com a API adaptada.
