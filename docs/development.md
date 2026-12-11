# Preparar e testar o projeto

Com Node.js 22 e npm, executar na raiz:

~~~sh
npm ci
npm test
npm run build
npm run build:mobile
~~~

Publicação oficial: APP_BACKEND=api-v1 e API_V1_URL=https://gmaiserp-api.gmais-sistemas.com.br. A conexão SQL e as credenciais S3 ficam somente no servidor da API. Para testar no navegador, usar a saída de build e uma origem autorizada ou o servidor sintético dos testes, não presumir que o CORS de produção permite qualquer localhost.

Preservar filas, rascunhos e IDs ao atualizar. Não repetir migrações aplicadas; alterações físicas exigem uma nova migração ordenada e os testes correspondentes.

# Desenvolvimento atual

A publicação oficial usa API v1. As referências atuais estão no README e em docs/api-v1/funcionamento-completo-api.md. Cadastros oficiais são consultados no cliente; regras/permissões do app e checklists permanecem administrativos. As seções datadas abaixo registram etapas anteriores e não substituem o catálogo atual.

## 2026-12-10 — Tamanhos e persistência atual conferidos

Estado atual: 23 tabelas, 268 colunas, 13 FKs, 53 CHECKs, 32 índices e cinco triggers. Revisados 270 campos e aplicados 43 ajustes de capacidade; retirada somente a tabela vazia de fotos legadas (duas colunas). Dados das tabelas mantidas preservados. Materiais aceitam 70 caracteres Unicode e locais 40; nove decimais limitados passam a decimal(18,8), sem reduzir escala. Imagens ficam no S3, cuja integração ainda depende da API.

O [mapa da API](api-v1/persistencia-20261210.md) foi atualizado. Conferências no APP_ABENCOADA passaram com rollback, quatro operações, Unicode, decimais, versões e SHA-256 das 23 tabelas. Testes locais do contrato e histórico também passaram. Nenhuma alteração ou cópia de registros do GMAIS. Não houve alteração no protocolo do aplicativo; a API do provedor precisa implementar o novo mapeamento. Relatos de 24 tabelas/270 colunas abaixo são históricos.

## 2026-12-10 — Persistência padronizada aplicada

A referência atual é `docs/api-v1/persistencia-20261210.md` e o mapa aplicado de 270 colunas. `node tests/naming-storage.mjs` verifica geração determinística; `node sqlserver/naming-storage.mjs --generate` reproduz o SQL imutável a partir do baseline e mapa fixos, sem conexão SQL. O runner PowerShell 7.2+ `scripts/migrate-naming-storage.ps1` tem modos Backup, Preflight, Validate, Apply e Check; após aplicação, usar Check. Apply valida com rollback antes da transação definitiva e exige backup recente com checksum. Credenciais ficam em arquivo protegido local. Não executar o backend/instalador SQL local histórico nem migrations de instalação no banco padronizado. O código da API hospedada é mantido pelo provedor e ainda precisa de adaptação; testes SQL não homologam HTTP ou S3.

## 2026-12-10 — Referência estrutural do ERP

Novas features seguem `docs/padrao-gmais/padrao-construcao.md` e o modelo de especificação do mesmo diretório. O coletor `scripts/inspect-gmais-structure.ps1` é separado do Graphify, recebe configuração local protegida e consulta somente catálogos do GMAIS_ABENCOADA; exige autorização para a investigação de produção. Guardar o catálogo bruto em pasta temporária local, fora do Git. O repositório contém apenas inventário de nomes/chaves/contagens, estatísticas e exemplos de estrutura; não contém definições de rotinas, credenciais ou registros. Não executar procedures ou triggers para produzir o mapa.

## 2026-12-09 — Testes da auditoria de versões

`./scripts/verify-reference-audit.ps1 -SettingsPath <configuracao-local> -Mode Validate` executa a nova migração e a fixture SQL com rollback, comparando SHA-256 das 24 tabelas. `Apply` valida e aplica somente a migração em transação separada; `Reproduce` demonstra a falha no esquema anterior. Não rodar testes concorrentes no mesmo banco; preservar o arquivo de credencial protegido e não versionar dados. O teste valida UPDATE com versão antiga, mas a concorrência real de duas requisições deve ser homologada na API do provedor.

