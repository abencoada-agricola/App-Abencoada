# Guia de adaptação da API ao APP_ABENCOADA

Revisão de 11/12/2026. Destinado ao responsável pela implementação da API. Este é o roteiro principal para adaptar o servidor ao banco atual e ao modelo conjunto com o GMAIS. A publicação deste guia não executa migrações, não implanta código da API e não autoriza consultar ou importar registros do ERP.

## Resultado esperado

Android e site continuam consumindo HTTPS. O GMAIS é a origem dos cadastros oficiais; o APP_ABENCOADA mantém as referências necessárias ao aplicativo, os movimentos, históricos, configurações, recibos e controles de acesso. Imagens ficam no S3, sem conteúdo de imagem ou tabela nova de fotos/metadados no SQL nesta etapa.

O banco atual tem **21 tabelas, 233 colunas, 12 FKs, 44 CHECKs, 30 índices e quatro triggers**. Não recriar tabelas antigas nem executar migrations de instalação para fazê-las reaparecer. O aplicativo ainda não foi homologado com a API recriada e a sincronização real do ERP não foi implementada nesta revisão.

## Fontes que devem orientar a implementação

| Arquivo | Como usar |
| --- | --- |
| [Mapa completo de campos](mapeamento-persistencia-20261210.csv) | Substituir nomes antigos, tipos, nulabilidade, vínculos e defaults nos modelos/consultas. Contém os 233 campos atuais. |
| [Mapa estruturado](mapeamento-persistencia-20261210.json) | Ler columns como estado atual; retired_columns contém apenas campos retirados. integration_design descreve projeto pendente, não sincronização implantada. |
| [Catálogo físico de 11/12](../database/APP_ABENCOADA-20261211-checks.schema.json) | Conferir colunas, PKs, FKs, CHECKs, índices, triggers e configurações. Contém metadados, sem registros operacionais. |
| [Persistência atual](persistencia-20261210.md) | Consultar identidade, escrita das operações, recibos e regras de versão. A atualização de 11/12 prevalece sobre contagens históricas. |
| [Limites de entrada](limites-entrada-20261210.json) | Implementar validações antes de gravar, alinhadas à capacidade física Unicode. |
| [Modelo conjunto dos bancos](modelo-conjunto-gmais-20261210.md) | Definir origem de cadastro, complemento local, escopo e transição. |
| [Revisão de prontidão](revisao-prontidao-20261211.md) | Ver os testes executados e o que ainda depende da API real. |
| [Limpeza aplicada](limpeza-campos-20261211.md) | Conferir os sete campos retirados, a compatibilidade legada e o tratamento na API. As revisões anteriores de 250 e 243 campos são históricas. |
| [Manual Word](downloads/instrucoes-adaptacao-api.docx) | Consultar explicações de tabelas, campos e responsabilidades. |

O [OpenAPI histórico](openapi-luiz.json) registra o contrato de origem e ajuda a localizar rotas e DTOs. Não é um script de criação do banco nem uma especificação final aprovada da integração ERP. O [contrato atual de referência](contrato-cliente-atual.openapi.json) incorpora a Frente de Trabalho e as rotas do cliente; deve ser implementado pelo servidor externo.

## Funcionamento completo da API

O [capítulo funcional](funcionamento-completo-api.md) detalha todas as funções e responsabilidades. Seu conteúdo completo também está incluído no Word.

<!-- API_FUNCTIONS -->

## Etapa 1 Preparar o ambiente sem alterar a origem

1. Confirmar com o responsável pelo ERP a interface autorizada, o escopo de leitura e quais cadastros/atributos são oficiais.
2. Desenvolver primeiro em banco isolado com dados fictícios. Não usar este guia como autorização de carga real do GMAIS, nem executar suas procedures ou triggers para testar o app.
3. Conferir conexão ao APP_ABENCOADA e migrations já aplicadas. Desabilitar criação automática de estrutura antiga pelo ORM ou startup.
4. Gerar backup verificável antes de qualquer nova alteração física. Criar migração nova e ordenada; não editar migrations já aplicadas.
5. Registrar as decisões pendentes de identidade, empresa/filial, unidades, situação, autenticação, S3 e campos exclusivos do app antes de implementar conversões.

