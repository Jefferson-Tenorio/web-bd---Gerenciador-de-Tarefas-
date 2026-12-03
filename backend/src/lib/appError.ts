/**
 * Erro esperado da aplicação, com o status HTTP que deve virar resposta.
 *
 * Os services lançam, por exemplo, `new AppError("Tarefa não encontrada", 404)`
 * e o errorHandler responde com esse status e `{ message }`. Qualquer erro que
 * não seja um AppError vira 500.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
  }
}
