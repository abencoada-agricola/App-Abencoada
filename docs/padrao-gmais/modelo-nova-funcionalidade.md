# Especificação de dados para nova funcionalidade

Usar junto ao [padrão de construção](padrao-construcao.md). Documento de projeto; não executar alterações a partir de campos ainda não definidos.

## Finalidade e escopo

- Funcionalidade e resultado esperado:
- O que é cadastro, movimento, detalhe, histórico, associação ou parâmetro:
- Empresa, filial, conta e perfil que podem acessar:
- Fonte oficial da informação e direção da integração:
- Evidências do ERP consultadas e data; somente estrutura ou confirmação funcional:

## Entidades e nomes

| Entidade | Tabela proposta | Prefixo | Referência no ERP | Confirmação ou hipótese |
| --- | --- | --- | --- | --- |
| A definir | A definir | A definir | A definir | A definir |

## Dicionário de campos

| Campo SQL | Finalidade e unidade | Tipo e tamanho | NULL e default | PK ou FK e escopo | CHECK e domínio | Campo HTTP | Correspondente ERP |
| --- | --- | --- | --- | --- | --- | --- | --- |
| A definir | A definir | A definir | A definir | A definir | A definir | A definir | A definir |

Não preencher automaticamente códigos de empresa/filial ou situação para satisfazer NOT NULL. Para campos externos, confirmar identidade completa, tipo, unidade e normalização. Diferenciar atributos próprios, snapshots históricos e referências a outro cadastro.

## Identidade e relacionamentos

- PK interna e forma de geração:
- Chave única de negócio e escopo:
- Vínculos externos e mapa de códigos do app/ERP:
- FKs declaradas e ações de exclusão/alteração:
- Vínculos candidatos ainda não confirmados:
- Cabeçalho, itens, ordem e versão de questionário ou documento:

## Regras e manutenção

- Estado, transições e significado dos indicadores:
- Datas de evento, cadastro, alteração e responsáveis:
- Precisão, arredondamento e fuso:
- Índices e consultas que os justificam:
- Retenção, remoção lógica, restauração e auditoria:
- Regras de arquivo e S3 quando aplicável:

## API e sincronização

- Rotas, contrato e compatibilidade com Android/site:
- Permissões e isolamento por conta/empresa:
- Versão esperada e leitura do estado final após triggers:
- Fronteira de transação e rollback:
- Chave de idempotência, recibo e reenvio offline:
- Falha entre SQL, arquivo e serviço externo:

## Migração e critérios de aceite

- Nova migração ordenada; não editar migração aplicada:
- Backup e recuperação:
- Conversão sem truncar texto, arredondar valores ou trocar identidades:
- Conferência de dados, FKs, CHECKs, defaults, índices e permissões:
- Testes de fluxo normal, histórico, falta de permissão, resposta perdida e duas requisições concorrentes:
- Versão da API adaptada e forma de publicação/reversão:
- Definições pendentes que impedem a liberação:

Não alterar o GMAIS nem copiar seus registros como parte automática da criação da feature.

## Revisão conforme o padrão unificado

Consultar o [guia de desenvolvimento](../padrao-desenvolvimento.md) e o [glossário](../glossario.md).

- Evidência: observado em catálogo, hipótese ou confirmado pelo responsável?
- Reutilização: qual estrutura existente foi avaliada antes de criar outra?
- Contrato: consumidores afetados, compatibilidade offline e limites Unicode/números?
- Validação: quais testes serão executados e quais dependem da API real?
- Arquivos: S3, sem tabela de fotos ou metadados SQL nesta etapa.
- Entrega: documentação preparada, SQL aplicado e API publicada são estados distintos.
