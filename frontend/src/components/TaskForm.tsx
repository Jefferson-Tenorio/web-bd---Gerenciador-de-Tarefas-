/**
 * Formulário de tarefa, usado em três lugares: nova tarefa, nova subtarefa e
 * editar tarefa.
 *
 * Guarda todos os campos num único estado e, ao enviar, chama `onSubmit`, que
 * devolve se deu certo. Na criação (sem `initialValues`) limpa os campos depois
 * de salvar; na edição, quem decide fechar o formulário é o TaskItem.
 */
import { useState, type ChangeEvent, type FormEvent } from "react";

import { PRIORITIES, PRIORITY_LABEL, type TaskFormValues } from "../types";

interface TaskFormProps {
  initialValues?: TaskFormValues;
  submitLabel: string;
  onSubmit: (values: TaskFormValues) => Promise<boolean>;
  onCancel?: () => void;
  autoFocus?: boolean;
}

const EMPTY_FORM: TaskFormValues = {
  title: "",
  description: "",
  priority: "MEDIUM",
  dueDate: "",
};

export function TaskForm({
  initialValues,
  submitLabel,
  onSubmit,
  onCancel,
  autoFocus = false,
}: TaskFormProps) {
  const [values, setValues] = useState(initialValues ?? EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  // Um só handler para todos os campos: o atributo "name" diz qual campo mudou.
  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    setValues({ ...values, [e.target.name]: e.target.value });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const saved = await onSubmit(values);
    setSaving(false);
    if (saved && !initialValues) setValues(EMPTY_FORM);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          name="title"
          placeholder="O que precisa ser feito?"
          required
          maxLength={120}
          autoFocus={autoFocus}
          className="input flex-1"
          value={values.title}
          onChange={handleChange}
        />
        <select
          name="priority"
          className="input sm:w-32"
          value={values.priority}
          onChange={handleChange}
        >
          {PRIORITIES.map((priority) => (
            <option key={priority} value={priority}>
              {PRIORITY_LABEL[priority]}
            </option>
          ))}
        </select>
        <input
          name="dueDate"
          type="date"
          className="input sm:w-40"
          value={values.dueDate}
          onChange={handleChange}
        />
      </div>
      <textarea
        name="description"
        placeholder="Descrição (opcional)"
        rows={2}
        maxLength={1000}
        className="input resize-none"
        value={values.description}
        onChange={handleChange}
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-ghost">
            Cancelar
          </button>
        )}
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? "Salvando..." : submitLabel}
        </button>
      </div>
    </form>
  );
}
