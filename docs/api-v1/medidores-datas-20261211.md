# Medidores e datas após a simplificação

Estado aplicado: 21 tabelas, 233 campos, 12 FKs, 51 CHECKs, 30 índices e quatro triggers.

### Medidores simulados e datas tipadas

A migração 20261211-zzzz-retire-simulation-dates retirou app.FROTAS_MEDIDORES_SIMULADOS, sua trigger e FroSimExiste. Não consultar nem recriar essa tabela ou o array simulatedFields; não usar leituras artificiais como leituras reais. Preservar leituras, IDs, versões, operações existentes e filas. FroTeste/AbaTeste/MovTeste continuam classificando o histórico. LomMedidorSimulado é um recurso distinto de registradora, não foi retirado nesta migração.

Usar FroRefDat, FroTanDat, AbaAntDat, CorAntDat, CorPosDat e CprResolvidoEm como fontes únicas datetimeoffset(7). Retirados FroRefDatTxt, FroTanDatTxt, AbaAntDatTxt, CorAntDatTxt, CorPosDatTxt e CprDataOriginal. Atualizar modelos SQL, INSERT/UPDATE/SELECT e serializadores para usar somente os campos tipados. Em resoluções, resolvedAt deriva de CprResolvidoEm.

Datas de eventos entram e saem como ISO 8601 com Z ou offset explícito, até sete casas fracionárias. Exemplo: 2026-12-11T23:59:59.1234567-03:00. Não usar toLocaleString para gravar, nem interpretar dd/MM/yyyy no SQL. No servidor, usar parâmetro datetimeoffset(7) e tipo que preserve sete casas (por exemplo DateTimeOffset); não converter primeiro para Date JavaScript ou timestamp sem fuso. Para leitura textual SQL, CONVERT(nvarchar(48),campo,127) preserva a precisão; strings de datas são formato de transporte, não colunas novas no banco.

AbaData permanece date: dia operacional YYYY-MM-DD, sem conversão para UTC que desloque o dia. Eventos mantêm horário/fuso originais; exibição brasileira é responsabilidade do cliente. Ordenar instantes cronologicamente, não alfabeticamente por ISO de offsets diferentes. Referências antigas de frota tinham texto sem fuso: seu datetimeoffset existente foi mantido sem deslocamento; o fuso original não foi deduzido. Texto original está no backup local, fora do Git.

Idempotência continua usando a normalização/digest existente, não reformate timestamps de comandos pendentes nem recalcule recibos históricos. Campos já gravados não foram atualizados. Testar offsets equivalentes, virada de dia, sete casas e operação offline. A API hospedada ainda deve ser adaptada pelo provedor.

## Preservação e testes

Backup COPY_ONLY/CHECKSUM verificado por RESTORE VERIFYONLY. Arquivadas as 30 linhas da tabela retirada e os valores dos campos removidos, fora do Git. Não houve atualização dos valores mantidos; SHA-256 das projeções das 21 tabelas conferiu antes e depois. Migração e quatro operações testadas com rollback; testes adicionais cobrem data/fuso/precisão e avanço de versão por mudança de fuso. GMAIS não acessado. Nenhuma fila ou rascunho foi limpo.
