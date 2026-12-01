import retry from "async-retry";
import { SENHA_TESTE } from "../infra/seed.js";

export const origin = "http://localhost:3000";

async function waitForAllServices() {
  await retry(
    async () => {
      const response = await fetch(`${origin}/api/v1/status`);
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
    },
    { retries: 100, maxTimeout: 1000 },
  );
}

// Faz login com uma conta do seed e devolve o token da sessão.
async function login(email) {
  const response = await fetch(`${origin}/api/v1/sessoes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, senha: SENHA_TESTE }),
  });
  const body = await response.json();
  if (response.status !== 201) throw new Error(`Login falhou para ${email}: ${JSON.stringify(body)}`);
  return body.token;
}

// fetch com JSON e, se houver, o token no cabeçalho Authorization.
async function api(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${origin}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}

function diasAPartirDeHoje(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const orchestrator = { waitForAllServices, login, api, diasAPartirDeHoje, SENHA_TESTE };
export default orchestrator;
