import { existsSync } from "node:fs";
import type { NextConfig } from "next";

// O .env fica na raiz do projeto, e o Next.js só procura na pasta da loja.
if (existsSync("../.env")) process.loadEnvFile("../.env");

const nextConfig: NextConfig = {
  transpilePackages: ["@desencalha/banco"],
  // O botão do Next.js cobria a legenda das fotos que o robô tira.
  devIndicators: false,
};

export default nextConfig;
