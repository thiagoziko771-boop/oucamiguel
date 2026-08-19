/* POST /api/pix — cria a cobrança na gateway e registra o pedido. */
const { criarCobrancaPix, emCentavos, soNumeros } = require('../lib/gateway');
const { registrarPedido } = require('../lib/armazenamento');
const { lerCorpo, responder, ipDoPedido } = require('../lib/http');
const { config } = require('../lib/config');

module.exports = async function (req, res) {
  if (req.method !== 'POST') return responder(res, 405, { message: 'use POST' });

  try {
    const pedido = await lerCorpo(req);
    pedido.ip = ipDoPedido(req);

    const cobranca = await criarCobrancaPix(pedido);
    console.log('pix criado:', cobranca.idCobranca, 'R$', pedido.valor);

    const itens = pedido.itens.map((item, n) => ({
      id: n === 0 ? 'main' : `bump_${n}`,
      titulo: item.nome,
      valor: emCentavos(item.preco),
    }));

    // O formato abaixo é o que o painel desenha. Dinheiro em centavos.
    await registrarPedido({
      id: 'ped_' + String(cobranca.idCobranca).slice(0, 12),
      criadoEm: new Date().toISOString(),
      pagoEm: null,
      status: 'pending',
      oferta: 'main',
      ofertaRotulo: pedido.descricao || 'Oração consagrada',
      itens,
      adicionais: itens.slice(1).map((i) => i.titulo),
      valor: emCentavos(pedido.valor),
      valorFormatado: `R$ ${Number(pedido.valor).toFixed(2).replace('.', ',')}`,
      cliente: {
        nome: pedido.cliente.nome,
        email: pedido.cliente.email,
        telefone: soNumeros(pedido.cliente.zap),
        cpf: soNumeros(pedido.cliente.cpf),
      },
      pedidoPaiId: null,
      cobrancaId: cobranca.idCobranca,
      statusGateway: cobranca.status || 'PENDING',
      emAnalise: false,
      origem: 'anuncio',
      aparelho: /mobile|android|iphone/i.test(req.headers['user-agent'] || '')
        ? 'celular'
        : 'computador',
      temPix: true,
      metodo: 'pix',
      boletoVenceEm: null,
      expiraEm: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      entregas: { total: 0, ultimoEm: null },
      email: {
        estado: 'nao_enviado', marca: null, enviadoEm: null,
        entregueEm: null, abertoEm: null, aberturas: 0, clicouEm: null,
      },
      mensagens: [],
      loja: config.loja.nome,
    });

    responder(res, 200, cobranca);
  } catch (erro) {
    console.error('erro ao criar pix:', erro.message);
    responder(res, erro.status || 500, { message: erro.message });
  }
};
