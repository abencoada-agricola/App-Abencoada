# API para Android e painel web

Este documento descreve o que o servidor precisa entregar para o aplicativo funcionar com o APP_ABENCOADA e os cadastros oficiais do GMAIS. O código do cliente foi ajustado; a API externa ainda precisa implementar este contrato e ser testada com o banco atual. Nenhuma integração de dados com o ERP é executada por este documento.

## Responsabilidades dos sistemas

| Sistema | Responsabilidade |
| --- | --- |
| GMAIS | Origem oficial de usuários, frotas, materiais, locais e seus atributos confirmados. Empresa, filial, situação e origem de cada campo precisam ser definidos pelo responsável pela integração. |
| APP_ABENCOADA | Operações, referências locais necessárias, histórico, versões de checklist, permissões próprias do app, sessões, dispositivos, recibos e auditorias. Estado atual: 21 tabelas, 233 campos e 44 CHECKs. |
| API HTTPS | Autenticar, autorizar por usuário e escopo, sincronizar referências, validar, executar transações SQL, acessar o S3 e devolver respostas compatíveis. SQL e S3 não são acessados diretamente pelos celulares. |
| Android | Capturar abastecimento, transferência, ocorrência com foto e checklist; manter fila, rascunho e acesso offline; reconciliar cada envio com o recibo do servidor. |
| Painel web | Consultas, filtros, totais, relatórios, exportação, QR Codes, acompanhamento, checklists, providências, exclusão/restauração de operações e permissões específicas do app. |

No cliente API v1 foram retiradas as ações de cadastrar/importar/editar frota, alterar seus medidores, criar usuário e redefinir a senha de outra pessoa. Esses cadastros e acessos devem ser tratados na origem autorizada. As permissões das quatro funções e o perfil do app continuam administráveis; a API deve distinguir isso do cadastro oficial e impedir ampliação indevida do acesso ERP. As rotas antigas não devem recriar cadastros ou tabelas retiradas, mesmo se outro cliente tentar chamá-las.

## Conexão e publicação

A URL base é https://gmaiserp-api.gmais-sistemas.com.br, sem /docs ou /api/v1 no campo de configuração. Site: https://abencoada-agricola.github.io/App-Abencoada/. O cabeçalho Origin do site é https://abencoada-agricola.github.io; o Android utiliza https://localhost. Liberar esses valores exatos no CORS, com OPTIONS, GET, POST, PUT, PATCH e os cabeçalhos Authorization, Content-Type e Accept. Devolver CORS também nas respostas de erro. Se usar Retry-After ou X-Request-ID, expor esses cabeçalhos ao navegador. A origem localhost não substitui token nem autorização.

O site usa APP_BACKEND=api-v1 e API_V1_URL na publicação; o Android utiliza a mesma configuração incorporada ao APK. Manter a URL base e os UUIDs dos usuários durante a troca da API. Não limpar IndexedDB, fila cifrada, recibos ou rascunhos. Não distribuir conexão SQL, senha de banco ou credencial S3 no cliente.

## Rotas utilizadas pelo cliente

As rotas abaixo são relativas à URL base. Respostas de sucesso devem conter JSON válido; respostas sem conteúdo usam HTTP 204. Consultas em lista usam items e next_cursor, com cursor estável e sem repetição. O cliente solicita limit=200 e percorre todas as páginas; a API pode limitar o tamanho efetivo e devolver o próximo cursor.

