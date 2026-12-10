> **Estrutura padronizada aplicada em 10/12/2026:** consulte a [persistência atual](persistencia-20261210.md) e o [mapa aplicado de 270 colunas](mapeamento-persistencia-20261210.csv). Os nomes anteriores neste documento são históricos.

> Atualização de 09/12/2026: a regra de versões da auditoria foi corrigida e as seis fotos legadas foram retiradas do SQL. Consulte o [adendo vigente](correcao-versoes-20261209.md). O conteúdo datado de 08/12 abaixo é histórico.

# Manual técnico do banco APP ABENCOADA

Estrutura atual configuração desenvolvimento da API e integração com o GMAIS

Abençoada Agrícola • Conferência em 08 de dezembro de 2026

O APP_ABENCOADA já utiliza armazenamento relacional. Os 16 campos JSON foram removidos, os dados foram convertidos e as contas foram preservadas. A API hospedada ainda precisa ser adaptada: a verificação de login desta documentação retornou HTTP 503. Para o aplicativo entrar e operar, login e bootstrap precisam ser homologados com o novo modelo.

| Referência | Estado conferido |
| --- | --- |
| Banco | APP_ABENCOADA |
| Estrutura | 24 tabelas e 269 colunas |
| Integridade | 24 chaves primárias e 14 chaves estrangeiras |
| Regras | 49 CHECKs e 5 triggers |
| API | Contrato publicado com 33 operações HTTP em 28 caminhos |
| Integração GMAIS | Planejamento e mapeamento pendentes de validação do provedor |

Destinatários: desenvolvedor da API, responsável pelo SQL Server e equipe que implementará a integração com o ERP. Este manual documenta estrutura e comportamento; credenciais e registros operacionais não integram a entrega.

## 01 Situação e escopo

Este documento descreve o banco em execução, seus campos, restrições, chaves, índices, valores padrão e rotinas SQL, além do contrato HTTP atualmente publicado. As explicações de finalidade combinam o catálogo SQL com as migrations e o contrato do aplicativo. O script de estrutura e os metadados anexos permitem conferir os detalhes físicos sem utilizar registros reais.

A normalização do armazenamento do app não é uma cópia integral do ERP. FROTAS, MODELO, EMPRES e FILIAL não foram recriadas no APP como espelho do GMAIS. Os nomes de tabelas operacionais anteriores permanecem e os novos campos/detalhes seguem prefixos de entidade. Os códigos oficiais de empresa, filial, modelos, situações e locais ainda precisam de correspondência explícita.

### Histórico das alterações

| Etapa | Resultado e motivo |
| --- | --- |
| Base operacional | 19 tabelas e 158 colunas, com estruturas de autenticação, movimentos, auditoria e 16 recipientes JSON. |
| Referência inicial GMAIS | 16 tabelas dbo e 778 colunas foram criadas como referência estrutural; o banco chegou temporariamente a 35 tabelas e 936 colunas. Não eram utilizadas como fonte operacional pela API. |
| Retirada da referência | As 16 tabelas vazias foram retiradas por autorização. As 19 tabelas e seus dados foram preservados. Não houve exclusão de outro banco. |
| Projeções temporárias | Oito colunas calculadas permitiram consultar valores de frota separadamente. O banco ficou com 19 tabelas e 166 colunas. Essa etapa ainda mantinha o armazenamento JSON. |
| Conversão aplicada | Os 16 campos JSON foram convertidos e removidos, e as oito projeções tornaram-se campos graváveis. Cinco tabelas de detalhes foram criadas. Estado atual: 24 tabelas e 269 colunas. |
| Regras de versão | Uma migration adicional incrementa a versão da referência quando detalhes de medidores simulados são alterados. |
| API externa | A API atual ainda não foi adaptada. O usuário autorizou a retirada após informado desse impacto. A checagem de login retornou HTTP 503. |

As alterações estruturais de conversão estão no commit 9791d25307dbbbbe03185052cdbfdaac48643c1f. O catálogo conferido nesta entrega é a referência para o estado efetivo. Scripts históricos não devem ser reaplicados para recriar JSON ou estruturas vazias.

### O que foi preservado

- Valores convertidos, identidades, códigos e vínculos dos registros existentes. Contas, hashes de senha e sessões não foram redefinidos.

- UUIDs de registros e recibos, digests de comandos, versões de normalização e histórico de auditoria.

- Metadados de origem, datas, contexto de teste e ordem dos itens das coleções.

- O banco GMAIS_ABENCOADA, sem alterações. Nenhuma rotina ou trigger do ERP foi executada para essa documentação.

- Filas, rascunhos, comandos congelados e recibos dos aparelhos. A indisponibilidade não deve ser tratada com limpeza de dados ou reinstalação.

### Estado da API e do login

| Verificação | Resultado |
| --- | --- |
| Documentação HTTP | 200 |
| Login | 503 |
| Bootstrap autenticado | Não executado porque o login não gerou sessão |
| Conclusão | Banco normalizado; API pendente de adaptação e homologação |

HTTP 503 nesta checagem não comprova senha incorreta. O responsável deve verificar a inicialização do serviço, a conexão e os modelos SQL que ainda fazem referência a colunas removidas. A consulta direta do SQL confirmou o banco ONLINE; o código e os logs do serviço hospedado devem ser usados para fechar o diagnóstico da API.

Fluxo atual: Android e site -> API HTTPS -> APP_ABENCOADA. Integração futura autorizada: API ou serviço de integração -> consulta GMAIS_ABENCOADA.

## 02 Ambiente e configurações

| Configuração | APP_ABENCOADA | GMAIS_ABENCOADA |
| --- | --- | --- |
| Servidor SQL | 177.234.159.74 | Mesmo servidor informado |
| Porta TCP observada | 1433 | 1433 |
| Criptografia na conferência | TRUE | TRUE |
| Produto | 15.0.2000.5 Web Edition (64-bit) | 15.0.2000.5 Web Edition (64-bit) |
| Compatibilidade | 150 | 100 |
| Collation padrão | SQL_Latin1_General_CP1_CI_AS | Latin1_General_CI_AI |
| Recuperação | FULL | SIMPLE |
| Verificação de páginas | CHECKSUM | CHECKSUM |
| Snapshot isolation | OFF | OFF |
| READ COMMITTED SNAPSHOT | OFF | OFF |
| Triggers recursivas | OFF | OFF |
| Triggers aninhadas | 1 | 1 |
| AUTO CLOSE e AUTO SHRINK | OFF e OFF | OFF e OFF |

As collations das colunas podem diferir do padrão do banco. As chaves textuais de frota e dos detalhes relacionados usam Latin1_General_100_BIN2. Comparações e joins com o GMAIS precisam considerar sensibilidade a caixa, acentos e tipo. O tamanho max_length de nvarchar nos metadados está em bytes; o dicionário deste manual apresenta o tamanho em posições UTF16.

### Conexões e publicação

| Item | Configuração de referência |
| --- | --- |
| API HTTPS | https://gmaiserp-api.gmais-sistemas.com.br |
| OpenAPI | https://gmaiserp-api.gmais-sistemas.com.br/openapi.json |
| Documentação HTTP | https://gmaiserp-api.gmais-sistemas.com.br/docs |
| Site | https://abencoada-agricola.github.io/App-Abencoada/ |
| Backend do cliente | api-v1 |
| URL base do cliente | API_V1_URL aponta para a base HTTPS, sem acrescentar /docs ou /api/v1 |
| Origem web | https://abencoada-agricola.github.io |
| Origem Android Capacitor | https://localhost |

A API deve usar uma conta de serviço SQL configurada pelo provedor. Usuário e senha SQL ficam na configuração protegida do servidor, fora do site, APK e repositório. O login do operador utiliza a conta do app, não a conta SQL. O acesso ao GMAIS deve ter escopo próprio de leitura e de empresa/filial.

```sql
Server=177.234.159.74;Database=APP_ABENCOADA;
User ID=<conta de serviço configurada no provedor>;
Password=<segredo protegido>;Encrypt=True;
TrustServerCertificate=<política de certificado do provedor>;
```

O diagnóstico desta estação utilizou conexão TCP na porta 1433, com criptografia e confiança explícita no certificado, previamente autorizada. O provedor deve definir a cadeia/certificado adotados no serviço definitivo. A cadeia acima é um modelo e não contém uma credencial utilizável. A porta observada deve ser conferida caso a API utilize outro caminho de rede ou instância.

Foram encontradas 0 políticas SQL de segurança por linha no APP. O filtro de autorização não deve ser presumido a partir do nome de schema private: a API precisa validar conta, perfil, permissões e escopo de empresa/filial, além das permissões SQL concedidas à sua conta de serviço.

Para CORS, a origem é esquema e host, sem o caminho /App-Abencoada/. O responsável deve homologar OPTIONS, cabeçalhos de autenticação e requests reais das origens web e Android. O HTTP 503 atual impede considerar o fluxo autenticado liberado.

### Backup e recuperação

Antes da conversão, foi criado um backup SQL COPY_ONLY com CHECKSUM no próprio servidor. RESTORE VERIFYONLY WITH CHECKSUM foi aprovado. A opção COMPRESSION foi recusada pela edição do servidor e a execução foi refeita com NO_COMPRESSION. A verificação do arquivo não equivale a um exercício completo de restauração e homologação da aplicação.

O provedor deve manter política de retenção, cópias e recuperação compatível com recovery model FULL do APP. Qualquer restauração do backup anterior requer avaliar as gravações posteriores e o retorno do modelo antigo. Não executar RESTORE ou scripts históricos automaticamente para contornar falhas da API.

## 03 Modelo relacional e regras de integridade

### Organização dos schemas

| Schema | Uso |
| --- | --- |
| app | Cadastros, parâmetros e cabeçalhos de movimentos do aplicativo. |
| app_auth | Contas e sessões de autenticação. |
| private | Credenciais de dispositivos, idempotência, snapshots de usuários e auditoria. Não é uma API pública de tabelas. |
| dbo | Cinco tabelas novas de detalhes relacionais e a trigger de referência simulada. |

### Relacionamentos físicos

| Origem | Destino | Colunas |
| --- | --- | --- |
| app.diesel_checklist_templates | app.fleets | fleet -> id |
| app.diesel_checklists | app.diesel_checklist_templates | fleet -> fleet; template_version -> version |
| app.diesel_operations | app.fleets | fleet -> id |
| app.records | app.fleets | fleet -> id |
| app.records | app.records | previous_record_id -> id |
| app.records | app_auth.users | user_id -> id |
| app_auth.sessions | app_auth.users | user_id -> id |
| dbo.APPCHKACO | app.diesel_checklists | ChkId -> id |
| dbo.APPCHKPER | app.diesel_checklist_templates | FroId -> fleet; ChkVer -> version |
| dbo.APPCHKRES | app.diesel_checklists | ChkId -> id |
| dbo.APPENVAVI | private.submissions | UsuId -> user_id; EnvId -> submission_id |
| dbo.APPFROSIM | app.fleets | FroId -> id |
| private.diesel_occurrence_photos | app.diesel_operations | operation_id -> id |
| private.submissions | app_auth.users | user_id -> id |

As 14 FKs estavam habilitadas e confiáveis na conferência. Exclusão e atualização seguem as ações referenciais exatas do anexo SQL; não pressupor cascata. As cinco tabelas de detalhes têm FK para o cabeçalho existente e chave composta que mantém o contexto do pai.

### Relacionamentos lógicos que a API precisa validar

- app_auth.users.email relaciona a conta a app.members.email, sem uma FK física entre esses dois campos.

