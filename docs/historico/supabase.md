# Funcionamento anterior com Supabase

Antes da API HTTPS atual, Android e painel utilizavam PostgreSQL no Supabase, autenticação Supabase Auth, funções RPC e uma função de login no servidor. Essas funções conferiam permissões, leituras e gravações; o celular mantinha rascunhos e fila offline com controle de duplicação.

Essa implementação foi retirada do código atual, das dependências, dos builds e dos testes. O código completo das etapas anteriores permanece no histórico Git. Não reinstalar esse modelo no banco atual.

Hoje Android e painel usam somente a API HTTPS. O banco definido é APP_ABENCOADA no SQL Server; fotos são destinadas ao S3 pela API. Os cadastros oficiais serão fornecidos pelo GMAIS. O [guia atual](../api-v1/guia-adaptacao-api-20261211.md) orienta a adaptação do servidor.

Rascunhos e filas existentes não foram apagados. O Android bloqueia a troca de conexão quando encontra pendências incompatíveis; o painel preserva registros de versões anteriores sem reenviá-los para outro servidor. A recuperação dessas pendências deve ser planejada antes de substituir uma instalação que ainda as contenha.
