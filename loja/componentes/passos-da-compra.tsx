const PASSOS = ["Carrinho e frete", "Pagamento", "Pedido recebido"];

export function PassosDaCompra({ atual }: { atual: 1 | 2 | 3 }) {
  return (
    <ol className="passos" aria-label="Passos da compra">
      {PASSOS.map((nome, i) => (
        <li
          key={nome}
          className={i + 1 < atual ? "feito" : undefined}
          aria-current={i + 1 === atual ? "step" : undefined}
        >
          {nome}
        </li>
      ))}
    </ol>
  );
}
