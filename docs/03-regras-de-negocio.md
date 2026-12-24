# Regras de negócio

Os números abaixo são pontos de partida, não verdades do mercado. Todos devem ficar num só lugar no código, fáceis de mudar.

## 1. Quando um produto está parado

Um produto está parado quando tem estoque e passou **30 dias ou mais** sem vender. A contagem começa na data mais recente entre:

- a última venda;
- a entrada do produto na loja;
- a última volta ao estoque.

**Exemplo:** um tênis vendeu há 60 dias, ficou esgotado e voltou ao estoque há 10. Ele não está parado, porque só pôde ser comprado nos últimos 10 dias.

## 2. Dinheiro parado

**Custo × quantidade em estoque.** Usa o custo, não o preço de venda, porque é o que o vendedor já gastou.

**Exemplo:** 46 vestidos que custaram R$ 50 = R$ 2.300 parados.

## 3. Quais produtos servem de comparação

Precisam cumprir tudo isto:

- ser da mesma categoria;
- ter 5 vendas ou mais nos últimos 30 dias;
- custar entre metade e o dobro do preço do produto analisado.

São necessários **pelo menos 3**. A comparação usa a mediana, o valor do meio, para que um produto muito fora do comum não distorça o resultado.

**Exemplo:** um vestido de R$ 100 é comparado com vestidos de R$ 50 a R$ 200, e não com um de festa de R$ 900.

## 4. Onde a venda se perde

Olha os últimos 30 dias, nesta ordem, e para na primeira etapa com problema:

| Etapa    | Há problema quando                                                | Dados mínimos                          |
| -------- | ----------------------------------------------------------------- | -------------------------------------- |
| Visita   | tem menos da metade das visitas dos comparáveis                   | comparáveis com mediana de 100 visitas |
| Carrinho | a taxa de ida ao carrinho é menor que a metade da dos comparáveis | 100 visitas no produto                 |
| Compra   | as duas etapas anteriores estão normais, mas ninguém compra       | 10 carrinhos no produto                |

Sem os dados mínimos, ou com menos de 3 comparáveis, o resultado é **"não há dados suficientes"**.

**Exemplo:** o vestido azul teve 320 visitas, e os comparáveis, 290. A visita está normal. Só 2 pessoas o puseram no carrinho (0,6%), contra 6% dos comparáveis. A venda se perde no **carrinho**.

## 5. Pistas de cada etapa

| Etapa    | Pistas                                                                                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Visita   | não aparece na busca pelo próprio nome; não aparece na primeira página da categoria                                                                                                                   |
| Carrinho | menos da metade dos tamanhos disponível; menos da metade das fotos dos comparáveis; preço mais de 15% acima; falta a tabela de medidas em produto com tamanho; descrição com menos da metade do texto |
| Compra   | frete acima de 20% do preço do produto; prazo de entrega 50% maior que o dos comparáveis                                                                                                              |

Quando há mais de uma pista, a principal é a que vem primeiro na tabela, e as outras também aparecem no relatório.

**Exemplo:** o vestido azul tem 1 foto, contra 5, e não tem tabela de medidas. São duas pistas, e a principal é a falta de fotos. O preço está 8% acima, dentro do limite, então não conta.

## 6. Causa e confiança

Um erro grave no produto sempre vem antes das outras pistas.

| Confiança | Quando                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------ |
| Alta      | erro grave na etapa em que a venda se perde; ou uma única pista, com 4 comparáveis ou mais             |
| Média     | erro grave em outra etapa ou sem dados suficientes; uma única pista, com 3 comparáveis; ou duas pistas |
| Baixa     | três pistas ou mais; ou nenhuma pista                                                                  |

Sem nenhuma pista, o relatório diz em que etapa a venda se perde e que **a causa não foi identificada**. Ele não inventa um motivo.

O robô sabe que o erro existe hoje, mas não desde quando. O relatório precisa deixar isso claro.

**Exemplo:** o vestido azul tem duas pistas, então a confiança é **média**.

## 7. Erros técnicos

### Confirmação

Quando algo falha, o robô testa mais duas vezes:

- **falhou nas 3:** erro confirmado;
- **falhou em 2:** erro instável, que aparece no relatório com esse aviso;
- **falhou só em 1:** não é registrado como erro.

### Gravidade

| Gravidade                    | Exemplos                                                                                                                                                    |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Grave: estraga a compra      | tamanho em estoque que não seleciona; carrinho, frete ou pagamento com erro; botão de comprar escondido ou coberto; preço, tamanho, estoque ou total errado |
| Médio: atrapalha a compra    | foto principal quebrada; preço ausente; link que não abre; busca com defeito; ordem por preço errada; quantidade que não muda; página lenta                 |
| Leve: não atrapalha a compra | desalinhamento visual; erro de código sem efeito visível                                                                                                    |

**Contas da compra:** o robô compara o preço e o tamanho da página com os do carrinho e refaz o total: preço × quantidade + frete. Se algum desses números não aparece, ele não acusa nada. Quando o mesmo problema aparece em mais de um produto, o erro é da loja toda.

**Cadastro:** o nome, a descrição, as medidas, o preço, a foto principal, o estoque de cada tamanho e a categoria vêm do banco, e o que o cliente vê precisa ser igual.

**Botão parado:** depois do clique, em até 1,5 segundo, algo precisa mudar: o endereço, o conteúdo da página ou um pedido à loja. Botões parados na mesma página contam como um erro só.

**Travamento:** se a página abre e depois não responde por 10 segundos, isso é um erro, e não um teste inconcluso. Na compra, ele é grave.

**Texto que não dá para ler:** o contraste com o fundo é menor que 2 para 1. O recomendado para leitura é 4,5, mas abaixo de 2 o texto some. Se o fundo é uma imagem, o robô não mede.

**Página lenta:** o conteúdo principal leva mais de 4 segundos para aparecer, na mediana de 3 carregamentos.

## 8. Sugestão de preço

Só aparece quando o preço é uma das pistas. O valor sugerido é a mediana dos comparáveis, com dois limites:

- nunca abaixo do custo;
- nunca mais de 30% de redução de uma vez.

Se o custo não permitir baixar, o relatório diz isso e não sugere preço.

**Exemplo:** o produto custou R$ 50 e está a R$ 120, e os comparáveis custam R$ 100. A sugestão é R$ 100.

## 9. Ordem do plano de ação

1. Erros graves, em qualquer produto. Os que afetam mais produtos vêm primeiro.
2. Produtos parados, do maior para o menor valor parado.
3. Erros médios.
4. Erros leves.

Cada ação diz o que fazer, por que e quando conferir o resultado. O padrão é conferir em **14 dias**. Para erros técnicos, basta rodar o teste de novo depois do conserto.
