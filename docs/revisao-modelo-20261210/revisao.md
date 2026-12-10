> **Aplicação concluída em 10/12/2026.** Este arquivo preserva a proposta anterior. Consulte a [estrutura e regras atuais](../api-v1/persistencia-20261210.md) e o [mapa aplicado](../api-v1/mapeamento-persistencia-20261210.csv); o GMAIS não foi acessado na execução.

> Referência vigente para futuras alterações: [padrão de construção observado no GMAIS](../padrao-gmais/padrao-construcao.md). Os nomes e tipos propostos devem ser reconciliados com essa referência antes da migração; nenhuma renomeação foi aplicada.

# Revisão funcional e proposta de nomes do APP_ABENCOADA

Revisão de 10/12/2026. Este documento é uma proposta de migração e mapeamento para a API, não uma alteração aplicada ao banco. Foram conferidas as 24 tabelas e 269 colunas no SQL Server por consultas somente leitura, as 14 chaves estrangeiras, as regras e o contrato usado pelos clientes disponíveis. O código da API hospedada não está neste checkout; não é possível provar que um campo nunca é usado por esse serviço só por sua ausência no código local.

## Conclusão da revisão

As 23 tabelas de cadastros, operações, detalhes, acesso, recibos e auditoria têm função identificada e devem ser mantidas nesta transição. A tabela legada de fotos, vazia, deve ser substituída por metadados S3 quando o fluxo de arquivos estiver implementado. Não há justificativa para apagar tabelas de histórico ou segurança agora. Reduzir a quantidade de tabelas não equivale a simplificar o funcionamento.

O ganho imediato é adotar nomes em português, com finalidade clara, tipos explícitos, menos textos sem limite e uma referência única de mapeamento. Há dois índices estruturalmente iguais nos checklists: checklist_received e diesel_checklists_fleet_received, ambos em app.diesel_checklists (fleet ASC, received_at DESC). São candidatos a consolidar em um índice por nova migração após conferir uso e nomes referenciados; nenhum foi removido nesta revisão.

## Evidências para tipos e comprimentos

- Os dez códigos atuais de frota são conversíveis para int. Isso não define a identidade global no ERP e não autoriza mudar códigos já presentes nos celulares.
- O maior nome atual de frota tem 30 caracteres; o maior tipo tem 9. Os limites propostos de 50 e 15 comportam o cadastro observado. Os limites futuros do OpenAPI devem acompanhar o banco.
- Os dez modelos de frota estão vazios. Modelo não é booleano e não deve receber um código presumido: o vínculo oficial com MODELO.ModCod precisa ser confirmado.
- Existem valores fracionados em litros de abastecimento e nas leituras/quantidades de transferência. Esses campos precisam continuar decimais. Horímetros, quilometragem e capacidade também permanecem decimais quando sua unidade permitir frações, mesmo que o conjunto atual só contenha inteiros.
- As colunas legacy start/end e submission_key estão vazias, mas signature e capture_mode contêm histórico. Há CHECKs e regras legadas relacionadas. Não remover isoladamente nem converter capture_mode em api_mode por troca de nome.
- Foi conferida a regra de versões vigente: before_version >= 0 e after_version > before_version. Preservar a versão final real após as triggers.

## Convenção proposta

Tabelas em português, no plural ou com finalidade composta explícita. Campos iniciam com prefixo da entidade e nome descritivo: FroNome, FroTipo, AbaQuilometragem, MovRegistradoraInicial, UsuSenhaHash. Os nomes são sugestões técnicas para revisão conjunta, não nomes já definidos pelo ERP.

Manter nomes iguais para PK/FK reais, como FroId, UsuId e ChkId. Quando uma mesma entidade aparece em dois papéis na tabela, usar sufixo de papel, por exemplo abastecimento anterior ou usuário responsável pela remoção; repetir exatamente o mesmo nome dentro da tabela não seria possível. Não impor exclusividade de nomes global à custa de perder o significado dos relacionamentos.

Manter esquemas de acesso app, app_auth e private. A transferência dos detalhes hoje em dbo para app/private precisa incluir revisão de permissões e todos os nomes qualificados da API. Copiar tudo para dbo não é necessário para corresponder ao ERP.

## Mapa das 24 tabelas

