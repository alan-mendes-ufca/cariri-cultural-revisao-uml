import { createRouter } from "next-connect";
import controller from "../../../../infra/controller.js";
import { AbcLocal, Categoria, Evento } from "../../../../models/index.js";

// "Museu,Teatro" ou ?categorias=Museu&categorias=Teatro → ["Museu", "Teatro"]
function normalizarLista(valor) {
  const lista = Array.isArray(valor) ? valor : typeof valor === "string" ? valor.split(",") : [];
  return lista.map((item) => item.trim()).filter(Boolean);
}

// UC-004 (pesquisar por termo) e UC-005 (filtrar por categoria), ambos
// incluindo o UC-069 (validar parâmetros). Acesso público (RN-022).
//   GET /api/v1/locais?termo=juazeiro&categorias=Museu,Teatro
function getHandler(request, response) {
  Evento.expireFinished(new Date());

  const termo = typeof request.query.termo === "string" ? request.query.termo : "";
  const nomesCategorias = normalizarLista(request.query.categorias);

  // UC-069: taxonomia (E1), depois formato e cardinalidade (E2).
  const categorias = Categoria.validateApproved(nomesCategorias);
  AbcLocal.validateSearchParams(termo, categorias);

  let resultados = termo.trim() ? AbcLocal.findAllByTermo(termo) : AbcLocal.findAllPublished();

  // UC-005 A2: informa quais filtros não retornaram nada.
  const filtrosSemResultado = [];
  if (categorias.length) {
    const porCategoria = categorias.map((c) => ({ categoria: c, locais: AbcLocal.findAllByCategorias([c]) }));
    const ids = new Set();
    for (const { categoria, locais } of porCategoria) {
      const dentroDoTermo = locais.filter((l) => resultados.some((r) => r.id === l.id));
      if (dentroDoTermo.length === 0) filtrosSemResultado.push(categoria.nome);
      dentroDoTermo.forEach((l) => ids.add(l.id));
    }
    resultados = resultados.filter((l) => ids.has(l.id));
  }

  // UC-004 A1: nada encontrado → sugere categorias para nova pesquisa.
  const sugestoes = resultados.length === 0 ? Categoria.findAllApproved().map((c) => c.nome) : [];

  return response.status(200).json({
    termo: termo.trim(),
    categorias: categorias.map((c) => c.nome),
    total: resultados.length,
    resultados: resultados.map((l) => l.toResumo()),
    filtros_sem_resultado: filtrosSemResultado,
    sugestoes,
  });
}

export default createRouter()
  .use(controller.cors)
  .get(getHandler)
  .handler(controller.errorHandlers);
