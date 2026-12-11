# Alterações atuais

## 11 de dezembro de 2026

O cliente passou a ter somente o transporte da API HTTPS. Foram retirados SDK, funções, esquema e testes do backend anterior, junto com o servidor/emulador SQL antigo, o catálogo fixo de frotas e as configurações de conexão substituídas. O contexto histórico fica em `historico/`; o histórico completo de fontes continua no Git.

As validações compartilhadas de números, capacidade, medidores, fotos, checklist e permissões foram preservadas. Os testes agora exercitam o contrato atual, o transporte HTTP, o login offline, as filas e os recibos. O Android mantém o armazenamento criptografado e recusa enviar pendências de outra conexão. O painel preserva filas antigas sem enviá-las automaticamente. O cache offline inclui os módulos da API e recebe uma nova versão conforme o conteúdo publicado.

Validação desta limpeza: 27 suítes locais e teste de navegador com API/vídeo sintéticos aprovados. Cobrem quatro operações, captura/cancelamento de foto, reinício com pendências, resposta perdida, reconciliação, identidade, histórico e permissões. O workflow Android executa testes unitários Java antes do APK assinado. SQL, ERP, S3 e aparelho físico não foram homologados por esses testes locais.

O banco documentado permanece com 21 tabelas, 233 campos e 44 CHECKs. As últimas revisões físicas consolidaram CHECKs duplicadas e datas tipadas e retiraram campos de pesquisa/legados e medidores simulados. Migrações, baselines e evidências estruturais necessárias foram preservados. A limpeza do cliente não acessou nem modificou SQL Server ou GMAIS.

A API externa ainda precisa seguir o [guia atual](api-v1/guia-adaptacao-api-20261211.md), o [contrato do cliente](api-v1/contrato-cliente-atual.openapi.json) e o [mapa SQL](api-v1/mapeamento-persistencia-20261210.json). Os cadastros oficiais serão fornecidos pelo GMAIS. Imagens ficam no S3, sem tabela nova de fotos no SQL. A publicação do cliente não implanta essas adaptações no servidor.
