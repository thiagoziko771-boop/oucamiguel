/* ===========================================================
   Armazenamento dos pedidos.

   Supabase pela API REST, sem SDK: uma dependência a menos para
   instalar e nada de build. Se as variáveis do Supabase não
   estiverem configuradas, cai para um arquivo local — bom para
   desenvolvimento, inútil na Vercel, onde o disco é descartado a
   cada requisição. Por isso o aviso alto no console.

   SQL para criar a tabela (rode uma vez no editor do Supabase):

     create table pedidos (
       id          text primary key,
       cobranca_id text unique not null,
       criado_em   timestamptz not null default now(),
       status      text not null,
       valor       integer not null,
       dados       jsonb not null
     );
     create index on pedidos (criado_em desc);

   `valor` é INTEIRO em centavos. Dinheiro em float erra no
   centavo e o erro se acumula no total do mês.
   =========================================================== */
const fs = require('fs');
const path = require('path');
const { config } = require('./config');

const usandoSupabase = () => Boolean(config.supabase.url && config.supabase.chave);

const cabecalhos = () => ({
  apikey: config.supabase.chave,
  Authorization: `Bearer ${config.supabase.chave}`,
  'Content-Type': 'application/json',
});

const endereco = (consulta = '') =>
  `${config.supabase.url}/rest/v1/${config.supabase.tabela}${consulta}`;

/* ---------- reserva em arquivo, só para desenvolvimento ---------- */
const ARQUIVO = path.join(process.cwd(), 'pedidos.local.json');
const lerArquivo = () => {
  try {
    return JSON.parse(fs.readFileSync(ARQUIVO, 'utf8'));
  } catch {
    return [];
  }
};
const gravarArquivo = (lista) => fs.writeFileSync(ARQUIVO, JSON.stringify(lista, null, 2));

/* ---------- interface usada pelo resto do sistema ---------- */

async function registrarPedido(pedido) {
  if (!usandoSupabase()) {
    console.warn('[armazenamento] sem Supabase: gravando em arquivo (não funciona na Vercel)');
    const lista = lerArquivo();
    lista.unshift(pedido);
    gravarArquivo(lista);
    return pedido;
  }

  const resposta = await fetch(endereco(), {
    method: 'POST',
    headers: { ...cabecalhos(), Prefer: 'return=minimal' },
    body: JSON.stringify({
      id: pedido.id,
      cobranca_id: pedido.cobrancaId,
      criado_em: pedido.criadoEm,
      status: pedido.status,
      valor: pedido.valor,
      dados: pedido,
    }),
  });
  if (!resposta.ok) {
    throw new Error(`Supabase recusou o pedido: ${resposta.status} ${await resposta.text()}`);
  }
  return pedido;
}

async function atualizarPedido(cobrancaId, mudancas) {
  if (!usandoSupabase()) {
    const lista = lerArquivo();
    const alvo = lista.find((p) => p.cobrancaId === cobrancaId);
    if (!alvo) return null;
    Object.assign(alvo, mudancas);
    gravarArquivo(lista);
    return alvo;
  }

  // lê, funde e devolve: o pedido inteiro mora no JSONB, então a
  // alteração precisa ser feita em cima do objeto que já está lá
  const atual = await buscarPorCobranca(cobrancaId);
  if (!atual) return null;
  const atualizado = { ...atual, ...mudancas };

  const resposta = await fetch(endereco(`?cobranca_id=eq.${encodeURIComponent(cobrancaId)}`), {
    method: 'PATCH',
    headers: { ...cabecalhos(), Prefer: 'return=minimal' },
    body: JSON.stringify({
      status: atualizado.status,
      dados: atualizado,
    }),
  });
  if (!resposta.ok) {
    throw new Error(`Supabase recusou a atualização: ${resposta.status}`);
  }
  return atualizado;
}

async function buscarPorCobranca(cobrancaId) {
  if (!usandoSupabase()) {
    return lerArquivo().find((p) => p.cobrancaId === cobrancaId) || null;
  }
  const resposta = await fetch(
    endereco(`?cobranca_id=eq.${encodeURIComponent(cobrancaId)}&select=dados`),
    { headers: cabecalhos() }
  );
  if (!resposta.ok) return null;
  const linhas = await resposta.json();
  return linhas.length ? linhas[0].dados : null;
}

async function listarPedidos(dias = 30) {
  if (!usandoSupabase()) {
    const lista = lerArquivo();
    if (dias < 0) return lista;
    const limite = Date.now() - (dias === 0 ? 1 : dias) * 86400000;
    return lista.filter((p) => new Date(p.criadoEm).getTime() >= limite);
  }

  let consulta = '?select=dados&order=criado_em.desc&limit=500';
  if (dias >= 0) {
    const desde = new Date(Date.now() - (dias === 0 ? 1 : dias) * 86400000).toISOString();
    consulta += `&criado_em=gte.${desde}`;
  }
  const resposta = await fetch(endereco(consulta), { headers: cabecalhos() });
  if (!resposta.ok) {
    throw new Error(`Supabase recusou a consulta: ${resposta.status}`);
  }
  return (await resposta.json()).map((linha) => linha.dados);
}

module.exports = {
  registrarPedido,
  atualizarPedido,
  buscarPorCobranca,
  listarPedidos,
  usandoSupabase,
};