- private.submissions.operation_id aponta logicamente para app.records, app.diesel_operations ou app.diesel_checklists conforme kind. Não há uma FK polimórfica que valide os três destinos.

- Autores e responsáveis em diversos registros/auditorias são vínculos lógicos; não assumir FK apenas pelo sufixo user_id ou actor_id.

- app.diesel_locations é identificado por local_code e material_code. Não tratar apenas local_code como chave única.

### Campos obrigatórios e valores padrão

A coluna NULL do dicionário descreve a nulabilidade física. CHECKs podem impor exigências adicionais. FroMedKm, FroMedMot, FroMedEle e os quatro UsuPerm* aceitam NULL na definição física, mas seus CHECKs exigem valores não nulos para as linhas válidas. Os indicadores ...Existe são NOT NULL e os novos indicadores não receberam um DEFAULT implícito: a API deve preenchê-los ao inserir.

DEFAULT é utilizado quando a coluna é omitida no INSERT; não corrige automaticamente um NULL explícito nem atualiza updated_at no UPDATE. Ler o anexo de defaults e a lógica das triggers antes de gerar modelos ORM. Identidades bigint são geradas pelo SQL Server e não devem ser preenchidas manualmente.

### Datas precisão e referências

Leituras e volumes mantêm decimal(28,8). Preservar a representação decimal no transporte e validar o limite do campo, evitando conversão intermediária que perca precisão. O GMAIS também usa money com escala 4; uma futura integração precisa definir arredondamento e validar a ida e volta.

date representa a data operacional, enquanto datetimeoffset(7) carrega data/hora e deslocamento. Colunas ...DatTxt e ...PesTxt preservam o texto original das datas, inclusive fontes sem hora. Uma data sem hora não deve ser promovida automaticamente a um instante oficial do ERP. Definir com o provedor o fuso de referência e o fechamento do dia operacional.

FroRef* contém a referência que estava no app. A origem, o indicador is_test e dbo.APPFROSIM continuam relevantes; normalizar o armazenamento não torna os valores oficiais do GMAIS nem executa sincronização. Snapshots RegAnt* no abastecimento são históricos e não devem ser reescritos por uma nova leitura de catálogo.

### Triggers e função

| Objeto | Tipo e finalidade |
| --- | --- |
| private.text_length | Função. Conta o comprimento de texto incluindo espaços finais e utilizando collation com suporte a caracteres suplementares. É utilizada pelos CHECKs. |
| app.diesel_mark_test_operation | Trigger. Marca o contexto de teste do movimento e impede transferência entre contextos incompatíveis de origem/destino. |
| app.diesel_mark_test_record | Trigger. Marca o abastecimento como teste conforme frota/local e impede usar frota de teste com local real no contexto definido. |
| app.diesel_vehicle_meters_and_tank | Trigger. INSTEAD OF INSERT e UPDATE na frota. Normaliza os medidores por tipo, rejeita redução de versão, incrementa a versão ao mudar a referência e registra metadados manuais ao alterar a capacidade. |
| app.diesel_verified_meter | Trigger. Sincroniza last_verified_meter com a leitura efetiva, rejeita redução de versão e avança a versão ao mudar as referências do par local/material. |
| dbo.APPFROSIM_REFERENCIA | Trigger. AFTER INSERT, UPDATE e DELETE nos detalhes de medidores simulados. Incrementa reference_version das frotas afetadas. |

### Concorrência e correções de referência

A API deve conferir a versão esperada no mesmo comando/transação que grava a referência e retornar a versão real após as triggers. Manter a checagem de acesso, a gravação, o recibo e a auditoria sob uma transação apropriada. O fato de uma trigger manter versões não substitui um controle de concorrência na API.

Existe uma interação a homologar: private.reference_corrections exige after_version = before_version + 1. Alterar referências da frota e também seus detalhes APPFROSIM pode produzir mais de um incremento na mesma transação. O endpoint de correção deve respeitar essa restrição ou receber uma migration própria aprovada. Não preencher a auditoria com uma versão fictícia para satisfazer o CHECK.

A tabela app.fleets possui trigger INSTEAD OF. O provedor deve revisar o uso de OUTPUT/returning pelo driver ou ORM. SQL Server restringe OUTPUT sem INTO em alvos com triggers, e o retorno de uma instrução não substitui a leitura do estado final ajustado pela trigger. Usar o comportamento suportado pelo driver e consultar a linha final dentro da transação.

Referência técnica: Microsoft Learn, OUTPUT clause Transact SQL, https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql?view=sql-server-ver15 .

## 04 Implementação da API

### Primeiro passo para liberar o login

- Verificar os logs e a inicialização da API. Remover dos modelos SQL e das consultas todas as referências aos 16 campos excluídos; um modelo antigo pode falhar antes de executar a rotina de login.

- Buscar a conta por username do perfil e por e-mail da conta. Verificar a senha no servidor com o algoritmo/formato já utilizado nos hashes, sem resetar contas como solução de migração.

- Construir as permissões do retorno HTTP a partir de UsuPermAbas, UsuPermTrans, UsuPermChk e UsuPermOcor. A coluna permissions não existe mais no SQL.

- Emitir e verificar a sessão usando o armazenamento de hash e validade existente. Respeitar password_change_required e temporary_password_expires_at.

- Homologar POST /api/v1/auth/login e depois GET /api/v1/bootstrap. Login 200 isolado não garante entrada no app se o catálogo ainda depende das colunas removidas.

```sql
SELECT u.id, u.email, u.password_hash,
       u.password_change_required,
       u.temporary_password_expires_at,
       m.username, m.name, m.role,
       m.UsuPermAbas, m.UsuPermTrans,
       m.UsuPermChk, m.UsuPermOcor
FROM app_auth.users AS u
JOIN app.members AS m ON m.email = u.email
WHERE m.username = @username;
```

Consulta parametrizada de referência para o repositório interno da API. password_hash permanece no servidor e nunca entra na resposta HTTP. Normalização de username, rate limit, verificação da senha, validade e revogação precisam acompanhar a regra vigente do serviço.

### Contrato HTTP e persistência SQL

A retirada do armazenamento JSON não exige que as mensagens HTTP deixem de usar a serialização do contrato. A API compõe os objetos de resposta em memória e lê/grava campos tipados e detalhes relacionais. Manter nomes e significados compatíveis com o site e o Android evita alterar capturas pendentes. O OpenAPI anexo é o contrato publicado consultado nesta entrega, não uma comprovação de que a persistência do serviço foi adaptada.

| Método e caminho | Função e persistência |
| --- | --- |
| POST /api/v1/auth/login | Autenticação e sessão. app_auth.users; app_auth.sessions; app.members; private.login_attempts. |
| POST /api/v1/auth/logout | Autenticação e sessão. app_auth.users; app_auth.sessions; app.members; private.login_attempts. |
| PUT /api/v1/auth/password | Autenticação e sessão. app_auth.users; app_auth.sessions; app.members; private.login_attempts. |
| GET /api/v1/me | Autenticação e sessão. app_auth.users; app_auth.sessions; app.members; private.login_attempts. |
| GET /api/v1/members | Perfis permissões e senhas. app.members; app_auth.users; private.removed_members; private.user_access_audit. |
| POST /api/v1/members | Perfis permissões e senhas. app.members; app_auth.users; private.removed_members; private.user_access_audit. |
| PATCH /api/v1/members/{member_id} | Perfis permissões e senhas. app.members; app_auth.users; private.removed_members; private.user_access_audit. |
| POST /api/v1/members/{member_id}/remove | Perfis permissões e senhas. app.members; app_auth.users; private.removed_members; private.user_access_audit. |
| POST /api/v1/members/{member_id}/restore | Perfis permissões e senhas. app.members; app_auth.users; private.removed_members; private.user_access_audit. |
| POST /api/v1/members/{member_id}/password-reset | Perfis permissões e senhas. app.members; app_auth.users; private.removed_members; private.user_access_audit. |
| GET /api/v1/fleets | Catálogo de frotas e configuração. app.fleets; dbo.APPFROSIM. |
| POST /api/v1/fleets | Catálogo de frotas e configuração. app.fleets; dbo.APPFROSIM. |
| GET /api/v1/locations | Locais por material e referência. app.diesel_locations; app.diesel_materials. |
| POST /api/v1/fleets/import | Catálogo de frotas e configuração. app.fleets; dbo.APPFROSIM. |
| PATCH /api/v1/fleets/{fleet_code} | Catálogo de frotas e configuração. app.fleets; dbo.APPFROSIM. |
| PUT /api/v1/locations/{local_code}/materials/{material_code} | Locais por material e referência. app.diesel_locations; app.diesel_materials. |
| GET /api/v1/rules | Regras do aplicativo. app.settings. |
| PUT /api/v1/rules | Regras do aplicativo. app.settings. |
| POST /api/v1/fleets/{fleet_code}/reading-corrections | Correção com versão e auditoria. app.fleets ou app.diesel_locations; private.reference_corrections; APPFROSIM se afetado. |
| POST /api/v1/locations/{local_code}/materials/{material_code}/reading-corrections | Correção com versão e auditoria. app.fleets ou app.diesel_locations; private.reference_corrections; APPFROSIM se afetado. |
| GET /api/v1/bootstrap | Catálogo autenticado. Perfis, regras, frotas, locais, materiais, versões e perguntas. |
| POST /api/v1/devices | Credencial de envio do dispositivo. private.diesel_devices. |
| DELETE /api/v1/devices/{device_id} | Credencial de envio do dispositivo. private.diesel_devices. |
| GET /api/v1/submissions/{submission_id} | Recibo de um comando do usuário. private.submissions; dbo.APPENVAVI. |
| POST /api/v1/operations | Movimentos recibos e histórico. app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria. |
| GET /api/v1/operations | Movimentos recibos e histórico. app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria. |
| GET /api/v1/operations/{operation_id} | Movimentos recibos e histórico. app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria. |
| POST /api/v1/operations/{operation_id}/remove | Movimentos recibos e histórico. app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria. |
| POST /api/v1/operations/{operation_id}/restore | Movimentos recibos e histórico. app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria. |
| GET /api/v1/operations/{operation_id}/photo | Movimentos recibos e histórico. app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria. |
| GET /api/v1/fleets/{fleet_code}/checklist-templates | Versões e perguntas. app.diesel_checklist_templates; dbo.APPCHKPER. |
| POST /api/v1/fleets/{fleet_code}/checklist-templates | Versões e perguntas. app.diesel_checklist_templates; dbo.APPCHKPER. |
| POST /api/v1/checklists/{checklist_id}/resolutions | Resolução de resposta histórica. app.diesel_checklists; dbo.APPCHKRES; dbo.APPCHKACO. |

Os nomes publicados são referência do cliente atual. Se o responsável alterar uma rota, campo ou enum, deve publicar o contrato e adaptar os clientes de modo compatível. A origem oficial de materiais, frentes, modelos e referência atual do ERP ainda requer definição própria.

### Campos principais do contrato publicado

Modelo HTTP LoginInput. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| username | texto | Sim | Tamanho mínimo 3; Tamanho máximo 30 |
| password | texto | Sim | Formato password; Tamanho mínimo 1; Tamanho máximo 128 |

Modelo HTTP RefuelData. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| fleet_code | texto | Sim | Tamanho mínimo 1; Tamanho máximo 320 |
| date | texto | Sim | Formato date |
| mode | texto | Sim | Valores manual, recorder |
| liters | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| local_code | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| material_code | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| meter_fields | MeterFieldsInput | Sim | Conferir o modelo referenciado e a regra da operação. |
| readings | objeto | Sim | Ao menos 1 propriedades; Chaves km, engine, elevator; Valores internos do tipo string |
| notes | texto | Não | Tamanho máximo 1000 |
| recorder_start | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |
| recorder_end | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |

