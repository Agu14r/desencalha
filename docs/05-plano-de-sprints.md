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
- [x] 2.7 Criar os defeitos que ligam e desligam, e registrar cada um no gabarito:
  - **Graves:** tamanho que não seleciona, frete com erro, botão de comprar escondido no celular
  - **Médios:** foto quebrada, link que não abre, busca com defeito, página lenta
  - **Leve:** erro de código sem efeito visível

**Pronto quando:** dá para ir da página inicial até o pagamento sem erro com os defeitos desligados, e cada defeito aparece quando é ligado.

## Sprint 3: robô testador

**Objetivo:** encontrar os defeitos sozinho, com prova. Cobre R5, R6 e R7.

- [x] 3.1 Abrir a loja com o Playwright e recusar qualquer outro endereço
- [x] 3.2 Percorrer todas as páginas e achar links e imagens quebrados
- [x] 3.3 Testar o caminho da compra e parar na tela de pagamento
- [x] 3.4 Testar a busca, os erros de código e a lentidão
- [x] 3.5 Repetir os testes em tela de celular
- [x] 3.6 Repetir o que falhou e separar erro confirmado de instável
- [x] 3.7 Gravar a prova e definir a gravidade
- [x] 3.8 Salvar os erros no banco

**Pronto quando:** todos os defeitos ligados são encontrados, nada é acusado com eles desligados e nenhum pedido é criado.

**Para mostrar:** um vídeo do robô encontrando um defeito.

## Sprint 4: análise de vendas

**Objetivo:** explicar por que cada produto parado não vende. Cobre R1, R2, R3, R4 e R8.

- [x] 4.1 Reunir os números das regras em `regras.ts`
- [x] 4.2 Encontrar os produtos parados e calcular o dinheiro parado
- [x] 4.3 Escolher os produtos parecidos para comparação
- [x] 4.4 Descobrir a etapa em que a venda se perde
- [x] 4.5 Encontrar as pistas de cada etapa
- [x] 4.6 Juntar com os erros do robô e definir causa e confiança
- [x] 4.7 Salvar os diagnósticos no banco

**Pronto quando:** os exemplos das regras de negócio passam como testes, e cada causa bate com o gabarito.

## Sprint 5: relatório e entrega

**Objetivo:** o produto completo, pronto para o portfólio. Cobre R9 e R10.

- [x] 5.1 Montar o plano de ação em ordem de prioridade
- [x] 5.2 Sugerir preço dentro dos limites
- [x] 5.3 Criar a página do relatório, com os vídeos
- [x] 5.4 Juntar tudo no comando `npm run analisar`
- [x] 5.5 Testar o sistema completo contra o gabarito
- [x] 5.6 Publicar um relatório de exemplo na internet
- [x] 5.7 Finalizar o README, com imagens, vídeo e decisões do projeto

**Pronto quando:** alguém que nunca viu o projeto consegue rodar a análise seguindo só o README.

## Segunda versão

Depois de ver o MVP funcionando, a forma de usar mudou: de um comando que gera um arquivo para um robô dentro da loja.

## Sprint 6: identidade e painel

**Objetivo:** trocar o relatório simples por um painel com cara própria. Cobre R13.

- [x] 6.1 Definir a identidade: robô, cores e letra
- [x] 6.2 Gravar vídeo só dos erros que impedem a compra
- [x] 6.3 Criar o painel, com visão geral, produtos, erros e plano
- [x] 6.4 Desenhar o mapa da maré
- [x] 6.5 Mostrar o histórico e os erros resolvidos

**Pronto quando:** o painel responde o que está parado, por que e o que fazer primeiro.

## Sprint 7: robô na loja

**Objetivo:** usar tudo sem sair da loja. Cobre R11 e R12.

- [x] 7.1 Criar o servidor do painel, com chave
- [x] 7.2 Criar o pop-up, com resumo, erros e números
- [x] 7.3 Testar a loja pelo pop-up e mostrar o andamento
- [x] 7.4 Levar até o erro e marcá-lo na página
- [x] 7.5 Abrir loja e painel com um comando só
- [x] 7.6 Publicar o exemplo com a loja e o robô