| Método e rota | Entrada ou uso | Resposta e responsabilidade |
| --- | --- | --- |
| POST /api/v1/auth/login | username e password | token, expires_at, password_change_required e user. Validar a credencial oficial pelo mecanismo acordado. |
| POST /api/v1/auth/logout | Bearer atual | Revogar a sessão e os acessos definidos pela política; HTTP 204. |
| PUT /api/v1/auth/password | current_password e new_password | Fluxo de troca quando a API indicar senha temporária. Não alterar silenciosamente credencial ERP; implementar a delegação autorizada ou não exigir esse fluxo. HTTP 204 e nova autenticação. |
| POST /api/v1/devices | device_id | device_id, token e expires_at para envio em segundo plano, ligados à conta e permissões. Revogar em caso de bloqueio conforme política. |
| GET /api/v1/bootstrap | Bearer | user, fleets, locations, materials, rules, checklist_templates e generated_at. Snapshot completo e coerente, autorizado para a conta. |
| POST /api/v1/operations | submission_id, kind, captured_at e data | Recibo da operação após confirmação transacional. Atende aos quatro tipos detalhados abaixo. |
| GET /api/v1/submissions/{submission_id} | ID do envio original | Recibo persistido da própria conta, ou 404 somente se o envio não foi recebido. Permite recuperar resposta perdida. |
| GET /api/v1/operations | kind, state, limit e cursor | items de resumo: id, submission_id, kind, state, operator, fleet_code quando aplicável, received_at e demais campos do contrato. Respeitar a visibilidade do operador e do gestor. |
| GET /api/v1/operations/{operation_id} | UUID da operação | Resumo, captured_at, data completa e motivo de remoção quando aplicável. Os detalhes alimentam relatórios e leituras anteriores; não devolver só o resumo. |
| GET /api/v1/operations/{operation_id}/photo | Bearer e UUID | Objeto com photo no formato Data URL JPEG esperado pelo painel; ler o arquivo no S3 e autorizar a consulta. Não guardar o conteúdo no SQL. |
| POST /api/v1/operations/{operation_id}/remove | reason | Exclusão lógica autorizada, com motivo, autor, data e auditoria. Preservar operação e recibo. |
| POST /api/v1/operations/{operation_id}/restore | UUID da operação | Restauração autorizada e auditada; não criar segunda operação ou segundo recibo. |
| GET /api/v1/members | state=active, limit e cursor | Usuários oficiais vinculados ao app: UUID, nome, username, perfil e quatro permissões. Não devolver senha ou hash. |
| PATCH /api/v1/members/{member_id} | role e permissions | Alterar somente perfil/permissões específicas do app, com autorização, escopo e auditoria. Não editar nome, login, e-mail ou senha oficial por essa rota. |
| PUT /api/v1/rules | allow_future_date | Atualizar a configuração do app e devolver o estado. As regras também precisam ser validadas no servidor. |
| POST /api/v1/fleets/{fleet_code}/checklist-templates | expected_version e questions | Criar versão imutável de perguntas. Preservar IDs válidos e rejeitar concorrência; devolver a nova versão e incluí-la no bootstrap. |
| POST /api/v1/checklists/{checklist_id}/resolutions | question_id e notes | Registrar providência com autor e horário do servidor; refletir a situação no próximo detalhe/histórico. |

GET /health/live e GET /health/ready devem indicar disponibilidade do processo e prontidão das dependências. Não são evidência de login, escrita SQL, sincronização ERP ou S3 funcionando. GET /api/v1/me, consultas de frotas/locais e revogação de dispositivo podem ser mantidos como recursos administrativos, embora não substituam o bootstrap do cliente.

## Login e identidade

user contém id em UUID estável, name, username, role igual a admin ou operator e permissions com refuel, transfer, checklist e occurrence em booleanos. O código numérico do usuário do ERP não pode substituir o UUID local. Vincular o cadastro oficial à conta existente e aos históricos, inclusive se nome, login ou e-mail mudar. Não deduzir esse vínculo apenas pelo nome.

Definir quem autentica a senha, como são bloqueio, expiração, troca e revogação e como empresa/filial limitam a conta. Cadastro disponível no ERP não comprova compatibilidade do hash. Não copiar senhas ou assumir algoritmo. Se a API mantiver senha temporária na transição, implementar password_change_required e PUT /auth/password; caso a autenticação seja exclusivamente delegada ao ERP, não exigir uma troca que a API não consegue realizar.

Login deve tratar usuário/senha inválidos com 401 e código INVALID_CREDENTIALS; sessão expirada com 401 UNAUTHENTICATED; conta sem acesso com 403. Tokens de dispositivo são credenciais restritas e revogáveis, não senhas ERP. A API deve confirmar a autoria pelo Bearer, ignorando qualquer operador ou usuário recebido do aparelho como fonte de autorização.

## Catálogo e integração com o ERP