## Etapa 2 Adaptar modelos e consultas ao SQL atual

| Área | Persistência atual |
| --- | --- |
| Frotas | app.FROTAS |
| Materiais e pares de local | app.MATERIAIS e app.LOCAIS_MATERIAIS |
| Abastecimentos | app.ABASTECIMENTOS |
| Transferências e ocorrências | app.MOVIMENTOS |
| Modelos e perguntas | app.CHECKLIST_MODELOS e app.CHECKLIST_PERGUNTAS |
| Inspeções e detalhes | app.CHECKLISTS, app.CHECKLIST_RESPOSTAS e app.CHECKLIST_PROVIDENCIAS |
| Regras | app.CONFIGURACOES |
| Conta, perfil e sessão | app_auth.USUARIOS, app.USUARIOS_PERFIS e app_auth.SESSOES |
| Dispositivos e proteção de login | private.DISPOSITIVOS e private.TENTATIVAS_LOGIN |
| Recibos e avisos | private.ENVIOS_RECIBOS e private.ENVIOS_AVISOS |
| Auditorias | private.MEDIDORES_CORRECOES, private.REGISTROS_AUDITORIA e private.USUARIOS_ACESSOS_AUDITORIA |

Atualizar SELECTs, INSERTs, UPDATEs, joins, parâmetros, modelos, serializadores e tratamento de erros. Usar SQL parametrizado e os tipos reais. Os objetos HTTP podem continuar em JSON; isso não permite persistir novamente os antigos objetos JSON em colunas de negócio.

Preencher corretamente indicadores Existe/Informada e preservar ausente, NULL, zero, falso e coleção vazia. DEFAULT só atua na inserção quando aplicável; não é atualização automática. Não desabilitar CHECKs, FKs ou triggers para fazer um payload passar.

### Campos retirados nesta revisão

Não selecionar, inserir, atualizar nem mapear FroTanObs, FroTanOri, FroTanPes, FroTanPesTxt em app.FROTAS; nem AbaInicioLegado, AbaFimLegado e AbaChaveEnvioLegada em app.ABASTECIMENTOS. Retirar esses membros dos modelos SQL/ORM e evitar SELECT * com mapeamento posicional. Não recriar os campos no startup.

FroTanqueLitros continua sendo a capacidade usada nas validações. Não substituir por links ou estimativas de fabricante. A API não precisa enviar tank_reference.source, note ou researchedAt; o painel deixou de exibir o link do fabricante. Demais metadados do tanque foram mantidos.

Usar AbaModoAbastecimento para manual/recorder e AbaRegistradoraInicial/AbaRegistradoraFinal para a registradora. Idempotência continua em private.ENVIOS_RECIBOS por usuário/comando. AbaModoCapturaLegado admite NULL ou quick, com DEFAULT quick; AbaOrigemAssinaturaLegada admite NULL ou account com UsuId preenchido. O antigo formato full/declared não é suportado; traduzir eventuais comandos antigos de forma explícita ou rejeitar sem apagar a fila. Não truncar, descartar ou confirmar um registro que não foi gravado.

### Medidores simulados e datas tipadas

A migração 20261211-zzzz-retire-simulation-dates retirou app.FROTAS_MEDIDORES_SIMULADOS, sua trigger e FroSimExiste. Não consultar nem recriar essa tabela ou o array simulatedFields; não usar leituras artificiais como leituras reais. Preservar leituras, IDs, versões, operações existentes e filas. FroTeste/AbaTeste/MovTeste continuam classificando o histórico. LomMedidorSimulado é um recurso distinto de registradora, não foi retirado nesta migração.

Usar FroRefDat, FroTanDat, AbaAntDat, CorAntDat, CorPosDat e CprResolvidoEm como fontes únicas datetimeoffset(7). Retirados FroRefDatTxt, FroTanDatTxt, AbaAntDatTxt, CorAntDatTxt, CorPosDatTxt e CprDataOriginal. Atualizar modelos SQL, INSERT/UPDATE/SELECT e serializadores para usar somente os campos tipados. Em resoluções, resolvedAt deriva de CprResolvidoEm.