Modelo HTTP TransferData. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| local_code | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| destination_code | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| material_code | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| recorder_start | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| recorder_end | texto | Sim | Conferir o modelo referenciado e a regra da operação. |
| fleet_code | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |

Modelo HTTP OccurrenceData. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| notes | texto | Não | Tamanho máximo 2000 |
| photo | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |
| fleet_code | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |
| local_code | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |
| material_code | texto ou NULL | Não | Conferir o modelo referenciado e a regra da operação. |

Modelo HTTP ChecklistData. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| fleet_code | texto | Sim | Tamanho mínimo 1; Tamanho máximo 320 |
| template_version | inteiro | Sim | Mínimo 1 |
| answers | lista de ChecklistAnswer | Sim | Conferir o modelo referenciado e a regra da operação. |

Modelo HTTP FleetCorrectionInput. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| reason | texto | Sim | Tamanho mínimo 3; Tamanho máximo 500 |
| expected_version | inteiro | Sim | Mínimo 0 |
| readings | objeto | Sim | Ao menos 1 propriedades; Chaves km, engine, elevator; Valores internos do tipo string |

Modelo HTTP LocationCorrectionInput. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| reason | texto | Sim | Tamanho mínimo 3; Tamanho máximo 500 |
| expected_version | inteiro | Sim | Mínimo 0 |
| value | texto | Sim | Conferir o modelo referenciado e a regra da operação. |

Modelo HTTP SubmissionReceiptDTO. Não aceita propriedades não declaradas.

| Campo HTTP | Tipo | Obrigatório | Validação publicada |
| --- | --- | --- | --- |
| submission_id | texto | Sim | Formato uuid |
| id | texto | Sim | Formato uuid |
| kind | texto | Sim | Valores refuel, transfer, occurrence, checklist |
| received_at | texto | Sim | Formato date-time |
| duplicate | booleano | Sim | Conferir o modelo referenciado e a regra da operação. |
| state | texto | Sim | Valores active, removed |
| warnings | lista de texto | Sim | Conferir o modelo referenciado e a regra da operação. |

Esses modelos descrevem o transporte publicado. A persistência dos campos meter_fields, readings, answers e warnings deve ser composta e decomposta nos campos físicos e tabelas de detalhes, sem recriar colunas JSON. O anexo OpenAPI contém os demais modelos, parâmetros de paginação e respostas de cada rota.

### Gravação dos quatro tipos de operação

| Tipo HTTP | Persistência e conferências |
| --- | --- |
| refuel | Cabeçalho em app.records; snapshot em RegMed* e RegAnt*. Validar frota, medidores, litros, modo e local/material; preservar capacidade histórica. Recibo em private.submissions e avisos em dbo.APPENVAVI. |
| transfer | Cabeçalho em app.diesel_operations com kind=transfer. Validar origem/destino e contexto de teste, leituras e volume. O SQL não faz a integração com TRALOC nem atualiza o estoque do ERP. |
| occurrence | Cabeçalho em app.diesel_operations com kind=occurrence. Foto existente em private.diesel_occurrence_photos quando aplicável. Associar o recibo e preservar autor e data. |
| checklist | Cabeçalho em app.diesel_checklists e respostas em dbo.APPCHKRES. Vincular a versão exata do template; providências em dbo.APPCHKACO. Não substituir texto histórico pelo texto de um template posterior. |

Receber uma operação e gravar um recibo devem fazer parte da mesma unidade de confirmação. Se a resposta se perder, GET /api/v1/submissions/{submission_id} deve reconciliar o comando do usuário autenticado. operation_id é único nos recibos, mas não substitui a chave composta user_id/submission_id. Não recalcular command_digest de comandos já aceitos com uma normalização nova.

### Modos e identificação do operador

Há campos legados e atuais que não são intercambiáveis. capture_mode aceita full/quick no SQL; api_mode deve representar manual/recorder conforme o contrato. start/end pertencem ao formato legado, enquanto recorder_start/recorder_end representam as leituras de registradora do contrato atual. O CHECK records_identity exige account com user_id preenchido e submission_key nulo, ou declared com user_id nulo e submission_key preenchido. Não gravar submission_id do recibo em submission_key por semelhança de nome.

O SQL possui work_front, mas o RefuelData do OpenAPI publicado consultado não define esse campo. O responsável deve alinhar o contrato e os clientes antes de aceitar a frente no envio, evitando que additionalProperties=false cause rejeição do lançamento.

### Roteiro mínimo de homologação

- Login, senha temporária, troca obrigatória, expiração, logout e revogação, preservando a conta original.

- Bootstrap de operador e administrador, quatro permissões, ausência de dados de outra conta/empresa e catálogos coerentes.

- Abastecimento manual e por registradora, unidades de medidor, referência nula, capacidade desconhecida e aviso de excesso.

- Transferência com leituras, origem/destino corretos e bloqueio entre teste e produção.

- Ocorrência com/sem foto e recuperação da imagem com autorização.

- Checklist de versão atual e antiga, ordem de perguntas, dois identificadores históricos e resolução de item.

- Reenvio duplicado e resposta perdida: um comando, uma operação e um recibo; consulta de recibo filtrada pelo autor.

- Concorrência de duas alterações de referência, versões finais e auditoria de correção com delta permitido.

- Remoção/restauração de movimentos e perfis, preservando histórico, permissões e identidades.

- Fila offline antes e depois de atualização, com sessão expirada e credencial de dispositivo. Não apagar dados para fazer o teste passar.

- CORS real no site e no Android, TLS e publicação, com falhas exibidas em português.

## 05 Integração futura com o GMAIS

O inventário de referência encontrou 573 tabelas e 10572 colunas no GMAIS_ABENCOADA, com 71 procedures e 324 triggers. O anexo de referência contém somente metadados das 16 tabelas estudadas, com 778 colunas; não contém registros do ERP nem suas definições completas de automação.

A integração ainda não está implementada. O APP não possui hoje o modelo completo de empresa/filial nem uma tabela de correspondência oficial com os códigos do ERP. A primeira etapa proposta é leitura autorizada de cadastros. Escrita de movimentos no ERP exige interface e regras aprovadas pelo provedor, em uma etapa própria.

| Tabela de referência | PK conferida | Uso e definição pendente |
| --- | --- | --- |
| EMPRES | Empcod | Escopo de empresa. Não escolher um código padrão arbitrário. |
| FILIAL | Empcod, FilCod | Escopo de filial; definir a conta e o acesso permitido. |
| FROTAS | Empcod, FroCod | Mapear o código textual estável do app para a chave da frota no ERP. FroFilCod é atributo, não parte dessa PK. FroSerCod é obrigatório na estrutura original e sua finalidade deve ser confirmada. |
| MODELO | ModCod | ModDis indica unidade KM/HR observada. Confirmar o domínio de ModOdoAdi e a associação com medidores. model do app é texto, não esse código. |
| MATERI | MatCod | Catálogo e unidade UniCod. Confirmar flags de leitura, bomba e horímetros; não converter smallint em bit sem dicionário. |
| UNIDAD | UniCod | Unidade do material. Não inferir unidade pelo nome do combustível. |
| LOCEST | Empcod, FilCod, LocCod | Local de estoque, diferente da granularidade local/material do app. Definir a regra que relaciona o local aos materiais autorizados. |
| LOCALI | LcbCod | Localização de frota. Não comprova por si só o catálogo oficial da Frente de Trabalho. |
| FROLOC | Empcod, FroCod, FloDat | Histórico de localização. Não é uma lista de tanques de combustível. |
| FROODO | EmpCod, FroCod, TofDat, TofSeq | Histórico de odômetros/horímetros com tipo de leitura e FK para a frota. Confirmar a fonte autoritativa das referências atuais. |
| DOCSAI | Empcod, FilCod, SaiDoc, SaiSta | Cabeçalho de saída do ERP. Confirmar numeração, situação e finalidade de uso para a integração. |
| DOCSIT | Empcod, FilCod, SaiDoc, SaiSta, SaiSeq | Itens de saída, incluindo material, local, frota, quantidade e leituras. O app não deve inserir diretamente sem definir o fluxo oficial. |
| TRALOC | Empcod, FilCod, TrlSeq, TrlIte | Transferências. Confirmar tipo, sentido e processamento; nem toda operação do app é uma transferência. |
| SALMAT | Empcod, FilCod, KdxCod, MatCod, LocCod | Saldos por escopo e material/local; não é requisito copiá-la para o APP. |
| MATLOC | Empcod, FilCod, SdmAno, SdmMes, MatCod, LocCod | Saldos por período; não recriar sem necessidade funcional. |
| MATDIA | Empcod, FilCod, MatCod, LocCod, MsdDat | Saldos/movimentos diários; interpretação deve seguir o processo oficial de estoque. |

### Tipos dos campos de referência do ERP

| Tabela e campo | Tipo SQL | NULL | Leitura para o mapeamento |
| --- | --- | --- | --- |
| DOCSIT.Empcod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| DOCSIT.FilCod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| DOCSIT.SaiDoc | int | Não | Confirmar significado e vínculo no fluxo oficial. |
| DOCSIT.SaiSta | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| DOCSIT.SaiSeq | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| DOCSIT.MatCod | int | Sim | Confirmar significado e vínculo no fluxo oficial. |
| DOCSIT.SaiQtd | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| DOCSIT.SaiOdoHor | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| DOCSIT.SaiFroCod | int | Sim | Confirmar significado e vínculo no fluxo oficial. |
| DOCSIT.LocCod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| DOCSIT.SaiBombI | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| DOCSIT.SaiBombF | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| DOCSIT.SaiOdoHorE | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| FROTAS.Empcod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| FROTAS.FroCod | int | Não | Confirmar significado e vínculo no fluxo oficial. |
| FROTAS.ModCod | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| FROTAS.LcbCod | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| FROTAS.FroFilCod | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| FROTAS.FroOpe | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| FROTAS.FroSerCod | int | Não | Obrigatório na origem; finalidade a confirmar. |
| FROTAS.FroDatOdo | datetime | Sim | Confirmar significado e vínculo no fluxo oficial. |
| FROTAS.FroOdo | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| FROTAS.FroSta | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| FROTAS.FroOdo1Red | money | Sim | Escala 4; validar conversão com decimal(28,8). |
| LOCALI.LcbCod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| LOCALI.LcbDes | char(30) | Sim | Confirmar significado e vínculo no fluxo oficial. |
| LOCALI.LcbSta | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| LOCEST.Empcod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| LOCEST.FilCod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| LOCEST.LocCod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| LOCEST.LocDes | char(40) | Não | Confirmar significado e vínculo no fluxo oficial. |
| LOCEST.LocInfLei | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| LOCEST.LocSta | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| MATERI.MatCod | int | Não | Confirmar significado e vínculo no fluxo oficial. |
| MATERI.MatDes | char(70) | Sim | Confirmar significado e vínculo no fluxo oficial. |
| MATERI.UniCod | char(2) | Sim | Confirmar significado e vínculo no fluxo oficial. |
| MATERI.MatLei | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| MATERI.MatBomb | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| MATERI.MatOdo | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| MATERI.MatOdoElev | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| MODELO.ModCod | smallint | Não | Código ou indicador numérico; confirmar o domínio. |
| MODELO.ModDes | char(30) | Não | Confirmar significado e vínculo no fluxo oficial. |
| MODELO.ModDis | char(2) | Sim | Unidade de medição; observadas KM e HR. |
| MODELO.ModSta | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |
| MODELO.ModOdoAdi | smallint | Sim | Código ou indicador numérico; confirmar o domínio. |

