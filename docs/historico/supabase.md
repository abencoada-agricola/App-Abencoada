# Funcionamento anterior com Supabase

Referência histórica do modelo utilizado antes da migração para SQL Server. Não é uma configuração de implantação atual.

O aplicativo Android utilizava JavaScript e Capacitor. O painel era publicado no GitHub Pages, e o backend era PostgreSQL no Supabase, com autenticação Supabase Auth, funções RPC e uma função de login no servidor.

Os cadastros e movimentos ficavam em tabelas próprias; funções validavam usuário, permissões, leituras e gravações. O celular mantinha rascunhos e filas offline, reenviando registros com controle de duplicação. A integração com o GMAIS não estava ativa.

Hoje o Android e o painel oficiais utilizam a API HTTPS, cujo banco definido é APP_ABENCOADA no SQL Server. O [guia atual](../api-v1/guia-adaptacao-api-20261211.md) e o [contrato do cliente](../api-v1/contrato-cliente-atual.openapi.json) descrevem a adaptação necessária no provedor. Não reinstalar a estrutura Supabase no banco atual.

O código legado em supabase/ ainda participa de testes locais de compatibilidade, regras de negócio e preservação de filas. Sua presença no repositório não significa que o APK ou site oficiais se conectem a esse serviço. As definições completas de etapas anteriores permanecem no histórico Git.
