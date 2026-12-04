# Textos de submissão · HackLab Glina 2026

## Nome do projeto

Fechamento Claro

## Resumo

O saldo de Clara subiu R$ 3.900. Ela aportou R$ 5.000. Ao separar o aporte, aparece a perda de R$ 1.100 na carteira. Fechamento Claro torna essa diferença visível, separa cinco causas e leva o leitor a cada registro. Se faltar uma fonte, preserva as conclusões que ainda podem ser comprovadas. A demo traz três carteiras fictícias com 12 meses cada.

Se o campo tiver pouco espaço, use a versão curta abaixo.

> Extrato mensal em reais e dólares. Separa aportes de ganhos e perdas, abre a origem de cada valor e avisa quando uma conclusão fica pendente.

## Links para os respectivos campos

| Campo do formulário | Endereço |
| --- | --- |
| Pitch em vídeo, com slides de apoio no mesmo endereço | https://leeunam.github.io/hacklab-glina-fechamento-claro/video.html |
| Repositório público com o código-fonte | https://github.com/leeunam/hacklab-glina-fechamento-claro |
| Demonstração que abre no navegador | https://leeunam.github.io/hacklab-glina-fechamento-claro/ |

## Detalhes do projeto

Abra a demo em Clara, novembro de 2026. O saldo passa de R$ 52.000 a R$ 55.900, equivalentes a US$ 11.180 no fechamento, com o caixa incluído. Ela aportou R$ 5.000 e perdeu R$ 1.100 na carteira. Abra uma linha em “Composição do mês” para ver a conta e as fontes datadas. Alterne perfil e mês para explorar 36 fechamentos fictícios, com ganhos e perdas.

Em “Conferência dos dados”, remova a cotação intermediária. O saldo e o resultado líquido continuam confirmados, enquanto a divisão entre ativo e câmbio fica pendente. No cenário separado de fluxo sem classificação, é possível confirmar o saldo, mas não quanto a carteira rendeu em dinheiro. A tarifa de R$ 100 continua consultável pela cobrança documentada nos dois casos. O resultado monetário já inclui a tarifa e não expressa rentabilidade percentual.

HTML, CSS e JavaScript nativos executam o cálculo e a interface no navegador. Passaram 61 testes. São 60 do motor, incluindo 36 fechamentos e 180 combinações de falhas simuladas, e um da interface, que percorre 108 estados em uma representação simulada da página. Os dados, a saída dos testes e as instruções para repeti-los com Node.js estão no repositório. A demo não incorpora pacotes externos, fontes remotas ou ativos gráficos de terceiros. O vídeo ilustrado dura 2 min 24 s, com arte original, voz sintética e legendas.

O possível uso seria um fechamento por plano, útil ao parceiro Glina e ao seu cliente. A integração não foi realizada. Compreensão em 30 segundos e redução do tempo de atendimento são hipóteses. Há um protocolo de comparação com um extrato convencional. Não há resultado de teste com pessoas nesta entrega.

## Declaração de uso de inteligência artificial

Usamos ChatGPT e Codex, com agentes da OpenAI, para estruturar a proposta, criar as bases fictícias, desenvolver e revisar cálculo e interface, escrever testes e produzir documentação e apresentação. O Gemini da Google, consultado pela interface web, recalculou o caso fictício de Clara e a variação com outra cotação intermediária, examinou os limites das evidências e sugeriu ajustes de redação. O pitch tem locução sintética em português brasileiro gerada com eSpeak NG. As explicações da demo seguem regras determinísticas, sem API de IA em execução. Não usamos dados reais de investidores.

## Versões compactas para campos com menos espaço

**Detalhes do projeto**

> Abra Clara, novembro de 2026. Compare variação do saldo (+R$ 3.900), aporte (+R$ 5.000) e resultado (−R$ 1.100). Toque em um efeito e confira a origem. Em “Conferência dos dados”, retire a cotação intermediária ou a classificação de um fluxo. HTML, CSS e JavaScript nativos, sem pacotes externos. Passaram 61 testes automatizados, sendo 60 do motor e um da interface. A demo inclui 36 fechamentos fictícios. Sem integração produtiva ou teste com pessoas. README com saídas e limitações.

**Uso de IA**

> ChatGPT e Codex apoiaram a criação, o cálculo, a interface, os testes e o pitch. O Gemini web revisou as contas e os limites das evidências. O vídeo usa voz sintética eSpeak NG. A demo não chama IA.

## Conferência antes do envio

- Confira se a equipe está com o desafio **D-03 · Extrato que qualquer um entende** registrado na plataforma.
- Na [área de Times](https://www.hacklabglina.com/times), abra **Meu projeto**. Preencha todos os campos, incluindo os três endereços diferentes, os detalhes e a declaração de IA.
- Abra cada endereço em janela anônima. A demo deve abrir diretamente e permitir navegar sem login, cadastro, download ou configuração. O pitch e o repositório devem abrir sem pedir permissão. Mantenha-os públicos até a divulgação do resultado.
- Salve e confira o selo **Projeto enviado**. Ter a página do GitHub ou salvar um rascunho sem o selo não conclui a entrega.
- A meta da equipe é **4 de dezembro de 2026, 23h30 de Brasília**. O [edital, itens 9.2 a 9.3](https://www.hacklabglina.com/assets/docs/Edital_Hacklab_Glina_2026.pdf?v=4), fixa o encerramento às **23h59** do mesmo dia. O horário registrado pelo portal prevalece.