O anexo de metadados do GMAIS contém as 778 colunas das 16 tabelas selecionadas, com seus tipos, defaults, nulabilidade, índices e FKs visíveis. Isso permite ampliar a análise sem copiar cadastros reais ou recriar tabelas do ERP no APP.

### Correspondências e isolamento

Preservar os identificadores do APP, inclusive os armazenados nas filas dos celulares. Criar, quando aprovado, correspondências explícitas entre o identificador do app e a origem do ERP, incluindo banco de origem, empresa, filial quando aplicável e código externo. Os nomes dessas novas tabelas ainda não estão definidos nem foram criados.

Exemplos de granularidade a respeitar: frota do app para Empcod/FroCod; material textual para MatCod; par local/material do app para Empcod/FilCod/LocCod e o material correspondente. A presença de um número igual não comprova o vínculo. A API deve resolver o escopo a partir da conta autenticada e impedir acesso a outras empresas atendidas pelo serviço.

A Frente de Trabalho foi indicada como cadastro de Local de Serviço em outro banco do site GMAIS. Banco, tabela/view, chave e relação com LOCALI ainda devem ser confirmados. work_front no APP preserva uma descrição textual histórica; falta definir a chave externa e a origem oficial para um catálogo.

### Direção e processamento

- ERP para APP: sincronizar cadastros e referências autorizados, com origem, data, versão, regras de desativação e tratamento de ausência. A atualização não deve apagar o histórico nem pendências offline.

- APP para ERP: depois de uma operação confirmada no APP, um processo de integração pode encaminhá-la pela interface oficial, com identificação estável, rastreamento e repetição sem duplicidade. Esse processo ainda não existe.

- Registrar resultado, falha e reconciliação da integração em estrutura aprovada por nova migration. Não manter duas fontes independentes de saldo ou inventar um saldo a partir de um lançamento isolado.

- Não executar StpSalMat nem copiar triggers INS, UPD ou DLT para reproduzir o ERP. A análise anterior identificou efeitos de estoque/replicação e dependências; a interface e os efeitos necessários devem ser definidos pelo provedor.

### Decisões que precisam ser fechadas

| Decisão | Resultado esperado |
| --- | --- |
| Empresa e filial | Escopo da conta, filtros no servidor e correspondências das chaves. |
| Origem dos catálogos | Tabelas/views autorizadas, situação e regra de inclusão/desativação. |
| Medidores | Unidade principal, KM informativo, elevador e fonte oficial da referência. |
| Capacidade | Origem em litros, precedência de ajuste e tratamento de desconhecido. |
| Frente de Trabalho | Banco/cadastro oficial, chave externa, descrição histórica e contrato do cliente. |
| Movimentos no ERP | Destino, numeração, códigos de situação, processamento de estoque e interface autorizada. |
| Precisão e fuso | Conversão decimal(28,8)/money escala 4 e data operacional. |
| Operação | Frequência de sincronização, tratamento de falha, reconciliação e responsáveis pela publicação. |

## 06 Dicionário completo das tabelas e colunas

As 24 tabelas e 269 colunas a seguir foram conferidas no catálogo SQL. PK indica chave primária; UQ, participação em índice único; FK, participação em chave estrangeira; ID, coluna IDENTITY. A configuração integral de collations, defaults, índices, CHECKs e rotinas está no anexo SQL de estrutura. Todas as finalidades devem ser lidas junto às regras de tabela e ao contrato da API.

### 01 Versões de questionários

Tabela app.diesel_checklist_templates. Cabeçalho de questionário por frota e versão. As perguntas estão em dbo.APPCHKPER. Versões respondidas não devem ser substituídas por uma versão nova.

Chave primária: fleet, version. Colunas: 5.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| fleet | nvarchar(320) | Não | PK FK | Código textual da frota do aplicativo. |
| version | int | Não | PK | Versão do questionário; deve ser positiva. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |
| created_by | uniqueidentifier | Não |  | UUID do responsável pela criação da versão. |
| ChkPerExiste | bit | Não |  | 1 quando a coleção original existe, inclusive vazia; 0 quando ausente. A API deve informar o indicador ao inserir o cabeçalho. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| created_at | (sysdatetimeoffset()) |

Collation Latin1_General_100_BIN2: fleet.

CHECKs aplicáveis: diesel_checklist_templates_version_check. As expressões completas constam no anexo de estrutura.

### 02 Checklists respondidos

Tabela app.diesel_checklists. Cabeçalho de checklist, sua versão de questionário, autor e classificação. Respostas e resoluções ficam nas tabelas de detalhes.

Chave primária: id. Colunas: 10.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | uniqueidentifier | Não | PK | UUID do checklist respondido. |
| fleet | nvarchar(320) | Não | FK | Código textual da frota do aplicativo. |
| template_version | int | Não | FK | Versão exata do questionário respondido. |
| user_id | uniqueidentifier | Não |  | UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente. |
| operator | nvarchar(max) | Não |  | Nome do operador preservado no registro histórico. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |
| received_at | datetimeoffset(7) | Não |  | Data e hora em que o servidor recebeu o registro. |
| grade | nvarchar(max) | Não |  | Classificação do checklist. O SQL aceita PERFEITO, ATENCAO ou CRITICO. |
| ChkResExiste | bit | Não |  | 1 quando a coleção original existe, inclusive vazia; 0 quando ausente. A API deve informar o indicador ao inserir o cabeçalho. |
| ChkAcoExiste | bit | Não |  | 1 quando a coleção original existe, inclusive vazia; 0 quando ausente. A API deve informar o indicador ao inserir o cabeçalho. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| received_at | (sysdatetimeoffset()) |

Collation Latin1_General_100_BIN2: fleet, operator, grade.

CHECKs aplicáveis: CK__diesel_ch__grade__7B5B524B, diesel_checklists_grade_check. As expressões completas constam no anexo de estrutura.

### 03 Locais por material

Tabela app.diesel_locations. Referência de registradora por par local e material. Um local pode aparecer em mais de um par; essa granularidade difere da chave do LOCEST do GMAIS.

Chave primária: local_code, material_code. Colunas: 10.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| local_code | nvarchar(320) | Não | PK | Código textual do local; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| material_code | nvarchar(320) | Não | PK | Código textual do material; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| name | nvarchar(max) | Não |  | Nome ou descrição do cadastro. |
| material_name | nvarchar(max) | Não |  | Descrição do material associada ao cadastro. |
| last_meter | decimal(28,8) | Sim |  | Leitura atual da registradora do par local/material. |
| updated_at | datetimeoffset(7) | Não |  | Data e hora da atualização; a API deve definir quando atualizar, pois DEFAULT não é atualização automática. |
| last_verified_meter | decimal(28,8) | Sim |  | Última leitura verificada preservada pela trigger de registradora. |
| is_test | bit | Não |  | Indicador de contexto de teste. Não promover referências ou movimentos de teste a dados oficiais. |
| simulated_meter | bit | Não |  | Indica comportamento de registradora simulada no aplicativo. |
| reference_version | bigint | Não |  | Versão monotônica da referência para controle de concorrência. Ler a versão final após as triggers. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| name | (N'') |
| material_name | (N'') |
| updated_at | (sysdatetimeoffset()) |
| is_test | ((0)) |
| simulated_meter | ((0)) |
| reference_version | ((0)) |

Collation Latin1_General_100_BIN2: local_code, material_code, name, material_name.

CHECKs aplicáveis: diesel_locations_last_meter_check, diesel_locations_last_verified_meter_check, diesel_locations_local_code_check, diesel_locations_material_code_check, diesel_locations_reference_version_check. As expressões completas constam no anexo de estrutura.

### 04 Materiais

Tabela app.diesel_materials. Catálogo de códigos e descrições dos materiais utilizados pelo aplicativo. A correspondência com MATERI deve ser explicitamente definida.

Chave primária: material_code. Colunas: 2.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| material_code | nvarchar(320) | Não | PK | Código textual do material; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| material_name | nvarchar(max) | Não |  | Descrição do material associada ao cadastro. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: material_code, material_name.

CHECKs aplicáveis: diesel_materials_material_code_check. As expressões completas constam no anexo de estrutura.

### 05 Transferências e ocorrências

Tabela app.diesel_operations. Movimentos de transferência e ocorrências. Não contém os abastecimentos e checklists como registros físicos; a API unifica a apresentação desses tipos no contrato de operações.

Chave primária: id. Colunas: 20.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | uniqueidentifier | Não | PK | UUID do movimento de transferência ou ocorrência. |
| user_id | uniqueidentifier | Não |  | UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente. |
| operator | nvarchar(max) | Não |  | Nome do operador preservado no registro histórico. |
| kind | nvarchar(max) | Não |  | Tipo físico de operação desta tabela: transfer ou occurrence. |
| local_code | nvarchar(320) | Sim |  | Código textual do local; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| material_code | nvarchar(320) | Sim |  | Código textual do material; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| destination | nvarchar(320) | Sim |  | Código do local de destino da transferência. |
| notes | nvarchar(max) | Sim |  | Observações do registro; conferir os limites da tabela e do contrato HTTP. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |
| received_at | datetimeoffset(7) | Não |  | Data e hora em que o servidor recebeu o registro. |
| recorder_start | decimal(28,8) | Sim |  | Leitura inicial da registradora no movimento. |
| recorder_end | decimal(28,8) | Sim |  | Leitura final da registradora no movimento. |
| recorder_liters | decimal(28,8) | Sim |  | Volume calculado da transferência. O CHECK exige igualdade com recorder_end menos recorder_start. |
| has_photo | bit | Não |  | Indica foto associada à ocorrência; conferir o vínculo com private.diesel_occurrence_photos. |
| is_test | bit | Não |  | Indicador de contexto de teste. Não promover referências ou movimentos de teste a dados oficiais. |
| removed_at | datetimeoffset(7) | Sim |  | Data e hora da remoção lógica. |
| removed_by | uniqueidentifier | Sim |  | UUID do responsável pela remoção. |
| removed_by_name | nvarchar(max) | Sim |  | Nome do responsável preservado na remoção. |
| removal_reason | nvarchar(max) | Sim |  | Motivo da remoção lógica. |
| fleet | nvarchar(320) | Sim | FK | Código textual da frota do aplicativo. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| received_at | (sysdatetimeoffset()) |
| has_photo | ((0)) |
| is_test | ((0)) |

Collation Latin1_General_100_BIN2: operator, kind, local_code, material_code, destination, notes, removed_by_name, removal_reason, fleet.

CHECKs aplicáveis: CK__diesel_ope__kind__7A672E12, diesel_operation_context_required, diesel_operations_kind_check, operation_recorder_readings. As expressões completas constam no anexo de estrutura.

### 06 Cadastro de frotas

Tabela app.fleets. Identifica a frota no app, configura os medidores e guarda referências e capacidade de combustível. O código atual é textual; não é uma chave composta de empresa e frota do ERP.

