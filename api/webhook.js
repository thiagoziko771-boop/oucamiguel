/* POST /api/webhook — a gateway avisa aqui quando o pagamento muda.

   É por aqui que o sistema descobre que alguém pagou: a documentação
   da gateway PROÍBE consultar GET /v1/payment/:id em laço, sob risco
   de bloqueio de IP. */
const { assinaturaConfere } = require('../lib/gateway');
const { atualizarPedido } = require('../lib/armazenamento');
const { lerCorposPossiveis, responder } = require('../lib/http');

/* Do vocabulário da gateway para o do painel. */
const ESTADOS = {
  PAID: 'completed',
  PENDING: 'pending',
  PROCESSING: 'pending',
  REFUSED: 'refused',
  REFUNDED: 'refunded',
  MED: 'pending',
  CHARGEDBACK: 'chargeback',
};

module.exports = async function (req, res) {
  if (req.method !== 'POST') return responder(res, 405, { message: 'use POST' });

  const corpos = await lerCorposPossiveis(req);

  if (!assinaturaConfere(corpos, req.headers['x-signature'])) {
    /* Registra o suficiente para diagnosticar sem expor o segredo:
       se a gateway assinar de um jeito que não prevemos, é neste log
       que a causa aparece — e não nas vendas sumindo em silêncio. */
    console.warn(
      'webhook recusado: assinatura inválida.',
      'assinatura recebida:', String(req.headers['x-signature'] || '(nenhuma)').slice(0, 16) + '...',
      '| formas do corpo testadas:', corpos.length
    );
    return responder(res, 403, { message: 'assinatura invalida' });
  }

  try {
    const evento = JSON.parse(corpos[0]);
    await atualizarPedido(evento.id, {
      status: ESTADOS[evento.status] || 'pending',
      statusGateway: evento.status,
      pagoEm: evento.status === 'PAID' ? evento.paidAt || new Date().toISOString() : null,
      emAnalise: evento.status === 'MED',
    });
    console.log('pagamento', evento.id, '->', evento.status);
  } catch (erro) {
    console.error('webhook com corpo inválido:', erro.message);
  }

  /* 200 sempre que o corpo foi aceito: a gateway reenvia o aviso
     enquanto não receber confirmação, e reenvio em laço por causa
     de um erro nosso de gravação vira tempestade de requisição. */
  responder(res, 200, { message: 'ok' });
};
