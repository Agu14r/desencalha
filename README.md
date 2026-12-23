# Desencalha

> Nome provisório. O nome definitivo do produto ainda será escolhido.

Encontra os produtos parados de uma loja virtual e testa a página de cada um para descobrir se há algum defeito impedindo a venda.

## O problema

Lojas virtuais têm dinheiro preso em produtos que não vendem e não sabem se o motivo é falta de procura ou um defeito na página.

## O que o MVP vai fazer

1. Listar os produtos parados e quanto dinheiro está preso em cada um.
2. Testar a página de cada produto como um cliente faria.
3. Mostrar a prova em vídeo quando houver defeito.
4. Dizer o que fazer com cada produto.

O MVP usa uma loja falsa, com dados inventados.

## Rodando localmente

Pré-requisito: [Docker](https://www.docker.com/) instalado.

```bash
cp .env.example .env
docker compose up -d
```

- Banco PostgreSQL em `localhost:5432`
- Caixa de e-mails do Mailpit em [http://localhost:8025](http://localhost:8025)

## Documentação

- [Visão do produto](docs/01-visao.md)

## Status

Em fase de documentação.