Chave primária: id. Colunas: 29.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | nvarchar(320) | Não | PK | Código textual e chave primária da frota no app. Não substituir por um número de ERP sem uma tabela de correspondência. |
| name | nvarchar(max) | Não |  | Nome ou descrição do cadastro. |
| type | nvarchar(max) | Não |  | Tipo de veículo utilizado pelas regras de medidor; a trigger diferencia Trator e Colhedora dos demais tipos. |
| active | bit | Não |  | Situação de disponibilidade da frota no aplicativo. |
| model | nvarchar(max) | Não |  | Descrição de modelo no aplicativo; não é automaticamente MODELO.ModCod. |
| tank_capacity | decimal(28,8) | Sim |  | Capacidade do tanque em litros; pode ser desconhecida. O CHECK limita valores informados a mais de zero e até 100000. |
| is_test | bit | Não |  | Indicador de contexto de teste. Não promover referências ou movimentos de teste a dados oficiais. |
| reference_version | bigint | Não |  | Versão monotônica da referência para controle de concorrência. Ler a versão final após as triggers. |
| FroMedExiste | bit | Não |  | 1 quando o estado anteriormente guardado em meter_fields existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| FroMedKm | bit | Sim |  | Habilita a leitura de quilometragem neste conjunto. |
| FroMedMot | bit | Sim |  | Habilita a leitura do horímetro do motor. |
| FroMedEle | bit | Sim |  | Habilita o horímetro do elevador, sujeito à regra do tipo de veículo. |
| FroRefExiste | bit | Não |  | 1 quando o estado anteriormente guardado em gmais_readings existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| FroRefKm | decimal(28,8) | Sim |  | Valor de referência de quilometragem neste estado, sem substituir NULL por zero. |
| FroRefMot | decimal(28,8) | Sim |  | Valor de referência do horímetro do motor neste estado. |
| FroRefEle | decimal(28,8) | Sim |  | Valor de referência do horímetro do elevador neste estado. |
| FroRefOri | nvarchar(max) | Sim |  | Origem descritiva da referência; não comprova por si só que o valor foi homologado no ERP. |
| FroRefDat | datetimeoffset(7) | Sim |  | Data e hora tipada de recordedAt; interpretar junto ao texto original quando necessário. |
| FroRefDatTxt | nvarchar(128) | Sim |  | Texto ISO original de recordedAt, preservando a informação recebida, inclusive data sem hora. |
| FroSimExiste | bit | Sim |  | Indica a existência de simulatedFields no estado anterior; distingue ausência de um conjunto existente. |
| FroTanExiste | bit | Não |  | 1 quando o estado anteriormente guardado em tank_reference existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| FroTanMan | bit | Sim |  | Indica referência de capacidade ajustada manualmente. |
| FroTanObs | nvarchar(max) | Sim |  | Observação ou justificativa da referência de capacidade. |
| FroTanOri | nvarchar(max) | Sim |  | Origem descritiva da referência; não comprova por si só que o valor foi homologado no ERP. |
| FroTanLit | decimal(28,8) | Sim |  | Capacidade de referência em litros; não representa capacidade de carga em kg ou m3. |
| FroTanDat | datetimeoffset(7) | Sim |  | Data e hora tipada de updatedAt; interpretar junto ao texto original quando necessário. |
| FroTanDatTxt | nvarchar(128) | Sim |  | Texto ISO original de updatedAt, preservando a informação recebida, inclusive data sem hora. |
| FroTanPes | datetimeoffset(7) | Sim |  | Data e hora tipada de researchedAt; interpretar junto ao texto original quando necessário. |
| FroTanPesTxt | nvarchar(128) | Sim |  | Texto ISO original de researchedAt, preservando a informação recebida, inclusive data sem hora. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| active | ((1)) |
| model | (N'') |
| is_test | ((0)) |
| reference_version | ((0)) |

Collation Latin1_General_100_BIN2: id, name, type, model.

Collation SQL_Latin1_General_CP1_CI_AS: FroRefOri, FroRefDatTxt, FroTanObs, FroTanOri, FroTanDatTxt, FroTanPesTxt.

CHECKs aplicáveis: CK_FroMedScalar, fleets_model_check, fleets_reference_version_check, fleets_tank_capacity_check. As expressões completas constam no anexo de estrutura.

### 07 Perfis e permissões

Tabela app.members. Perfil do usuário do aplicativo, identificado por e-mail e username. As quatro permissões agora são colunas bit. O UUID da conta fica em app_auth.users.

Chave primária: email. Colunas: 9.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| email | nvarchar(320) | Não | PK | E-mail que identifica o perfil ou a conta; não equivale ao UUID de usuário. |
| name | nvarchar(max) | Não |  | Nome ou descrição do cadastro. |
| role | nvarchar(max) | Não |  | Perfil de acesso. O SQL aceita admin ou operator. |
| username | nvarchar(320) | Não | UQ | Nome de login; o CHECK exige 3 a 30 caracteres e o padrão permitido. |
| UsuPermExiste | bit | Não |  | 1 quando o estado anteriormente guardado em permissions existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| UsuPermAbas | bit | Sim |  | Autoriza a função refuel para o usuário. O CHECK exige um bit não nulo. |
| UsuPermTrans | bit | Sim |  | Autoriza a função transfer para o usuário. O CHECK exige um bit não nulo. |
| UsuPermChk | bit | Sim |  | Autoriza a função checklist para o usuário. O CHECK exige um bit não nulo. |
| UsuPermOcor | bit | Sim |  | Autoriza a função occurrence para o usuário. O CHECK exige um bit não nulo. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: email, name, role, username.

CHECKs aplicáveis: CK__members__name__73BA3083, CK__members__role__72C60C4A, CK__members__usernam__74AE54BC, CK_UsuPermScalar, members_email_check, members_name_check, members_role_check, members_username_valid. As expressões completas constam no anexo de estrutura.

### 08 Abastecimentos

Tabela app.records. Registros de abastecimento com operador, frota, litros, leituras, captura, capacidade e snapshots anteriores. Preservar os identificadores de operações e os vínculos dos recibos.

Chave primária: id. Colunas: 42.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | uniqueidentifier | Não | PK | UUID do registro de abastecimento. Preservar o vínculo com operation_id dos recibos. |
| fleet | nvarchar(320) | Não | FK | Código textual da frota do aplicativo. |
| date | date | Não |  | Data operacional do abastecimento, sem componente de hora ou fuso. |
| operator | nvarchar(max) | Não |  | Nome do operador preservado no registro histórico. |
| user_id | uniqueidentifier | Sim | FK | UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente. |
| engine | decimal(28,8) | Sim |  | Leitura do horímetro do motor preservada no abastecimento. |
| elevator | decimal(28,8) | Sim |  | Leitura do horímetro do elevador preservada no abastecimento. |
| km | decimal(28,8) | Sim |  | Leitura de quilometragem preservada no abastecimento. |
| start | decimal(28,8) | Sim |  | Leitura inicial do formato legado de captura full; não confundir com recorder_start do contrato atual. |
| end | decimal(28,8) | Sim |  | Leitura final do formato legado full; deve superar start quando informado. |
| liters | decimal(28,8) | Não |  | Quantidade abastecida em litros; maior que zero e até 1000000000. |
| signature | nvarchar(max) | Sim |  | Conteúdo histórico de assinatura ou identificação; interpretar com signature_source. |
| notes | nvarchar(max) | Não |  | Observação histórica do abastecimento, limitada a 1000 caracteres pelo CHECK. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |
| received_at | datetimeoffset(7) | Não |  | Data e hora em que o servidor recebeu o registro. |
| signature_source | nvarchar(max) | Sim |  | Origem da identificação: account ou declared, com regras de user_id e submission_key. |
| submission_key | uniqueidentifier | Sim |  | Chave do fluxo legado declared. Não substituir automaticamente por submission_id de private.submissions. |
| capture_mode | nvarchar(max) | Sim |  | Formato legado full ou quick; possui CHECKs próprios. Não equivale ao modo manual/recorder da API. |
| previous_record_id | uniqueidentifier | Sim | FK | UUID do registro anterior associado ao snapshot histórico; FK opcional para app.records. |
| local_code | nvarchar(320) | Sim |  | Código textual do local; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| material_code | nvarchar(320) | Sim |  | Código textual do material; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| recorder_start | decimal(28,8) | Sim |  | Leitura inicial da registradora no movimento. |
| recorder_end | decimal(28,8) | Sim |  | Leitura final da registradora no movimento. |
| tank_capacity_at_record | decimal(28,8) | Sim |  | Capacidade conhecida no momento do lançamento; preservar o valor histórico. |
| capacity_warning_confirmed | bit | Não |  | Confirmação do operador para aviso de capacidade no lançamento. |
| is_test | bit | Não |  | Indicador de contexto de teste. Não promover referências ou movimentos de teste a dados oficiais. |
| removed_at | datetimeoffset(7) | Sim |  | Data e hora da remoção lógica. |
| removed_by | uniqueidentifier | Sim |  | UUID do responsável pela remoção. |
| removed_by_name | nvarchar(max) | Sim |  | Nome do responsável preservado na remoção. |
| removal_reason | nvarchar(max) | Sim |  | Motivo da remoção lógica. |
| api_mode | varchar(8) | Sim |  | Modo da API para abastecimento, separado do campo legado capture_mode; mapear manual/recorder conforme o contrato. |
| work_front | nvarchar(max) | Sim |  | Descrição textual da Frente de Trabalho. Ainda não é uma chave externa do catálogo oficial do GMAIS. |
| RegMedExiste | bit | Não |  | 1 quando o estado anteriormente guardado em measured_fields existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| RegMedKm | bit | Sim |  | Habilita a leitura de quilometragem neste conjunto. |
| RegMedMot | bit | Sim |  | Habilita a leitura do horímetro do motor. |
| RegMedEle | bit | Sim |  | Habilita o horímetro do elevador, sujeito à regra do tipo de veículo. |
| RegAntExiste | bit | Não |  | 1 quando o estado anteriormente guardado em previous_readings existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| RegAntKm | decimal(28,8) | Sim |  | Valor de referência de quilometragem neste estado, sem substituir NULL por zero. |
| RegAntMot | decimal(28,8) | Sim |  | Valor de referência do horímetro do motor neste estado. |
| RegAntEle | decimal(28,8) | Sim |  | Valor de referência do horímetro do elevador neste estado. |
| RegAntDat | datetimeoffset(7) | Sim |  | Data e hora tipada de recordedAt; interpretar junto ao texto original quando necessário. |
| RegAntDatTxt | nvarchar(128) | Sim |  | Texto ISO original de recordedAt, preservando a informação recebida, inclusive data sem hora. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| notes | (N'') |
| received_at | (sysdatetimeoffset()) |
| signature_source | (N'account') |
| capture_mode | (N'full') |
| capacity_warning_confirmed | ((0)) |
| is_test | ((0)) |

Collation Latin1_General_100_BIN2: fleet, operator, signature, notes, signature_source, capture_mode, local_code, material_code, removed_by_name, removal_reason, api_mode, work_front.

Collation SQL_Latin1_General_CP1_CI_AS: RegAntDatTxt.

CHECKs aplicáveis: CK__records__capture__797309D9, CK__records__elevato__778AC167, CK__records__engine__76969D2E, CK__records__km__787EE5A0, CK__records__liters__75A278F5, records_capture_fields, records_capture_mode_check, records_check, records_elevator_check, records_engine_check, records_identity, records_km_check, records_liters_check, records_notes_check, records_signature_source_check, records_start_check, records_work_front_length. As expressões completas constam no anexo de estrutura.

### 09 Regras do aplicativo

Tabela app.settings. Parâmetros tipados do grupo de configurações. O backend anterior utiliza a chave rules; novos parâmetros exigem modelagem e contrato próprios.

Chave primária: id. Colunas: 5.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | nvarchar(320) | Não | PK | Identificador textual do grupo de regras; o backend anterior utiliza rules. |
| CfgExiste | bit | Não |  | 1 quando o estado anteriormente guardado em value existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| CfgDatFut | bit | Sim |  | Regra de permissão de data futura no aplicativo. |
| CfgConfMed | bit | Sim |  | Regra de conferência de medidores; confirmar sua aplicação no contrato da API. |
| CfgChkAtv | bit | Sim |  | Regra de habilitação de checklist; o contrato HTTP deve definir sua exposição. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: id.

