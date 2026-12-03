# web&bd — Gerenciador de tarefas pessoais

Aplicação web para gerenciar tarefas pessoais, com **banco relacional (Postgres)** e **não relacional (MongoDB)**.
Mesma stack e mesma organização do projeto `furniro-all`, em versão mais enxuta.

| Requisito                                          | Onde está                                                                      |
| -------------------------------------------------- | ------------------------------------------------------------------------------ |
| Login / cadastro                                   | `backend/src/services/authService.ts`, `frontend/src/components/AuthPage.tsx`  |
| Tarefa com prioridade (Baixa/Média/Alta)           | `backend/src/models/task.ts`, `frontend/src/components/TaskForm.tsx`           |
| Gestão (criar, editar, concluir, excluir, filtrar) | `backend/src/services/taskService.ts`, `frontend/src/components/TasksPage.tsx` |
| Tarefa composta por outras tarefas                 | campo `parentId` + `buildTree()` + `TaskItem` recursivo                        |
| Banco relacional + não relacional                  | `docker-compose.yml` (Postgres + MongoDB)                                      |

## Como rodar

Precisa de **Node 22+** e **Docker**.

```bash
npm install
npm run setup   # .env, dependências, sobe os bancos, cria as tabelas e roda o seed
npm run dev     # API em http://localhost:3000 e site em http://localhost:5173
```

O backend não tem etapa de build: o [`tsx`](https://tsx.is) roda o TypeScript direto (`npm run dev`
com recarga automática, `npm start --prefix backend` sem). Só o frontend tem build
(`npm run build --prefix frontend`, que gera `frontend/dist/`), e só para publicar o site.

Usuários de teste: `admin / admin123` (já tem tarefas) e `user / user123`.

| Comando            | O que faz                                              |
| ------------------ | ------------------------------------------------------ |
| `npm run setup`    | Prepara tudo do zero                                   |
| `npm run dev`      | Sobe backend e frontend juntos                         |
| `npm run db:up`    | Sobe só os containers dos bancos                       |
| `npm run db:down`  | Para os containers (os dados ficam nos volumes)        |
| `npm run check`    | Typecheck dos dois lados (o `tsc` não gera arquivos)   |
| `npm run db:seed`  | Recria os usuários (Postgres) e as tarefas (MongoDB)   |
| `npm run db:reset` | Apaga e recria as tabelas do Postgres e roda o seed  |
| `npm run clean`    | Remove node_modules e dist                             |

> O Postgres fica na porta **5433** da máquina (não 5432) para não conflitar com outro Postgres local.

## Grafo do código

Abra [`docs/code-graph.html`](docs/code-graph.html) no navegador (funciona sem internet): os 26 arquivos
agrupados do frontend até os bancos, com as ligações reais entre eles (extraídas pelo AST) e, ao clicar
num arquivo, o que ele faz, por que existe e os cuidados. As descrições ficam em
`docs/code-graph-curation.json`: se um arquivo mudar, atualize o texto dele lá.

## Por que dois bancos? Quem guarda o quê

```
                 ┌──────────────────────────┐
  React (5173) ──►  API Express (3000)       │
                 │                          │
                 │  /auth ──► pg (SQL) ─────┼──► POSTGRES  (users, token_denylist)
                 │  /tasks ─► Mongoose ─────┼──► MONGODB   (tasks)
                 └──────────────────────────┘
```

**Postgres (relacional) — usuários e tokens revogados**

- Estrutura fixa e que quase nunca muda (id, username, senha).
- Precisa de garantias que o banco relacional dá de graça: `username` **UNIQUE** e
  **chave estrangeira** `token_denylist.user_id → users.id` com `ON DELETE CASCADE`.
- Sem ORM: o SQL das tabelas está em `backend/db/schema.sql` e as consultas, no `authService.ts`.

**MongoDB (não relacional) — tarefas**

- Cada tarefa é um **documento** JSON na coleção `tasks`. Campos opcionais (descrição, prazo) não
  exigem alterar uma tabela.
- A tarefa composta é uma **árvore por referência ao pai**: a subtarefa guarda `parentId` apontando
  para o `_id` da tarefa pai. Profundidade ilimitada.
- O que o Mongo **não** faz e a aplicação faz no lugar dele (bom ponto para discutir em aula):
  - **Cascata**: excluir uma tarefa apaga os descendentes em `remove()` do `taskService.ts`.
  - **Ligação entre bancos**: `task.userId` é o id do usuário do Postgres. Não existe chave
    estrangeira entre bancos diferentes: quem garante é o middleware de autenticação.

Exemplo de documento:

```json
{
  "_id": "6b10b2597d94dbe60b463ca4",
  "userId": "5fe4fcf3-81b4-42be-9ff5-80cda54f0431",
  "parentId": "6b10b24a558075b7911b164f",
  "title": "Montar os slides",
  "priority": "HIGH",
  "done": false,
  "dueDate": null
}
```

## Arquitetura do backend (MVC com uma camada de service)

Uma requisição passa sempre pelas mesmas camadas:

```
routes.ts ──► middleware (authenticate) ──► controller ──► service ──► Model
 endpoints                                    HTTP          regras      SQL/pg (Postgres)
                                                            de negócio  TaskModel (MongoDB)
```

- **Model**: `db/schema.sql` (Postgres) e `src/models/task.ts` (MongoDB).
- **View**: o JSON que a API devolve, desenhado pelo React.
- **Controller**: lê `req`, chama o service, escolhe o status e responde.
- **Service**: as regras de negócio (hash de senha, JWT, tokens revogados, árvore de tarefas, cascata).

```
backend/src/
├── index.ts               cria o app, middlewares globais, conecta nos bancos e sobe
├── routes.ts              TODOS os endpoints num lugar só (+ rate limit e authenticate)
├── controllers/           authController, taskController (funções)
├── services/              authService (Postgres via pg), taskService (MongoDB via Mongoose)
├── models/task.ts         schema Mongoose (também valida os campos) + tipos da tarefa
├── middlewares/           authenticate, errorHandler, requestLogger
├── lib/                   database (conexão com os 2 bancos), env, appError
└── types/express.d.ts     ensina o TypeScript que existe req.user
```

**Por que não há factories nem repositories** (o furniro tinha): cada repository teria uma única
implementação e não há testes trocando uma por outra; o pool do `pg` e os Models do Mongoose **já
são** a camada de acesso a dados. A factory só existia para montar as classes com `new` e chegou a
causar um import circular. Sem elas, os services chamam o banco direto e controllers/services são
módulos de funções simples (sem classes, sem `this`).

Regras de negócio das tarefas (`taskService.ts`):

1. Toda consulta filtra por `userId`: um usuário nunca vê a tarefa de outro.
2. Uma tarefa composta **só pode ser concluída quando todas as subtarefas estão concluídas**.
3. Excluir uma tarefa exclui todas as subtarefas (cascata na aplicação).

A **validação dos campos** (título obrigatório, prioridade LOW/MEDIUM/HIGH, tamanho máximo, data válida)
fica no schema do Mongoose em `models/task.ts`. Quando falha, o `errorHandler` responde 400 com a
mensagem em português.

### Endpoints

| Método | Rota             | Auth | Descrição                                                |
| ------ | ---------------- | ---- | -------------------------------------------------------- |
| GET    | `/health`        |      | estado dos dois bancos                                   |
| POST   | `/auth/register` |      | `{ username, password }`                                 |
| POST   | `/auth/login`    |      | devolve o token (5 tentativas/15min)                     |
| POST   | `/auth/logout`   | ✔    | revoga o token (grava o `jti` no Postgres)               |
| GET    | `/tasks`         | ✔    | árvore de tarefas do usuário                             |
| POST   | `/tasks`         | ✔    | `{ title, priority, description?, dueDate?, parentId? }` |
| PATCH  | `/tasks/:id`     | ✔    | qualquer campo + `done`                                  |
| DELETE | `/tasks/:id`     | ✔    | exclui a tarefa e as subtarefas                          |

### Autenticação (mesma ideia do furniro)

1. **Login**: bcrypt (`bcryptjs`) compara a senha com o hash do Postgres; a API assina um JWT (HS256) com
   `userId`, `username` e um `jti` único.
2. O token volta no corpo da resposta; o frontend guarda no Zustand (persistido no localStorage) e
   a função `request()` em `frontend/src/api.ts` manda em todas as requisições como
   `Authorization: Bearer <token>`.
3. **Cada requisição** protegida: o middleware `authenticate` chama `authService.authenticateToken`,
   que valida assinatura, expiração, issuer e audience e consulta a **denylist** no Postgres.
4. **Logout**: o `jti` entra na denylist, então o token para de funcionar na hora.

## Arquitetura do frontend

Só 5 pacotes em produção: `react`, `react-dom`, `zustand`, `tailwindcss` e `@tailwindcss/vite`.

