# Revisão de necessidade para o modelo conjunto

Revisão em 10/12/2026 com GMAIS como origem dos cadastros. Esta avaliação substitui a conclusão anterior baseada em manutenção independente pelo aplicativo.

O APP_ABENCOADA foi conferido somente por leitura de contagens e vínculos das 23 tabelas. Não houve acesso ao GMAIS, importação de dados, exclusão de tabelas ou mudança na API/aplicativo. Permanecem 23 tabelas e 268 colunas.

A [matriz completa](modelo-conjunto-gmais-20261210.md) classifica cada tabela e define as simplificações, dependências e critérios de implantação.

- FROTAS, MATERIAIS e LOCAIS_MATERIAIS permanecem como referências locais e complementos, sem concorrer com a origem oficial.
- USUARIOS_PERFIS precisa separar cadastro ERP de permissões específicas do app.
- USUARIOS_REMOVIDOS passa a candidata à retirada após substituir remoção/restauração por situação sincronizada, resolver snapshots e adaptar API/telas. Não foi removida.
- Autenticação local não é substituída automaticamente pelo cadastro ERP; preservar contas, sessões e dispositivos até definir a identidade.
- FROTAS_MEDIDORES_SIMULADOS depende da permanência do modo de teste.
- Operações, detalhes de checklist, recibos e auditorias continuam necessários.

A simplificação imediata recomendada é de responsabilidades e funções de manutenção duplicadas; não foi demonstrada exclusão física segura antes da transição. O código da API hospedada não está disponível para conferir todos os consumidores.

O [manual Word](downloads/instrucoes-adaptacao-api.docx) contém o modelo conjunto e o dicionário físico preservado.
