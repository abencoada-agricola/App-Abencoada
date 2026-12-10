# Referências estruturais do ERP para o aplicativo

Leitura de catálogo em 10/12/2026. Somente estrutura, sem registros e sem execução de rotinas. As descrições abaixo identificam afinidade estrutural; não comprovam regra de negócio, uso em tela, autoria ou equivalência de processos.

## EMPRES

Empresa e escopo. Prioridade imediata. Total: 199 colunas.

Chave primária: `Empcod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| EmpNom | char(35) | Sim | Atributo; significado comercial a confirmar |
| EmpDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| EmpUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| EmpDatAlt | datetime | Sim | Atributo; significado comercial a confirmar |
| EmpUsuAlt | char(20) | Sim | Atributo; significado comercial a confirmar |

Modelo de escopo e autoria. Não copiar os parâmetros fiscais e credenciais do cadastro.

## FILIAL

Filial por empresa. Prioridade imediata. Total: 220 colunas.

Chave primária: `Empcod`, `FilCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| FilRaz | char(40) | Sim | Atributo; significado comercial a confirmar |
| FilDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| FilUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| FilDatAlt | datetime | Sim | Atributo; significado comercial a confirmar |
| FilUsuAlt | char(20) | Sim | Atributo; significado comercial a confirmar |

Chave composta; filial isolada não é identidade global.

## FROTAS

Cadastro de frota. Prioridade imediata. Total: 94 colunas.

Chave primária: `Empcod`, `FroCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FroCod | int | Não | PK |
| ModCod | smallint | Sim | Atributo; significado comercial a confirmar |
| FroPla | char(8) | Sim | Atributo; significado comercial a confirmar |
| LcbCod | smallint | Sim | Atributo; significado comercial a confirmar |
| FroDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| FroUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| FroDatAlt | datetime | Sim | Atributo; significado comercial a confirmar |
| FroUsualt | char(20) | Sim | Atributo; significado comercial a confirmar |
| FroFilCod | smallint | Sim | Atributo; significado comercial a confirmar |
| FroSerCod | int | Não | Atributo; significado comercial a confirmar |
| FroDatOdo | datetime | Sim | Atributo; significado comercial a confirmar |
| FroOdo | money | Sim | Atributo; significado comercial a confirmar |
| FroSta | smallint | Sim | Atributo; significado comercial a confirmar |
| FroOdo1Red | money | Sim | Atributo; significado comercial a confirmar |

Não confundir capacidade de carga FroCapKg/FroCapM3 com tanque de combustível. FroSerCod é obrigatório no ERP; confirmar domínio antes de qualquer integração.

## MODELO

Modelo e parâmetros de medição. Prioridade imediata. Total: 30 colunas.

Chave primária: `ModCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| ModCod | smallint | Não | PK |
| ModDes | char(30) | Não | Atributo; significado comercial a confirmar |
| ModDis | char(2) | Sim | Atributo; significado comercial a confirmar |
| ModDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| ModUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| ModSta | smallint | Sim | Atributo; significado comercial a confirmar |
| ModOdoAdi | smallint | Sim | Atributo; significado comercial a confirmar |

Definir o domínio de unidade/medidor e situação; não assumir booleanos nem deduzir domínio por tipo.

## FROODO

Histórico de leituras. Prioridade imediata. Total: 9 colunas.

Chave primária: `EmpCod`, `FroCod`, `TofDat`, `TofSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| EmpCod | smallint | Não | PK; FK declarada para FROTAS.Empcod |
| FroCod | int | Não | PK; FK declarada para FROTAS.FroCod |
| TofDat | datetime | Não | PK |
| TofOdoFin | money | Sim | Atributo; significado comercial a confirmar |
| TofOdoIni | money | Sim | Atributo; significado comercial a confirmar |
| TofDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| TofUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| TofTipOdo | smallint | Sim | Atributo; significado comercial a confirmar |
| TofSeq | smallint | Não | PK |

FK formal composta para FROTAS. Distinguir leitura inicial/final, tipo de medidor, data e sequência.

## FROLOC

Histórico de localização de frota. Prioridade imediata. Total: 6 colunas.

Chave primária: `Empcod`, `FroCod`, `FloDat`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FroCod | int | Não | PK |
| FloDat | datetime | Não | PK |
| FloLcbCod | smallint | Não | Atributo; significado comercial a confirmar |
| FloDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| FloUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Padrão de histórico por frota e data. Relação com LOCALI é candidata lógica pelo nome/domínio; não foi declarada como FK no catálogo.

## LOCALI

Localização. Prioridade imediata. Total: 10 colunas.

Chave primária: `LcbCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| LcbCod | smallint | Não | PK |
| LcbDes | char(30) | Sim | Atributo; significado comercial a confirmar |
| LcbDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| LcbUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| LcbLocCod | smallint | Sim | Atributo; significado comercial a confirmar |
| LcbSta | smallint | Sim | Atributo; significado comercial a confirmar |

