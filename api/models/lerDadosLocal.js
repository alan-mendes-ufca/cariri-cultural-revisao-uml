// Converte o corpo da requisição (camelCase vindo do app) nos dados que
// AbcLocal.insert e as subclasses esperam. Só copia o que foi enviado,
// para que o PATCH altere apenas os campos informados.

const TEXTO = [
  "nome",
  "descricao",
  "cidade",
  "endereco",
  "contato",
  "cnpj",
  "acessibilidade",
  "adequacaoInfantil",
  "informacoesSeguranca",
  "regrasDoLocal",
  "fonteDados",
  "dataUltimaVerificacao",
  "tipo",
  "servicosDisponiveis",
  "cardapio",
  "faixaPrecos",
  "formatoAtendimento",
  "inicio",
  "fim",
  "programacaoMusical",
];

export function lerDadosLocal(body = {}) {
  const dados = {};
  for (const campo of TEXTO) {
    if (body[campo] !== undefined && body[campo] !== null) dados[campo] = String(body[campo]).trim();
  }
  // classificado em (1..*): lista de ids. Aceita também um id único (categoriaId).
  if (body.categoriaIds !== undefined) {
    const lista = Array.isArray(body.categoriaIds) ? body.categoriaIds : [body.categoriaIds];
    dados.categoriaIds = lista.map(Number).filter((id) => Number.isInteger(id) && id > 0);
  } else if (body.categoriaId !== undefined) {
    dados.categoriaIds = [Number(body.categoriaId)];
  }
  if (body.localSedeId !== undefined) dados.localSedeId = body.localSedeId ? Number(body.localSedeId) : null;
  if (body.valorEntrada !== undefined) dados.valorEntrada = body.valorEntrada;
  if (body.couvertArtistico !== undefined) dados.couvertArtistico = body.couvertArtistico;
  if (body.administradorId !== undefined) dados.administradorId = body.administradorId ? Number(body.administradorId) : null;

  if (body.palavrasChave !== undefined) {
    const lista = Array.isArray(body.palavrasChave) ? body.palavrasChave : String(body.palavrasChave).split(",");
    dados.palavrasChave = lista.map((p) => String(p).trim()).filter(Boolean);
  }
  if (Array.isArray(body.horarios)) {
    dados.horarios = body.horarios
      .filter((h) => h && h.abertura && h.fechamento)
      .map((h) => ({
        diaSemana: h.diaSemana ?? null,
        data: h.data ?? null,
        abertura: String(h.abertura),
        fechamento: String(h.fechamento),
        excepcional: Boolean(h.excepcional),
      }));
  }
  if (body.imagens !== undefined) {
    const lista = Array.isArray(body.imagens) ? body.imagens : [];
    dados.imagens = lista
      .map((i) => (typeof i === "string" ? { url: i } : i))
      .filter((i) => i?.url && String(i.url).trim())
      .map((i) => ({ url: String(i.url).trim(), legenda: i.legenda ?? "", fotoReal: i.fotoReal !== false }));
  }
  if (dados.dataUltimaVerificacao === "") dados.dataUltimaVerificacao = null;
  return dados;
}
