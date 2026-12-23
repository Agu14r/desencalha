import { conectar } from "@desencalha/banco";

type Banco = ReturnType<typeof conectar>;
const guardado = globalThis as typeof globalThis & { banco?: Banco };

/**
 * A conexão da loja com o banco. Ela fica guardada porque, em desenvolvimento,
 * o Next.js recarrega os arquivos e abriria uma conexão nova a cada mudança.
 */
export const abrirBanco = (): Banco => (guardado.banco ??= conectar());
