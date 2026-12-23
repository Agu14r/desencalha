// Apaga tudo o que há no banco e grava os dados inventados de novo.
import { cp, rm } from "node:fs/promises";
import { metricasDoProduto } from "./dados/metricas.ts";
import { categorias } from "./dados/produtos.ts";
import { conectar } from "./index.ts";

const FOTOS = new URL("../fotos/", import.meta.url);
const FOTOS_DA_LOJA = new URL("../../loja/public/fotos/", import.meta.url);

// Como este comando apaga dados, ele só roda no banco deste computador.
const servidor = new URL(process.env.DATABASE_URL ?? "postgresql://").hostname;
if (!["localhost", "127.0.0.1"].includes(servidor)) {
  throw new Error("Os dados inventados só podem ir para um banco local.");
}

const ordens = (quantidade: number) =>
  Array.from({ length: quantidade }, (_, i) => i + 1);

await rm(FOTOS_DA_LOJA, { recursive: true, force: true });
await cp(FOTOS, FOTOS_DA_LOJA, {
  recursive: true,
  filter: (origem) => !origem.endsWith(".md"),
});

const banco = conectar();
try {
  await banco.$transaction(async (tx) => {
    // RESTART IDENTITY faz os ids começarem do 1 e serem sempre os mesmos.
    await tx.$executeRaw`TRUNCATE categorias, produtos, variacoes, fotos, metricas_diarias, pedidos, analises, erros, diagnosticos, acoes RESTART IDENTITY`;

    for (const { nome, slug, produtos } of categorias) {
      const categoria = await tx.categoria.create({ data: { nome, slug } });

      for (const produto of produtos) {
        const { estoque, quantidadeFotos, ...dados } = produto;
        await tx.produto.create({
          data: {
            ...dados,
            categoriaId: categoria.id,
            variacoes: {
              create: Object.entries(estoque).map(([tamanho, quantidade]) => ({
                tamanho,
                estoque: quantidade,
              })),
            },
            fotos: {
              create: ordens(quantidadeFotos).map((ordem) => ({
                endereco: `/fotos/${produto.slug}-${ordem}.webp`,
                ordem,
              })),
            },
            metricas: { createMany: { data: metricasDoProduto(produto.slug) } },
          },
        });
      }
    }
  });

  console.log(
    `Banco pronto: ${await banco.produto.count()} produtos, ${await banco.foto.count()} fotos e ${await banco.metricaDiaria.count()} dias de números.`,
  );
} finally {
  await banco.$disconnect();
}
