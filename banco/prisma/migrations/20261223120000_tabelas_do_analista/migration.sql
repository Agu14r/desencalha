-- CreateEnum
CREATE TYPE "SituacaoDaAnalise" AS ENUM ('em_andamento', 'concluida', 'falhou');

-- CreateEnum
CREATE TYPE "Gravidade" AS ENUM ('grave', 'medio', 'leve');

-- CreateEnum
CREATE TYPE "SituacaoDoErro" AS ENUM ('confirmado', 'instavel');

-- CreateEnum
CREATE TYPE "Etapa" AS ENUM ('visita', 'carrinho', 'compra');

-- CreateEnum
CREATE TYPE "Confianca" AS ENUM ('alta', 'media', 'baixa');

-- CreateTable
CREATE TABLE "analises" (
    "id" SERIAL NOT NULL,
    "inicio" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fim" TIMESTAMPTZ(3),
    "situacao" "SituacaoDaAnalise" NOT NULL DEFAULT 'em_andamento',
    "data_de_referencia" DATE NOT NULL,
    "paginas_testadas" INTEGER NOT NULL DEFAULT 0,
    "inconclusos" TEXT[],

    CONSTRAINT "analises_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "erros" (
    "id" SERIAL NOT NULL,
    "tipo" TEXT NOT NULL,
    "gravidade" "Gravidade" NOT NULL,
    "situacao" "SituacaoDoErro" NOT NULL,
    "descricao" TEXT NOT NULL,
    "pagina" TEXT NOT NULL,
    "prova" TEXT NOT NULL,
    "analise_id" INTEGER NOT NULL,
    "produto_id" INTEGER,

    CONSTRAINT "erros_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "diagnosticos" (
    "id" SERIAL NOT NULL,
    "dias_parado" INTEGER NOT NULL,
    "valor_parado_centavos" INTEGER NOT NULL,
    "etapa" "Etapa",
    "causa" TEXT NOT NULL,
    "confianca" "Confianca",
    "numeros" JSONB NOT NULL,
    "analise_id" INTEGER NOT NULL,
    "produto_id" INTEGER NOT NULL,

    CONSTRAINT "diagnosticos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "acoes" (
    "id" SERIAL NOT NULL,
    "prioridade" INTEGER NOT NULL,
    "o_que_fazer" TEXT NOT NULL,
    "por_que" TEXT NOT NULL,
    "conferir_em" DATE,
    "analise_id" INTEGER NOT NULL,
    "erro_id" INTEGER,
    "diagnostico_id" INTEGER,

    CONSTRAINT "acoes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "erros_analise_id_idx" ON "erros"("analise_id");

-- CreateIndex
CREATE UNIQUE INDEX "diagnosticos_analise_id_produto_id_key" ON "diagnosticos"("analise_id", "produto_id");

-- CreateIndex
CREATE UNIQUE INDEX "acoes_analise_id_prioridade_key" ON "acoes"("analise_id", "prioridade");

-- AddForeignKey
ALTER TABLE "erros" ADD CONSTRAINT "erros_analise_id_fkey" FOREIGN KEY ("analise_id") REFERENCES "analises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "erros" ADD CONSTRAINT "erros_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnosticos" ADD CONSTRAINT "diagnosticos_analise_id_fkey" FOREIGN KEY ("analise_id") REFERENCES "analises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "diagnosticos" ADD CONSTRAINT "diagnosticos_produto_id_fkey" FOREIGN KEY ("produto_id") REFERENCES "produtos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_analise_id_fkey" FOREIGN KEY ("analise_id") REFERENCES "analises"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_erro_id_fkey" FOREIGN KEY ("erro_id") REFERENCES "erros"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "acoes" ADD CONSTRAINT "acoes_diagnostico_id_fkey" FOREIGN KEY ("diagnostico_id") REFERENCES "diagnosticos"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Limites que o Prisma não sabe descrever no schema.
ALTER TABLE "diagnosticos"
  ADD CONSTRAINT "diagnosticos_valores_validos" CHECK (
    "dias_parado" >= 0 AND "valor_parado_centavos" >= 0
  );
ALTER TABLE "acoes"
  ADD CONSTRAINT "acoes_prioridade_valida" CHECK ("prioridade" >= 1),
  ADD CONSTRAINT "acoes_uma_origem" CHECK (num_nonnulls("erro_id", "diagnostico_id") = 1);