### 10 Sessões de autenticação

Tabela app_auth.sessions. Sessões da API identificadas por hash do token. Não devolver hashes ou dados desta tabela para os clientes.

Chave primária: token_hash. Colunas: 3.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| token_hash | nvarchar(64) | Não | PK | Hash da credencial de sessão ou dispositivo; não é o token utilizável e não deve ser exposto. |
| user_id | uniqueidentifier | Não | FK | UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente. |
| expires_at | datetimeoffset(7) | Não |  | Data e hora limite da credencial. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: token_hash.

### 11 Contas e senhas

Tabela app_auth.users. Conta de autenticação com UUID, e-mail e hash de senha. A documentação não contém hashes reais, senhas ou tokens. A relação por e-mail com app.members é lógica.

Chave primária: id. Colunas: 5.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | uniqueidentifier | Não | PK | UUID estável da conta autenticada, usado nos registros e recibos. |
| email | nvarchar(320) | Não | UQ | E-mail que identifica o perfil ou a conta; não equivale ao UUID de usuário. |
| password_hash | nvarchar(300) | Sim |  | Hash da senha, a verificar no servidor com o algoritmo vigente. Nunca devolver ao cliente. |
| password_change_required | bit | Não |  | Exige troca da senha; quando vale 1, a data de expiração temporária deve estar informada. |
| temporary_password_expires_at | datetimeoffset(7) | Sim |  | Validade da senha temporária; deve ser NULL quando não há troca obrigatória. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| password_change_required | ((0)) |

Collation Latin1_General_100_BIN2: email, password_hash.

CHECKs aplicáveis: users_temporary_password_state_check. As expressões completas constam no anexo de estrutura.

### 12 Resoluções dos checklists

Tabela dbo.APPCHKACO. Providências por pergunta do checklist, com observação, responsável e data. PerChave preserva a chave da pergunta usada no objeto de resoluções anterior.

Chave primária: ChkId, PerChave. Colunas: 7.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| ChkId | uniqueidentifier | Não | PK FK | UUID do checklist respondido. |
| PerChave | nvarchar(320) | Não | PK | Chave textual da pergunta no conjunto de resoluções. |
| AcoObs | nvarchar(max) | Sim |  | Descrição da providência executada. |
| AcoOperador | nvarchar(max) | Sim |  | Nome do responsável preservado na resolução. |
| AcoUsuId | uniqueidentifier | Sim |  | UUID do responsável pela resolução. |
| AcoDat | datetimeoffset(7) | Sim |  | Data e hora tipada da resolução. |
| AcoDatTxt | nvarchar(128) | Sim |  | Texto original da data da resolução. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: PerChave.

Collation SQL_Latin1_General_CP1_CI_AS: AcoObs, AcoOperador, AcoDatTxt.

### 13 Perguntas dos questionários

Tabela dbo.APPCHKPER. Detalhes de pergunta vinculados ao cabeçalho por frota e versão. IteSeq preserva a ordem original.

Chave primária: FroId, ChkVer, IteSeq. Colunas: 5.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| FroId | nvarchar(320) | Não | PK FK | Código textual da frota do aplicativo; respeitar sua collation e o vínculo com o cabeçalho. |
| ChkVer | int | Não | PK FK | Versão do cabeçalho do questionário. |
| IteSeq | int | Não | PK | Ordem original do item, iniciando em 1. |
| PerId | nvarchar(320) | Sim |  | Identificador textual da pergunta preservado no detalhe. |
| PerTexto | nvarchar(max) | Sim |  | Texto histórico da pergunta. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: FroId.

Collation SQL_Latin1_General_CP1_CI_AS: PerId, PerTexto.

### 14 Respostas dos checklists

Tabela dbo.APPCHKRES. Respostas históricas, seus identificadores, texto e situação. ResId e PerId preservam os dois identificadores que coexistiam em parte do histórico; não devem ser unificados automaticamente.

Chave primária: ChkId, IteSeq. Colunas: 6.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| ChkId | uniqueidentifier | Não | PK FK | UUID do checklist respondido. |
| IteSeq | int | Não | PK | Ordem original do item, iniciando em 1. |
| ResId | nvarchar(320) | Sim |  | Identificador da resposta/pergunta do formato histórico id; preservar junto de PerId. |
| PerId | nvarchar(320) | Sim |  | Identificador textual da pergunta preservado no detalhe. |
| PerTexto | nvarchar(max) | Sim |  | Texto histórico da pergunta. |
| ResSituacao | nvarchar(50) | Sim |  | Situação respondida; validar os valores com o contrato HTTP e o histórico. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation SQL_Latin1_General_CP1_CI_AS: ResId, PerId, PerTexto, ResSituacao.

### 15 Avisos dos recibos

Tabela dbo.APPENVAVI. Avisos associados ao recibo por usuário e submission_id, em ordem. O contrato HTTP consultado define TANK_CAPACITY_EXCEEDED.

Chave primária: UsuId, EnvId, IteSeq. Colunas: 4.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| UsuId | uniqueidentifier | Não | PK FK | UUID do usuário titular do recibo. |
| EnvId | uniqueidentifier | Não | PK FK | submission_id do recibo. |
| IteSeq | int | Não | PK | Ordem original do item, iniciando em 1. |
| AviCodigo | nvarchar(max) | Sim |  | Código do aviso do recibo. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation SQL_Latin1_General_CP1_CI_AS: AviCodigo.

### 16 Medidores de referência simulados

Tabela dbo.APPFROSIM. Lista ordenada dos medidores marcados como simulados na referência da frota. A trigger desta tabela incrementa a versão da referência ao inserir, alterar ou excluir detalhes.

Chave primária: FroId, IteSeq. Colunas: 3.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| FroId | nvarchar(320) | Não | PK FK | Código textual da frota do aplicativo; respeitar sua collation e o vínculo com o cabeçalho. |
| IteSeq | int | Não | PK | Ordem original do item, iniciando em 1. |
| SimMed | nvarchar(30) | Sim |  | Nome do medidor simulado, como km, engine ou elevator; preservar a ordem e validar o domínio na API. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: FroId.

Collation SQL_Latin1_General_CP1_CI_AS: SimMed.

### 17 Credenciais de dispositivos

Tabela private.diesel_devices. Credenciais e validade do envio de dispositivos por usuário e dispositivo. Não equivale à sessão interativa do login.

Chave primária: user_id, device_id. Colunas: 5.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| user_id | uniqueidentifier | Não | PK | UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente. |
| device_id | uniqueidentifier | Não | PK | UUID do dispositivo vinculado ao usuário. |
| email | nvarchar(320) | Não |  | E-mail que identifica o perfil ou a conta; não equivale ao UUID de usuário. |
| token_hash | varbinary(32) | Não | UQ | Hash da credencial de sessão ou dispositivo; não é o token utilizável e não deve ser exposto. |
| expires_at | datetimeoffset(7) | Não |  | Data e hora limite da credencial. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: email.

### 18 Fotos existentes de ocorrências

Tabela private.diesel_occurrence_photos. Conteúdo da foto associado à ocorrência. O formato atual é data URL em texto e não é JSON. Não foram implementadas fotos de frotas ou uma migração de armazenamento de imagens.

Chave primária: operation_id. Colunas: 2.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| operation_id | uniqueidentifier | Não | PK FK | UUID da operação associada ao recibo ou à foto. O destino lógico depende do tipo de operação. |
| data_url | nvarchar(max) | Não |  | Conteúdo existente da foto em data URL; o CHECK limita 280000 caracteres pela função text_length. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: data_url.

CHECKs aplicáveis: diesel_occurrence_photos_data_url_check. As expressões completas constam no anexo de estrutura.

### 19 Controle de tentativas de login

Tabela private.login_attempts. Contadores e janela de tentativas. A API deve implementar o limite e a expiração; uma tabela de contadores sozinha não executa limitação de acesso.

Chave primária: bucket. Colunas: 3.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| bucket | nvarchar(320) | Não | PK | Chave de agrupamento de tentativas de login definida pela API. |
| window_start | datetimeoffset(7) | Não |  | Início da janela de contagem de tentativas. |
| attempts | int | Não |  | Quantidade de tentativas da janela. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: bucket.

### 20 Auditoria de remoções e restaurações

Tabela private.record_control_audit. Trilha de ações sobre registros, com autor, data e motivo. A remoção lógica deve preservar os dados operacionais e a possibilidade de rastrear a ação.

Chave primária: id. Colunas: 8.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | bigint | Não | PK ID | Identificador sequencial gerado pelo SQL Server; não substituir por um UUID nem preencher manualmente. |
| record_id | uniqueidentifier | Não |  | UUID do registro auditado; vínculo lógico dependente de kind. |
| kind | nvarchar(max) | Não |  | Tipo do registro; conferir os valores aceitos no CHECK específico da tabela. |
| action | nvarchar(max) | Não |  | Ação auditada sobre o registro. |
| reason | nvarchar(max) | Sim |  | Motivo da ação ou correção. |
| actor_id | uniqueidentifier | Não |  | UUID do responsável autenticado pela ação. |
| actor_name | nvarchar(max) | Não |  | Nome do responsável preservado para auditoria. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| id | IDENTITY(1,1) |
| created_at | (sysdatetimeoffset()) |

Collation Latin1_General_100_BIN2: kind, action, reason, actor_name.

### 21 Auditoria de correções de referência

Tabela private.reference_corrections. Correções de leitura para frota ou local/material, com versões e estados tipados antes e depois. Os estados JSON estavam sem valores preenchidos na conversão; foram substituídos por campos para leitura de frota/local.

Chave primária: id. Colunas: 27.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | bigint | Não | PK ID | Identificador sequencial gerado pelo SQL Server; não substituir por um UUID nem preencher manualmente. |
| kind | varchar(8) | Não |  | Alvo da correção: fleet ou location, com preenchimento de chaves mutuamente exclusivo. |
| fleet_code | nvarchar(320) | Sim |  | Código textual da frota corrigida, presente quando kind é fleet. |
| local_code | nvarchar(30) | Sim |  | Código textual do local; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| material_code | nvarchar(30) | Sim |  | Código textual do material; os CHECKs de cadastro exigem código numérico de até 30 caracteres. |
| reason | nvarchar(1000) | Não |  | Motivo da ação ou correção. |
| actor_id | uniqueidentifier | Não |  | UUID do responsável autenticado pela ação. |
| actor_name | nvarchar(max) | Não |  | Nome do responsável preservado para auditoria. |
| before_version | bigint | Não |  | Versão anterior à correção. |
| after_version | bigint | Não |  | Versão posterior; o CHECK atual exige exatamente before_version mais 1. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |
| CorAntExiste | bit | Não |  | 1 quando o estado anteriormente guardado em before_value existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| CorAntKm | decimal(28,8) | Sim |  | Valor de referência de quilometragem neste estado, sem substituir NULL por zero. |
| CorAntMot | decimal(28,8) | Sim |  | Valor de referência do horímetro do motor neste estado. |
| CorAntEle | decimal(28,8) | Sim |  | Valor de referência do horímetro do elevador neste estado. |
| CorAntLoc | decimal(28,8) | Sim |  | Leitura de referência de registradora/local neste estado da correção. |
| CorAntOri | nvarchar(max) | Sim |  | Origem descritiva da referência; não comprova por si só que o valor foi homologado no ERP. |
| CorAntDat | datetimeoffset(7) | Sim |  | Data e hora tipada de recordedAt; interpretar junto ao texto original quando necessário. |
| CorAntDatTxt | nvarchar(128) | Sim |  | Texto ISO original de recordedAt, preservando a informação recebida, inclusive data sem hora. |
| CorPosExiste | bit | Não |  | 1 quando o estado anteriormente guardado em after_value existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| CorPosKm | decimal(28,8) | Sim |  | Valor de referência de quilometragem neste estado, sem substituir NULL por zero. |
| CorPosMot | decimal(28,8) | Sim |  | Valor de referência do horímetro do motor neste estado. |
| CorPosEle | decimal(28,8) | Sim |  | Valor de referência do horímetro do elevador neste estado. |
| CorPosLoc | decimal(28,8) | Sim |  | Leitura de referência de registradora/local neste estado da correção. |
| CorPosOri | nvarchar(max) | Sim |  | Origem descritiva da referência; não comprova por si só que o valor foi homologado no ERP. |
| CorPosDat | datetimeoffset(7) | Sim |  | Data e hora tipada de recordedAt; interpretar junto ao texto original quando necessário. |
| CorPosDatTxt | nvarchar(128) | Sim |  | Texto ISO original de recordedAt, preservando a informação recebida, inclusive data sem hora. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| id | IDENTITY(1,1) |
| created_at | (sysdatetimeoffset()) |

