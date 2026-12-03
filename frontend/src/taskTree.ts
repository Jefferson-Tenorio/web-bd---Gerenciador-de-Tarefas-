/**
 * Funções puras sobre a árvore de tarefas, usadas pela tela.
 *
 * Recebem a árvore que veio da API e devolvem um resultado novo, sem alterar a
 * original. Todas são recursivas, porque cada tarefa pode ter subtarefas em
 * qualquer profundidade.
 */
import type { Priority, TaskNode } from "./types";

export type StatusFilter = "ALL" | "PENDING" | "DONE";
export type PriorityFilter = "ALL" | Priority;

const PRIORITY_ORDER: Record<Priority, number> = {
  HIGH: 0,
  MEDIUM: 1,
  LOW: 2,
};

/** Ordena cada nível: pendentes primeiro, depois prioridade Alta > Média > Baixa. */
export function sortTree(tasks: TaskNode[]): TaskNode[] {
  return [...tasks]
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority],
    )
    .map((task) => ({ ...task, subtasks: sortTree(task.subtasks) }));
}

/**
 * Mantém a tarefa se ela OU algum descendente atende aos filtros. Assim uma
 * subtarefa encontrada continua aparecendo dentro das tarefas acima dela.
 */
export function filterTree(
  tasks: TaskNode[],
  priorityFilter: PriorityFilter,
  statusFilter: StatusFilter,
): TaskNode[] {
  const matchesFilters = (task: TaskNode) =>
    (priorityFilter === "ALL" || task.priority === priorityFilter) &&
    (statusFilter === "ALL" || (statusFilter === "DONE") === task.done);

  return tasks.flatMap((task) => {
    const subtasks = filterTree(task.subtasks, priorityFilter, statusFilter);
    return matchesFilters(task) || subtasks.length > 0
      ? [{ ...task, subtasks }]
      : [];
  });
}

/** Conta as subtarefas de todos os níveis: quantas estão concluídas e o total. */
export function subtaskProgress(task: TaskNode): {
  done: number;
  total: number;
} {
  return task.subtasks.reduce(
    (count, subtask) => {
      const nested = subtaskProgress(subtask);
      return {
        done: count.done + nested.done + Number(subtask.done),
        total: count.total + nested.total + 1,
      };
    },
    { done: 0, total: 0 },
  );
}
