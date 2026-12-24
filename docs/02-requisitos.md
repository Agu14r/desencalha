# Requisitos do MVP

O MVP roda sobre uma loja falsa, com 20 produtos e números inventados de visitas, carrinhos e vendas. Os problemas são plantados de propósito, para sabermos a resposta certa e conferirmos o resultado.

## Parte 1: análise de vendas

### R1. Encontrar produtos parados

Lista os produtos com estoque que não vendem há 30 dias ou mais. A contagem começa na data mais recente entre a última venda, a entrada na loja e a última volta ao estoque.

**Pronto quando:** um produto há 30 dias sem vender aparece, e um há 29 dias, um sem estoque, um recém-chegado e um que acabou de voltar ao estoque não aparecem.

### R2. Mostrar o dinheiro parado

Calcula custo × quantidade em estoque e ordena do maior para o menor.

**Pronto quando:** os valores conferem com a conta feita à mão.

### R3. Descobrir onde a venda se perde

| O que acontece                    | Onde investigar                     |
| --------------------------------- | ----------------------------------- |
| Quase ninguém visita              | divulgação, título, posição na loja |
| Visitam, mas não põem no carrinho | fotos, descrição, preço, tamanhos   |
| Põem no carrinho, mas não compram | frete, prazo, pagamento             |

**Pronto quando:** cada produto parado com dados suficientes é classificado na etapa certa.

### R4. Comparar com produtos parecidos

Compara visitas, ida ao carrinho, compras, preço, fotos e descrição com os produtos da mesma categoria que vendem bem.

**Pronto quando:** o relatório mostra os números dos dois lados e avisa quando há poucos produtos para comparar.

## Parte 2: testes técnicos

### R5. Testar a loja inteira

Um robô navega por todas as páginas, com ou sem vendas, e procura:

- **Compra:** tamanho que não seleciona, botão coberto, carrinho, frete ou pagamento com erro
- **Compra errada:** preço ou tamanho diferente do escolhido, quantidade que não muda, total que não bate com a soma, segundo produto que apaga o primeiro, remover que não remove
- **Cadastro:** nome, descrição, medidas, preço, foto, estoque ou categoria diferentes do que está cadastrado
- **Botões:** clique que não muda nada, compra que trava em algum passo
- **Carrinho:** frete que não calcula em alguma região, carrinho que esvazia ou aceita mais do que há no estoque
- **Conteúdo:** imagem quebrada, preço ausente, link que leva a página inexistente
- **Funcionamento:** erros de código na página, busca que não acha o produto ou exige acento, ordem por preço errada, lentidão
- **Leitura:** texto da cor do fundo, "NaN" ou "undefined" no lugar de um valor
- **Celular:** botão ou menu escondido, página cortada em tela pequena

O robô para na tela de pagamento e nunca conclui uma compra.

**Pronto quando:** todos os erros plantados são encontrados, nada que funciona é acusado e nenhum pedido é criado.

### R6. Confirmar e provar

O robô repete o teste antes de registrar um erro e guarda uma prova: vídeo nos erros que estragam a compra, foto nos outros.

**Pronto quando:** uma falha que acontece só uma vez não é registrada como erro, e cada erro tem uma prova que abre pelo relatório.

### R7. Dar gravidade aos erros

- **Grave:** estraga a compra, porque ela não termina ou sai errada.
- **Médio:** atrapalha a compra.
- **Leve:** não atrapalha a compra.

**Pronto quando:** cada erro tem uma gravidade, e os graves aparecem primeiro.

## Parte 3: relatório e plano de ação

### R8. Explicar por que não vende

Junta as partes 1 e 2 e aponta a causa mais provável, com os dados usados e a confiança: alta, média ou baixa. Se houver um erro grave no produto, ele vem antes de qualquer outra explicação.

**Pronto quando:** a causa apontada bate com a causa plantada, e produtos com poucos dados recebem "não há dados suficientes".

### R9. Montar o plano de ação

Lista o que fazer, em ordem de prioridade, e quando conferir o resultado. Mudar o preço é só uma das ações possíveis, e nunca abaixo do custo.

**Pronto quando:** todo produto parado e todo erro têm pelo menos uma ação ligada ao problema encontrado.

### R10. Gerar o relatório

Uma página com o resumo da loja, os erros técnicos, a análise de cada produto parado e o plano de ação.

**Pronto quando:** um único comando faz a análise completa e gera o relatório.

Desde a segunda versão, o relatório é o painel do R13.

## Parte 4: o robô na loja

### R11. Conversar pelo pop-up

O robô aparece em um pop-up no canto da loja. Nele dá para testar a loja e acompanhar o andamento, ver o resumo, passar pelos erros um a um, enviar cada um para o desenvolvimento, ver os números e abrir o painel. Em um produto parado, o pop-up diz o que há de errado com ele.

Cada foto de produto tem um botão discreto do robô. Ele abre uma ficha pequena, com a conclusão e os números de 30 dias, que pode crescer e mostrar as semanas, o que fazer e a comparação com os parecidos.

**Pronto quando:** um clique faz a análise completa, e o pop-up leva até a página de cada erro.

### R12. Aparecer só para quem vende

O cliente nunca vê o robô nem consegue fazê-lo testar a loja.

**Pronto quando:** sem a chave, a loja não mostra nada e o servidor recusa os pedidos.

### R13. Mostrar o painel completo

Uma página com quatro áreas: visão geral, produtos, erros e plano de ação. Mostra o caminho da visita até a compra, as vendas por semana, as análises anteriores e os erros que já foram resolvidos.

**Pronto quando:** funciona no computador e no celular, e as marcas feitas no plano continuam lá depois de fechar a página.

### R14. Encaminhar os erros para o desenvolvimento

Uma área do painel com o que a equipe técnica precisa para consertar cada erro: como repetir, o esperado, o que aconteceu, em quantas tentativas falhou, em que telas, a foto e os dados que o navegador viu, como a resposta do servidor ou a regra de CSS. Dá para copiar um erro, copiar todos ou salvar em PDF.

**Pronto quando:** quem recebe um erro consegue repeti-lo sem abrir o painel.

### R15. Encaminhar o que mudar em cada produto

Um relatório para quem cuida dos produtos, com a causa mais provável, o que fazer, os números da comparação e com quais produtos ela foi feita. Cada ação diz se é do comercial (preço, frete, estoque) ou do conteúdo (fotos, descrição, medidas), e dá para ver só um dos dois. Dá para copiar, salvar em PDF e baixar uma planilha.

**Pronto quando:** cada setor recebe só o que é dele e consegue conferir de onde veio a conclusão.

### R16. Resumir a loja para quem decide

Uma folha com a conclusão, cinco números (faturamento estimado, vendas, conversão, dinheiro parado e erros que estragam a compra), até seis prioridades com quem resolve cada uma, as vendas por semana e quem mais perdeu vendas.

**Pronto quando:** cabe em uma folha impressa e leva aos relatórios com os detalhes.

## Regras gerais

- Só usa dados inventados.
- O robô só acessa a loja falsa.
- O sistema sugere, e o vendedor decide.
