import fs from 'node:fs/promises';
import path from 'node:path';
import {objects,arrays,arrayPresence,removed} from '../sqlserver/relational-storage.mjs';
const root=path.resolve('.');
const read=async p=>JSON.parse(await fs.readFile(path.join(root,p),'utf8'));
const app=await read('docs/database/APP_ABENCOADA-20261208.schema.json');
const gmais=await read('docs/database/GMAIS-referencias-20261208.schema.json');
const api=await read('docs/database/API-20261208.openapi.json');
const status=await read('docs/database/API-20261208.status.json');
const work=path.resolve(process.argv[2]||'output/database-manual');
await fs.mkdir(work,{recursive:true});
const name=x=>x.schema_name+'.'+x.table_name;
const q=s=>'['+s.replaceAll(']',']]')+']';
const fq=s=>s.split('.').map(q).join('.');
const type=c=>['nvarchar','nchar'].includes(c.type_name)?`${c.type_name}(${c.max_length<0?'max':c.max_length/2})`:['varchar','char','binary','varbinary'].includes(c.type_name)?`${c.type_name}(${c.max_length<0?'max':c.max_length})`:['decimal','numeric'].includes(c.type_name)?`${c.type_name}(${c.precision},${c.scale})`:['datetimeoffset','datetime2','time'].includes(c.type_name)?`${c.type_name}(${c.scale})`:c.type_name;
const grouped=(rows,key)=>Object.values(Object.groupBy(rows,key));
const indexes=grouped(app.indexes,i=>name(i)+'.'+i.index_name);
const fks=grouped(app.foreign_keys,f=>f.constraint_name);
const pk=(t)=>app.indexes.filter(i=>name(i)===t&&i.is_primary_key&&i.key_ordinal>0).sort((a,b)=>a.key_ordinal-b.key_ordinal).map(i=>i.column_name);
const tableInfo={
 'app.fleets':['Cadastro de frotas','Identifica a frota no app, configura os medidores e guarda referências e capacidade de combustível. O código atual é textual; não é uma chave composta de empresa e frota do ERP.'],
 'app.members':['Perfis e permissões','Perfil do usuário do aplicativo, identificado por e-mail e username. As quatro permissões agora são colunas bit. O UUID da conta fica em app_auth.users.'],
 'app.settings':['Regras do aplicativo','Parâmetros tipados do grupo de configurações. O backend anterior utiliza a chave rules; novos parâmetros exigem modelagem e contrato próprios.'],
 'app.records':['Abastecimentos','Registros de abastecimento com operador, frota, litros, leituras, captura, capacidade e snapshots anteriores. Preservar os identificadores de operações e os vínculos dos recibos.'],
 'app.diesel_locations':['Locais por material','Referência de registradora por par local e material. Um local pode aparecer em mais de um par; essa granularidade difere da chave do LOCEST do GMAIS.'],
 'app.diesel_materials':['Materiais','Catálogo de códigos e descrições dos materiais utilizados pelo aplicativo. A correspondência com MATERI deve ser explicitamente definida.'],
 'app.diesel_operations':['Transferências e ocorrências','Movimentos de transferência e ocorrências. Não contém os abastecimentos e checklists como registros físicos; a API unifica a apresentação desses tipos no contrato de operações.'],
 'app.diesel_checklist_templates':['Versões de questionários','Cabeçalho de questionário por frota e versão. As perguntas estão em dbo.APPCHKPER. Versões respondidas não devem ser substituídas por uma versão nova.'],
 'app.diesel_checklists':['Checklists respondidos','Cabeçalho de checklist, sua versão de questionário, autor e classificação. Respostas e resoluções ficam nas tabelas de detalhes.'],
 'app_auth.users':['Contas e senhas','Conta de autenticação com UUID, e-mail e hash de senha. A documentação não contém hashes reais, senhas ou tokens. A relação por e-mail com app.members é lógica.'],
 'app_auth.sessions':['Sessões de autenticação','Sessões da API identificadas por hash do token. Não devolver hashes ou dados desta tabela para os clientes.'],
 'private.diesel_devices':['Credenciais de dispositivos','Credenciais e validade do envio de dispositivos por usuário e dispositivo. Não equivale à sessão interativa do login.'],
 'private.diesel_occurrence_photos':['Fotos existentes de ocorrências','Conteúdo da foto associado à ocorrência. O formato atual é data URL em texto e não é JSON. Não foram implementadas fotos de frotas ou uma migração de armazenamento de imagens.'],
 'private.login_attempts':['Controle de tentativas de login','Contadores e janela de tentativas. A API deve implementar o limite e a expiração; uma tabela de contadores sozinha não executa limitação de acesso.'],
 'private.record_control_audit':['Auditoria de remoções e restaurações','Trilha de ações sobre registros, com autor, data e motivo. A remoção lógica deve preservar os dados operacionais e a possibilidade de rastrear a ação.'],
 'private.reference_corrections':['Auditoria de correções de referência','Correções de leitura para frota ou local/material, com versões e estados tipados antes e depois. Os estados JSON estavam sem valores preenchidos na conversão; foram substituídos por campos para leitura de frota/local.'],
 'private.removed_members':['Perfis removidos','Estado do perfil e das permissões para permitir restauração. Remover um perfil de uso não autoriza apagar históricos do usuário nem recriar sua identidade.'],
 'private.submissions':['Recibos e idempotência','Associa um comando de um usuário a uma operação aceita. Mantém digest e versão de normalização; repetir o mesmo comando não deve criar um novo movimento.'],
 'private.user_access_audit':['Auditoria de acesso dos usuários','Preserva estados parciais anteriores e posteriores de perfil, permissões, ação e estado. Campos nulos em snapshots históricos não significam necessariamente permissão falsa.'],
 'dbo.APPCHKPER':['Perguntas dos questionários','Detalhes de pergunta vinculados ao cabeçalho por frota e versão. IteSeq preserva a ordem original.'],
 'dbo.APPCHKRES':['Respostas dos checklists','Respostas históricas, seus identificadores, texto e situação. ResId e PerId preservam os dois identificadores que coexistiam em parte do histórico; não devem ser unificados automaticamente.'],
 'dbo.APPCHKACO':['Resoluções dos checklists','Providências por pergunta do checklist, com observação, responsável e data. PerChave preserva a chave da pergunta usada no objeto de resoluções anterior.'],
 'dbo.APPENVAVI':['Avisos dos recibos','Avisos associados ao recibo por usuário e submission_id, em ordem. O contrato HTTP consultado define TANK_CAPACITY_EXCEEDED.'],
 'dbo.APPFROSIM':['Medidores de referência simulados','Lista ordenada dos medidores marcados como simulados na referência da frota. A trigger desta tabela incrementa a versão da referência ao inserir, alterar ou excluir detalhes.']
};
const common={
 name:'Nome ou descrição do cadastro.',email:'E-mail que identifica o perfil ou a conta; não equivale ao UUID de usuário.',username:'Nome de login; o CHECK exige 3 a 30 caracteres e o padrão permitido.',role:'Perfil de acesso. O SQL aceita admin ou operator.',
 user_id:'UUID do usuário autor ou titular. A API deve obter a identidade da autenticação, não confiar no autor enviado pelo cliente.',operator:'Nome do operador preservado no registro histórico.',
 fleet:'Código textual da frota do aplicativo.',created_at:'Data e hora de criação/captura do registro; preservar o fuso e a origem da captura.',received_at:'Data e hora em que o servidor recebeu o registro.',
 created_by:'UUID do responsável pela criação da versão.',version:'Versão do questionário; deve ser positiva.',template_version:'Versão exata do questionário respondido.',
 local_code:'Código textual do local; os CHECKs de cadastro exigem código numérico de até 30 caracteres.',material_code:'Código textual do material; os CHECKs de cadastro exigem código numérico de até 30 caracteres.',material_name:'Descrição do material associada ao cadastro.',
 last_meter:'Leitura atual da registradora do par local/material.',last_verified_meter:'Última leitura verificada preservada pela trigger de registradora.',updated_at:'Data e hora da atualização; a API deve definir quando atualizar, pois DEFAULT não é atualização automática.',
 is_test:'Indicador de contexto de teste. Não promover referências ou movimentos de teste a dados oficiais.',simulated_meter:'Indica comportamento de registradora simulada no aplicativo.',reference_version:'Versão monotônica da referência para controle de concorrência. Ler a versão final após as triggers.',
 active:'Situação de disponibilidade da frota no aplicativo.',model:'Descrição de modelo no aplicativo; não é automaticamente MODELO.ModCod.',tank_capacity:'Capacidade do tanque em litros; pode ser desconhecida. O CHECK limita valores informados a mais de zero e até 100000.',
 engine:'Leitura do horímetro do motor preservada no abastecimento.',elevator:'Leitura do horímetro do elevador preservada no abastecimento.',km:'Leitura de quilometragem preservada no abastecimento.',liters:'Quantidade abastecida em litros; maior que zero e até 1000000000.',
 start:'Leitura inicial do formato legado de captura full; não confundir com recorder_start do contrato atual.',end:'Leitura final do formato legado full; deve superar start quando informado.',
 signature:'Conteúdo histórico de assinatura ou identificação; interpretar com signature_source.',signature_source:'Origem da identificação: account ou declared, com regras de user_id e submission_key.',
 submission_key:'Chave do fluxo legado declared. Não substituir automaticamente por submission_id de private.submissions.',capture_mode:'Formato legado full ou quick; possui CHECKs próprios. Não equivale ao modo manual/recorder da API.',
 previous_record_id:'UUID do registro anterior associado ao snapshot histórico; FK opcional para app.records.',
 recorder_start:'Leitura inicial da registradora no movimento.',recorder_end:'Leitura final da registradora no movimento.',recorder_liters:'Volume calculado da transferência. O CHECK exige igualdade com recorder_end menos recorder_start.',
 tank_capacity_at_record:'Capacidade conhecida no momento do lançamento; preservar o valor histórico.',capacity_warning_confirmed:'Confirmação do operador para aviso de capacidade no lançamento.',
 removed_at:'Data e hora da remoção lógica.',removed_by:'UUID do responsável pela remoção.',removed_by_name:'Nome do responsável preservado na remoção.',removal_reason:'Motivo da remoção lógica.',
 has_photo:'Indica foto associada à ocorrência; conferir o vínculo com private.diesel_occurrence_photos.',destination:'Código do local de destino da transferência.',notes:'Observações do registro; conferir os limites da tabela e do contrato HTTP.',
 date:'Data operacional do abastecimento, sem componente de hora ou fuso.',work_front:'Descrição textual da Frente de Trabalho. Ainda não é uma chave externa do catálogo oficial do GMAIS.',api_mode:'Modo da API para abastecimento, separado do campo legado capture_mode; mapear manual/recorder conforme o contrato.',
 grade:'Classificação do checklist. O SQL aceita PERFEITO, ATENCAO ou CRITICO.',
 token_hash:'Hash da credencial de sessão ou dispositivo; não é o token utilizável e não deve ser exposto.',expires_at:'Data e hora limite da credencial.',password_hash:'Hash da senha, a verificar no servidor com o algoritmo vigente. Nunca devolver ao cliente.',
 password_change_required:'Exige troca da senha; quando vale 1, a data de expiração temporária deve estar informada.',temporary_password_expires_at:'Validade da senha temporária; deve ser NULL quando não há troca obrigatória.',
 device_id:'UUID do dispositivo vinculado ao usuário.',operation_id:'UUID da operação associada ao recibo ou à foto. O destino lógico depende do tipo de operação.',data_url:'Conteúdo existente da foto em data URL; o CHECK limita 280000 caracteres pela função text_length.',
 bucket:'Chave de agrupamento de tentativas de login definida pela API.',window_start:'Início da janela de contagem de tentativas.',attempts:'Quantidade de tentativas da janela.',
 kind:'Tipo do registro; conferir os valores aceitos no CHECK específico da tabela.',action:'Ação auditada sobre o registro.',reason:'Motivo da ação ou correção.',actor_id:'UUID do responsável autenticado pela ação.',actor_name:'Nome do responsável preservado para auditoria.',record_id:'UUID do registro auditado; vínculo lógico dependente de kind.',
 fleet_code:'Código textual da frota corrigida, presente quando kind é fleet.',before_version:'Versão anterior à correção.',after_version:'Versão posterior; o CHECK atual exige exatamente before_version mais 1.',
 submission_id:'UUID do comando emitido pelo cliente, único dentro do usuário. Preservar nos reenvios.',normalization_version:'Versão positiva da normalização usada no digest do comando.',command_digest:'Digest de 32 bytes do comando normalizado. Não recalcular comandos antigos ao migrar a API.',
 IteSeq:'Ordem original do item, iniciando em 1.',FroId:'Código textual da frota do aplicativo; respeitar sua collation e o vínculo com o cabeçalho.',ChkVer:'Versão do cabeçalho do questionário.',ChkId:'UUID do checklist respondido.',
 PerId:'Identificador textual da pergunta preservado no detalhe.',PerTexto:'Texto histórico da pergunta.',PerChave:'Chave textual da pergunta no conjunto de resoluções.',ResId:'Identificador da resposta/pergunta do formato histórico id; preservar junto de PerId.',ResSituacao:'Situação respondida; validar os valores com o contrato HTTP e o histórico.',
 AcoObs:'Descrição da providência executada.',AcoOperador:'Nome do responsável preservado na resolução.',AcoUsuId:'UUID do responsável pela resolução.',AcoDat:'Data e hora tipada da resolução.',AcoDatTxt:'Texto original da data da resolução.',UsuId:'UUID do usuário titular do recibo.',EnvId:'submission_id do recibo.',AviCodigo:'Código do aviso do recibo.',SimMed:'Nome do medidor simulado, como km, engine ou elevator; preservar a ordem e validar o domínio na API.'
};
const overrides={
 'app.fleets.id':'Código textual e chave primária da frota no app. Não substituir por um número de ERP sem uma tabela de correspondência.',
 'app.records.id':'UUID do registro de abastecimento. Preservar o vínculo com operation_id dos recibos.',
 'app.diesel_checklists.id':'UUID do checklist respondido.',
 'app.diesel_operations.id':'UUID do movimento de transferência ou ocorrência.',
 'app_auth.users.id':'UUID estável da conta autenticada, usado nos registros e recibos.',
 'app.settings.id':'Identificador textual do grupo de regras; o backend anterior utiliza rules.',
 'app.fleets.type':'Tipo de veículo utilizado pelas regras de medidor; a trigger diferencia Trator e Colhedora dos demais tipos.',
 'app.records.notes':'Observação histórica do abastecimento, limitada a 1000 caracteres pelo CHECK.',
 'app.diesel_operations.kind':'Tipo físico de operação desta tabela: transfer ou occurrence.',
 'private.submissions.kind':'Tipo lógico do recibo: refuel, transfer, occurrence ou checklist.',
 'private.reference_corrections.kind':'Alvo da correção: fleet ou location, com preenchimento de chaves mutuamente exclusivo.'
};
const newDescriptions={};
for(const s of objects){
 const before=s.column;
 newDescriptions[s.table+'.'+s.prefix+'Existe']=`1 quando o estado anteriormente guardado em ${before} existe; 0 quando era ausente. Campo obrigatório sem DEFAULT.`;
 for(const f of s.fields){
  let d;
  if(f.presence)d=`Indica a existência de ${f.path} no estado anterior; distingue ausência de um conjunto existente.`;
  else if(f.path.startsWith('permissions.'))d=`Permissão histórica de ${f.path.split('.')[1]} neste snapshot; NULL pode representar informação não existente no estado anterior.`;
  else if(['refuel','transfer','checklist','occurrence'].includes(f.path))d=`Autoriza a função ${f.path} para o usuário. O CHECK exige um bit não nulo.`;
  else if(f.path==='km')d=f.type==='bit'?'Habilita a leitura de quilometragem neste conjunto.':'Valor de referência de quilometragem neste estado, sem substituir NULL por zero.';
  else if(f.path==='engine')d=f.type==='bit'?'Habilita a leitura do horímetro do motor.':'Valor de referência do horímetro do motor neste estado.';
  else if(f.path==='elevator')d=f.type==='bit'?'Habilita o horímetro do elevador, sujeito à regra do tipo de veículo.':'Valor de referência do horímetro do elevador neste estado.';
  else if(f.path==='reading')d='Leitura de referência de registradora/local neste estado da correção.';
  else if(f.path==='source')d='Origem descritiva da referência; não comprova por si só que o valor foi homologado no ERP.';
  else if(['recordedAt','updatedAt','researchedAt'].includes(f.path))d=f.name.endsWith('Txt')?`Texto ISO original de ${f.path}, preservando a informação recebida, inclusive data sem hora.`:`Data e hora tipada de ${f.path}; interpretar junto ao texto original quando necessário.`;
  else if(f.path==='manual')d='Indica referência de capacidade ajustada manualmente.';
  else if(f.path==='note')d='Observação ou justificativa da referência de capacidade.';
  else if(f.path==='referenceLiters')d='Capacidade de referência em litros; não representa capacidade de carga em kg ou m3.';
  else if(f.path==='futureDate')d='Regra de permissão de data futura no aplicativo.';
  else if(f.path==='matchMeter')d='Regra de conferência de medidores; confirmar sua aplicação no contrato da API.';
  else if(f.path==='checklistEnabled')d='Regra de habilitação de checklist; o contrato HTTP deve definir sua exposição.';
  else d={id:'UUID preservado no estado histórico do perfil.',name:'Nome preservado no estado histórico.',email:'E-mail preservado no estado histórico.',username:'Username preservado no estado histórico.',role:'Perfil preservado no estado histórico.',state:'Estado histórico, quando informado; não há enum SQL definido para esta coluna.',action:'Ação histórica, quando informada; não há enum SQL definido para esta coluna.',removed:'Indicação histórica de remoção, quando informada.'}[f.path];
  if(!d)throw Error('Descrição nova ausente '+f.name);
  newDescriptions[s.table+'.'+f.name]=d;
 }
}
for(const a of arrays)if(!a.path)newDescriptions[a.table+'.'+arrayPresence[a.column]]='1 quando a coleção original existe, inclusive vazia; 0 quando ausente. A API deve informar o indicador ao inserir o cabeçalho.';
const describe=c=>overrides[name(c)+'.'+c.column_name]||newDescriptions[name(c)+'.'+c.column_name]||common[c.column_name]||(c.column_name==='id'&&c.is_identity?'Identificador sequencial gerado pelo SQL Server; não substituir por um UUID nem preencher manualmente.':null);
for(const c of app.columns)if(!describe(c))throw Error('Coluna sem descrição: '+name(c)+'.'+c.column_name);

