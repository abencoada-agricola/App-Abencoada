> **Atualização de 11/12/2026:** private.USUARIOS_REMOVIDOS foi retirada vazia, após backup verificado e testes com rollback. Estado atual: **22 tabelas e 250 colunas**, 13 FKs, 53 CHECKs, 31 índices e cinco triggers. Foram preservados os dados das 22 tabelas por SHA-256. As ações de remover/restaurar usuário e a consulta de removidos foram desativadas no cliente API v1; o provedor deve retirar os usos equivalentes na API hospedada. Não houve acesso ou alteração no GMAIS. A integração ERP continua pendente. Os trechos anteriores abaixo são históricos quando citam a tabela retirada.

# Banco do aplicativo em conjunto com o GMAIS

Revisão de 10/12/2026. Esta decisão substitui a avaliação anterior de que todos os cadastros seriam mantidos pelo aplicativo. Os cadastros virão do GMAIS, incluindo usuários, frotas, materiais e demais referências necessárias. O usuário também informou que a maior parte dos dados de acesso será disponibilizada a partir do GMAIS pela integração do provedor. O APP_ABENCOADA será complementar, preservando operações, referências locais e controles próprios do aplicativo.

## O que foi conferido e o que foi alterado

Foi feita nova revisão somente leitura das 23 tabelas do APP_ABENCOADA, por contagens e vínculos estruturais, e dos contratos e consumidores versionados no repositório. Foram usadas apenas referências estruturais do GMAIS já documentadas. Não houve conexão ao GMAIS, importação de seus registros, alteração de bancos, exclusão de dados ou mudança no aplicativo/API nesta revisão.

O banco continua com 23 tabelas e 268 colunas. A classificação abaixo descreve o desenho pretendido e condições de transição; não significa sincronização já implementada. O código da API hospedada é mantido pelo provedor e não está disponível para comprovar todos os consumidores.

## Divisão de responsabilidades

O GMAIS fornece os cadastros mestres e sua situação. A API consulta uma interface autorizada, valida e publica as referências necessárias ao app. As tabelas locais podem funcionar como projeções sincronizadas, mantendo identidade estável e dados necessários ao uso offline. Nenhum dado foi trazido nesta etapa.

O APP_ABENCOADA guarda abastecimentos, transferências, ocorrências, checklists, providências, recibos, auditoria, sessões e configurações próprias. A API pode montar os objetos HTTP a partir dessas estruturas. Os celulares continuam acessando HTTPS, sem credenciais SQL e sem acesso direto a qualquer banco.

O envio de movimentos do app ao GMAIS não está implementado. Será um fluxo separado de integração, com destino oficial, unidade, regras, confirmação e idempotência definidos. Não presumir escrita em ABASTECIMENTO, ABAAPLIC, DOCSAI ou TRALOC por semelhança de nome.

## Avaliação das 23 tabelas

