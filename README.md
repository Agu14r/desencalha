# Desencalha

[![Verificações](https://github.com/Agu14r/desencalha/actions/workflows/verificacoes.yml/badge.svg?branch=main)](https://github.com/Agu14r/desencalha/actions/workflows/verificacoes.yml)

> Nome provisório. O nome definitivo do produto ainda será escolhido.

Um analista automático para lojas virtuais: descobre por que os produtos não vendem, encontra erros técnicos na loja e monta um plano de ação para o vendedor.

## O problema

Donos de lojas virtuais pequenas têm produtos que não vendem e não sabem por quê. Os números são difíceis de interpretar, e erros técnicos podem derrubar vendas sem ninguém perceber.

## O que o MVP vai fazer

1. Listar os produtos parados e quanto dinheiro está preso em cada um.
2. Mostrar em que ponto a venda se perde, comparando com produtos parecidos.
3. Testar a loja inteira como um cliente faria e guardar a prova de cada erro.
4. Montar um plano de ação, começando pelo mais importante.

O MVP usa uma loja falsa, com dados inventados.

## Rodando localmente

Pré-requisitos: [Docker](https://www.docker.com/) e [Node.js](https://nodejs.org/) 22.18 ou mais novo.

```bash
npm install
cp .env.example .env
npm run banco:subir   # inicia o PostgreSQL
npm run banco:criar   # cria as tabelas e os dados inventados
npm run dev           # abre a loja em http://localhost:3000
```

- Banco PostgreSQL em `localhost:5433`

### Quebrando a loja de propósito

A linha `DEFEITOS` do `.env` liga defeitos para o robô encontrar. Aceita `todos` ou nomes separados por vírgula, como `foto-quebrada,pagina-lenta`. Depois de mudar, reinicie a loja.

Os nomes estão em [loja/lib/defeitos.ts](loja/lib/defeitos.ts).

## Documentação

- [Visão do produto](docs/01-visao.md)
- [Requisitos do MVP](docs/02-requisitos.md)
- [Regras de negócio](docs/03-regras-de-negocio.md)
- [Arquitetura e dados](docs/04-arquitetura.md)
- [Plano de sprints](docs/05-plano-de-sprints.md)

## Status

Sprints 1 (fundação) e 2 (loja falsa) concluídas. Próxima: Sprint 3 (robô testador).
