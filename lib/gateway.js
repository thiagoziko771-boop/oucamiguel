/* ===========================================================
   Conversa com a gateway de pagamento.

   Fica no servidor de propósito: a chave de API cria e estorna
   cobranças na loja. Se ela chegar ao navegador, qualquer pessoa
   com o inspetor aberto passa a poder emitir pagamentos.
   =========================================================== */
const crypto = require('crypto');
const { config } = require('./config');

/* 47.10 * 100 dá 4709.999... em JavaScript. Arredondar resolve. */
const emCentavos = (reais) => Math.round(Number(reais) * 100);
const soNumeros = (t) => String(t || '').replace(/\D/g, '');

async function criarCobrancaPix(pedido) {
  if (!config.gateway.apiKey) {
    throw new Error('MASTERFY_API_KEY não configurada');
  }

  const corpo = {
    amount: emCentavos(pedido.valor),
    currency: 'BRL',
    method: 'PIX',
    description: `${config.loja.nome} — ${pedido.descricao || 'Oração consagrada'}`,
    externalRef: pedido.referencia,
    ip: pedido.ip,
    payer: {
      name: pedido.cliente.nome,
      taxId: soNumeros(pedido.cliente.cpf),
      email: pedido.cliente.email,
      phone: soNumeros(pedido.cliente.zap),
    },
    items: pedido.itens.map((i) => ({
      quantity: 1,
      name: i.nome,
      price: emCentavos(i.preco),
      type: 'DIGITAL',
    })),
  };
  if (config.gateway.notificationUrl) corpo.notificationUrl = config.gateway.notificationUrl;

  const resposta = await fetch(`${config.gateway.baseUrl}/v1/payment`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.gateway.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(corpo),
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    const erro = new Error(dados.message || `gateway respondeu ${resposta.status}`);
    erro.status = resposta.status;
    throw erro;
  }

  /* Devolve só o necessário. A resposta da gateway traz taxas,
     splits e dados internos da loja que o navegador não precisa. */
  return {
    idCobranca: dados.id,
    status: dados.status,
    codigo: dados.data && dados.data.copypaste,
    valor: dados.amount,
  };
}

/* Confere a assinatura do webhook quando houver segredo configurado.
   Sem ela, quem descobrir a URL pode fingir um pagamento aprovado e
   receber o produto de graça. */
function assinaturaConfere(corpos, cabecalho) {
  if (!config.gateway.webhookSecret) return true;
  if (!cabecalho) return false;

  const recebida = String(cabecalho).trim();
  const iguais = (esperada) => {
    const a = Buffer.from(esperada);
    const b = Buffer.from(recebida);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  };

  /* Aceita qualquer forma possível do corpo e as duas codificações
     usuais. A documentação diz Base64, mas se na prática vier em
     hexadecimal eu recusaria TODO pagamento — e o sintoma seria o
     pior: dinheiro entrando e pedido presoem "aguardando". Exigir
     o segredo continua sendo o que protege; a codificação não. */
  const calcular = (corpo, formato) =>
    crypto.createHmac('sha256', config.gateway.webhookSecret).update(corpo).digest(formato);

  return [].concat(corpos).some(
    (corpo) => iguais(calcular(corpo, 'base64')) || iguais(calcular(corpo, 'hex'))
  );
}

module.exports = { criarCobrancaPix, assinaturaConfere, emCentavos, soNumeros };
