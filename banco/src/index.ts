import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./gerado/client.ts";

export * from "./gerado/client.ts";

/** Abre a conexão com o banco. Quem chama deve fechar com `$disconnect()`. */
export function conectar(url = process.env.DATABASE_URL): PrismaClient {
  if (!url) {
    throw new Error(
      "DATABASE_URL não definida. Copie o .env.example para .env.",
    );
  }
  return new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
}