Cada frota precisa de code textual preservado, name, type, model, active, meter_fields com km/engine/elevator em booleanos, tank_capacity como decimal textual ou null, is_test e version. Resolver o código público para FroId int internamente. Não renumerar QR Codes nem converter códigos externos para int. Definir medidores/unidades pelo modelo oficial, sem inferir pelo nome da máquina.

Cada par local/material contém local_code, material_code, local_name, material_name, reading decimal textual ou null, is_test, simulated_meter e version. Materiais contêm code e name. Manter zeros à esquerda; os códigos de local/material respeitam as regras atuais de 30 caracteres e caracteres permitidos do SQL. LomMedidorSimulado é distinto da tabela de medidores simulados de frota já retirada; não omitir o booleano exigido pelo cliente sem combinar uma alteração de contrato.

rules contém allow_future_date obrigatório. Pode incluir match_meter e checklist_enabled em booleanos para refletir CfgConfereMedidores e CfgChecklistAtivo. Sem esses dois campos, o cliente mantém as duas regras habilitadas por compatibilidade; valores com tipo incorreto são rejeitados. O painel atual altera somente allow_future_date.

checklist_templates contém fleet_code, version e questions com id UUID e text. Devolver as versões necessárias aos históricos; não reescrever a pergunta de um checklist respondido pelo texto do modelo mais recente. generated_at é ISO 8601 com fuso. O aplicativo substitui o catálogo da mesma conta sem apagar suas pendências; uma carga incompleta não pode parecer um catálogo oficial vazio.

A API deve definir o vínculo completo empresa/filial/código antes de sincronizar. Códigos iguais em empresas diferentes não podem colidir. FROTAS do ERP tem escopo de empresa/código; locais de estoque têm empresa/filial/local. Se forem necessários campos de vínculo novos no APP_ABENCOADA, especificar e migrar de forma aditiva antes de ativar a sincronização. O banco atual não implementa sozinho esse vínculo nem uma sincronização agendada.

Definir lote completo/incremental, chave, origem de cada campo, atualização, retomada de falha e inativação. Ausência em uma página, timeout ou lote interrompido não é exclusão. Não apagar referências de operações antigas. Esta etapa não autoriza copiar dados do GMAIS nem gravar movimentos no ERP; o retorno de movimentos ao ERP exige interface e regras próprias.

## Abastecimento

kind=refuel. data contém fleet_code, date como YYYY-MM-DD, mode igual a manual ou recorder, liters em string decimal, local_code, material_code, meter_fields e readings com os medidores efetivamente informados. Em recorder, enviar recorder_start e recorder_end; validar diferença, tolerância e sequência. Quilometragem nova segue a regra do cliente de número inteiro; não arredondar históricos antigos.

work_front é texto opcional, até 120 caracteres. Persistir em AbaFrenteTrabalhoDescricao e devolver em data.work_front no detalhe. Ausente não significa apagar a frente de outro registro. O valor atual é uma descrição, não um código de frente do ERP. Não descartar o campo para fazer uma requisição passar.

Gravar em app.ABASTECIMENTOS, resolver FroId, preencher autor autenticado, AbaData, AbaLitros, leituras, registradora, modo, indicadores de presença e snapshots conforme mapa. Preservar a capacidade conhecida no momento da captura e a confirmação de excesso. Aplicar regras de data futura, permissão, escopo, limites, monotonicidade e referência da registradora.

O detalhe devolve a registradora inicial/final e a frente de trabalho; o painel os usa em impressão/exportação. Para mostrar leituras anteriores, o cliente consulta abastecimentos aceitos e seus detalhes autorizados. Não usar leituras artificiais ou um cadastro ERP desatualizado como se fossem uma operação confirmada. Se houver referência oficial do ERP fora desse histórico, definir o contrato adicional e alinhar o cliente antes de adotá-la.

## Transferência

kind=transfer. data contém local_code, material_code, destination_code, recorder_start e recorder_end em strings decimais. O fluxo atual não exige frota. Aceitar a transição de comandos antigos preservados, sem eliminar vínculos históricos já registrados. Validar origem/destino, material, escopo e sequência da registradora; calcular os litros no servidor.

Gravar em app.MOVIMENTOS com MovTipo=transfer. Confirmar o avanço da registradora e o recibo na mesma transação. Devolver quantidades e códigos em data para a consulta administrativa; não depender de campos ausentes no resumo paginado.

