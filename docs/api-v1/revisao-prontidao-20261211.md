# Revisão de prontidão para recriar a API

Conferência em 11/12/2026 sobre o código 52176bd. O cliente já dispõe de transporte HTTPS e do fluxo das quatro operações. Uma API nova poderá atendê-lo preservando o contrato, mas não basta recriar consultas com os nomes novos do banco. O conjunto ainda depende das decisões e implementações abaixo.

## Evidências desta revisão

- 35 suítes locais aprovadas, incluindo testes legados e do contrato API v1. Isso não representa 35 testes da API real.
- Navegador real com servidor HTTP sintético: login, troca de senha temporária, quatro operações, captura offline, recarga, resposta perdida, reconciliação e histórico administrativo passaram. São testes do cliente, sem SQL real ou ERP.
- Catálogo somente leitura do APP_ABENCOADA: 22 tabelas e 250 campos; nomes e nulabilidade conferidos; nenhum FK ou CHECK encontrado desabilitado/não confiável.
- API publicada: /openapi.json HTTP 200; /health/live e /health/ready HTTP 200. Preflight GET com Authorization aceito para a origem do GitHub Pages e https://localhost. Não foi feito login real, leitura autenticada ou gravação operacional.
- OpenAPI publicado lista 33 métodos de negócio; o arquivo de referência do repositório lista os mesmos mais dois health checks. Os health checks responderam, apesar de não constarem no documento público. Isso é diferença de documentação, não prova de rota indisponível.
- work_front não consta em RefuelData/RefuelSubmission publicados, embora o cliente o envie quando preenchido.
- Build Android do commit atual passou no GitHub. A publicação Pages desse push falhou por artefato não encontrado e o painel público ainda estava na versão anterior ao bloqueio do fluxo de perfis removidos. Nova execução 48762978206 concluída com sucesso; conteúdo público conferido com bloqueio do fluxo de perfis removidos e sem consulta do arquivo retirado.

Nenhum acesso ao GMAIS, importação de cadastros ou mudança nos bancos foi feito nesta revisão.

## O que a API precisa entregar

| Área | Exigência para funcionar com o cliente atual |
| --- | --- |
| Persistência | Mapear as 22 tabelas e 250 campos atuais. Não recriar JSON de negócio, nomes antigos ou USUARIOS_REMOVIDOS; ler o mapa vigente antes de ajustar SQL/ORM. |
| Login | Preservar POST /api/v1/auth/login e resposta com token, expires_at, password_change_required e user. O cliente exige user.id em UUID, nome, username, role admin/operator e as quatro permissões booleanas. |
| Identidade ERP | Não devolver UserCod inteiro no lugar do UUID do app. Definir vínculo estável, manter UUID e relacionamentos dos históricos, e confirmar mecanismo oficial de validação de credencial. Cadastro ERP não autoriza copiar senhas/hashes ou presumir algoritmo. |
| Empresa e filial | Definir isolamento na API e vínculo externo completo. FROTAS no ERP usa empresa/código e LOCEST empresa/filial/local. Evitar que códigos iguais em escopos diferentes apareçam como a mesma referência no catálogo do usuário. |
| Catálogo | GET /api/v1/bootstrap precisa devolver user, fleets, locations, materials, rules, checklist_templates e generated_at, com tipos e flags esperados. Códigos permanecem texto, inclusive zeros à esquerda; resolver FroCodApp para FroId internamente. |
| Leituras | O cliente hoje complementa o catálogo consultando abastecimentos aceitos e detalhes autorizados. Preservar essas consultas e a política de visibilidade. Se a API passar a oferecer referência oficial diretamente, alinhar o cliente e indicar unidade, momento e origem; não sobrescrever leitura recente com valor ERP antigo. |
| Frente de trabalho | Aceitar, validar e persistir data.work_front no campo AbaFrenteTrabalhoDescricao; devolver o valor no detalhe/histórico e documentar o limite. Não descartá-lo para forçar envio. A versão inicial usa texto opcional, não um código oficial ERP presumido. |
| Limites | Validar materiais 70 caracteres Unicode, locais 40, códigos 30, oito casas decimais e limites por campo. Em SQL, nvarchar mede unidades UTF-16; não truncar nem arredondar silenciosamente. |
| Recebimento | POST /api/v1/operations precisa aceitar os quatro tipos e retornar id remoto, submission_id, kind, received_at, duplicate, state e warnings. Operação, detalhes e recibo confirmam na mesma transação SQL. |
| Reenvio | GET /api/v1/submissions/{submission_id} deve devolver recibo do mesmo usuário. Mesmo comando repetido produz um efeito; preservar a normalização/digest existentes. Nova versão exige transição, não recálculo de recibos antigos. |
| Concorrência | Conferir versão esperada, respeitar locks e triggers, ler estado e versão finais reais e auditar na mesma transação. Não calcular versão final somando um cegamente. |
| Histórico | Preservar autores, versões dos checklists, textos de perguntas, snapshots e estado removido de operações. Não confundir operações removidas com o arquivo de perfis removidos, já retirado. |
| Falhas | Manter códigos e envelope de erro, request_id, contexto e Retry-After. 401/403 bloqueiam, 409/422 exigem revisão conforme o erro, e resposta incerta exige reconciliação. Nunca limpar fila para resolver conflito. |

