/**
 * Popula os dois bancos com dados de demonstração (`npm run db:seed`).
 *
 * Antes, cria as tabelas do schema.sql. Com `--reset` (`npm run db:reset`),
 * apaga as tabelas do Postgres para recriá-las.
 *
 * Apaga e recria os usuários de teste no Postgres e as tarefas do admin no
 * MongoDB, incluindo uma tarefa composta com três níveis para mostrar a árvore.
 */
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import fs from "node:fs";
import path from "node:path";

import { pool } from "../src/lib/database";
import { env } from "../src/lib/env";
import { TaskModel } from "../src/models/task";

const TEST_USERS = [
  { username: "admin", password: "admin123" },
  { username: "user", password: "user123" },
];

async function createTables() {
  if (process.argv.includes("--reset")) {
    await pool.query("DROP TABLE IF EXISTS token_denylist, users");
  }
  await pool.query(fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8"));
}

async function seedUsers() {
  // O ON DELETE CASCADE apaga junto os tokens revogados.
  await pool.query("DELETE FROM users");

  const users = [];
  for (const { username, password } of TEST_USERS) {
    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await pool.query<{ id: string }>(
      "INSERT INTO users (username, password) VALUES ($1, $2) RETURNING id",
      [username, passwordHash],
    );
    users.push(rows[0]);
    console.log(`👤 [Postgres] Usuário criado: ${username} / ${password}`);
  }
  return users;
}

async function seedTasks(userId: string) {
  await TaskModel.deleteMany({});

  const presentationTask = await TaskModel.create({
    userId,
    title: "Apresentação de Web & BD",
    description: "Preparar a apresentação para a turma",
    priority: "HIGH",
  });
  const slidesTask = await TaskModel.create({
    userId,
    parentId: presentationTask._id,
    title: "Montar os slides",
    priority: "HIGH",
  });
  await TaskModel.create([
    {
      userId,
      parentId: slidesTask._id,
      title: "Diagrama Postgres x MongoDB",
      priority: "MEDIUM",
      done: true,
    },
    {
      userId,
      parentId: slidesTask._id,
      title: "Print das telas",
      priority: "LOW",
    },
    {
      userId,
      parentId: presentationTask._id,
      title: "Ensaiar a demo",
      priority: "MEDIUM",
    },
  ]);

  await TaskModel.create([
    { userId, title: "Comprar café", priority: "LOW", done: true },
    { userId, title: "Pagar a conta de luz", priority: "HIGH" },
  ]);

  console.log(
    `📝 [MongoDB] ${await TaskModel.countDocuments()} tarefas criadas`,
  );
}

async function main() {
  console.log("🌱 Iniciando o seed...");
  await createTables();
  const [admin] = await seedUsers();

  await mongoose.connect(env.mongoUrl);
  await seedTasks(admin.id);

  console.log("✅ Seed concluído!");
}

main()
  .catch((error) => {
    console.error("❌ Erro durante o seed:", error);
    process.exit(1);
  })
  .finally(async () => {
    await pool.end();
    await mongoose.disconnect();
  });
