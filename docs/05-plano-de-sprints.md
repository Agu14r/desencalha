# Plano de sprints

Cada sprint termina com algo que funciona e pode ser mostrado. Cada tarefa vira uma branch e um PR pequeno. As sprints não têm data: uma acaba quando tudo em "pronto quando" estiver cumprido.

## Sprint 1: fundação

**Objetivo:** projeto configurado e banco cheio de dados inventados.

- [x] 1.1 Configurar o projeto com TypeScript e as pastas `loja/`, `analista/` e `banco/`
- [x] 1.2 Configurar ESLint, Prettier e Vitest
- [x] 1.3 Rodar as verificações no GitHub Actions a cada PR
- [x] 1.4 Criar as tabelas da loja com Prisma
- [x] 1.5 Criar os 20 produtos, com categorias, tamanhos e fotos
- [x] 1.6 Criar os números de visitas, carrinhos e vendas, com data de referência fixa
- [x] 1.7 Escrever no gabarito a causa certa de cada produto parado

**Pronto quando:** um comando cria o banco do zero, sempre com os mesmos dados.

## Sprint 2: loja falsa

**Objetivo:** uma loja que funciona e que pode ser quebrada de propósito.

- [x] 2.1 Página inicial e páginas de categoria
- [x] 2.2 Página do produto, com fotos, tamanhos e tabela de medidas
- [x] 2.3 Busca
- [x] 2.4 Carrinho
- [x] 2.5 Cálculo de frete e tela de pagamento falsa
- [x] 2.6 Ajustar todas as páginas para celular
- [ ] 2.7 Criar os defeitos que ligam e desligam, e registrar cada um no gabarito:
  - **Graves:** tamanho que não seleciona, frete com erro, botão de comprar escondido no celular
  - **Médios:** foto quebrada, link que não abre, busca com defeito, página lenta
  - **Leve:** erro de código sem efeito visível

**Pronto quando:** dá para ir da página inicial até o pagamento sem erro com os defeitos desligados, e cada defeito aparece quando é ligado.

## Sprint 3: robô testador

**Objetivo:** encontrar os defeitos sozinho, com prova. Cobre R5, R6 e R7.

- [ ] 3.1 Abrir a loja com o Playwright e recusar qualquer outro endereço
- [ ] 3.2 Percorrer todas as páginas e achar links e imagens quebrados
- [ ] 3.3 Testar o caminho da compra e parar na tela de pagamento
- [ ] 3.4 Testar a busca, os erros de código e a lentidão
- [ ] 3.5 Repetir os testes em tela de celular
- [ ] 3.6 Repetir o que falhou e separar erro confirmado de instável
- [ ] 3.7 Gravar a prova e definir a gravidade
- [ ] 3.8 Salvar os erros no banco

**Pronto quando:** todos os defeitos ligados são encontrados, nada é acusado com eles desligados e nenhum pedido é criado.

**Para mostrar:** um vídeo do robô encontrando um defeito.

## Sprint 4: análise de vendas

**Objetivo:** explicar por que cada produto parado não vende. Cobre R1, R2, R3, R4 e R8.

- [ ] 4.1 Reunir os números das regras em `regras.ts`
- [ ] 4.2 Encontrar os produtos parados e calcular o dinheiro parado
- [ ] 4.3 Escolher os produtos parecidos para comparação
- [ ] 4.4 Descobrir a etapa em que a venda se perde
- [ ] 4.5 Encontrar as pistas de cada etapa
- [ ] 4.6 Juntar com os erros do robô e definir causa e confiança
- [ ] 4.7 Salvar os diagnósticos no banco

**Pronto quando:** os exemplos das regras de negócio passam como testes, e cada causa bate com o gabarito.

## Sprint 5: relatório e entrega

**Objetivo:** o produto completo, pronto para o portfólio. Cobre R9 e R10.

- [ ] 5.1 Montar o plano de ação em ordem de prioridade
- [ ] 5.2 Sugerir preço dentro dos limites
- [ ] 5.3 Criar a página do relatório, com os vídeos
- [ ] 5.4 Juntar tudo no comando `npm run analisar`
- [ ] 5.5 Testar o sistema completo contra o gabarito
- [ ] 5.6 Publicar um relatório de exemplo na internet
- [ ] 5.7 Finalizar o README, com imagens, vídeo e decisões do projeto

**Pronto quando:** alguém que nunca viu o projeto consegue rodar a análise seguindo só o README.

## Depois do MVP

Ideias guardadas, sem compromisso:

- integração com uma plataforma real, começando pela Nuvemshop;
- análises agendadas e alertas por e-mail;
- login e várias lojas.
