# Limpeza dos campos e adaptação da API

Aplicada ao APP_ABENCOADA em 11/12/2026, sem acesso, alteração ou cópia do GMAIS. Estado: 22 tabelas, 243 campos, 13 FKs, 51 CHECKs, 31 índices e cinco triggers habilitadas.

| Tabela | Campos retirados | Motivo e preservação |
| --- | --- | --- |
| app.FROTAS | FroTanObs, FroTanOri, FroTanPes, FroTanPesTxt | Referências de fabricante e dados de pesquisa dispensados pelo usuário; conteúdo preservado em backup completo e arquivo local fora do Git. |
| app.ABASTECIMENTOS | AbaInicioLegado, AbaFimLegado, AbaChaveEnvioLegada | Todos vazios; pertenciam ao formato antigo de captura/identificação. |

### Campos retirados nesta revisão

Não selecionar, inserir, atualizar nem mapear FroTanObs, FroTanOri, FroTanPes, FroTanPesTxt em app.FROTAS; nem AbaInicioLegado, AbaFimLegado e AbaChaveEnvioLegada em app.ABASTECIMENTOS. Retirar esses membros dos modelos SQL/ORM e evitar SELECT * com mapeamento posicional. Não recriar os campos no startup.

FroTanqueLitros continua sendo a capacidade usada nas validações. Não substituir por links ou estimativas de fabricante. A API não precisa enviar tank_reference.source, note ou researchedAt; o painel deixou de exibir o link do fabricante. Demais metadados do tanque foram mantidos.

Usar AbaModoAbastecimento para manual/recorder e AbaRegistradoraInicial/AbaRegistradoraFinal para a registradora. Idempotência continua em private.ENVIOS_RECIBOS por usuário/comando. AbaModoCapturaLegado admite NULL ou quick, com DEFAULT quick; AbaOrigemAssinaturaLegada admite NULL ou account com UsuId preenchido. O antigo formato full/declared não é suportado; traduzir eventuais comandos antigos de forma explícita ou rejeitar sem apagar a fila. Não truncar, descartar ou confirmar um registro que não foi gravado.


## Regras SQL e validação

A trigger TRG_FROTAS_REFERENCIAS foi atualizada sem desabilitar controle de versão, código imutável, medidores ou a atualização dos metadados mantidos do tanque. Quatro CHECKs que referenciavam campos legados foram substituídos por dois CHECKs de compatibilidade. Registradora e modo atuais permanecem inalterados. Migração: 20261211-zz-retire-optional-fields, executada em transação com bloqueios e pré-condição de campos legados vazios. A migração cancela se encontrar formato full/declared; não converte dados silenciosamente.

Backup COPY_ONLY/CHECKSUM aprovado por RESTORE VERIFYONLY. SHA-256 de todas as projeções dos valores mantidos nas 22 tabelas idêntico antes/depois. Testes SQL sintéticos com rollback passaram antes/depois para quatro operações, IDENTITY/trigger, versões, registradora, recibos e limites. O arquivo local dos valores de tanque não deve ser enviado ao GitHub. O backup deve ser preservado para recuperação dos campos retirados.

## O que permaneceu

Capacidade e leituras, referências de medidores, simulação, checklists, perfis, sessões, dispositivos, bloqueio de login, recibos, avisos e auditorias continuam necessários às funções existentes. Tabelas vazias não foram retiradas por esse motivo. Os seis campos antigos de auditoria de usuários continuam até confirmar os consumidores da API hospedada. Datas tipadas e textos históricos não foram consolidados nesta migração, para preservar a representação original. Nenhuma outra tabela foi comprovadamente dispensável.

O código da API hospedada não está neste repositório e não foi implantado por esta mudança. O provedor deve atualizar consultas e modelos antes de homologar o funcionamento real. Teste de SQL e cliente não comprova que a API hospedada já usa o novo mapeamento. Não limpar rascunhos, filas, cache ou registros dos aparelhos.

A migração adicional 20261211-zzz-align-legacy-default alinha o DEFAULT de AbaModoCapturaLegado a quick, para inserções que omitem esse campo de compatibilidade. Nenhum registro existente é atualizado.
