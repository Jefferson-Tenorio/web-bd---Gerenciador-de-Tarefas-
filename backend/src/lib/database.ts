/**
 * Conexão com os dois bancos da aplicação.
 *
 * - Postgres (relacional), via driver `pg` e SQL: usuários e tokens revogados.
 *   As tabelas estão em db/schema.sql.
 * - MongoDB (não relacional), via Mongoose: tarefas.
 */
import mongoose from "mongoose";
import { Pool } from "pg";

import { env } from "./env";

export const pool = new Pool({ connectionString: env.databaseUrl });

// Sem este tratador, uma conexão ociosa que caia derruba a API inteira.
pool.on("error", (error) => console.error("[ERRO] Postgres:", error.message));

export async function connectDatabases(): Promise<void> {
  // O pool só conecta na primeira consulta: esta falha cedo se o banco estiver fora.
  await pool.query("SELECT 1");
  console.log("✓ Postgres conectado");
  await mongoose.connect(env.mongoUrl);
  console.log("✓ MongoDB conectado");
}

export async function getDatabaseStatus() {
  const postgres = await pool
    .query("SELECT 1")
    .then(() => "ok")
    .catch(() => "error");
  const mongo =
    mongoose.connection.readyState === mongoose.ConnectionStates.connected
      ? "ok"
      : "error";
  return { postgres, mongo };
}