Collation SQL_Latin1_General_CP1_CI_AS: kind, reason, actor_name, CorAntOri, CorAntDatTxt, CorPosOri, CorPosDatTxt.

Collation Latin1_General_100_BIN2: fleet_code, local_code, material_code.

CHECKs aplicáveis: reference_corrections_target_check, reference_corrections_version_check. As expressões completas constam no anexo de estrutura.

### 22 Perfis removidos

Tabela private.removed_members. Estado do perfil e das permissões para permitir restauração. Remover um perfil de uso não autoriza apagar históricos do usuário nem recriar sua identidade.

Chave primária: email. Colunas: 18.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| email | nvarchar(320) | Não | PK | E-mail que identifica o perfil ou a conta; não equivale ao UUID de usuário. |
| removed_at | datetimeoffset(7) | Não |  | Data e hora da remoção lógica. |
| removed_by | uniqueidentifier | Não |  | UUID do responsável pela remoção. |
| removed_by_name | nvarchar(max) | Não |  | Nome do responsável preservado na remoção. |
| MemRemExiste | bit | Não |  | 1 quando o estado anteriormente guardado em member_data existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| MemRemId | uniqueidentifier | Sim |  | UUID preservado no estado histórico do perfil. |
| MemRemNome | nvarchar(max) | Sim |  | Nome preservado no estado histórico. |
| MemRemEmail | nvarchar(320) | Sim |  | E-mail preservado no estado histórico. |
| MemRemUsuario | nvarchar(320) | Sim |  | Username preservado no estado histórico. |
| MemRemPerfil | nvarchar(30) | Sim |  | Perfil preservado no estado histórico. |
| MemRemEstado | nvarchar(30) | Sim |  | Estado histórico, quando informado; não há enum SQL definido para esta coluna. |
| MemRemAcao | nvarchar(30) | Sim |  | Ação histórica, quando informada; não há enum SQL definido para esta coluna. |
| MemRemRemovido | bit | Sim |  | Indicação histórica de remoção, quando informada. |
| MemRemPermAbas | bit | Sim |  | Permissão histórica de refuel neste snapshot; NULL pode representar informação não existente no estado anterior. |
| MemRemPermTrans | bit | Sim |  | Permissão histórica de transfer neste snapshot; NULL pode representar informação não existente no estado anterior. |
| MemRemPermChk | bit | Sim |  | Permissão histórica de checklist neste snapshot; NULL pode representar informação não existente no estado anterior. |
| MemRemPermOcor | bit | Sim |  | Permissão histórica de occurrence neste snapshot; NULL pode representar informação não existente no estado anterior. |
| MemRemPermExiste | bit | Sim |  | Indica a existência de permissions no estado anterior; distingue ausência de um conjunto existente. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| removed_at | (sysdatetimeoffset()) |

Collation Latin1_General_100_BIN2: email, removed_by_name.

Collation SQL_Latin1_General_CP1_CI_AS: MemRemNome, MemRemEmail, MemRemUsuario, MemRemPerfil, MemRemEstado, MemRemAcao.

### 23 Recibos e idempotência

Tabela private.submissions. Associa um comando de um usuário a uma operação aceita. Mantém digest e versão de normalização; repetir o mesmo comando não deve criar um novo movimento.

Chave primária: user_id, submission_id. Colunas: 8.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| user_id | uniqueidentifier | Não | PK FK | UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente. |
| submission_id | uniqueidentifier | Não | PK | UUID do comando emitido pelo cliente, único dentro do usuário. Preservar nos reenvios. |
| operation_id | uniqueidentifier | Não | UQ | UUID da operação associada ao recibo ou à foto. O destino lógico depende do tipo de operação. |
| kind | varchar(10) | Não |  | Tipo lógico do recibo: refuel, transfer, occurrence ou checklist. |
| normalization_version | int | Não |  | Versão positiva da normalização usada no digest do comando. |
| command_digest | varbinary(32) | Não |  | Digest de 32 bytes do comando normalizado. Não recalcular comandos antigos ao migrar a API. |
| received_at | datetimeoffset(7) | Não |  | Data e hora em que o servidor recebeu o registro. |
| EnvAviExiste | bit | Não |  | 1 quando a coleção original existe, inclusive vazia; 0 quando ausente. A API deve informar o indicador ao inserir o cabeçalho. |

Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.

Collation Latin1_General_100_BIN2: kind.

CHECKs aplicáveis: submissions_digest_check, submissions_kind_check, submissions_version_check. As expressões completas constam no anexo de estrutura.

### 24 Auditoria de acesso dos usuários

Tabela private.user_access_audit. Preserva estados parciais anteriores e posteriores de perfil, permissões, ação e estado. Campos nulos em snapshots históricos não significam necessariamente permissão falsa.

Chave primária: id. Colunas: 33.

| Coluna | Tipo SQL | NULL | Chaves | Finalidade |
| --- | --- | --- | --- | --- |
| id | bigint | Não | PK ID | Identificador sequencial gerado pelo SQL Server; não substituir por um UUID nem preencher manualmente. |
| email | nvarchar(320) | Não |  | E-mail que identifica o perfil ou a conta; não equivale ao UUID de usuário. |
| actor_id | uniqueidentifier | Não |  | UUID do responsável autenticado pela ação. |
| actor_name | nvarchar(max) | Não |  | Nome do responsável preservado para auditoria. |
| created_at | datetimeoffset(7) | Não |  | Data e hora de criação/captura do registro; preservar o fuso e a origem da captura. |
| AcsAntExiste | bit | Não |  | 1 quando o estado anteriormente guardado em previous_access existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| AcsAntId | uniqueidentifier | Sim |  | UUID preservado no estado histórico do perfil. |
| AcsAntNome | nvarchar(max) | Sim |  | Nome preservado no estado histórico. |
| AcsAntEmail | nvarchar(320) | Sim |  | E-mail preservado no estado histórico. |
| AcsAntUsuario | nvarchar(320) | Sim |  | Username preservado no estado histórico. |
| AcsAntPerfil | nvarchar(30) | Sim |  | Perfil preservado no estado histórico. |
| AcsAntEstado | nvarchar(30) | Sim |  | Estado histórico, quando informado; não há enum SQL definido para esta coluna. |
| AcsAntAcao | nvarchar(30) | Sim |  | Ação histórica, quando informada; não há enum SQL definido para esta coluna. |
| AcsAntRemovido | bit | Sim |  | Indicação histórica de remoção, quando informada. |
| AcsAntPermAbas | bit | Sim |  | Permissão histórica de refuel neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsAntPermTrans | bit | Sim |  | Permissão histórica de transfer neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsAntPermChk | bit | Sim |  | Permissão histórica de checklist neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsAntPermOcor | bit | Sim |  | Permissão histórica de occurrence neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsAntPermExiste | bit | Sim |  | Indica a existência de permissions no estado anterior; distingue ausência de um conjunto existente. |
| AcsPosExiste | bit | Não |  | 1 quando o estado anteriormente guardado em new_access existe; 0 quando era ausente. Campo obrigatório sem DEFAULT. |
| AcsPosId | uniqueidentifier | Sim |  | UUID preservado no estado histórico do perfil. |
| AcsPosNome | nvarchar(max) | Sim |  | Nome preservado no estado histórico. |
| AcsPosEmail | nvarchar(320) | Sim |  | E-mail preservado no estado histórico. |
| AcsPosUsuario | nvarchar(320) | Sim |  | Username preservado no estado histórico. |
| AcsPosPerfil | nvarchar(30) | Sim |  | Perfil preservado no estado histórico. |
| AcsPosEstado | nvarchar(30) | Sim |  | Estado histórico, quando informado; não há enum SQL definido para esta coluna. |
| AcsPosAcao | nvarchar(30) | Sim |  | Ação histórica, quando informada; não há enum SQL definido para esta coluna. |
| AcsPosRemovido | bit | Sim |  | Indicação histórica de remoção, quando informada. |
| AcsPosPermAbas | bit | Sim |  | Permissão histórica de refuel neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsPosPermTrans | bit | Sim |  | Permissão histórica de transfer neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsPosPermChk | bit | Sim |  | Permissão histórica de checklist neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsPosPermOcor | bit | Sim |  | Permissão histórica de occurrence neste snapshot; NULL pode representar informação não existente no estado anterior. |
| AcsPosPermExiste | bit | Sim |  | Indica a existência de permissions no estado anterior; distingue ausência de um conjunto existente. |

Valores padrão e geração automática

| Coluna | Configuração |
| --- | --- |
| id | IDENTITY(1,1) |
| created_at | (sysdatetimeoffset()) |

Collation Latin1_General_100_BIN2: email, actor_name.

Collation SQL_Latin1_General_CP1_CI_AS: AcsAntNome, AcsAntEmail, AcsAntUsuario, AcsAntPerfil, AcsAntEstado, AcsAntAcao, AcsPosNome, AcsPosEmail, AcsPosUsuario, AcsPosPerfil, AcsPosEstado, AcsPosAcao.

## 07 Índices restrições e configuração exata

### Índices e unicidade

Foram encontrados 33 índices, incluindo os índices das chaves primárias e das restrições únicas. A lista abaixo indica a ordem das chaves; colunas INCLUDE e filtro, quando existentes, estão no script e nos metadados. Não acrescentar nem retirar índices somente por semelhança com o GMAIS.