const blocks=[];
const p=text=>blocks.push({kind:'paragraph',text});
const h=(level,text)=>blocks.push({kind:'heading',level,text});
const table=(headers,rows,widths)=>blocks.push({kind:'table',headers,rows,widths});
const code=text=>blocks.push({kind:'code',text});
const list=items=>items.forEach(text=>blocks.push({kind:'bullet',text}));
const chapter=(n,t)=>{blocks.push({kind:'pagebreak'});h(1,`${n} ${t}`);};
blocks.push({kind:'title',text:'Manual técnico do banco APP ABENCOADA'});
p('Estrutura atual configuração desenvolvimento da API e integração com o GMAIS');
p('Abençoada Agrícola • Conferência em 08 de dezembro de 2026');
p(`O APP_ABENCOADA já utiliza armazenamento relacional. Os 16 campos JSON foram removidos, os dados foram convertidos e as contas foram preservadas. A API hospedada ainda precisa ser adaptada: a verificação de login desta documentação retornou HTTP ${status.login_status}. Para o aplicativo entrar e operar, login e bootstrap precisam ser homologados com o novo modelo.`);
table(['Referência','Estado conferido'],[
 ['Banco','APP_ABENCOADA'],['Estrutura','24 tabelas e 269 colunas'],['Integridade','24 chaves primárias e 14 chaves estrangeiras'],['Regras','49 CHECKs e 5 triggers'],['API','Contrato publicado com 33 operações HTTP em 28 caminhos'],['Integração GMAIS','Planejamento e mapeamento pendentes de validação do provedor']],[1.55,5.15]);