Não é automaticamente local de estoque nem a Frente de Trabalho da tela do outro banco.

## LOCEST

Local de estoque. Prioridade imediata. Total: 17 colunas.

Chave primária: `Empcod`, `FilCod`, `LocCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| LocCod | smallint | Não | PK |
| LocDes | char(40) | Não | Atributo; significado comercial a confirmar |
| LocDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| LocUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| LocInfLei | smallint | Sim | Atributo; significado comercial a confirmar |
| LocSta | smallint | Sim | Atributo; significado comercial a confirmar |

Escopo empresa/filial/local. O app hoje também distingue material na referência de registradora.

## MATERI

Material e unidade. Prioridade imediata. Total: 55 colunas.

Chave primária: `MatCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| MatCod | int | Não | PK |
| MatDes | char(70) | Sim | Atributo; significado comercial a confirmar |
| UniCod | char(2) | Sim | Atributo; significado comercial a confirmar |
| MatSta | smallint | Sim | Atributo; significado comercial a confirmar |
| MatDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| MatUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| MatLei | smallint | Sim | Atributo; significado comercial a confirmar |
| MatBomb | smallint | Sim | Atributo; significado comercial a confirmar |
| MatOdo | smallint | Sim | Atributo; significado comercial a confirmar |

Material é entidade própria. Os indicadores dependem do domínio oficial; seus significados não foram deduzidos dos nomes.

## UNIDAD

Unidade de medida. Prioridade imediata. Total: 6 colunas.

Chave primária: `UniCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| UniCod | char(2) | Não | PK |
| UniDes | char(15) | Sim | Atributo; significado comercial a confirmar |
| UniDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| UniUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Código de unidade é char(2), exemplo de código que não deve virar int.

## ABASTECIMENTO

Estrutura de abastecimento. Prioridade imediata. Total: 15 colunas.

Chave primária: `AbaSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| AbaSeq | decimal(10,0) | Não | PK |
| AbaDat | datetime | Sim | Atributo; significado comercial a confirmar |
| AbaHor | char(8) | Sim | Atributo; significado comercial a confirmar |
| AbaFrota | int | Sim | Atributo; significado comercial a confirmar |
| AbaLocal | char(30) | Sim | Atributo; significado comercial a confirmar |
| AbaQtd | decimal(11,4) | Sim | Atributo; significado comercial a confirmar |
| AbaLeiInicial | decimal(11,4) | Sim | Atributo; significado comercial a confirmar |
| AbaLeiFinal | decimal(11,4) | Sim | Atributo; significado comercial a confirmar |
| AbaOperador | char(30) | Sim | Atributo; significado comercial a confirmar |
| AbaHorimetro | money | Sim | Atributo; significado comercial a confirmar |
| AbaKilometro | money | Sim | Atributo; significado comercial a confirmar |
| AbaComb | char(20) | Sim | Atributo; significado comercial a confirmar |
| AbaDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| AbaUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| AbaDatConv | datetime | Sim | Atributo; significado comercial a confirmar |

Referência estrutural próxima ao app, com sequência decimal(10,0), quantidades decimal(11,4) e leituras money. Não confirma uso oficial, destino da API ou tratamento de estoque.

## ABAAPLIC

Estrutura de abastecimento de aplicativo. Prioridade imediata. Total: 34 colunas.

