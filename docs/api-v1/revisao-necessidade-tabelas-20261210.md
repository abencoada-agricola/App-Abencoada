# Revisão da necessidade das tabelas

Conferência em 10/12/2026, somente leitura no APP_ABENCOADA. Foram examinadas contagens e referências estruturais das 23 tabelas, sem exportar registros operacionais. Nenhum acesso ao GMAIS e nenhuma exclusão nesta revisão.

Não foi identificada outra tabela demonstravelmente desnecessária. O código da API hospedada não está neste repositório; a confirmação completa dos consumidores externos depende do provedor. Ausência de linhas ou FK não comprova inutilidade.

- As tabelas de cadastro, operações e checklist sustentam funções atuais.
- ENVIOS_RECIBOS e ENVIOS_AVISOS preservam idempotência e respostas estáveis.
- USUARIOS, USUARIOS_PERFIS, SESSOES, DISPOSITIVOS e TENTATIVAS_LOGIN sustentam autenticação, autorização e envio de fundo.
- REGISTROS_AUDITORIA, MEDIDORES_CORRECOES e USUARIOS_ACESSOS_AUDITORIA preservam rastreabilidade e regras de concorrência.
- USUARIOS_REMOVIDOS conserva o perfil anterior, permissões, autor e data para restauração; não contém senha.
- FROTAS_MEDIDORES_SIMULADOS atende o modo de teste existente; retirar somente após descontinuar essa função e adaptar seus consumidores.

A tabela vazia OCORRENCIAS_FOTOS_LEGADO já foi retirada anteriormente. Imagens ficam no S3; não foi criada tabela substituta de fotos ou metadados SQL. A integração S3 continua pendente na API.

O [manual Word atualizado](downloads/instrucoes-adaptacao-api.docx) contém a justificativa individual das 23 tabelas, os 268 campos e as instruções de adaptação da API.
