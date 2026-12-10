> **Atualização após a aplicação de 10/12/2026:** o APP_ABENCOADA já usa a [persistência padronizada atual](api-v1/persistencia-20261210.md), com 24 tabelas e 270 colunas. Os relatos anteriores de nomes e propostas neste arquivo permanecem históricos. O padrão estrutural do ERP continua como referência, sem acesso ou cópia de dados na execução da migração.

# Substituição das tabelas operacionais pelo padrão GMAIS

## Estado da transição

Em 08/12/2026, o usuário esclareceu que deseja transformar as tabelas utilizadas pelo aplicativo, preservando seus dados, em vez de manter duas estruturas permanentes. Informou também que o responsável pela API hospedada fará a adaptação dela.

As 16 tabelas `dbo` criadas como referência foram [retiradas por autorização do usuário](retirada-estrutura-gmais.md). Em seguida, após autorização explícita para remover o JSON mesmo exigindo adaptação da API, foi aplicada a [conversão relacional dos 16 campos JSON](api-v1/armazenamento-relacional.md). As 19 tabelas originais foram preservadas e cinco tabelas de detalhes foram acrescentadas. Estado atual: 24 tabelas, 269 colunas, zero campos JSON antigos e zero colunas calculadas. A API hospedada ainda não foi adaptada; o login após a conversão respondeu HTTP 503.

Este documento conserva o roteiro e as correspondências da integração completa com o GMAIS, ainda pendentes. A substituição do armazenamento JSON foi efetivamente aplicada e está descrita no dicionário acima. O código disponível em `sqlserver/server.mjs` é do backend local anterior, não o código confirmado da API hospedada.

## Requisito confirmado: substituir o armazenamento JSON

O usuário esclareceu que o JSON armazenado deve ser substituído pela forma relacional usada no GMAIS. Não basta ocultar os campos, apresentar uma consulta diferente ou extrair colunas calculadas. O destino deve conter campos graváveis com tipos definidos e tabelas de detalhes para conjuntos repetidos. O armazenamento definitivo não deve manter uma cópia JSON como fonte dos dados de negócio.

O login existente deve ser preservado. Esta mudança trata do armazenamento SQL; o formato HTTP das mensagens da API é uma interface distinta. Não foi solicitado mudar senhas, credenciais SQL, contas, sessões ou eliminar os dados de permissões.

### Cobertura exigida para a migração

| Campos JSON atuais | Representação relacional necessária |
| --- | --- |
| `fleets.meter_fields` | Indicadores de KM, motor e elevador em campos `bit`, preservando a regra por tipo de veículo. |
| `fleets.gmais_readings` | Leituras numéricas, origem, data e indicação dos medidores simulados em campos próprios. Não perder `simulatedFields` nem promover referências de teste a dados oficiais. |
| `fleets.tank_reference` | Capacidade de referência, origem, observação, indicação manual e datas em campos próprios; preservar metadados existentes. |
| `members.permissions` | Permissões por função em colunas ou relação usuário/função. Preservar cada autorização e o perfil. |
| `diesel_checklist_templates.questions` | Itens de pergunta por frota e versão, com identificador, texto e ordem. |
| `diesel_checklists.answers`, `resolutions` | Respostas e resoluções em detalhes vinculados ao checklist e à pergunta histórica. |
| `records.measured_fields`, `previous_readings` | Indicadores, leituras anteriores, data e vínculos históricos em campos próprios. |
| `settings.value` | Parâmetros tipados e suas regras, sem um recipiente genérico de JSON. |
| `reference_corrections.before_value`, `after_value` | Estado anterior/posterior da entidade corrigida em estrutura de auditoria tipada. Preservar versões, responsável e motivo. |
| `removed_members.member_data` | Estado do membro e de suas permissões preservado em campos/relações próprios para restauração. |
| `user_access_audit.previous_access`, `new_access` | Estado anterior/posterior de perfil, permissões e remoção em estrutura de auditoria. |
| `submissions.warnings` | Detalhes de avisos vinculados ao recibo, preservando a ordem e a informação devolvida. |

