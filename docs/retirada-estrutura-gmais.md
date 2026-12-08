# Retirada das tabelas vazias criadas como referência GMAIS

Atualização posterior: o [armazenamento JSON foi convertido para o modelo relacional](api-v1/armazenamento-relacional.md), com autorização explícita. O estado atual é de 24 tabelas e 269 colunas, incluindo cinco tabelas de detalhes necessárias. A API hospedada aguarda adaptação e o login verificado respondeu HTTP 503. O relato de retirada abaixo descreve a etapa anterior.

## Resultado aplicado em 08/12/2026

Após a revisão de necessidade, o usuário autorizou remover somente as 16 tabelas vazias da etapa estrutural. A retirada foi aplicada no APP_ABENCOADA, preservando as 19 tabelas operacionais existentes e seus dados. O GMAIS_ABENCOADA não foi alterado.

| Retiradas do schema `dbo` | |
| --- | --- |
| Cadastros de referência | `EMPRES`, `FILIAL`, `MODELO`, `UNIDAD`, `LOCALI`, `MATERI`, `LOCEST`, `FROTAS` |
| Histórico | `FROLOC`, `FROODO` |
| Documentos e transferências | `DOCSAI`, `DOCSIT`, `TRALOC` |
| Saldos | `SALMAT`, `MATLOC`, `MATDIA` |

O banco voltou a ter **19 tabelas e 158 colunas**: nove tabelas em `app`, duas em `app_auth` e oito em `private`. São tabelas de um único banco; nenhum banco de dados foi excluído.

## Motivo

As 16 tabelas estavam vazias, sem triggers, sinônimos, permissões diretas específicas ou dependências SQL das estruturas operacionais. A única FK entre elas era a de `FROODO` para `FROTAS`. Elas não forneciam os dados atuais do app.

`SALMAT`, `MATLOC` e `MATDIA` representam estruturas de estoque do ERP, cuja replicação não é requisito das funções atuais do aplicativo. `LOCALI`, `FROLOC` e `FROODO` dependem da escolha das fontes e dos históricos. As demais são possíveis referências de integração, não uma lista de tabelas obrigatórias para a implementação do app.

O catálogo SQL não revela consultas dinâmicas de serviços externos. O código da API hospedada não está disponível neste checkout para confirmar todas as suas consultas. A conferência da API após a retirada é uma verificação de acesso e catálogo, sem comprovar todos os fluxos de gravação.

## Migração e proteções

A [nova migração ordenada](../sqlserver/migrations/20261208-retire-empty-gmais-schema.sql) exige contexto APP_ABENCOADA, transação explícita, bloqueio de aplicação e assinatura da criação original. Confere as 16 tabelas antes de removê-las, mantendo bloqueios contra gravações durante a conferência.

A execução é interrompida se houver dados, tabela ausente ou sem assinatura, dependências SQL, FK externa, trigger, permissão específica ou sinônimo. A remoção segue a ordem inversa da criação, respeitando a FK interna.

Uma propriedade do banco registra `Abencoada.Gmais.Retired`. O runner de criação anterior verifica essa propriedade e bloqueia a recriação acidental. A migração original permanece imutável como histórico. Uma eventual estrutura nova exige outra migração e o mapeamento final aprovado; os comandos antigos de criação não devem ser reaplicados.

## Validação realizada

- Inserção sintética em uma tabela dentro de transação: a retirada foi bloqueada por existência de dados; rollback confirmado.
- Criação de uma view dependente dentro de transação: a retirada foi bloqueada; rollback confirmado.
- Retirada completa em simulação, reexecução idempotente e comparação dos dados das 19 tabelas por SHA-256, calculado no servidor com ordenação por chave primária; rollback confirmado.
- Aplicação efetiva, conferência dos mesmos hashes antes do commit e total final de 19 tabelas. Os hashes e os registros não foram exportados para arquivos nem publicados.
- Login e catálogo bootstrap pela API oficial após a retirada retornaram HTTP 200; encerramento da sessão diagnóstica retornou HTTP 204. Não foram enviados movimentos operacionais nesse teste.

## O que continua pendente

Esta retirada corrige a estrutura paralela sem uso. As tabelas operacionais ainda mantêm os nomes e o formato anteriores. A [substituição pelo padrão GMAIS](transicao-tabelas-gmais.md) continua dependendo do mapeamento de dados e da adaptação coordenada da API pelo responsável por ela.

No SQL Server Management Studio, atualizar o nó **Tabelas** para retirar os objetos removidos da lista.