| Tabela atual | Papel no modelo conjunto | Decisão e condição |
| --- | --- | --- |
| app.FROTAS | Referência sincronizada e complemento | Manter identidade interna e código público. GMAIS fornece cadastro e situação; configurações de medidores/tanque exigem origem por campo. |
| app.MATERIAIS | Referência sincronizada | GMAIS fornece código, descrição e unidade quando mapeados. Remover manutenção independente na API; manter a referência local. |
| app.LOCAIS_MATERIAIS | Referência sincronizada e complemento | Local/material autorizados vêm do ERP; leitura de registradora e versão podem ser do app. Não confundir local de estoque com frente de trabalho. |
| app.USUARIOS_PERFIS | Cadastro externo e autorização do app | Identidade e situação vêm do GMAIS; papéis e permissões do app precisam de regra própria ou mapeamento confirmado. Não permitir recriação independente do cadastro. |
| app_auth.USUARIOS | Autenticação do app | Manter contas e hashes até existir solução de identidade homologada. Receber cadastro do ERP não equivale a autenticar com sua senha. |
| app_auth.SESSOES | Segurança do app | Manter sessões e revogação; inativação sincronizada deve bloquear novos acessos e invalidar credenciais conforme regra definida. |
| private.USUARIOS_REMOVIDOS | Candidata à retirada após transição | A remoção/restauração independente deixa de fazer sentido com cadastro mestre no ERP. Preservar snapshots existentes até resolver o legado e adaptar API e telas. |
| app.FROTAS_MEDIDORES_SIMULADOS | Condicional ao modo de teste | Manter enquanto existir o modo de teste. Não sincronizar leituras simuladas para cadastros oficiais; não excluir por estar vazia. |
| app.ABASTECIMENTOS | Operação do app | Manter lançamentos, leituras, snapshots, identificação do autor e históricos. Destino no ERP depende de interface futura. |
| app.MOVIMENTOS | Operação do app | Manter transferências e ocorrências, sem duplicar os cadastros mestres. Retorno ao ERP ainda não implementado. |
| app.CHECKLIST_MODELOS | Configuração funcional do app | Manter versões dos modelos. Não há fonte ERP equivalente confirmada para substituir a estrutura. |
| app.CHECKLIST_PERGUNTAS | Configuração funcional do app | Manter perguntas e ordem por versão. |
| app.CHECKLISTS | Operação do app | Manter respostas de cabeçalho, autor e versão respondida. |
| app.CHECKLIST_RESPOSTAS | Histórico operacional | Manter respostas e textos históricos; não reconstruir pelo cadastro atual. |
| app.CHECKLIST_PROVIDENCIAS | Operação do app | Manter acompanhamento e resoluções. |
| app.CONFIGURACOES | Configuração do app | Manter regras específicas; não copiar parâmetros completos do ERP. |
| private.DISPOSITIVOS | Segurança e envio do app | Manter credenciais de dispositivo, inclusive revogação por inativação confirmada. |
| private.TENTATIVAS_LOGIN | Segurança do app | Manter controle de abuso no login. |
| private.ENVIOS_RECIBOS | Sincronização offline | Manter idempotência e confirmação por usuário/comando. |
| private.ENVIOS_AVISOS | Sincronização offline | Manter avisos para resposta estável em reenvios. |
| private.MEDIDORES_CORRECOES | Auditoria do app | Manter alterações de referências com antes/depois e versão final após triggers. |
| private.REGISTROS_AUDITORIA | Auditoria operacional | Manter remoção e restauração de movimentos; isso não é remoção de cadastro ERP. |
| private.USUARIOS_ACESSOS_AUDITORIA | Auditoria de autorização | Manter trilha de permissões e bloqueios; cadastro externo não elimina auditoria de acesso. |

## Simplificações recomendadas

1. Encerrar a manutenção independente de usuários, frotas e materiais no app quando a sincronização estiver homologada. API e telas deverão impedir que uma edição local sobrescreva campos cuja origem é o ERP. Essa proteção ainda não foi implementada.
2. Manter referências locais em FROTAS, MATERIAIS e LOCAIS_MATERIAIS em vez de apagá-las: há relacionamentos, históricos e necessidade de catálogo offline. Uma projeção sincronizada não é um segundo cadastro mestre.
3. Tratar USUARIOS_REMOVIDOS como candidata à retirada depois da transição, e não como requisito permanente. A situação e reativação do cadastro vêm do ERP. Arquivar/resolver os snapshots existentes, retirar dependências e homologar o novo bloqueio antes de excluir a tabela por nova migração.
4. Evitar descrições divergentes do material em MATERIAIS e LOCAIS_MATERIAIS. Primeiro fazer ambas derivarem da mesma origem; normalização física adicional exige conferir joins, contratos e dados. Não remover snapshots históricos de movimentos.
5. Manter metadados exclusivos do app apenas quando tiverem uso demonstrado. Modo de teste, capacidades e referências de medidor não podem ser eliminados antes de confirmar se o ERP fornece a mesma informação, com a mesma unidade e temporalidade.

Não há exclusão imediata segura demonstrada nesta revisão. A principal redução é de funções de manutenção duplicadas. Não criar tabelas ERP completas no app, tabelas vazias para futuras funções ou um segundo cadastro de modelo/empresa/filial sem necessidade comprovada.

## Chaves e correspondência por informação

As referências abaixo são estruturais, extraídas da documentação anterior, não leituras novas nem integração homologada.