| Tabela e índice | Definição |
| --- | --- |
| app.diesel_checklist_templates / PK__diesel_c__E1EFD11B8C6FEA03 | PK; CLUSTERED; UNIQUE; fleet ASC, version ASC |
| app.diesel_checklists / PK__diesel_c__3213E83FB830C72C | PK; CLUSTERED; UNIQUE; id ASC |
| app.diesel_checklists / checklist_received | NONCLUSTERED; fleet ASC, received_at DESC |
| app.diesel_checklists / diesel_checklists_fleet_received | NONCLUSTERED; fleet ASC, received_at DESC |
| app.diesel_locations / PK__diesel_l__D99E8C206E78C1B7 | PK; CLUSTERED; UNIQUE; local_code ASC, material_code ASC |
| app.diesel_materials / PK__diesel_m__047B7CDA2B86E77F | PK; CLUSTERED; UNIQUE; material_code ASC |
| app.diesel_operations / PK__diesel_o__3213E83FFE107CC8 | PK; CLUSTERED; UNIQUE; id ASC |
| app.fleets / PK__fleets__3213E83FC4CE7D02 | PK; CLUSTERED; UNIQUE; id ASC |
| app.members / PK__members__AB6E6165A69DA332 | PK; CLUSTERED; UNIQUE; email ASC |
| app.members / UQ__members__F3DBC572A2D7B227 | UQ; NONCLUSTERED; UNIQUE; username ASC |
| app.records / PK__records__3213E83FF46AF2DF | PK; CLUSTERED; UNIQUE; id ASC |
| app.records / records_fleet | NONCLUSTERED; fleet ASC |
| app.records / records_user | NONCLUSTERED; user_id ASC |
| app.records / records_received | NONCLUSTERED; received_at DESC |
| app.settings / PK__settings__3213E83F18AF0300 | PK; CLUSTERED; UNIQUE; id ASC |
| app_auth.sessions / PK__sessions__9F6BDB12820C54FB | PK; CLUSTERED; UNIQUE; token_hash ASC |
| app_auth.users / PK__users__3213E83F170AC527 | PK; CLUSTERED; UNIQUE; id ASC |
| app_auth.users / UQ__users__AB6E6164C62332EC | UQ; NONCLUSTERED; UNIQUE; email ASC |
| dbo.APPCHKACO / PK_APPCHKACO | PK; CLUSTERED; UNIQUE; ChkId ASC, PerChave ASC |
| dbo.APPCHKPER / PK_APPCHKPER | PK; CLUSTERED; UNIQUE; FroId ASC, ChkVer ASC, IteSeq ASC |
| dbo.APPCHKRES / PK_APPCHKRES | PK; CLUSTERED; UNIQUE; ChkId ASC, IteSeq ASC |
| dbo.APPENVAVI / PK_APPENVAVI | PK; CLUSTERED; UNIQUE; UsuId ASC, EnvId ASC, IteSeq ASC |
| dbo.APPFROSIM / PK_APPFROSIM | PK; CLUSTERED; UNIQUE; FroId ASC, IteSeq ASC |
| private.diesel_devices / PK__diesel_d__1A0EB2D70F195D4F | PK; CLUSTERED; UNIQUE; user_id ASC, device_id ASC |
| private.diesel_devices / UQ__diesel_d__9F6BDB13F594C213 | UQ; NONCLUSTERED; UNIQUE; token_hash ASC |
| private.diesel_occurrence_photos / PK__diesel_o__9DE17123F92F65A2 | PK; CLUSTERED; UNIQUE; operation_id ASC |
| private.login_attempts / PK__login_at__901028CA53858F80 | PK; CLUSTERED; UNIQUE; bucket ASC |
| private.record_control_audit / PK__record_c__3213E83F3D9FBC20 | PK; CLUSTERED; UNIQUE; id ASC |
| private.reference_corrections / PK__referenc__3213E83FFFBD45E7 | PK; CLUSTERED; UNIQUE; id ASC |
| private.removed_members / PK__removed___AB6E6165AE1FEA79 | PK; CLUSTERED; UNIQUE; email ASC |
| private.submissions / submissions_primary_key | PK; CLUSTERED; UNIQUE; user_id ASC, submission_id ASC |
| private.submissions / submissions_operation_unique | UQ; NONCLUSTERED; UNIQUE; operation_id ASC |
| private.user_access_audit / PK__user_acc__3213E83F91ABA306 | PK; CLUSTERED; UNIQUE; id ASC |

### Regras CHECK

Existem 49 CHECKs. Algumas regras legadas possuem mais de uma restrição equivalente; a documentação não removeu duplicidades nem mudou suas expressões. O SQL de estrutura anexo contém cada nome e definição exata.

| Tabela e restrição | Regra |
| --- | --- |
| app.diesel_checklist_templates / diesel_checklist_templates_version_check | Versão positiva. |
| app.diesel_checklists / CK__diesel_ch__grade__7B5B524B | Classificação entre PERFEITO, ATENCAO e CRITICO. |
| app.diesel_checklists / diesel_checklists_grade_check | Classificação entre PERFEITO, ATENCAO e CRITICO. |
| app.diesel_locations / diesel_locations_last_meter_check | Leitura informada entre zero e 1000000000. |
| app.diesel_locations / diesel_locations_last_verified_meter_check | Leitura informada entre zero e 1000000000. |
| app.diesel_locations / diesel_locations_local_code_check | Código textual numérico de 1 a 30 caracteres. |
| app.diesel_locations / diesel_locations_material_code_check | Código textual numérico de 1 a 30 caracteres. |
| app.diesel_locations / diesel_locations_reference_version_check | Versão de referência não negativa. |
| app.diesel_materials / diesel_materials_material_code_check | Código textual numérico de 1 a 30 caracteres. |
| app.diesel_operations / CK__diesel_ope__kind__7A672E12 | Tipo transfer ou occurrence. |
| app.diesel_operations / diesel_operation_context_required | Ocorrência ou contexto local/material numérico válido para os demais movimentos. |
| app.diesel_operations / diesel_operations_kind_check | Tipo transfer ou occurrence. |
| app.diesel_operations / operation_recorder_readings | Leituras/volume todos nulos, ou transferência com faixa válida e volume igual à diferença. |
| app.fleets / CK_FroMedScalar | Configuração de medidores existente, três bits não nulos, ao menos um habilitado e elevador restrito aos tipos permitidos. |
| app.fleets / fleets_model_check | Descrição de modelo com até 120 caracteres. |
| app.fleets / fleets_reference_version_check | Versão de referência não negativa. |
| app.fleets / fleets_tank_capacity_check | Capacidade informada maior que zero e até 100000. |
| app.members / CK__members__name__73BA3083 | Comprimento do nome entre 2 e 120. |
| app.members / CK__members__role__72C60C4A | Perfil admin ou operator. |
| app.members / CK__members__usernam__74AE54BC | Conferir expressão integral no anexo SQL. |
| app.members / CK_UsuPermScalar | Configuração de permissões existente e quatro bits não nulos. |
| app.members / members_email_check | E-mail armazenado em minúsculas. |
| app.members / members_name_check | Comprimento do nome entre 2 e 120. |
| app.members / members_role_check | Perfil admin ou operator. |
| app.members / members_username_valid | Tamanho e/ou caracteres permitidos para username; conferir expressão exata. |
| app.records / CK__records__capture__797309D9 | Conferir expressão integral no anexo SQL. |
| app.records / CK__records__elevato__778AC167 | Conferir expressão integral no anexo SQL. |
| app.records / CK__records__engine__76969D2E | Leitura informada entre zero e 1000000000. |
| app.records / CK__records__km__787EE5A0 | Leitura informada entre zero e 1000000000. |
| app.records / CK__records__liters__75A278F5 | Litros maiores que zero e até 1000000000. |
| app.records / records_capture_fields | full exige start/end; quick exige ambos nulos e assinatura account. |
| app.records / records_capture_mode_check | Modo legado quick ou full. |
| app.records / records_check | Leitura end maior que start e limitada a 1000000000. |
| app.records / records_elevator_check | Leitura informada entre zero e 1000000000. |
| app.records / records_engine_check | Leitura informada entre zero e 1000000000. |
| app.records / records_identity | Origem account exige user_id e ausência de submission_key; declared exige submission_key e ausência de user_id. |
| app.records / records_km_check | Leitura informada entre zero e 1000000000. |
| app.records / records_liters_check | Litros maiores que zero e até 1000000000. |
| app.records / records_notes_check | Observação com até 1000 caracteres. |
| app.records / records_signature_source_check | Origem account ou declared. |
| app.records / records_start_check | Leitura informada entre zero e 1000000000. |
| app.records / records_work_front_length | Frente nula ou com até 240 bytes em nvarchar. |
| app_auth.users / users_temporary_password_state_check | Flag de troca obrigatória e data de expiração temporária devem ser coerentes. |
| private.diesel_occurrence_photos / diesel_occurrence_photos_data_url_check | Foto em texto limitada a 280000 caracteres. |
| private.reference_corrections / reference_corrections_target_check | Alvo fleet com frota e sem local/material, ou location com local/material e sem frota. |
| private.reference_corrections / reference_corrections_version_check | Versões não negativas; posterior maior e exatamente anterior + 1. |
| private.submissions / submissions_digest_check | Digest com exatamente 32 bytes. |
| private.submissions / submissions_kind_check | Tipo do recibo entre os quatro tipos de operação. |
| private.submissions / submissions_version_check | Versão de normalização positiva. |

### Marcos de migração

| Escopo e propriedade | Valor |
| --- | --- |
| Banco / Abencoada.Gmais.Retired | 20261208-retire-empty-gmais-schema |
| Banco / Abencoada.RelationalStorage | 20261208-relational-storage |
| app.fleets / Abencoada.FleetScalarColumns | replaced-by-relational-20261208 |

Os marcos indicam etapas aplicadas e proteções de recriação. Não substituem a conferência física nem devem ser apagados para reaplicar scripts históricos. Futuras mudanças precisam de migrations ordenadas e validação dos dados.

## 08 Entrega ao desenvolvedor e critérios de aceite

O pacote contém o manual editável, a versão Markdown, o script de estrutura sem dados, os metadados completos do APP, as referências de esquema do GMAIS, o contrato OpenAPI consultado, as consultas de conferência e as migrations históricas da mudança. Não contém credenciais, hashes reais de usuários, tokens, backups ou registros de negócio.

- Confirmar a leitura da estrutura e dos pontos de atenção de versões, collation, defaults e chaves antes de alterar os modelos da API.

- Adaptar a inicialização, login, perfil e bootstrap e demonstrar respostas autenticadas corretas.

- Adaptar os quatro tipos de operação, detalhes e recibos, com transação e idempotência homologadas.

- Demonstrar o acesso correto por conta/perfil e o comportamento de concorrência e auditoria.

- Apresentar o contrato HTTP atualizado, a configuração de publicação e o procedimento de recuperação, preservando os dados dos aparelhos.

- Fechar separadamente o mapeamento de empresa/filial e as interfaces de integração com o GMAIS. Não tratar essa integração como já implementada.

### Arquivos de referência

| Arquivo no pacote | Finalidade |
| --- | --- |
| Manual tecnico APP_ABENCOADA.docx | Manual editável para leitura e encaminhamento. |
| manual-banco-APP_ABENCOADA.md | Mesmo conteúdo técnico em texto versionável. |
| APP_ABENCOADA-20261208.schema.sql | Estrutura sem dados para análise ou homologação em ambiente vazio; não aplicar sobre produção. |
| APP_ABENCOADA-20261208.schema.json | Catálogo do APP com todas as colunas, defaults, chaves, índices, CHECKs e rotinas. |
| GMAIS-referencias-20261208.schema.json | Metadados de 16 tabelas do ERP estudadas; não é exportação de seus dados. |
| API-20261208.openapi.json | Contrato HTTP publicado consultado nesta entrega. |
| API-20261208.status.json | Resultado sanitizado das verificações HTTP, sem sessão ou credencial. |
| consultas | SELECTs para conferir estrutura e frotas com valores simples. |
| historico_migracoes | Scripts aplicados mantidos para auditoria; não executar em lote sobre o banco atual. |

Fonte primária da estrutura: catálogos sys.tables, sys.columns, sys.types, sys.indexes, sys.foreign_keys, sys.check_constraints, sys.sql_modules e opções de sys.databases, consultados sem alterar os bancos. A documentação e os scripts aplicados estão em https://github.com/abencoada-agricola/App-Abencoada .
