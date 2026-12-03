/**
 * Modelo da tarefa no MongoDB e os tipos que a API usa para ela.
 *
 * Cada tarefa é um documento da coleção "tasks". A tarefa composta é uma
 * árvore por referência ao pai: a subtarefa guarda em `parentId` o `_id` da
 * tarefa pai. O `userId` é o id do usuário no POSTGRES; como não existe chave
 * estrangeira entre bancos diferentes, quem garante essa ligação é a aplicação.
 *
 * O schema também valida os campos, e suas mensagens chegam ao usuário pelo
 * errorHandler.
 */
import { Schema, model, type Types } from "mongoose";

export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export type Priority = (typeof PRIORITIES)[number];

/** Tarefa no formato que a API devolve: id em string, sem detalhes do Mongo. */
export interface Task {
  id: string;
  userId: string;
  parentId: string | null;
  title: string;
  description: string;
  priority: Priority;
  done: boolean;
  dueDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Tarefa com as subtarefas dentro dela: é o que GET /tasks devolve. */
export interface TaskNode extends Task {
  subtasks: TaskNode[];
}

/** Corpo que o frontend envia em POST e PATCH /tasks (tudo opcional). */
export interface TaskInput {
  title?: string;
  description?: string;
  priority?: Priority;
  dueDate?: string | null;
  done?: boolean;
  parentId?: string | null;
}

type TaskDocument = Omit<Task, "id" | "parentId"> & {
  _id: Types.ObjectId;
  parentId: Types.ObjectId | null;
};

const taskSchema = new Schema<TaskDocument>(
  {
    userId: { type: String, required: true, index: true },
    parentId: { type: Schema.Types.ObjectId, default: null, index: true },
    title: {
      type: String,
      required: [true, "Título é obrigatório"],
      trim: true,
      maxlength: [120, "Título pode ter no máximo 120 caracteres"],
    },
    description: { type: String, default: "", trim: true, maxlength: 1000 },
    priority: {
      type: String,
      enum: {
        values: PRIORITIES,
        message: "Prioridade deve ser LOW, MEDIUM ou HIGH",
      },
      default: "MEDIUM",
    },
    done: { type: Boolean, default: false },
    dueDate: { type: Date, default: null }, // o Mongoose converte "" em null
  },
  // timestamps cria createdAt/updatedAt; versionKey: false remove o campo interno "__v".
  { timestamps: true, versionKey: false },
);

export const TaskModel = model<TaskDocument>("Task", taskSchema);

/** Converte o documento do Mongo para o formato da API. */
export function toTask({ _id, parentId, ...fields }: TaskDocument): Task {
  return {
    id: _id.toString(),
    parentId: parentId?.toString() ?? null,
    ...fields,
  };
}
