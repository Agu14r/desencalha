# Identidade visual

## A ideia

Navigg vem de navegar: ele navega pela loja antes do cliente. Essa ideia aparece no nome, nas cores e no robô, que é uma boia: vigia a loja e avisa onde está raso. O produto e o robô têm o mesmo nome, "o Navigg".

![Navigg, com os dois g em forma de olhos](imagens/navigg.svg)

No nome escrito, os dois "g" são os olhos do robô, e o pingo do "i" é a luz da cabeça dele. No painel, os olhos acompanham o mouse. O nome tem sempre só a primeira letra maiúscula, e o amarelo só aparece no pingo.

Ela para aí. No painel, produto é produto, com foto e valor, e não um barco. Quem vende abre o painel para resolver um problema, e uma metáfora a mais é uma coisa a mais para decifrar.

![O painel, com os produtos em prateleiras e o detalhe ao lado](imagens/painel.png)

## Cores

| Nome      | Cor       | Onde                                                     |
| --------- | --------- | -------------------------------------------------------- |
| Fundo mar | `#0f2a3d` | textos e botões                                          |
| Céu       | `#bfe3ec` | topo e rodapé do painel                                  |
| Espuma    | `#e6f1f4` | o detalhe do produto e outros fundos leves               |
| Água      | `#1c7690` | o que está andando ou já foi resolvido                   |
| Areia     | `#f6dfa6` | produto parado e o que dá para arrumar depois            |
| Boia      | `#c92d1c` | só o que precisa de atenção: erro grave e o que encalhou |

O vermelho perde a força se aparecer em tudo. Por isso, ele nunca é enfeite.

## Letra

[Figtree](https://github.com/erikdkennedy/figtree), simples e arredondada, como os botões. Vem junto com o projeto, sem buscar nada em outro site.

## O painel

Os produtos ficam em prateleiras, e a ordem delas é a ordem da urgência: o que estraga a compra, o que está parado, o que dá para arrumar depois e o que vai bem. A etiqueta fica embaixo da foto, nunca por cima do produto. O detalhe abre ao lado, para ninguém perder o lugar na prateleira.

Os relatórios são escritos para outra pessoa, a que vai resolver. No de desenvolvimento entram os termos técnicos que ficam fora do resto do painel. O que veio do navegador, como código e endereços, aparece em letra de máquina.

![O relatório de um erro, com os passos, a foto e os dados técnicos](imagens/relatorio.png)

## O pop-up

O robô fala em uma frase curta, sempre com o mais urgente primeiro. Os olhos mostram o que ele está fazendo: piscam quando está parado e correm de um lado para o outro durante o teste.

Ele presta atenção: segue o mouse com os olhos, dá um pulinho quando alguém passa por cima e gira quando é clicado.

Quando o teste começa, a janela se recolhe para dentro dele, e ele sai com a lanterna para visitar até seis lugares da página: títulos, fotos e botões de verdade. O movimento é o de uma mola, com peso: acelera, freia e se inclina nas curvas. Um clique nele durante o passeio o faz voltar na hora. São cerca de 4 segundos que não atrasam nada, porque o teste já está rodando. Depois, a janela mostra o aparelho e o produto do momento, quanto falta e uma vitrine em que cada produto ganha um ✓ ou um alerta. Se algo falha, ele leva um susto e avisa em qual produto foi. Quem pediu menos animação no computador vai direto para a janela.

![O pop-up com a primeira tarefa e com um erro](imagens/pop-up.png)

Nas fotos dos produtos, o robô fica apagado no canto de baixo, para não disputar com o produto. Ele ganha cor com o mouse por cima, e um ponto vermelho marca quem estraga a compra ou está parado. A ficha abre pela conclusão e cresce de onde está, sem trocar de página.

![A ficha de um produto, pequena e expandida](imagens/ficha.png)

## Regras

- **Cada tela tem uma mensagem principal,** escrita como conclusão. "De cada 100 visitas, 2 viram venda", e não "Conversão".
- **Um problema por vez.** O mais urgente já abre inteiro, com imagem, motivo e botão. Resolveu, abre o próximo.
- **O tamanho segue a importância.** Se tudo tem o mesmo peso, nada chama atenção.
- **Uma cor sozinha não basta.** Todo estado também tem um texto.
- **Movimento só quando informa,** e nenhum para quem pediu menos animação no computador.

## A loja de teste

A Loja Aurora é outra marca, e precisa parecer uma: o robô trabalha na loja dos outros. Aurora é o amanhecer. O sol nasce no mar da capa, está inteiro no pedido recebido, pela metade no carrinho vazio e quase posto na página que não existe.

![A página inicial da loja](imagens/loja.png)

| Nome    | Cor       | Onde                                       |
| ------- | --------- | ------------------------------------------ |
| Tinta   | `#241a33` | textos e rodapé                            |
| Brasa   | `#ff7a3d` | o sol, os botões de compra e o que é atual |
| Pêssego | `#ffeadd` | avisos                                     |
| Céu     | `#dcebf8` | resumo do carrinho                         |

Os títulos usam Bricolage Grotesque e os textos, Instrument Sans. As duas vêm junto com o projeto.

O movimento responde a quem compra: a foto do cartão cresce até virar a da página, o número da sacola pula quando algo entra e o campo sem tamanho treme.