p('Destinatários: desenvolvedor da API, responsável pelo SQL Server e equipe que implementará a integração com o ERP. Este manual documenta estrutura e comportamento; credenciais e registros operacionais não integram a entrega.');
blocks.push({kind:'pagebreak'},{kind:'toc'});
chapter('01','Situação e escopo');
p('Este documento descreve o banco em execução, seus campos, restrições, chaves, índices, valores padrão e rotinas SQL, além do contrato HTTP atualmente publicado. As explicações de finalidade combinam o catálogo SQL com as migrations e o contrato do aplicativo. O script de estrutura e os metadados anexos permitem conferir os detalhes físicos sem utilizar registros reais.');
p('A normalização do armazenamento do app não é uma cópia integral do ERP. FROTAS, MODELO, EMPRES e FILIAL não foram recriadas no APP como espelho do GMAIS. Os nomes de tabelas operacionais anteriores permanecem e os novos campos/detalhes seguem prefixos de entidade. Os códigos oficiais de empresa, filial, modelos, situações e locais ainda precisam de correspondência explícita.');
h(2,'Histórico das alterações');
table(['Etapa','Resultado e motivo'],[
 ['Base operacional','19 tabelas e 158 colunas, com estruturas de autenticação, movimentos, auditoria e 16 recipientes JSON.'],
 ['Referência inicial GMAIS','16 tabelas dbo e 778 colunas foram criadas como referência estrutural; o banco chegou temporariamente a 35 tabelas e 936 colunas. Não eram utilizadas como fonte operacional pela API.'],
 ['Retirada da referência','As 16 tabelas vazias foram retiradas por autorização. As 19 tabelas e seus dados foram preservados. Não houve exclusão de outro banco.'],
 ['Projeções temporárias','Oito colunas calculadas permitiram consultar valores de frota separadamente. O banco ficou com 19 tabelas e 166 colunas. Essa etapa ainda mantinha o armazenamento JSON.'],
 ['Conversão aplicada','Os 16 campos JSON foram convertidos e removidos, e as oito projeções tornaram-se campos graváveis. Cinco tabelas de detalhes foram criadas. Estado atual: 24 tabelas e 269 colunas.'],
 ['Regras de versão','Uma migration adicional incrementa a versão da referência quando detalhes de medidores simulados são alterados.'],
 ['API externa','A API atual ainda não foi adaptada. O usuário autorizou a retirada após informado desse impacto. A checagem de login retornou HTTP 503.']],[1.4,5.3]);
p('As alterações estruturais de conversão estão no commit 9791d25307dbbbbe03185052cdbfdaac48643c1f. O catálogo conferido nesta entrega é a referência para o estado efetivo. Scripts históricos não devem ser reaplicados para recriar JSON ou estruturas vazias.');
h(2,'O que foi preservado');
list(['Valores convertidos, identidades, códigos e vínculos dos registros existentes. Contas, hashes de senha e sessões não foram redefinidos.',
 'UUIDs de registros e recibos, digests de comandos, versões de normalização e histórico de auditoria.',
 'Metadados de origem, datas, contexto de teste e ordem dos itens das coleções.',
 'O banco GMAIS_ABENCOADA, sem alterações. Nenhuma rotina ou trigger do ERP foi executada para essa documentação.',
 'Filas, rascunhos, comandos congelados e recibos dos aparelhos. A indisponibilidade não deve ser tratada com limpeza de dados ou reinstalação.']);