| Informação | Referência estrutural documentada | O que falta confirmar |
| --- | --- | --- |
| Frota | FROTAS com chave Empcod e FroCod; MODELO com ModCod | Escopo, campos oficiais, situação, origem das leituras e ligação com FroId/FroCodApp |
| Material | MATERI com MatCod, MatDes, UniCod e MatSta | Disponibilidade por empresa, domínio da situação e conversão de unidades |
| Local de estoque | LOCEST com Empcod, FilCod e LocCod | Quais locais/material estarão disponíveis e origem da registradora |
| Usuário | Fonte mestre de identidade ainda não homologada; LOCUSER é associação por local | Tabela ou interface oficial, chave estável, situação e regra de autenticação |
| Empresa e filial | EMPRES com Empcod; FILIAL com Empcod e FilCod | Escopo autorizado por conta e isolamento no catálogo e nos movimentos |
| Frente de trabalho | LOCALI/FROLOC têm afinidade de localização/histórico | Cadastro e significado oficiais; não equiparar automaticamente a LOCEST |

O APP atual não possui um mapa externo de integração homologado para todas essas chaves e escopos. Antes da futura sincronização, especificar a correspondência estável entre origem, empresa/filial e chave do ERP e a identidade local, com unicidade. Campos/tabela de vínculo serão definidos depois de confirmar a interface; nada foi criado ou preenchido agora.

FroId permanece a chave interna; FroCodApp continua o código textual usado no HTTP, QR e comandos existentes. Não usar CAST para ligá-lo ao código do ERP, não relacionar por nome, e-mail ou placa como identidade única e não renumerar os códigos conhecidos pelos aparelhos. Uma mudança de e-mail não pode criar outro usuário ou transferir seus históricos.

Definir para cada campo quem é o dono: cadastro ERP, complemento do app ou snapshot histórico. Nome e situação cadastral seguem a origem confirmada; permissões, tanque, medidores e registradora exigem regra explícita quando houver divergência. Não sobrescrever leitura mais recente do app com referência antiga do ERP.

## Sincronização a implementar na API

Confirmar primeiro a interface autorizada do GMAIS, os cadastros oficiais, escopo, campos, frequência, volumes e política de atualização. Nesta etapa não executar consultas nem importações dessa interface. Não depender de uma leitura dos dois bancos em cada tela do celular.

A implementação futura deve validar um lote antes de aplicá-lo, atualizar sem recriar identidades e registrar apenas o necessário para rastrear origem, versão, resultado e falhas. Publicar catálogo consistente e separado por empresa/filial. Não inferir que DatAlt ou um contador isolado são suficientes para capturar toda mudança ou exclusão no ERP; o mecanismo incremental precisa de garantia do provedor.

Uma resposta parcial, página faltante, timeout ou filtro diferente não prova que um cadastro foi excluído. Não apagar ou inativar por ausência em lote incompleto. Processar inativações somente por informação oficial ou comparação de uma carga completa validada, com política acordada. Falha de sincronização mantém a última referência íntegra e exibe estado de atualização; não limpa catálogos nem pendências dos celulares.

Cadastros inativados deixam de estar disponíveis para novos lançamentos conforme a política acordada, mas permanecem identificáveis no histórico. Operações capturadas offline antes da inativação precisam de regra de aceite ou revisão; nunca descartar a fila automaticamente. O catálogo entregue ao app precisa distinguir referência válida, inativa e desatualizada de forma compatível com o contrato.

## Cadastro do usuário e autenticação

Diretriz informada: os dados de acesso virão majoritariamente do GMAIS. Não criar uma administração paralela desses dados no app. O contrato do provedor precisa detalhar quais atributos vêm da origem, quais exceções permanecem locais e quem valida a senha e emite/revoga sessões. Perfil e permissões não devem ser inventados ou ampliados pelo sincronizador. Esta revisão não comprovou um fluxo já implantado.

Receber um usuário do ERP não significa receber sua senha, sessão ou permissões do aplicativo. Não importar hashes ou presumir equivalência de algoritmos. Manter app_auth.USUARIOS, SESSOES e DISPOSITIVOS até haver identidade federada ou autenticação própria claramente definida e testada. Permissões do ERP só podem virar permissões do app por regra explícita.

A relação atual conta/perfil usa e-mail; ela é uma limitação para sincronizar mudanças cadastrais. Projetar vínculo estável com a identidade ERP, preservando o UUID local e seus movimentos, antes de trocar esse comportamento. Não alterar o vínculo no banco sem adaptar login, bootstrap e históricos.