## 2026-12-08 — Reprodução do manual do banco

O manual em `docs/api-v1/guia-adaptacao-api-20261211.md` usa os snapshots de metadados em `docs/database`. `scripts/export-database-documentation.ps1` recebe uma SqlConnection já aberta e exporta somente catálogo; no GMAIS exige `-ReferenceOnly`. Não persistir credenciais ou registros.

O manual editável é atualizado por scripts/update-api-manual.py usando Python gerenciado com python-docx. O script incorpora o guia e o capítulo funcional, preserva o dicionário revisado e confere sua correspondência com o mapa atual. Para mudança de schema, revisar primeiro o dicionário. scripts/export-manual-word.ps1 renderiza com uma instância oculta do Word; scripts/qa-database-manual.py confere as colunas e rasteriza o PDF interno para revisão. Artefatos de QA ficam em output/, fora do Git. Nenhum desses passos acessa o banco. A pasta output/ é ignorada pelo Git e pelo Graphify; contém somente artefatos e cópias locais, nunca material para publicação.

## 2026-12-08 — Migração estrutural GMAIS

O [procedimento histórico da migração estrutural](migracao-padrao-gmais.md) descreve a criação das tabelas dbo de referência, posteriormente [retiradas por autorização](retirada-estrutura-gmais.md). O runner original agora bloqueia recriação quando encontra a propriedade `Abencoada.Gmais.Retired`. Execute `node tests/gmais-schema.mjs` para conferir o contrato histórico e essa proteção. Alterações posteriores usam novas migrações ordenadas.

O [modelo relacional aplicado](api-v1/armazenamento-relacional.md) substituiu os 16 campos JSON por colunas graváveis e cinco tabelas de detalhes. As oito colunas de frota deixaram de ser calculadas. Estado atual: 24 tabelas, 269 colunas; API hospedada aguardando adaptação e login verificado com HTTP 503. Não executar o backend SQL local antigo ou suas migrations de instalação sobre esse modelo.

`node tests/relational-storage.mjs` confere a migração determinística e as proteções. `node sqlserver/relational-storage.mjs --dictionary` confere o SQL imutável e atualiza o dicionário técnico sem acessar dados. A aplicação usou backup SQL COPY_ONLY/CHECKSUM validado, simulações com rollback, comparação campo a campo dos dados convertidos e hashes das demais colunas. A migração adicional de referência mantém versões ao alterar os detalhes dos medidores simulados. Testes do contrato HTTP com dados sintéticos não comprovam que a API hospedada foi adaptada.

## 2026-11-27 — Validação física e leitura do histórico

O cliente API v1 complementa o catálogo inicial com operações aceitas de abastecimento para obter leituras anteriores por medidor. O cache de detalhes é limitado à conta autenticada; falhas de atualização retêm leituras da mesma conta, perfil e conexão, com aviso na tela. Operadores continuam sujeitos ao histórico visível permitido pela API. Não substituir essas leituras por metadados GMAIS.

A captura de ocorrência usa getUserMedia, com encerramento das faixas de vídeo ao capturar, cancelar ou ocultar a tela. No Nothing Phone (1), Android 17, a câmera externa Nothing falhou ao configurar a prévia; a captura interna e o envio de foto de 960 × 1280 foram confirmados. Em navegador isolado, node tests/api-v1-browser.mjs usa câmera simulada para validar captura e cancelamento junto aos quatro fluxos de operação.

A API real aceita login e operações, mas rejeita data.work_front com 422. O tratamento em português informa como manter o registro salvo ou corrigir o campo; não descartar o valor automaticamente para forçar envio. A variante sqlEmulator usa origem http://localhost e não representa o CORS HTTPS de produção. Testes físicos devem preservar o app operacional e usar pacote separado com a configuração HTTPS para validar alterações antes do APK assinado.

## Situação atual — 26/11/2026