Chave primária: `EmpCod`, `FilCod`, `AbtSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| EmpCod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| AbtSeq | int | Não | PK |
| AbtDat | datetime | Sim | Atributo; significado comercial a confirmar |
| AbtKm | money | Sim | Atributo; significado comercial a confirmar |
| AbtLitCom | money | Sim | Atributo; significado comercial a confirmar |
| AbtVluCom | decimal(7,4) | Sim | Atributo; significado comercial a confirmar |
| AbtLtArla | money | Sim | Atributo; significado comercial a confirmar |
| AbtVluArla | decimal(7,4) | Sim | Atributo; significado comercial a confirmar |
| AbtUrlHod | varchar(1000) | Sim | Atributo; significado comercial a confirmar |
| AbtUrlPla | varchar(1000) | Sim | Atributo; significado comercial a confirmar |
| AbtUrlBomb | varchar(1000) | Sim | Atributo; significado comercial a confirmar |
| AbtDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| AbtUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Nome e campos sugerem fluxo de aplicativo, a confirmar com o responsável. Campos de URL mostram referência a arquivo, mas não comprovam S3, bucket, visibilidade ou expiração.

## DOCSAI

Cabeçalho de saída. Prioridade imediata. Total: 11 colunas.

Chave primária: `Empcod`, `FilCod`, `SaiDoc`, `SaiSta`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| SaiDoc | int | Não | PK |
| SaiSta | smallint | Não | PK |
| SaiDat | datetime | Sim | Atributo; significado comercial a confirmar |
| SaiDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| SaiUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Documento e situação fazem parte da identidade. A junção com itens é estrutural, sem FK formal entre essas tabelas no catálogo.

## DOCSIT

Itens de saída. Prioridade imediata. Total: 55 colunas.

Chave primária: `Empcod`, `FilCod`, `SaiDoc`, `SaiSta`, `SaiSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| SaiDoc | int | Não | PK |
| SaiSta | smallint | Não | PK |
| SaiSeq | smallint | Não | PK |
| MatCod | int | Sim | Atributo; significado comercial a confirmar |
| SaiQtd | money | Sim | Atributo; significado comercial a confirmar |
| SaiOdoHor | money | Sim | Atributo; significado comercial a confirmar |
| SaiFroCod | int | Sim | Atributo; significado comercial a confirmar |
| LocCod | smallint | Não | Atributo; significado comercial a confirmar |

Item repete a chave do cabeçalho e acrescenta sequência. Exige processo oficial; não gerar saída apenas copiando campos.

## DOCENT

Cabeçalho de entrada. Referência para futuros movimentos. Total: 81 colunas.

Chave primária: `Empcod`, `EntFilCod`, `TidCod`, `CfcCod`, `EntNum`, `EntSer`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| EntFilCod | smallint | Não | PK |
| TidCod | smallint | Não | PK |
| CfcCod | int | Não | PK |
| EntNum | decimal(10,0) | Não | PK |
| EntSer | char(3) | Não | PK |
| EntDatAlt | datetime | Sim | Atributo; significado comercial a confirmar |
| EntUsuAlt | char(20) | Sim | Atributo; significado comercial a confirmar |
| EntDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| EntUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Usar a PK listada no catálogo; não inferir o nome de documento por analogia com saída.

## DOCETI

Itens de entrada. Referência para futuros movimentos. Total: 109 colunas.

Chave primária: `Empcod`, `EntFilCod`, `TidCod`, `CfcCod`, `EntNum`, `EntSer`, `EntSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| EntFilCod | smallint | Não | PK |
| TidCod | smallint | Não | PK |
| CfcCod | int | Não | PK |
| EntNum | decimal(10,0) | Não | PK |
| EntSer | char(3) | Não | PK |
| EntSeq | smallint | Não | PK |

Padrão cabeçalho/item com atributos próprios; nomes distintos exigem dicionário explícito.

## DOCTRA

Documento de transferência. Referência para futuros movimentos. Total: 12 colunas.

Chave primária: `Empcod`, `FilCod`, `DtaNum`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| DtaNum | int | Não | PK |
| DtaDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| DtaUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Nome e composição de chave orientam análise; regras de processamento não foram executadas.

## DOCTRI

Itens de documento de transferência. Referência para futuros movimentos. Total: 7 colunas.

Chave primária: `Empcod`, `FilCod`, `DtaNum`, `MatCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| DtaNum | int | Não | PK |
| MatCod | int | Não | PK |

Avaliar em conjunto com cabeçalho, sem atribuir equivalência automática a TRALOC.

## TRALOC

Movimento entre locais. Prioridade imediata. Total: 19 colunas.

Chave primária: `Empcod`, `FilCod`, `TrlSeq`, `TrlIte`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| TrlSeq | int | Não | PK |
| TrlIte | smallint | Não | PK |
| TrlDat | datetime | Sim | Atributo; significado comercial a confirmar |
| MatCod | int | Sim | Atributo; significado comercial a confirmar |
| TrlLocCodO | smallint | Sim | Atributo; significado comercial a confirmar |
| TrlLocCodD | smallint | Sim | Atributo; significado comercial a confirmar |
| TrlQtd | money | Sim | Atributo; significado comercial a confirmar |
| TrlDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| TrlUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |
| TrlFilLocO | smallint | Sim | Atributo; significado comercial a confirmar |
| TrlFilLocD | smallint | Sim | Atributo; significado comercial a confirmar |

Origem e destino possuem papéis distintos. Não exigir o mesmo nome de coluna quando dois vínculos representam origem e destino.

## SALMAT

