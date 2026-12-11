Referência da etapa histórica indicada no título. Para o estado atual, use a [persistência vigente](persistencia-20261210.md) e o [mapa atual](mapeamento-persistencia-20261210.json).

> **Estrutura padronizada aplicada em 10/12/2026:** consulte a [persistência atual](persistencia-20261210.md) e o [mapa aplicado de 270 colunas](mapeamento-persistencia-20261210.csv). Os nomes anteriores neste documento são históricos.

# Correções de medidores — atualização de 09/12/2026

## Estado aplicado

A migração `sqlserver/migrations/20261209-reference-audit-monotonic.sql` foi aplicada ao APP_ABENCOADA. A restrição `private.reference_corrections.reference_corrections_version_check` agora exige:

```sql
before_version >= 0 AND after_version > before_version
```

Ela substitui a exigência anterior de avanço exatamente igual a 1. Uma correção lógica pode executar várias instruções SQL: alterar a referência da frota e inserir, alterar ou excluir detalhes em `dbo.APPFROSIM`. As triggers continuam avançando `reference_version` em cada alteração. A auditoria deve guardar as versões inicial e final reais, mesmo quando a diferença for maior que 1. Nenhuma trigger foi desabilitada ou substituída; nenhum dado operacional foi alterado por esta migração.

As 24 tabelas, 269 colunas, 14 FKs e 49 CHECKs permanecem. O CHECK alterado foi validado com `WITH CHECK` contra as linhas existentes. As migrações e os snapshots datados de 08/12 permanecem históricos; aplicar esta nova migração depois deles ao reconstruir o ambiente.

## Como adaptar a API

1. Obter a identidade e a permissão do usuário autenticado no servidor.
2. Iniciar uma transação e ler/bloquear a referência com `UPDLOCK, HOLDLOCK`, comparando `reference_version` à versão esperada pelo cliente. Para detalhes de frota, bloquear a frota antes de alterar `APPFROSIM`; manter a mesma ordem entre requisições concorrentes.
3. Se a versão divergir, desfazer a transação e devolver o conflito conforme o contrato HTTP. Não sobrescrever a edição concorrente.
4. Capturar o estado e a versão anteriores; executar as mudanças de referência e detalhes na mesma transação.
5. Consultar novamente a versão e o estado finais depois das triggers. Não calcular `after_version` como `before_version + 1` nem usar o resultado anterior às triggers como estado final.
6. Inserir a auditoria com as versões reais e os campos tipados `CorAnt*`/`CorPos*`, motivo e autor. Confirmar a transação somente quando a correção e a auditoria estiverem concluídas.
7. Não criar auditoria de avanço quando nada foi alterado e a versão permaneceu igual. Preservar os identificadores, recibos e regras de idempotência existentes.

O CHECK garante progresso, mas não comprova sozinho que a versão registrada pertence à referência. A API é responsável pelo vínculo correto, pelo controle de concorrência, pela transação e pelo acesso. A implementação hospedada ainda deve ser adaptada e homologada com duas requisições concorrentes e falhas entre a correção e a auditoria.

## Validação realizada no SQL Server

- Reproduzida a rejeição da auditoria pelo CHECK anterior após múltiplas alterações de referência.
- Nova regra testada com uma frota sintética: alteração da referência, inserção, atualização e remoção de detalhe; versão final real 4 aceita na auditoria.
- Avanços de 1 e 2 aceitos; versão igual, menor e anterior negativa rejeitadas pelo CHECK real.
- Valores próximos ao limite de bigint aceitos sem cálculo de diferença sujeito a overflow.
- UPDATE condicionado a uma versão antiga afetou zero linhas.
- Todas as fixtures foram revertidas. Comparação SHA-256 de todas as linhas das 24 tabelas confirmou a preservação dos dados após os testes e antes do commit da migração.
- `node tests/relational-storage.mjs` passou. Esses testes não substituem a homologação da API hospedada.

O runner `scripts/verify-reference-audit.ps1` usa uma configuração local e credencial protegida; não contém senhas. `-Mode Reproduce` destina-se ao esquema anterior. `-Mode Validate` simula a migração e os testes com rollback. `-Mode Apply` faz a validação com rollback e aplica somente a migração em transação separada. Testes com auditoria IDENTITY podem consumir números de identidade mesmo com rollback; não deixam registros sintéticos persistidos.

## Imagens das ocorrências — decisão posterior ao manual de 08/12

Por autorização do usuário, as seis imagens que estavam em `private.diesel_occurrence_photos` foram copiadas para uma pasta local fora do repositório e removidas do banco em 09/12/2026. Os seis indicadores `has_photo` correspondentes foram desligados, preservando ocorrências e recibos. A tabela permanece vazia e ainda conserva o formato legado `data_url`.

As novas imagens devem ficar no S3. A estrutura de metadados, o envio e o acesso na API ainda precisam de implementação própria; remover as imagens antigas não implementa essa integração. O manual Word e o pacote de 08/12 devem ser acompanhados deste adendo, que prevalece quanto às versões e à retirada das fotos.