Datas de eventos entram e saem como ISO 8601 com Z ou offset explícito, até sete casas fracionárias. Exemplo: 2026-12-11T23:59:59.1234567-03:00. Não usar toLocaleString para gravar, nem interpretar dd/MM/yyyy no SQL. No servidor, usar parâmetro datetimeoffset(7) e tipo que preserve sete casas (por exemplo DateTimeOffset); não converter primeiro para Date JavaScript ou timestamp sem fuso. Para leitura textual SQL, CONVERT(nvarchar(48),campo,127) preserva a precisão; strings de datas são formato de transporte, não colunas novas no banco.

AbaData permanece date: dia operacional YYYY-MM-DD, sem conversão para UTC que desloque o dia. Eventos mantêm horário/fuso originais; exibição brasileira é responsabilidade do cliente. Ordenar instantes cronologicamente, não alfabeticamente por ISO de offsets diferentes. Referências antigas de frota tinham texto sem fuso: seu datetimeoffset existente foi mantido sem deslocamento; o fuso original não foi deduzido. Texto original está no backup local, fora do Git.

Idempotência continua usando a normalização/digest existente, não reformate timestamps de comandos pendentes nem recalcule recibos históricos. Campos já gravados não foram atualizados. Testar offsets equivalentes, virada de dia, sete casas e operação offline. A API hospedada ainda deve ser adaptada pelo provedor.

### CHECKs duplicadas retiradas

Aplicada a migração 20261211-zzzzz-deduplicate-checks. O banco mantém 21 tabelas e 233 campos, com 44 CHECKs, 12 FKs, 30 índices e quatro triggers. As 44 regras restantes têm as mesmas definições e continuam habilitadas e confiáveis. Não há mudança nos DTOs, campos, tipos, limites, login ou protocolo HTTP por esta limpeza.

| Tabela | CHECK mantida | CHECK retirada |
| --- | --- | --- |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_27 | CK_ABASTECIMENTOS_34 |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_28 | CK_ABASTECIMENTOS_35 |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_29 | CK_ABASTECIMENTOS_37 |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_30 | CK_ABASTECIMENTOS_38 |
| app.CHECKLISTS | CK_CHECKLISTS_2 | CK_CHECKLISTS_3 |
| app.MOVIMENTOS | CK_MOVIMENTOS_10 | CK_MOVIMENTOS_12 |
| app.USUARIOS_PERFIS | CK_USUARIOS_PERFIS_19 | CK_USUARIOS_PERFIS_24 |

Se a API traduz erros SQL por nome de constraint, substituir cada nome retirado pelo correspondente mantido. Continuar tratando violações de integridade de forma controlada; não desabilitar validações nem converter erro SQL 547 em sucesso. Não recriar CHECKs duplicadas no ORM/startup. O mapa de campos CSV permanece com os mesmos 233 campos; o JSON e o catálogo físico contêm a revisão estrutural atual.

### Identidade da frota

- FroId é int IDENTITY e a chave interna. Não preencher manualmente ao inserir.
- FroCodApp é o código textual público, preservado e único. O cliente continua usando code/fleet_code como string.
- Resolver FroCodApp para FroId nos vínculos internos. Não fazer CAST(fleet_code AS int), não renumerar QR e não alterar códigos de comandos offline.
- FROTAS possui INSTEAD OF; revisar o comportamento de OUTPUT/returning do driver ou ORM e consultar o estado final dentro da transação.

Exemplo de leitura parametrizada, não de migração:

~~~sql
SELECT FroId, FroCodApp AS code, FroNome AS name,
       FroTipo AS type, FroAtivo AS active,
       FroVersaoReferencia AS version
FROM app.FROTAS
WHERE FroCodApp = @fleet_code;
~~~

A credencial de conexão SQL pertence ao servidor da API e nunca deve ir para Android, JavaScript público ou respostas HTTP.

## Etapa 3 Usar os cadastros oficiais do GMAIS

