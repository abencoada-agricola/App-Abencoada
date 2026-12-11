# Revisão atual de prontidão

O banco publicado tem 21 tabelas, 233 campos e 44 CHECKs. O cliente foi alinhado ao cadastro oficial do GMAIS e ao contrato documentado em [funcionamento completo](funcionamento-completo-api.md). Nenhuma API externa é implantada pelos testes locais.

## Verificações locais

Os testes exercitam login, quatro operações, fila offline, resposta perdida, reconciliação, histórico, perguntas na captura, registradora e permissões. O navegador utiliza servidor sintético e câmera de teste; isso não substitui aparelho físico ou S3 real. O verificador de contrato rejeita rotas essenciais ausentes, identidade incompatível e Frente de Trabalho não documentada.

## Pendências da API externa

Implementar persistência atual, autenticação/vínculo oficial, escopos ERP, bootstrap completo, Frente de Trabalho, consultas detalhadas, permissões, transações/idempotência, S3 e regras de revogação/inativação. Testar em homologação e depois no Android físico e no painel, preservando filas e IDs. Cadastros oficiais não devem ser recriados por rotas antigas.

O [OpenAPI de referência](contrato-cliente-atual.openapi.json) é o contrato esperado, não uma comprovação do servidor publicado. O responsável pelo servidor deve entregar sua documentação e uma implantação compatível para a validação conjunta.
