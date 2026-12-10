> **Modelo conjunto dos bancos:** GMAIS é a origem dos cadastros oficiais; o APP_ABENCOADA é complementar. Consulte a [revisão de responsabilidades e simplificações](../api-v1/modelo-conjunto-gmais-20261210.md). Integração ainda não implementada. Nesta revisão não houve acesso ou importação do GMAIS, alteração física de tabelas nem exclusão de dados.

> Estado atual conferido: **23 tabelas, 268 colunas, 13 FKs, 53 CHECKs, 32 índices e cinco triggers**. Aplicadas as revisões de tamanhos e retirada da tabela vazia de fotos. Consulte [persistência atual](../api-v1/persistencia-20261210.md). Os números anteriores abaixo registram etapas históricas.

> **Atualização após a aplicação de 10/12/2026:** o APP_ABENCOADA já usa a [persistência padronizada atual](../api-v1/persistencia-20261210.md), com 24 tabelas e 270 colunas. Os relatos anteriores de nomes e propostas neste arquivo permanecem históricos. O padrão estrutural do ERP continua como referência, sem acesso ou cópia de dados na execução da migração.

# Padrão de construção do banco do aplicativo com referência no GMAIS

Referência estrutural conferida em 10/12/2026. Este documento passa a orientar o desenho de novas tabelas, campos, atualizações e funcionalidades do APP_ABENCOADA. Ele não é uma migração aplicada nem uma autorização para alterar o ERP.

O objetivo é usar o mesmo raciocínio de organização do GMAIS: entidade identificável, prefixo consistente, chave com escopo correto, separação de cadastro e movimento, detalhes ligados ao cabeçalho e campos com tipo e finalidade definidos. Nomes, tipos e regras devem ficar claros para quem mantém a API e relaciona o aplicativo ao ERP.

## O que foi analisado e o que não foi feito

Foram consultados exclusivamente catálogos `sys.*` do GMAIS_ABENCOADA: todas as tabelas, colunas, tipos, nulabilidade, chaves, índices, defaults, restrições, metadados de módulos e dependências declaradas. A credencial tinha permissão VIEW DEFINITION. Nenhuma linha de cadastro ou movimento foi consultada, exportada ou copiada ao APP_ABENCOADA. Nenhum comando de alteração ou rotina do ERP foi executado. Nenhum banco foi alterado nesta análise.

A definição das rotinas não foi incluída nos documentos. As consultas de catálogo podem aparecer na auditoria do servidor. O coletor separado `scripts/inspect-gmais-structure.ps1` permite reproduzir a leitura; ele não faz parte da geração do Graphify e não envia informações a serviços externos.

O catálogo não informa quem escreveu cada tabela nem comprova como uma tela a utiliza. Portanto, a documentação trata do padrão observado no banco de referência, sem atribuir autoria individual ou afirmar que toda tabela representa uma regra confirmada do negócio.

## Cobertura e evidências

| Item observado | Quantidade |
| --- | ---: |
| Tabelas | 573 |
| Colunas | 10.572 |
| Chaves primárias | 573 |
| PKs compostas | 385 |
| PKs cujo primeiro componente é Empcod ou EmpCod | 306 |
| PKs com o componente FilCod | 257 |
| Chaves estrangeiras declaradas | 17 |
| Índices, incluindo PKs e restrições únicas | 1.495 |
| CHECKs | 1 |
| Defaults | 75 |
| Colunas IDENTITY | 21 |
| Procedures | 71 |
| Triggers | 324 |

As 573 tabelas observadas estão em `dbo`. Há 538 nomes de tabela inteiramente em maiúsculas e 444 com seis caracteres. Isso mostra uma convenção predominante de nomes curtos, mas não uma obrigação universal: `ABASTECIMENTO` e `ABAAPLIC` também existem. O [inventário estrutural](inventario-estrutural.csv) cobre todas as tabelas; o [caderno de referências](referencias-app.md) aprofunda 40 próximas às necessidades do aplicativo. A cobertura estrutural integral não equivale a conhecimento integral das regras do ERP.

