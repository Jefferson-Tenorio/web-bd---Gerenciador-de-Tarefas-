/**
 * Comunicação com o backend, usando o fetch nativo do navegador.
 *
 * `request()` concentra o que toda chamada precisa: enviar JSON, anexar o
 * token da sessão, transformar respostas de erro em exceção e encerrar a
 * sessão quando a API responde 401. O objeto `api` tem uma função por endpoint.
 */
import { useAuthStore } from "./authStore";
import type { TaskInput, TaskNode, TaskPatch } from "./types";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:3000";

async function request<T>(method: string, path: string, body?: unknown) {
  const token = useAuthStore.getState().token;

  const response = await fetch(API_URL + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  }).catch(() => {
    throw new Error("Não foi possível conectar à API");
  });

  const responseBody = await response.json();

  if (!response.ok) {
    // Token expirado ou revogado: encerra a sessão e o App volta para o login.
    if (response.status === 401 && token) {
      useAuthStore.getState().clearSession();
    }
    throw new Error(responseBody.message ?? `Erro ${response.status}`);
  }
  return responseBody as T;
}

export function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Erro inesperado";
}

export const api = {
  login: (username: string, password: string) =>
    request<{ username: string; token: string }>("POST", "/auth/login", {
      username,
      password,
    }),
  register: (username: string, password: string) =>
    request("POST", "/auth/register", { username, password }),
  logout: () => request("POST", "/auth/logout"),

  listTasks: () => request<TaskNode[]>("GET", "/tasks"),
  createTask: (input: TaskInput) => request("POST", "/tasks", input),
  updateTask: (id: string, patch: TaskPatch) =>
    request("PATCH", `/tasks/${id}`, patch),
  deleteTask: (id: string) => request("DELETE", `/tasks/${id}`),
};