**Pronto quando:** o teste do sistema usa o pop-up do começo ao fim, e o cliente não vê o robô.

## Sprint 8: painel direto

**Objetivo:** quem vende entende o painel sem precisar interpretar nada. O mapa da maré saiu, porque enfeitava mais do que explicava.

- [x] 8.1 Mostrar uma tarefa por vez em "Comece por aqui", com foto, motivo e botão, no pop-up e no painel
- [x] 8.2 Trocar o mapa por uma lista do dinheiro parado, com a foto de cada produto
- [x] 8.3 Abrir cada gráfico com a conclusão escrita
- [x] 8.4 Mostrar em que etapa cada produto perde a venda e só o que há de diferente nele
- [x] 8.5 Redesenhar as áreas de erros e plano

**Pronto quando:** cada bloco do painel diz a conclusão no título, e o primeiro passo aparece sem rolar a página.

## Sprint 9: painel em vitrine

**Objetivo:** quem vende acha o problema pelo produto, como em uma loja. O visual foi escolhido entre três versões da mesma tela.

- [x] 9.1 Separar os produtos em prateleiras, do mais urgente ao que vai bem
- [x] 9.2 Abrir o detalhe ao lado, com o que acontece, o que fazer e "Já resolvi"
- [x] 9.3 Juntar os gráficos e a tabela na área de números
- [x] 9.4 Trocar a letra e as cores do painel e do pop-up

**Pronto quando:** todo produto e todo erro aparecem uma vez na vitrine, e dá para resolver os urgentes sem trocar de página.

## Sprint 10: loja com cara de loja

**Objetivo:** a loja de teste parece uma loja de verdade, com fotos reais e um caminho de compra completo.

- [x] 10.1 Trocar os desenhos por fotos de produtos, com os [créditos](../banco/fotos/CREDITOS.md)
- [x] 10.2 Criar a identidade da Aurora, com o sol nascendo em vetor
- [x] 10.3 Redesenhar todas as páginas, com capa, categorias, mais vendidos e "Combina com"
- [x] 10.4 Mostrar o que entrou no carrinho sem tirar a pessoa da página, e os passos da compra
- [x] 10.5 Ordenar por preço e aproximar as fotos do produto

**Pronto quando:** dá para ir da capa ao pedido recebido no computador e no celular, e o robô não acusa nenhum erro que não seja de propósito.

## Sprint 11: robô mais vivo e mais rápido

**Objetivo:** dá gosto de ver o robô testar, e a espera é curta.

- [x] 11.1 Mostrar o robô percorrendo a tela com a lanterna antes de voltar para o canto
- [x] 11.2 Refazer a janela do teste, com o que ele faz agora, quanto falta e a situação de cada produto
- [x] 11.3 Olhar e comprar na mesma visita, e testar enquanto ainda acha páginas
- [x] 11.4 Repetir o que falhou sem esperar o resto terminar
- [x] 11.5 Fazer o robô reagir ao mouse, aos cliques e ao que ele encontra
- [x] 11.6 Criar o `npm run abrir`, com a loja compilada

**Pronto quando:** o teste completo leva menos de 40 segundos na loja compilada e continua batendo com o gabarito.

## Sprint 12: números em cada produto

**Objetivo:** quem vende olha a própria loja e sabe como vai cada produto, sem abrir o painel.

- [x] 12.1 Guardar visitas, carrinhos e vendas de cada produto por semana
- [x] 12.2 Pôr o botão do robô no canto de cada foto, só para quem tem a chave
- [x] 12.3 Abrir uma ficha pequena com a conclusão e os números de 30 dias
- [x] 12.4 Expandir a ficha com gráficos, o que fazer e a comparação com os parecidos

**Pronto quando:** todo produto da página abre a própria ficha no computador e no celular, e o cliente não vê nenhum botão.

## Sprint 13: nome novo

**Objetivo:** o produto tem um nome curto, com cara de marca, que combina com o robô.

- [x] 13.1 Escolher o nome, consultando os endereços e as marcas do INPI
- [x] 13.2 Desenhar o nome e aplicar no painel, no robô e nos documentos

