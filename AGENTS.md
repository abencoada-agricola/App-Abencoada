## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

## Abençoada development workflow

- Run Graphify through `node scripts/project-graph.mjs <command>` from this repository. This wrapper uses the isolated, pinned installation; replace bare `graphify` commands above with this wrapper. Start with `query`, then inspect the source locations it returns. If a query has no result, refine it or inspect the relevant source; do not treat missing edges as proof that no dependency exists.
- Run `node scripts/project-graph.mjs update` after source changes. A local post-commit hook also updates the map. Generated `graphify-out/` files stay local; GitHub Actions publishes downloadable snapshots with their source commit and health report.
- The agreed mode is deterministic code/SQL analysis only. Use `--code-only` and `--no-label` for a full build. Do not add cloud services, model calls, live database introspection or credentials to map generation.
- Record material behavior/schema changes and their validation in `docs/changes.md`. Keep `docs/development.md` accurate when the workflow changes. Git commits remain the complete source-change history.
- The map includes historical SQL migrations, not the current state of a running database. Verify migration order and tests before drawing conclusions about deployed behavior. Inspect `graphify-out/HEALTH.txt` for extraction limitations.
- Preserve offline drafts and pending records. Never clear device/browser data to resolve a synchronization problem.
- Do not write to GMAIS or publish/alter its data. Integration remains future work until an authorized interface is available.
- Do not edit an applied migration to change production behavior; add a new ordered migration and the relevant tests.
- Run checks appropriate to the change. Graph updates do not replace application tests or manual UI verification.

## App version numbering

- User preference: app versions must never contain the digits **1** or **3**, anywhere in the displayed version or Android versionCode. Skip all such numbers; do not merely skip the substring 13. This applies to future versions, not historical releases or dependency/tool versions.
- Use `app-version.json` and `node scripts/app-version.mjs <workflow-run-number>` for release numbering. Keep the APK version, login footer and release tag consistent, and preserve strictly increasing Android version codes. The login version label stays very small near the bottom edge.

## Padrão estrutural para o banco do aplicativo

- Antes de criar ou alterar tabelas/campos para uma feature, ler `docs/padrao-gmais/padrao-construcao.md` e consultar `docs/padrao-gmais/referencias-app.md`. Preencher `docs/padrao-gmais/modelo-nova-funcionalidade.md` na especificação da feature.
- Usar a lógica observada no ERP: entidade/prefixo consistente, escopo correto, cadastro separado de movimento/detalhe/histórico, tipos com unidade e auditoria explícita. Distinguir evidência estrutural, vínculo lógico e correspondência funcional confirmada.
- Não copiar indiscriminadamente tipos, nomes abreviados, poucas FKs ou rotinas legadas. Preservar UUIDs, códigos usados offline, precisão decimal, fuso, recibos e credenciais. Chave interna int não substitui automaticamente a chave externa empresa/código.
- Registrar mapa SQL/HTTP/ERP e a migração ordenada com validação. Novas leituras de produção ou alterações/cópias de dados do GMAIS exigem escopo e autorização próprios; a documentação não as autoriza.

## Persistência aplicada em 10/12/2026

- Usar `docs/api-v1/persistencia-20261210.md` e `mapeamento-persistencia-20261210.csv` como referência do banco atual. Baselines e migrations anteriores são históricos.
- FroId é a identidade interna int; FroCodApp preserva o código HTTP/offline. Não substituir fleet_code por FroId nem fazer CAST do código externo como ligação implícita.
- Não executar instaladores ou servidores SQL históricos para recriar tabelas antigas. Conferência atual usa `scripts/migrate-naming-storage.ps1 -Mode Check`, com configuração protegida. Nenhuma mudança SQL autoriza limpar dados dos aparelhos.

## Padrão GMAIS e práticas de implementação

- Seguir `docs/padrao-desenvolvimento.md` e `docs/glossario.md` nas novas alterações. GMAIS_ABENCOADA é a referência principal de modelagem; preservar contratos, dados e filas offline ao adaptar o app.
- Usar nomes/prefixos consistentes, tipos e tamanhos justificados por cenário e correspondência explícita SQL/API/ERP; distinguir evidência estrutural de regra funcional confirmada.
- Reutilizar o que existe e revisar consumidores; simplificar sem remover validações, segurança, auditoria ou testes necessários. Práticas externas são adaptadas, não regras superiores do projeto.
- Imagens no S3, sem imagem/base64 no SQL e sem nova tabela de fotos ou metadados SQL nesta etapa. Não presumir que S3 ou a API hospedada já foram adaptados.

## Conferência após tamanhos e retirada de fotos

- Estado conferido em 10/12/2026: 23 tabelas e 268 colunas; usar o mapa atual de persistência. Os baselines de 24 tabelas são históricos.
- `scripts/migrate-field-sizes.ps1 -Mode Check`, `scripts/retire-legacy-photos.ps1 -Mode Check` e o Check de nomes reconhecem a estrutura final. Não reaplicar migrations com marcador já presente.
- Limites da API estão em `docs/api-v1/limites-entrada-20261210.json`; a implementação hospedada permanece sob responsabilidade do provedor.

## Modelo conjunto com o ERP

- GMAIS_ABENCOADA é a origem oficial dos cadastros de usuários, frotas, materiais e demais referências confirmadas; o APP é complementar. Seguir `docs/api-v1/modelo-conjunto-gmais-20261210.md`. A sincronização ainda não foi implementada.
- Não manter edição concorrente de atributos ERP. Antes de implementar, confirmar interface, chave estável, empresa/filial, unidade e dono por campo; não usar e-mail/nome/placa como vínculo definitivo.
- Referências locais, snapshots, recibos e históricos não são duplicações dispensáveis. USUARIOS_REMOVIDOS é candidata à retirada somente após a transição, revisão de snapshots e adaptação de consumidores.
- Esta revisão não autoriza consultar ou importar registros do GMAIS. Não inferir exclusão por ausência em lote parcial nem limpar filas offline.

## Retirada do arquivo de usuários removidos

- Em 11/12/2026 private.USUARIOS_REMOVIDOS foi retirada vazia. Estado atual: 22 tabelas, 250 colunas; snapshot APP_ABENCOADA-20261211.schema.json. Não recriar a tabela nem chamar remoção/restauração de perfil no cliente API v1.
- A origem ERP não torna recibos, auditoria, operações, autenticação ou referências offline desnecessários. Retirar apenas estruturas cuja ausência foi validada com preservação de dados e adaptação dos consumidores.
