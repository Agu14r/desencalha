# Identidade visual

## A ideia

Desencalhar é tirar um barco da areia. Todo o visual vem daí:

- **produto parado** é um barco na areia;
- **produto que vende** é um barco na água, e quanto mais vende, mais longe da praia;
- **o robô** é uma boia: fica na água, vigia a loja e avisa onde está raso.

![O painel, com o mapa da maré](imagens/painel.png)

## Cores

| Nome      | Cor       | Onde                                                     |
| --------- | --------- | -------------------------------------------------------- |
| Fundo mar | `#0f2a3d` | textos, topo e botões                                    |
| Água      | `#1c7690` | o que está andando                                       |
| Céu       | `#d9eef2` | fundos leves                                             |
| Areia     | `#f6dfa6` | produto parado e causa provável                          |
| Boia      | `#d23321` | só o que precisa de atenção: erro grave e o que encalhou |

O vermelho perde a força se aparecer em tudo. Por isso, ele nunca é enfeite.

## Letra

[Overpass](https://overpassfont.org/), feita para placas de estrada: fácil de ler de longe e de relance. Vem junto com o projeto, sem buscar nada em outro site.

## O pop-up

O robô fala em uma frase curta, sempre com o mais urgente primeiro. Os olhos mostram o que ele está fazendo: piscam quando está parado e correm de um lado para o outro durante o teste.

![O pop-up testando a loja e mostrando um erro](imagens/pop-up.png)

## Regras

- **Cada tela tem uma mensagem principal,** escrita como conclusão. "R$ 8.159,00 encalhados em 5 produtos", e não "Resumo".
- **O tamanho segue a importância.** Se tudo tem o mesmo peso, nada chama atenção.
- **Uma cor sozinha não basta.** Todo estado também tem um texto.
- **Movimento só quando informa,** e nenhum para quem pediu menos animação no computador.