h(2,'Estado da API e do login');
table(['Verificação','Resultado'],[['Documentação HTTP',String(status.docs_status)],['Login',String(status.login_status)],['Bootstrap autenticado',status.bootstrap_status?String(status.bootstrap_status):'Não executado porque o login não gerou sessão'],['Conclusão','Banco normalizado; API pendente de adaptação e homologação']],[2,4.7]);
p('HTTP 503 nesta checagem não comprova senha incorreta. O responsável deve verificar a inicialização do serviço, a conexão e os modelos SQL que ainda fazem referência a colunas removidas. A consulta direta do SQL confirmou o banco ONLINE; o código e os logs do serviço hospedado devem ser usados para fechar o diagnóstico da API.');
blocks.push({kind:'diagram'});
chapter('02','Ambiente e configurações');
const cfg=app.settings[0];
table(['Configuração','APP_ABENCOADA','GMAIS_ABENCOADA'],[
 ['Servidor SQL','177.234.159.74','Mesmo servidor informado'],['Porta TCP observada',String(cfg.connection_tcp_port),String(gmais.settings[0].connection_tcp_port)],['Criptografia na conferência',cfg.connection_encrypted,gmais.settings[0].connection_encrypted],['Produto',`${cfg.product_version} ${cfg.edition}`,`${gmais.settings[0].product_version} ${gmais.settings[0].edition}`],
 ['Compatibilidade',String(cfg.compatibility_level),String(gmais.settings[0].compatibility_level)],['Collation padrão',cfg.collation_name,gmais.settings[0].collation_name],
 ['Recuperação',cfg.recovery_model_desc,gmais.settings[0].recovery_model_desc],['Verificação de páginas',cfg.page_verify_option_desc,gmais.settings[0].page_verify_option_desc],
 ['Snapshot isolation',cfg.snapshot_isolation_state_desc,gmais.settings[0].snapshot_isolation_state_desc],['READ COMMITTED SNAPSHOT',cfg.is_read_committed_snapshot_on?'ON':'OFF',gmais.settings[0].is_read_committed_snapshot_on?'ON':'OFF'],
 ['Triggers recursivas',cfg.is_recursive_triggers_on?'ON':'OFF',gmais.settings[0].is_recursive_triggers_on?'ON':'OFF'],['Triggers aninhadas',String(cfg.nested_triggers),String(gmais.settings[0].nested_triggers)],
 ['AUTO CLOSE e AUTO SHRINK',`${cfg.is_auto_close_on?'ON':'OFF'} e ${cfg.is_auto_shrink_on?'ON':'OFF'}`,`${gmais.settings[0].is_auto_close_on?'ON':'OFF'} e ${gmais.settings[0].is_auto_shrink_on?'ON':'OFF'}`]
],[1.9,2.4,2.4]);
p('As collations das colunas podem diferir do padrão do banco. As chaves textuais de frota e dos detalhes relacionados usam Latin1_General_100_BIN2. Comparações e joins com o GMAIS precisam considerar sensibilidade a caixa, acentos e tipo. O tamanho max_length de nvarchar nos metadados está em bytes; o dicionário deste manual apresenta o tamanho em posições UTF16.');
h(2,'Conexões e publicação');
table(['Item','Configuração de referência'],[['API HTTPS','https://gmaiserp-api.gmais-sistemas.com.br'],['OpenAPI','https://gmaiserp-api.gmais-sistemas.com.br/openapi.json'],['Documentação HTTP','https://gmaiserp-api.gmais-sistemas.com.br/docs'],['Site','https://abencoada-agricola.github.io/App-Abencoada/'],['Backend do cliente','api-v1'],['URL base do cliente','API_V1_URL aponta para a base HTTPS, sem acrescentar /docs ou /api/v1'],['Origem web','https://abencoada-agricola.github.io'],['Origem Android Capacitor','https://localhost']],[1.65,5.05]);
p('A API deve usar uma conta de serviço SQL configurada pelo provedor. Usuário e senha SQL ficam na configuração protegida do servidor, fora do site, APK e repositório. O login do operador utiliza a conta do app, não a conta SQL. O acesso ao GMAIS deve ter escopo próprio de leitura e de empresa/filial.');
code('Server=177.234.159.74;Database=APP_ABENCOADA;\nUser ID=<conta de serviço configurada no provedor>;\nPassword=<segredo protegido>;Encrypt=True;\nTrustServerCertificate=<política de certificado do provedor>;');
p(`O diagnóstico desta estação utilizou conexão TCP na porta ${cfg.connection_tcp_port}, com criptografia e confiança explícita no certificado, previamente autorizada. O provedor deve definir a cadeia/certificado adotados no serviço definitivo. A cadeia acima é um modelo e não contém uma credencial utilizável. A porta observada deve ser conferida caso a API utilize outro caminho de rede ou instância.`);
p(`Foram encontradas ${cfg.row_security_policy_count} políticas SQL de segurança por linha no APP. O filtro de autorização não deve ser presumido a partir do nome de schema private: a API precisa validar conta, perfil, permissões e escopo de empresa/filial, além das permissões SQL concedidas à sua conta de serviço.`);
p('Para CORS, a origem é esquema e host, sem o caminho /App-Abencoada/. O responsável deve homologar OPTIONS, cabeçalhos de autenticação e requests reais das origens web e Android. O HTTP 503 atual impede considerar o fluxo autenticado liberado.');
h(2,'Backup e recuperação');
p('Antes da conversão, foi criado um backup SQL COPY_ONLY com CHECKSUM no próprio servidor. RESTORE VERIFYONLY WITH CHECKSUM foi aprovado. A opção COMPRESSION foi recusada pela edição do servidor e a execução foi refeita com NO_COMPRESSION. A verificação do arquivo não equivale a um exercício completo de restauração e homologação da aplicação.');
p('O provedor deve manter política de retenção, cópias e recuperação compatível com recovery model FULL do APP. Qualquer restauração do backup anterior requer avaliar as gravações posteriores e o retorno do modelo antigo. Não executar RESTORE ou scripts históricos automaticamente para contornar falhas da API.');
chapter('03','Modelo relacional e regras de integridade');
h(2,'Organização dos schemas');
table(['Schema','Uso'],[['app','Cadastros, parâmetros e cabeçalhos de movimentos do aplicativo.'],['app_auth','Contas e sessões de autenticação.'],['private','Credenciais de dispositivos, idempotência, snapshots de usuários e auditoria. Não é uma API pública de tabelas.'],['dbo','Cinco tabelas novas de detalhes relacionais e a trigger de referência simulada.']],[1,5.7]);
h(2,'Relacionamentos físicos');
table(['Origem','Destino','Colunas'],fks.map(rows=>[rows[0].source_schema+'.'+rows[0].source_table,rows[0].target_schema+'.'+rows[0].target_table,rows.map(r=>r.source_column+' -> '+r.target_column).join('; ')]),[2.1,2.1,2.5]);
p('As 14 FKs estavam habilitadas e confiáveis na conferência. Exclusão e atualização seguem as ações referenciais exatas do anexo SQL; não pressupor cascata. As cinco tabelas de detalhes têm FK para o cabeçalho existente e chave composta que mantém o contexto do pai.');
h(2,'Relacionamentos lógicos que a API precisa validar');
list(['app_auth.users.email relaciona a conta a app.members.email, sem uma FK física entre esses dois campos.',
 'private.submissions.operation_id aponta logicamente para app.records, app.diesel_operations ou app.diesel_checklists conforme kind. Não há uma FK polimórfica que valide os três destinos.',
 'Autores e responsáveis em diversos registros/auditorias são vínculos lógicos; não assumir FK apenas pelo sufixo user_id ou actor_id.',
 'app.diesel_locations é identificado por local_code e material_code. Não tratar apenas local_code como chave única.']);
h(2,'Campos obrigatórios e valores padrão');
p('A coluna NULL do dicionário descreve a nulabilidade física. CHECKs podem impor exigências adicionais. FroMedKm, FroMedMot, FroMedEle e os quatro UsuPerm* aceitam NULL na definição física, mas seus CHECKs exigem valores não nulos para as linhas válidas. Os indicadores ...Existe são NOT NULL e os novos indicadores não receberam um DEFAULT implícito: a API deve preenchê-los ao inserir.');
p('DEFAULT é utilizado quando a coluna é omitida no INSERT; não corrige automaticamente um NULL explícito nem atualiza updated_at no UPDATE. Ler o anexo de defaults e a lógica das triggers antes de gerar modelos ORM. Identidades bigint são geradas pelo SQL Server e não devem ser preenchidas manualmente.');
h(2,'Datas precisão e referências');
p('Leituras e volumes mantêm decimal(28,8). Preservar a representação decimal no transporte e validar o limite do campo, evitando conversão intermediária que perca precisão. O GMAIS também usa money com escala 4; uma futura integração precisa definir arredondamento e validar a ida e volta.');
p('date representa a data operacional, enquanto datetimeoffset(7) carrega data/hora e deslocamento. Colunas ...DatTxt e ...PesTxt preservam o texto original das datas, inclusive fontes sem hora. Uma data sem hora não deve ser promovida automaticamente a um instante oficial do ERP. Definir com o provedor o fuso de referência e o fechamento do dia operacional.');
p('FroRef* contém a referência que estava no app. A origem, o indicador is_test e dbo.APPFROSIM continuam relevantes; normalizar o armazenamento não torna os valores oficiais do GMAIS nem executa sincronização. Snapshots RegAnt* no abastecimento são históricos e não devem ser reescritos por uma nova leitura de catálogo.');
h(2,'Triggers e função');
const moduleDesc={
 text_length:'Conta o comprimento de texto incluindo espaços finais e utilizando collation com suporte a caracteres suplementares. É utilizada pelos CHECKs.',
 diesel_mark_test_operation:'Marca o contexto de teste do movimento e impede transferência entre contextos incompatíveis de origem/destino.',
 diesel_mark_test_record:'Marca o abastecimento como teste conforme frota/local e impede usar frota de teste com local real no contexto definido.',
 diesel_vehicle_meters_and_tank:'INSTEAD OF INSERT e UPDATE na frota. Normaliza os medidores por tipo, rejeita redução de versão, incrementa a versão ao mudar a referência e registra metadados manuais ao alterar a capacidade.',
 diesel_verified_meter:'Sincroniza last_verified_meter com a leitura efetiva, rejeita redução de versão e avança a versão ao mudar as referências do par local/material.',
 APPFROSIM_REFERENCIA:'AFTER INSERT, UPDATE e DELETE nos detalhes de medidores simulados. Incrementa reference_version das frotas afetadas.'};
