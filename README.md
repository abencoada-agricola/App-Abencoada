# App Abençoada

Aplicativo Android para abastecimentos, transferências, ocorrências e checklists, com painel web de gestão.

**Estado de 09/12/2026:** o APP_ABENCOADA usa armazenamento relacional, com 24 tabelas e 269 colunas. O conflito de versões da auditoria dos medidores foi corrigido e testado. As seis fotos legadas foram retiradas do SQL, com cópia local preservada. A API ainda precisa ser adaptada e homologada; o armazenamento de novas imagens no S3 está definido, mas não foi implementado. Preserve filas, rascunhos e recibos dos aparelhos.

- [Instruções de adaptação da API em PDF](docs/api-v1/downloads/instrucoes-adaptacao-api.pdf)
- [Instruções editáveis em Word](docs/api-v1/downloads/instrucoes-adaptacao-api.docx)
- [Manual completo do banco e da adaptação da API](docs/api-v1/manual-banco-APP_ABENCOADA.md)
- [Adendo vigente de medidores e imagens](docs/api-v1/correcao-versoes-20261209.md)
- [Painel web](https://abencoada-agricola.github.io/App-Abencoada/)
- [Baixar APK Android](https://github.com/abencoada-agricola/App-Abencoada/releases/latest/download/abencoada.apk)
- [Documentação da API](https://gmaiserp-api.gmais-sistemas.com.br/docs)


## Ambiente oficial

| Configuração | Valor |
| --- | --- |
| Backend do site e do Android | API REST v1 |
| URL base | https://gmaiserp-api.gmais-sistemas.com.br |
| Prefixo das rotas | /api/v1 |
| Banco SQL Server definido para o aplicativo | APP_ABENCOADA |
| Servidor SQL do aplicativo, acessado pelo provedor da API | 177.234.159.74 |
| Estrutura relacional conferida em 09/12/2026 | 24 tabelas, 269 colunas, 14 FKs e 49 CHECKs |
| Destino definido para novas imagens de ocorrências | S3; bucket, metadados e fluxo da API pendentes |
| Hospedagem e conexão ao SQL Server | Administradas pelo provedor da API |
| Repositório | abencoada-agricola/App-Abencoada |

O fluxo de acesso é **Android ou site → API HTTPS → APP_ABENCOADA**. A API é responsável pela autenticação, pelas permissões e pela persistência dos dados. A configuração da conexão SQL fica com o provedor.

O ambiente adotado para as próximas versões é a API acima. Os arquivos de Supabase e do backend SQL local permanecem como histórico e suporte aos testes existentes. A configuração pública atual seleciona api-v1. As bases anteriores aguardam a conclusão da migração e a decisão de desativação do responsável.

## Padronização do banco com o GMAIS

O [padrão de construção documentado em 10/12](docs/padrao-gmais/padrao-construcao.md) orienta futuras tabelas, campos, updates e funcionalidades. O levantamento consultou somente catálogos do GMAIS: 573 tabelas e 10.572 colunas, sem registros de negócio e sem alterar nenhum banco. Consulte as [40 referências próximas ao app](docs/padrao-gmais/referencias-app.md), o [inventário estrutural](docs/padrao-gmais/inventario-estrutural.csv) e o [modelo de especificação de nova feature](docs/padrao-gmais/modelo-nova-funcionalidade.md). A revisão dos nomes do app continua como proposta não aplicada.

O [guia de padronização do APP_ABENCOADA](docs/padronizacao-banco-gmais.md) reúne o levantamento estrutural realizado em 08/12/2026, as chaves e os tipos utilizados pelo GMAIS e o mapeamento proposto para os cadastros e movimentos do aplicativo.

As 16 tabelas vazias criadas como referência foram [retiradas após revisão e autorização](docs/retirada-estrutura-gmais.md). Posteriormente, os 16 campos JSON do aplicativo foram [convertidos para armazenamento relacional](docs/api-v1/armazenamento-relacional.md), preservando os dados e as 19 tabelas originais e acrescentando cinco tabelas de detalhes necessárias. O banco atual contém 24 tabelas e 269 colunas.

Os medidores e as referências da frota agora usam [colunas normais graváveis](docs/colunas-simples-frotas.md). Os campos JSON foram removidos; não há mais projeções calculadas nem rotinas SQL dependentes de JSON. A normalização do armazenamento não importa dados do GMAIS nem conclui o mapeamento dos códigos oficiais do ERP.

**A API hospedada aguarda adaptação para essa estrutura.** A última tentativa de login relatada após a conversão respondeu HTTP 503. Em 09/12/2026, /health/live e /health/ready responderam HTTP 200; isso não comprova login, bootstrap ou gravações funcionais. O site e o APK continuam com o contrato HTTP anterior. O responsável pela API precisa revisar seus modelos, consultas, gravações e migrations usando o [dicionário do modelo relacional](docs/api-v1/armazenamento-relacional.md). Não limpar filas, rascunhos ou recibos dos aparelhos durante a transição.

## Correções de medidores e auditoria

A migração ordenada [20261209-reference-audit-monotonic.sql](sqlserver/migrations/20261209-reference-audit-monotonic.sql) foi aplicada ao APP_ABENCOADA. A regra de auditoria passou a exigir:

```sql
before_version >= 0 AND after_version > before_version
```

Uma correção pode executar várias alterações na frota e nos detalhes dbo.APPFROSIM, avançando a versão mais de uma vez. A API deve conferir a versão esperada, executar a correção e a auditoria na mesma transação e consultar a versão final depois das triggers. Não calcular after_version como before_version + 1. As triggers continuam habilitadas.

O conflito anterior foi reproduzido e os testes SQL com rollback validaram o avanço real até a versão 4, avanços de 1 e 2, rejeição de versões inválidas e UPDATE condicionado a uma versão antiga. A comparação SHA-256 das 24 tabelas confirmou a preservação dos dados. A concorrência real de duas requisições ainda precisa ser homologada na API. Consulte o [adendo vigente](docs/api-v1/correcao-versoes-20261209.md).

## Imagens das ocorrências no S3

As seis imagens que estavam no SQL foram retiradas em 09/12/2026 após cópia local, fora do repositório. Os indicadores has_photo correspondentes foram desligados; ocorrências e recibos foram preservados. A tabela private.diesel_occurrence_photos permanece vazia, ainda com a coluna legada data_url.

**Novas imagens devem ficar no S3.** A integração ainda exige configuração do bucket, nova migração para os metadados de arquivo e vínculo com a ocorrência, envio, confirmação e acesso autorizado pela API. Não gravar novas imagens em data_url nem tratar a tabela legada como se já estivesse adaptada ao S3. Guardar a identificação permanente do objeto, não uma URL temporária. Credenciais AWS ficam no servidor e fora do Git e do aplicativo. Fotos de frotas continuam fora desta etapa.

## O que falta adaptar na API

1. Atualizar modelos e consultas para as colunas tipadas e as cinco tabelas de detalhes; não recriar os 16 campos JSON excluídos.
2. Usar app_auth.users e app.members no login, preservando os hashes existentes. Ler as quatro permissões em UsuPermAbas, UsuPermTrans, UsuPermChk e UsuPermOcor; preencher os indicadores obrigatórios ...Existe nas gravações.
3. Adaptar bootstrap, abastecimentos, transferências, ocorrências, checklists, recibos e avisos. Preservar precisão decimal, UUIDs, históricos e versões de questionários.
4. Aplicar o fluxo de correção de medidores descrito acima e implementar o S3 em conjunto com o contrato dos clientes.
5. Preservar a idempotência por user_id/submission_id e os command_digest existentes. Confirmar operação e recibo na mesma transação; permitir reconciliar resposta perdida sem duplicar lançamento.
6. Homologar login e bootstrap, permissões, quatro tipos de operação, fotos no S3, concorrência e reenvio offline antes de liberar o aplicativo.

O JSON pode continuar sendo usado nas mensagens HTTP, composto em memória pela API; a retirada ocorreu no armazenamento SQL. A integração com os cadastros do GMAIS e o catálogo oficial de Frente de Trabalho continuam pendentes de mapeamento e interface autorizada. Não há integração de escrita com o GMAIS implementada nesta etapa.

Os [arquivos de estrutura de 08/12](docs/database/README.md) são snapshots históricos. Para a regra de versões e a retirada das fotos, prevalece o [adendo de 09/12](docs/api-v1/correcao-versoes-20261209.md). Não reaplicar scripts antigos sobre produção.

## Login e permissões

O contrato do aplicativo e do painel usa POST /api/v1/auth/login com o usuário e a senha da conta do aplicativo. Após a adaptação, a API deve devolver a sessão e o perfil, e GET /api/v1/bootstrap deve carregar frotas, locais, materiais, regras e modelos de checklist. Validar as duas rotas; resposta positiva dos endpoints de saúde não substitui essa homologação.

A equipe responsável pela API administra os acessos. Credenciais SQL e credenciais do aplicativo têm funções distintas. Senhas, tokens, chaves de assinatura e arquivos de conexão protegida devem permanecer fora do repositório.

## CORS

As seguintes origens foram verificadas em 26/11/2026 com preflight autorizado para login e bootstrap.

| Cliente | Origem |
| --- | --- |
| Site publicado | https://abencoada-agricola.github.io |
| Android de produção, com Capacitor | https://localhost |

O CORS usa a origem, composta de protocolo, domínio e porta, sem o caminho /App-Abencoada/. O provedor precisa permitir os métodos usados pelo contrato e os cabeçalhos Authorization e Content-Type.

O endereço local http://127.0.0.1:4173 depende de liberação própria para testar a API pelo navegador. A variante sqlEmulator usa http://localhost e depende de uma liberação diferente. O APK publicado usa https://localhost.

## Build local

Use Node.js 22 ou posterior. Para Android, configure JDK 21 e o Android SDK.

Execute os comandos na raiz do repositório.

```powershell
npm ci
$env:APP_BACKEND='api-v1'
$env:API_V1_URL='https://gmaiserp-api.gmais-sistemas.com.br'
$env:REQUIRE_HTTPS='true'
npm test
npm run build
npm run android:sync
```

O site é gerado em dist e a interface embarcada do Android em mobile-dist. A URL base é informada sem /docs e sem /api/v1. Os scripts acrescentam os caminhos de cada rota.

Para compilar localmente no caminho com acento, execute na pasta android.

```powershell
./gradlew.bat assembleDebug '-Pandroid.overridePathCheck=true'
```

As versões de distribuição são geradas pelo workflow assinado do GitHub. A numeração é definida por app-version.json e scripts/app-version.mjs. O nome exibido e o versionCode devem crescer sem usar os dígitos 1 ou 3.

## Publicação

O push na branch main executa a suíte de testes e publica o site pelo workflow pages.yml. Alterações de código do Android e dos arquivos monitorados executam android.yml, que gera o APK assinado e publica o download em Releases.

Os workflows adotam api-v1 e a URL pública por padrão. Caso existam variáveis do repositório, APP_BACKEND deve ser api-v1 e API_V1_URL deve apontar para a URL base oficial. REQUIRE_HTTPS é ativado nos builds publicados.

Uma atualização somente de documentação mantém o APK já publicado quando nenhum dos arquivos monitorados pelo workflow Android é alterado.

## Verificações anteriores à mudança do banco


A suíte automatizada completa, o teste de navegador com câmera simulada e quatro operações, a compilação assinada e quatro testes Android instrumentados também passaram. A versão de distribuição é definida pelo workflow; use o link de download no início deste documento.

### Limitação atual: Frente de Trabalho

A Frente de Trabalho deve vir do cadastro existente no GMAIS, indicado pelo usuário na tela [Local de Serviço](https://gmaisagro.gmais-sistemas.com.br/operacionais/agricola/prestacao-servicos/local-servico). A origem informada é outro banco no mesmo servidor. A API deverá consultá-la somente para leitura e fornecer códigos e descrições ao aplicativo; a seleção ficará associada ao abastecimento no APP_ABENCOADA.

O cliente atual oferece texto livre e a API pública retornou **422** para data.work_front. A consulta do catálogo na API e a seleção no aplicativo ainda precisam ser implementadas. O mapeamento do banco e da tabela/view fica com o responsável pela API. O [requisito de integração](docs/api-v1/README.md) registra a origem, o catálogo offline e a preservação das pendências.

Os testes foram feitos com registros fictícios no ambiente do aplicativo. A equivalência completa com a base anterior e a integração dos cadastros do GMAIS continuam dependendo de homologação específica.

## Preservação de registros offline

Mantenha rascunhos, registros pendentes e recibos ao atualizar o aplicativo. A troca de backend verifica a origem dos dados e pode bloquear o acesso para preservar uma fila antiga. Conclua a sincronização pelo ambiente original ou trate a pendência com o responsável antes de continuar.

## Documentação técnica

- [Revisão de tabelas e tipos de 10/12 - proposta ainda não aplicada](docs/revisao-modelo-20261210/revisao.md)
- [Mapa proposto das 269 colunas para a API](docs/revisao-modelo-20261210/mapeamento-campos.csv)

- [Instruções de adaptação da API em PDF](docs/api-v1/downloads/instrucoes-adaptacao-api.pdf)
- [Instruções editáveis em Word](docs/api-v1/downloads/instrucoes-adaptacao-api.docx)
- [Adendo de 09/12 com regra de versões e situação do S3](docs/api-v1/correcao-versoes-20261209.md)

- [Padronização do banco com o GMAIS](docs/padronizacao-banco-gmais.md)
- [Histórico da criação estrutural](docs/migracao-padrao-gmais.md)
- [Retirada das tabelas vazias](docs/retirada-estrutura-gmais.md)
- [Colunas simples das frotas](docs/colunas-simples-frotas.md)
- [Dicionário do armazenamento relacional e adaptação da API](docs/api-v1/armazenamento-relacional.md)
- [Integração API v1](docs/api-v1/README.md)
- [Histórico de mudanças](docs/changes.md)
- [Desenvolvimento e validações](docs/development.md)