## Separar padrão observado de decisão do aplicativo

| Tema | Observado no GMAIS | Diretriz para o APP_ABENCOADA |
| --- | --- | --- |
| Nomes | Predominam nomes curtos em maiúsculas e campos com prefixo | Adotar a lógica e registrar a equivalência; preferir nome compreensível quando uma abreviação nova prejudicar a manutenção |
| Chaves | Código de cadastro e escopo; muitas PKs compostas | Definir empresa, filial e identidade antes de criar a PK ou o vínculo externo |
| Sequências | Campos Cod e Seq; IDENTITY é minoritário | Não presumir que todo código do ERP é gerado por IDENTITY |
| Tipos | Predominam smallint, char, datetime, int e money | Usar o tipo correto para unidade e contrato; não copiar limitações legadas sem necessidade |
| Situação | Muitos indicadores smallint e alguns char | bit apenas para verdadeiro/falso confirmado; estados com vários valores precisam de domínio próprio |
| Auditoria | DatCad, UsuCad, DatAlt e UsuAlt aparecem com frequência | Adotar criação/alteração e autoria com significado explícito, mantendo os UUIDs de usuários do app |
| Relacionamentos | Muitos vínculos lógicos e poucas FKs declaradas | Documentar a origem e, nas novas estruturas próprias do app, declarar FKs e CHECKs quando apropriado |
| Automação | Triggers e procedimentos com dependências | Não copiar rotinas ou efeitos de estoque/replicação para reproduzir o padrão visual |
| Schemas | dbo no ERP | Preservar a separação de acesso app, app_auth e private quando necessária à segurança do aplicativo |

## Nomes de tabelas e campos

Antes de criar uma entidade, escolher o seu nome, finalidade e prefixo. Os campos do atributo próprio usam esse prefixo, permitindo reconhecer a entidade sem depender da tela. Usar o mesmo atributo de chave nos vínculos, preservando tipo, domínio e escopo.

Exemplos observados:

| Entidade | Tabela | Exemplos de atributos próprios | Chaves e referências observadas |
| --- | --- | --- | --- |
| Frota | FROTAS | FroCod, FroDatCad, FroUsuCad, FroOdo, FroSta | Empcod, ModCod, LcbCod |
| Modelo | MODELO | ModCod, ModDes, ModDis, ModOdoAdi | ModCod é PK global nessa tabela |
| Material | MATERI | MatCod, MatDes, MatSta | UniCod, FamCod |
| Local de estoque | LOCEST | LocCod, LocDes, LocSta | Empcod e FilCod fazem parte da PK |
| Histórico de leitura | FROODO | TofDat, TofSeq, TofOdoIni, TofOdoFin | EmpCod e FroCod compõem FK formal |
| Abastecimento | ABASTECIMENTO | AbaSeq, AbaQtd, AbaLeiInicial, AbaLeiFinal | AbaFrota é int; a relação comercial deve ser confirmada |
| Abastecimento de aplicativo | ABAAPLIC | AbtSeq, AbtKm, AbtLitCom, AbtDatCad | EmpCod e FilCod compõem a PK |
| Transferência entre locais | TRALOC | TrlSeq, TrlIte, TrlQtd, TrlDat | MatCod; campos de local/filial de origem e destino |

Há abreviações recorrentes: `Cod` para código, `Des` para descrição, `Seq` para sequência, `Dat` para data, `Qtd` para quantidade e `Sta` para situação. Sua ocorrência não define sozinha o domínio comercial. `Sta` não deve ser traduzido automaticamente para ativo/inativo.

`DatCad` aparece como sufixo em 360 campos de 355 tabelas; `UsuCad`, em 350 tabelas. `DatAlt` e `UsuAlt` aparecem em 120 tabelas cada. Esses números contam o sufixo exato; há variantes com números para detalhes, como `DatCad2`.