Esses são 16 campos com validação JSON no inventário SQL. A lista não define novos nomes de tabelas oficiais do ERP. Os nomes finais, comprimentos, nulabilidade, cardinalidades e vínculos devem constar no contrato da API adaptada. Não usar uma tabela genérica de pares chave/valor como substituição aparente da modelagem de negócio.

### Condições para executar a troca

1. O responsável pela API deve implementar as consultas e gravações para esse modelo e disponibilizar a versão para homologação. O checkout atual não contém o código confirmado dessa API hospedada.
2. Preparar a migração que copia os dados para campos/relações tipados, valida equivalência e converte as oito projeções calculadas de frota em valores graváveis. Remover diretamente os JSONs atuais invalidaria essas projeções, restrições, funções e trigger.
3. Homologar gravação, leitura, auditoria, restauração de usuário, checklist, recibo e reenvio offline. Preservar a ordem das listas, distinção entre NULL e ausência quando relevante, precisão e fuso. Propriedades desconhecidas precisam ser mapeadas antes da retirada; não devem ser descartadas silenciosamente.
4. Aplicar a migração e publicar a API de forma coordenada. Retirar os campos JSON e suas dependências somente após conferir os dados e a recuperação.

As condições acima registram o roteiro inicialmente proposto. O usuário posteriormente autorizou expressamente remover os JSONs e prosseguir, ciente da necessidade de adaptar a API. A conversão foi aplicada com backup verificado e conferência dos valores. As oito projeções calculadas foram substituídas por campos graváveis. A etapa externa ainda pendente é a adaptação e homologação da API; não considerar o aplicativo operacional apenas pela migração do banco.

## Correspondências verificadas

O [diagnóstico de transição](../sqlserver/diagnostics/gmais-transition.sql) consulta estrutura e resultados agregados. Ele não altera os bancos nem devolve senhas, tokens ou registros operacionais.

A consulta de 08/12/2026 encontrou correspondência numérica única, por código, para todas as frotas, materiais e locais atualmente cadastrados no app. Essa correspondência é uma evidência para revisão; não substitui o vínculo explícito de empresa/filial nem confirma que os demais atributos tenham o mesmo significado.

| Origem operacional | Destino de referência | Tratamento necessário |
| --- | --- | --- |
| `app.fleets.id` | `FROTAS.Empcod, FroCod` | Validar a empresa encontrada, preservar o identificador textual original e os vínculos históricos/offline. Não usar somente `FroCod` como chave global. |
| `app.fleets.model` | `MODELO.ModCod` / `FROTAS.ModCod` | O valor atual não corresponde diretamente ao código numérico do modelo. Usar correspondência confirmada, sem converter descrição em código nem atribuir um modelo arbitrário. |
| `app.fleets.name`, `type` | Extensão do cadastro da frota | Não substituir automaticamente a descrição do app por uma descrição de modelo ou placa. |
| `active`, `meter_fields`, `gmais_readings` | Situação e configuração da frota/modelo + extensão do app | Confirmar `FroSta`, `FroOpe`, `ModDis`, `ModOdoAdi` e a origem oficial das leituras. Não converter booleanos em códigos de situação sem dicionário. |
| `tank_capacity`, `tank_reference`, `reference_version`, `is_test` | Extensão do app vinculada à frota | Preservar capacidade em litros, origem, versão e contexto de teste. `FroCapKg` e `FroCapM3` não são equivalentes automáticos. |
| `app.diesel_materials.material_code` | `MATERI.MatCod` | Confirmar o vínculo e a unidade `UniCod`; preservar o código textual original quando houver formatação relevante. |
| `app.diesel_locations.local_code` | `LOCEST.Empcod, FilCod, LocCod` | Confirmar empresa/filial. O vínculo do app inclui material; a PK de `LOCEST` não inclui material. |
| Leituras e versões de `app.diesel_locations` | Estrutura de material/local e extensão do app | Não transferir uma leitura por material/local para um único campo do local sem considerar sua cardinalidade. |
| `app.records` | Documento/item de abastecimento + extensão do app | Definir `Empcod`, `FilCod`, `SaiDoc`, `SaiSta`, `SaiSeq`, material, local e frota. Confirmar uso de `DOCSAI`/`DOCSIT` pelo provedor. |
| `engine`, `elevator`, `km`, leituras da bomba e litros | Leituras do item/histórico + extensão do app | Confirmar unidade, correspondência e arredondamento. Preservar valores originais em `decimal(28,8)` até validar conversão para escala 4. |
| `app.diesel_operations` | Destinos distintos por tipo de operação | Não mover toda a tabela para `TRALOC`: ela também representa ocorrências e outras operações. Separar pela finalidade e preservar a identidade da operação. |
| `app.diesel_checklist_templates`, `app.diesel_checklists` | Tabelas próprias do app no padrão acordado | Manter versões, respostas, resoluções e vínculo com a frota. Não há correspondência funcional confirmada com uma tabela do ERP. |
| `app.members`, `app_auth.users`, `app_auth.sessions` | Autenticação e permissões próprias do app | Manter IDs, hashes, exigência de troca de senha, validade e permissões. Usuário do aplicativo não equivale automaticamente a login SQL ou usuário ERP. |
| `app.settings` | Configurações próprias do app | Preservar significado e valores; não atribuir correspondência a parâmetros do ERP sem confirmação. |
| `private.diesel_devices`, `private.diesel_occurrence_photos` | Extensões privadas do app | Preservar credenciais de dispositivos e vínculos das fotos existentes. Não há implementação de fotos de frotas nesta mudança. |
| `private.login_attempts`, `private.removed_members`, `private.record_control_audit`, `private.user_access_audit` | Segurança e auditoria próprias do app | Preservar trilhas, chaves, datas e acesso restrito. |
| `private.submissions`, `private.reference_corrections` | Idempotência e correções próprias do app | Preservar chaves compostas, digest do comando, recibos e versões de referência. Não recalcular comandos pendentes nem trocar UUIDs. |

