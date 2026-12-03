/**
 * Tela de tarefas do usuário logado.
 *
 * Reúne o formulário de nova tarefa, os filtros de prioridade e status e a
 * lista em árvore. Os dados e as ações vêm do hook useTasks; filtrar e ordenar
 * acontecem na própria tela, sem nova chamada à API.
 */
import { useState } from "react";

import {
  filterTree,
  sortTree,
  type PriorityFilter,
  type StatusFilter,
} from "../taskTree";
import { PRIORITIES, PRIORITY_LABEL } from "../types";
import { useTasks } from "../useTasks";
import { TaskForm } from "./TaskForm";
import { TaskItem } from "./TaskItem";

export function TasksPage() {
  const { tasks, loading, error, clearError, create, update, remove } =
    useTasks();
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const visibleTasks = sortTree(
    filterTree(tasks, priorityFilter, statusFilter),
  );

  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-xl bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Nova tarefa</h2>
        <TaskForm
          submitLabel="Adicionar"
          onSubmit={(values) => create({ ...values, parentId: null })}
        />
      </section>

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Minhas tarefas</h2>

          <div className="flex flex-wrap gap-3 text-sm">
            <label className="flex items-center gap-2">
              Prioridade
              <select
                value={priorityFilter}
                onChange={(e) =>
                  setPriorityFilter(e.target.value as PriorityFilter)
                }
                className="input w-auto py-1"
              >
                <option value="ALL">Todas</option>
                {PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {PRIORITY_LABEL[priority]}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              Status
              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as StatusFilter)
                }
                className="input w-auto py-1"
              >
                <option value="ALL">Todas</option>
                <option value="PENDING">Pendentes</option>
                <option value="DONE">Concluídas</option>
              </select>
            </label>
          </div>
        </div>

        {loading && <p className="text-slate-500">Carregando...</p>}

        {!loading && visibleTasks.length === 0 && (
          <p className="rounded-lg bg-white p-6 text-center text-slate-500">
            Nenhuma tarefa por aqui.
          </p>
        )}

        <ul className="flex flex-col gap-2">
          {visibleTasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              actions={{ create, update, remove }}
            />
          ))}
        </ul>
      </section>

      {/* Erro de qualquer ação, como "Conclua as N subtarefa(s) pendente(s) primeiro" */}
      {error && (
        <div className="fixed right-4 bottom-4 flex max-w-sm items-start gap-3 rounded-lg bg-red-600 p-4 text-white shadow-lg">
          <span>{error}</span>
          <button onClick={clearError} className="font-semibold underline">
            Fechar
          </button>
        </div>
      )}
    </div>
  );
}