Não inventar uma abreviação diferente para o mesmo conceito dentro do app. Registrar em um glossário o significado de cada novo prefixo, unidade e domínio. Preservar a nomenclatura real do ERP na coluna de correspondência, inclusive quando o nome escolhido no aplicativo for mais explícito.

Repetir `EmpCod`, `FilCod`, `FroCod` ou `MatCod` em tabelas relacionadas é parte do padrão, não uma duplicação a eliminar. Alguns desses vínculos são lógicos, sem FK formal. Para dois papéis da mesma entidade, qualificar o nome: `TrlLocCodO` e `TrlLocCodD` distinguem origem e destino. Nomes com papel distinto não devem ser forçados a um único nome de FK.

## Identidade e escopo da informação

A chave deve identificar o registro no seu escopo real. A estrutura observada oferece exemplos concretos:

| Tabela | PK observada | Lição para o app |
| --- | --- | --- |
| EMPRES | Empcod | Identificar empresa explicitamente |
| FILIAL | Empcod, FilCod | Filial depende de empresa |
| FROTAS | Empcod, FroCod | FroCod não é um código global entre empresas |
| MODELO | ModCod | Nem todo cadastro depende de empresa/filial |
| MATERI | MatCod | Verificar a chave real antes de acrescentar escopo |
| LOCEST | Empcod, FilCod, LocCod | Local deve ser resolvido no escopo da filial |
| FROODO | EmpCod, FroCod, TofDat, TofSeq | Histórico permite vários eventos com contexto temporal e sequência |
| DOCSAI | Empcod, FilCod, SaiDoc, SaiSta | Documento possui identidade além do número |
| DOCSIT | Empcod, FilCod, SaiDoc, SaiSta, SaiSeq | Item herda o cabeçalho e acrescenta sequência |
| TRALOC | Empcod, FilCod, TrlSeq, TrlIte | Sequência e item são relativos ao movimento e ao escopo |
| LOCSER | LseCod | Estrutura candidata de local de serviço tem identidade própria |
| LOCSERP | LseCod, LsePer | Período é detalhe, não um novo local isolado |

Para a frota do app, a solicitação de chave interna int pode ser atendida sem transformar o código do ERP em identidade global. Se houver `FroId` interno, manter um vínculo único com a origem/empresa/FroCod e preservar os códigos já usados no HTTP e offline. Caso se escolha a chave de negócio composta, adaptar todas as FKs e mensagens conscientemente. A escolha final precisa constar na migração e no contrato, não ser deduzida de um CAST.

Manter os UUIDs já usados para usuários, operações e comandos offline. O novo padrão não autoriza renumerar históricos nem recalcular digests ou recibos. A API precisa resolver os códigos de origem no escopo da conta autenticada e impedir acesso a outras empresas.

## Cadastro, movimento, detalhe e histórico

Separar os seguintes papéis no desenho de cada funcionalidade:

- Cadastro: identidade e características atuais, como FROTAS, MODELO, MATERI e UNIDAD.
- Movimento: fato ocorrido, com data, quantidade, origem/destino e responsável, como a estrutura de ABASTECIMENTO ou TRALOC.
- Cabeçalho e itens: contexto compartilhado no cabeçalho e itens com sequência, como DOCSAI/DOCSIT.
- Associação: vínculo entre entidades, como usuário/local em LOCUSER, com escopo definido.
- Histórico: eventos e vigência sem sobrescrever o passado, como FROODO e FROLOC.
- Parâmetro: configuração por entidade/modelo, como MODELO e MODPRE, separada da execução do evento.
- Saldo/resumo: agregações por escopo e período, como SALMAT, MATLOC e MATDIA, dependentes do processo oficial.

Não copiar tabelas de saldo para o app apenas para ter nomes iguais. Não recalcular estoque nem executar StpSalMat para preencher uma nova estrutura. Não criar várias cópias independentes do mesmo cadastro como fonte oficial. Os snapshots históricos de nome, pergunta, medidor e capacidade têm finalidade distinta de duplicar um cadastro atual.