table(['Objeto','Tipo e finalidade'],app.modules.map(m=>[m.schema_name+'.'+m.object_name,(m.type==='FN'?'Função. ':'Trigger. ')+moduleDesc[m.object_name]]),[2.25,4.45]);
h(2,'Concorrência e correções de referência');
p('A API deve conferir a versão esperada no mesmo comando/transação que grava a referência e retornar a versão real após as triggers. Manter a checagem de acesso, a gravação, o recibo e a auditoria sob uma transação apropriada. O fato de uma trigger manter versões não substitui um controle de concorrência na API.');
p('Existe uma interação a homologar: private.reference_corrections exige after_version = before_version + 1. Alterar referências da frota e também seus detalhes APPFROSIM pode produzir mais de um incremento na mesma transação. O endpoint de correção deve respeitar essa restrição ou receber uma migration própria aprovada. Não preencher a auditoria com uma versão fictícia para satisfazer o CHECK.');
p('A tabela app.fleets possui trigger INSTEAD OF. O provedor deve revisar o uso de OUTPUT/returning pelo driver ou ORM. SQL Server restringe OUTPUT sem INTO em alvos com triggers, e o retorno de uma instrução não substitui a leitura do estado final ajustado pela trigger. Usar o comportamento suportado pelo driver e consultar a linha final dentro da transação.');
p('Referência técnica: Microsoft Learn, OUTPUT clause Transact SQL, https://learn.microsoft.com/en-us/sql/t-sql/queries/output-clause-transact-sql?view=sql-server-ver15 .');
chapter('04','Implementação da API');
h(2,'Primeiro passo para liberar o login');
list(['Verificar os logs e a inicialização da API. Remover dos modelos SQL e das consultas todas as referências aos 16 campos excluídos; um modelo antigo pode falhar antes de executar a rotina de login.',
 'Buscar a conta por username do perfil e por e-mail da conta. Verificar a senha no servidor com o algoritmo/formato já utilizado nos hashes, sem resetar contas como solução de migração.',
 'Construir as permissões do retorno HTTP a partir de UsuPermAbas, UsuPermTrans, UsuPermChk e UsuPermOcor. A coluna permissions não existe mais no SQL.',
 'Emitir e verificar a sessão usando o armazenamento de hash e validade existente. Respeitar password_change_required e temporary_password_expires_at.',
 'Homologar POST /api/v1/auth/login e depois GET /api/v1/bootstrap. Login 200 isolado não garante entrada no app se o catálogo ainda depende das colunas removidas.']);
code('SELECT u.id, u.email, u.password_hash,\n       u.password_change_required,\n       u.temporary_password_expires_at,\n       m.username, m.name, m.role,\n       m.UsuPermAbas, m.UsuPermTrans,\n       m.UsuPermChk, m.UsuPermOcor\nFROM app_auth.users AS u\nJOIN app.members AS m ON m.email = u.email\nWHERE m.username = @username;');
p('Consulta parametrizada de referência para o repositório interno da API. password_hash permanece no servidor e nunca entra na resposta HTTP. Normalização de username, rate limit, verificação da senha, validade e revogação precisam acompanhar a regra vigente do serviço.');
h(2,'Contrato HTTP e persistência SQL');
p('A retirada do armazenamento JSON não exige que as mensagens HTTP deixem de usar a serialização do contrato. A API compõe os objetos de resposta em memória e lê/grava campos tipados e detalhes relacionais. Manter nomes e significados compatíveis com o site e o Android evita alterar capturas pendentes. O OpenAPI anexo é o contrato publicado consultado nesta entrega, não uma comprovação de que a persistência do serviço foi adaptada.');
const endpointMeaning=(p,m)=>p.includes('/auth/')||p==='/api/v1/me'?['Autenticação e sessão','app_auth.users; app_auth.sessions; app.members; private.login_attempts']:p.includes('/members')?['Perfis permissões e senhas','app.members; app_auth.users; private.removed_members; private.user_access_audit']:p.includes('/reading-corrections')?['Correção com versão e auditoria','app.fleets ou app.diesel_locations; private.reference_corrections; APPFROSIM se afetado']:p.includes('checklist-templates')?['Versões e perguntas','app.diesel_checklist_templates; dbo.APPCHKPER']:p.includes('/resolutions')?['Resolução de resposta histórica','app.diesel_checklists; dbo.APPCHKRES; dbo.APPCHKACO']:p.includes('/devices')?['Credencial de envio do dispositivo','private.diesel_devices']:p.includes('/rules')?['Regras do aplicativo','app.settings']:p.includes('/bootstrap')?['Catálogo autenticado','Perfis, regras, frotas, locais, materiais, versões e perguntas']:p.includes('/submissions')?['Recibo de um comando do usuário','private.submissions; dbo.APPENVAVI']:p.includes('/operations')?['Movimentos recibos e histórico','app.records; app.diesel_operations; app.diesel_checklists; detalhes, fotos e auditoria']:p.includes('/locations')?['Locais por material e referência','app.diesel_locations; app.diesel_materials']:['Catálogo de frotas e configuração','app.fleets; dbo.APPFROSIM'];
const ops=[];
for(const [route,methods]of Object.entries(api.paths))for(const [method,op]of Object.entries(methods))if(op.operationId)ops.push({route,method:method.toUpperCase(),...op});
table(['Método e caminho','Função e persistência'],ops.map(o=>{const [a,b]=endpointMeaning(o.route,o.method);return[o.method+' '+o.route,a+'. '+b+'.'];}),[3.2,3.5]);
p('Os nomes publicados são referência do cliente atual. Se o responsável alterar uma rota, campo ou enum, deve publicar o contrato e adaptar os clientes de modo compatível. A origem oficial de materiais, frentes, modelos e referência atual do ERP ainda requer definição própria.');
h(2,'Campos principais do contrato publicado');
const httpType=s=>s.$ref?s.$ref.split('/').pop():s.anyOf?s.anyOf.map(httpType).join(' ou '):s.oneOf?s.oneOf.map(httpType).join(' ou '):s.type==='array'?'lista de '+httpType(s.items||{}):({string:'texto',integer:'inteiro',number:'número',boolean:'booleano',object:'objeto',null:'NULL'}[s.type]||'estrutura do contrato');
const loginRef=api.paths['/api/v1/auth/login'].post.requestBody?.content?.['application/json']?.schema?.$ref?.split('/').pop();
for(const modelName of [loginRef,'RefuelData','TransferData','OccurrenceData','ChecklistData','FleetCorrectionInput','LocationCorrectionInput','SubmissionReceiptDTO'].filter(Boolean)){
 const model=api.components.schemas[modelName];if(!model)continue;
 p('Modelo HTTP '+modelName+'. '+(model.additionalProperties===false?'Não aceita propriedades não declaradas.':'Conferir a regra de propriedades adicionais no OpenAPI.'));
 table(['Campo HTTP','Tipo','Obrigatório','Validação publicada'],Object.entries(model.properties||{}).map(([field,s])=>[field,httpType(s),(model.required||[]).includes(field)?'Sim':'Não',[
 s.enum?'Valores '+s.enum.join(', '):'',s.const!==undefined?'Valor '+s.const:'',s.format?'Formato '+s.format:'',
 s.minLength!==undefined?'Tamanho mínimo '+s.minLength:'',s.maxLength!==undefined?'Tamanho máximo '+s.maxLength:'',
 s.minimum!==undefined?'Mínimo '+s.minimum:'',s.minProperties!==undefined?'Ao menos '+s.minProperties+' propriedades':'',
 s.propertyNames?.enum?'Chaves '+s.propertyNames.enum.join(', '):'',s.pattern?'Padrão '+s.pattern:'',
 s.additionalProperties?.type?'Valores internos do tipo '+s.additionalProperties.type:''].filter(Boolean).join('; ')||'Conferir o modelo referenciado e a regra da operação.']),[1.5,1.7,.8,2.7]);
}
p('Esses modelos descrevem o transporte publicado. A persistência dos campos meter_fields, readings, answers e warnings deve ser composta e decomposta nos campos físicos e tabelas de detalhes, sem recriar colunas JSON. O anexo OpenAPI contém os demais modelos, parâmetros de paginação e respostas de cada rota.');
h(2,'Gravação dos quatro tipos de operação');
table(['Tipo HTTP','Persistência e conferências'],[
 ['refuel','Cabeçalho em app.records; snapshot em RegMed* e RegAnt*. Validar frota, medidores, litros, modo e local/material; preservar capacidade histórica. Recibo em private.submissions e avisos em dbo.APPENVAVI.'],
 ['transfer','Cabeçalho em app.diesel_operations com kind=transfer. Validar origem/destino e contexto de teste, leituras e volume. O SQL não faz a integração com TRALOC nem atualiza o estoque do ERP.'],
 ['occurrence','Cabeçalho em app.diesel_operations com kind=occurrence. Foto existente em private.diesel_occurrence_photos quando aplicável. Associar o recibo e preservar autor e data.'],
 ['checklist','Cabeçalho em app.diesel_checklists e respostas em dbo.APPCHKRES. Vincular a versão exata do template; providências em dbo.APPCHKACO. Não substituir texto histórico pelo texto de um template posterior.']],[1.05,5.65]);