| Tabela atual | Nome proposto | Tratamento | Função e razão |
| --- | --- | --- | --- |
| app.diesel_checklist_templates | app.CHECKLIST_MODELOS | Manter | Versões do questionário por frota; preserva perguntas de registros antigos. |
| app.diesel_checklists | app.CHECKLISTS | Manter | Checklist respondido, autor, classificação e versão do questionário. |
| app.diesel_locations | app.LOCAIS_MATERIAIS | Manter | Par local/material com leitura da registradora; não é apenas um cadastro de local. |
| app.diesel_materials | app.MATERIAIS | Manter | Catálogo de materiais; vínculo ERP com escopo confirmado. |
| app.diesel_operations | app.MOVIMENTOS | Manter | Transferências e ocorrências, distinguidas por tipo; não contém os abastecimentos. |
| app.fleets | app.FROTAS | Manter | Frota, situação, capacidade e referências de medidores. |
| app.members | app.USUARIOS_PERFIS | Manter | Perfil operacional e permissões; separar dos segredos de autenticação. |
| app.records | app.ABASTECIMENTOS | Manter | Abastecimentos com leituras e dados históricos da captura. |
| app.settings | app.CONFIGURACOES | Manter | Regras tipadas do aplicativo. |
| app_auth.sessions | app_auth.SESSOES | Manter | Hash e validade da sessão; acesso restrito. |
| app_auth.users | app_auth.USUARIOS | Manter | Identidade UUID, e-mail e hash de senha. |
| dbo.APPCHKACO | app.CHECKLIST_PROVIDENCIAS | Manter | Resolução de problemas por pergunta histórica. |
| dbo.APPCHKPER | app.CHECKLIST_PERGUNTAS | Manter | Perguntas e ordem por frota e versão do questionário. |
| dbo.APPCHKRES | app.CHECKLIST_RESPOSTAS | Manter | Respostas e texto histórico das perguntas. |
| dbo.APPENVAVI | private.ENVIOS_AVISOS | Manter | Avisos devolvidos no recibo, como excesso de capacidade; vazio não significa inútil. |
| dbo.APPFROSIM | app.FROTAS_MEDIDORES_SIMULADOS | Manter | Medidores simulados por frota e ordem; afeta versões e contexto de teste. |
| private.diesel_devices | private.DISPOSITIVOS | Manter | Credencial do envio em segundo plano; não equivale à sessão interativa. |
| private.diesel_occurrence_photos | private.OCORRENCIAS_ARQUIVOS | Substituir após S3 | Tabela legada vazia; substituir por metadados, nunca por conteúdo de imagem. |
| private.login_attempts | private.TENTATIVAS_LOGIN | Manter | Contagem e janela para a API limitar tentativas de autenticação. |
| private.record_control_audit | private.REGISTROS_AUDITORIA | Manter | Autor, motivo e data de remoções e restaurações. |
| private.reference_corrections | private.MEDIDORES_CORRECOES | Manter | Estados e versões reais antes/depois da correção de medidores. |
| private.removed_members | private.USUARIOS_REMOVIDOS | Manter | Estado necessário à restauração de perfil e permissões; tabela vazia por enquanto. |
| private.submissions | private.ENVIOS_RECIBOS | Manter | Idempotência e confirmação de envio; impede repetição de movimentos. |
| private.user_access_audit | private.USUARIOS_ACESSOS_AUDITORIA | Manter | Histórico de mudanças de acesso, perfil e permissões. |

## Identificadores internos e códigos do ERP

Proposta para frota: FroId int como chave interna; nova coluna FroCodApp textual, única e imutável para preservar o código que o Android/site já usam. A migração cria o mapa código antigo -> FroId e converte todas as FKs e referências lógicas pelo mapa. Não substituir UUIDs de operações, recibos e usuários por números.

A origem ERP deve ter vínculo explícito com banco/empresa e FroCod. FROTAS no ERP usa a chave Empcod/FroCod; o código sozinho não é global. O nome sugerido FroCodigoErp int não deve ser preenchido automaticamente apenas pela semelhança numérica. Materiais, locais e modelos exigem seus próprios escopos e correspondências. LOCEST tem empresa/filial/local e difere da granularidade local/material do app.

A coluna FroCodApp e os vínculos externos são adições propostas, fora das 269 colunas atuais. O CSV mapeia o campo atual id para a nova chave interna, mas sua regra exige preservar também o identificador textual; não executar um CAST em todas as tabelas como migração. No HTTP, fleet_code continua string, resolvido pela API. A geração da nova chave int (por exemplo IDENTITY) é detalhe de implementação a definir no script.

Para usuários, preservar o UUID atual de app_auth.users. Recomenda-se acrescentar UsuId como FK explícita e única no perfil, após validar a relação atual por e-mail. O e-mail da conta fica como origem canônica; retirar a cópia do perfil só depois de adaptar login, histórico e alteração de e-mail. Essa FK proposta não existe hoje e não foi criada.

Modelo deve ser uma referência opcional ao cadastro de modelos após correspondência confirmada. Uma eventual tabela MODELOS_FROTAS e a chave do ERP são novas definições, não criadas nesta revisão. Até isso, preservar a descrição e não inventar um modelo.

## Escolha dos tipos

