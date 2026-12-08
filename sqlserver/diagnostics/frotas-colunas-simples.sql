-- Consulta somente leitura. As colunas Fro* abaixo são calculadas automaticamente.
USE APP_ABENCOADA;
SELECT
    id AS [Frota],
    name AS [Nome],
    FroMedKm AS [Usa KM],
    FroMedMot AS [Usa horímetro motor],
    FroMedEle AS [Usa horímetro elevador],
    FroRefKm AS [Referência KM],
    FroRefMot AS [Referência motor],
    FroRefEle AS [Referência elevador],
    FroRefOri AS [Origem da referência],
    FroRefDat AS [Data da referência],
    is_test AS [Cadastro de teste]
FROM app.fleets
ORDER BY id;
