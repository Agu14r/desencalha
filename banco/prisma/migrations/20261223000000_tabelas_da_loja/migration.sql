-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "categorias" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,

    CONSTRAINT "categorias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "produtos" (
    "id" SERIAL NOT NULL,
    "nome" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "descricao" TEXT NOT NULL,
    "preco_centavos" INTEGER NOT NULL,
    "custo_centavos" INTEGER NOT NULL,
    "tabela_medidas" TEXT,
    "frete_centavos" INTEGER NOT NULL,
    "prazo_entrega_dias" INTEGER NOT NULL,
    "entrou_em" DATE NOT NULL,
    "voltou_ao_estoque_em" DATE,
    "categoria_id" INTEGER NOT NULL,

    CONSTRAINT "produtos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "variacoes" (
    "id" SERIAL NOT NULL,
    "tamanho" TEXT NOT NULL DEFAULT 'Único',
    "estoque" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,

    CONSTRAINT "variacoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fotos" (
    "id" SERIAL NOT NULL,
    "endereco" TEXT NOT NULL,
    "ordem" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,

    CONSTRAINT "fotos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "metricas_diarias" (
    "dia" DATE NOT NULL,
    "visitas" INTEGER NOT NULL,
    "carrinhos" INTEGER NOT NULL,
    "vendas" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,

    CONSTRAINT "metricas_diarias_pkey" PRIMARY KEY ("produto_id","dia")
);

-- CreateTable
CREATE TABLE "pedidos" (
    "id" SERIAL NOT NULL,
    "criado_em" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_centavos" INTEGER NOT NULL,

    CONSTRAINT "pedidos_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "categorias_nome_key" ON "categorias"("nome");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_slug_key" ON "categorias"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "produtos_slug_key" ON "produtos"("slug");

-- CreateIndex
CREATE INDEX "produtos_categoria_id_idx" ON "produtos"("categoria_id");

-- CreateIndex
CREATE UNIQUE INDEX "variacoes_produto_id_tamanho_key" ON "variacoes"("produto_id", "tamanho");

-- CreateIndex
CREATE UNIQUE INDEX "fotos_produto_id_ordem_key" ON "fotos"("produto_id", "ordem");

-- AddForeignKey
ALTER TABLE "produtos" ADD CONSTRAINT "produtos_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "variacoes" ADD CONSTRAINT "variacoes_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fotos" ADD CONSTRAINT "fotos_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "metricas_diarias" ADD CONSTRAINT "metricas_diarias_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Limites que o Prisma não sabe descrever no schema.
ALTER TABLE "produtos"
  ADD CONSTRAINT "produtos_valores_validos" CHECK (
    "preco_centavos" > 0 AND "custo_centavos" >= 0
    AND "frete_centavos" >= 0 AND "prazo_entrega_dias" >= 0
  );
ALTER TABLE "variacoes" ADD CONSTRAINT "variacoes_estoque_valido" CHECK ("estoque" >= 0);
ALTER TABLE "fotos" ADD CONSTRAINT "fotos_ordem_valida" CHECK ("ordem" >= 1);
ALTER TABLE "metricas_diarias"
  ADD CONSTRAINT "metricas_diarias_valores_validos" CHECK (
    "visitas" >= 0 AND "carrinhos" >= 0 AND "vendas" >= 0
  );
ALTER TABLE "pedidos" ADD CONSTRAINT "pedidos_total_valido" CHECK ("total_centavos" >= 0);