- int: novas chaves internas de cadastros quando adequadas e contagens que caibam nessa faixa. Os códigos ERP seguem o tipo e o escopo reais, sem transformar GUID ou código alfanumérico arbitrariamente em int.
- bigint: manter versões, identidades de auditoria e demais campos já definidos para crescimento; não reduzir só por haver poucos registros hoje.
- bit: ativo/inativo e permissões. Ativo = 1; inativo = 0. Não converter códigos de situação do ERP em bit sem seu dicionário.
- nvarchar(50): nome da frota proposto, preservando acentos. varchar(15): tipo da frota, com domínio e collation conferidos. Outros textos devem ter limite coerente com uso, histórico e contrato.
- decimal: manter precisão atual de litros, referências e leituras. Escala 4 pode ser avaliada para alinhar ao ERP, mas só depois de concordar com o contrato atual que admite até 8 casas; não arredondar silenciosamente.
- date: data operacional que não possui horário. datetimeoffset: instantes com fuso. datetime2 em UTC é uma alternativa futura, com normalização explícita, preservação do instante e revisão das mensagens HTTP; não converter datas indistintamente para datetime.
- uniqueidentifier, varbinary e hashes: preservar formatos de identidade e autenticação. Não publicar hashes, credenciais ou tokens no catálogo de exemplo.

O arquivo [mapeamento-campos.csv](mapeamento-campos.csv) cobre as 269 colunas atuais com nome, tipo, finalidade e tratamento. O comprimento final de observações exige atenção especial: o contrato de ocorrência admite 2000 caracteres, mas os CHECKs das notas de abastecimento possuem limites próprios. Atualizar tipo, regra SQL e OpenAPI de forma coerente, sem presumir que todo campo notes possui a mesma regra.

Tipos menores são candidatos, não comandos de redução: precisam de validação dos dados e das entradas futuras. Nulabilidade, defaults, collations e CHECKs também devem ser migrados, não perdidos na renomeação.

## Campos a preservar ou reavaliar

Snapshots de operador, medidores, capacidade e perguntas são históricos: não são duplicações descartáveis só porque o cadastro atual possui valores parecidos. Datas em texto ...DatTxt podem preservar formato original e data sem hora. Indicadores ...Existe preservam diferença entre objeto ausente e conjunto vazio; não removê-los sem provar equivalência no contrato.

A descrição de material em LOCAIS_MATERIAIS pode ser candidata a centralização em MATERIAIS se ambos forem cadastro atual, nunca histórico. last_meter e last_verified_meter não são duplicatas confirmadas: a trigger aceita situações distintas, inclusive leitura atual nula com referência conferida preservada. Verificar o processo antes de consolidar.

Os campos start/end, signature, signature_source, submission_key e capture_mode dos abastecimentos são candidatos a aposentadoria futura após fechar as regras de compatibilidade. api_mode e recorder_start/recorder_end têm significado diferente. Nem os campos vazios nem sua ausência no OpenAPI bastam para retirá-los com segurança.

Recebimentos mantêm user_id/submission_id, operation_id, normalization_version e command_digest. O vínculo operation_id depende do tipo de operação e não vira uma FK única por simples renomeação. A auditoria de remoção também precisa preservar o tipo de registro.

## S3 e arquivos

Substituir a tabela legada por metadados de arquivo vinculados à ocorrência. Proposta conceitual, ainda não implementada: ArqId UUID, MovId UUID (FK da ocorrência), ArqBucket, ArqChaveObjeto, ArqMimeTipo, ArqTamanhoBytes bigint, ArqSituacao e datas de criação/confirmação. Se o bucket for único e configurado pela API, avaliar se precisa ser repetido por arquivo; não guardar segredos nem URL pré-assinada como referência permanente.

A API deve definir envio, confirmação e recuperação de falhas entre SQL e S3, autorizar leitura/escrita por usuário e empresa e manter has_photo coerente. Sem imagem no banco. Não remover a estrutura antiga antes da versão correspondente da API. Não incluir fotos de frotas nesta etapa.

## API e migração

1. Fechar nomes e a tabela de correspondências; manter o contrato HTTP atual sempre que possível. As mensagens HTTP podem continuar em JSON, composto em memória, sem recriar armazenamento JSON nas tabelas.
2. Adaptar os modelos/repositórios da API aos campos propostos, incluindo login por conta/perfil, bootstrap, quatro tipos de operação, checklist histórico, recibos e auditoria. A separação de schemas de segurança deve acompanhar os grants.
3. Preparar uma nova migração ordenada: backup verificado, mapa de chaves, conversão sem perda, atualização de FKs, índices, CHECKs, funções, triggers e permissões. Não editar scripts aplicados.
4. Simular com rollback e conferir todas as linhas antes/depois, preservando UUIDs, digests, versões e vínculo dos históricos. Não eliminar tabelas antigas enquanto a troca não estiver homologada.
5. Publicar a API adaptada de forma coordenada e testar login/bootstraps, decimais, transferência, ocorrência/S3, checklist atual e antigo, permissões, duas correções concorrentes, resposta perdida e reenvio offline.
6. Só então retirar as estruturas legadas aprovadas e o índice redundante. Não limpar nem reinstalar o aplicativo para forçar a migração. Não escrever no GMAIS nesta etapa.

A adaptação da API e a implementação do S3 continuam necessárias. Nenhuma tabela, coluna, dado de negócio ou configuração de produção foi alterada nesta revisão.