## Ajustes no aplicativo e no site

O cliente ainda tem criação de usuário, cadastro/importação de frota, edição de atributos e redefinição de senha. Com cadastros oficiais no GMAIS, definir quais funções continuarão como complementos/autorização do app. Depois adaptar telas e impedir no servidor edição independente dos atributos ERP. Remover só botões não basta.

O fluxo de remover/restaurar perfil foi desativado no código atual e a consulta de perfis removidos foi retirada; a API hospedada também precisa retirar esses usos. A publicação foi corrigida por nova execução e o conteúdo público desta mudança foi conferido.

Se a nova API conservar o contrato, a URL base e os identificadores, não é necessário reescrever o aplicativo inteiro. Se mudar autenticação, DTOs, rotas, códigos ou fluxo de upload, haverá adequação de Android/site e publicação de cliente compatível. Não alterar comandos já congelados.

O validador scripts/check-api-v1.mjs compara com o OpenAPI histórico e exige schemas/rotas antigos, inclusive remove/restore de perfil e health checks no documento. Antes de usá-lo como aprovação da API recriada, atualizar sua referência para o contrato acordado. A ausência de health no OpenAPI atual não significa falha dos endpoints que responderam.

## Fotos no S3

Hoje o cliente envia photo como Data URL JPEG no comando e consulta a foto pela API. É possível preservar esse transporte: a API valida a imagem, grava somente o arquivo no S3 e serve a consulta autorizada, sem armazenar conteúdo no SQL. Isso pode evitar uma mudança imediata do APK.

Se optar por upload direto ou URL pré-assinada, definir o contrato e adaptar o cliente e seu envio em segundo plano. Não assumir que o fluxo atual já usa upload direto.

SQL e S3 não compartilham transação. Definir vínculo determinístico com a operação, confirmação, compensação e tratamento de arquivo órfão. Reenvio da mesma operação não pode duplicar o arquivo ou gerar recibo antes de evidência confirmada. Não criar tabela de fotos/metadados SQL nesta etapa sem rever a diretriz do usuário. MovTemFoto deve refletir uma imagem realmente vinculada e acessível.

## Preservação de conexão e filas

O cache de login e as filas são vinculados à URL da API e ao UUID do usuário. Trocar o domínio ou esses UUIDs sem transição pode bloquear pendências. Preferir manter a URL base configurada e planejar eventual mudança com reconciliação. Não limpar IndexedDB, arquivo cifrado, recibos ou credenciais para forçar a troca.

A API deve tratar inativação de cadastros sem apagar referências históricas. Definir política para envios capturados offline antes da inativação e revogação de acesso em aparelho desconectado. Nem um lote parcial nem um timeout do ERP provam que um cadastro foi excluído.

## Roteiro de aceite antes da liberação

1. Fechar contrato de identidade, escopos e campos oficiais com o provedor; confirmar a origem dos dados de acesso e suas exceções.
2. Recriar a persistência da API com o mapa atual, inicialmente em ambiente isolado e dados fictícios. Definir sincronização e S3, sem usar GMAIS real como massa de teste desta revisão.
3. Homologar login, bootstrap, permissões, senha temporária ou sua substituição acordada, logout e expiração.
4. Executar os quatro fluxos no servidor real de homologação; conferir SQL, histórico, versões, precisão, work_front, duplicatas e rollback de falha parcial.
5. Validar alterações de acesso, empresa/filial, inativação, conta com e-mail alterado e ausência do ERP; testar lote repetido, incompleto e interrompido.
6. Testar foto/S3, resposta perdida, app encerrado, troca de rede e concorrência JS/Worker no Android físico. Validar câmera, QR, bateria e upgrade com fila pendente.
7. Publicar API e clientes compatíveis, conferir a publicação efetiva do site e o APK, e executar ensaio de restauração de backup antes da operação definitiva.

## Conclusão

O cliente demonstrou funcionamento com uma API sintética compatível. O banco está disponível com o esquema atual, e a API pública responde aos testes não autenticados. Não foi comprovado funcionamento completo do app com o novo SQL, integração ERP e S3. A liberação depende de implementar as pendências e homologar o conjunto; recriar a API sem preservar o contrato não basta.
