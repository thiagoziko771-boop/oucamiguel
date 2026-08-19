/* GET /api/admin/pedidos — a lista que o painel desenha. */
const { sessaoValida } = require('../../lib/sessao');
const { listarPedidos, usandoSupabase } = require('../../lib/armazenamento');
const { ok, falha } = require('../../lib/http');

module.exports = async function (req, res) {
  /* 401 SÓ para sessão inválida. Em qualquer outra rota ou motivo,
     401 joga o dono de volta para o login no meio do trabalho, sem
     ele descobrir por quê. Pedido malformado é 400; inexistente, 404. */
  const sessao = sessaoValida(req.headers['x-admin-sessao']);
  if (!sessao) return falha(res, 401, 'sessao_invalida', 'Sua sessão expirou. Entre de novo.');

  const dias = Number(new URL(req.url, 'http://local').searchParams.get('dias') ?? 30);

  try {
    const pedidos = await listarPedidos(dias);
    const hoje = new Date().toISOString().slice(0, 10);
    const criadosHoje = pedidos.filter((p) => p.criadoEm.slice(0, 10) === hoje).length;

    ok(res, {
      pedidos,
      modo: 'producao',
      armazenamento: usandoSupabase() ? 'supabase' : 'arquivo',
      papel: sessao.papel,
      // o painel escreve "X de Y": número solto vira "undefined de undefined"
      consultas: { day: hoje, count: criadosHoje, budget: 5000 },
      dias,
    });
  } catch (erro) {
    console.error('erro ao listar pedidos:', erro.message);
    falha(res, 500, 'falha_no_banco', 'Não consegui ler os pedidos agora.');
  }
};
