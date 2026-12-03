/**
 * Middleware que protege as rotas que exigem login.
 *
 * Lê o token do header "Authorization: Bearer <token>" e o valida no
 * authService (assinatura, expiração e denylist). Se o token for válido,
 * preenche `req.user`; se não, lança um AppError 401 que o errorHandler
 * transforma em resposta.
 */
import type { NextFunction, Request, Response } from "express";

import { AppError } from "../lib/appError";
import { authenticateToken } from "../services/authService";

const BEARER_PREFIX = "Bearer ";

export function readBearerToken(req: Request): string | undefined {
  const authorizationHeader = req.headers.authorization;
  return authorizationHeader?.startsWith(BEARER_PREFIX)
    ? authorizationHeader.slice(BEARER_PREFIX.length)
    : undefined;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const token = readBearerToken(req);
  if (!token) throw new AppError("Não autenticado", 401);

  req.user = await authenticateToken(token);
  next();
}