p('Receber uma operação e gravar um recibo devem fazer parte da mesma unidade de confirmação. Se a resposta se perder, GET /api/v1/submissions/{submission_id} deve reconciliar o comando do usuário autenticado. operation_id é único nos recibos, mas não substitui a chave composta user_id/submission_id. Não recalcular command_digest de comandos já aceitos com uma normalização nova.');
h(2,'Modos e identificação do operador');
p('Há campos legados e atuais que não são intercambiáveis. capture_mode aceita full/quick no SQL; api_mode deve representar manual/recorder conforme o contrato. start/end pertencem ao formato legado, enquanto recorder_start/recorder_end representam as leituras de registradora do contrato atual. O CHECK records_identity exige account com user_id preenchido e submission_key nulo, ou declared com user_id nulo e submission_key preenchido. Não gravar submission_id do recibo em submission_key por semelhança de nome.');
const hasWorkFront=Boolean(api.components?.schemas?.RefuelData?.properties?.work_front);
p(hasWorkFront?'O contrato publicado contém work_front; homologar sua aceitação, devolução histórica e validações com a API adaptada.':'O SQL possui work_front, mas o RefuelData do OpenAPI publicado consultado não define esse campo. O responsável deve alinhar o contrato e os clientes antes de aceitar a frente no envio, evitando que additionalProperties=false cause rejeição do lançamento.');
h(2,'Roteiro mínimo de homologação');
list(['Login, senha temporária, troca obrigatória, expiração, logout e revogação, preservando a conta original.',
 'Bootstrap de operador e administrador, quatro permissões, ausência de dados de outra conta/empresa e catálogos coerentes.',
 'Abastecimento manual e por registradora, unidades de medidor, referência nula, capacidade desconhecida e aviso de excesso.',
 'Transferência com leituras, origem/destino corretos e bloqueio entre teste e produção.',
 'Ocorrência com/sem foto e recuperação da imagem com autorização.',
 'Checklist de versão atual e antiga, ordem de perguntas, dois identificadores históricos e resolução de item.',
 'Reenvio duplicado e resposta perdida: um comando, uma operação e um recibo; consulta de recibo filtrada pelo autor.',
 'Concorrência de duas alterações de referência, versões finais e auditoria de correção com delta permitido.',
 'Remoção/restauração de movimentos e perfis, preservando histórico, permissões e identidades.',
 'Fila offline antes e depois de atualização, com sessão expirada e credencial de dispositivo. Não apagar dados para fazer o teste passar.',
 'CORS real no site e no Android, TLS e publicação, com falhas exibidas em português.']);
chapter('05','Integração futura com o GMAIS');
p(`O inventário de referência encontrou ${gmais.inventory[0].tables} tabelas e ${gmais.inventory[0].columns} colunas no GMAIS_ABENCOADA, com ${gmais.inventory[0].procedures} procedures e ${gmais.inventory[0].triggers} triggers. O anexo de referência contém somente metadados das 16 tabelas estudadas, com 778 colunas; não contém registros do ERP nem suas definições completas de automação.`);
p('A integração ainda não está implementada. O APP não possui hoje o modelo completo de empresa/filial nem uma tabela de correspondência oficial com os códigos do ERP. A primeira etapa proposta é leitura autorizada de cadastros. Escrita de movimentos no ERP exige interface e regras aprovadas pelo provedor, em uma etapa própria.');
const gmap=[
 ['EMPRES','Empcod','Escopo de empresa. Não escolher um código padrão arbitrário.'],['FILIAL','Empcod, FilCod','Escopo de filial; definir a conta e o acesso permitido.'],
 ['FROTAS','Empcod, FroCod','Mapear o código textual estável do app para a chave da frota no ERP. FroFilCod é atributo, não parte dessa PK. FroSerCod é obrigatório na estrutura original e sua finalidade deve ser confirmada.'],
 ['MODELO','ModCod','ModDis indica unidade KM/HR observada. Confirmar o domínio de ModOdoAdi e a associação com medidores. model do app é texto, não esse código.'],
 ['MATERI','MatCod','Catálogo e unidade UniCod. Confirmar flags de leitura, bomba e horímetros; não converter smallint em bit sem dicionário.'],['UNIDAD','UniCod','Unidade do material. Não inferir unidade pelo nome do combustível.'],
 ['LOCEST','Empcod, FilCod, LocCod','Local de estoque, diferente da granularidade local/material do app. Definir a regra que relaciona o local aos materiais autorizados.'],
 ['LOCALI','LcbCod','Localização de frota. Não comprova por si só o catálogo oficial da Frente de Trabalho.'],['FROLOC','Empcod, FroCod, FloDat','Histórico de localização. Não é uma lista de tanques de combustível.'],
 ['FROODO','EmpCod, FroCod, TofDat, TofSeq','Histórico de odômetros/horímetros com tipo de leitura e FK para a frota. Confirmar a fonte autoritativa das referências atuais.'],
 ['DOCSAI','Empcod, FilCod, SaiDoc, SaiSta','Cabeçalho de saída do ERP. Confirmar numeração, situação e finalidade de uso para a integração.'],
 ['DOCSIT','Empcod, FilCod, SaiDoc, SaiSta, SaiSeq','Itens de saída, incluindo material, local, frota, quantidade e leituras. O app não deve inserir diretamente sem definir o fluxo oficial.'],
 ['TRALOC','Empcod, FilCod, TrlSeq, TrlIte','Transferências. Confirmar tipo, sentido e processamento; nem toda operação do app é uma transferência.'],
 ['SALMAT','Empcod, FilCod, KdxCod, MatCod, LocCod','Saldos por escopo e material/local; não é requisito copiá-la para o APP.'],['MATLOC','Empcod, FilCod, SdmAno, SdmMes, MatCod, LocCod','Saldos por período; não recriar sem necessidade funcional.'],['MATDIA','Empcod, FilCod, MatCod, LocCod, MsdDat','Saldos/movimentos diários; interpretação deve seguir o processo oficial de estoque.']
];
table(['Tabela de referência','PK conferida','Uso e definição pendente'],gmap,[1.05,1.9,3.75]);
h(2,'Tipos dos campos de referência do ERP');
const sourceFields={
 FROTAS:['Empcod','FroCod','FroSerCod','FroFilCod','ModCod','LcbCod','FroSta','FroOpe','FroOdo','FroOdo1Red','FroDatOdo'],
 MODELO:['ModCod','ModDes','ModDis','ModOdoAdi','ModSta'],MATERI:['MatCod','MatDes','UniCod','MatLei','MatBomb','MatOdo','MatOdoElev'],
 LOCEST:['Empcod','FilCod','LocCod','LocDes','LocInfLei','LocSta'],LOCALI:['LcbCod','LcbDes','LcbSta'],
 DOCSIT:['Empcod','FilCod','SaiDoc','SaiSta','SaiSeq','MatCod','LocCod','SaiFroCod','SaiQtd','SaiBombI','SaiBombF','SaiOdoHor','SaiOdoHorE']
};
table(['Tabela e campo','Tipo SQL','NULL','Leitura para o mapeamento'],gmais.columns.filter(c=>(sourceFields[c.table_name]||[]).includes(c.column_name)).map(c=>[c.table_name+'.'+c.column_name,type(c),c.is_nullable?'Sim':'Não',c.column_name==='FroSerCod'?'Obrigatório na origem; finalidade a confirmar.':c.type_name==='money'?'Escala 4; validar conversão com decimal(28,8).':c.type_name==='smallint'?'Código ou indicador numérico; confirmar o domínio.':c.column_name==='ModDis'?'Unidade de medição; observadas KM e HR.':'Confirmar significado e vínculo no fluxo oficial.']),[2.15,1,.45,3.1]);
p('O anexo de metadados do GMAIS contém as 778 colunas das 16 tabelas selecionadas, com seus tipos, defaults, nulabilidade, índices e FKs visíveis. Isso permite ampliar a análise sem copiar cadastros reais ou recriar tabelas do ERP no APP.');
h(2,'Correspondências e isolamento');
p('Preservar os identificadores do APP, inclusive os armazenados nas filas dos celulares. Criar, quando aprovado, correspondências explícitas entre o identificador do app e a origem do ERP, incluindo banco de origem, empresa, filial quando aplicável e código externo. Os nomes dessas novas tabelas ainda não estão definidos nem foram criados.');
p('Exemplos de granularidade a respeitar: frota do app para Empcod/FroCod; material textual para MatCod; par local/material do app para Empcod/FilCod/LocCod e o material correspondente. A presença de um número igual não comprova o vínculo. A API deve resolver o escopo a partir da conta autenticada e impedir acesso a outras empresas atendidas pelo serviço.');
p('A Frente de Trabalho foi indicada como cadastro de Local de Serviço em outro banco do site GMAIS. Banco, tabela/view, chave e relação com LOCALI ainda devem ser confirmados. work_front no APP preserva uma descrição textual histórica; falta definir a chave externa e a origem oficial para um catálogo.');
h(2,'Direção e processamento');
list(['ERP para APP: sincronizar cadastros e referências autorizados, com origem, data, versão, regras de desativação e tratamento de ausência. A atualização não deve apagar o histórico nem pendências offline.',
 'APP para ERP: depois de uma operação confirmada no APP, um processo de integração pode encaminhá-la pela interface oficial, com identificação estável, rastreamento e repetição sem duplicidade. Esse processo ainda não existe.',
 'Registrar resultado, falha e reconciliação da integração em estrutura aprovada por nova migration. Não manter duas fontes independentes de saldo ou inventar um saldo a partir de um lançamento isolado.',
 'Não executar StpSalMat nem copiar triggers INS, UPD ou DLT para reproduzir o ERP. A análise anterior identificou efeitos de estoque/replicação e dependências; a interface e os efeitos necessários devem ser definidos pelo provedor.']);
