/* GET /api/video?id=k19l6h — devolve o endereço atual do vídeo.

   Existe porque o Streamable entrega o MP4 por URL ASSINADA, com
   validade de mais ou menos 48 horas. Fixar essa URL no código faria
   o vídeo funcionar hoje e quebrar depois de dois dias, sem ninguém
   mexer em nada — o pior tipo de falha, porque some sozinha do radar.

   Aqui o servidor pergunta ao Streamable na hora e devolve o endereço
   fresco. A página só monta o player com o que vier daqui.
   =========================================================== */
const { responder } = require('../lib/http');

/* Guardado por 30 minutos: a assinatura dura horas, e sem cache toda
   visita viraria uma chamada extra à API do Streamable. */
const cache = new Map();
const VALIDADE = 30 * 60 * 1000;

async function resolver(id) {
  const guardado = cache.get(id);
  if (guardado && guardado.ate > Date.now()) return guardado.dados;

  const resposta = await fetch(`https://api.streamable.com/videos/${encodeURIComponent(id)}`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!resposta.ok) throw new Error(`Streamable respondeu ${resposta.status}`);

  const info = await resposta.json();
  if (info.status !== 2) throw new Error('o vídeo ainda está sendo processado');

  const arquivos = info.files || {};
  /* Prefere a versão de 720p; cai para a de celular se ela não existir.
     A "original" costuma vir sem URL assinada, então fica de fora. */
  const escolhido = arquivos.mp4 && arquivos.mp4.url ? arquivos.mp4 : arquivos['mp4-mobile'];
  if (!escolhido || !escolhido.url) throw new Error('o Streamable não devolveu um MP4 tocável');

  const dados = {
    url: escolhido.url,
    largura: escolhido.width,
    altura: escolhido.height,
    duracao: Math.round(escolhido.duration || 0),
  };
  cache.set(id, { dados, ate: Date.now() + VALIDADE });
  return dados;
}

module.exports = async function (req, res) {
  const id = new URL(req.url, 'http://local').searchParams.get('id');
  if (!id) return responder(res, 400, { message: 'informe o id do vídeo' });

  try {
    responder(res, 200, await resolver(id));
  } catch (erro) {
    console.error('erro ao resolver o vídeo:', erro.message);
    responder(res, 502, { message: erro.message });
  }
};
