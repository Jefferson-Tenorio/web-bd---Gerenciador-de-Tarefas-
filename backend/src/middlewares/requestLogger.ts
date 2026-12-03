/**
 * Middleware que escreve cada requisição no terminal: método, URL e corpo.
 *
 * Serve para acompanhar a API funcionando. O campo `password` é sempre
 * trocado por "***", para a senha nunca aparecer no log.
 */
import type { NextFunction, Request, Response } from "express";

export function requestLogger(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);

  const body = (req.body ?? {}) as Record<string, unknown>;
  if (req.method !== "GET" && Object.keys(body).length > 0) {
    const bodyWithoutPassword = body.password
      ? { ...body, password: "***" }
      : body;
    console.log("  Body:", JSON.stringify(bodyWithoutPassword));
  }

  next();
}
