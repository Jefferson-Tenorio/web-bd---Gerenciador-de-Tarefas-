/**
 * Tipos da tarefa no frontend, espelhando o contrato da API.
 *
 * TaskNode é o que GET /tasks devolve; TaskInput e TaskPatch são os corpos
 * enviados em POST e PATCH /tasks. Também guarda os rótulos das prioridades.
 */
export const PRIORITIES = ["LOW", "MEDIUM", "HIGH"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const PRIORITY_LABEL: Record<Priority, string> = {
  LOW: "Baixa",
  MEDIUM: "Média",
  HIGH: "Alta",
};

export interface TaskNode {
  id: string;
  parentId: string | null;
  title: string;
  description: string;
  priority: Priority;
  done: boolean;
  dueDate: string | null;
  subtasks: TaskNode[];
}

export interface TaskFormValues {
  title: string;
  description: string;
  priority: Priority;
  dueDate: string; // "" significa sem prazo
}

export type TaskInput = TaskFormValues & { parentId: string | null };
export type TaskPatch = Partial<TaskFormValues> & { done?: boolean };
