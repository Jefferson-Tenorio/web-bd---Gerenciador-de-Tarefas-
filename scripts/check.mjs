/**
 * Roda todas as verificações de qualidade em sequência (`npm run check`):
 * typecheck e build do backend e do frontend.
 *
 * Enquanto uma etapa passa, a saída dela fica escondida, para o resultado caber
 * numa tela. Na primeira falha, o script para e mostra o log completo.
 */
import { spawnSync } from "node:child_process";
import path from "node:path";

const PREFIX = "\x1b[36m[check]\x1b[0m";
const OK = "\x1b[32m✓\x1b[0m";
const FAIL = "\x1b[31m✗\x1b[0m";
const ROOT = path.resolve(import.meta.dirname, "..");

const STAGES = [
  { label: "backend typecheck", cwd: "backend", command: "npm run typecheck" },
  {
    label: "frontend typecheck",
    cwd: "frontend",
    command: "npm run typecheck",
  },
  { label: "backend build", cwd: "backend", command: "npm run build" },
  { label: "frontend build", cwd: "frontend", command: "npm run build" },
];

function runStage(stage, stdio) {
  return spawnSync(stage.command, {
    cwd: path.join(ROOT, stage.cwd ?? "."),
    stdio,
    shell: true,
  });
}

function main() {
  for (const stage of STAGES) {
    process.stdout.write(`${PREFIX} ${stage.label}... `);
    if (runStage(stage, ["ignore", "pipe", "pipe"]).status === 0) {
      console.log(OK);
      continue;
    }

    // Roda a etapa que falhou de novo, agora mostrando o log completo.
    console.log(FAIL);
    console.error(
      `\n${PREFIX} ${FAIL} Failed at "${stage.label}". Full log:\n`,
    );
    process.exit(runStage(stage, "inherit").status ?? 1);
  }

  console.log(`${PREFIX} \x1b[32mAll checks passed.\x1b[0m`);
}

main();
