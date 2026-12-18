# entreguei-dev

> Nome provisório. O nome definitivo do produto ainda será escolhido.

Painel para entregadores que trabalham com vários apps (iFood, 99Food, Keeta, Uber) ao mesmo tempo.

## O problema

Quem trabalha com vários apps não sabe quanto ganha de verdade por hora e por km, porque cada app mostra os números do seu jeito e o valor muda com o veículo, as promoções e o clima.

Hoje esse controle é feito de cabeça ou em planilha. Este projeto nasceu dessa dor, vivida na prática.

## O que o MVP vai responder

1. Quanto eu ganhei hoje e nesta semana?
2. Quanto eu ganho por hora, contando o tempo parado?
3. Quanto eu ganho por km?
4. Qual app paga melhor pra mim?
5. Quanto do meu ganho veio de promoção, e quanto foi só a base?

## Stack

| Peça | Tecnologia |
| --- | --- |
| Front (PWA) | React, Vite, TypeScript |
| API | Node.js, Fastify, TypeScript, Zod |
| Banco | PostgreSQL, Prisma |
| Autenticação | Sessão em cookie `httpOnly`, senhas com Argon2 |
| Desenvolvimento | Docker (Postgres e Mailpit) |
| Qualidade | Vitest, ESLint, Prettier, GitHub Actions |

## Estrutura

```
api/   API em Node.js + Fastify
web/   Front em React + Vite (PWA)
```

## Rodando localmente

Pré-requisito: [Docker](https://www.docker.com/) instalado.

```bash
cp .env.example .env
docker compose up -d
```

- Banco PostgreSQL em `localhost:5432`
- Caixa de e-mails do Mailpit em [http://localhost:8025](http://localhost:8025)

## Status

Em desenvolvimento: Sprint 1 (fundação do projeto).
