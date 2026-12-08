# Migração estrutural para o padrão GMAIS

## Situação atual

Este é o registro histórico da criação. As 16 tabelas abaixo foram posteriormente [retiradas por autorização](retirada-estrutura-gmais.md). Depois, os campos JSON do app foram [convertidos em armazenamento relacional](api-v1/armazenamento-relacional.md), incluindo campos graváveis de frota. Estado atual: 24 tabelas, 269 colunas e API hospedada aguardando adaptação, com login verificado em HTTP 503. A integração completa dos códigos e processos do ERP continua pendente.

Os comandos de criação abaixo são históricos. O runner bloqueia recriação após a retirada; uma nova estrutura exige uma nova migração com o mapeamento aprovado.

## Etapa aplicada em 08/12/2026

O APP_ABENCOADA recebeu 16 tabelas de negócio no schema `dbo`, com 778 colunas correspondentes à estrutura consultada no GMAIS_ABENCOADA. Foram reproduzidos nomes e ordem dos campos, tipos, tamanhos, precisão, escala, nulabilidade, collations, chaves primárias e índices das tabelas selecionadas, além da FK entre `FROODO` e `FROTAS`.

| Grupo | Tabelas criadas |
| --- | --- |
| Empresa e filial | `EMPRES`, `FILIAL` |
| Frota e modelo | `FROTAS`, `MODELO` |
| Unidade e material | `UNIDAD`, `MATERI` |
| Localização da frota | `LOCALI`, `FROLOC` |
| Local do material | `LOCEST` |
| Histórico de medidores | `FROODO` |
| Documentos e itens | `DOCSAI`, `DOCSIT` |
| Transferências | `TRALOC` |
| Saldos | `SALMAT`, `MATLOC`, `MATDIA` |

Na conclusão daquela etapa, as novas tabelas estavam vazias e o banco passou temporariamente a conter 35 tabelas. Os dados operacionais permaneceram nas 19 tabelas existentes em `app`, `app_auth` e `private`, utilizadas pela API. As estruturas paralelas foram posteriormente retiradas conforme o registro acima.

Esta etapa padroniza a estrutura. A conclusão da transição exige a carga dos cadastros e movimentos, a correspondência dos identificadores internos e externos e a atualização das consultas da API. As regras e o roteiro de mapeamento estão no [guia de padronização](padronizacao-banco-gmais.md).

## Arquivos de implementação

- [Contrato estrutural](../sqlserver/gmais-schema-contract.json) com os metadados das 16 tabelas verificados na origem.
- [Migração ordenada](../sqlserver/migrations/20261208-gmais-business-schema.sql) com a criação das estruturas no APP_ABENCOADA.
- [Validação de esquema](../sqlserver/gmais-schema.mjs) que compara a estrutura física com o contrato.
- [Runner transacional](../sqlserver/migrate-gmais-schema.mjs) para simular, aplicar ou conferir a migração.
- [Verificação do SQL gerado](../scripts/generate-gmais-schema.mjs) para conferir a correspondência entre contrato e migração.
- [Teste de regressão](../tests/gmais-schema.mjs) com validações de destino, tipos, chaves, FK e detecção de divergências.

O contrato contém metadados de estrutura. Os nomes das constraints criadas recebem o prefixo `GMAIS` para permitir identificação determinística na nova base.

## Execução e conferência

Com a credencial protegida do APP_ABENCOADA configurada conforme o procedimento do ambiente, executar na raiz do repositório.

```powershell
node tests/gmais-schema.mjs
node scripts/generate-gmais-schema.mjs
node sqlserver/migrate-gmais-schema.mjs --dry-run
node sqlserver/migrate-gmais-schema.mjs
node sqlserver/migrate-gmais-schema.mjs --check
```

`--dry-run` cria e valida as tabelas dentro de uma transação, reaplica o script para conferir idempotência e reverte a transação. Sem argumento, a aplicação confirma a transação após a validação física. `--check` realiza consultas de conferência.

O runner usa a conexão protegida já suportada pelo projeto. Senhas e arquivos de credencial ficam sob a configuração local do ambiente.

## Proteções da migração

- O script exige o contexto `APP_ABENCOADA` e uma transação ativa.
- Um bloqueio de aplicação serializa a execução da migração.
- Cada tabela recebe uma propriedade com versão e hash do contrato estrutural.
- Um objeto preexistente sem a assinatura esperada interrompe a execução.
- A validação verifica as 778 colunas, as chaves, os índices e a integridade da FK antes do commit pelo runner.
- A reexecução reconhece as estruturas já criadas e confere sua forma atual.
- O gerador confere a migração existente. Mudanças de contrato após a aplicação exigem uma nova migração ordenada.

## Evidências de validação

Em 08/12/2026, foram realizadas as seguintes verificações no APP_ABENCOADA.

1. Criação em transação, conferência das 16 tabelas e 778 colunas, segunda execução aprovada e rollback confirmado.
2. Simulação de colisão com um objeto incompatível, interrupção esperada e rollback das criações parciais, com zero tabelas de teste persistidas.
3. Aplicação efetiva e comparação dos dados das 19 tabelas anteriores por contagem e hash SHA-256 calculado no servidor, com ordenação por chave primária. As comparações não apresentaram divergências antes do commit.
4. Conferência posterior das 16 novas tabelas vazias e da distribuição dos schemas, totalizando 35 tabelas.
5. Login e carregamento do catálogo pela API retornaram HTTP 200 após a alteração estrutural.

Os testes da estrutura também detectaram e corrigiram a sintaxe de `COLLATE` durante a simulação. O teste de regressão passou a conferir a forma aceita pelo SQL Server.

## Próxima etapa da transição

O usuário confirmou que o resultado desejado é substituir as tabelas em uso, preservando os dados, e informou que o responsável pela API fará a adaptação dela. O [roteiro de transição das tabelas existentes](transicao-tabelas-gmais.md) registra as correspondências verificadas e as definições necessárias para executar essa troca. A criação aditiva acima não concluiu essa substituição.

O responsável pela integração deverá definir as correspondências dos dados existentes, o escopo de empresa/filial, os códigos de situação e a representação dos medidores. Com esse mapeamento, preparar uma nova migração de dados e a alteração coordenada da API, preservando UUIDs, recibos, auditoria e pendências offline.

O catálogo oficial da Frente de Trabalho e sua equivalência com as localizações de frota continuam sujeitos à confirmação da origem indicada pelo usuário. A sincronização automática dos cadastros e o processamento de saldos precisam de regras próprias acordadas com o provedor.
