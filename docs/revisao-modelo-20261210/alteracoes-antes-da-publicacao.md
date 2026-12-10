> **Aplicação concluída em 10/12/2026.** Este arquivo preserva a proposta anterior. Consulte a [estrutura e regras atuais](../api-v1/persistencia-20261210.md) e o [mapa aplicado](../api-v1/mapeamento-persistencia-20261210.csv); o GMAIS não foi acessado na execução.

# Alterações previstas antes da aplicação e publicação

Preparação de 10/12/2026. Este resumo atende ao pedido de apresentar as mudanças antes da publicação. Não foi aplicada nem publicada uma migração nesta etapa. O GMAIS não será acessado para executá-la.

## Tabelas e organização

Usar o mapa das 269 colunas como base, reconciliado com o padrão estrutural documentado. Exemplos de nomes:

| Atual | Previsto |
| --- | --- |
| app.fleets | app.FROTAS |
| app.diesel_materials | app.MATERIAIS |
| app.diesel_locations | app.LOCAIS_MATERIAIS |
| app.records | app.ABASTECIMENTOS |
| app.diesel_operations | app.MOVIMENTOS |
| app.diesel_checklists | app.CHECKLISTS |
| app.diesel_checklist_templates | app.CHECKLIST_MODELOS |
| dbo.APPCHKPER | app.CHECKLIST_PERGUNTAS |
| dbo.APPCHKRES | app.CHECKLIST_RESPOSTAS |
| dbo.APPCHKACO | app.CHECKLIST_PROVIDENCIAS |
| private.submissions | private.ENVIOS_RECIBOS |
| app_auth.users | app_auth.USUARIOS |

Preservar os papéis e a separação de acesso de cadastros, movimentos, segurança e auditoria. Os movimentos continuam distinguindo transferência e ocorrência; abastecimentos têm sua tabela própria. A tabela legada de fotos não deve ser apresentada como se já estivesse pronta para o S3.

## Campos e tipos

Nomear atributos pelo prefixo da entidade, mantendo o significado: FroNome, FroTipo, FroAtivo, AbaQuilometragem, AbaHorimetroMotor e MovRegistradoraInicial. Repetir a chave nos relacionamentos e qualificar papéis diferentes, como origem/destino e usuário da remoção.

Para frota, preparar FroId int interno com mapa explícito e preservação do código textual atual em FroCodApp. A chave interna não equivale automaticamente à chave externa Empcod/FroCod. Não inventar empresa, filial ou modelo do ERP. As FKs e referências lógicas da frota devem ser migradas pelo mesmo mapa, sem deixar registros sem vínculo. A API continuará resolvendo o código textual atual para a chave interna, preservando o contrato e as pendências existentes.

FroNome deverá comportar 50 caracteres e preservar acentos, com nvarchar(50). FroTipo terá varchar(15), sujeito à validação do domínio e da codificação. FroAtivo continuará bit: 1 ativo e 0 inativo. Os dados observados cabem nesses limites; a execução fará nova conferência e abortará se houver truncamento ou conversão incompatível.

Não converter litros, horímetros, quilometragem ou registradora para int apenas porque uma amostra é inteira. Preservar precisão decimal, UUIDs dos usuários/operações/comandos, bigint de versões/auditorias, datas com seus papéis e fuso. A descrição de modelo continuará preservada enquanto a correspondência oficial não estiver definida.

## Dependências e simplificações

Atualizar FKs, CHECKs, defaults, índices, funções, triggers e permissões afetadas pelos novos nomes. Não confiar somente em sp_rename para corrigir o texto de módulos SQL. Preservar o controle de versões já corrigido, a auditoria, as regras de teste e os dados históricos.

Consolidar os dois índices de checklist estruturalmente iguais somente após conferir sua utilização e possíveis referências explícitas. Não excluir tabelas de recibos, dispositivos, sessões, tentativas de login ou auditoria por estarem vazias ou não aparecerem na tela.

Não reintroduzir conteúdo de imagens no SQL. O novo armazenamento S3 e a estrutura definitiva de metadados continuam sendo uma implementação própria coordenada com a API; não serão declarados concluídos por esta renomeação.

## Mapeamento da API e preservação

Entregar o mapa final de tabela/campo antigo para novo, tipo, finalidade e regra de conversão, incluindo login/perfil, permissões, bootstrap, quatro operações, questionários e seus detalhes, recibos e auditorias. Não alterar automaticamente rotas ou comandos HTTP congelados nos aparelhos. O código da API hospedada será adaptado pelo responsável por ela.

Antes de aplicar: obter backup verificado, simular a migração com rollback e comparar dados, chaves, contagens e invariantes. Aplicar em transação coordenada com o responsável pela API; conferir novamente e registrar o resultado. Não copiar dados do GMAIS, não alterar esse banco e não limpar filas ou rascunhos dos aparelhos.

As mudanças acima descrevem a preparação para revisão. A aplicação no banco e a publicação no GitHub permanecem por fazer nesta etapa.
