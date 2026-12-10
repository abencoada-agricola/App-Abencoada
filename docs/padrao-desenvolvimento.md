> **Modelo conjunto dos bancos:** GMAIS é a origem dos cadastros oficiais; o APP_ABENCOADA é complementar. Consulte a [revisão de responsabilidades e simplificações](api-v1/modelo-conjunto-gmais-20261210.md). Integração ainda não implementada. Nesta revisão não houve acesso ou importação do GMAIS, alteração física de tabelas nem exclusão de dados.

# Padrão de desenvolvimento do APP Abençoada

Aprovado em 10/12/2026. O GMAIS_ABENCOADA é a referência principal de modelagem do negócio. Este guia aplica práticas úteis de simplicidade, vocabulário compartilhado e revisão ao projeto; não instala plugins, hooks ou serviços e não autoriza alterações no ERP.

## Referências e prioridade

1. Instruções do usuário e regras vigentes do projeto.
2. Estrutura GMAIS já documentada e significado do negócio confirmado pelo responsável.
3. Contratos do app/API e invariantes de dados existentes, que precisam ser preservados durante mudanças.
4. Práticas externas selecionadas, adaptadas a este contexto.

Quando houver conflito entre referência ERP e contrato do app, registrar a diferença e o plano de compatibilidade antes de implementar. Não impor uma conversão que perca dados. O catálogo comprova estrutura, não comportamento de tela ou destino oficial de uma integração.

Usar o [padrão estrutural](padrao-gmais/padrao-construcao.md), o [caderno de referências](padrao-gmais/referencias-app.md) e o [modelo de especificação](padrao-gmais/modelo-nova-funcionalidade.md). Os levantamentos desses documentos são históricos; este trabalho documental não fez novas consultas ao GMAIS e não confirma o estado atual do servidor.

## Modelar como o GMAIS, com finalidade clara

Separar cadastro, movimento, detalhe, associação, parâmetro e histórico. Antes de criar tabela, justificar sua função e procurar uma estrutura já existente que atenda ao caso. Não criar cópias do mesmo cadastro ou centenas de tabelas vazias para imitar o ERP.

Escolher nome de tabela compreensível em português e prefixo consistente dos atributos próprios. Reutilizar nomes de chave nos relacionamentos; essa repetição é necessária. Qualificar origem e destino quando houver dois papéis. Exemplos estruturais observados: FROTAS/Fro, MODELO/Mod, MATERI/Mat; Empcod e FilCod definem escopo em diversas entidades. Não inventar que nomes novos do app já existem no ERP.

Definir identidade interna, código externo e escopo separadamente. Um código de frota isolado pode não ser único entre empresas. Códigos textuais com letras ou zeros à esquerda permanecem texto no contrato; uma chave numérica interna não os substitui automaticamente. Confirmar a chave completa de integração antes de implementá-la.

## Decidir cada campo

| Pergunta | Regra de decisão |
| --- | --- |
| É código, quantidade ou descrição? | Registrar finalidade, unidade e exemplos fictícios antes do tipo. |
| Precisa de fração? | int/smallint somente para inteiros na faixa; decimal com precisão e escala justificadas para quantidades e leituras. Não reduzir escala silenciosamente. |
| É verdadeiro/falso? | bit para dois estados reais; domínio explícito para estados múltiplos. |
| Qual tamanho do texto? | Considerar contrato, conteúdo existente, entradas futuras e Unicode; evitar MAX sem justificativa e limites arbitrários. |
| NULL e zero significam o quê? | Documentar ausência, desconhecido e valor real; não inventar defaults de negócio. |
| Qual data? | Distinguir evento, captura, recebimento e alteração; registrar fuso e conversão. |
| É vínculo? | Compatibilizar tipo, escopo, FK e regra de exclusão; manter histórico e snapshots necessários. |

nvarchar mede unidades UTF-16; alguns caracteres usam duas unidades. Se o contrato limita caracteres Unicode, explicar e testar a correspondência com a capacidade física. Não copiar char, money, collations ou triggers legadas apenas por semelhança. Índices precisam de uma consulta justificadora. Cada campo novo deve ter descrição e correspondência no mapeamento SQL/API/ERP, ou indicação explícita de que é exclusivo do app.

## Vocabulário do negócio

Manter o [glossário](glossario.md) ao resolver novos conceitos. Evitar sinônimos para a mesma entidade e o mesmo nome para conceitos diferentes. O glossário explica o negócio; tipos físicos, rotas e detalhes técnicos ficam no dicionário/mapeamento. Campo sugerido por semelhança de nome não é correspondência confirmada.