A API oficial é https://gmaiserp-api.gmais-sistemas.com.br, no modo api-v1. O banco definido é APP_ABENCOADA e a conexão SQL é responsabilidade do provedor. O site e o APK oficial 2.0.79 tiveram autenticação e consultas verificadas. As origens do site e https://localhost responderam com CORS autorizado. Consulte o README da raiz para a configuração atual. Os relatos de preparação e bloqueios abaixo registram estados anteriores.
## 2026-11-26 — URL pública da API para teste

Site e Android usam por padrão o cliente api-v1 com https://gmaiserp-api.gmais-sistemas.com.br. Variáveis explícitas continuam selecionando o backend para builds existentes. Os workflows têm o mesmo padrão, com possibilidade de substituição pelas variáveis do repositório.

A API publicada respondeu ao OpenAPI, mas o login de teste recebeu 401. Os preflights de https://abencoada-agricola.github.io, https://localhost e http://127.0.0.1:4173 receberam 403. A homologação autenticada depende de conta da API e de liberação CORS no provedor. O contrato publicado não lista /health/live, /health/ready nem work_front no abastecimento. A validação local com servidor sintético não comprova integração real.
# Development workflow

## Migração de Frente de Trabalho — 26/11/2026

Antes de disponibilizar a API SQL com este campo, aplique `node sqlserver/migrate-work-front.mjs` usando a conexão protegida configurada. A migração em `sqlserver/migrations/20261126-work-front.sql` é aditiva e idempotente; `install.mjs` também a executa. Valide com `node sqlserver/test.mjs` (transação revertida). Sem login válido, mantenha a aplicação remota pendente; não publique o novo manifesto/API contra uma base sem a coluna.

`node tests/work-front.mjs` verifica o domínio SQL sem credenciais e a cadeia PostgreSQL em memória. `node tests/api-v1-browser.mjs` verifica a captura offline, fechamento/reabertura e detalhes do painel com servidor sintético. A extensão `data.work_front` está em `docs/api-v1/contrato-cliente-atual.openapi.json` e depende de suporte no servidor externo; o contrato original foi preservado.

## API v1 do Luiz — 24/11/2026

Consulte [o guia de integração](api-v1/README.md). O modo `APP_BACKEND=api-v1` exige `API_V1_URL` e usa o cliente REST; o padrão dos workflows é `api-v1` com a URL pública recebida em 26/11/2026. As variáveis do GitHub selecionam o modo sem incorporar credenciais ao site/APK. A URL real e o código do Luiz ainda estão pendentes, portanto este modo está preparado e testado localmente, sem ativação em produção.

`node tests/api-v1.mjs` integra a suíte padrão. `node tests/api-v1-browser.mjs` executa testes de UI com um servidor sintético e Chrome isolado; requer Playwright e gera builds locais de teste. Para testes Android instrumentados, use JDK 21 e `-PtestBuildType=sqlEmulator`, conforme o guia. Não instalar builds de teste como atualização operacional nem apagar filas para permitir a troca de backend.

## Trabalho em dois computadores

O repositório central é https://github.com/abencoada-agricola/abencoada. Em outra máquina, clone e selecione a branch de trabalho. Antes de trocar de computador, faça `git add`, `git commit` e `git push`; no destino, use `git pull --ff-only` antes de editar. Use uma branch por tarefa e pull request para integrar à main. O Git não sincroniza bancos, dependências ou credenciais. Configure ferramentas e `.env` em cada máquina. Não versione exportações de dados.

## Decisão de implantação — 06/11/2026

O responsável pelo GMAIS criará um banco próprio do aplicativo ao lado do banco existente do GMAIS. Esse destino SQL Server substitui o Supabase sem misturar tabelas com o GMAIS. Os registros atuais são testes e não devem ser migrados: instalar somente a estrutura, com equivalência de tabelas, colunas, relações, índices e regras. Tipos, autenticação e funções exigem adaptação entre PostgreSQL e SQL Server. Não apagar a base local atual nem executar importação nesta preparação. A consulta ao GMAIS depende de interface autorizada pelo responsável. O APK publicado continua no Supabase até configurar e validar a nova API.