Saldo por escopo/material/local. Referência de estoque. Total: 21 colunas.

Chave primária: `Empcod`, `FilCod`, `KdxCod`, `MatCod`, `LocCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| KdxCod | smallint | Não | PK |
| MatCod | int | Não | PK |
| LocCod | smallint | Não | PK |

Não manter uma segunda fonte de saldo no app sem processo oficial e conciliação.

## MATLOC

Movimentos/saldos por período. Referência de estoque. Total: 10 colunas.

Chave primária: `Empcod`, `FilCod`, `SdmAno`, `SdmMes`, `MatCod`, `LocCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| SdmAno | smallint | Não | PK |
| SdmMes | smallint | Não | PK |
| MatCod | int | Não | PK |
| LocCod | smallint | Não | PK |

A PK inclui ano/mês, material e local; não é apenas cadastro de local.

## MATDIA

Movimentos/saldos por dia. Referência de estoque. Total: 16 colunas.

Chave primária: `Empcod`, `FilCod`, `MatCod`, `LocCod`, `MsdDat`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| MatCod | int | Não | PK |
| LocCod | smallint | Não | PK |
| MsdDat | datetime | Não | PK |
| MsdDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| MsdUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Histórico diário por escopo, material e local. Grandezas de saldo dependem das rotinas oficiais.

## FROOCO

Ocorrência associada a frota. Prioridade imediata. Total: 21 colunas.

Chave primária: `Empcod`, `FocSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FocSeq | int | Não | PK |
| FroCod | int | Sim | Atributo; significado comercial a confirmar |
| FocDat | datetime | Sim | Atributo; significado comercial a confirmar |
| FocFilCod | smallint | Sim | Atributo; significado comercial a confirmar |
| FocFunCod | int | Sim | Atributo; significado comercial a confirmar |
| FocOdo | money | Sim | Atributo; significado comercial a confirmar |
| FocDsc | char(150) | Sim | Atributo; significado comercial a confirmar |
| FocDatBai | datetime | Sim | Atributo; significado comercial a confirmar |
| FocNomBai | char(30) | Sim | Atributo; significado comercial a confirmar |
| FocDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| FocUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Referência de ocorrência e baixa, sem concluir que substitui integralmente as ocorrências do app.

## OCORRE

Ocorrência genérica. Referência para auditoria. Total: 9 colunas.

Chave primária: `Empcod`, `OcrTab`, `OcrCha`, `OcrSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| OcrTab | char(20) | Não | PK |
| OcrCha | char(40) | Não | PK |
| OcrSeq | int | Não | PK |
| OcrDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| OcrUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Chave inclui tabela, chave textual e sequência; não replicar esse padrão polimórfico para todas as novas relações quando FKs explícitas forem possíveis.

## LOCSER

Local de serviço. Referência para investigação de Frente de Trabalho. Total: 30 colunas.

Chave primária: `LseCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| LseCod | int | Não | PK |
| LseDes | char(35) | Sim | Atributo; significado comercial a confirmar |
| LseDatIni | datetime | Sim | Atributo; significado comercial a confirmar |
| LseDatFin | datetime | Sim | Atributo; significado comercial a confirmar |
| LseDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| LseUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Candidata pelo nome e campos. A origem oficial da Frente de Trabalho foi informada em outro banco; não está confirmada como sendo esta tabela.

## LOCSERP

Períodos de local de serviço. Referência para investigação de Frente de Trabalho. Total: 7 colunas.

Chave primária: `LseCod`, `LsePer`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| LseCod | int | Não | PK |
| LsePer | smallint | Não | PK |

Cabeçalho/período por LseCod e LsePer. Não confundir período de vigência com data da captura.

## LOCSE2

Detalhes de local de serviço. Referência para investigação de Frente de Trabalho. Total: 9 colunas.

Chave primária: `LseCod`, `LseKm`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| LseCod | int | Não | PK; FK declarada para LOCSER.LseCod |
| LseKm | smallint | Não | PK |

Possui FK formal para LOCSER. O significado de LseKm e demais parâmetros precisa ser confirmado.

## FUNLOC

Histórico de localização de funcionário. Referência para futuras equipes. Total: 7 colunas.

Chave primária: `Empcod`, `FilCod`, `FunCod`, `FlsDinLoc`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| FunCod | int | Não | PK |
| FlsDinLoc | datetime | Não | PK |
| FlsDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| FlsUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Relacionamento temporal, com empresa/filial/funcionário/data; não importar nomes ou dados pessoais.

## LOCUSER

Usuário por local. Referência para permissões. Total: 6 colunas.

Chave primária: `Empcod`, `FilCod`, `LocCod`, `LocUserCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| LocCod | smallint | Não | PK |
| LocUserCod | int | Não | PK |

