<img src="android/app/src/main/res/mipmap-xxxhdpi/ic_launcher.png" alt="Ícone do App Abençoada" width="120" height="120">

# App Abençoada

Aplicativo para registrar **abastecimentos, transferências, ocorrências com fotos e checklists das frotas**, com painel web para gestão e consulta.

Funciona em **Android 8.0 (Oreo) ou superior**, em celulares e tablets. O primeiro login exige internet. Depois, o app mantém a conta conectada e reabre no menu, inclusive offline. Se usar **Sair**, pode entrar novamente sem rede com a conta e a senha já validadas no aparelho. Os registros ficam salvos e são enviados quando a conexão e a autorização permitem; **Registro enviado** confirma o recebimento pelo servidor.

## Acessos

- [Painel web](https://abencoada-agricola.github.io/App-Abencoada/)
- [APK Android](https://github.com/abencoada-agricola/App-Abencoada/releases/latest/download/abencoada.apk)
- [Documentação da API](https://gmaiserp-api.gmais-sistemas.com.br/docs)

## Funções principais

| Função | Para que serve |
| --- | --- |
| Abastecimento | Informa frota, local, material, frente de trabalho opcional, litros e medidores aplicáveis: KM, horas do motor e do elevador. |
| Transferência | Registra o local atual, a leitura final da registradora e o novo local, calculando os litros desde a leitura anterior. |
| Ocorrência | Envia uma observação ou problema, com foto opcional da câmera ou galeria. Não exige selecionar frota, local ou material. |
| Checklist | Identifica a frota e responde às perguntas configuradas, classificando cada item como perfeito, atenção ou crítico. |
| Trabalho offline | Preserva rascunhos e registros pendentes no aparelho e tenta enviá-los novamente, evitando duplicação. |
| Painel web | Consulta históricos, indicadores, filtros e relatórios; acompanha ocorrências e checklists; administra perguntas, providências e permissões do app. |

As funções disponíveis dependem das permissões da conta. Checklist também depende de estar habilitado e ter perguntas configuradas para a frota.

## Comunicação entre app, site e banco

O banco definido é o **SQL Server / APP_ABENCOADA**. Android e site usam a mesma **API HTTPS**; o site consulta os registros recebidos do app por essa API. Celulares e navegadores não acessam o SQL diretamente.

```mermaid
flowchart TD
    APP["App Android"] <-->|"Rascunhos e registros offline"| FILA["Armazenamento no aparelho"]
    APP <-->|"HTTPS: login, catálogos, envios e recibos"| API["API do sistema"]
    SITE["Painel web no GitHub Pages"] <-->|"HTTPS: consultas e gestão"| API
    API <-->|"Leituras e gravações"| SQL[("SQL Server / APP_ABENCOADA")]
    GMAIS[("GMAIS_ABENCOADA")] -.->|"Cadastros oficiais: integração a concluir"| API
    API -.->|"Fotos: integração a concluir"| S3["Armazenamento S3"]
```

O desenho mostra a arquitetura da integração completa. Os clientes já usam a API; a implementação externa deve seguir o contrato atual e ser homologada. As ligações tracejadas indicam integrações a concluir: **GMAIS** como origem dos cadastros oficiais de usuários, frotas, materiais e locais; **S3** como destino das fotos, sem armazenar imagens no SQL.

Sem internet, o Android guarda os lançamentos. Ao reconectar, envia cada registro e aguarda o recibo da API. Depois de recebido, o registro pode ser consultado no site conforme as permissões do usuário. Não apague os dados do app para resolver uma pendência.

## Botões e telas

<details>
<summary><strong>Aplicativo Android — funções de cada botão</strong></summary>

### Acesso e navegação

| Botão ou indicação | O que faz |
| --- | --- |
| Entrar | Valida usuário e senha na API. Sem rede, permite desbloquear a conta previamente validada no aparelho. |
| Ícone de olho | Mostra ou oculta a senha digitada. |
| Salvar senha | Aparece quando a API exige trocar uma senha temporária; confirma a nova senha e pede novo login. |
| Sair | Encerra voluntariamente a retomada automática e fecha o acesso visível e volta ao login, preservando rascunhos, fila e acesso offline criptografado. |
| Validar envio / Voltar ao aplicativo | Valida a autorização de envio com internet quando necessária, ou volta ao uso local sem encerrar a conta. |
| Trocar local / material / frente | Na tela inicial, abre a seleção dos códigos e da frente para os próximos lançamentos. |
| Salvar seleção | Aplica a escolha e volta ao menu, sem alterar registros já pendentes. |
| Abastecimento | Inicia o lançamento de combustível para uma frota. |
| Transferência | Abre o fechamento da registradora do local atual e a indicação do novo local. |
| Checklist | Abre a identificação da frota para responder ao questionário. |
| Ocorrência no cabeçalho | Abre o formulário de observação e foto, inclusive durante outra operação. |
| Continuar | Confirma os códigos solicitados naquela tela e avança. Local e material são pedidos no abastecimento e na transferência; checklist e ocorrência não exigem essa etapa. |
| Voltar | Sai da ocorrência e retorna à tela em que ela foi aberta. |
| Voltar ao menu | Retorna às funções principais. Rascunhos já salvos no aparelho permanecem disponíveis. |
| Conectado / Sem conexão / Enviando | Mostra a situação da comunicação e do envio. |

### Abastecimento e transferência

| Botão | O que faz |
| --- | --- |
| QR Code | Escolhe o abastecimento pela registradora: identifica a frota e calcula os litros pela diferença entre a leitura final e a anterior. Também permite digitar o código da frota. |
| Abrir câmera | Abre o leitor de QR Code da frota. |
| Digitar dados do abastecimento | Escolhe a entrada manual: informa o código da frota, os medidores aplicáveis e os litros diretamente. |
| Selecionar frota | Busca a frota pelo código informado no catálogo disponível no aparelho. |
| Alterar local / frente | Reabre o local, material e frente de trabalho do abastecimento, preservando os demais dados da correção ou rascunho. |
| Salvar abastecimento | Valida os dados e salva o lançamento na fila do aparelho para envio. |
| Corrigir e enviar | Salva a correção de um abastecimento devolvido para revisão, mantendo sua identificação de envio. |
| Confirmar transferência | Salva o local atual, a leitura final e o novo local na fila para envio. |

### Ocorrência e foto

| Botão | O que faz |
| --- | --- |
| Adicionar foto | Abre a câmera para anexar uma foto à ocorrência. |
| Tirar foto | Captura a imagem exibida na câmera. |
| Cancelar | Fecha a câmera sem anexar uma nova foto. |
| Galeria | Permite escolher uma imagem já existente no aparelho. |
| Remover foto | Retira a imagem anexada ao rascunho da ocorrência. |
| Salvar ocorrência | Salva a observação e a foto, quando anexada, na fila para envio. |

### Checklist e pendências

| Botão ou indicação | O que faz |
| --- | --- |
| Ler QR Code | Identifica a frota para abrir suas perguntas de checklist. |
| Digite a frota | Mostra o campo para informar o código da frota manualmente. |
| Perfeito / Atenção / Crítico | Registra a situação de cada item do checklist. Todas as perguntas precisam de resposta. |
| Enviar checklist | Salva as respostas e a versão das perguntas na fila do aparelho e inicia a tentativa de envio. |
| Enviar, em Aguardando envio | Tenta sincronizar os registros pendentes; respeita bloqueios e intervalos de nova tentativa. |
| Conferir e corrigir | Reabre um registro recusado para revisão quando a correção é permitida. Envios ainda sem confirmação não são alterados livremente. |
| Salvo no aparelho | O registro está guardado localmente e aguarda envio; ainda não confirma gravação no servidor. |
| Registro enviado | A API confirmou o recebimento do registro. |

</details>

<details>
<summary><strong>Painel web — funções das telas e dos botões</strong></summary>

O painel é destinado à gestão. A captura dos quatro tipos de registro acontece no aplicativo Android; as consultas e ações abaixo dependem da autorização do usuário e da implementação da API.

| Tela ou botão | O que faz |
| --- | --- |
| Entrar / Sair | Inicia ou encerra a sessão do painel. |
| Visão geral | Apresenta volumes, quantidade de abastecimentos, gráficos, médias e registros recentes. |
| Período | Altera o intervalo utilizado nos indicadores da visão geral. |
| Abastecimentos | Lista o histórico de combustível e permite consultar cada lançamento. |
| Transferências / Ocorrências | Exibe os movimentos e as observações recebidas, com consulta de detalhes e foto quando disponível. |
| Pesquisa e filtros | Selecionam registros por frota, operador, datas e situação, conforme a tela. |
| Limpar filtros | Retira os filtros de transferências ou ocorrências e volta a mostrar a listagem completa disponível. |
| Detalhes / Ver abastecimentos / Ver todas | Abrem o registro, o histórico da frota ou a listagem correspondente. |
| Exportar | Baixa os abastecimentos selecionados em CSV, para uso em planilhas. |
| Imprimir | Abre a impressão do relatório de abastecimentos. |
| Frotas | Consulta códigos, nomes, modelos, medidores, capacidade e histórico das frotas fornecidas ao app. |
| Gerar QR Code | Mostra o QR da frota para identificação no Android. |
| Baixar QR Code / Imprimir etiqueta | Salva a imagem do QR ou imprime a etiqueta daquela frota. |
| Imprimir QR Codes | Prepara as etiquetas das frotas ativas. |
| Checklist / Checklists recebidos | Consulta questionários respondidos e itens que exigem atenção. |
| Ver itens em aberto / Itens críticos / Itens de atenção | Abrem ou filtram os problemas de checklist que ainda não têm providência registrada. |
| Todos | Retira a seleção por tipo de item pendente no checklist. |
| Ver respostas | Abre as respostas e as providências de um checklist. |
| Baixar PDF | Gera o relatório do checklist selecionado. |
| Configurar perguntas | Abre o questionário de cada frota. |
| Copiar | Carrega perguntas de outra frota no editor; a cópia precisa ser salva. |
| Adicionar pergunta / Remover | Inclui ou retira uma pergunta no editor do questionário. Não apaga respostas históricas. |
| Salvar perguntas | Publica uma nova versão do questionário, preservando os checklists já respondidos. |
| Registrar troca / serviço | Abre o registro de uma providência para um item com atenção ou crítico. |
| Marcar como resolvido | Grava o serviço informado, seu responsável e a data da resolução. |
| Configurações / Salvar regras | Consulta as regras e salva a opção de permitir datas futuras. A conferência de medidores aparece como consulta no cliente atual. |
| Permissões / Salvar permissões | Ajusta o perfil e as funções específicas do app para uma conta, conforme a autorização. Não altera o cadastro oficial do ERP. |
| Sino de notificações | Mostra avisos de novos registros recebidos. |
| Ativar aviso do navegador | Solicita permissão para exibir notificações no navegador. |
| Ver pendências / Sincronizar agora | Consulta pendências preservadas naquele navegador ou atualiza os dados do painel. Não envia a fila de um celular à distância. |
| Excluir registro / Confirmar exclusão | Retira uma operação das listas e totais mediante motivo, preservando seu histórico. |
| Excluídos / Restaurar | Consulta operações excluídas e permite restaurá-las quando autorizado. |
| Fechar ou X | Fecha a janela de detalhes ou de configuração. |

Usuários, frotas e materiais oficiais serão mantidos na origem GMAIS. O painel não oferece um segundo cadastro mestre desses dados.

</details>
