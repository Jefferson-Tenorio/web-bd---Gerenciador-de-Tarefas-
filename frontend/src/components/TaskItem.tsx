/**
 * Uma tarefa da lista, desenhada de forma recursiva.
 *
 * Mostra a tarefa (concluída, prioridade, prazo, progresso das subtarefas) e
 * seus botões, e renderiza a si mesmo para cada subtarefa; assim a tela
 * acompanha qualquer profundidade da árvore. Os formulários de editar e de
 * nova subtarefa abrem dentro do próprio item.
 */
import { useState } from "react";

import { subtaskProgress } from "../taskTree";
import {
  PRIORITY_LABEL,
  type Priority,
  type TaskInput,
  type TaskNode,
  type TaskPatch,
} from "../types";
import { TaskForm } from "./TaskForm";

interface TaskActions {
  create: (input: TaskInput) => Promise<boolean>;
  update: (id: string, patch: TaskPatch) => Promise<boolean>;
  remove: (id: string) => Promise<boolean>;
}

const PRIORITY_COLOR: Record<Priority, string> = {
  HIGH: "bg-red-100 text-red-700",
  MEDIUM: "bg-amber-100 text-amber-700",
  LOW: "bg-emerald-100 text-emerald-700",
};

function formatDate(iso: string) {
  // O prazo é salvo como meia-noite UTC; sem timeZone "UTC", o Brasil veria o dia anterior.
  return new Date(iso).toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

export function TaskItem({
  task,
  actions,
}: {
  task: TaskNode;
  actions: TaskActions;
}) {
  const [mode, setMode] = useState<"view" | "edit" | "addSub">("view");
  const [expanded, setExpanded] = useState(true);
  const { done: doneSubtasks, total: totalSubtasks } = subtaskProgress(task);
  const hasSubtasks = task.subtasks.length > 0;

  async function submitAndClose(action: Promise<boolean>) {
    const saved = await action;
    if (saved) setMode("view");
    return saved;
  }

  function handleDelete() {
    const subtasksWarning =
      totalSubtasks > 0 ? ` e suas ${totalSubtasks} subtarefa(s)` : "";
    if (confirm(`Excluir "${task.title}"${subtasksWarning}?`)) {
      actions.remove(task.id);
    }
  }

  return (
    <li className="rounded-lg border border-slate-200 bg-white">
      <div className="flex items-start gap-3 p-3">
        <input
          type="checkbox"
          checked={task.done}
          onChange={() => actions.update(task.id, { done: !task.done })}
          className="mt-1 size-4 accent-brand"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {hasSubtasks && (
              <button
                onClick={() => setExpanded(!expanded)}
                className="text-slate-400"
              >
                {expanded ? "▾" : "▸"}
              </button>
            )}
            <span
              className={
                task.done ? "text-slate-400 line-through" : "font-medium"
              }
            >
              {task.title}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${PRIORITY_COLOR[task.priority]}`}
            >
              {PRIORITY_LABEL[task.priority]}
            </span>
            {task.dueDate && (
              <span className="text-xs text-slate-500">
                Prazo: {formatDate(task.dueDate)}
              </span>
            )}
            {totalSubtasks > 0 && (
              <span className="text-xs text-slate-500">
                {doneSubtasks}/{totalSubtasks} subtarefas
              </span>
            )}
          </div>
          {task.description && (
            <p className="mt-1 text-sm text-slate-600">{task.description}</p>
          )}
        </div>

        <div className="flex shrink-0 gap-1 text-sm">
          <button onClick={() => setMode("addSub")} className="btn-ghost">
            + Sub
          </button>
          <button onClick={() => setMode("edit")} className="btn-ghost">
            Editar
          </button>
          <button onClick={handleDelete} className="btn-ghost text-red-600">
            Excluir
          </button>
        </div>
      </div>

      {mode === "edit" && (
        <div className="border-t border-slate-100 p-3">
          <TaskForm
            autoFocus
            submitLabel="Salvar"
            initialValues={{
              title: task.title,
              description: task.description,
              priority: task.priority,
              dueDate: task.dueDate?.slice(0, 10) ?? "",
            }}
            onCancel={() => setMode("view")}
            onSubmit={(values) =>
              submitAndClose(actions.update(task.id, values))
            }
          />
        </div>
      )}

      {mode === "addSub" && (
        <div className="border-t border-slate-100 bg-slate-50 p-3">
          <p className="mb-2 text-xs text-slate-500">
            Nova subtarefa de “{task.title}”
          </p>
          <TaskForm
            autoFocus
            submitLabel="Adicionar"
            onCancel={() => setMode("view")}
            onSubmit={(values) =>
              submitAndClose(actions.create({ ...values, parentId: task.id }))
            }
          />
        </div>
      )}

      {hasSubtasks && expanded && (
        <ul className="flex flex-col gap-2 border-l-2 border-indigo-100 py-2 pr-2 pl-6">
          {task.subtasks.map((subtask) => (
            <TaskItem key={subtask.id} task={subtask} actions={actions} />
          ))}
        </ul>
      )}
    </li>
  );
}
