/* ===========================================================
   Servidor de desenvolvimento.

   Serve a pasta public/ e encaminha /api/* para as MESMAS funções
   que rodam na Vercel (pasta api/). Um caminho de código só: o que
   funciona aqui funciona lá, e o que quebra lá quebra aqui.

   Uso:  node serve.js          -> http://localhost:4321
         PORT=5000 node serve.js
   =========================================================== */
const http = require('http');
const fs = require('fs');
const path = require('path');
const { conferirConfiguracao } = require('./lib/config');
const { usandoSupabase } = require('./lib/armazenamento');

const RAIZ = path.join(__dirname, 'public');
const PORTA = process.env.PORT || 4321;

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};

/* Rotas da API, iguais aos arquivos em api/ */
const ROTAS = {
  '/api/pix': require('./api/pix'),
  '/api/webhook': require('./api/webhook'),
  '/api/status': require('./api/status'),
  '/api/video': require('./api/video'),
  '/api/admin/login': require('./api/admin/login'),
  '/api/admin/pedidos': require('./api/admin/pedidos'),
};

http
  .createServer(async (req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);

    const rota = ROTAS[url];
    if (rota) {
      try {
        await rota(req, res);
      } catch (erro) {
        console.error('erro na rota', url, erro);
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ success: false, error: 'erro_interno', message: erro.message }));
      }
      return;
    }

    // rota do painel ainda não implementada: 501 com o nome, como
    // faz o servidor de exemplo do painel
    if (url.startsWith('/api/admin/')) {
      res.writeHead(501, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({
        success: false, error: 'nao_implementado',
        message: `Ainda não implementei ${url}.`,
      }));
      return;
    }

    if (url === '/admin' || url === '/admin/') {
      res.writeHead(302, { Location: '/admin/admin.html' });
      res.end();
      return;
    }

    let arquivo = path.join(RAIZ, url === '/' ? 'index.html' : url);
    if (!arquivo.startsWith(RAIZ)) {
      res.writeHead(403).end('proibido');
      return;
    }

    /* O painel pede os próprios arquivos na raiz (/painel.config.js,
       /admin.js), porque foi feito para ser servido de publico/. Aqui
       ele mora em public/admin/, então procuramos lá antes de desistir.
       Assim o painel fica idêntico ao repositório de origem, e
       atualizá-lo é copiar a pasta, sem remendo. */
    if (!fs.existsSync(arquivo)) {
      const noPainel = path.join(RAIZ, 'admin', path.basename(url));
      if (fs.existsSync(noPainel)) arquivo = noPainel;
    }

    if (!fs.existsSync(arquivo) || fs.statSync(arquivo).isDirectory()) {
      /* Arquivo com extensão que não existe é 404 mesmo. Devolver o
         index.html no lugar de um .mp4 faz o <video> falhar com
         "formato não suportado", e o erro aparece como se o vídeo
         estivesse corrompido. */
      if (path.extname(arquivo)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end(`nao encontrado: ${url}`);
        return;
      }
      arquivo = path.join(RAIZ, 'index.html');
    }

    const tipo = TIPOS[path.extname(arquivo)] || 'application/octet-stream';
    const tamanho = fs.statSync(arquivo).size;

    /* Áudio e vídeo precisam de Range: sem isso o Chrome reporta
       duration = Infinity e a barra do player não anda. */
    const faixa = req.headers.range;
    if (faixa) {
      const [ini, fim] = faixa.replace(/bytes=/, '').split('-');
      const inicio = parseInt(ini, 10) || 0;
      const termino = fim ? parseInt(fim, 10) : tamanho - 1;
      res.writeHead(206, {
        'Content-Type': tipo,
        'Content-Range': `bytes ${inicio}-${termino}/${tamanho}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': termino - inicio + 1,
      });
      fs.createReadStream(arquivo, { start: inicio, end: termino }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': tipo,
      'Content-Length': tamanho,
      'Accept-Ranges': 'bytes',
      // servidor de desenvolvimento: nunca guardar em cache, senão
      // o navegador segue mostrando o CSS antigo depois de editar
      'Cache-Control': 'no-store, must-revalidate',
    });
    fs.createReadStream(arquivo).pipe(res);
  })
  .listen(PORTA, () => {
    console.log(`funil em http://localhost:${PORTA}`);
    console.log(`painel em http://localhost:${PORTA}/admin`);
    console.log(`pedidos: ${usandoSupabase() ? 'Supabase' : 'arquivo local (não serve na Vercel)'}`);
    conferirConfiguracao();
  });