| Informação | Referência estrutural já identificada | Decisão ainda necessária |
| --- | --- | --- |
| Usuários | dbo.LOGUSE; chave UserCod | Mecanismo oficial de login, significado dos indicadores e vínculo estável ao UUID local |
| Empresas do usuário | dbo.USEREM | Empresas autorizadas e regra de situação |
| Filiais do usuário | dbo.USERFIL | Filiais autorizadas e domínios dos indicadores |
| Acesso por programa/tabela | dbo.USERTAB | Correspondência das permissões ERP com funções do app |
| Acesso por local | dbo.LOCUSER | Escopo de acesso por empresa/filial/local |
| Configurações de usuário | dbo.USUARIOSCONF | Aplicação das regras de dias/horários, se pertinente |
| Frotas e modelos | dbo.FROTAS e dbo.MODELO | Chave completa, campos oficiais e origem de cada referência de medidor |
| Materiais e unidades | dbo.MATERI e dbo.UNIDAD | Domínio de situação e conversão de unidade |
| Locais de estoque | dbo.LOCEST | Locais e materiais disponíveis por empresa/filial e origem da registradora |
| Empresa e filial | dbo.EMPRES e dbo.FILIAL | Escopo autorizado e isolamento de dados |

A estrutura de LOGUSE reúne UserCod, UserNom, UserPwd, UserAtivo e indicadores de acesso. Isso não comprova sozinho qual campo é usado na tela de login nem o algoritmo de validação de UserPwd. Não copiar senhas/hashes, presumir algoritmo ou mapear UserAdm/UserApp/UserPerf diretamente sem confirmar seus domínios e significado para este app.

FROTAS no ERP usa empresa/código; LOCEST usa empresa/filial/local. O mapa externo de integração ainda precisa ser definido. Não relacionar entidades por nome, placa ou e-mail como chave definitiva. Não criar identidade nova quando nome ou e-mail mudar.

Manter localmente apenas a referência necessária ao app e os complementos de dono confirmado. Definir por campo quem fornece e quem pode alterar: ERP, complemento do app ou snapshot histórico. Não substituir leituras recentes do app por valores antigos do ERP. Uma cópia sincronizada não é um segundo cadastro mestre editável.

A sincronização futura deve validar lote completo, manter vínculos estáveis, ser repetível sem duplicar e registrar falhas. Não inferir exclusão por ausência em página faltante, timeout, filtro diferente ou lote incompleto. Em falha, preservar o último catálogo íntegro. Inativações não apagam históricos; definir tratamento dos comandos capturados offline antes da inativação.

## Etapa 4 Preservar login e bootstrap do aplicativo

POST /api/v1/auth/login recebe username e password e deve devolver token, expires_at, password_change_required e user no contrato acordado. O identificador user.id precisa continuar sendo um UUID válido e estável para o app. O código inteiro UserCod do ERP não substitui esse UUID.

GET /api/v1/bootstrap deve devolver user, fleets, locations, materials, rules, checklist_templates e generated_at. Para o cliente atual, user precisa incluir id, username, name, role admin/operator e permissions com os quatro booleanos refuel, transfer, checklist e occurrence. Não omitir uma permissão nem devolver códigos numéricos no lugar dos booleanos.

Preservar Bearer, expiração, revogação e autorização por função. Confirmar como o ERP validará credencial e como a API emitirá sessão e credencial de dispositivo. Se substituir senha temporária/troca obrigatória por autenticação federada, coordenar o contrato e o cliente antes da liberação. Não habilitar acesso por padrão só porque um usuário chegou no cadastro.

Preservar o UUID local dos usuários existentes e os vínculos com seus movimentos. A relação atual conta/perfil por e-mail exige tratamento explícito ao sincronizar mudanças cadastrais.

## Etapa 5 Adaptar cada operação

