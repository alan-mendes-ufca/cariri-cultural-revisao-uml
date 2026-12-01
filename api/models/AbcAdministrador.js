import database from "../infra/database.js";
import { ForbiddenError, InternalServerError, UnauthorizedError } from "../infra/errors.js";
import password from "./password.js";

const tipos = {};

// Classe abstrata do CLS01. Só administradores têm conta: o visitante não se
// autentica (RN-022). Cada especialização redefine can() (RN-066, RN-067).
export default class AbcAdministrador {
  constructor(row) {
    if (new.target === AbcAdministrador) {
      throw new InternalServerError({ cause: "AbcAdministrador é abstrata e não pode ser instanciada." });
    }
    this.id = row.id;
    this.nome = row.nome;
    this.email = row.email;
    this.senhaHash = row.senha_hash;
    this.ativo = Boolean(row.ativo);
  }

  static registrarTipo(nome, Classe) {
    tipos[nome] = Classe;
  }

  static fromRow(row) {
    const Classe = tipos[row.tipo_admin];
    if (!Classe) throw new InternalServerError({ cause: `Perfil desconhecido: ${row.tipo_admin}` });
    return new Classe(row);
  }

  static findOneById(id) {
    const row = database.get("SELECT * FROM administradores WHERE id = ?", [id]);
    return row ? AbcAdministrador.fromRow(row) : null;
  }

  static findOneByEmail(email) {
    const row = database.get("SELECT * FROM administradores WHERE email = ? COLLATE NOCASE", [email?.trim()]);
    return row ? AbcAdministrador.fromRow(row) : null;
  }

  // UC-038 / SEQ03. E1: credenciais inválidas; E2: conta inativa.
  // Conta sem vínculo com local não é erro: é o A1 (ver possuiVinculo).
  static async getAuthenticated(email, senha) {
    const administrador = AbcAdministrador.findOneByEmail(email);
    const senhaConfere = administrador ? await AbcAdministrador.comparePassword(senha ?? "", administrador.senhaHash) : false;

    if (!administrador || !senhaConfere) {
      // Mesma mensagem para e-mail e senha: não revela qual dos dois está errado.
      throw new UnauthorizedError({
        message: "E-mail ou senha não conferem.",
        action: "Verifique os dados e tente novamente.",
        codigo: "E1",
      });
    }
    if (!administrador.ativo) {
      throw new ForbiddenError({
        message: "Acesso negado: conta inativa.",
        action: "Procure o administrador da plataforma para reativar a conta.",
        codigo: "E2",
      });
    }
    return administrador;
  }

  static async hashPassword(senha) {
    return password.hash(senha);
  }

  static async comparePassword(senhaInformada, senhaHash) {
    return password.compare(senhaInformada, senhaHash);
  }

  static async create({ tipoAdmin, nome, email, senha, ativo = true }) {
    const senhaHash = await AbcAdministrador.hashPassword(senha);
    const { lastInsertRowid } = database.run(
      "INSERT INTO administradores (tipo_admin, nome, email, senha_hash, ativo) VALUES (?, ?, ?, ?, ?)",
      [tipoAdmin, nome, email, senhaHash, ativo ? 1 : 0],
    );
    return AbcAdministrador.findOneById(Number(lastInsertRowid));
  }

  // Método abstrato: cada perfil diz o que pode fazer.
  // eslint-disable-next-line no-unused-vars
  can(acao, recurso = null) {
    throw new InternalServerError({ cause: "can() é abstrato em AbcAdministrador." });
  }

  // Lança ForbiddenError quando can() nega. Usado pelos endpoints.
  assertCan(acao, recurso = null, { codigo = "E1", regra = "RN-066" } = {}) {
    if (!this.can(acao, recurso)) {
      throw new ForbiddenError({
        message: "Você não tem permissão para esta ação neste recurso.",
        action: "Verifique se o recurso pertence ao local que você administra.",
        codigo,
        regra,
      });
    }
  }

  // UC-038 A1: perfis que dependem de vínculo com local redefinem. Sem vínculo,
  // a sessão é criada, mas can() nega as ações de gestão (RN-067).
  possuiVinculo() {
    return true;
  }

  toJSON() {
    return { id: this.id, perfil: this.constructor.TIPO, nome: this.nome, email: this.email, ativo: this.ativo };
  }
}