Associação com escopo de empresa/filial/local. Usuário do ERP não equivale ao UUID da conta do app.

## ORDSER

Ordem de serviço. Referência para futura manutenção. Total: 56 colunas.

Chave primária: `Empcod`, `OssFilCod`, `OssCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| OssFilCod | smallint | Não | PK |
| OssCod | int | Não | PK |
| OssDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| OssDatAlt | datetime | Sim | Atributo; significado comercial a confirmar |
| OssUsuAlt | char(20) | Sim | Atributo; significado comercial a confirmar |

Cabeçalho de manutenção; estudar o processo completo antes de criar feature de OS.

## ORDSE1

Detalhes de ordem de serviço. Referência para futura manutenção. Total: 7 colunas.

Chave primária: `Empcod`, `OssFilCod`, `OssCod`, `TpgCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| OssFilCod | smallint | Não | PK |
| OssCod | int | Não | PK |
| TpgCod | smallint | Não | PK |

Ler composição exata da chave, sem presumir a função de cada nível.

## OSSCOM

Componentes de ordem de serviço. Referência para futura manutenção. Total: 11 colunas.

Chave primária: `EmpCod`, `OssFilCod`, `OssCod`, `OssCse`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| EmpCod | smallint | Não | PK |
| OssFilCod | smallint | Não | PK |
| OssCod | int | Não | PK |
| OssCse | smallint | Não | PK |

Detalhe composto herda identidade da ordem e acrescenta componente.

## OSSSER

Serviços em componente de ordem. Referência para futura manutenção. Total: 10 colunas.

Chave primária: `EmpCod`, `OssFilCod`, `OssCod`, `OssCse`, `OssSse`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| EmpCod | smallint | Não | PK |
| OssFilCod | smallint | Não | PK |
| OssCod | int | Não | PK |
| OssCse | smallint | Não | PK |
| OssSse | smallint | Não | PK |

Detalhe em mais de um nível; sequência não é identificador global.

## SEROSS

Serviços/itens da ordem. Referência para futura manutenção. Total: 10 colunas.

Chave primária: `Empcod`, `OssFilCod`, `OssCod`, `OssIse`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| OssFilCod | smallint | Não | PK |
| OssCod | int | Não | PK |
| OssIse | smallint | Não | PK |

Não confundir SEROSS, SEROS e OSSSER apenas pela semelhança do nome.

## SEROS

Cadastro de serviço de OS. Referência para futura manutenção. Total: 5 colunas.

Chave primária: `SeoCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| SeoCod | int | Não | PK |
| SeoDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| SeoUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Cadastro separado do lançamento; confirmar significado e domínio dos indicadores.

## OSSLUB

Ordem de lubrificação. Referência para futura manutenção. Total: 26 colunas.

Chave primária: `Empcod`, `FilCod`, `OslCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| FilCod | smallint | Não | PK |
| OslCod | int | Não | PK |
| OslDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| OslUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Etapas de abertura, liberação e encerramento; datas têm papéis distintos.

## FROPRE

Previsão/preventiva de frota. Referência para futura manutenção. Total: 11 colunas.

Chave primária: `Empcod`, `CfpSeq`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| Empcod | smallint | Não | PK |
| CfpSeq | int | Não | PK |
| CfpDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| CfpUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Campos de horímetro e dias orientam manutenção, mas fórmula não foi deduzida nem executada.

## MODPRE

Parâmetros de preventiva por modelo. Referência para futura manutenção. Total: 6 colunas.

Chave primária: `ModCod`, `TapCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| ModCod | smallint | Não | PK |
| TapCod | smallint | Não | PK |
| MptDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| MptUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Separar parâmetro do modelo da programação/histórico da frota.

## SERVIC

Cadastro de serviços. Referência para futuras operações. Total: 11 colunas.

Chave primária: `SerCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| SerCod | int | Não | PK |
| SerDatCad | datetime | Sim | Atributo; significado comercial a confirmar |
| SerUsuCad | char(20) | Sim | Atributo; significado comercial a confirmar |

Cadastro separado das ordens e movimentos; confirmar relação com cada módulo.

## EQUIPA

Cadastro de equipamento. Referência para futuras operações. Total: 5 colunas.

Chave primária: `EqpCod`.

| Campo observado | Tipo SQL | Aceita NULL | Papel estrutural |
| --- | --- | --- | --- |
| EqpCod | smallint | Não | PK |

Não considerar equivalente automático a FROTAS por possuir código e descrição.
