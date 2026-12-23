// O comando "npm run painel": deixa o robô à disposição do pop-up da loja.
import { conectar } from "@desencalha/banco";
import { PASTA_DOS_RELATORIOS } from "./analisar.ts";
import { criarServidor, lerChave } from "./painel/servidor.ts";

const loja = process.env.LOJA_URL || "http://localhost:3000";
const porta = Number(
  new URL(process.env.PAINEL_URL || "http://localhost:4000").port,
);

const banco = conectar();
// Uma análise que ficou pela metade não vai mais terminar.
await banco.analise.updateMany({
  where: { situacao: "em_andamento" },
  data: { situacao: "falhou", fim: new Date() },
});
const servidor = criarServidor({
  banco,
  loja,
  pastaDosRelatorios: PASTA_DOS_RELATORIOS,
  chave: await lerChave(PASTA_DOS_RELATORIOS),
});
servidor.on("error", (erro: NodeJS.ErrnoException) => {
  console.error(
    erro.code === "EADDRINUSE"
      ? `A porta ${porta} já está em uso. O painel já está aberto em outro terminal?`
      : erro,
  );
  process.exit(1);
});
servidor.listen(porta, "localhost", () => {
  console.log(`
  Sua loja com o robô:  http://localhost:${porta}/abrir
  Painel completo:      http://localhost:${porta}
`);
});
