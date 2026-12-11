# Limpeza de CHECKs duplicadas

### CHECKs duplicadas retiradas

Aplicada a migração 20261211-zzzzz-deduplicate-checks. O banco mantém 21 tabelas e 233 campos, com 44 CHECKs, 12 FKs, 30 índices e quatro triggers. As 44 regras restantes têm as mesmas definições e continuam habilitadas e confiáveis. Não há mudança nos DTOs, campos, tipos, limites, login ou protocolo HTTP por esta limpeza.

| Tabela | CHECK mantida | CHECK retirada |
| --- | --- | --- |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_27 | CK_ABASTECIMENTOS_34 |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_28 | CK_ABASTECIMENTOS_35 |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_29 | CK_ABASTECIMENTOS_37 |
| app.ABASTECIMENTOS | CK_ABASTECIMENTOS_30 | CK_ABASTECIMENTOS_38 |
| app.CHECKLISTS | CK_CHECKLISTS_2 | CK_CHECKLISTS_3 |
| app.MOVIMENTOS | CK_MOVIMENTOS_10 | CK_MOVIMENTOS_12 |
| app.USUARIOS_PERFIS | CK_USUARIOS_PERFIS_19 | CK_USUARIOS_PERFIS_24 |

Se a API traduz erros SQL por nome de constraint, substituir cada nome retirado pelo correspondente mantido. Continuar tratando violações de integridade de forma controlada; não desabilitar validações nem converter erro SQL 547 em sucesso. Não recriar CHECKs duplicadas no ORM/startup. O mapa de campos CSV permanece com os mesmos 233 campos; o JSON e o catálogo físico contêm a revisão estrutural atual.

## Preservação e validação

Backup COPY_ONLY/CHECKSUM validado por RESTORE VERIFYONLY. Comparadas definições binárias, escopo, vínculo de coluna, estado confiável/habilitado e NOT FOR REPLICATION antes de retirar cada redundância. Migração em transação; SHA-256 dos dados completos das 21 tabelas idêntico antes/depois. Testes com rollback antes/depois: quatro operações, medidores, versões, recibos, limites e sete tentativas de dados inválidos, todas rejeitadas com SQL 547. O catálogo final confirma que somente os sete nomes redundantes saíram e todas as 44 definições mantidas são idênticas às anteriores. Nenhuma mudança ou acesso ao GMAIS. API hospedada não foi implantada nesta revisão.