**Pronto quando:** quem usa o painel e o robô só vê o nome Navigg.

## Sprint 14: relatório para o desenvolvimento

**Objetivo:** quem vende encaminha um erro, e quem conserta não precisa perguntar nada.

- [x] 14.1 Guardar os passos, as respostas do servidor e as medidas de cada erro
- [x] 14.2 Criar a área do relatório, com um código para cada erro
- [x] 14.3 Copiar um erro ou todos e salvar em PDF

**Pronto quando:** os 8 erros da loja quebrada saem com passos, resultado esperado e prova.

## Sprint 15: relatório de produtos

**Objetivo:** comercial e conteúdo sabem o que mudar em cada produto, e por quê.

- [x] 15.1 Dizer de que setor é cada ação e com quais produtos cada um foi comparado
- [x] 15.2 Criar o relatório, com um filtro por setor
- [x] 15.3 Baixar os números em uma planilha
- [x] 15.4 Deixar à vista, no robô, o botão que envia um erro para o desenvolvimento

**Pronto quando:** os 5 produtos parados saem com ação, setor e comparação.

## Sprint 16: relatório de gestão

**Objetivo:** quem decide entende a loja em uma página.

- [x] 16.1 Reunir dinheiro parado, vendas, erros graves e prioridades em uma folha
- [x] 16.2 Mostrar o faturamento estimado, pelo preço atual de cada produto

**Pronto quando:** o relatório cabe em uma folha e leva aos outros dois.

## Sprint 17: conferir se a compra sai certa

**Objetivo:** achar o que não quebra, mas entrega a coisa errada. Em um teste às cegas, com 14 erros que o robô não conhecia, ele achou 6 e nenhum deste tipo.

- [x] 17.1 Conferir preço, tamanho, quantidade e total, da página até o pagamento
- [x] 17.2 Acusar o que cobre o botão de comprar
- [x] 17.3 Testar a busca sem acento e a ordem por preço
- [x] 17.4 Criar os defeitos sutis, com gabarito, para os testes
- [x] 17.5 Repetir o teste às cegas com erros novos: 5 de 14

**Pronto quando:** os 7 defeitos sutis são encontrados, e nada é acusado na loja que funciona.

## Sprint 18: comparar a loja com o cadastro

**Objetivo:** achar diferenças em que ninguém pensou, em vez de aprender um erro por vez.

- [x] 18.1 Comparar preço, foto, estoque e categoria com o cadastro
- [x] 18.2 Comprar dois produtos, conferir a soma e remover um
- [x] 18.3 Vigiar erros de código e textos de programa até o pagamento
- [x] 18.4 Conferir se o preço dá para ler e se o menu aparece no celular
- [x] 18.5 Fazer a terceira rodada do teste às cegas: 2 de 14

**Pronto quando:** os defeitos sutis são encontrados, e nada é acusado na loja que funciona.

## Sprint 19: regras gerais no lugar de casos

**Objetivo:** achar o que ninguém ensinou.

- [x] 19.1 Comparar a ficha inteira com o cadastro, na página e nas listas
- [x] 19.2 Conferir o carrinho e o pagamento como as outras páginas, com links, frete por região e limite de estoque
- [x] 19.3 Apertar cada botão e exigir que algo mude
- [x] 19.4 Contar um travamento como erro, com o último passo
- [x] 19.5 Fazer a quarta rodada, com os 14 erros que sobraram do sorteio: 10 de 14
- [x] 19.6 Conferir no pagamento o frete e o tamanho do carrinho, e acusar passos lentos
- [x] 19.7 Fazer a quinta e a sexta rodadas, com trechos do código quebrados por sorteio: 7 de 24 e 12 de 30
- [x] 19.8 Fazer a sétima rodada, com outros 30 trechos sorteados: 11 de 30
- [x] 19.9 Conferir a página não encontrada, o que aparece vazio e os textos fixos

**Pronto quando:** os 39 defeitos sutis são encontrados, e nada é acusado na loja que funciona.

## Ideias para depois

Ideias guardadas, sem compromisso:

- integração com uma plataforma real, começando pela Nuvemshop;
- análises agendadas e alertas por e-mail;
- login e várias lojas.
