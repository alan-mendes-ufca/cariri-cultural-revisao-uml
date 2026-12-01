// Erros públicos da API, no mesmo padrão do nextlab.
// `codigo` liga o erro ao fluxo da especificação (E1, E2, A2...) e `regra`
// à regra de negócio ou ao diagrama (RN-066, ST02...). Isso ajuda na
// demonstração da correspondência entre modelo e implementação.

class PublicError extends Error {
  constructor({ message, action, statusCode, codigo, regra, campos, cause }) {
    super(message, { cause });
    this.action = action;
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.regra = regra;
    this.campos = campos;
  }

  toJSON() {
    const output = {
      name: this.name,
      message: this.message,
      action: this.action,
      status_code: this.statusCode,
    };
    if (this.codigo) output.codigo = this.codigo;
    if (this.regra) output.regra = this.regra;
    if (this.campos?.length) output.campos = this.campos;
    return output;
  }
}

export class InternalServerError extends PublicError {
  constructor({ cause } = {}) {
    super({
      message: "Um erro interno não esperado aconteceu.",
      action: "Entre em contato com o suporte.",
      statusCode: 500,
      cause,
    });
    this.name = "InternalServerError";
  }
}

export class ServicesError extends PublicError {
  constructor({ cause, message, action } = {}) {
    super({
      message: message || "Serviço indisponível no momento.",
      action: action || "Verifique se o serviço está disponível.",
      statusCode: 503,
      cause,
    });
    this.name = "ServiceError";
  }
}

export class MethodNotAllowedError extends PublicError {
  constructor() {
    super({
      message: "Método não permitido para este endpoint.",
      action: "Verifique o método HTTP enviado para esse endpoint.",
      statusCode: 405,
    });
    this.name = "MethodNotAllowedError";
  }
}

export class ValidationError extends PublicError {
  constructor({ message, action, codigo, regra, campos } = {}) {
    super({
      message: message || "Erro de validação.",
      action: action || "Corrija os dados enviados e tente novamente.",
      statusCode: 400,
      codigo,
      regra,
      campos,
    });
    this.name = "ValidationError";
  }
}

export class NotFoundError extends PublicError {
  constructor({ message, action, codigo, regra } = {}) {
    super({
      message: message || "Não foi possível encontrar o recurso solicitado.",
      action: action || "Verifique se os parâmetros enviados na consulta estão certos.",
      statusCode: 404,
      codigo,
      regra,
    });
    this.name = "NotFoundError";
  }
}

export class UnauthorizedError extends PublicError {
  constructor({ message, action, codigo, regra } = {}) {
    super({
      message: message || "Dados de autenticação não conferem.",
      action: action || "Verifique se os dados enviados estão corretos.",
      statusCode: 401,
      codigo,
      regra,
    });
    this.name = "UnauthorizedError";
  }
}

export class ForbiddenError extends PublicError {
  constructor({ message, action, codigo, regra } = {}) {
    super({
      message: message || "Acesso negado.",
      action: action || "Verifique se o seu perfil tem permissão para esta ação.",
      statusCode: 403,
      codigo,
      regra,
    });
    this.name = "ForbiddenError";
  }
}

// Recurso já existe (duplicidade) ou transição de estado inválida.
export class ConflictError extends PublicError {
  constructor({ message, action, codigo, regra } = {}) {
    super({
      message: message || "A operação conflita com o estado atual do recurso.",
      action: action || "Atualize os dados e tente novamente.",
      statusCode: 409,
      codigo,
      regra,
    });
    this.name = "ConflictError";
  }
}
