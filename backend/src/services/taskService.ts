/**
 * Regras de negócio das tarefas, guardadas no MongoDB.
 *
 * Recebe o usuário já autenticado pelo taskController e aplica as regras que o
 * banco não garante sozinho:
 * - toda consulta filtra por `userId`, então um usuário nunca vê a tarefa de outro;
 * - uma tarefa só pode ser concluída quando todas as subtarefas estiverem concluídas;
 * - excluir uma tarefa exclui também as subtarefas (cascata feita pela aplicação).
 *
 * A validação dos campos fica no schema (models/task.ts).
 */
import { isValidObjectId } from "mongoose";

import { AppError } from "../lib/appError";
import {
  TaskModel,
  toTask,
  type Task,
  type TaskInput,
  type TaskNode,
} from "../models/task";

/** Busca as tarefas do usuário numa consulta só e monta a árvore em memória. */
export async function getTree(userId: string): Promise<TaskNode[]> {
  return buildTree(await findAllByUser(userId));
}

export async function create(userId: string, input: TaskInput): Promise<Task> {
  const { title, description, priority, dueDate, parentId } = input;

  if (parentId && !(await findTask(parentId, userId))) {
    throw new AppError("Tarefa pai não encontrada", 404);
  }

  const createdTask = await TaskModel.create({
    userId,
    title,
    description,
    priority,
    dueDate,
    parentId: parentId || null,
  });
  return toTask(createdTask.toObject());
}

export async function update(
  id: string,
  userId: string,
  input: TaskInput,
): Promise<Task> {
  // userId e parentId ficam de fora: uma tarefa não muda de dono nem de pai.
  const { title, description, priority, dueDate, done } = input;

  if (done === true) {
    const userTasks = await findAllByUser(userId);
    const pendingSubtasks = userTasks.filter(
      (task) => task.parentId === id && !task.done,
    );
    if (pendingSubtasks.length > 0) {
      throw new AppError(
        `Conclua as ${pendingSubtasks.length} subtarefa(s) pendente(s) primeiro`,
        400,
      );
    }
  }

  if (!isValidObjectId(id)) throw new AppError("Tarefa não encontrada", 404);

  const updatedTask = await TaskModel.findOneAndUpdate(
    { _id: id, userId },
    { title, description, priority, dueDate, done },
    // Devolve a tarefa já alterada e aplica as validações do schema também no update.
    { returnDocument: "after", runValidators: true },
  ).lean();
  if (!updatedTask) throw new AppError("Tarefa não encontrada", 404);

  return toTask(updatedTask);
}

/** Exclui a tarefa e todos os descendentes; devolve quantas foram apagadas. */
export async function remove(id: string, userId: string): Promise<number> {
  const userTasks = await findAllByUser(userId);
  if (!userTasks.some((task) => task.id === id)) {
    throw new AppError("Tarefa não encontrada", 404);
  }

  // O Mongo não tem ON DELETE CASCADE: a aplicação junta os ids dos descendentes.
  const idsToDelete = [id, ...collectDescendantIds(id, userTasks)];
  const { deletedCount } = await TaskModel.deleteMany({
    _id: { $in: idsToDelete },
    userId,
  });
  return deletedCount;
}

// ---- consultas ---------------------------------------------------------

async function findAllByUser(userId: string): Promise<Task[]> {
  // O _id desempata tarefas criadas no mesmo milissegundo, para a ordem ser sempre a mesma.
  // .lean() devolve objetos simples, mais leves que documentos do Mongoose.
  const documents = await TaskModel.find({ userId })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  return documents.map(toTask);
}

async function findTask(id: string, userId: string): Promise<Task | null> {
  if (!isValidObjectId(id)) return null;
  const document = await TaskModel.findOne({ _id: id, userId }).lean();
  return document ? toTask(document) : null;
}

// ---- funções puras -----------------------------------------------------

/** Transforma a lista plana em árvore: cada tarefa entra no `subtasks` do seu pai. */
function buildTree(tasks: Task[]): TaskNode[] {
  const nodesById = new Map<string, TaskNode>();
  for (const task of tasks) nodesById.set(task.id, { ...task, subtasks: [] });

  const roots: TaskNode[] = [];
  for (const node of nodesById.values()) {
    const parent = node.parentId ? nodesById.get(node.parentId) : undefined;
    if (parent) parent.subtasks.push(node);
    else roots.push(node);
  }
  return roots;
}

/** Ids dos filhos, netos, bisnetos... de uma tarefa. */
function collectDescendantIds(id: string, tasks: Task[]): string[] {
  const children = tasks.filter((task) => task.parentId === id);
  return children.flatMap((child) => [
    child.id,
    ...collectDescendantIds(child.id, tasks),
  ]);
}
