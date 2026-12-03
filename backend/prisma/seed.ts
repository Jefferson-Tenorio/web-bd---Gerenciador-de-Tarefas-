/**
 * Popula os dois bancos com dados de demonstração (`npm run db:seed`).
 *
 * Apaga e recria os usuários de teste no Postgres e as tarefas do admin no
 * MongoDB, incluindo uma tarefa composta com três níveis para mostrar a árvore.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

import { env } from "../src/lib/env";
import { TaskModel } from "../src/models/task";

const prisma = new PrismaClient();

const TEST_USERS = [
  { username: "admin", password: "admin123" },
  { username: "user", password: "user123" },
];

async function seedUsers() {
  await prisma.tokenDenylist.deleteMany();
  await prisma.user.deleteMany();

  const users = [];
  for (const { username, password } of TEST_USERS) {
    const passwordHash = await bcrypt.hash(password, 10);
    users.push(
      await prisma.user.create({ data: { username, password: passwordHash } }),
    );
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
    await prisma.$disconnect();
    await mongoose.disconnect();
  });
