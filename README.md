# Navigg

![Navigg, com os dois g em forma de olhos](docs/imagens/navigg.svg)

[![Verificações](https://github.com/Agu14r/navigg/actions/workflows/verificacoes.yml/badge.svg?branch=main)](https://github.com/Agu14r/navigg/actions/workflows/verificacoes.yml)

O Navigg é um robô que mora na sua loja virtual. Ele descobre por que os produtos não vendem, encontra erros técnicos e diz o que fazer primeiro.

**[Converse com o robô no exemplo](https://agu14r.github.io/navigg/)** ou **[veja o painel](https://agu14r.github.io/navigg/painel/)**

![O robô testa a loja, mostra os erros e leva até o lugar de um deles](docs/imagens/robo.gif)

## O problema

Donos de lojas virtuais pequenas têm produtos que não vendem e não sabem por quê. Os números são difíceis de interpretar, e erros técnicos podem derrubar vendas sem ninguém perceber.

## O que ele faz

1. **Testa a loja inteira** como um cliente faria, no computador e no celular, e guarda a prova de cada erro.
2. **Encontra os produtos parados** e quanto dinheiro está preso em cada um.
3. **Explica por que não vendem.** Compara cada um com produtos parecidos que vendem bem e mostra onde a venda se perde: na visita, no carrinho ou na compra.
4. **Monta um plano de ação**, começando pelo mais importante.

Tudo começa no pop-up, que só quem vende vê. Os detalhes ficam no painel:

[![Painel com os produtos em prateleiras e o detalhe do erro ao lado](docs/imagens/painel.png)](https://agu14r.github.io/navigg/painel/)

O painel é uma vitrine: cada produto fica na prateleira do que ele tem de mais urgente, e o detalhe abre ao lado, com o que acontece e o que fazer.

Para encaminhar, há um relatório para cada setor. O de desenvolvimento traz os passos para repetir cada erro e a prova. O de produtos traz o que mudar em preço, frete, fotos e descrição, com os números da comparação. O de gestão resume a loja em uma folha. Dá para copiar, salvar em PDF e baixar em planilha.

## Como sei que ele acerta

[![Página inicial da Loja Aurora, a loja de teste](docs/imagens/loja.png)](https://agu14r.github.io/navigg/)

A loja é falsa e foi feita para isso: tem 8 defeitos que ligam e desligam e 5 produtos parados com causas conhecidas. As respostas certas ficam em um [gabarito](banco/src/gabarito.ts) que o analista é proibido de ler.

A cada mudança no código, um [teste do sistema completo](analista/sistema/sistema.test.ts) confere que:

- com os defeitos ligados, os 8 são encontrados, e cada diagnóstico bate com o gabarito;
- com 17 defeitos mais sutis, em que a loja funciona mas entrega a coisa errada, todos são encontrados;
- com os defeitos desligados, nenhum erro é acusado;
- nenhum pedido é criado.

Isso prova que ele funciona nesta loja. Ele ainda não foi testado em uma loja real.

## Rodando no seu computador

Você precisa do [Docker](https://www.docker.com/) aberto e do [Node.js](https://nodejs.org/) 22.18 ou mais novo.

Prepare o projeto, uma vez só:

```bash
git clone https://github.com/Agu14r/navigg.git
cd navigg
npm install
npx playwright install chromium   # o navegador do robô
cp .env.example .env
npm run banco:subir               # inicia o PostgreSQL
npm run banco:criar               # cria as tabelas e os dados inventados
```

Para o robô ter o que encontrar, abra o arquivo `.env` e troque a última linha por `DEFEITOS=todos`.

Abra tudo e deixe este terminal aberto:

```bash
npm run abrir
```

Entre em **http://localhost:4000/abrir**. A loja abre com o robô no canto da tela. Clique em **Testar a loja**: leva cerca de meio minuto.

Quem entra direto em http://localhost:3000, em outro navegador, vê a loja como um cliente, sem o robô.

Para mexer no código, use `npm run dev`: as mudanças aparecem na hora, mas a loja e os testes ficam mais lentos.

Para rodar a análise sem o pop-up, com a loja aberta, use `npm run analisar`.

### Escolhendo os defeitos

`DEFEITOS=sutis` liga outros 17, que ficam fora da demonstração: a loja funciona, mas cobra o valor errado ou troca o tamanho, por exemplo. Também dá para escolher pelo nome, separando por vírgula, como `foto-quebrada,pagina-lenta`. Vazio, a loja funciona normalmente. Os nomes estão em [loja/lib/defeitos.ts](loja/lib/defeitos.ts). Depois de mudar, reinicie a loja.

### Testes

```bash
npm run testes                    # rápidos
npm run build
npm run testes:sistema            # análise completa contra o gabarito
```

## Decisões do projeto

- **Regras em vez de inteligência artificial.** Cada conclusão vem de uma conta que o vendedor pode conferir no relatório. Os limites ficam todos em [regras.ts](analista/src/regras.ts).
- **Admitir quando não sabe.** Com poucos dados, o relatório diz que não dá para concluir. Toda causa vem com um nível de confiança.
- **Só acusar com prova.** Uma falha é repetida 3 vezes antes de virar erro, e um teste que não termina é avisado à parte.
- **Um robô que não causa estrago.** Ele só acessa o próprio computador e para na tela de pagamento, sem concluir a compra.
- **Loja e analista separados.** O analista só conhece a loja pelo site e pelos números de venda, como seria com uma loja real.
- **Pop-up isolado da loja.** O robô entra com uma linha de código e não mexe no visual da página.
- **Vídeo só do que é grave.** Os erros que estragam a compra têm vídeo. Para os outros, uma foto basta.
- **Painel em um arquivo HTML.** Abre em qualquer navegador, sem servidor nem cadastro.

Feito com TypeScript, Next.js, Playwright, PostgreSQL, Prisma e Vitest.

## Documentação

- [Visão do produto](docs/01-visao.md)
- [Requisitos do MVP](docs/02-requisitos.md)
- [Regras de negócio](docs/03-regras-de-negocio.md)
- [Arquitetura e dados](docs/04-arquitetura.md)
- [Plano de sprints](docs/05-plano-de-sprints.md)
- [Identidade visual](docs/06-identidade.md)

## Status

Segunda versão concluída, com o robô dentro da loja. As ideias para depois estão no [plano de sprints](docs/05-plano-de-sprints.md#ideias-para-depois). O projeto nasceu com o nome Desencalha, que continua nos nomes internos do código.
