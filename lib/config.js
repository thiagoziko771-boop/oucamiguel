/* ===========================================================
   Configuração e segredos.

   Na Vercel tudo vem de variável de ambiente. Na sua máquina,
   vem do credenciais.local.json — assim o desenvolvimento
   continua sem precisar exportar variável a cada terminal novo.

   Nenhum destes valores pode chegar ao navegador.
   =========================================================== */
const fs = require('fs');
const path = require('path');

let doArquivo = {};
try {
  doArquivo = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'credenciais.local.json'), 'utf8')
  );
} catch {
  /* na Vercel o arquivo não existe, e está certo: lá são variáveis */
}

const pegar = (nomeDaVariavel, chaveNoArquivo, padrao = '') =>
  process.env[nomeDaVariavel] || doArquivo[chaveNoArquivo] || padrao;

const config = {
  gateway: {
    apiKey: pegar('MASTERFY_API_KEY', 'apiKey'),
    baseUrl: pegar('MASTERFY_BASE_URL', 'baseUrl', 'https://api.masterfypagamentos.com'),
    notificationUrl: pegar('MASTERFY_WEBHOOK_URL', 'notificationUrl'),
    webhookSecret: pegar('MASTERFY_WEBHOOK_SECRET', 'webhookSecret'),
  },
  painel: {
    senha: pegar('PAINEL_SENHA', 'senhaAdmin'),
    horasDeSessao: 12,
  },
  supabase: {
    url: pegar('SUPABASE_URL', 'supabaseUrl'),
    chave: pegar('SUPABASE_SERVICE_ROLE', 'supabaseServiceRole'),
    tabela: pegar('SUPABASE_TABELA', 'supabaseTabela', 'pedidos'),
  },
  loja: {
    nome: pegar('LOJA_NOME', 'lojaNome', 'Loja Miguel Arcanjo'),
  },
};

/* Avisa alto quando falta o essencial: uma função na Vercel sem
   chave falha no primeiro cliente, e o log é o único lugar onde
   isso aparece antes de você perder a venda. */
function conferirConfiguracao() {
  const faltando = [];
  if (!config.gateway.apiKey) faltando.push('MASTERFY_API_KEY');
  if (!config.painel.senha) faltando.push('PAINEL_SENHA');
  if (!config.supabase.url || !config.supabase.chave) {
    faltando.push('SUPABASE_URL/SUPABASE_SERVICE_ROLE (sem eles os pedidos não persistem)');
  }
  if (faltando.length) console.warn('[config] faltando:', faltando.join(', '));
  return faltando;
}

module.exports = { config, conferirConfiguracao };