## Ocorrência e foto

kind=occurrence. data.notes é obrigatório conforme a validação do domínio, até 2000 caracteres Unicode. Frota, local e material são vínculos opcionais quando informados; ocorrência geral não exige escolher contexto nem possuir um catálogo de frotas preenchido.

O cliente envia photo opcional como Data URL JPEG, já comprimida, com limite de 280000 caracteres. A API valida tamanho, MIME e conteúdo; define limite de corpo suficiente para o comando completo no proxy e no servidor. O arquivo vai para o S3; SQL recebe o movimento e MovTemFoto, sem base64, binário ou tabela nova de fotos/metadados nesta etapa.

Usar vínculo determinístico entre UUID da operação e chave do objeto, com escopo da empresa. Não armazenar URL pré-assinada como identificação permanente. Coordenar upload, transação, confirmação, compensação e arquivo órfão; não confirmar foto inexistente nem duplicar o arquivo em reenvio. Definir comportamento de remoção/restauração e retenção.

GET /operations/{id}/photo consulta o S3 e devolve o formato já esperado pelo painel, com autorização por operação. Se houver proposta de upload direto ou URL pré-assinada em vez desse transporte, combinar a mudança com Android, fila e painel antes da implantação. As credenciais S3 ficam somente no servidor.

## Checklist e providências

kind=checklist. data contém fleet_code, template_version e answers com question_id e status. Validar permissão, frota, versão existente e conjunto de respostas. Persistir cabeçalho, respostas e texto histórico da pergunta nas tabelas de checklist; o modelo respondido não pode ser substituído pela configuração atual.

O detalhe precisa devolver answers com question_id, status e text ou question_text preservado na captura, além de classificação e providências no formato do contrato. O painel prioriza esse texto histórico; a consulta ao modelo versionado é apenas compatibilidade para respostas antigas. Persistir providências em CHECKLIST_PROVIDENCIAS com autor autenticado e CprResolvidoEm; a resposta deve refletir o que foi confirmado.

O painel mantém edição de perguntas porque são configuração própria do app. Criar uma nova versão com expected_version, sem editar silenciosamente uma versão respondida. Não misturar a permissão de responder checklist no Android com a permissão administrativa de criar modelos ou resolver pendências.

## Consultas e funções administrativas

O operador vê somente registros autorizados; o gestor vê o conjunto permitido pelo seu escopo. A API deve aplicar esse filtro em listas, detalhes, fotos, recibos, checklists e providências, e não apenas no bootstrap. Não confiar em filtros ou botões do navegador para autorização.

O painel calcula indicadores e médias a partir dos detalhes confirmados, filtra por data/frota/trabalhador e exporta/imprime as leituras, frente, litros e autoria. As listas devem permitir percorrer todo o período sem perder linhas entre páginas; as quantidades e snapshots necessários devem existir nos detalhes. Registros removidos não entram nos totais ativos.

Exclusão/restauração de operações permanece disponível e usa os campos de remoção e REGISTROS_AUDITORIA. O arquivo USUARIOS_REMOVIDOS e a restauração independente de cadastro não existem mais. Atualizar qualquer tratamento de erro SQL que ainda cite uma das sete CHECKs retiradas, usando o nome mantido no mapa.

Permissões do app usam PrfPermiteAbastecimento, PrfPermiteTransferencia, PrfPermiteChecklist e PrfPermiteOcorrencia. A API autoriza quem pode alterá-las e registra o antes/depois; a concessão local não deve ultrapassar empresa, filial ou bloqueio da identidade oficial. Inativação deve ter política explícita para sessões, dispositivos e envios capturados offline antes do bloqueio.

## Transação e fila offline

O comando contém submission_id UUID gerado no aparelho, kind, captured_at com fuso e data. O mesmo usuário/comando tem no máximo um efeito. Usar ENVIOS_RECIBOS por UsuId/EnvComandoId, com o digest e versão de normalização existentes, sem recalcular o histórico durante esta adaptação.