## Tipos e comprimentos

O banco observado possui 3.117 campos smallint, 2.577 char, 1.334 datetime, 1.331 int, 1.096 money e 447 smallmoney. Há apenas 7 campos bit. Portanto, o padrão real não é converter tudo para int ou tratar todo indicador como booleano.

Referências próximas ao aplicativo:

- `FROTAS.FroCod` é int; `MODELO.ModCod` é smallint; `UNIDAD.UniCod` é char(2).
- `ABASTECIMENTO.AbaSeq` é decimal(10,0): ausência de fração não implica que o tipo físico seja int.
- `ABASTECIMENTO.AbaQtd`, `AbaLeiInicial` e `AbaLeiFinal` são decimal(11,4).
- `AbaHorimetro`, `AbaKilometro`, `FROTAS.FroOdo` e `TRALOC.TrlQtd` são money, mesmo quando não representam dinheiro.
- `ABASTECIMENTO.AbaHor` é char(8), enquanto AbaDat e AbaDatCad são datetime. Isso é estrutura legada, não uma recomendação automática para separar horário em texto no app.

No APP_ABENCOADA, usar int para códigos/contagens adequados à faixa, decimal para leituras e quantidades fracionadas e bit para ativo/inativo genuíno. Os limites de nome da frota em 50 caracteres e tipo em 15 são requisitos do app e não foram observados como colunas name/type do ERP. `FroNome` e `FroTipo` são extensões propostas; não afirmar que já existem com esses nomes em FROTAS.

Manter textos com tamanho definido e validar os dados existentes e entradas futuras antes de reduzir. `char` no ERP exige atenção a preenchimento com espaços; usar texto variável no app quando apropriado e preservar identificadores no contrato. Código textual com zeros à esquerda ou letras não deve virar número por conveniência.

O contrato atual do app permite até oito casas decimais. A escala 4 do ERP é uma referência de compatibilidade, não autorização para arredondar silenciosamente. Documentar conversão, unidade, faixa e precisão em cada correspondência.

Datas devem distinguir data operacional, captura, recebimento, cadastro, alteração e vigência. O uso predominante de datetime no ERP não justifica remover o fuso dos datetimeoffset existentes do app. Uma mudança para datetime2 em UTC exige normalização explícita, testes de ida/volta e atualização da API.

## Chaves estrangeiras e regras

Foram encontradas 17 FKs declaradas para 573 tabelas. Isso não significa que as demais não tenham relacionamento: há vínculos reconhecíveis por chaves e atributos, mas que precisam de confirmação funcional. A documentação deve rotular separadamente:

- FK declarada: comprovada em sys.foreign_keys e sys.foreign_key_columns.
- Vínculo lógico candidato: sugerido por escopo, nomes e tipos; ainda não é garantia física ou comercial.
- Correspondência confirmada: validada pelo responsável pelo processo e registrada no contrato da integração.

Exemplo declarado: FROODO(EmpCod,FroCod) referencia FROTAS(Empcod,FroCod). Em contraste, as chaves comuns de DOCSAI e DOCSIT mostram o padrão de cabeçalho/item, mas essa ligação não consta como FK declarada entre essas duas tabelas no catálogo.

Nas novas estruturas próprias do app, definir PK, FKs, UNIQUE e CHECKs para os invariantes que o SQL pode garantir. Não reproduzir a baixa quantidade de FKs/CHECKs do legado como objetivo. Modelar exclusão e restauração com histórico; não definir cascatas destrutivas por padrão.

## Índices e regras automáticas

Registrar quais consultas justificam cada índice e a ordem de suas colunas. Chaves de escopo seguidas de data ou sequência são referências úteis, mas um índice não deve ser copiado sem a consulta do app que o utiliza. Conferir duplicidade de índices após renomeações.

