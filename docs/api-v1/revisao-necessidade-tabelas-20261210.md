> **Atualização de 11/12/2026:** private.USUARIOS_REMOVIDOS foi retirada vazia, após backup verificado e testes com rollback. Estado atual: **22 tabelas e 250 colunas**, 13 FKs, 53 CHECKs, 31 índices e cinco triggers. Foram preservados os dados das 22 tabelas por SHA-256. As ações de remover/restaurar usuário e a consulta de removidos foram desativadas no cliente API v1; o provedor deve retirar os usos equivalentes na API hospedada. Não houve acesso ou alteração no GMAIS. A integração ERP continua pendente. Os trechos anteriores abaixo são históricos quando citam a tabela retirada.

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
