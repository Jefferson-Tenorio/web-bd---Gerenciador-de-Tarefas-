/**
 * Hook com o estado da tela de tarefas: a árvore, o carregamento e o erro.
 *
 * Cada ação (criar, editar, excluir) chama a API e, se der certo, busca a
 * árvore de novo em vez de alterar o estado à mão; assim a tela sempre mostra
 * o que está no banco. As ações devolvem true ou false para o formulário saber
 * se pode fechar.
 */
import { useCallback, useEffect, useState } from "react";

import { api, getErrorMessage } from "./api";
import type { TaskInput, TaskNode, TaskPatch } from "./types";

export function useTasks() {
  const [tasks, setTasks] = useState<TaskNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reloadTasks = useCallback(
    () =>
      api
        .listTasks()
        .then(setTasks)
        .catch((error) => setError(getErrorMessage(error)))
        .finally(() => setLoading(false)),
    [],
  );

  useEffect(() => {
    reloadTasks();
  }, [reloadTasks]);

  async function runAndReload(action: Promise<unknown>) {
    try {
      await action;
      setError(null);
      await reloadTasks();
      return true;
    } catch (error) {
      setError(getErrorMessage(error));
      return false;
    }
  }

  return {
    tasks,
    loading,
    error,
    clearError: () => setError(null),
    create: (input: TaskInput) => runAndReload(api.createTask(input)),
    update: (id: string, patch: TaskPatch) =>
      runAndReload(api.updateTask(id, patch)),
    remove: (id: string) => runAndReload(api.deleteTask(id)),
  };
}
