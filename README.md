# App Abençoada

Aplicativo Android para abastecimentos, transferências, ocorrências e checklists, com painel web de gestão.

**Estado de 08/12/2026:** o banco foi convertido para armazenamento relacional, sem os campos JSON anteriores. A API hospedada aguarda adaptação e o login verificado após a troca respondeu HTTP 503. Consulte o [dicionário da nova persistência](docs/api-v1/armazenamento-relacional.md). Preserve filas e rascunhos dos aparelhos.

- [Manual completo do banco e da adaptação da API](docs/api-v1/manual-banco-APP_ABENCOADA.md)
- [Painel web](https://abencoada-agricola.github.io/App-Abencoada/)
- [Baixar APK Android](https://github.com/abencoada-agricola/App-Abencoada/releases/latest/download/abencoada.apk)
- [Documentação da API](https://gmaiserp-api.gmais-sistemas.com.br/docs)


## Ambiente oficial

| Configuração | Valor |
| --- | --- |
| Backend do site e do Android | API REST v1 |
| URL base | https://gmaiserp-api.gmais-sistemas.com.br |
| Prefixo das rotas | /api/v1 |
| Banco SQL Server definido para o aplicativo | APP_ABENCOADA |
| Hospedagem e conexão ao SQL Server | Administradas pelo provedor da API |
| Repositório | abencoada-agricola/App-Abencoada |

O fluxo de acesso é **Android ou site → API HTTPS → APP_ABENCOADA**. A API é responsável pela autenticação, pelas permissões e pela persistência dos dados. A configuração da conexão SQL fica com o provedor.

O ambiente adotado para as próximas versões é a API acima. Os arquivos de Supabase e do backend SQL local permanecem como histórico e suporte aos testes existentes. A configuração pública atual seleciona api-v1. As bases anteriores aguardam a conclusão da migração e a decisão de desativação do responsável.

## Padronização do banco com o GMAIS

O [guia de padronização do APP_ABENCOADA](docs/padronizacao-banco-gmais.md) reúne o levantamento estrutural realizado em 08/12/2026, as chaves e os tipos utilizados pelo GMAIS e o mapeamento proposto para os cadastros e movimentos do aplicativo.

As 16 tabelas vazias criadas como referência foram [retiradas após revisão e autorização](docs/retirada-estrutura-gmais.md). Posteriormente, os 16 campos JSON do aplicativo foram [convertidos para armazenamento relacional](docs/api-v1/armazenamento-relacional.md), preservando os dados e as 19 tabelas originais e acrescentando cinco tabelas de detalhes necessárias. O banco atual contém 24 tabelas e 269 colunas.

Os medidores e as referências da frota agora usam [colunas normais graváveis](docs/colunas-simples-frotas.md). Os campos JSON foram removidos; não há mais projeções calculadas nem rotinas SQL dependentes de JSON. A normalização do armazenamento não importa dados do GMAIS nem conclui o mapeamento dos códigos oficiais do ERP.

**A API hospedada aguarda adaptação para essa estrutura.** O login verificado após a conversão respondeu HTTP 503. O site e o APK continuam com o contrato HTTP anterior. O responsável pela API precisa revisar seus modelos, consultas, gravações e migrations usando o [dicionário do modelo relacional](docs/api-v1/armazenamento-relacional.md). Não limpar filas, rascunhos ou recibos dos aparelhos durante a transição.

## Login e permissões

O aplicativo e o painel usam POST /api/v1/auth/login com o usuário e a senha cadastrados na API. O serviço devolve o token da sessão e o perfil do usuário. O bootstrap carrega frotas, locais, materiais, regras e modelos de checklist.

A equipe responsável pela API administra os acessos. Credenciais SQL e credenciais do aplicativo têm funções distintas. Senhas, tokens, chaves de assinatura e arquivos de conexão protegida devem permanecer fora do repositório.

## CORS

As seguintes origens foram verificadas em 26/11/2026 com preflight autorizado para login e bootstrap.

| Cliente | Origem |
| --- | --- |
| Site publicado | https://abencoada-agricola.github.io |
| Android de produção, com Capacitor | https://localhost |

O CORS usa a origem, composta de protocolo, domínio e porta, sem o caminho /App-Abencoada/. O provedor precisa permitir os métodos usados pelo contrato e os cabeçalhos Authorization e Content-Type.

O endereço local http://127.0.0.1:4173 depende de liberação própria para testar a API pelo navegador. A variante sqlEmulator usa http://localhost e depende de uma liberação diferente. O APK publicado usa https://localhost.

## Build local

Use Node.js 22 ou posterior. Para Android, configure JDK 21 e o Android SDK.

Execute os comandos na raiz do repositório.

```powershell
npm ci
$env:APP_BACKEND='api-v1'
$env:API_V1_URL='https://gmaiserp-api.gmais-sistemas.com.br'
$env:REQUIRE_HTTPS='true'
npm test
npm run build
npm run android:sync
```

O site é gerado em dist e a interface embarcada do Android em mobile-dist. A URL base é informada sem /docs e sem /api/v1. Os scripts acrescentam os caminhos de cada rota.

Para compilar localmente no caminho com acento, execute na pasta android.

```powershell
./gradlew.bat assembleDebug '-Pandroid.overridePathCheck=true'
```

As versões de distribuição são geradas pelo workflow assinado do GitHub. A numeração é definida por app-version.json e scripts/app-version.mjs. O nome exibido e o versionCode devem crescer sem usar os dígitos 1 ou 3.

## Publicação

O push na branch main executa a suíte de testes e publica o site pelo workflow pages.yml. Alterações de código do Android e dos arquivos monitorados executam android.yml, que gera o APK assinado e publica o download em Releases.

Os workflows adotam api-v1 e a URL pública por padrão. Caso existam variáveis do repositório, APP_BACKEND deve ser api-v1 e API_V1_URL deve apontar para a URL base oficial. REQUIRE_HTTPS é ativado nos builds publicados.

Uma atualização somente de documentação mantém o APK já publicado quando nenhum dos arquivos monitorados pelo workflow Android é alterado.

## Verificações realizadas

Em 27/11/2026, os testes físicos foram realizados em um Nothing Phone (1), Android 17, com a versão corrigida 2.0.82. Foram confirmados login online e offline, abastecimento manual e por QR Code, os três tipos de medidor, cálculo pela registradora, transferência, checklist com sete respostas, ocorrência com foto da galeria e foto capturada no app. Uma ocorrência criada sem internet chegou à API com o aplicativo em segundo plano. As duas pendências encontradas no início foram corrigidas com dados fictícios e enviadas, mantendo os registros.

A suíte automatizada completa, o teste de navegador com câmera simulada e quatro operações, a compilação assinada e quatro testes Android instrumentados também passaram. A versão de distribuição é definida pelo workflow; use o link de download no início deste documento.

### Limitação atual: Frente de Trabalho

A Frente de Trabalho deve vir do cadastro existente no GMAIS, indicado pelo usuário na tela [Local de Serviço](https://gmaisagro.gmais-sistemas.com.br/operacionais/agricola/prestacao-servicos/local-servico). A origem informada é outro banco no mesmo servidor. A API deverá consultá-la somente para leitura e fornecer códigos e descrições ao aplicativo; a seleção ficará associada ao abastecimento no APP_ABENCOADA.

O cliente atual oferece texto livre e a API pública retornou **422** para data.work_front. A consulta do catálogo na API e a seleção no aplicativo ainda precisam ser implementadas. O mapeamento do banco e da tabela/view fica com o responsável pela API. O [requisito de integração](docs/api-v1/README.md) registra a origem, o catálogo offline e a preservação das pendências.

Os testes foram feitos com registros fictícios no ambiente do aplicativo. A equivalência completa com a base anterior e a integração dos cadastros do GMAIS continuam dependendo de homologação específica.

## Preservação de registros offline

Mantenha rascunhos, registros pendentes e recibos ao atualizar o aplicativo. A troca de backend verifica a origem dos dados e pode bloquear o acesso para preservar uma fila antiga. Conclua a sincronização pelo ambiente original ou trate a pendência com o responsável antes de continuar.

## Documentação técnica

- [Padronização do banco com o GMAIS](docs/padronizacao-banco-gmais.md)
- [Histórico da criação estrutural](docs/migracao-padrao-gmais.md)
- [Retirada das tabelas vazias](docs/retirada-estrutura-gmais.md)
- [Colunas simples das frotas](docs/colunas-simples-frotas.md)
- [Dicionário do armazenamento relacional e adaptação da API](docs/api-v1/armazenamento-relacional.md)
- [Integração API v1](docs/api-v1/README.md)
- [Histórico de mudanças](docs/changes.md)
- [Desenvolvimento e validações](docs/development.md)