Graphify maps the maintained JavaScript, Java and SQL source. Git records each code change; `docs/changes.md` records the reason and validation of material behavior changes.

## Setup

Requires Node.js and Python 3.10 or newer. From this repository:

```sh
node scripts/project-graph.mjs setup
node scripts/project-graph.mjs update
```

Setup installs `graphifyy[sql]` at the version in `tools/graphify-requirements.txt`, inside a separate environment under `~/.local/share/abastece/graphify-venv`. It installs a local post-commit hook. Existing unrelated hooks are preserved; setup reports if chaining is needed. Clones need their own setup. No cloud account or API key is needed.

The project-scoped skill is in `.codex/skills/graphify/`. Repository instructions use the Node wrapper so a global `graphify` executable is unnecessary. `GRAPHIFY_BIN` can select another installation, as the CI workflow does. `GRAPHIFY_SETUP_PYTHON` can select the Python interpreter when creating the environment.

## Before changing source

```sh
node scripts/project-graph.mjs query "offline queue synchronization"
node scripts/project-graph.mjs query "checklistEnabled"
node scripts/project-graph.mjs explain "diesel_operation_submit"
node scripts/project-graph.mjs affected "mobile/app.js"
```

Use the returned source files and line numbers to inspect the code. Narrow ambiguous queries by file or symbol. The graph identifies candidates and relationships; it does not establish that a proposed change is correct.

## After a change

1. Run the checks required by the change.
2. Update `docs/changes.md` for material behavior, schema or workflow changes.
3. Run `node scripts/project-graph.mjs update` and inspect the affected flow.
4. Commit the change. The local hook refreshes the graph and records the commit in `graphify-out/BUILD.json`.

If a hook update fails, the commit is retained and a warning is printed. Inspect `.git/graphify-update.log` and rerun the update. The hook only runs for this clone. To remove it, remove the marked `.git/hooks/post-commit` file; do not delete an unrelated hook.

Useful commands:

```sh
node scripts/project-graph.mjs status
node scripts/project-graph.mjs health
node scripts/project-graph.mjs rebuild
```

`rebuild` performs a fresh code-only extraction and local clustering without model labeling. It keeps the library's shrink guard; review unexpected reductions before forcing a rebuild through the underlying tool.

## Outputs and history

Generated outputs are ignored by Git:

- `graphify-out/graph.html`: interactive source map.
- `graphify-out/graph.json`: queryable graph.
- `graphify-out/GRAPH_REPORT.md`: architecture summary.
- `graphify-out/BUILD.json`: tool version, source commit, time and counts.
- `graphify-out/HEALTH.txt`: graph diagnostics.

GitHub Actions **Project architecture map** rebuilds from main after relevant source changes. Download the `project-architecture` artifact from the workflow run. Artifacts are retained for 14 days; Git history and the pinned setup allow older revisions to be analyzed again. The graph is not included in the site or Android package.

## Scope and limitations

`.graphifyignore` excludes generated bundles, dependencies, secrets, catalog data, media and documentation. Documentation stays readable and versioned separately. Analysis uses local parsers; no live Supabase/GMAIS database is queried and no model backend is configured. Structural extraction uses zero LLM/API tokens; development and review have their own costs.

The baseline parser reports partial/no-symbol extraction for some Android Gradle files. SQL scripts containing only data or permission changes may produce no symbols. Historical definitions across SQL migrations are all visible; the graph does not decide which definition is currently deployed. Browser event handlers, dynamic RPC dispatch and cross-language calls may be incomplete or inferred.

The health report also identifies self-loops and same-endpoint relationships that can be collapsed during traversal/clustering. Check the source and relevant tests when an exact relationship matters. These limitations do not indicate an application test failure.

Do not index credentials, operational exports or GMAIS captures. Keep all future GMAIS investigation read-only unless the user explicitly changes that requirement.

## Backend local SQL Server

