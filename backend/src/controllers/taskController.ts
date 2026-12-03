/**
 * Camada HTTP das tarefas: listar, criar, editar e excluir.
 *
 * Todas essas rotas passam antes pelo middleware authenticate, por isso
 * `req.user` sempre existe aqui (daí o `!`). As regras ficam no taskService.
 */
import type { Request, Response } from "express";

import type { TaskInput } from "../models/task";
import * as taskService from "../services/taskService";

export async function list(req: Request, res: Response) {
  res.status(200).json(await taskService.getTree(req.user!.userId));
}

export async function create(req: Request, res: Response) {
  const task = await taskService.create(
    req.user!.userId,
    req.body as TaskInput,
  );
  res.status(201).json(task);
}

export async function update(req: Request, res: Response) {
  const task = await taskService.update(
    String(req.params.id),
    req.user!.userId,
    req.body as TaskInput,
  );
  res.status(200).json(task);
}

export async function remove(req: Request, res: Response) {
  const deleted = await taskService.remove(
    String(req.params.id),
    req.user!.userId,
  );
  res.status(200).json({ deleted });
}
