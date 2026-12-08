# Substituição das tabelas operacionais pelo padrão GMAIS

## Estado da transição

Em 08/12/2026, o usuário esclareceu que deseja transformar as tabelas utilizadas pelo aplicativo, preservando seus dados, em vez de manter duas estruturas permanentes. Informou também que o responsável pela API hospedada fará a adaptação dela.

As 16 tabelas `dbo` criadas na etapa anterior foram [retiradas por autorização do usuário](retirada-estrutura-gmais.md), após confirmar que estavam vazias e sem dependências das tabelas operacionais. As 19 tabelas operacionais continuam atendendo à API. O cadastro de frotas recebeu [oito projeções calculadas com valores simples](colunas-simples-frotas.md), mantendo os JSONs para compatibilidade de gravação. A migração de dados e a substituição das tabelas em uso **não foram executadas**. O código disponível em `sqlserver/server.mjs` implementa a API local anterior; não comprova acesso ao código ou ao processo de publicação da API oficial `gmaiserp-api.gmais-sistemas.com.br`.

Este documento é o roteiro de preparação para a troca coordenada. Não é uma migração aplicada nem uma instrução para renomear tabelas manualmente.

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

> Vamos substituir as tabelas atuais do APP_ABENCOADA pelo padrão do GMAIS, preservando os dados. A estrutura paralela vazia foi retirada, e a troca das tabelas em uso ainda não foi feita. Preciso combinar com você os campos que a API vai usar, empresa/filial, situações e destino dos movimentos, inclusive os campos próprios do app. Com esse mapeamento e a API adaptada, fazemos a migração e testamos juntos antes de retirar as tabelas antigas.