```
frontend/src/
├── main.tsx              # ponto de entrada do React
├── App.tsx               # cabeçalho + decide: logado => TasksPage, senão => AuthPage
├── api.ts                # fetch nativo: anexa o token, trata erros, uma função por endpoint
├── authStore.ts          # Zustand com persist (sessão salva no localStorage)
├── useTasks.ts           # hook: busca, cria, edita, exclui e recarrega as tarefas
├── taskTree.ts           # funções puras: sortTree, filterTree, subtaskProgress
├── types.ts              # tipos de tarefa e rótulos de prioridade
├── index.css             # Tailwind + classes .input / .btn-primary / .btn-ghost
└── components/
    ├── AuthPage.tsx      # tela de login e cadastro (mesmo formulário)
    ├── TasksPage.tsx     # tela de tarefas: nova tarefa, filtros, lista, aviso de erro
    ├── TaskForm.tsx      # criar tarefa, criar subtarefa e editar
    └── TaskItem.tsx      # uma tarefa (RECURSIVO: desenha as subtarefas)
```

O ponto principal para explicar: **`TaskItem` desenha a si mesmo** para cada subtarefa
(`task.subtasks.map(sub => <TaskItem ... />)`), então a tela acompanha qualquer profundidade.

Escolhas para manter simples:

- **Sem rotas**: o app tem só duas telas, então o `App` escolhe pelo estado do login.
- **Sem pastas MVC nem `pages/`**: o React já separa assim — dados em `api.ts`/`authStore.ts`/
  `taskTree.ts`, estado e ações em `useTasks.ts`, tela em `components/` (as duas telas terminam em `Page`).
- **Formulários com `useState`** e validação nativa do HTML (`required`, `minLength`, `maxLength`);
  as regras de verdade ficam no backend, que devolve a mensagem de erro.
- **`fetch` nativo** no lugar do Axios: a função `request()` em `api.ts` faz o papel dos
  interceptors (adiciona o token e faz logout automático quando a API responde 401).

## Padrões do código

- **Todo arquivo começa com um comentário** (`/** ... */`) dizendo para que ele serve, que
  problema resolve e com quem conversa. É o melhor lugar para começar a ler.
- **Comentários só para o porquê**: regras de negócio e decisões que o código sozinho não explica
  (por exemplo, a mesma mensagem de erro no login ou o `timeZone: "UTC"` na data). O "o quê" fica a
  cargo dos nomes.
- **Exports nomeados** em todos os arquivos, `interface` para formatos de objeto e `type` para
  uniões; imports de pacotes primeiro e depois os locais.
- **Erros do backend** sempre como `throw new AppError(mensagem, status)`, e o `errorHandler` responde.
- Na sessão do frontend, `saveSession`/`clearSession` só guardam ou apagam o token; quem faz
  login e logout de verdade é a API.

## O que mudou em relação ao furniro-all

| furniro-all                                  | web&bd                                                       |
| -------------------------------------------- | ------------------------------------------------------------ |
| SQLite (um arquivo)                          | Postgres + MongoDB em `docker-compose.yml` (só os bancos)    |
| Dockerfile multi-stage da API                | removido: a API roda com `npm run dev`                       |
| `process.env` lido em várias factories       | centralizado em `src/lib/env.ts`                             |
| `bcrypt` (código nativo, precisa compilar)   | `bcryptjs` (mesma API, JavaScript puro)                      |
| validação manual no service                  | validação no schema do Mongoose                              |
| `try/catch` em cada controller               | não precisa: o Express 5 manda erros async ao `errorHandler` |
| Login e Register com formulários duplicados  | um `AuthPage` reaproveitado                                  |
| React Compiler, Swiper, Cloudinary, carrinho | removidos (fora do escopo)                                   |
| Logger imprimia a senha no terminal          | senha mascarada como `***`                                   |
| Token em cookie HttpOnly **e** header Bearer | só header Bearer (um caminho só)                             |
| `http-status-codes` (`StatusCodes.CREATED`)  | números direto (`201`)                                       |
| Vitest, CI e script `doctor`                 | removidos                                                    |
| ESLint e Prettier                            | removidos (o `tsc` continua checando os tipos)               |
| Axios                                        | `fetch` nativo (`frontend/src/api.ts`)                       |
| React Router + `ProtectedRoute`              | `App` escolhe a tela pelo estado do login                    |
| React Hook Form + Zod                        | `useState` + validação nativa do HTML                        |
| react-hot-toast                              | mensagem na tela (aviso fixo no canto para erros)            |
| 11 pastas no `src/` do frontend              | arquivos na raiz de `src/` + `components/`                   |
| Factories + Repositories + interfaces        | services usam pg e Mongoose direto                           |
| Classes com injeção pelo construtor          | módulos de funções (sem `new`, sem `this`)                   |
| Um arquivo de rotas por recurso              | `routes.ts` com todos os endpoints                           |

Mantidos: camadas routes → controller → service → model, JWT com Bearer + denylist,
rate limit, SQL com `pg` + seed, React + Vite + TypeScript + Tailwind, Zustand e os comandos `setup/check/clean` (agora direto no `package.json`, sem a pasta `scripts/`).
