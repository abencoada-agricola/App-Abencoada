# Modelo conjunto do GMAIS e do aplicativo

O GMAIS é a origem oficial dos cadastros. O APP_ABENCOADA é complementar, com **21 tabelas e 233 campos**, e mantém referências necessárias, operações, histórico e controles próprios. A sincronização e a autenticação oficial precisam ser implementadas pelo responsável pela API; não estão ativadas por estes documentos.

| Informação | Regra |
| --- | --- |
| Usuários, frotas, materiais e locais | Receber pela interface ERP autorizada, com origem de cada campo, chave, escopo e política de atualização definidos. O cliente API v1 não cria ou edita esses cadastros. |
| Acesso oficial | Definir mecanismo de autenticação e bloqueio. Não copiar senhas, presumir algoritmo ou substituir UUID pelo código numérico ERP. |
| Perfil e permissões do app | Complemento local para as quatro funções, administrável no painel com autorização e auditoria; não pode ampliar o escopo oficial do ERP. |
| Abastecimentos, transferências, ocorrências e checklists | Operações próprias do app, confirmadas com recibos e histórico. Enviar esses movimentos ao ERP exige uma interface futura separada. |
| Modelos de checklist, regras e providências | Configuração e acompanhamento do app; preservar versões e textos respondidos. |
| Fotos de ocorrência | Arquivos no S3, com vínculo à operação coordenado pela API; não armazenar conteúdo nem criar tabela de fotos no SQL nesta etapa. |

Definir a chave completa por empresa/filial/código, a correspondência com IDs existentes e a origem dos medidores/capacidade. Códigos repetidos em escopos diferentes não podem se misturar. Se forem necessários novos campos de vínculo, especificar uma migração aditiva antes de ativar a integração.

Uma atualização parcial, página ausente ou indisponibilidade do ERP não é exclusão de cadastro. Inativação deve preservar históricos e ter regra para sessões, dispositivos e comandos capturados offline. Não alterar IDs ou limpar filas para forçar a transição.

As estruturas ERP citadas no [padrão de construção](../padrao-gmais/padrao-construcao.md) são referências estruturais, não autorização de carga nem comprovação do algoritmo de login. Não alterar o GMAIS nem trazer dados reais sem uma interface e autorização específicas.

Veja o [funcionamento completo da API](funcionamento-completo-api.md), o [guia de adaptação](guia-adaptacao-api-20261211.md) e o [mapa atual](mapeamento-persistencia-20261210.json).
