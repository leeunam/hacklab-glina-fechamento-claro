# Fechamento Claro · texto para os slides

Os slides funcionam sozinhos caso a banca os abra sem áudio. Preços, pessoas e registros são fictícios. Os detalhes do cálculo podem ficar na demo e no README.

## 1 · Clara ganhou R$ 3.900?

**Saldo no início do mês** · R$ 52.000  
**Saldo no fim do mês** · R$ 55.900  
Clara acompanha uma carteira em dólar, mas lê o extrato em reais.

Fechamento Claro · HackLab Glina 2026 · D-03 · novembro de 2026 · dados fictícios

## 2 · Clara colocou R$ 5.000. A carteira perdeu R$ 1.100.

| O que mudou | Em reais |
| --- | ---: |
| Entrou dinheiro de Clara | +5.000 |
| Resultado da carteira, após a taxa | −1.100 |
| Variação do saldo | +3.900 |

No fim do mês, o patrimônio de R$ 55.900 equivalia a US$ 11.180. O valor inclui o caixa de Clara.

## 3 · De onde vieram os R$ 1.100 de perda?

| Componente | Efeito em reais |
| --- | ---: |
| Preço das cotas | +1.040 |
| Preço do dólar | −2.040 |
| Aporte | +5.000 |
| Resgate | 0 |
| Taxa | −100 |

Uma linha pode ser aberta até o documento de origem. A cota passou de US$ 100 a US$ 102. O dólar passou de R$ 5,20 a R$ 5,00. Em cada intervalo, o cálculo mede o efeito do preço da cota primeiro. A soma dos cinco efeitos é +R$ 3.900.

## 4 · Até onde os registros permitem responder?

| Evidência na demo | Saldo final | Resultado líquido | Quanto veio do ativo e do câmbio |
| --- | ---: | ---: | --- |
| Documentos completos | R$ 55.900 | −R$ 1.100 | +R$ 1.040 e −R$ 2.040 |
| Falta a cotação intermediária | R$ 55.900 | −R$ 1.100 | Separação pendente |
| A origem de um fluxo é incerta | R$ 55.900 | Pendente | Explicação pendente |

A cada cenário, a tela identifica a pendência e conserva o que ainda pode ser comprovado. A tarifa de R$ 100 continua visível nos dois cenários de falha porque a cobrança está documentada.

## 5 · O que se consegue testar hoje?

**3 perfis × 12 meses = 36 fechamentos fictícios.** A banca pode escolher um mês, refazer as contas pelas fontes e experimentar as duas pendências acima.

**61 testes automatizados aprovados.** São 60 do motor e um da interface. Cinco dos testes do motor injetam falhas nos 36 fechamentos, totalizando 180 variações sintéticas. O teste da interface percorre 108 estados em uma representação simulada da página.

**Compreensão em 30 segundos** é o objetivo do D-03. O protocolo compara a primeira leitura do extrato convencional e do Fechamento Claro. Os resultados com pessoas ainda não foram medidos.

## 6 · Um lugar para testar na Glina

A Glina apresenta uma visão de plano compartilhada pelo parceiro e pelo cliente. Propomos experimentar o fechamento mensal nesse ponto. A demo funciona de forma independente, com dados fictícios.

**O que decidiria a continuidade do piloto?** A proporção de leitores que acerta as perguntas em até 30 segundos e o tempo de atendimento por mil planos no fechamento.

Fechamento Claro · Entenda o mês e confira a origem de cada valor.

## Referências de contexto

- [Catálogo oficial, D-03, páginas 7 a 9](https://www.hacklabglina.com/assets/docs/desafios-v3.pdf?v=3)
- [Glina, posicionamento e visão do parceiro](https://glina.tech/#access)
