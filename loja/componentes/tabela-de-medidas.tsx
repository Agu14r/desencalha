import { estaLigado } from "@/lib/defeitos";
import { lerMedidas } from "@/lib/medidas";

export function TabelaDeMedidas({ texto }: { texto: string }) {
  const { colunas, linhas } = lerMedidas(texto);
  return (
    <table className="medidas">
      <caption>Tabela de medidas</caption>
      <thead>
        <tr>
          <th scope="col">Tamanho</th>
          {colunas.map((coluna) => (
            <th key={coluna} scope="col">
              {!estaLigado("coluna-sem-titulo") && coluna}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {linhas.map(({ tamanho, valores }) => (
          <tr key={tamanho}>
            <th scope="row">{tamanho}</th>
            {valores.map((valor, i) => (
              <td key={colunas[i]}>{valor}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
