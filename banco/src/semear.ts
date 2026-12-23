// Apaga tudo o que há no banco e grava os dados inventados de novo.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { metricasDoProduto } from "./dados/metricas.ts";
import { categorias } from "./dados/produtos.ts";
import { desenharFoto } from "./fotos.ts";
import { conectar } from "./index.ts";

const PASTA_DAS_FOTOS = new URL("../../loja/public/fotos/", import.meta.url);

// Como este comando apaga dados, ele só roda no banco deste computador.
const servidor = new URL(process.env.DATABASE_URL ?? "postgresql://").hostname;
if (!["localhost", "127.0.0.1"].includes(servidor)) {
  throw new Error("Os dados inventados só podem ir para um banco local.");
}

const enderecoDaFoto = (slug: string, ordem: number) => `${slug}-${ordem}.svg`;
const ordens = (quantidade: number) =>
  Array.from({ length: quantidade }, (_, i) => i + 1);

await rm(PASTA_DAS_FOTOS, { recursive: true, force: true });
await mkdir(PASTA_DAS_FOTOS, { recursive: true });

const banco = conectar();
try {
  await banco.$transaction(async (tx) => {
    // RESTART IDENTITY faz os ids começarem do 1 e serem sempre os mesmos.
    await tx.$executeRaw`TRUNCATE categorias, produtos, variacoes, fotos, metricas_diarias, pedidos, analises, erros, diagnosticos, acoes RESTART IDENTITY`;

    for (const { nome, slug, desenho, produtos } of categorias) {
      const categoria = await tx.categoria.create({ data: { nome, slug } });

      for (const produto of produtos) {
        const { estoque, quantidadeFotos, cor, ...dados } = produto;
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
                endereco: `/fotos/${enderecoDaFoto(produto.slug, ordem)}`,
                ordem,
              })),
            },
            metricas: { createMany: { data: metricasDoProduto(produto.slug) } },
          },
        });

        for (const ordem of ordens(quantidadeFotos)) {
          await writeFile(
            new URL(enderecoDaFoto(produto.slug, ordem), PASTA_DAS_FOTOS),
            desenharFoto(desenho, cor, ordem),
          );
        }
      }
    }
  });

  console.log(
    `Banco pronto: ${await banco.produto.count()} produtos, ${await banco.foto.count()} fotos e ${await banco.metricaDiaria.count()} dias de números.`,
  );
} finally {
  await banco.$disconnect();
}