h(2,'Decisões que precisam ser fechadas');
table(['Decisão','Resultado esperado'],[
 ['Empresa e filial','Escopo da conta, filtros no servidor e correspondências das chaves.'],['Origem dos catálogos','Tabelas/views autorizadas, situação e regra de inclusão/desativação.'],['Medidores','Unidade principal, KM informativo, elevador e fonte oficial da referência.'],['Capacidade','Origem em litros, precedência de ajuste e tratamento de desconhecido.'],['Frente de Trabalho','Banco/cadastro oficial, chave externa, descrição histórica e contrato do cliente.'],['Movimentos no ERP','Destino, numeração, códigos de situação, processamento de estoque e interface autorizada.'],['Precisão e fuso','Conversão decimal(28,8)/money escala 4 e data operacional.'],['Operação','Frequência de sincronização, tratamento de falha, reconciliação e responsáveis pela publicação.']],[1.45,5.25]);
chapter('06','Dicionário completo das tabelas e colunas');
p('As 24 tabelas e 269 colunas a seguir foram conferidas no catálogo SQL. PK indica chave primária; UQ, participação em índice único; FK, participação em chave estrangeira; ID, coluna IDENTITY. A configuração integral de collations, defaults, índices, CHECKs e rotinas está no anexo SQL de estrutura. Todas as finalidades devem ser lidas junto às regras de tabela e ao contrato da API.');
const schemaDoc=[];
for(const [number,t]of app.tables.entries()){
 const tn=name(t),info=tableInfo[tn];if(!info)throw Error('Tabela não documentada '+tn);
 h(2,`${String(number+1).padStart(2,'0')} ${info[0]}`);p('Tabela '+tn+'. '+info[1]);
 p('Chave primária: '+pk(tn).join(', ')+'. Colunas: '+t.column_count+'.');
 const cols=app.columns.filter(c=>name(c)===tn);
 const rows=cols.map(c=>{
  const labels=[];
  if(app.indexes.some(i=>name(i)===tn&&i.column_name===c.column_name&&i.is_primary_key))labels.push('PK');
  if(app.indexes.some(i=>name(i)===tn&&i.column_name===c.column_name&&i.is_unique&&!i.is_primary_key))labels.push('UQ');
  if(app.foreign_keys.some(f=>f.source_schema===t.schema_name&&f.source_table===t.table_name&&f.source_column===c.column_name))labels.push('FK');
  if(c.is_identity)labels.push('ID');
  return[c.column_name,type(c),c.is_nullable?'Sim':'Não',labels.join(' '),describe(c)];
 });
 table(['Coluna','Tipo SQL','NULL','Chaves','Finalidade'],rows,[1.7,1.05,.4,.55,3]);
 const defaults=cols.filter(c=>c.default_definition||c.is_identity);
 if(defaults.length){p('Valores padrão e geração automática');table(['Coluna','Configuração'],defaults.map(c=>[c.column_name,c.is_identity?`IDENTITY(${c.identity_seed},${c.identity_increment})`:c.default_definition]),[2,4.7]);}
 else p('Esta tabela não possui DEFAULTs ou colunas IDENTITY. A API deve fornecer os campos obrigatórios e não depender de um valor padrão implícito.');
 const ci=grouped(cols.filter(c=>c.collation_name),c=>c.collation_name);
 for(const group of ci)p('Collation '+group[0].collation_name+': '+group.map(c=>c.column_name).join(', ')+'.');
 const tc=app.checks.filter(c=>name(c)===tn);if(tc.length)p('CHECKs aplicáveis: '+tc.map(c=>c.constraint_name).join(', ')+'. As expressões completas constam no anexo de estrutura.');
 schemaDoc.push({table:tn,title:info[0],purpose:info[1],columns:cols.map(c=>({...c,sql_type:type(c),meaning:describe(c)}))});
}
chapter('07','Índices restrições e configuração exata');
h(2,'Índices e unicidade');
p('Foram encontrados 33 índices, incluindo os índices das chaves primárias e das restrições únicas. A lista abaixo indica a ordem das chaves; colunas INCLUDE e filtro, quando existentes, estão no script e nos metadados. Não acrescentar nem retirar índices somente por semelhança com o GMAIS.');
table(['Tabela e índice','Definição'],indexes.map(rows=>{const i=rows[0];return[name(i)+' / '+i.index_name,(i.is_primary_key?'PK; ':i.is_unique_constraint?'UQ; ':'')+i.type_desc+(i.is_unique?'; UNIQUE':'')+'; '+rows.filter(r=>!r.is_included_column).sort((a,b)=>a.key_ordinal-b.key_ordinal).map(r=>r.column_name+(r.is_descending_key?' DESC':' ASC')).join(', ')+(rows.some(r=>r.is_included_column)?'; INCLUDE '+rows.filter(r=>r.is_included_column).map(r=>r.column_name).join(', '):'')+(i.filter_definition?'; WHERE '+i.filter_definition:'')];}),[3,3.7]);
h(2,'Regras CHECK');
p('Existem 49 CHECKs. Algumas regras legadas possuem mais de uma restrição equivalente; a documentação não removeu duplicidades nem mudou suas expressões. O SQL de estrutura anexo contém cada nome e definição exata.');
const rule=c=>c.constraint_name==='reference_corrections_version_check'?'Versões não negativas; posterior maior e exatamente anterior + 1.':c.constraint_name==='reference_corrections_target_check'?'Alvo fleet com frota e sem local/material, ou location com local/material e sem frota.':c.constraint_name==='CK_FroMedScalar'?'Configuração de medidores existente, três bits não nulos, ao menos um habilitado e elevador restrito aos tipos permitidos.':c.constraint_name==='CK_UsuPermScalar'?'Configuração de permissões existente e quatro bits não nulos.':c.constraint_name==='records_identity'?'Origem account exige user_id e ausência de submission_key; declared exige submission_key e ausência de user_id.':c.constraint_name==='records_capture_fields'?'full exige start/end; quick exige ambos nulos e assinatura account.':c.constraint_name==='operation_recorder_readings'?'Leituras/volume todos nulos, ou transferência com faixa válida e volume igual à diferença.':c.constraint_name==='diesel_operation_context_required'?'Ocorrência ou contexto local/material numérico válido para os demais movimentos.':c.constraint_name==='users_temporary_password_state_check'?'Flag de troca obrigatória e data de expiração temporária devem ser coerentes.':c.constraint_name==='records_work_front_length'?'Frente nula ou com até 240 bytes em nvarchar.':c.constraint_name==='submissions_digest_check'?'Digest com exatamente 32 bytes.':c.constraint_name==='submissions_kind_check'?'Tipo do recibo entre os quatro tipos de operação.':c.constraint_name==='submissions_version_check'?'Versão de normalização positiva.':/grade/.test(c.constraint_name)?'Classificação entre PERFEITO, ATENCAO e CRITICO.':/username/.test(c.constraint_name)?'Tamanho e/ou caracteres permitidos para username; conferir expressão exata.':/email/.test(c.constraint_name)?'E-mail armazenado em minúsculas.':/role/.test(c.constraint_name)?'Perfil admin ou operator.':/name/.test(c.constraint_name)?'Comprimento do nome entre 2 e 120.':/material_code|local_code/.test(c.constraint_name)?'Código textual numérico de 1 a 30 caracteres.':/last_.*meter/.test(c.constraint_name)?'Leitura informada entre zero e 1000000000.':/reference_version/.test(c.constraint_name)?'Versão de referência não negativa.':/tank_capacity/.test(c.constraint_name)?'Capacidade informada maior que zero e até 100000.':/model/.test(c.constraint_name)?'Descrição de modelo com até 120 caracteres.':/capture.*mode/.test(c.constraint_name)?'Modo legado quick ou full.':/signature_source/.test(c.constraint_name)?'Origem account ou declared.':/notes/.test(c.constraint_name)?'Observação com até 1000 caracteres.':/liters/.test(c.constraint_name)?'Litros maiores que zero e até 1000000000.':/engine|elevator|km|start_check/.test(c.constraint_name)?'Leitura informada entre zero e 1000000000.':c.constraint_name==='records_check'?'Leitura end maior que start e limitada a 1000000000.':/kind/.test(c.constraint_name)?'Tipo transfer ou occurrence.':/version/.test(c.constraint_name)?'Versão positiva.':/data_url/.test(c.constraint_name)?'Foto em texto limitada a 280000 caracteres.':'Conferir expressão integral no anexo SQL.';
table(['Tabela e restrição','Regra'],app.checks.map(c=>[name(c)+' / '+c.constraint_name,rule(c)]),[3.05,3.65]);
h(2,'Marcos de migração');
table(['Escopo e propriedade','Valor'],app.properties.map(p=>[(p.schema_name?p.schema_name+'.'+p.object_name:'Banco')+' / '+p.name,p.value]),[3.2,3.5]);
p('Os marcos indicam etapas aplicadas e proteções de recriação. Não substituem a conferência física nem devem ser apagados para reaplicar scripts históricos. Futuras mudanças precisam de migrations ordenadas e validação dos dados.');
chapter('08','Entrega ao desenvolvedor e critérios de aceite');
p('O pacote contém o manual editável, a versão Markdown, o script de estrutura sem dados, os metadados completos do APP, as referências de esquema do GMAIS, o contrato OpenAPI consultado, as consultas de conferência e as migrations históricas da mudança. Não contém credenciais, hashes reais de usuários, tokens, backups ou registros de negócio.');
list(['Confirmar a leitura da estrutura e dos pontos de atenção de versões, collation, defaults e chaves antes de alterar os modelos da API.',
 'Adaptar a inicialização, login, perfil e bootstrap e demonstrar respostas autenticadas corretas.',
 'Adaptar os quatro tipos de operação, detalhes e recibos, com transação e idempotência homologadas.',
 'Demonstrar o acesso correto por conta/perfil e o comportamento de concorrência e auditoria.',
 'Apresentar o contrato HTTP atualizado, a configuração de publicação e o procedimento de recuperação, preservando os dados dos aparelhos.',
 'Fechar separadamente o mapeamento de empresa/filial e as interfaces de integração com o GMAIS. Não tratar essa integração como já implementada.']);