Consulte sqlserver/README.md. Compile com SQL_API_URL para selecionar a API local; sem essa variável, o Supabase continua sendo o padrão. O banco local é app_abencoada. Execute node sqlserver/test.mjs para integração real, powershell -File sqlserver/build-local.ps1 para builds e node sqlserver/server.mjs para iniciar em 127.0.0.1:4780. Não publique sqlserver/local-credentials.txt nem backups. Migração dos dados atuais depende de backup, simulação e revisão das contagens e precisão.

A cópia atual do Supabase foi importada em 05/11/2026: 15 tabelas, 76 linhas e três identidades. Consulte sqlserver/exports/migration-result.json para o resultado da fotografia importada. Execute node sqlserver/verify-migration.mjs para conferir cada valor contra a exportação e node sqlserver/parity-test.mjs para comparar os cenários com as funções PL/pgSQL exportadas. Esses arquivos de exportação são reservados e não devem ser commitados. Reexecute testes após mudanças; a cópia não se sincroniza automaticamente com o Supabase.

## Perfil SQL remoto (06/11/2026)

A configuração ativa usa 177.234.159.74 / APP_ABENCOADA. Consulte sqlserver/connection-settings.mjs e sqlserver/README.md. A credencial SQL é um PSCredential protegido por DPAPI, em arquivo ignorado pelo Git. Nenhuma senha deve ser embutida no front-end. Para manutenção da instância original use SQL_PROFILE=local explicitamente; por padrão, os testes SQL usam o perfil ativo. O instalador remoto fica restrito ao banco configurado e não consulta master. Execute node sqlserver/connection-settings.test.mjs ao modificar os perfis.

## Publicação exclusiva SQL Server

No modo sqlserver, os workflows exigem vars.SQL_API_URL; no modo api-v1, exigem vars.API_V1_URL. Ambos validam HTTPS. Sem a API hospedada, a publicação para com mensagem clara e não usa Supabase como fallback. Builds SQL usam web/sqlserver-backend.js, sem o SDK Supabase. Para desenvolvimento local, use SQL_API_URL=http://127.0.0.1:4780. O empacotador anterior da API foi retirado porque dependia de tabelas substituídas. A adaptação atual usa docs/api-v1/funcionamento-completo-api.md e deve ser implementada pelo provedor. Não publicar endereço local/emulador como produção.

## 2026-12-10 — Padrão unificado de desenvolvimento

Adotado o [guia de desenvolvimento](padrao-desenvolvimento.md), com GMAIS como referência principal, [glossário](glossario.md), fluxo de especificação, revisão de impactos e critérios de aceite. Práticas úteis de Ponytail e domain-modeling foram adaptadas em documentação própria; nenhum plugin, hook ou serviço externo foi instalado. Não houve consulta ou alteração de banco nesta etapa documental.

## 2026-12-10 — Revisão para trabalho conjunto com o GMAIS

Definida origem oficial dos cadastros no GMAIS e papel complementar do APP_ABENCOADA. A matriz de 23 tabelas identifica referências sincronizadas, complementos, segurança, operação e estruturas condicionais; USUARIOS_REMOVIDOS passa a candidata à retirada após transição. Manual Word atualizado, preservando o dicionário de 268 campos. Conferência somente leitura no APP; nenhuma conexão, importação ou alteração no GMAIS, nenhuma alteração física ou exclusão no APP e nenhuma mudança funcional no cliente/API. Integração e adequação de consumidores permanecem pendentes.

## 2026-12-11 — Retirada de usuários removidos

Retirada apenas a tabela vazia private.USUARIOS_REMOVIDOS, com nova migração ordenada, backup COPY_ONLY/CHECKSUM e VERIFYONLY aprovado. Simulação e conferência das quatro operações com rollback; SHA-256 das 22 tabelas mantidas preservado. Contas, perfis ativos, sessões, credenciais, históricos e permissões não foram removidos. Painel API v1 deixa de consultar perfis removidos, esconde remover/restaurar e bloqueia essas ações antes de emitir HTTP. O provedor precisa adaptar as rotas e consultas da API hospedada. Sem acesso ao GMAIS. Mapa atual: 22 tabelas e 250 colunas. A diretriz de simplificação exige demonstrar inutilidade e preservar dados e consumidores antes de futuras retiradas.