No modelo desejado, não excluir e restaurar um cadastro ERP pelo app. Separar situação cadastral vinda da origem de bloqueio de acesso específico do app. A API deve aplicar revogação de sessão/credencial ao receber inativação confirmada; definir também a duração do acesso offline e como aparelhos sem conexão receberão a revogação. A reativação não deve recuperar permissões indevidas nem reativar automaticamente credenciais revogadas.

USUARIOS_REMOVIDOS permanece fisicamente durante a transição por conter a estrutura de restauração antiga. Só retirar depois de revisar seus registros, a política de retenção e as rotas/telas que ainda usam remove/restore. A auditoria de mudanças de acesso continua necessária mesmo após sua retirada.

## Alterações necessárias na API e no aplicativo

Preservar os caminhos e DTOs existentes quando possível. Aplicar no servidor a origem dos cadastros: bloquear operações de criação, importação manual, remoção/restauração ou edição de atributos oficiais depois da virada. Se permissões e complementos continuarem locais, expor somente essas alterações autorizadas. Esconder botões no site não substitui controle no servidor.

Rever POST /members, PATCH /members/{member_id}, rotas remove/restore e a provisão da conta, separando cadastro de autorização. Rever POST /fleets, /fleets/import e PATCH /fleets/{fleet_code}; dividir atributos ERP de complementos. Rever PUT do par local/material e as correções de leitura: uma correção de medidor é evento auditável, não edição livre de cadastro mestre. A rota de cadastro de materiais e a interface de sincronização devem ser confirmadas; não inventar endpoint já publicado.

GET /bootstrap e consultas de catálogo deverão usar a projeção sincronizada consistente. Manter operações, recibos, detalhes históricos, precisão, versões e idempotência. Alinhar no OpenAPI a origem e editabilidade dos campos, estado de atualização, conflitos e erros em português.

Android e site precisam indicar a origem e restringir a manutenção de cadastros oficiais quando o servidor estiver pronto. Preservar cache e filas; não modificar comandos já congelados. O aplicativo atual ainda tem chamadas de criação/importação de frota e remoção/restauração de usuário, por isso não pode ser declarado já adaptado ao novo modelo.

## Sequência segura de implantação

1. Responsável pelo ERP confirma interface, identidades, escopos, situação, unidades e dono de cada campo, sem importar dados nesta revisão.
2. Preparar o mapa externo, a política de acesso e o desenho de sincronização com casos de conflito e inativação.
3. Criar somente as novas estruturas de integração justificadas, em migração própria, com backup, preflight e preservação. Não alterar o ERP nem migrations já aplicadas.
4. Implementar e testar API em ambiente isolado com dados fictícios, inclusive códigos iguais em empresas diferentes, troca de e-mail, lote incompleto e ERP indisponível.
5. Adaptar telas e permissões de manutenção do app/site, preservando UUIDs, códigos, filas e históricos. Homologar bloqueio também no servidor.
6. Somente em etapa futura autorizada, iniciar sincronização real e conferir resultados. Nunca usar esta revisão como autorização para trazer dados do GMAIS.
7. Após estabilizar a integração, resolver o legado de usuários removidos e avaliar retirada física com cópia de recuperação e nova migração. Não excluir dados nesta revisão.

## Critérios de aceite

A integração deve demonstrar vínculo estável sem duplicação, isolamento entre empresas/filiais, tratamento de zeros à esquerda e unidades, nomes Unicode e limites já aplicados. Deve resistir a repetição de lote, interrupção entre páginas, lote parcial e resposta perdida, preservando a última carga íntegra.

Também deve testar inativação e reativação de usuário/frota/material, revogação de acesso, mudanças de e-mail e envios offline anteriores à inativação. As quatro operações e consultas históricas devem continuar funcionando sem depender da presença ativa do cadastro atual. Não apagar referências usadas nem recriar identidade para resolver conflito.

Esta revisão atualiza o desenho, a matriz de responsabilidade e o manual. Não implementa integração, não certifica a API hospedada e não altera os 23 objetos atuais. A integração de imagens continua no S3, sem tabela de fotos ou metadados SQL nesta etapa.
