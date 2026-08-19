/* POST /api/admin/login — entrada do painel do dono. */
const { criarSessao, senhaConfere, podeTentar, anotarTentativa } = require('../../lib/sessao');
const { lerCorpo, ok, falha, ipDoPedido } = require('../../lib/http');

module.exports = async function (req, res) {
  if (req.method !== 'POST') return falha(res, 405, 'metodo', 'Use POST.');

  const ip = ipDoPedido(req);
  if (!podeTentar(ip)) {
    return falha(res, 429, 'muitas_tentativas', 'Muitas tentativas. Espere cinco minutos.');
  }

  let senha = '';
  try {
    ({ senha } = await lerCorpo(req));
  } catch {
    return falha(res, 400, 'corpo_invalido', 'Não consegui ler o pedido de login.');
  }

  const acertou = senhaConfere(senha);
  anotarTentativa(ip, acertou);
  if (!acertou) return falha(res, 401, 'senha_errada', 'Senha incorreta.');

  console.log('painel: login liberado para', ip);
  ok(res, criarSessao('dono'));
};
