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

/* Devolve as formas possíveis do corpo, da mais fiel para a menos.
   Assinatura é feita sobre os BYTES enviados: qualquer diferença de
   espaço ou ordem quebra a conferência. Na Vercel o corpo chega já
   processado — às vezes como Buffer, às vezes como objeto — e o
   original se perde. Por isso devolvemos os candidatos e a conferência
   aceita se QUALQUER um bater. */
async function lerCorposPossiveis(req) {
  if (Buffer.isBuffer(req.body)) {
    const texto = req.body.toString('utf8');
    return [texto];
  }
  if (typeof req.body === 'string' && req.body) return [req.body];
  if (req.body && typeof req.body === 'object') {
    // objeto já processado: o texto original não existe mais
    return [JSON.stringify(req.body)];
  }
  const partes = [];
  for await (const pedaco of req) partes.push(pedaco);
  const bruto = Buffer.concat(partes).toString('utf8');
  if (!bruto) return [''];

  const candidatos = [bruto];
  try {
    const reserializado = JSON.stringify(JSON.parse(bruto));
    if (reserializado !== bruto) candidatos.push(reserializado);
  } catch {
    /* corpo que não é JSON: só o texto cru serve mesmo */
  }
  return candidatos;
}

async function lerCorpoBruto(req) {
  return (await lerCorposPossiveis(req))[0];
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

module.exports = { lerCorpo, lerCorpoBruto, lerCorposPossiveis, responder, ok, falha, ipDoPedido };
