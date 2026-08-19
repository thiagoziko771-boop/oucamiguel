/* Utilidades compartilhadas pelas funções. Na Vercel o corpo às
   vezes já vem lido em req.body; localmente vem como fluxo. Este
   módulo esconde essa diferença para as rotas não se preocuparem. */

async function lerCorpo(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string' && req.body) return JSON.parse(req.body);

  const partes = [];
  for await (const pedaco of req) partes.push(pedaco);
  const bruto = Buffer.concat(partes).toString('utf8');
  return { _bruto: bruto, ...(bruto ? JSON.parse(bruto) : {}) };
}

async function lerCorpoBruto(req) {
  if (typeof req.body === 'string') return req.body;
  if (req.body && typeof req.body === 'object') return JSON.stringify(req.body);
  const partes = [];
  for await (const pedaco of req) partes.push(pedaco);
  return Buffer.concat(partes).toString('utf8');
}

function responder(res, codigo, corpo) {
  res.statusCode = codigo;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(corpo));
}

/* O painel trata success !== true como erro mesmo com HTTP 200.
   Devolver o dado cru faz ele exibir "Não foi possível concluir a
   operação" sobre uma resposta perfeitamente válida. */
const ok = (res, dados) => responder(res, 200, { success: true, data: dados });
const falha = (res, codigo, erro, mensagem) =>
  responder(res, codigo, { success: false, error: erro, message: mensagem });

const ipDoPedido = (req) =>
  String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
    .split(',')[0]
    .trim();

module.exports = { lerCorpo, lerCorpoBruto, responder, ok, falha, ipDoPedido };
