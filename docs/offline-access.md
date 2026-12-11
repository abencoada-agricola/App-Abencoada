# Acesso persistente e uso offline

## Entrar e reabrir

O primeiro login precisa de internet para a API validar a conta e fornecer o catálogo. Depois dessa validação, o Android lembra o acesso e volta diretamente ao menu ao reabrir, inclusive sem internet. Não existe logout local por tempo de inatividade ou prazo de 30 dias. Alternar para câmera, QR ou outro aplicativo não encerra o acesso.

**Sair** é uma ação explícita: fecha a conta visível e remove a retomada automática. Mantém o cache criptografado, os rascunhos e a fila. A mesma pessoa pode entrar novamente sem internet com o usuário e a senha da última validação online. Outra conta não pode assumir os registros pendentes da conta original.

Instalações atualizadas que ainda não possuam a chave lembrada precisam entrar uma vez. Se já houver cache offline válido, essa entrada pode acontecer sem internet. Limpar os dados ou reinstalar o app remove o armazenamento local e não deve ser usado para corrigir sincronização.

## Sessão do app e autorização de envio

O acesso local é separado da validade do token da API. Sem rede, os lançamentos são guardados no aparelho. Ao reconectar, o cliente tenta enviar e só confirma depois de conferir o recibo do servidor.

Se o token de envio expirar ou a API responder 401, o app continua aberto com seus dados e mostra **Validar envio**. Esse botão abre uma validação explícita com internet; **Voltar ao aplicativo** retorna ao uso local. A fila permanece intacta. Uma resposta de credenciais inválidas no formulário de login não autoriza entrar pelo cache como alternativa; mudança de senha e recusa explícita mantêm a exigência de validar a conta.

Não foi adicionada uma rota de renovação automática nem armazenada a senha para reenviá-la. A API continua decidindo validade, revogação, permissões e aceitação das operações. Renovação transparente de tokens exige um contrato de servidor correspondente. Uma recusa de envio não é convertida em sucesso nem remove registros do aparelho.

O Android mantém sua fila nativa criptografada. Recibos do envio em segundo plano continuam sendo conferidos mesmo quando o token da interface precisa de validação. Uma credencial de dispositivo válida pode seguir enviando conforme a autorização do servidor; sua expiração também precisa ser regularizada. Permissão de notificações e economia de bateria continuam sob controle do Android.

## Seleção inicial da operação

O menu mostra **Local de abastecimento**, **Material** e **Frente de trabalho**, com o botão **Trocar local / material / frente**. A opção aparece para quem pode abastecer ou transferir. **Salvar seleção** aplica a escolha e retorna ao menu, inclusive offline. A seleção permanece ao reabrir e nas próximas entradas da mesma conta.

A troca vale para os próximos lançamentos. Não reescreve o conteúdo dos registros já capturados, não altera seus IDs e não descarta rascunhos. A correção de uma pendência continua usando seu próprio contexto original. Checklist e ocorrência continuam independentes dessa seleção.

## Proteção do armazenamento

`LocalAccess` deriva uma chave AES-GCM de 256 bits com PBKDF2-HMAC-SHA256, salt aleatório e 600000 iterações. A senha não é gravada. Sessão e catálogo permanecem criptografados, com IV aleatório e vínculo autenticado à identidade da conta.

Para lembrar o acesso entre reinícios, IndexedDB guarda uma referência `CryptoKey` não exportável em `remembered-access`, vinculada ao mesmo perfil. Não há exportação da chave para texto ou JSON. A retomada exige cache criptografado íntegro, perfil correspondente e conexão compatível. Isso permite continuar usando o aparelho já autorizado; não representa proteção contra quem controle o sistema operacional ou consiga executar código dentro da origem do aplicativo.

A habilitação inicial grava perfil, sessão cifrada e referência da chave na mesma transação. Falha de armazenamento preserva o perfil anterior. **Sair** remove a referência de retomada e libera a chave de memória após as gravações em andamento. Cinco senhas incorretas continuam impondo espera local de um minuto, sem apagar os registros.

## Verificação

Os testes locais cobrem senha correta/incorreta, recusa explícita, chave não exportável, cache adulterado, retomada depois de longo período, saída voluntária, reentrada offline, falta de armazenamento e isolamento de contas.

O teste de navegador usa somente dados fictícios e API sintética. Confere reinício completo do processo com perfil persistido em disco, reabertura sem rede e sem novo login, pausa de envio por token expirado, os quatro tipos de operação e troca da seleção com fila pendente intacta. As telas são conferidas em 360 × 640 e 412 × 915. Isso não substitui a homologação da API externa e do Android físico.
