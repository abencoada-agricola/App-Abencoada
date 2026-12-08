# Colunas simples para medidores e referências das frotas

O usuário esclareceu posteriormente que o resultado definitivo deve substituir o armazenamento JSON pelo modelo relacional do GMAIS. As projeções descritas aqui são temporárias e **não atendem sozinhas a esse requisito**. O [escopo completo da substituição](transicao-tabelas-gmais.md#requisito-confirmado-substituir-o-armazenamento-json) depende da API adaptada e da migração dos dados e dependências.

## Aplicado em 08/12/2026

Foram adicionadas oito colunas calculadas e persistidas à tabela existente `APP_ABENCOADA.app.fleets`. Elas apresentam os valores separadamente, com tipos SQL definidos, sem modificar os campos anteriores nem exigir uma nova versão da API para consulta.

| Coluna | Tipo | Origem atual |
| --- | --- | --- |
| `FroMedKm` | `bit` | `meter_fields.km` |
| `FroMedMot` | `bit` | `meter_fields.engine` |
| `FroMedEle` | `bit` | `meter_fields.elevator` |
| `FroRefKm` | `decimal(28,8)` | `gmais_readings.km` |
| `FroRefMot` | `decimal(28,8)` | `gmais_readings.engine` |
| `FroRefEle` | `decimal(28,8)` | `gmais_readings.elevator` |
| `FroRefOri` | `nvarchar(4000)` | `gmais_readings.source` |
| `FroRefDat` | `datetimeoffset(7)` | `gmais_readings.recordedAt`, conversão ISO 8601 |

Nos indicadores, `1` significa habilitado e `0` significa desabilitado. Valores ausentes ou não conversíveis aparecem como `NULL`, sem substituir ausência por zero. A conversão numérica mantém oito casas decimais; a data mantém o deslocamento de fuso.

Esses nomes com prefixo `Fro` identificam extensões do aplicativo. Não são uma reprodução de campos oficiais do cadastro FROTAS do GMAIS, nem definem unidade, situação ou fonte autoritativa de leituras do ERP.

## Compatibilidade e limites

As colunas são `COMPUTED PERSISTED`: o SQL Server armazena e atualiza automaticamente os resultados quando a API grava os campos JSON. Não podem receber `INSERT` ou `UPDATE` diretamente. Os campos `meter_fields` e `gmais_readings` continuam sendo a interface de gravação da API atual.

Portanto, esta etapa oferece consulta e relatórios com valores simples. A substituição definitiva do armazenamento JSON por campos graváveis e a adaptação da API continuam no [roteiro da transição](transicao-tabelas-gmais.md).

Metadados adicionais, como `simulatedFields`, continuam preservados no JSON. A extração não transforma referências de teste em leituras oficiais. O indicador `is_test`, a origem e o histórico precisam continuar sendo considerados. Campos textuais extraídos por `JSON_VALUE` seguem seu limite de 4.000 caracteres.

## Consulta no SQL Server Management Studio

Abrir e executar a [consulta de colunas simples](../sqlserver/diagnostics/frotas-colunas-simples.sql). Ela apresenta indicadores, referências, origem, data e contexto de teste, sem exibir os objetos JSON. Consultas antigas com lista explícita de campos precisam incluir as novas colunas para mostrá-las.

## Implementação e validação

A [nova migração ordenada](../sqlserver/migrations/20261208-fleet-scalar-columns.sql) exige APP_ABENCOADA, transação explícita e bloqueio de aplicação. Confere colisões, assinatura da migração, tipos e persistência. Não altera a trigger existente de medidores e capacidade.

A simulação e sua reexecução foram aprovadas e revertidas antes da aplicação. Testes transacionais confirmaram atualização pelo JSON, incremento da versão de referência, indicadores, oito casas de precisão, leitura ausente/inválida, atualização de várias frotas, inserção no formato anterior e fuso. Todas as mudanças de teste foram revertidas.

Na aplicação, foram comparados os dados de todas as colunas anteriores das 19 tabelas por SHA-256, calculado no servidor com ordenação por chave primária. Não houve divergências antes do commit. Registros e hashes não foram exportados ou publicados.

O banco permanece com 19 tabelas e passou de 158 para 166 colunas. A remoção anterior das 16 estruturas vazias está registrada [separadamente](retirada-estrutura-gmais.md).
