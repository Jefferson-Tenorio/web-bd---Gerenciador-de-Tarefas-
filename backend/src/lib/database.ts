/**
 * Conexão com os dois bancos da aplicação.
 *
 * - Postgres (relacional), via Prisma: usuários e tokens revogados.
 *   O Prisma lê a DATABASE_URL do .env sozinho.
 * - MongoDB (não relacional), via Mongoose: tarefas.
 */
import { PrismaClient } from "@prisma/client";
import mongoose from "mongoose";

import { env } from "./env";

export const prisma = new PrismaClient();

export async function connectDatabases(): Promise<void> {
  await prisma.$connect();
  console.log("✓ Postgres conectado");
  await mongoose.connect(env.mongoUrl);
  console.log("✓ MongoDB conectado");
}

export async function getDatabaseStatus() {
  const postgres = await prisma.$queryRaw`SELECT 1`
    .then(() => "ok")
    .catch(() => "error");
  const mongo =
    mongoose.connection.readyState === mongoose.ConnectionStates.connected
      ? "ok"
      : "error";
  return { postgres, mongo };
}