As estruturas próprias do aplicativo também devem seguir a convenção de nomes aprovada com o provedor. Copiar a estrutura de uma tabela do ERP não cria equivalência funcional para autenticação, checklist ou idempotência.

## Definições que o responsável pela API precisa devolver

1. A relação final de tabelas/colunas que a nova API consultará, incluindo o destino dos campos exclusivos do app.
2. Empresa/filial e correspondências externas aprovadas; dicionário de situação e medidores; destino de cada tipo de movimento e regra de numeração dos documentos.
3. Precisão das quantidades e leituras, tratamento de datas/fuso e origem oficial da Frente de Trabalho.
4. Versão da API adaptada, ambiente de homologação e procedimento de publicação/reversão para a troca.

As definições não estão confirmadas pelo simples acesso às tabelas nem pela documentação HTTP da API.

## Aplicação da migração

Com o contrato acima fechado, uma **nova migração ordenada** deverá transformar os dados existentes e validar o resultado. A migração estrutural já aplicada não deve ser editada.

- Ensaiar a conversão com dados controlados e testar login, permissões, quatro operações, recibos, correções e reenvios offline.
- Fazer backup recuperável e suspender gravações durante a troca, conforme o procedimento do provedor.
- Migrar preservando identidades e vínculos. Conferir contagens, valores, relacionamentos, restrições, índices e os efeitos das quatro triggers e das funções existentes.
- Publicar a API adaptada e homologar pelo app e pelo site. Um teste de login isolado não comprova que as gravações estão corretas.
- Retirar as tabelas antigas somente após validação e definição de recuperação. Não manter cópias operacionais independentes como solução permanente.

Até essa troca, os celulares e navegadores devem manter rascunhos, filas e recibos. Não limpar dados nem reinstalar o app para contornar incompatibilidades.

## Mensagem para o responsável pela API

> O APP_ABENCOADA foi convertido para guardar os dados em colunas e tabelas relacionais. Os campos JSON foram removidos, com dados preservados e backup verificado. A API atual precisa ser adaptada para esses campos e tabelas de detalhes; o login está retornando 503. O dicionário com o mapeamento está no GitHub. Depois da adaptação, precisamos testar login, permissões e as operações do app. A integração dos códigos oficiais do GMAIS continua sendo uma etapa própria.
