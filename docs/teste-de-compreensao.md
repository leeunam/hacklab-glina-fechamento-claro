# A pessoa consegue explicar o mês em 30 segundos?

**Ainda não há resultado humano.** O protocolo está preparado, sem sessões registradas. As três carteiras usadas na demonstração são fictícias. Um teste de software não conta como participante.

## O que a comparação isola

As duas versões mostram os mesmos valores, as mesmas cinco categorias e acesso aos registros que os originaram. O Fechamento Claro acrescenta um resumo que explica a relação entre aporte, variação do saldo e resultado do investimento. A pergunta é se esse destaque ajuda um leitor iniciante a responder com precisão logo na primeira leitura. O extrato convencional foi construído aqui para a comparação. O teste não mede vantagem sobre um produto específico de mercado.

Compare A (extrato convencional) e B (Fechamento Claro) no mesmo dispositivo e com o mesmo tamanho de tela. Use duas carteiras distintas, X e Y, ambas de novembro de 2026. Prepare as quatro abas antes da sessão. As condições abaixo usam a [demonstração pública](https://leeunam.github.io/hacklab-glina-fechamento-claro/).

| Caso | A · convencional | B · Fechamento Claro |
| --- | --- | --- |
| X · Clara | [Abrir AX](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-11&cenario=completo&modo=convencional) | [Abrir BX](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-11&cenario=completo) |
| Y · Rafael | [Abrir AY](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=rafael&mes=2026-11&cenario=completo&modo=convencional) | [Abrir BY](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=rafael&mes=2026-11&cenario=completo) |

## Roteiro de seis minutos

1. Convide pessoas de fora da equipe que leem extratos, preferencialmente incluindo quem tem pouca familiaridade com investimentos em outra moeda. Obtenha concordância, explique que a tela está sendo testada e que é possível interromper. Use somente a demonstração fictícia. Não peça nome, e-mail ou informação financeira. Não grave a pessoa.
2. Escreva as quatro sequências da tabela abaixo em cartões. Em cada grupo de quatro participantes, embaralhe os cartões e retire um por participante. Com três pessoas é possível obter uma observação exploratória, com a ordem e o caso incompletamente equilibrados.
3. Antes de mostrar cada tela, entregue as mesmas três perguntas abaixo. Mostre a tela com os dados completos e inicie o cronômetro quando ela estiver legível. Não aponte os campos. Não confirme respostas até terminar as duas rodadas. A pessoa pode deixar de responder.
4. Registre as respostas dadas até 30 s, o tempo até a última dessas respostas e, separadamente, as respostas posteriores, com limite de 60 s por tela. Preserve as respostas incorretas. Execute a segunda rodada com outro caso e outra versão.
5. Só depois faça o teste de pendência. Pergunte no final qual frase ou número mais confundiu e por quê. Registre apenas observações sem dados identificadores.

| Cartão | Primeira rodada | Segunda rodada |
| --- | --- | --- |
| 1 | AX | BY |
| 2 | BX | AY |
| 3 | AY | BX |
| 4 | BY | AX |

### Perguntas mostradas antes de cada tela

1. Quantos reais essa pessoa tinha no fim do mês?
2. Sem contar o dinheiro que ela própria colocou ou retirou, quanto ganhou ou perdeu, em reais?
3. O que explica a diferença entre a variação do saldo e o resultado da carteira nesse mês?

### Gabarito do facilitador

| Resposta | X · Clara | Y · Rafael |
| --- | --- | --- |
| Saldo em reais | R$ 55.900 | R$ 37.852 |
| Resultado líquido | Perdeu R$ 1.100 | Perdeu R$ 785 |
| Explicação | O aporte de R$ 5.000 foi maior que a perda. | O aporte de R$ 2.500 foi maior que a perda. |

Para as perguntas 1 e 2, exija o valor correto. Para a 2, exija também o sentido correto. Na 3, aceite em palavras próprias que o depósito do investidor compensou a perda. Não exija o valor do aporte. Se a pessoa equiparar o aumento do saldo ao ganho do investimento, marque explicitamente essa confusão. Adivinhar apenas o sinal da segunda resposta não é suficiente.

## Pendência e trilha de origem

1. Abra [Clara sem a cotação intermediária](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-11&cenario=sem-cotacao). Pergunte “O que você consegue afirmar sobre o mês? Qual parte ainda não dá para explicar?” O saldo de R$ 55.900 e a perda de R$ 1.100 continuam sustentados. A divisão da variação entre cota e câmbio está pendente. Dizer que todo o mês está indisponível conta como erro.
2. Abra [Clara com um fluxo sem classificação](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-11&cenario=fluxo-sem-classe). Pergunte o mesmo. O saldo continua sustentado. O movimento pode ser externo, impedindo afirmar o resultado líquido e sua explicação. Registrar se a pessoa atribui uma perda certa mesmo com a pendência.
3. Restabeleça o caso completo. Peça para localizar os registros que sustentam o efeito cambial de −R$ 2.040. Registre se conseguiu sem ajuda e o tempo. Apure as tarefas desta seção separadamente da leitura em 30 s.

Uma verificação complementar pode usar [Clara em outubro de 2026](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-10&cenario=completo). Ela ganhou R$ 288 e resgatou R$ 2.550. O saldo caiu R$ 2.262. Esse exemplo ajuda a detectar quem passou a responder “perda” por hábito. Não o misture aos resultados das duas rodadas principais.

## Como registrar e interpretar

As fichas de [leitura em 30 segundos](registro-compreensao.csv) e de [pendências e busca da origem](registro-pendencias.csv) estão vazias, separadas da base fictícia. Na primeira, uma linha corresponde a uma exposição. Na segunda, uma linha corresponde ao conjunto de tarefas complementares de uma pessoa. Use identificadores como P01. Preserve as respostas originais sem nomes e registre os acertos como 0 ou 1. Se a pessoa sair, marque a rodada incompleta e explique se entrou no denominador. Nunca substitua respostas faltantes por zero segundos.

A medida principal é **número de participantes que acertam as três respostas em até 30 s sobre número de participantes expostos àquela versão**. Divulgue também os tempos e acertos por participante e por tela, quantos confundiram saldo com ganho e as respostas às duas pendências. Conte separadamente os acertos alcançados entre 31 s e 60 s. Informe o número de participantes, a ordem aplicada, o tipo de aparelho e os limites da amostra.

Uma primeira rodada com três ou quatro pessoas serve para encontrar defeitos. Para decidir ajustes, observe se pelo menos duas pessoas corrigem um erro na versão B e se aparece algum erro novo. Se a versão convencional já funciona bem, investigue tempo, leitura de pendências e facilidade de conferir a origem antes de atribuir ganho ao resumo. Mesmo com a ordem alternada, familiarização, pequena amostra e dois casos com o mesmo sentido limitam a conclusão. Um piloto maior deve acrescentar meses de ganho, resgate, ausência de fluxo e comportamento normal.

## Piloto proposto com um parceiro

Em dois ou três fechamentos, medir o tempo de atendimento das dúvidas sobre extrato por mil planos com relatório, a proporção de respostas corretas em até 30 s e o número de pendências indevidas por cem relatórios revisados. Antes da integração, combinar fonte e horário de corte de posições, caixa, fluxos e câmbio, permissões por plano e quem corrige um documento incompleto. A taxa de chamados, o público alcançado, a economia e o interesse comercial da Glina permanecem desconhecidos.

Compare o atendimento poupado com o novo trabalho de revisar fontes. Num exemplo puramente ilustrativo, evitar 50 contatos de seis minutos liberaria 300 minutos. Se 50 pendências exigissem oito minutos de revisão cada, isso consumiria 400 minutos. O parceiro teria 100 minutos a mais de trabalho naquele fechamento. Esse cálculo mostra por que satisfação e volume de chamados, sozinhos, não demonstram economia.