| Operação HTTP | Gravação e leitura necessárias |
| --- | --- |
| refuel | Resolver FroId; gravar em ABASTECIMENTOS. readings.km → AbaQuilometragem, readings.engine → AbaHorimetroMotor, readings.elevator → AbaHorimetroElevador e liters → AbaLitros. Tratar manual/recorder e registrar capacidade histórica/avisos. |
| transfer | Gravar em MOVIMENTOS com o tipo correto, origem/destino/material, MovRegistradoraInicial, MovRegistradoraFinal e MovLitrosTransferidos. Validar leitura e cálculo no servidor. |
| occurrence | Gravar MOVIMENTOS com observações e vínculos opcionais. Não gravar photo/base64 no SQL; coordenar S3 e MovTemFoto. |
| checklist | Gravar CHECKLISTS e detalhes relacionais com a versão exata respondida. Preservar texto histórico, ordem, respostas e providências; não reconstruir usando o modelo novo. |

Distinguir full/quick do legado de manual/recorder no contrato atual. Três campos legados vazios foram retirados nesta revisão; os seis candidatos da auditoria de usuários permanecem até conferir seus consumidores na API.

### Frente de Trabalho

Aceitar data.work_front opcional em abastecimento, validar o limite atual de 120 e a capacidade UTF-16 de AbaFrenteTrabalhoDescricao, gravar e devolver em detalhes/histórico. O cliente já o envia quando preenchido. Não ignorar nem apagar para forçar envio. O campo inicial é descritivo; não inventar que seu texto já é código oficial de frente no ERP.

### Tamanhos e precisão

Aplicar os [limites por DTO](limites-entrada-20261210.json) e a capacidade física do mapa. Materiais: 70 caracteres Unicode; locais: 40; códigos de local/material: 30; ocorrência: 2000; providência: 1000. Validar nomes e indicadores conforme cada domínio.

Decimais de quantidade/leitura continuam com até oito casas e são enviados como strings. Usar decimal exato no servidor, não float. Os nove campos redimensionados são decimal(18,8); outros permanecem decimal(28,8). Não arredondar para imitar tipos legados do ERP. Preservar data operacional e timestamps com fuso.

## Etapa 6 Garantir transação idempotência e auditoria

Para POST /api/v1/operations, autenticar e obter o autor no servidor; não confiar em autor livre no corpo. Coordenar a chave de usuário/comando e as referências em ordem de lock consistente. Operação, detalhes, avanço de referência, avisos e recibo devem confirmar na mesma transação SQL.

Preservar os IDs, EnvNormalizacaoVersao e EnvComandoDigest existentes em ENVIOS_RECIBOS. GET /api/v1/submissions/{submission_id} reconcilia uma resposta perdida para o próprio autor. Reenvio idêntico deve recuperar o recibo sem criar outro efeito; conteúdo divergente da mesma chave deve gerar conflito. submission_id não é AbaChaveEnvioLegada.

Devolver id remoto, submission_id, kind, received_at, duplicate, state e warnings com os tipos previstos. O ID remoto pode ser diferente do ID de comando. Preservar avisos originais e estado atual de acordo com o contrato e a autorização.

Nas correções de medidores, conferir a versão esperada sob lock; capturar estado anterior; alterar referência e detalhes; ler a versão final real após triggers; gravar MEDIDORES_CORRECOES na mesma transação. A regra é versão anterior >= 0 e posterior > anterior, não necessariamente diferença igual a um.

Manter códigos de erro, campos/contexto, request_id e Retry-After. O cliente usa 401/403, 409/422 e falhas de rede para decidir bloqueio, revisão e reconciliação. Nunca devolver sucesso sem confirmação, nem apagar filas para resolver uma falha.

## Etapa 7 Implementar imagens no S3

O cliente atual envia photo como Data URL JPEG no comando e consulta a foto pela API. Para manter compatibilidade, a API pode validar esse transporte, armazenar exclusivamente o arquivo no S3 e atender a consulta autorizada no formato de resposta acordado. A passagem da imagem pelo HTTP não significa persistência no SQL.

Não recriar OCORRENCIAS_FOTOS_LEGADO, nem criar tabela nova de fotos/metadados SQL nesta etapa. Credenciais S3 ficam no servidor. Projetar vínculo da chave do objeto com a operação, autorização, confirmação, compensação e limpeza de órfãos. URLs pré-assinadas não são identidade permanente.

