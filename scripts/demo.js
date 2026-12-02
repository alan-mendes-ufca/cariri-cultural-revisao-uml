// npm run demo: sobe a API (Next.js, com o banco recriado pelo seed) e o app no
// navegador (Expo Web) em modo demonstração, e abre uma aba por perfil:
//   visitante (sem login), plataforma, equipamento (museu) e estabelecimento (gastronomia).
// Ctrl+C encerra tudo.
//
// Variáveis opcionais:
//   DEMO_NO_OPEN=1   não abre o navegador (só imprime os links)
//   API_PORT=3000    porta da API
//   APP_PORT=8081    porta do Expo

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..");
const API_DIR = join(RAIZ, "api");
const APP_DIR = join(RAIZ, "mobile");
const API_PORT = process.env.API_PORT ?? "3000";
const APP_PORT = process.env.APP_PORT ?? "8081";
const API_URL = `http://localhost:${API_PORT}`;
const APP_URL = `http://localhost:${APP_PORT}`;
const SENHA_TESTE = "cariri-teste-2026"; // api/infra/seed.js
const WIN = process.platform === "win32";
const NPM = WIN ? "npm.cmd" : "npm";
const NPX = WIN ? "npx.cmd" : "npx";

const CLIENTES = [
  { rotulo: "Visitante", demo: "visitante" },
  { rotulo: "Admin. da plataforma", demo: "plataforma@cariri.test" },
  { rotulo: "Admin. de equipamento (Museu)", demo: "museu@cariri.test" },
  { rotulo: "Admin. de estabelecimento", demo: "gastronomia@cariri.test" },
];

const cores = { api: "\x1b[36m", app: "\x1b[35m", demo: "\x1b[33m" };
const log = (nome, msg) => console.log(`${cores[nome]}[${nome}]\x1b[0m ${msg}`);

// Instala as dependências na primeira execução.
for (const dir of [API_DIR, APP_DIR]) {
  if (!existsSync(join(dir, "node_modules"))) {
    log("demo", `instalando dependências em ${dir}...`);
    const r = spawnSync(NPM, ["install"], { cwd: dir, stdio: "inherit", shell: WIN });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
}

const filhos = [];
let encerrando = false;

function iniciar(nome, comando, args, opcoes) {
  const filho = spawn(comando, args, {
    ...opcoes,
    stdio: ["ignore", "pipe", "pipe"],
    detached: !WIN, // grupo próprio, para encerrar os netos (next, metro) junto
    shell: WIN,
  });
  const prefixar = (dados) => {
    for (const linha of dados.toString().split(/\r?\n/)) if (linha.trim()) log(nome, linha);
  };
  filho.stdout.on("data", prefixar);
  filho.stderr.on("data", prefixar);
  filho.on("exit", (codigo) => {
    if (encerrando) return;
    log(nome, `terminou com código ${codigo}; encerrando a demonstração.`);
    encerrar(codigo || 1);
  });
  filhos.push(filho);
  return filho;
}

function encerrar(codigo = 0) {
  if (encerrando) return;
  encerrando = true;
  for (const filho of filhos) {
    if (filho.exitCode !== null) continue;
    try {
      if (WIN) spawnSync("taskkill", ["/pid", String(filho.pid), "/T", "/F"]);
      else process.kill(-filho.pid, "SIGTERM");
    } catch {}
  }
  process.exit(codigo);
}
process.on("SIGINT", () => encerrar(0));
process.on("SIGTERM", () => encerrar(0));

async function esperar(url, nome, limiteMs = 180_000) {
  const inicio = Date.now();
  while (Date.now() - inicio < limiteMs) {
    try {
      const resposta = await fetch(url);
      if (resposta.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  log("demo", `${nome} não respondeu em ${url} após ${limiteMs / 1000}s.`);
  encerrar(1);
}

function abrir(url) {
  const [cmd, args] =
    process.platform === "darwin" ? ["open", [url]]
    : WIN ? ["cmd", ["/c", "start", "", url]]
    : ["xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", detached: true }).unref();
}

// 1. API: npm run dev já recria o banco, aplica as migrations e roda o seed.
log("demo", "subindo a API...");
iniciar("api", NPM, ["run", "dev", "--", "--port", API_PORT], { cwd: API_DIR });

// 2. App web em modo demonstração (login automático pela ?demo= da URL).
log("demo", "subindo o app (Expo Web)...");
iniciar("app", NPX, ["expo", "start", "--port", APP_PORT], {
  cwd: APP_DIR,
  env: {
    ...process.env,
    EXPO_PUBLIC_API_URL: API_URL,
    EXPO_PUBLIC_DEMO_SENHA: SENHA_TESTE,
  },
});

await esperar(`${API_URL}/api/v1/status`, "A API");
log("demo", `API pronta em ${API_URL}`);
await esperar(APP_URL, "O Expo");
log("demo", `app pronto em ${APP_URL}`);

console.log("\n\x1b[1mClientes de demonstração:\x1b[0m");
for (const { rotulo, demo } of CLIENTES) {
  const url = `${APP_URL}/?demo=${encodeURIComponent(demo)}`;
  console.log(`  ${rotulo.padEnd(32)} ${url}`);
  if (!process.env.DEMO_NO_OPEN) {
    abrir(url);
    await new Promise((r) => setTimeout(r, 700)); // abre em abas na ordem certa
  }
}
console.log("\nCtrl+C encerra a API e o app.\n");
