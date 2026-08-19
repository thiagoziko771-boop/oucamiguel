/* GET /api/status?id=... — a página pergunta aqui se o pagamento caiu.

   Consulta local, não à gateway: perguntar a ela em laço é proibido.
   Quem avisa é o webhook; aqui só lemos o que ele já gravou. */
const { buscarPorCobranca } = require('../lib/armazenamento');
const { responder } = require('../lib/http');

module.exports = async function (req, res) {
  const id = new URL(req.url, 'http://local').searchParams.get('id');
  if (!id) return responder(res, 400, { message: 'informe o id' });

  try {
    const pedido = await buscarPorCobranca(id);
    responder(res, 200, {
      status: pedido ? pedido.statusGateway : 'PENDING',
      valor: pedido ? pedido.valor : null,
    });
  } catch (erro) {
    console.error('erro ao consultar status:', erro.message);
    // não derruba a página: ela tenta de novo no próximo ciclo
    responder(res, 200, { status: 'PENDING' });
  }
};