h(2,'Arquivos de referência');
table(['Arquivo no pacote','Finalidade'],[
 ['Manual tecnico APP_ABENCOADA.docx','Manual editável para leitura e encaminhamento.'],['manual-banco-APP_ABENCOADA.md','Mesmo conteúdo técnico em texto versionável.'],['APP_ABENCOADA-20261208.schema.sql','Estrutura sem dados para análise ou homologação em ambiente vazio; não aplicar sobre produção.'],['APP_ABENCOADA-20261208.schema.json','Catálogo do APP com todas as colunas, defaults, chaves, índices, CHECKs e rotinas.'],['GMAIS-referencias-20261208.schema.json','Metadados de 16 tabelas do ERP estudadas; não é exportação de seus dados.'],['API-20261208.openapi.json','Contrato HTTP publicado consultado nesta entrega.'],['API-20261208.status.json','Resultado sanitizado das verificações HTTP, sem sessão ou credencial.'],['consultas','SELECTs para conferir estrutura e frotas com valores simples.'],['historico_migracoes','Scripts aplicados mantidos para auditoria; não executar em lote sobre o banco atual.']],[2.85,3.85]);
p('Fonte primária da estrutura: catálogos sys.tables, sys.columns, sys.types, sys.indexes, sys.foreign_keys, sys.check_constraints, sys.sql_modules e opções de sys.databases, consultados sem alterar os bancos. A documentação e os scripts aplicados estão em https://github.com/abencoada-agricola/App-Abencoada .');

const markdown=blocks.map(b=>b.kind==='title'?'# '+b.text:b.kind==='heading'?'#'.repeat(b.level+1)+' '+b.text:b.kind==='paragraph'?b.text:b.kind==='bullet'?'- '+b.text:b.kind==='table'?'| '+b.headers.join(' | ')+' |\n| '+b.headers.map(()=>'---').join(' | ')+' |\n'+b.rows.map(r=>'| '+r.map(x=>String(x??'').replaceAll('|','\\|').replaceAll('\n',' ')).join(' | ')+' |').join('\n'):b.kind==='code'?'```sql\n'+b.text+'\n```':b.kind==='diagram'?'Fluxo atual: Android e site -> API HTTPS -> APP_ABENCOADA. Integração futura autorizada: API ou serviço de integração -> consulta GMAIS_ABENCOADA.':'').filter(Boolean).join('\n\n')+'\n';
await fs.writeFile(path.join(root,'docs/api-v1/manual-banco-APP_ABENCOADA.md'),markdown);
await fs.writeFile(path.join(work,'manual.blocks.json'),JSON.stringify({title:'Manual técnico do banco APP ABENCOADA',date:'08/12/2026',blocks},null,2));
await fs.writeFile(path.join(work,'dictionary.verified.json'),JSON.stringify(schemaDoc,null,2));

// Independent current schema, never executed by this documentation builder.
const ddl=['-- STRUCTURE ONLY. Review and use only in an empty homologation database.','-- No CREATE DATABASE, login/password, operational rows or production execution.','SET ANSI_NULLS ON;','SET QUOTED_IDENTIFIER ON;','GO'];
for(const schema of ['app','app_auth','private'])ddl.push(`IF SCHEMA_ID(N'${schema}') IS NULL EXEC(N'CREATE SCHEMA ${q(schema)} AUTHORIZATION dbo');`,'GO');
for(const t of app.tables){
 const cs=app.columns.filter(c=>name(c)===name(t));const definitions=cs.map(c=>'    '+q(c.column_name)+' '+type(c)+(c.collation_name?' COLLATE '+c.collation_name:'')+(c.is_identity?` IDENTITY(${c.identity_seed},${c.identity_increment})`:'')+(c.is_nullable?' NULL':' NOT NULL')+(c.default_definition?' CONSTRAINT '+q(c.default_name)+' DEFAULT '+c.default_definition:''));
 ddl.push(`CREATE TABLE ${fq(name(t))} (\n${definitions.join(',\n')}\n);`,'GO');
}
for(const m of app.modules.filter(m=>m.type==='FN'))ddl.push(m.definition,'GO');
for(const rows of indexes){const i=rows[0];const keys=rows.filter(r=>!r.is_included_column).sort((a,b)=>a.key_ordinal-b.key_ordinal).map(r=>q(r.column_name)+(r.is_descending_key?' DESC':' ASC')).join(', ');const inc=rows.filter(r=>r.is_included_column).map(r=>q(r.column_name));
 if(i.is_primary_key||i.is_unique_constraint)ddl.push(`ALTER TABLE ${fq(name(i))} ADD CONSTRAINT ${q(i.index_name)} ${i.is_primary_key?'PRIMARY KEY':'UNIQUE'} ${i.type_desc} (${keys});`);
 else ddl.push(`CREATE ${i.is_unique?'UNIQUE ':''}${i.type_desc} INDEX ${q(i.index_name)} ON ${fq(name(i))} (${keys})${inc.length?' INCLUDE ('+inc.join(', ')+')':''}${i.filter_definition?' WHERE '+i.filter_definition:''};`);
 ddl.push('GO');
}
for(const rows of fks){const f=rows[0];ddl.push(`ALTER TABLE ${fq(f.source_schema+'.'+f.source_table)} WITH CHECK ADD CONSTRAINT ${q(f.constraint_name)} FOREIGN KEY (${rows.map(r=>q(r.source_column)).join(', ')}) REFERENCES ${fq(f.target_schema+'.'+f.target_table)} (${rows.map(r=>q(r.target_column)).join(', ')}) ON DELETE ${f.delete_referential_action_desc.replaceAll('_',' ')} ON UPDATE ${f.update_referential_action_desc.replaceAll('_',' ')};`,'GO');}
for(const c of app.checks)ddl.push(`ALTER TABLE ${fq(name(c))} WITH CHECK ADD CONSTRAINT ${q(c.constraint_name)} CHECK ${c.definition};`,'GO');
for(const m of app.modules.filter(m=>m.type==='TR'))ddl.push(m.definition,'GO');
for(const x of app.properties)ddl.push(`EXEC sys.sp_addextendedproperty @name=N'${x.name.replaceAll("'","''")}',@value=N'${x.value.replaceAll("'","''")}'${x.class===1?`,@level0type=N'SCHEMA',@level0name=N'${x.schema_name}',@level1type=N'TABLE',@level1name=N'${x.object_name}'`:''};`,'GO');
await fs.writeFile(path.join(root,'docs/database/APP_ABENCOADA-20261208.schema.sql'),ddl.join('\n')+'\n');
console.log(`Manual: ${app.tables.length} tabelas, ${app.columns.length} colunas descritas, ${fks.length} FKs, ${indexes.length} índices, ${ops.length} operações HTTP, ${blocks.length} blocos.`);
