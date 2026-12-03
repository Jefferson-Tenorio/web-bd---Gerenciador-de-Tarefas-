/**
 * Último middleware da API: transforma qualquer erro em resposta JSON.
 *
 * - AppError (lançado pelos services): responde com o status que ele carrega.
 * - Erro de validação do Mongoose: 400, com a mensagem definida no schema.
 * - Qualquer outro erro: 500, com o detalhe só no terminal.
 */
import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";

import { AppError } from "../lib/appError";

function invalidFieldMessage(field: string) {
  return `Valor inválido no campo "${field}"`;
}

// O Express só reconhece um tratador de erros pelos 4 parâmetros,
// por isso o `_next` precisa estar aqui mesmo sem ser usado.
export function errorHandler(
  error: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
) {
  if (error instanceof AppError) {
    res.status(error.statusCode).json({ message: error.message });
    return;
  }

  // Ao criar: campo obrigatório vazio, texto longo demais, prioridade fora da lista...
  if (error instanceof mongoose.Error.ValidationError) {
    const firstFieldError = Object.values(error.errors)[0];
    const message =
      firstFieldError instanceof mongoose.Error.CastError
        ? invalidFieldMessage(firstFieldError.path)
        : firstFieldError.message;
    res.status(400).json({ message });
    return;
  }

  // Ao editar: valor do tipo errado, como dueDate "abc".
  if (error instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: invalidFieldMessage(error.path) });
    return;
  }

  console.error(`[ERRO] ${req.method} ${req.url}:`, error);
  res.status(500).json({ message: "Erro interno do servidor" });
}
