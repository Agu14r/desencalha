# Desencalha

[![Verificações](https://github.com/Agu14r/desencalha/actions/workflows/verificacoes.yml/badge.svg?branch=main)](https://github.com/Agu14r/desencalha/actions/workflows/verificacoes.yml)

Um analista automático para lojas virtuais. Ele descobre por que os produtos não vendem, encontra erros técnicos na loja e monta um plano de ação para o vendedor.

**[Veja um relatório de exemplo](https://agu14r.github.io/desencalha/)**

[![Relatório com o dinheiro parado, os erros que impedem a compra e o que fazer primeiro](docs/imagens/relatorio.png)](https://agu14r.github.io/desencalha/)

## O problema

Donos de lojas virtuais pequenas têm produtos que não vendem e não sabem por quê. Os números são difíceis de interpretar, e erros técnicos podem derrubar vendas sem ninguém perceber.

## O que ele faz

1. **Encontra os produtos parados** e quanto dinheiro está preso em cada um.
2. **Explica por que não vendem.** Compara cada um com produtos parecidos que vendem bem e mostra onde a venda se perde: na visita, no carrinho ou na compra.
3. **Testa a loja inteira** como um cliente faria, no computador e no celular, e grava um vídeo de cada erro.
4. **Monta um plano de ação**, começando pelo mais importante.

O robô em ação, encontrando um frete que não calcula:

![O robô coloca uma mochila no carrinho, calcula o frete e marca o erro na tela](docs/imagens/robo.gif)

## Como sei que ele acerta

A loja é falsa e foi feita para isso: tem 8 defeitos que ligam e desligam e 5 produtos parados com causas conhecidas. As respostas certas ficam em um [gabarito](banco/src/gabarito.ts) que o analista é proibido de ler.

A cada mudança no código, um [teste do sistema completo](analista/sistema/sistema.test.ts) confere que:

- com os defeitos ligados, os 8 são encontrados, e cada diagnóstico bate com o gabarito;
- com os defeitos desligados, nenhum erro é acusado;
- nenhum pedido é criado.

Isso prova que ele funciona nesta loja. Ele ainda não foi testado em uma loja real.

## Rodando no seu computador

Você precisa do [Docker](https://www.docker.com/) aberto e do [Node.js](https://nodejs.org/) 22.18 ou mais novo.

Prepare o projeto, uma vez só:

```bash
git clone https://github.com/Agu14r/desencalha.git
cd desencalha
npm install
npx playwright install chromium   # o navegador do robô
cp .env.example .env
npm run banco:subir               # inicia o PostgreSQL
npm run banco:criar               # cria as tabelas e os dados inventados
```

Para o robô ter o que encontrar, abra o arquivo `.env` e troque a última linha por `DEFEITOS=todos`.

Abra a loja e deixe este terminal aberto:

```bash
npm run dev                       # http://localhost:3000
```

Em outro terminal, rode a análise:

```bash
npm run analisar
```

Ela leva de um a dois minutos e mostra onde salvou o relatório. Abra o arquivo `index.html` no navegador.

### Escolhendo os defeitos

`DEFEITOS` também aceita nomes separados por vírgula, como `foto-quebrada,pagina-lenta`. Vazio, a loja funciona normalmente. Os nomes estão em [loja/lib/defeitos.ts](loja/lib/defeitos.ts). Depois de mudar, reinicie a loja.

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
- **Relatório em um arquivo HTML.** Abre em qualquer navegador, sem servidor nem cadastro.

Feito com TypeScript, Next.js, Playwright, PostgreSQL, Prisma e Vitest.

## Documentação

- [Visão do produto](docs/01-visao.md)
- [Requisitos do MVP](docs/02-requisitos.md)
- [Regras de negócio](docs/03-regras-de-negocio.md)
- [Arquitetura e dados](docs/04-arquitetura.md)
- [Plano de sprints](docs/05-plano-de-sprints.md)

## Status

MVP concluído. As ideias para depois estão no [plano de sprints](docs/05-plano-de-sprints.md#depois-do-mvp). O nome é provisório.