Os metadados revelaram 324 triggers e dependências declaradas entre bancos. O texto dos 324 módulos de trigger contém o termo REPLIC; isso é um sinal estrutural, não uma prova de todos os efeitos em execução. Não copiar nem executar essas rotinas para aproximar o app do ERP. Regras de versão, transação, auditoria e idempotência do app precisam permanecer explícitas e testadas.

O banco de referência usa collation Latin1_General_CI_AI e compatibilidade 100. Isso não é uma instrução para alterar collation, compatibilidade, recuperação ou segurança do APP_ABENCOADA. Identificadores e hashes podem depender da comparação binária atual; comparar nomes não equivale a comparar tokens.

## Arquivos e imagens

ABAAPLIC contém referências textuais como AbtUrlHod, AbtUrlPla e AbtUrlBomb em varchar(1000). Esses campos demonstram uma opção por referência a arquivo em parte do modelo, mas não provam que o provedor utiliza S3 ou que uma URL seja permanente ou pública.

A diretriz atual do app é manter imagens no S3, sem imagem/base64 no SQL e sem criar tabela de fotos ou metadados SQL nesta etapa. A API deverá definir vínculo com a ocorrência e autorização de acesso ao objeto; não salvar URL pré-assinada como identidade permanente. Bucket, chave e tratamento de falhas dependem do projeto da API. Esta diretriz não comprova implementação do S3. Não incluir fotos de frotas nesta etapa.

## Aplicação ao mapa proposto do APP_ABENCOADA

O mapa de 10/12 com as 269 colunas é uma proposta ainda não aplicada. Antes de migrar, suas sugestões devem ser reconciliadas com este padrão e o caderno de referências. Em particular:

1. Não confundir a eventual chave interna FroId com a chave externa Empcod/FroCod.
2. Comparar as tabelas propostas de abastecimento com ABASTECIMENTO e ABAAPLIC, sem afirmar que uma delas é o destino oficial da integração.
3. Usar os atributos reais do ERP na coluna de correspondência; nomes novos e mais longos no app não devem ocultar unidade, papel ou escopo.
4. Não usar smallint de situação como bit sem dicionário de valores.
5. Preservar permissões, credenciais de dispositivos, recibos, auditoria e snapshots que sustentam o funcionamento completo do app.
6. Não adotar a estrutura ampla do ERP para funções que o app não terá. Reutilizar raciocínio e referências, não copiar centenas de tabelas vazias.

Nenhuma renomeação ou conversão da proposta de 10/12 foi aplicada por este levantamento.

## Roteiro obrigatório para novas funcionalidades

Antes da implementação, preencher o [modelo de especificação](modelo-nova-funcionalidade.md) e revisar:

1. Finalidade da função e separação de cadastro, movimento, detalhe, histórico e parâmetro.
2. Tabelas de referência do ERP e evidências estruturais, com data e grau de confirmação.
3. Nome e prefixo da entidade; dicionário de campos, unidade, domínio e significado de NULL/zero.
4. PK, escopo empresa/filial e correspondências externas; papéis das FKs e sua integridade.
5. Tipos, tamanhos, precisão, fuso, defaults, UNIQUE, CHECKs e índices justificados por consultas.
6. Autoria, datas do evento/cadastro/alteração e trilhas de remoção/restauração necessárias.
7. Mapeamento entre campos SQL e contrato HTTP, preservando os códigos e os comandos offline existentes.
8. Regras de transação, versão, idempotência, arquivo/S3 e isolamento por conta/empresa.
9. Nova migração ordenada, backup verificável, simulação com rollback e conferência de preservação.
10. Testes dos fluxos do app e da API, incluindo reenvio, falha parcial, concorrência e histórico.

Alterar ou copiar dados do GMAIS exige uma autorização e uma interface próprias, fora deste padrão de modelagem. A existência desta documentação não autoriza futuras consultas a dados de produção nem alterações no ERP.
