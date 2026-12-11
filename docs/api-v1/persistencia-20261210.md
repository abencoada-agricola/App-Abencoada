# Persistência atual do APP_ABENCOADA

Estado atual: **21 tabelas, 233 campos, 44 CHECKs, 12 FKs, 30 índices e quatro triggers**. O [catálogo SQL](../database/APP_ABENCOADA-20261211-checks.schema.json), o [mapa JSON](mapeamento-persistencia-20261210.json) e o [mapa CSV](mapeamento-persistencia-20261210.csv) são as referências atuais de nomes, tipos, nulabilidade, defaults e vínculos.

## Identidade e referências

FroId é a chave interna int IDENTITY; FroCodApp preserva o código público textual. Resolver esse código para a chave interna sem renumerar QR ou comandos offline. Contas mantêm UsuId UUID estável. Não substituir o UUID pelo código ERP nem usar apenas nome/e-mail como vínculo permanente.

Os cadastros oficiais vêm do GMAIS por uma integração a implementar. O app mantém suas referências e históricos; não apagar tabelas de referência porque a origem do cadastro é externa. Veja o [modelo conjunto](modelo-conjunto-gmais-20261210.md).

## Escrita de operações

Abastecimentos usam app.ABASTECIMENTOS; transferências e ocorrências usam app.MOVIMENTOS; checklists usam cabeçalho, modelos/perguntas versionados, respostas e providências. Usar o mapa para os indicadores de presença e preservar a diferença entre ausente, null, zero, falso e lista vazia.

Resolver autoria e escopo pelo Bearer. Operação, detalhes, atualização de referência, auditoria e recibo precisam ser confirmados na mesma transação. ENVIOS_RECIBOS usa usuário/comando para idempotência; preservar UUID, digest e versão de normalização existentes. Uma resposta perdida é recuperada por GET /api/v1/submissions/{submission_id}, sem novo efeito.

## Datas e versões

Eventos usam datetimeoffset(7), com offset e sete casas; AbaData permanece date operacional. Não existem mais as cópias textuais das seis datas consolidadas. A API serializa os campos tipados e ordena por instante, preservando a representação histórica nos backups já feitos.

Nas correções de referência, comparar a versão esperada e ler a versão final após as triggers. MEDIDORES_CORRECOES exige versão anterior não negativa e posterior maior que a anterior. Não presumir avanço exatamente igual a um nem desabilitar triggers para fazer uma correção passar.

## Estruturas retiradas

Não recriar arquivos de usuários removidos, fotos legadas ou medidores simulados de frota, nem os campos presentes em retired_columns. As sete CHECKs duplicadas foram retiradas mantendo suas equivalentes; o [mapa dos pares](checks-duplicadas-20261211.md) orienta eventuais traduções por nome na API. Quantidades e leituras continuam decimais exatas, sem armazenamento de JSON de negócio; JSON permanece permitido no transporte HTTP e na documentação.

Fotos ficam no S3, coordenadas pela API com o UUID da operação. MovTemFoto deve refletir o arquivo confirmado; não guardar base64 ou URL temporária como identificador permanente no SQL.

## Implementação da API

Seguir o [capítulo funcional](funcionamento-completo-api.md) e o [contrato atual](contrato-cliente-atual.openapi.json). Migrações já aplicadas são históricas e não devem ser repetidas. A API hospedada precisa atualizar SQL/ORM e ser validada em homologação; os testes locais não implantam esse servidor.