Autorizar e validar antes de gravar. Operação, detalhes, avanço de referência, auditoria e recibo são confirmados na mesma transação SQL. Reenvio idêntico retorna o mesmo id da operação; chave igual com conteúdo diferente gera 409 IDEMPOTENCY_CONFLICT. Dois envios simultâneos, inclusive JavaScript e Worker Android, não podem criar duas linhas.

Recibo contém id UUID da operação, submission_id original, kind, received_at, duplicate booleano, state e warnings como array. Depois de timeout, falha de rede ou encerramento do app, GET /submissions/{id} deve localizar o recibo durável. Não devolver 404 para um comando já confirmado nem 200 antes do commit. Não mudar UUID ou URL para contornar um conflito.

O app preserva filas e rascunhos. 401/403 bloqueiam envio até regularização; 409/422 de validação permitem revisão; falha de rede, 429 e 5xx exigem tentativa posterior e reconciliação. Só marcar como enviado após recibo válido. A API precisa documentar a política de comandos antigos, com correção explícita em vez de descartar conteúdo ou limpar a fila.

## Erros e limites

Responder com error contendo code, message, fields e context quando aplicáveis, e request_id para rastreio. fields informa o caminho do campo inválido; context pode devolver medidores atuais, capacidade ou referência necessária à revisão. O cliente apresenta mensagens em português e não deve exibir SQL ou rastros internos.

Usar 400 para comando malformado, 401 para credencial inválida/expirada, 403 para acesso negado, 404 para referência não encontrada, 409 para concorrência/idempotência, 422 para validação, 429 para limitação e 5xx para falha transitória. Definir códigos como READING_CONFLICT, METER_CONFIGURATION_CHANGED, VERSION_CONFLICT, VALIDATION_ERROR e IDEMPOTENCY_CONFLICT conforme o contrato. Não responder 200 com um objeto de erro.

Validar capacidades Unicode e UTF-16 antes de gravar. Materiais: 70 caracteres Unicode; locais: 40; ocorrência: 2000; providência: 1000; pergunta: 500; frente: 120. Códigos locais/materiais respeitam 30 caracteres e domínio do banco. Quantidades e leituras viajam como strings decimais, com até oito casas e limites do SQL; não usar float nem truncar dados.

## Datas e versões

Eventos usam datetimeoffset(7), ISO 8601 com Z ou offset explícito e até sete casas. Preservar precisão e instante, inclusive ao ordenar. AbaData é date do dia operacional e não deve ser deslocada por conversão para UTC. As cópias textuais antigas foram retiradas; ler somente os campos tipados indicados no mapa.

Nas correções de medidores, comparar a versão esperada, bloquear a referência e obter a versão final real após as triggers. MEDIDORES_CORRECOES exige versão anterior não negativa e posterior maior que a anterior; não presumir incremento exatamente igual a um. O cliente atual não oferece edição livre dos medidores oficiais no painel; uma correção administrativa deve ter comando autorizado e finalidade distinta da edição do cadastro ERP.

## Testes da implementação externa

Preparar ambiente de homologação e massa fictícia. Testar login válido/inválido, expiração, troca exigida, logout, revogação e duas contas/empresas com acessos diferentes. Conferir bootstrap completo, inativos, versão de perguntas, códigos com zeros à esquerda, medidores e precisão.

Executar os quatro tipos de operação e conferir SQL, histórico, filtros, totais, relatórios, exclusão/restauração, providências e permissões. Testar limite/excesso, leitura anterior, frente, Unicode, data futura e horário perto da meia-noite com offsets diferentes. Repetir envio, provocar resposta perdida, falha parcial e concorrência.

Testar foto ausente/presente, S3 indisponível, upload concluído com SQL falhando, acesso indevido a foto e recuperação do vínculo. No Android físico, testar câmera, QR, aplicativo encerrado, troca de rede e atualização do APK com fila pendente. No site, testar as mesmas contas e os dados produzidos pelo aparelho. Não usar o GMAIS real como massa de teste sem autorização específica.

O OpenAPI de referência atualizado e o manifesto de requisitos estão neste diretório. O verificador local confere rotas, tipos essenciais e Frente de Trabalho; os testes de regra, autorização, SQL, S3 e dispositivo completam a validação. A implementação do provedor deve devolver sua documentação correspondente ao servidor que realmente foi publicado.
