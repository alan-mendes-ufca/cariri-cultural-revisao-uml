// Igual ao models/password.js do nextlab: bcrypt com "pepper" vindo do ambiente.
import bcryptjs from "bcryptjs";

function getPepper() {
  if (!process.env.PASSWORD_PEPPER) throw new Error("PASSWORD_PEPPER não está configurado!");
  return process.env.PASSWORD_PEPPER;
}

async function hash(senha) {
  if (!senha) throw new Error("Senha não definida");
  const rounds = process.env.NODE_ENV === "production" ? 14 : 4;
  return bcryptjs.hash(senha + getPepper(), rounds);
}

async function compare(senhaInformada, senhaHash) {
  return bcryptjs.compare(senhaInformada + getPepper(), senhaHash);
}

const password = { hash, compare };
export default password;
