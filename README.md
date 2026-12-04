# Fechamento Claro

**Clara começou novembro com R$ 52.000 e terminou com R$ 55.900. Quanto ela ganhou?** O saldo cresceu R$ 3.900. Clara aportou R$ 5.000. Ao separar o aporte, aparece a perda de R$ 1.100 da carteira no mês, já com a tarifa. A demonstração começa nesse caso e permite conferir cada parcela nas linhas do extrato fictício.

[Abrir o extrato](https://leeunam.github.io/hacklab-glina-fechamento-claro/) · [Assistir ao pitch de 2 min 24 s](https://leeunam.github.io/hacklab-glina-fechamento-claro/video.html) · [Ver os slides](https://leeunam.github.io/hacklab-glina-fechamento-claro/pitch.html) · [Comparar com o extrato convencional](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-11&cenario=completo&modo=convencional)

Projeto para o **HackLab Glina 2026 · D-03, Extrato que qualquer um entende**. Cobre o extrato do nível médio do catálogo e acrescenta perguntas em português para o investidor. As três carteiras, os planos, suas cotações e seus documentos são inteiramente fictícios. A demo é educacional, sem cadastro ou conexão com investimentos reais.

## Um minuto para experimentar

1. No perfil **Clara Martins**, em **novembro de 2026**, leia o saldo e o resultado. O saldo de R$ 55.900 também aparece como US$ 11.180. As duas moedas representam o mesmo patrimônio, com o caixa incluído.
2. Em **Composição do mês**, abra a linha do câmbio. A memória leva aos preços e cotações datados. Volte ao extrato para conferir os outros quatro componentes.
3. Em **Conferência dos dados**, selecione **Sem cotação intermediária**. O saldo e a perda de R$ 1.100 continuam disponíveis. A separação entre o efeito do ativo e o do câmbio fica pendente. A tarifa de R$ 100 continua conferida no faturamento.
4. Experimente **Fluxo sem classificação**, um cenário separado. O saldo final de R$ 55.900 e a cobrança documentada continuam confirmados. A origem de um movimento precisa ser esclarecida antes de publicar o resultado líquido. Volte a **Dados completos** para restaurar o caso inicial.
5. Troque o perfil ou o período. Clara acumula recursos, Rafael alterna aportes e resgates e Helena faz retiradas frequentes. O histórico cobre **dezembro de 2025 a novembro de 2026** para cada pessoa, com 36 fechamentos ao todo.

Experimente também [Clara em outubro](https://leeunam.github.io/hacklab-glina-fechamento-claro/?perfil=clara&mes=2026-10&cenario=completo). Ela retirou R$ 2.550. Seu saldo caiu R$ 2.262 e a carteira ganhou R$ 288. Dos 36 fechamentos fictícios, 15 têm resultado líquido positivo e 21, negativo. Em seis o saldo sobe durante um mês de perda, e em sete ele cai durante um mês de ganho. Essas contagens descrevem apenas a base da demonstração.

## Pergunte ao extrato

Em **Perguntas**, escreva uma consulta ou use os exemplos. A resposta inclui o perfil, a competência e os registros usados. Em consultas com vários meses, selecione um fechamento para abrir os documentos daquela competência.

| Experimente com Clara em novembro de 2026 | Resposta que você pode conferir |
| --- | --- |
| **Quanto rendeu meu plano este ano?** | Perda monetária de R$ 430, acumulada de janeiro ao corte de novembro, com cobertura de 11 de 11 competências. |
| **Quanto paguei de taxas neste mês?** no cenário **Fluxo sem classificação** | R$ 100 em tarifas documentadas. O registro `FAT-CL-20261130-TA` continua consultável. |
| **Quanto o câmbio afetou meu resultado?** no cenário **Sem cotação intermediária** | A atribuição fica pendente. O extrato aponta a cotação esperada em 16/11, com identificador `FX-CL-20261116`. |

O mecanismo reconhece perguntas de escopo definido sobre saldo, resultado em dinheiro, efeitos de ativo e câmbio, aportes, resgates e tarifas. Ele soma competências somente quando tem cobertura suficiente e explica o motivo quando a consulta fica pendente. As perguntas são processadas no navegador. O painel consolidado e o controle de acesso de assessores previstos no nível difícil ficaram fora do escopo.

## Refaça o fechamento de Clara

| Componente | Evidência na base de demonstração | Efeito em reais |
| --- | --- | ---: |
| Ativo | As 100 cotas passam de US$ 100 para US$ 102. Com o dólar a R$ 5,20, a diferença vale 100 × US$ 2 × R$ 5,20/US$. | +R$ 1.040 |
| Câmbio | Com a cota a US$ 102, o dólar passa de R$ 5,20 para R$ 5,00. A diferença vale 100 × US$ 102 × (−R$ 0,20/US$). | −R$ 2.040 |
| Aporte | O registro `BAN-CL-20261130-AP` confirma o crédito na conta em 30/11. O dinheiro permanece em caixa. | +R$ 5.000 |
| Resgate | O extrato bancário completo do período `BANCO-CL-20261130` não contém retirada. | R$ 0 |
| Tarifa | A cobrança `FAT-CL-20261130-TA` corresponde ao débito lançado no plano. | −R$ 100 |
| **Variação do saldo** | **Soma dos cinco componentes.** | **+R$ 3.900** |

A carteira termina com **R$ 51.000 em cotas e R$ 4.900 em caixa**. Esse total confere com o saldo de R$ 55.900 da linha `EXT-CL-20261130`. Dividir o total pela cotação de fechamento de R$ 5,00 por dólar resulta em **US$ 11.180 equivalentes**. As cotas sozinhas valem US$ 10.200.

O resultado monetário no mês é **R$ 55.900 − R$ 52.000 − R$ 5.000 = −R$ 1.100**. De modo geral, subtraem-se os aportes e somam-se os valores absolutos dos resgates à variação do saldo. As tarifas internas já estão incluídas no patrimônio. A demo não anualiza esse resultado nem o apresenta como taxa de rentabilidade.

## O que cada conclusão precisa comprovar

| Pergunta | Evidência exigida | Se faltar |
| --- | --- | --- |
| Quanto tenho? | Saldo declarado no corte e conferência com a quantidade de cotas, preço, câmbio e caixa da mesma data. | O valor daquele corte perde a confirmação. |
| Quanto ganhei ou perdi? | Dois saldos confirmados e todos os fluxos externos do período identificados e confrontados com o extrato bancário. | A conclusão sobre o resultado fica pendente. Um movimento de origem incerta pode ser dinheiro do próprio investidor. |
| Quanto veio do ativo, do câmbio e da tarifa? | Preços e câmbio nas marcações, posição, registros de negociação e cobrança que sustentam a parcela correspondente. A soma das partes também precisa conferir. | A tela indica a pendência afetada. Outras informações sustentadas podem continuar visíveis. |

O fechamento usa [quatro conjuntos de tabelas fictícias](fixtures/) para distinguir o extrato de patrimônio e posição, as marcações de mercado, o lançamento operacional e os registros bancários e de faturamento. Cada registro usado na explicação tem identificador, data, conta e versão. O livro bancário com cobertura completa permite distinguir um resgate de R$ 0 de um dado ausente. Essas tabelas separam rotas de conferência dentro da simulação. Não são atestações de instituições independentes.

### Moeda, ordem dos cálculos e alcance

O ativo fictício tem preço em USD e o caixa é mantido em BRL. O motor calcula o valor da posição em reais em cada marcação do período. Entre duas marcações, aplica primeiro a variação do preço ao câmbio anterior. Em seguida, aplica o câmbio novo ao preço atualizado. A interação entre preço e câmbio fica no efeito cambial. A ordem é uma convenção explícita desta demonstração. Comparações com outra convenção podem produzir atribuições diferentes, mesmo com o mesmo saldo final.

Os valores monetários são guardados em centavos inteiros e as cotações têm quatro casas decimais. O valor da posição é arredondado ao centavo mais próximo, com empates afastados de zero. As parcelas são diferenças entre avaliações já arredondadas. Os três perfis públicos mantêm uma quantidade fixa de cotas. Fluxos externos entram ou saem do caixa em BRL.

**Por que faz sentido suspender a explicação se faltar apenas uma cotação?** Na marcação de 16/11, a cota de Clara valia US$ 101. Com o dólar registrado a R$ 5,20 naquele dia, os efeitos do ativo e do câmbio são +R$ 1.040 e −R$ 2.040 no mês. Se a cotação intermediária tivesse sido R$ 5,10, mantendo iguais todos os demais fatos, seriam +R$ 1.030 e −R$ 2.030. Os dois caminhos dão exatamente o mesmo saldo final e a mesma perda de R$ 1.100 após a tarifa. Os saldos das pontas, sozinhos, não distinguem essas causas.

## Reproduzir a demo e os testes

A banca pode usar o link público sem instalar nada. Para trabalhar em uma cópia local, sirva a raiz do repositório com um servidor estático que entregue módulos JavaScript. Por exemplo, com Python 3 disponível, execute `python3 -m http.server 8000` na pasta que contém `index.html` e abra [localhost na porta 8000](http://localhost:8000/).

Os testes usam o executor nativo do **Node.js 18 ou mais recente**. Na raiz, execute `npm test` ou `node tests/run.js`. Não é necessário instalar pacotes. Os testes rodam sobre a mesma implementação utilizada pela interface.

Em 4 de dezembro de 2026, a execução com **Node.js 22.22.1** registrou **75 testes aprovados e zero falhas**. Consulte a [saída completa do executor](docs/resultado-testes.tap). A suíte inclui 60 testes do motor de cálculo, um teste de integração para 108 estados do extrato e 14 testes para as perguntas, as fontes, a troca de cenário e os controles da interface. Os testes da interface usam um DOM simulado.

Também foi feita uma verificação de funcionamento no navegador, no endereço público HTTPS. O caso de Clara abriu, a memória do câmbio mostrou os registros e as duas simulações de pendência responderam. Essa verificação de navegação é separada tanto dos testes do motor quanto do protocolo com leitores.

Os testes do motor cobrem os 36 fechamentos, os gabaritos de Clara e Rafael, a continuidade dos saldos, arredondamentos e duas histórias em que o mesmo saldo final admite explicações diferentes. Cinco testes percorrem todos os 36 registros para simular **180 variações com falha**. As 180 variações e os 108 estados são iterações dentro da suíte. Essas verificações não medem a compreensão de quem lê o extrato.

| Falha simulada em cada um dos 36 fechamentos | Comportamento verificado |
| --- | --- |
| Falta a cotação intermediária ou ela é de outra data. | Mantém saldo e resultado líquido. Atribuição do ativo e do câmbio fica pendente. São dois grupos separados de 36 variações. |
| Um movimento pode ser externo e sua origem não está confirmada. | Mantém os saldos, suspende resultado líquido e atribuição. |
| Um lançamento operacional é duplicado. | Rejeita a duplicata. O efeito sobre o resultado líquido depende de ser fluxo externo ou cobrança interna. |
| O saldo final declarado diverge em R$ 0,01 da posição mais caixa. | Retira a confirmação do saldo final e conserva a última posição confirmada, com sua data. |

| Arquivo | Para que serve |
| --- | --- |
| [index.html](index.html), [styles.css](styles.css) e [app.js](app.js) | Tela interativa, histórico, comparador de leitura e detalhes das fontes. |
| [data.js](data.js) e [fixtures/](fixtures/) | Perfis, documentos e marcações sintéticas para as 36 combinações de perfil e mês. |
| [engine.js](engine.js) | Verificação de origem, cálculo por intervalo e decisão sobre os valores publicáveis. |
| [questions.js](questions.js), [questions-ui.js](questions-ui.js) e [questions.css](questions.css) | Interpretação das perguntas, consulta aos fechamentos e navegação pelas fontes da resposta. |
| [tests/engine.test.js](tests/engine.test.js), [tests/ui.test.js](tests/ui.test.js) e [saída dos testes](docs/resultado-testes.tap) | Casos de verificação do motor e da interface, com as contagens observadas. |
| [video.html](video.html), [vídeo MP4](docs/fechamento-claro-pitch.mp4) e [legendas](docs/fechamento-claro-pitch.vtt) | Pitch de 2 min 23,9 s, com cenas ilustradas e locução sintética em português. A interação com o extrato está no link da demo. |
| [pitch.html](pitch.html) e [roteiro editável](docs/pitch.md) | Apresentação navegável e roteiro para demonstrar o aplicativo. |
| [Protocolo de compreensão](docs/teste-de-compreensao.md) e [ficha vazia](docs/registro-compreensao.csv) | Comparação planejada com extrato convencional, perguntas, gabarito, ordem alternada e registro de respostas. |

## O que falta validar

A meta do desafio é entender o mês em até 30 segundos. **Não há resultado de teste com pessoas nesta entrega.** O [protocolo](docs/teste-de-compreensao.md) compara o resumo com um extrato convencional que apresenta as mesmas informações. A medida principal é a fração de leitores que acerta saldo, ganho ou perda e motivo da diferença dentro do tempo. Ele também mede se uma pessoa identifica o que ficou pendente sem perder de vista o saldo confirmado.

A [Glina descreve](https://glina.tech/#access) um fluxo em que parceiro e cliente acompanham a posição do plano. Propomos testar o fechamento mensal nesse ponto. A demo não usa a infraestrutura da Glina e não oferece acesso real por perfil, conexão com agentes de mercado, aconselhamento, relatório fiscal ou execução de ordens. Para um piloto, o parceiro precisaria definir corte, convenção de cálculo, permissões e quem corrige uma fonte com problema. Mediríamos acertos na primeira leitura, minutos de atendimento por mil planos e tempo de revisão de pendências. Adoção, economia e demanda comercial ainda são desconhecidas.

## Créditos, fontes e uso de IA

- **Projeto e materiais.** Interface, ícones vetoriais, textos, dados e testes foram produzidos para esta demonstração. A área de perguntas usa a mascote Lina do kit distribuído e autorizado pela Glina para o evento. O navegador usa fontes instaladas no dispositivo. O código, os dados, os slides, o roteiro e as legendas editáveis acompanham o repositório. [Crédito do kit](assets/README.md) · [Edital oficial](https://www.hacklabglina.com/assets/docs/Edital_Hacklab_Glina_2026.pdf?v=4)
- **Produção do vídeo.** O pitch usa quadros ilustrados do projeto, som de abertura sintetizado e narração em português brasileiro feita localmente no [eSpeak NG](https://github.com/espeak-ng/espeak-ng). [Pillow](https://python-pillow.org/) e [GStreamer](https://gstreamer.freedesktop.org/) foram usados na produção dos quadros e na montagem do MP4. Distribuímos a mídia final, o pôster e as legendas. O aplicativo e o repositório não incorporam código dessas ferramentas, músicas, clipes externos ou imitação de uma voz real.
- **Fontes de contexto.** [Catálogo oficial, D-03, páginas 7 a 9](https://www.hacklabglina.com/assets/docs/desafios-v3.pdf?v=3) e [apresentação institucional da Glina](https://glina.tech/). Os valores de preços, tarifas e câmbio da demo foram criados pelo projeto e não são séries de mercado.
- **Inteligência artificial.** ChatGPT e Codex, com agentes da OpenAI, auxiliaram no planejamento, na criação dos dados fictícios, no desenvolvimento e revisão do cálculo e da interface, nos testes e na elaboração da documentação e da apresentação. Em uma consulta separada pela interface web, o Gemini da Google revisou a diferença entre +R$ 3.900 de saldo e −R$ 1.100 de resultado no caso fictício de Clara e sugeriu dois ajustes de redação da interface. O texto exibido na demo é produzido por regras condicionais a partir dos resultados verificados. Nenhum modelo de linguagem é chamado em tempo de execução.
