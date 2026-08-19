/* ===========================================================
   Sobe os arquivos pesados para o Storage do Supabase.

   Uso:  node ferramentas/subir-midia.js
         node ferramentas/subir-midia.js --balde midia

   Lê a URL e a service_role do credenciais.local.json (ou das
   variáveis SUPABASE_URL / SUPABASE_SERVICE_ROLE). Cria o balde
   público se ele não existir e envia vídeo e áudio.

   Ao terminar, ele imprime a URL base para você colar em
   CONFIG.baseMidia, em public/assets/app.js.
   =========================================================== */
const fs = require('fs');
const path = require('path');
const { config } = require('../lib/config');

const BALDE = (() => {
  const i = process.argv.indexOf('--balde');
  return i > -1 ? process.argv[i + 1] : 'midia';
})();

const TIPOS = { '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.webp': 'image/webp', '.jpg': 'image/jpeg' };

const cabecalhos = (extra = {}) => ({
  Authorization: `Bearer ${config.supabase.chave}`,
  apikey: config.supabase.chave,
  ...extra,
});

async function garantirBalde() {
  const resposta = await fetch(`${config.supabase.url}/storage/v1/bucket`, {
    method: 'POST',
    headers: cabecalhos({ 'Content-Type': 'application/json' }),
    body: JSON.stringify({ id: BALDE, name: BALDE, public: true }),
  });
  if (resposta.ok) return console.log(`balde "${BALDE}" criado (público)`);

  const erro = await resposta.json().catch(() => ({}));
  if (String(erro.message || '').toLowerCase().includes('exist')) {
    return console.log(`balde "${BALDE}" já existia`);
  }
  throw new Error(`não consegui criar o balde: ${resposta.status} ${erro.message || ''}`);
}

/* Já está lá, do mesmo tamanho? Não reenvia. Sem isto, cada tentativa
   recomeça dezenas de MB por causa de um arquivo só que falhou. */
async function jaEnviado(destino, tamanho) {
  try {
    const r = await fetch(
      `${config.supabase.url}/storage/v1/object/public/${BALDE}/${destino}`,
      { method: 'HEAD' }
    );
    return r.ok && Number(r.headers.get('content-length')) === tamanho;
  } catch {
    return false;
  }
}

async function enviar(caminhoLocal, destino) {
  const conteudo = fs.readFileSync(caminhoLocal);
  const mb = (conteudo.length / 1024 / 1024).toFixed(1);
  process.stdout.write(`  ${destino} (${mb} MB) ... `);

  if (await jaEnviado(destino, conteudo.length)) {
    console.log('já estava lá');
    return null;
  }

  let resposta;
  try {
    resposta = await fetch(
      `${config.supabase.url}/storage/v1/object/${BALDE}/${destino}`,
      {
        method: 'POST',
        headers: cabecalhos({
          'Content-Type': TIPOS[path.extname(destino)] || 'application/octet-stream',
          'x-upsert': 'true',
        }),
        body: conteudo,
      }
    );
  } catch (e) {
    /* Conexão caiu no meio do envio — comum com arquivo grande.
       Também não pode derrubar a fila inteira. */
    console.log('FALHOU (conexão)');
    return { destino, erro: `conexão interrompida: ${e.message}` };
  }

  if (!resposta.ok) {
    const texto = await resposta.text();
    const grande = texto.includes('EntityTooLarge') || texto.includes('413');
    console.log(grande ? 'RECUSADO (passa do limite de tamanho)' : 'FALHOU');
    /* Devolve o erro em vez de estourar: um arquivo grande demais
       não pode impedir que os outros subam. Antes, o primeiro erro
       abortava a fila inteira e o áudio ficava para trás. */
    return { destino, erro: grande ? 'maior que o limite do plano' : texto.slice(0, 120) };
  }
  console.log('ok');
  return null;
}

(async () => {
  if (!config.supabase.url || !config.supabase.chave) {
    console.error('Faltam SUPABASE_URL e SUPABASE_SERVICE_ROLE.');
    console.error('Preencha em credenciais.local.json e rode de novo.');
    process.exit(1);
  }

  await garantirBalde();

  const pastas = ['videos', 'audio'];
  const recusados = [];
  console.log('enviando:');
  for (const pasta of pastas) {
    const raiz = path.join(process.cwd(), 'public', pasta);
    if (!fs.existsSync(raiz)) continue;
    for (const arquivo of fs.readdirSync(raiz)) {
      if (!TIPOS[path.extname(arquivo)]) continue;       // pula LEIA-ME e afins
      const falha = await enviar(path.join(raiz, arquivo), `${pasta}/${arquivo}`);
      if (falha) recusados.push(falha);
    }
  }

  const base = `${config.supabase.url}/storage/v1/object/public/${BALDE}`;
  console.log('\npronto. Cole isto em CONFIG.baseMidia (public/assets/app.js):\n');
  console.log(`  baseMidia: '${base}',\n`);

  if (recusados.length) {
    console.log('NÃO subiram:');
    recusados.forEach((r) => console.log(`  ${r.destino} — ${r.erro}`));
    console.log('\nArquivo acima de 50 MB não entra no plano gratuito do Supabase.');
    console.log('Use uma versão menor, ou hospede o vídeo no YouTube/Cloudflare R2.');
  }
})().catch((e) => {
  console.error('\nerro:', e.message);
  process.exit(1);
});
