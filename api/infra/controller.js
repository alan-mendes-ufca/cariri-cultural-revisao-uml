// Mesmo papel do infra/controller.js do nextlab: tratamento de erros,
// cookie de sessão, injeção do administrador autenticado e autorização.
// Diferença: o app React Native envia o token no cabeçalho
// "Authorization: Bearer <token>", além do cookie usado no navegador.

import * as cookie from "cookie";
import {
  ConflictError,
  ForbiddenError,
  InternalServerError,
  MethodNotAllowedError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from "./errors.js";
import { AbcAdministrador, Evento, Sessao } from "../models/index.js";

const ALLOWED_ORIGIN = process.env.CORS_ORIGIN || "*";

function setCorsHeaders(response) {
  response.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,PATCH,DELETE,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
}

function onNoMatchHandler(request, response) {
  setCorsHeaders(response);
  if (request.method === "OPTIONS") return response.status(204).end();
  const publicErrorObject = new MethodNotAllowedError();
  return response.status(publicErrorObject.statusCode).json(publicErrorObject);
}

function onErrorHandler(error, request, response) {
  setCorsHeaders(response);
  if (
    error instanceof ValidationError ||
    error instanceof NotFoundError ||
    error instanceof ForbiddenError ||
    error instanceof ConflictError
  ) {
    return response.status(error.statusCode).json(error);
  }

  if (error instanceof UnauthorizedError) {
    clearSessionCookie(response);
    return response.status(error.statusCode).json(error);
  }

  const publicErrorObject = new InternalServerError({ cause: error });
  console.error(publicErrorObject, error);
  return response.status(publicErrorObject.statusCode).json(publicErrorObject);
}

function cors(request, response, next) {
  setCorsHeaders(response);
  return next();
}

function setSessionCookie(token, response) {
  response.setHeader(
    "Set-Cookie",
    cookie.serialize("session_token", token, {
      path: "/",
      maxAge: Sessao.EXPIRATION_IN_MILLISECONDS / 1000,
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      sameSite: "lax",
    }),
  );
}

function clearSessionCookie(response) {
  response.setHeader(
    "Set-Cookie",
    cookie.serialize("session_token", "invalid", { path: "/", maxAge: -1, httpOnly: true }),
  );
}

function getSessionToken(request) {
  const header = request.headers.authorization;
  if (header?.startsWith("Bearer ")) return header.slice("Bearer ".length).trim();
  return request.cookies?.session_token;
}

// Se houver token, carrega a sessão e o administrador (Sessao.findOneValidByToken).
// Sem token, o usuário é o visitante, que não se autentica (RN-022).
function injectAnonymousOrAdministrador(request, response, next) {
  const token = getSessionToken(request);
  request.context = { ...request.context, administrador: null, sessao: null };

  if (token) {
    const sessao = Sessao.findOneValidByToken(token);
    const administrador = AbcAdministrador.findOneById(sessao.administradorId);
    if (!administrador?.ativo) {
      throw new UnauthorizedError({ message: "Conta administrativa inativa.", codigo: "E2" });
    }
    request.context.sessao = sessao;
    request.context.administrador = administrador;
  }
  return next();
}

// E1 dos casos administrativos (RN-023): sem sessão, nega e manda para o UC-038.
function requireAdministrador(request, response, next) {
  if (!request.context?.administrador) {
    throw new UnauthorizedError({
      message: "Esta ação exige uma sessão administrativa.",
      action: "Faça login (UC-038) e tente novamente.",
      codigo: "E1",
      regra: "RN-023",
    });
  }
  return next();
}

// RN-084 / ST04: antes de exibir locais e eventos, arquiva os eventos cujo
// período terminou. O SQLite não tem gatilho por tempo, então a expiração
// acontece na leitura: nenhum evento encerrado chega à resposta.
function expireEventos(request, response, next) {
  Evento.expireFinished(new Date());
  return next();
}

// Lê um id inteiro positivo da rota.
function parseId(value, nome = "id") {
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidationError({ message: `"${nome}" deve ser um número inteiro positivo.`, campos: [nome] });
  }
  return id;
}

const controller = {
  errorHandlers: {
    onNoMatch: onNoMatchHandler,
    onError: onErrorHandler,
  },
  cors,
  setSessionCookie,
  clearSessionCookie,
  injectAnonymousOrAdministrador,
  requireAdministrador,
  expireEventos,
  parseId,
};

export default controller;
