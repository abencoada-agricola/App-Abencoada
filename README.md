# App Abençoada

Aplicativo Android para abastecimentos, transferências, ocorrências e checklists, com painel web de gestão e envio offline.

## Acessos

- [Painel web](https://abencoada-agricola.github.io/App-Abencoada/)
- [Baixar APK Android](https://github.com/abencoada-agricola/App-Abencoada/releases/latest/download/abencoada.apk)
- [Documentação da API publicada](https://gmaiserp-api.gmais-sistemas.com.br/docs)

## Estado atual

O app e o painel utilizam a API HTTPS. O banco APP_ABENCOADA tem **21 tabelas, 233 campos e 44 CHECKs**. O GMAIS será a origem dos cadastros oficiais; o banco do app mantém operações, histórico e controles próprios. Fotos serão armazenadas no S3.

**A API externa ainda precisa ser adaptada e testada com essa estrutura.** Os testes locais usam uma API simulada. A integração real com o GMAIS, S3 e o Android físico ainda precisa ser validada.

## Documentação

- [Tudo que a API precisa atender](docs/api-v1/funcionamento-completo-api.md)
- [Guia de adaptação](docs/api-v1/guia-adaptacao-api-20261211.md)
- [Mapa de tabelas e campos](docs/api-v1/mapeamento-persistencia-20261210.csv)
- [Contrato atual de referência](docs/api-v1/contrato-cliente-atual.openapi.json)
- [Desenvolvimento](docs/development.md) · [Histórico de alterações](docs/changes.md)