SQL e S3 não compartilham uma única transação. Definir o comportamento em falha parcial e reenvio: um recibo de sucesso não pode apontar para evidência não confirmada, e um comando repetido não deve criar arquivos duplicados. MovTemFoto deve refletir a confirmação real. Se optar por upload direto, isso exige contrato novo e adequação de Android/site e envio de fundo.

## Etapa 8 Retirar manutenção duplicada e o fluxo antigo de usuário removido

| Rota ou função | Tratamento na adaptação |
| --- | --- |
| POST /members e criação de cadastro | Não é mais enviada pelo cliente. Provisionar somente pelo vínculo oficial autorizado do ERP; bloquear a criação independente no servidor. |
| PATCH /members/{member_id} | Separar atributos oficiais ERP de complementos/permissões locais confirmados. Aceitar somente a lista autorizada de campos. |
| POST /fleets e POST /fleets/import | Não são mais enviadas pelo cliente. Bloquear manutenção/importação manual que concorra com o cadastro ERP. |
| PATCH /fleets/{fleet_code} | O painel não envia edição de frota ou medidores. A API impede alteração de atributo oficial; complementos futuros exigem contrato próprio. |
| PUT do par local/material | Aplicar a mesma separação entre cadastro ERP e referência/registradora do app. |
| Correções de leitura | Manter como comando autorizado e auditável; não confundir com edição livre do cadastro mestre. |
| Remover/restaurar perfil de usuário | Cliente atual já bloqueia essas ações. Retirar SQL/ORM que dependam de USUARIOS_REMOVIDOS, inclusive consulta state=removed. Para chamadas antigas, devolver erro controlado documentado, sem recriar a tabela. |
| Remover/restaurar operações | Continua sendo função distinta, com histórico e REGISTROS_AUDITORIA. Não eliminar por causa da retirada do arquivo de perfis. |
| Redefinição/troca de senha | Reset de outra pessoa não é mais enviado pelo painel. A troca exigida no login deve funcionar pelo mecanismo de autenticação acordado com o ERP. |

No quadro, as rotas são relativas a /api/v1. Documentar a descontinuação no OpenAPI e coordenar telas antes de liberar. Esconder botões não substitui o controle no servidor. Campos de empresa/filial e situação precisam vir da identidade autorizada ou de parâmetros validados, sem permitir acesso a outro escopo.

## Etapa 9 Homologar e publicar sem perder pendências

1. Validar login e bootstrap de administrador/operador, troca/expiração/revogação e acesso por empresa/filial.
2. Testar todas as operações com SQL da API nova, incluindo leitura de histórico e permissões negativas.
3. Testar work_front, códigos com zeros à esquerda, Unicode, limites e oito casas decimais.
4. Testar duas requisições concorrentes, auditoria e rollback quando falhar operação, detalhe ou recibo.
5. Testar reenvio idêntico, mesma chave com conteúdo diferente, resposta perdida e consulta de recibo.
6. Testar S3 sem foto, foto confirmada, erro de upload, SQL indisponível, arquivo órfão e acesso negado.
7. Testar carga repetida/incompleta, ERP indisponível, alteração de nome/e-mail, códigos iguais em empresas diferentes e inativação de cadastros. Usar massa fictícia até autorização específica para dados reais.
8. Testar Android físico com app encerrado, troca de rede, bateria, câmera, QR e fila pendente durante upgrade. Testar site com a mesma API.
9. Confirmar HTTPS, proxy e CORS para https://abencoada-agricola.github.io e https://localhost, incluindo métodos/headers efetivamente usados e cabeçalhos de erro/retry quando exigidos pelo cliente.
10. Publicar versões compatíveis, conferir o conteúdo efetivamente servido e o APK gerado, validar backup/recuperação e observar falhas após a virada.

Preferir preservar a URL base configurada e os UUIDs. Filas e cache de login são vinculados à conexão e à conta. Mudança de domínio/identidade exige transição com reconciliação; não limpar IndexedDB, arquivo cifrado, rascunhos ou recibos.
