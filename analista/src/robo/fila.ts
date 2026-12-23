/** Faz as tarefas na ordem em que chegam, no máximo `limite` ao mesmo tempo. */
export class Fila {
  readonly #limite: number;
  readonly #espera: (() => Promise<void>)[] = [];
  #fazendo = 0;

  constructor(limite: number) {
    this.#limite = limite;
  }

  adicionar<Resultado>(
    tarefa: () => Promise<Resultado>,
    { naFrente = false } = {},
  ): Promise<Resultado> {
    return new Promise((pronto, falhou) => {
      const fazer = () => tarefa().then(pronto, falhou);
      if (naFrente) this.#espera.unshift(fazer);
      else this.#espera.push(fazer);
      this.#chamarProximas();
    });
  }

  #chamarProximas() {
    while (this.#fazendo < this.#limite) {
      const fazer = this.#espera.shift();
      if (!fazer) return;
      this.#fazendo++;
      void fazer().finally(() => {
        this.#fazendo--;
        this.#chamarProximas();
      });
    }
  }
}