## Implementar com simplicidade

Entender primeiro o fluxo e seus consumidores. Reutilizar estruturas do projeto; depois recursos da plataforma ou biblioteca padrão; depois dependências instaladas. Uma dependência nova exige benefício concreto e manutenção compatível. Não criar abstrações, configurações ou funções futuras sem necessidade atual.

Simplicidade não elimina validação, permissões, tratamento de falhas, acessibilidade, auditoria ou proteção contra perda de dados. Não apagar tabela apenas por estar vazia. Registrar quem usa a estrutura e o efeito de retirá-la; recibos, sessões, credenciais de dispositivos e trilhas de auditoria têm função mesmo sem registros.

Imagens ficam no S3. Não gravar imagem, base64 ou arquivo no SQL e não criar tabela de fotos ou metadados SQL nesta etapa. A API deverá definir vínculo e autorização de acesso ao objeto, inclusive falhas entre serviços. Essa diretriz não significa que a integração S3 já esteja implementada.

A proibição de JSON para persistência de campos de negócio não proíbe JSON no protocolo HTTP ou nos arquivos técnicos de documentação. Cadastros e detalhes relacionais devem ser modelados com colunas/tabelas e tipos definidos.

## Fluxo de mudança

1. Definir o resultado e consultar Graphify para relações de código; recuperar decisões locais quando necessário.
2. Consultar a referência estrutural documentada do GMAIS. Nova leitura do ERP precisa estar no escopo autorizado; não executar rotinas nem copiar registros como parte automática desse processo.
3. Preencher a especificação: entidades, prefixos, campos, chaves, unidades, limites, permissões e pendências.
4. Enumerar impactos em SQL, API, Android, site, filas offline, testes e documentação. Explicar as alterações antes da publicação quando solicitado pelo usuário.
5. Criar migração nova e ordenada. Para alteração de dados/esquema: backup verificável, preflight, simulação com rollback e conferência de preservação. Nunca modificar migração já aplicada para alterar produção.
6. Atualizar mapeamento e limites da API junto com a mudança. Diferenciar código local preparado de API hospedada efetivamente adaptada.
7. Executar verificações proporcionais ao risco e registrar resultados e limites. Atualizar Graphify após mudanças de código, sem conexão ao banco ou serviços externos na geração.
8. Atualizar README, docs/changes.md e desenvolvimento quando aplicável. Publicar somente o escopo autorizado, com autoria Git do usuário.

## Critérios de aceite

| Área | Evidência necessária quando afetada |
| --- | --- |
| Dados e limites | Sem truncamento, arredondamento indevido ou troca de identidade; Unicode e valores de fronteira; preservação conferida. |
| Transação e concorrência | Rollback em falha parcial, versão final após triggers, rejeição de versão antiga. |
| Offline | Reenvio idempotente, resposta perdida e recibo; preservar rascunhos e registros pendentes. |
| Segurança | Autorização por perfil/empresa, consultas parametrizadas, segredos fora de código e documentação. |
| Contrato | Mesmo significado entre campos SQL, DTOs e telas; compatibilidade com versões existentes ou transição explícita. |
| Entrega | Distinguir teste SQL, teste HTTP sintético, API real, emulador e aparelho físico. Push não comprova APK publicado. |

Revisar o fluxo completo, incluindo consumidores fora do diff. Fazer testes do comportamento e riscos reais; não criar testes que apenas repitam a implementação. Alterações exclusivamente documentais exigem conferir links, coerência e escopo, sem executar migrações para validá-las.

## Práticas externas selecionadas

| Fonte | O que adotamos | Adaptação local |
| --- | --- | --- |
| [Ponytail](https://github.com/DietrichGebert/ponytail/blob/main/skills/ponytail/SKILL.md) | Reutilização, solução simples e completa, revisão dos consumidores e preservação de validações. | Não perseguir menor número de linhas; dados, offline e regras do GMAIS prevalecem. Nenhum modo global ou hook instalado. |
| [Matt Pocock — domain-modeling](https://github.com/mattpocock/skills/blob/main/skills/engineering/domain-modeling/SKILL.md) | Vocabulário consistente, cenários concretos e decisões registradas quando relevantes. | Glossário de negócio separado do mapa físico. Evitar processo adicional sem benefício. |

As fontes foram consultadas em 10/12/2026. Este guia é uma síntese própria, não uma cópia ou instalação das skills. Atualizações externas não alteram automaticamente o padrão do projeto. Revisar futuras sugestões antes de incorporá-las.
