import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// O .env fica na raiz do projeto, e o Next.js só procura na pasta da loja.
if (existsSync("../.env")) process.loadEnvFile("../.env");

const nextConfig: NextConfig = {
  transpilePackages: ["@desencalha/banco"],
  // O botão do Next.js cobria a legenda das fotos que o robô tira.
  devIndicators: false,
  // As fotos já vêm no tamanho certo. Sem isto, elas não abririam na cópia da
  // loja que vai para a internet, que não tem servidor.
  images: { unoptimized: true },
};

export default nextConfig;
