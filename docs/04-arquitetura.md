# Arquitetura e dados

## Visão geral

```mermaid
flowchart LR
    S[Dados inventados] --> B[(PostgreSQL)]
    B --> L[Loja falsa]
    B --> V[Análise de vendas]
    L --> R[Robô]
    V --> D[Diagnóstico]
    R --> D
    D --> P[Painel e plano de ação]
    P --> E[Servidor do painel]
    E <--> U[Pop-up do robô na loja]
```

São duas peças separadas:

- **Loja:** o site que será testado. Só carrega o arquivo do robô, como faria com qualquer ferramenta instalada.
- **Analista:** analisa as vendas, testa a loja e gera o relatório. Só conhece a loja pelo site e pelos números de venda, como aconteceria com uma loja real.

## Tecnologias

| Peça            | Escolha                       | Motivo                                                 |
| --------------- | ----------------------------- | ------------------------------------------------------ |
| Linguagem       | TypeScript                    | uma só para o projeto todo                             |
| Loja            | Next.js (React)               | telas e API no mesmo projeto, sem um servidor separado |
| Robô            | Playwright                    | navega como um cliente, simula celular e grava vídeo   |
| Banco           | PostgreSQL                    | já está no `docker-compose.yml`                        |
| Acesso ao banco | Prisma                        | tabelas descritas em um arquivo e consultas com tipos  |
| Testes          | Vitest                        | rápido e com suporte a TypeScript                      |
| Painel          | página HTML gerada em arquivo | abre em qualquer navegador, sem servidor               |
| Pop-up          | JavaScript puro, isolado      | entra com uma linha e não mexe no visual da loja       |
| Servidor        | o do próprio Node.js          | são poucos endereços, não precisa de mais nada         |

**Fica para depois:** login, filas, agendamento e alertas por e-mail. O Mailpit continua no `docker-compose.yml` para quando os alertas chegarem.

## Pastas

```
loja/        site da loja falsa
analista/    análise de vendas, robô, diagnóstico e relatório
banco/       tabelas, dados inventados e gabarito
docs/        documentação
relatorios/  relatórios e vídeos gerados (fora do Git)
```

Os números das regras de negócio ficam todos em `analista/src/regras.ts`.

## Como uma análise acontece

Começa pelo botão "Testar a loja", no pop-up, ou pelo comando `npm run analisar`:

1. lê produtos e números de venda e encontra os parados;
2. compara cada um com os produtos parecidos e acha a etapa em que a venda se perde;
3. abre a loja com o robô, testa todas as páginas e repete o que falhar;
4. junta as duas partes e define causa, confiança e plano de ação;
5. salva o resultado no banco e gera o painel em `relatorios/`.

Se o teste de uma página não puder ser concluído, a análise continua e o relatório avisa.

## O pop-up e o servidor

A loja carrega um arquivo, `robo.js`, do servidor do painel. Ele fica em um pedaço isolado da página (shadow DOM), então o visual da loja não afeta o do robô, nem o contrário.

**Só quem vende vê o robô.** O endereço `/abrir` do painel leva à loja com uma chave, que fica guardada no navegador. Sem ela, o arquivo não faz nada.

**O servidor só atende este computador.** Ele confere a chave nos pedidos à API, recusa pedidos feitos com o nome de outro site, deixa só a loja ler as respostas e entrega apenas arquivos de análises.

| Endereço             | O que faz                                               |
| -------------------- | ------------------------------------------------------- |
| `/`                  | abre o painel da última análise                         |
| `/abrir`             | abre a loja com o robô                                  |
| `/robo.js`           | entrega o pop-up                                        |
| `/api/estado`        | diz se há um teste rodando e onde está a última análise |
| `/api/analises`      | começa um teste; se já houver um rodando, recusa        |
| `/analises/<pasta>/` | entrega a página, os dados, as fotos e os vídeos        |

Isto serve para uma loja no próprio computador. Para uma loja real, a chave precisa dar lugar a um login.

## Defeitos plantados e gabarito

- **Defeitos:** cada um pode ser ligado ou desligado na configuração da loja.
- **Gabarito:** um arquivo em `banco/` com todos os defeitos e a causa certa de cada produto parado.

**O analista nunca lê o gabarito nem a configuração de defeitos.** Só os testes leem, para comparar com o que foi encontrado. Sem isso, o sistema estaria colando na prova.

O robô recebe o cadastro (preço, foto, estoque e categoria), que é o que quem vende também sabe. Os defeitos ficam na loja, nunca no cadastro, e por isso ele vê a diferença.

## Tabelas

### Loja

| Tabela             | O que guarda                                                                                                                           |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| `categorias`       | nome                                                                                                                                   |
| `produtos`         | nome, descrição, categoria, preço, custo, tabela de medidas, frete, prazo de entrega, data de entrada, data da última volta ao estoque |
| `variacoes`        | produto, tamanho, quantidade em estoque                                                                                                |
| `fotos`            | produto, endereço da imagem, ordem                                                                                                     |
| `metricas_diarias` | produto, dia, visitas, idas ao carrinho, unidades vendidas                                                                             |
| `pedidos`          | data e valor; serve para provar que o robô nunca conclui uma compra                                                                    |

### Analista

| Tabela         | O que guarda                                                                                    |
| -------------- | ----------------------------------------------------------------------------------------------- |
| `analises`     | início, fim, situação, data de referência                                                       |
| `erros`        | análise, página, produto (se houver), tipo, gravidade, confirmado ou instável, arquivo da prova |
| `diagnosticos` | análise, produto, dias parado, valor parado, etapa, causa, confiança, números usados            |
| `acoes`        | análise, erro ou diagnóstico de origem, prioridade, o que fazer, por que, quando conferir       |

## Cuidados

- **Dinheiro em centavos,** com número inteiro, para evitar erro de arredondamento.
- **Data de referência fixa** nos dados inventados. Sem ela, um produto com 29 dias parado hoje teria 30 amanhã, e os testes quebrariam sozinhos.
- **Visitas do robô não contam.** As métricas vêm só dos dados inventados, e a loja falsa não registra visitas.
- **Robô preso à loja falsa.** Ele recusa qualquer endereço que não seja o dela.
- **Nenhum dado de cliente** é guardado.

## Testes

| O que             | Como                                                                                            |
| ----------------- | ----------------------------------------------------------------------------------------------- |
| Regras de negócio | testes rápidos, sem banco, com os exemplos do documento de regras                               |
| Robô              | cada defeito ligado sozinho precisa ser encontrado; com todos desligados, nada pode ser acusado |
| Servidor          | chave, endereços recusados e um teste por vez                                                   |
| Sistema completo  | testa a loja pelo pop-up e compara o resultado com o gabarito                                   |
