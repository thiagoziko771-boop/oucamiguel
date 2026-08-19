/* ===========================================================
   Sessão do painel.

   O token é assinado (HMAC) em vez de guardado em memória: na
   Vercel cada requisição pode cair numa instância diferente, e
   um Map de sessões viraria "sua sessão expirou" a cada clique.
   Assinado, qualquer instância consegue validar sozinha.

   O segredo da assinatura é a própria senha do painel: trocar a
   senha invalida todas as sessões abertas, que é o comportamento
   desejado quando alguém troca a senha às pressas.
   =========================================================== */
const crypto = require('crypto');
const { config } = require('./config');

const segredo = () => `sessao::${config.painel.senha}`;

function assinar(conteudo) {
  return crypto.createHmac('sha256', segredo()).update(conteudo).digest('base64url');
}

function criarSessao(papel = 'dono') {
  const expiraEm = Date.now() + config.painel.horasDeSessao * 3600 * 1000;
  const conteudo = `${papel}.${expiraEm}`;
  return {
    token: `${conteudo}.${assinar(conteudo)}`,
    horas: config.painel.horasDeSessao,
    papel,
  };
}

function sessaoValida(token) {
  if (!token) return null;
  const partes = String(token).split('.');
  if (partes.length !== 3) return null;

  const [papel, expiraEm, assinatura] = partes;
  const conteudo = `${papel}.${expiraEm}`;
  const esperada = assinar(conteudo);

  const a = Buffer.from(assinatura);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  if (Number(expiraEm) < Date.now()) return null;

  return { papel };
}

/* Comparar senha com === vaza o tamanho e a posição do primeiro
   caractere diferente pelo tempo de resposta. O hash iguala o
   tamanho antes da comparação em tempo constante. */
function senhaConfere(enviada) {
  const certa = String(config.painel.senha || '');
  if (!certa) return false;
  const a = crypto.createHash('sha256').update(String(enviada)).digest();
  const b = crypto.createHash('sha256').update(certa).digest();
  return crypto.timingSafeEqual(a, b);
}

/* Freio de tentativas. Em memória mesmo: na Vercel ele protege
   por instância, o que já corta força bruta ingênua. Freio sério
   contra ataque distribuído é trabalho do WAF, não daqui. */
const tentativas = new Map();

function podeTentar(ip) {
  const r = tentativas.get(ip);
  if (!r) return true;
  if (Date.now() > r.liberaEm) {
    tentativas.delete(ip);
    return true;
  }
  return r.tentativas < 5;
}

function anotarTentativa(ip, acertou) {
  if (acertou) return tentativas.delete(ip);
  const r = tentativas.get(ip) || { tentativas: 0, liberaEm: 0 };
  r.tentativas += 1;
  r.liberaEm = Date.now() + 5 * 60 * 1000;
  tentativas.set(ip, r);
}

module.exports = { criarSessao, sessaoValida, senhaConfere, podeTentar, anotarTentativa };
