/**
 * Camada HTTP da autenticação: cadastro, login e logout.
 *
 * Lê o corpo da requisição, chama o authService e escolhe o status da
 * resposta. Não tem try/catch porque, no Express 5, um erro lançado numa
 * função async já vai sozinho para o errorHandler.
 */
import type { Request, Response } from "express";

import { AppError } from "../lib/appError";
import { readBearerToken } from "../middlewares/authenticate";
import * as authService from "../services/authService";

interface CredentialsBody {
  username?: string;
  password?: string;
}

function readCredentials(req: Request) {
  const { username, password } = (req.body ?? {}) as CredentialsBody;
  if (!username || !password) {
    throw new AppError("Usuário e senha são obrigatórios", 400);
  }
  return { username, password };
}

export async function register(req: Request, res: Response) {
  const { username, password } = readCredentials(req);
  res.status(201).json(await authService.register(username, password));
}

// O token vai no corpo da resposta; o frontend o guarda e o devolve em
// "Authorization: Bearer <token>" nas próximas requisições.
export async function login(req: Request, res: Response) {
  const { username, password } = readCredentials(req);
  const token = await authService.login(username, password);
  res.status(200).json({ username, token });
}

export async function logout(req: Request, res: Response) {
  await authService.logout(readBearerToken(req));
  res.status(200).json({ message: "Logout realizado" });
}
