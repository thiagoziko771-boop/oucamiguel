/* ===========================================================
   Rezas de Fé - motor do funil
   Uma tela por vez: hero -> quiz (6 perguntas + áudio) -> análise -> vídeo -> oferta.
   Tudo que você precisa trocar está no objeto CONFIG abaixo.
   =========================================================== */

const CONFIG = {
  /* ---- VÍDEO ----------------------------------------------
     Escolha UM provedor e preencha o id.
     tipo: "youtube" | "vimeo" | "wistia" | "mp4" | "vazio"
     ---------------------------------------------------------- */
  video: {
    tipo: 'streamable',
    id: 'k19l6h',   // youtube/vimeo/wistia: o id. mp4: o caminho do arquivo
  },

  /* Áudio da mensagem, no meio do quiz.
     Coloque o arquivo em funil/audio/ e aponte aqui.
     Enquanto não existir, o player aparece em modo de espera. */
  audioMensagem: 'audio/mensagem.mp3',

  /* Retrato ao lado do player. Pode ser um caminho só ou uma lista:
     o player tenta um por um e fica no primeiro que existir. A lista
     poupa dor de cabeça com extensão — salve a foto como mensageira.jpg,
     .png ou .webp que funciona igual. Se nenhuma existir, aparece o emoji. */
  retratoMensagem: [
    'images/mensageira.jpg',
    'images/mensageira.jpeg',
    'images/mensageira.png',
    'images/mensageira.webp',
  ],

  /* Segundos ASSISTIDOS antes de liberar o botão verde.
     Conta tempo de reprodução de verdade: pular com os capítulos
     não adianta o relógio. Use 0 para liberar na hora. */
  segundosParaLiberarOferta: 60,

  /* Marcações do vídeo. Editar aqui muda o menu de capítulos.
     "em" é o segundo em que o trecho começa. */
  capitulos: [
    { em: 0, titulo: 'Abertura e os primeiros sinais' },
    { em: 60, titulo: 'A oração consagrada' },
    { em: 113, titulo: 'Por que ela é diferente' },
    { em: 129, titulo: 'O que você recebe' },
    { em: 223, titulo: 'O teste dos 7 dias' },
    { em: 293, titulo: 'Quem já rezou' },
    { em: 330, titulo: 'Como começar hoje' },
  ],

  /* Meta Pixel: coloque o ID para ligar o rastreamento. Vazio = desligado. */
  pixelId: '1784809299606280',

  /* Guarda as respostas no navegador para não perder no refresh */
  lembrarRespostas: true,

  /* Número colado no fim das URLs de áudio e vídeo (?v=1).
     Trocar este número faz o navegador buscar o arquivo de novo em vez
     de reaproveitar o que ele guardou. Suba o número sempre que
     substituir um vídeo e o antigo insistir em aparecer. */
  versaoMidia: 4,

  /* De onde vêm vídeo e áudio.
     Vazio = da própria pasta do site, bom para desenvolvimento.
     Em produção aponte para o Supabase Storage, Cloudflare R2 ou
     Bunny: 93 MB de vídeo saindo pela Vercel consomem a franquia
     inteira de banda em poucas centenas de visitas.
     Exemplo: 'https://SEU-PROJETO.supabase.co/storage/v1/object/public/midia' */
  baseMidia: 'https://updlhsjikispfrfqhukz.supabase.co/storage/v1/object/public/midia',
};

/* Junta o caminho com a versão, preservando o #t= do fim quando existir.
   Se CONFIG.baseMidia estiver preenchida, vídeo e áudio passam a vir
   de lá em vez de sair junto com o site. */
function comVersao(caminho) {
  const [base, marca] = String(caminho).split('#');
  const pesado = /^(videos|audio)\//.test(base);
  const endereco = pesado && CONFIG.baseMidia
    ? CONFIG.baseMidia.replace(/\/$/, '') + '/' + base
    : base;
  const separador = endereco.includes('?') ? '&' : '?';
  return `${endereco}${separador}v=${CONFIG.versaoMidia}${marca ? '#' + marca : ''}`;
}

/* ===========================================================
   ETAPAS DO QUIZ

   Cada item é uma tela. Dois tipos:
     - sem "tipo": pergunta com opções
     - tipo: 'audio': a mensagem falada, com player e botão Continuar

   Nas opções, use "imagem" (miniatura) OU "emoji" (ladrilho).
   =========================================================== */
const ETAPAS = [
  {
    id: 'area',
    titulo: 'Se você pudesse pedir uma graça urgente a São Miguel hoje, qual seria?',
    opcoes: [
      { imagem: 'images/opcao-familia.webp', texto: 'Proteção para a minha família', valor: 'familia' },
      { imagem: 'images/opcao-dinheiro.webp', texto: 'Abrir os caminhos do dinheiro', valor: 'financeiro' },
      { imagem: 'images/opcao-bencaos.webp', texto: 'Bênçãos e paz no meu dia', valor: 'bencaos' },
      { imagem: 'images/opcao-quebra.webp', texto: 'Quebrar o que trava a minha vida', valor: 'quebra' },
    ],
  },
  {
    id: 'dinheiro',
    titulo: 'Como anda a sua vida financeira hoje?',
    opcoes: [
      { emoji: '\u{1F4B8}', texto: 'O dinheiro entra e sai, nunca sobra', valor: 'nao-sobra' },
      { emoji: '\u{1F630}', texto: 'Estou afundado em dívidas', valor: 'dividas' },
      { emoji: '\u{1F610}', texto: 'Tenho o básico, mas sinto que podia ser bem mais', valor: 'basico' },
      { emoji: '\u{1F622}', texto: 'Estou sem trabalho e sem perspectiva', valor: 'fundo-poco' },
    ],
  },
  {
    id: 'esforco',
    titulo: 'Você sente que se esforça e, mesmo assim, as coisas não andam?',
    opcoes: [
      { emoji: '\u{1F624}', texto: 'Faço tudo que está ao meu alcance e nada dá certo', valor: 'nada-anda' },
      { emoji: '\u{1F614}', texto: 'Muitas vezes sim', valor: 'as-vezes' },
      { emoji: '\u{1F642}', texto: 'Estão melhorando, mas preciso de uma ajuda maior', valor: 'melhorando' },
      { emoji: '\u{1F60C}', texto: 'Hoje sinto que estou no caminho certo', valor: 'caminho-certo' },
    ],
  },
  {
    id: 'medo',
    titulo: 'Você teme pela segurança de alguém que ama?',
    opcoes: [
      { emoji: '\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}', texto: 'Meus filhos', valor: 'filhos' },
      { emoji: '\u{1F491}', texto: 'Meu cônjuge, companheiro(a)', valor: 'conjuge' },
      { emoji: '\u{1F475}', texto: 'Meus pais e familiares', valor: 'pais' },
      { emoji: '\u{1F61F}', texto: 'Muita gente próxima depende de mim', valor: 'muitos' },
    ],
  },
  {
    id: 'inveja',
    titulo: 'Você sente que existem pessoas torcendo contra você?',
    opcoes: [
      { emoji: '\u{1F6AA}', texto: 'Sim, e sei exatamente quem são', valor: 'sei-quem' },
      { emoji: '\u{274C}', texto: 'Sinto que sim, mas não sei quem são', valor: 'nao-sei-quem' },
      { emoji: '\u{1F64F}', texto: 'Deus tem me avisado para me afastar de certas pessoas', valor: 'aviso' },
      { emoji: '\u{1F610}', texto: 'Não saberia dizer', valor: 'nao-sei' },
    ],
  },
  {
    id: 'sinais',
    titulo: 'Nos últimos dias ou semanas, você notou algum destes sinais?',
    opcoes: [
      { emoji: '\u{1F4A4}', texto: 'Sonhos estranhos e muito vívidos', valor: 'sonhos' },
      { emoji: '\u{1F630}', texto: 'Acordar de madrugada sem motivo e não voltar a dormir', valor: 'madrugada' },
      { emoji: '\u{1F4AC}', texto: 'Sensação de que algo quer te avisar', valor: 'aviso' },
      { emoji: '\u{1F535}', texto: 'Coincidências demais para ser coincidência', valor: 'coincidencias' },
    ],
  },
  {
    id: 'mensagem',
    tipo: 'audio',
    linhas: [
      'Nada disso é coincidência.',
      'Existe um recado guardado para você.',
      'Ouça antes de seguir.',
    ],
    rotuloBotao: 'Continuar',
  },
  {
    id: 'disposicao',
    titulo: 'Você está disposto(a) a seguir as orientações da oração para receber essa graça?',
    opcoes: [
      { emoji: '\u{1F60A}', texto: 'Com toda certeza, farei o que for preciso', valor: 'certeza' },
      { emoji: '\u{1F929}', texto: 'Sim, estou pronto(a) para mudar de vida', valor: 'mudar' },
      { emoji: '\u{1F642}', texto: 'Esperei muito tempo por este momento', valor: 'esperei' },
      { emoji: '\u{1F614}', texto: 'Sim, não aguento mais sofrer', valor: 'sofrer' },
    ],
  },
  {
    id: 'compromisso',
    titulo: 'Se você receber a Oração de São Miguel, se compromete a rezá-la com fé?',
    opcoes: [
      { emoji: '\u{1F64F}', texto: 'Sim, prometo rezar todos os dias', valor: 'todo-dia' },
      { emoji: '\u{1F4D6}', texto: 'Estou aprendendo a caminhar com Deus, mas farei o necessário', valor: 'aprendendo' },
      { emoji: '\u{1F61F}', texto: 'Não sei se vou ter tempo', valor: 'sem-tempo' },
    ],
  },
  {
    id: 'agora',
    titulo: 'Você está pronto(a) para receber a sua oração agora?',
    opcoes: [
      { emoji: '\u{1F603}', texto: 'Sim', valor: 'sim' },
      { emoji: '\u{1F929}', texto: 'Com certeza', valor: 'com-certeza' },
    ],
  },
  {
    id: 'provas',
    tipo: 'depoimentos',
    titulo: 'Muita gente também duvidou no começo. Até rezar, perceber que',
    destaque: 'não era uma oração comum',
    tituloFim: 'e voltar para contar:',
    videos: [
      {
        arquivo: 'videos/depoimento-1.mp4',
        capa: 'images/capa-1.jpg',
        duracao: '0:27',
        nome: 'Maria Helena, 28 anos',
        legenda: 'Cura e paz na família',
      },
      {
        arquivo: 'videos/depoimento-2.mp4',
        capa: 'images/capa-2.jpg',
        duracao: '0:51',
        nome: 'Dona Neide, 64 anos',
        legenda: 'Desbloqueio financeiro',
      },
    ],
    rotuloBotao: 'Continuar',
  },
];

/* Cada caminho da 1ª pergunta gera um resultado diferente. */
const CAMINHOS = {
  familia: {
    nome: 'Oração da Casa em Paz',
    frase: 'A reza que as avós faziam na soleira da porta, pela casa inteira.',
  },
  financeiro: {
    nome: 'Oração da Porta Aberta',
    frase: 'A reza antiga para os dias de aperto no trabalho e no sustento.',
  },
  bencaos: {
    nome: 'Oração das Bênçãos',
    frase: 'A reza de agradecimento que abre o dia de quem já caminha.',
  },
  quebra: {
    nome: 'Oração da Proteção',
    frase: 'A reza de São Miguel para quem sente que precisa de amparo.',
  },
};

/* Cada etapa da análise tem o rótulo curto da lista e a frase grande
   que aparece acima do emblema enquanto aquela etapa está correndo. */
const ANALISE = [
  { item: 'Lendo as suas respostas', fase: 'Lendo o seu coração...' },
  { item: 'Encontrando a sua oração', fase: 'Buscando a oração certa...' },
  { item: 'Ajustando o dia e a hora', fase: 'Marcando o seu horário...' },
  { item: 'Preparando os seus 7 dias', fase: 'Preparando a sua novena...' },
];

/* ===========================================================
   OFERTA — tudo que tem preço mora aqui.
   Mexer nos valores abaixo muda o formulário e o resumo juntos.
   =========================================================== */
const OFERTA = {
  /* Preço fixo: não há escolha de plano, a oração é uma só. */
  base: {
    titulo: 'Oração Consagrada de São Miguel',
    preco: 47,
  },

  /* Adicionais marcáveis (order bumps). O selo aparece no canto do cartão. */
  adicionais: [
    {
      id: 'salmos',
      icone: '📖',
      titulo: 'Guia dos 150 Salmos de Proteção e Libertação',
      descricao: 'Livro digital com os salmos e versículos de proteção, com a intenção de cada um e o dia certo de rezar.',
      preco: 27,
      selo: 'Mais escolhido',
      padrao: true,
    },
    {
      id: 'vela',
      icone: '🕯️',
      titulo: 'Consagração do seu nome na Vela de 7 Dias',
      descricao: 'Acendemos uma vela no altar com a sua intenção e o seu nome, e ela permanece acesa por sete dias.',
      preco: 14.9,
      selo: 'Recomendado',
    },
  ],

  /* Valores opcionais de contribuição */
  contribuicoes: [0, 10, 25, 50],

  /* Minutos que o PIX fica válido */
  minutosDoPix: 15,
};

/* Relatos que aparecem embaixo do checkout e da tela de PIX. */
const RELATOS = [
  {
    nome: 'Terezinha de Jesus',
    foto: 'images/relato-1.jpg',
    lugar: 'Belo Horizonte, MG',
    texto: 'Rezei pela manhã, do jeito que está no guia. Fazia meses que eu não conseguia dormir a noite inteira, e naquele dia dormi.',
    quando: 'há 12 minutos',
  },
  {
    nome: 'Geraldo Magela',
    foto: 'images/relato-2.jpg',
    lugar: 'São Paulo, SP',
    texto: 'O que mudou aqui em casa foi o clima. A gente brigava por qualquer coisa. Começamos a rezar juntos e isso foi baixando.',
    quando: 'há 28 minutos',
  },
  {
    nome: 'Maria das Graças',
    foto: 'images/relato-3.jpg',
    lugar: 'Fortaleza, CE',
    texto: 'Chorei na primeira vez que rezei. Não sei explicar direito, só sei que saiu um peso do peito que eu carregava havia anos.',
    quando: 'há 45 minutos',
  },
  {
    nome: 'Francisca Oliveira',
    foto: 'images/relato-4.jpg',
    lugar: 'Salvador, BA',
    texto: 'Eu já tinha desistido de pedir. Voltei a rezar todo dia, três minutos, e hoje encaro as coisas com outra cabeça.',
    quando: 'há 1 hora',
  },
];

/* Nomes que aparecem nos avisos flutuantes. Troque à vontade. */
const AVISOS = [
  { nome: 'Ana Lúcia', cidade: 'Juazeiro do Norte, CE', acao: 'está concluindo o pagamento' },
  { nome: 'Cleuza Aparecida', cidade: 'Campina Grande, PB', acao: 'está concluindo o pagamento' },
  { nome: 'Manoel Ferreira', cidade: 'Manaus, AM', acao: 'está recebendo a oração agora' },
  { nome: 'Rosa Maria', cidade: 'Feira de Santana, BA', acao: 'acabou de receber a oração' },
  { nome: 'Sebastião Alves', cidade: 'Montes Claros, MG', acao: 'está concluindo o pagamento' },
  { nome: 'Terezinha de Jesus', cidade: 'Caruaru, PE', acao: 'acabou de receber a oração' },
  { nome: 'João Batista', cidade: 'Imperatriz, MA', acao: 'está recebendo a oração agora' },
  { nome: 'Marli Souza', cidade: 'Ponta Grossa, PR', acao: 'acabou de receber a oração' },
];

/* Estado do pedido em montagem. Os adicionais marcados como "padrao"
   já entram selecionados, e por isso o total abre somando eles. */
const pedido = {
  adicionais: OFERTA.adicionais.filter((a) => a.padrao).map((a) => a.id),
  contribuicao: 0,
  dados: { nome: '', email: '', zap: '', cpf: '' },
};

/* ===========================================================
   ESTADO
   =========================================================== */
const CHAVE = 'rezas.respostas';
let indice = 0;
let respostas = carregarRespostas();

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function carregarRespostas() {
  if (!CONFIG.lembrarRespostas) return {};
  try {
    return JSON.parse(localStorage.getItem(CHAVE) || '{}');
  } catch {
    return {};
  }
}
function salvarRespostas() {
  if (!CONFIG.lembrarRespostas) return;
  try {
    localStorage.setItem(CHAVE, JSON.stringify(respostas));
  } catch {
    /* modo privado do navegador: seguir sem salvar */
  }
}

/* ===========================================================
   NAVEGAÇÃO ENTRE TELAS
   =========================================================== */
function mostrarTela(nome) {
  $$('.tela').forEach((t) => t.classList.toggle('ativa', t.dataset.tela === nome));
  window.scrollTo({ top: 0 });
}

/* ===========================================================
   QUIZ
   =========================================================== */
function desenharEtapa() {
  const etapa = ETAPAS[indice];
  atualizarProgresso();

  if (etapa.tipo === 'audio') {
    desenharAudio(etapa);
    return;
  }

  if (etapa.tipo === 'depoimentos') {
    desenharDepoimentos(etapa);
    return;
  }

  const comFiguras = etapa.opcoes.some((o) => o.imagem);

  $('#palco-pergunta').innerHTML = `
    <h2 class="pergunta__titulo">${etapa.titulo}</h2>
    ${etapa.ajuda ? `<p class="pergunta__ajuda">${etapa.ajuda}</p>` : ''}
    <div class="opcoes" role="group" aria-label="${etapa.titulo}">
      ${etapa.opcoes
        .map(
          (o) => `
        <button class="opcao" data-valor="${o.valor}">
          <span class="opcao__marca" aria-hidden="true"></span>
          ${
            o.imagem
              ? `<img class="opcao__miniatura" src="${o.imagem}" alt="" loading="lazy" width="52" height="52">`
              : `<span class="opcao__ladrilho" aria-hidden="true">${o.emoji}</span>`
          }
          <span class="opcao__texto">${o.texto}</span>
        </button>`
        )
        .join('')}
    </div>`;

  $$('#palco-pergunta .opcao').forEach((botao) => {
    botao.addEventListener('click', () => responder(etapa.id, botao.dataset.valor, botao));
  });
}

function desenharAudio(etapa) {
  const temArquivo = Boolean(CONFIG.audioMensagem);

  $('#palco-pergunta').innerHTML = `
    <div class="mensagem">
      ${etapa.linhas.map((l) => `<p>${l}</p>`).join('')}
    </div>

    <div class="player ${temArquivo ? '' : 'player--espera'}" id="player">
      <button class="player__play" id="play" aria-label="Ouvir a mensagem">
        <span class="player__icone" id="icone-play">&#9654;</span>
      </button>
      <div class="player__onda" id="onda" aria-hidden="true"></div>
      <span class="player__retrato" id="retrato" aria-hidden="true">&#128591;</span>
      ${temArquivo ? `<audio id="audio" src="${comVersao(CONFIG.audioMensagem)}" preload="none"></audio>` : ''}
    </div>
    ${temArquivo ? '' : '<p class="player__aviso">Coloque o arquivo em <code>funil/audio/</code> e aponte em <code>CONFIG.audioMensagem</code>.</p>'}

    <button class="botao botao--ouro botao--largo" id="continuar">
      ${etapa.rotuloBotao}
      <span class="botao__seta" aria-hidden="true">&rarr;</span>
    </button>`;

  montarOnda();
  montarRetrato();
  if (temArquivo) ligarPlayer();

  $('#continuar').addEventListener('click', () => {
    respostas.ouviuMensagem = true;
    salvarRespostas();
    const audio = $('#audio');
    if (audio) audio.pause(); // não deixa a voz seguir tocando na próxima tela
    avancar();
  });
}

/* ===========================================================
   ETAPA DOS DEPOIMENTOS EM VÍDEO

   Dois cartões lado a lado. O quadro de capa sai do próprio arquivo
   (#t=0.5 pede ao navegador o frame de meio segundo), então não é
   preciso gerar imagem de capa separada. A duração também é lida do
   arquivo, e não digitada: troque o vídeo e o tempo se ajusta sozinho.
   =========================================================== */
function desenharDepoimentos(etapa) {
  $('#palco-pergunta').innerHTML = `
    <h2 class="pergunta__titulo">
      ${etapa.titulo}
      <span class="realce">${etapa.destaque}</span>
      ${etapa.tituloFim}
    </h2>

    <div class="provas">
      ${etapa.videos
        .map(
          (v, i) => `
        <figure class="prova" data-indice="${i}">
          <div class="prova__moldura">
            <img class="prova__capa" src="${comVersao(v.capa)}" alt="" loading="lazy">
            <video class="prova__video" src="${comVersao(v.arquivo)}"
                   preload="none" playsinline></video>
            <button class="prova__play" aria-label="Assistir ao depoimento de ${v.nome}">
              <span aria-hidden="true">&#9654;</span>
            </button>
            <div class="prova__rodape">
              <span class="prova__tempo">${v.duracao || '--:--'}</span>
              <span class="prova__trilho"><span class="prova__progresso"></span></span>
            </div>
            <p class="prova__ausente" hidden>Vídeo não encontrado</p>
          </div>
          <figcaption>
            <strong class="prova__nome">${v.nome} <span class="prova__selo" aria-label="verificado">&#10004;</span></strong>
            <span class="prova__legenda">${v.legenda}</span>
          </figcaption>
        </figure>`
        )
        .join('')}
    </div>

    <button class="botao botao--ouro botao--largo" id="continuar">
      ${etapa.rotuloBotao}
      <span class="botao__seta" aria-hidden="true">&rarr;</span>
    </button>`;

  ligarProvas();

  $('#continuar').addEventListener('click', () => {
    $$('.prova__video').forEach((v) => v.pause());
    avancar();
  });
}

function ligarProvas() {
  const cartoes = $$('.prova');

  cartoes.forEach((cartao) => {
    const video = cartao.querySelector('.prova__video');
    const play = cartao.querySelector('.prova__play');
    const tempo = cartao.querySelector('.prova__tempo');
    const progresso = cartao.querySelector('.prova__progresso');

    const relogio = (s) =>
      `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

    video.addEventListener('loadedmetadata', () => {
      if (Number.isFinite(video.duration)) tempo.textContent = relogio(video.duration);
    });

    // Arquivo ausente: o cartão avisa em vez de ficar um retângulo preto.
    // MEDIA_ERR_ABORTED (1) fica de fora de propósito — é o que acontece
    // quando a pessoa sai da página no meio do download, e nesse caso o
    // vídeo existe: marcar como ausente deixaria o cartão quebrado à toa.
    //
    // O aviso mostra o motivo real (código + resposta do servidor) em vez
    // de um "não encontrado" genérico, que já me fez procurar no lugar errado.
    video.addEventListener('error', async () => {
      const codigo = video.error ? video.error.code : 0;
      if (codigo === 1) return;

      const nomes = { 2: 'rede', 3: 'falha ao decodificar', 4: 'formato não suportado' };
      const aviso = cartao.querySelector('.prova__ausente');
      cartao.classList.add('prova--ausente');
      aviso.hidden = false;
      aviso.textContent = `Vídeo não carregou (${nomes[codigo] || 'erro ' + codigo})`;

      // Pergunta ao servidor o que ele devolve nessa URL: quase sempre
      // é 404 (arquivo no lugar errado) ou um tipo que não é video/*.
      try {
        const r = await fetch(video.currentSrc || video.src, { method: 'GET', headers: { Range: 'bytes=0-99' } });
        const tipo = r.headers.get('content-type') || 'sem tipo';
        aviso.textContent = `${r.status} · ${tipo}`;
        console.warn('[depoimento]', video.getAttribute('src'), '->', r.status, tipo);
      } catch (e) {
        console.warn('[depoimento] sem resposta do servidor:', e.message);
      }
    });

    const alternar = () => {
      if (video.paused) {
        // um de cada vez: começar um depoimento pausa o outro
        $$('.prova__video').forEach((outro) => { if (outro !== video) outro.pause(); });
        video.play().catch(() => {});
      } else {
        video.pause();
      }
    };

    play.addEventListener('click', alternar);
    // tocar no próprio vídeo também pausa e volta a tocar, que é o gesto
    // que a pessoa tenta primeiro quando o botão já saiu da frente
    video.addEventListener('click', alternar);

    // 'iniciado' tira a capa de vez; 'tocando' controla só o botão,
    // para que pausar traga o botão de volta sem trazer a capa junto.
    const duracaoOriginal = tempo.textContent;
    video.addEventListener('play', () => cartao.classList.add('tocando', 'iniciado'));
    video.addEventListener('pause', () => cartao.classList.remove('tocando'));
    video.addEventListener('ended', () => {
      cartao.classList.remove('tocando', 'iniciado');
      progresso.style.width = '0%';
      tempo.textContent = duracaoOriginal;
      video.currentTime = 0;
    });

    video.addEventListener('timeupdate', () => {
      const total = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      if (!total) return;
      progresso.style.width = `${(video.currentTime / total) * 100}%`;
      tempo.textContent = relogio(total - video.currentTime);
    });
  });
}

/* A onda é decorativa: 34 barrinhas de alturas variadas.
   A altura vem de uma senoide, então o desenho fica estável
   entre recarregamentos em vez de mudar a cada visita. */
function montarOnda() {
  const onda = $('#onda');
  if (!onda) return;
  const barras = 34;
  onda.innerHTML = Array.from({ length: barras }, (_, i) => {
    const altura = 22 + Math.round(Math.abs(Math.sin(i * 0.9)) * 60 + (i % 3) * 6);
    return `<span style="height:${Math.min(altura, 100)}%"></span>`;
  }).join('');
}

/* Tenta os caminhos de retrato em ordem e para no primeiro que carregar.
   Nenhum carregou? A <img> nunca entra no DOM e o emoji continua no lugar. */
function montarRetrato() {
  const alvo = $('#retrato');
  if (!alvo || !CONFIG.retratoMensagem) return;

  const candidatos = [].concat(CONFIG.retratoMensagem);

  const tentar = (i) => {
    if (i >= candidatos.length) return;
    const img = new Image();
    img.alt = '';
    img.onload = () => alvo.appendChild(img);
    img.onerror = () => tentar(i + 1);
    img.src = candidatos[i];
  };

  tentar(0);
}

function ligarPlayer() {
  const audio = $('#audio');
  const play = $('#play');
  const icone = $('#icone-play');
  const barras = $$('#onda span');

  play.addEventListener('click', () => {
    if (audio.paused) {
      audio.play().catch(() => {
        // arquivo ausente ou bloqueado: não trava a etapa
        $('#player').classList.add('player--espera');
      });
    } else {
      audio.pause();
    }
  });

  audio.addEventListener('play', () => {
    icone.innerHTML = '&#10073;&#10073;';
    dispararPixel('ViewContent');
  });
  audio.addEventListener('pause', () => { icone.innerHTML = '&#9654;'; });
  audio.addEventListener('ended', () => {
    icone.innerHTML = '&#9654;';
    barras.forEach((b) => b.classList.remove('tocada'));
  });

  audio.addEventListener('timeupdate', () => {
    // Nem todo servidor devolve a duração de cara (MP3 sem Range vem como
    // Infinity). Aí caímos no trecho já disponível para não travar a onda.
    const total = Number.isFinite(audio.duration) && audio.duration > 0
      ? audio.duration
      : (audio.seekable.length ? audio.seekable.end(0) : 0);
    if (!total) return;

    const ate = Math.floor((audio.currentTime / total) * barras.length);
    barras.forEach((b, i) => b.classList.toggle('tocada', i <= ate));
  });
}

function atualizarProgresso() {
  $('#barra').style.width = `${(indice / ETAPAS.length) * 100}%`;
}

function responder(idEtapa, valor, botao) {
  respostas[idEtapa] = valor;
  salvarRespostas();

  $$('#palco-pergunta .opcao').forEach((b) => b.classList.remove('escolhida'));
  botao.classList.add('escolhida');

  setTimeout(avancar, 260);
}

/* Uma única saída para todas as etapas: enquanto houver próxima, desenha;
   na última, fecha a barra e manda para a análise. */
function avancar() {
  if (indice < ETAPAS.length - 1) {
    indice += 1;
    desenharEtapa();
    return;
  }
  $('#barra').style.width = '100%';
  rodarAnalise();
}

function voltar() {
  if (indice === 0) {
    mostrarTela('hero');
    return;
  }
  indice -= 1;
  desenharEtapa();
}

function reiniciar() {
  respostas = {};
  indice = 0;
  try {
    localStorage.removeItem(CHAVE);
  } catch {
    /* sem localStorage: seguir mesmo assim */
  }
  mostrarTela('hero');
}

/* ===========================================================
   ANÁLISE
   =========================================================== */
function rodarAnalise() {
  mostrarTela('analise');

  const lista = $('#lista-analise');
  const fase = $('#fase-analise');
  lista.innerHTML = ANALISE.map((e) => `<li>${e.item}</li>`).join('');
  const itens = Array.from(lista.children);
  const passo = 1400;

  fase.textContent = ANALISE[0].fase;

  itens.forEach((li, i) => {
    setTimeout(() => {
      li.classList.add('pronta');
      // a frase grande já anuncia a etapa seguinte
      const proxima = ANALISE[i + 1];
      if (proxima) fase.textContent = proxima.fase;
    }, passo * (i + 1));
  });

  setTimeout(mostrarResultado, passo * (itens.length + 1));
}

/* ===========================================================
   RESULTADO + VÍDEO
   =========================================================== */
function mostrarResultado() {
  const caminho = CAMINHOS[respostas.area] || CAMINHOS.quebra;

  $('#titulo-resultado').innerHTML =
    `A sua oração é a <span class="dourado">${caminho.nome}</span>`;
  $('#subtitulo-resultado').textContent =
    `${caminho.frase} Assista ao vídeo até o fim: é nele que está a forma correta de rezar.`;

  mostrarTela('video');
  montarVideo();
  agendarOferta();
  dispararPixel('ViewContent');
}

function montarVideo() {
  const slot = $('#video-slot');
  const { tipo, id } = CONFIG.video;

  if (tipo === 'youtube' && id) {
    slot.innerHTML =
      `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1"
        title="Vídeo" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
    return;
  }
  if (tipo === 'vimeo' && id) {
    slot.innerHTML =
      `<iframe src="https://player.vimeo.com/video/${id}?autoplay=1&muted=1&playsinline=1"
        title="Vídeo" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`;
    return;
  }
  if (tipo === 'wistia' && id) {
    // O script da Wistia só entra aqui, e não no <head>: evita ~60 kB
    // de terceiro carregando na primeira tela, onde não há vídeo nenhum.
    if (!document.querySelector('script[src*="wistia.com/player.js"]')) {
      const s = document.createElement('script');
      s.src = 'https://fast.wistia.com/player.js';
      s.async = true;
      document.head.appendChild(s);
    }
    slot.innerHTML = `<wistia-player media-id="${id}" aspect="0.5625"></wistia-player>`;
    return;
  }
  /* Streamable entrega o MP4 por URL assinada, que expira em ~48 h.
     Quem busca o endereço atual é o servidor, em /api/video — assim o
     player continua sendo o nosso, com capítulos e som no toque, e o
     vídeo não quebra sozinho daqui a dois dias. */
  if (tipo === 'streamable' && id) {
    slot.innerHTML = '<div class="video-slot--vazio"><p>Carregando o vídeo...</p></div>';
    fetch(`/api/video?id=${encodeURIComponent(id)}`)
      .then((r) => r.json())
      .then((dados) => {
        if (!dados.url) throw new Error(dados.message || 'sem endereço');
        slot.classList.remove('video-slot--vazio');
        montarPlayerProprio(slot, dados.url);
      })
      .catch((erro) => {
        slot.innerHTML =
          `<div class="video-slot--vazio"><strong>Vídeo indisponível</strong>` +
          `<span>${erro.message}</span></div>`;
        console.error('[vsl]', erro);
      });
    return;
  }

  if (tipo === 'mp4' && id) {
    montarPlayerProprio(slot, comVersao(id));
    return;
  }

  // Nenhum vídeo configurado ainda: mostra o espaço reservado.
  slot.classList.add('video-slot--vazio');
  slot.innerHTML = `
    <div class="play" aria-hidden="true">&#9654;</div>
    <p><strong>Espaço do seu vídeo</strong></p>
    <p>Abra <code>assets/app.js</code> e preencha<br><code>CONFIG.video = { tipo, id }</code></p>`;
  $('#aviso-som').hidden = true;
}

/* O player da casa: som no toque, menu de capítulos e contagem do
   tempo realmente assistido. Serve tanto para arquivo local quanto
   para endereço externo. */
function montarPlayerProprio(slot, endereco) {
    // Começa mudo porque navegador nenhum deixa tocar com som sem a pessoa
    // pedir. A camada por cima é esse pedido: um toque liga o som, e é
    // também o gesto que libera o menu de capítulos.
    slot.innerHTML = `
      <video id="vsl" src="${endereco}" autoplay muted playsinline preload="metadata"></video>

      <button class="toque-som" id="toque-som">
        <span class="toque-som__alto" aria-hidden="true">&#128266;</span>
        Toque para ouvir a mensagem
      </button>

      <button class="capitulos-abre" id="abre-capitulos" hidden
              aria-label="Ver trechos do vídeo">&#9776;</button>

      <div class="capitulos" id="capitulos" hidden>
        ${CONFIG.capitulos
          .map(
            (c, i) => `
          <button class="capitulos__item" data-em="${c.em}" data-indice="${i}">
            <span class="capitulos__tempo">${relogio(c.em)}</span>
            <span>${c.titulo}</span>
          </button>`
          )
          .join('')}
      </div>`;

  ligarVsl();
}

function relogio(s) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
}

/* ===========================================================
   PLAYER DO VSL: som no toque, capítulos e liberação por tempo
   =========================================================== */
function ligarVsl() {
  const video = $('#vsl');
  const camada = $('#toque-som');
  const abre = $('#abre-capitulos');
  const painel = $('#capitulos');
  const itens = $$('.capitulos__item');

  // Um toque: liga o som, retoma do começo e mostra os capítulos.
  camada.addEventListener('click', () => {
    video.muted = false;
    video.volume = 1;
    video.play().catch(() => {});
    camada.remove();
    abre.hidden = false;
    $('#aviso-som').hidden = true;
    dispararPixel('ViewContent');
  });

  abre.addEventListener('click', () => { painel.hidden = !painel.hidden; });

  itens.forEach((item) => {
    item.addEventListener('click', () => {
      video.currentTime = Number(item.dataset.em);
      if (video.paused) video.play().catch(() => {});
      painel.hidden = true;
    });
  });

  // Tempo ASSISTIDO de verdade: soma os saltos do relógio só quando
  // pequenos. Pular com os capítulos gera um salto grande, que fica de
  // fora — senão bastaria arrastar até o fim para liberar a oferta.
  let assistido = 0;
  let anterior = video.currentTime;

  video.addEventListener('timeupdate', () => {
    const salto = video.currentTime - anterior;
    anterior = video.currentTime;
    if (salto > 0 && salto < 1.5) assistido += salto;

    // destaca o capítulo em que o vídeo está agora
    let atual = 0;
    CONFIG.capitulos.forEach((c, i) => { if (video.currentTime >= c.em) atual = i; });
    itens.forEach((it, i) => it.classList.toggle('atual', i === atual));

    if (assistido >= CONFIG.segundosParaLiberarOferta) revelarOferta();
  });
}

function agendarOferta() {
  // Com vídeo em mp4 quem libera é o tempo assistido, dentro de ligarVsl().
  if (CONFIG.segundosParaLiberarOferta <= 0) {
    revelarOferta();
    return;
  }
  if (CONFIG.video.tipo === 'mp4' && CONFIG.video.id) return;

  // Nos outros provedores não dá para medir o quanto foi assistido de
  // dentro da página, então vale o relógio da tela mesmo.
  setTimeout(revelarOferta, CONFIG.segundosParaLiberarOferta * 1000);
}

function revelarOferta() {
  const cta = $('#cta-verde');
  if (!cta.hidden) return;

  cta.hidden = false;
  $('#aviso-verde').hidden = false;
  dispararPixel('AddToCart');
}

/* ===========================================================
   OFERTA: depoimentos, faq, checkout
   =========================================================== */
function ligarCheckout() {
  // O botão verde não sai mais do site: abre o checkout próprio.
  [$('#cta-verde'), ...$$('[data-cta-compra]')].filter(Boolean).forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const vsl = $('#vsl');
      if (vsl) vsl.pause();
      abrirCheckout();
    });
  });
}

/* ===========================================================
   CHECKOUT
   =========================================================== */
const moeda = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;

function calcularTotal() {
  const soma = OFERTA.adicionais
    .filter((a) => pedido.adicionais.includes(a.id))
    .reduce((s, a) => s + a.preco, 0);
  return OFERTA.base.preco + soma + pedido.contribuicao;
}

/* O checkout nasce logo abaixo do vídeo, na mesma tela, e a página
   desliza até ele. Trocar de tela aqui custava caro: a pessoa perdia
   o vídeo de vista bem no momento da decisão. */
function abrirCheckout() {
  if ($('#formulario')) {
    rolarAte($('#palco-compra'));
    return;
  }
  desenharCheckout();
  iniciarAvisos();
  dispararPixel('InitiateCheckout');
  rolarAte($('#palco-compra'));
}

function rolarAte(alvo) {
  const suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
}

function desenharCheckout() {
  $('#palco-compra').innerHTML = `
    <div class="separador" aria-hidden="true">&#10022;</div>
    <p class="selo-alerta">Você chegou até aqui por um motivo</p>
    <h2 class="checkout__titulo">
      Não deixe essa decisão para depois.
    </h2>
    <p class="checkout__sub">
      Preencha os seus dados para receber a oração consagrada.
    </p>

    <form id="formulario" novalidate>
      <fieldset class="bloco">
        <legend class="bloco__titulo"><span>1</span> Em nome de quem é esta oração</legend>
        <label class="campo">
          <input type="text" name="nome" placeholder="Seu nome completo" autocomplete="name" required>
          <small class="campo__erro"></small>
        </label>
        <label class="campo">
          <input type="email" name="email" placeholder="Seu melhor e-mail" autocomplete="email" required>
          <small class="campo__erro"></small>
        </label>
        <label class="campo">
          <input type="tel" name="zap" placeholder="WhatsApp com DDD" inputmode="numeric" autocomplete="tel" required>
          <small class="campo__erro"></small>
        </label>
        <label class="campo">
          <input type="text" name="cpf" placeholder="CPF (para gerar o PIX)" inputmode="numeric" required>
          <small class="campo__erro"></small>
        </label>
      </fieldset>

      <fieldset class="bloco">
        <legend class="bloco__titulo">
          <span>2</span> Fortaleça ainda mais a sua proteção
          <em class="etiqueta etiqueta--ouro">Só nesta página</em>
        </legend>
        ${OFERTA.adicionais
          .map(
            (a) => `
          <label class="escolha escolha--caixa ${pedido.adicionais.includes(a.id) ? 'marcada' : ''}" data-adicional="${a.id}">
            ${a.selo ? `<span class="escolha__selo ${a.padrao ? '' : 'escolha__selo--calmo'}">${a.selo}</span>` : ''}
            <input type="checkbox" name="adicional" value="${a.id}" ${pedido.adicionais.includes(a.id) ? 'checked' : ''}>
            <span class="escolha__caixa" aria-hidden="true"></span>
            <span class="escolha__texto">
              <strong>
                ${a.icone ? `<i class="escolha__icone" aria-hidden="true">${a.icone}</i>` : ''}
                ${a.titulo}
                <b class="escolha__mais">+ ${moeda(a.preco)}</b>
              </strong>
              <small>${a.descricao}</small>
            </span>
          </label>`
          )
          .join('')}
      </fieldset>

      <fieldset class="bloco">
        <legend class="bloco__titulo">
          <span>3</span> Quer semear um pouco mais?
          <em class="etiqueta">Opcional</em>
        </legend>
        <p class="bloco__nota">
          Quem contribui ajuda a manter a obra e a levar a oração a quem não
          pode pagar. O valor é livre, e a sua oração é a mesma com ou sem ele.
        </p>
        <div class="contribuicoes">
          ${OFERTA.contribuicoes
            .map(
              (v) => `
            <button type="button" class="contribuicao ${v === 0 ? 'marcada' : ''}" data-valor="${v}">
              ${v === 0 ? 'Nenhuma' : '+ ' + moeda(v)}
            </button>`
            )
            .join('')}
        </div>
      </fieldset>

      <fieldset class="bloco">
        <legend class="bloco__titulo"><span>4</span> Como você vai pagar</legend>
        <div class="pagamento marcada">
          <span class="escolha__marca" aria-hidden="true"></span>
          <span class="pagamento__icone" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="20" height="20">
              <path d="M12 2.6 21.4 12 12 21.4 2.6 12z" fill="none"
                    stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
            </svg>
          </span>
          <span class="escolha__texto">
            <strong>
              PIX — o caminho mais rápido
              <b class="etiqueta etiqueta--verde">Liberação imediata</b>
            </strong>
            <small>
              Você paga pelo aplicativo do seu banco em segundos, e o acesso
              é liberado assim que o banco confirmar. Sem espera e sem cadastro.
            </small>
          </span>
        </div>
      </fieldset>

      <div class="resumo" id="resumo"></div>

      <button type="submit" class="botao botao--verde botao--largo" id="gerar-pix">
        <span id="rotulo-pix">Quero minha oração — PIX</span>
        <span class="botao__bolha" aria-hidden="true">&#8250;</span>
      </button>
      <p class="nota-confianca">Pagamento processado com segurança · Acesso imediato</p>
    </form>

    ${blocoDeRelatos()}`;

  ligarFormulario();
  atualizarResumo();
}

/* Bloco de relatos, usado tanto no checkout quanto na tela do PIX. */
function blocoDeRelatos() {
  return `
    <div class="garantia-selo">
      <span aria-hidden="true">&#128737;</span>
      <div>
        <strong>Garantia de 7 dias</strong>
        <small>Se não fizer sentido para você, devolvemos o valor integral.</small>
      </div>
    </div>

    <h3 class="relatos__titulo">
      <span aria-hidden="true">&#9825;</span> Relatos de quem está rezando
    </h3>
    <div class="relatos">
      ${RELATOS.map(
        (r) => `
        <figure class="relato">
          <header class="relato__topo">
            <span class="relato__inicial" aria-hidden="true">${r.nome.charAt(0)}${
              r.foto ? `<img src="${r.foto}" alt="" onerror="this.remove()">` : ''
            }</span>
            <span class="relato__quem">
              <strong>${r.nome}</strong>
              <small>${r.lugar}</small>
            </span>
            <span class="relato__estrelas" aria-label="5 de 5">&#9733;&#9733;&#9733;&#9733;&#9733;</span>
          </header>
          <blockquote>“${r.texto}”</blockquote>
          <figcaption>${r.quando}</figcaption>
        </figure>`
      ).join('')}
    </div>`;
}

function atualizarResumo() {
  const linhas = [
    `<div class="resumo__linha"><span>${OFERTA.base.titulo}</span><span>${moeda(OFERTA.base.preco)}</span></div>`,
  ];

  OFERTA.adicionais
    .filter((a) => pedido.adicionais.includes(a.id))
    .forEach((a) => {
      linhas.push(`<div class="resumo__linha"><span>${a.titulo}</span><span>${moeda(a.preco)}</span></div>`);
    });

  if (pedido.contribuicao > 0) {
    linhas.push(`<div class="resumo__linha"><span>Contribuição</span><span>${moeda(pedido.contribuicao)}</span></div>`);
  }

  const total = calcularTotal();
  $('#resumo').innerHTML = `
    ${linhas.join('')}
    <div class="resumo__linha resumo__linha--total">
      <span>Total</span><span>${moeda(total)}</span>
    </div>`;
  $('#rotulo-pix').textContent = `Quero minha oração — PIX de ${moeda(total)}`;
}

/* ---------- máscaras e validação ---------- */
const soDigitos = (s) => s.replace(/\D/g, '');

function mascaraZap(v) {
  const d = soDigitos(v).slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function mascaraCpf(v) {
  const d = soDigitos(v).slice(0, 11);
  return d
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d{1,2})$/, '.$1-$2');
}

/* Validação real de CPF pelos dígitos verificadores: evita que um
   "111.111.111-11" chegue na gateway e volte como erro genérico. */
function cpfValido(entrada) {
  const c = soDigitos(entrada);
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;

  const digito = (ate) => {
    let soma = 0;
    for (let i = 0; i < ate; i++) soma += Number(c[i]) * (ate + 1 - i);
    const r = (soma * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return digito(9) === Number(c[9]) && digito(10) === Number(c[10]);
}

function validarFormulario() {
  const erros = {};
  const { nome, email, zap, cpf } = pedido.dados;

  if (nome.trim().split(/\s+/).length < 2) erros.nome = 'Escreva o nome e o sobrenome.';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) erros.email = 'Confira o e-mail: parece incompleto.';
  if (soDigitos(zap).length < 10) erros.zap = 'Informe o WhatsApp com DDD.';
  if (!cpfValido(cpf)) erros.cpf = 'Esse CPF não confere.';

  $$('.campo').forEach((campo) => {
    const nomeCampo = campo.querySelector('input').name;
    campo.classList.toggle('campo--erro', Boolean(erros[nomeCampo]));
    campo.querySelector('.campo__erro').textContent = erros[nomeCampo] || '';
  });

  return Object.keys(erros).length === 0;
}

function ligarFormulario() {
  $$('#formulario input[type="text"], #formulario input[type="email"], #formulario input[type="tel"]')
    .forEach((campo) => {
      campo.addEventListener('input', () => {
        if (campo.name === 'zap') campo.value = mascaraZap(campo.value);
        if (campo.name === 'cpf') campo.value = mascaraCpf(campo.value);
        pedido.dados[campo.name] = campo.value;
        campo.closest('.campo').classList.remove('campo--erro');
      });
    });

  /* Escutamos o 'change' do próprio campo, e não o clique no rótulo.
     Como o input mora dentro do <label>, o clique já alterna a caixa
     sozinho: mexer nela na mão desfazia a marcação e o adicional
     nunca entrava na conta. */
  $$('.escolha[data-adicional] input').forEach((caixa) => {
    caixa.addEventListener('change', () => {
      caixa.closest('.escolha').classList.toggle('marcada', caixa.checked);
      pedido.adicionais = $$('.escolha[data-adicional] input:checked').map((c) => c.value);
      atualizarResumo();
    });
  });

  $$('.contribuicao').forEach((botao) => {
    botao.addEventListener('click', () => {
      pedido.contribuicao = Number(botao.dataset.valor);
      $$('.contribuicao').forEach((o) => o.classList.toggle('marcada', o === botao));
      atualizarResumo();
    });
  });

  $('#formulario').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validarFormulario()) {
      $('.campo--erro input')?.focus();
      return;
    }

    const botao = $('#gerar-pix');
    botao.disabled = true;
    $('#rotulo-pix').textContent = 'Gerando o seu PIX...';

    try {
      const cobranca = await gerarPix({
        valor: calcularTotal(),
        cliente: pedido.dados,
        itens: {
          adicionais: pedido.adicionais,
          contribuicao: pedido.contribuicao,
        },
      });
      desenharPix(cobranca);
      dispararPixel('AddPaymentInfo');
      rolarAte($('#palco-compra'));
    } catch (erro) {
      botao.disabled = false;
      atualizarResumo();
      alert('Não consegui gerar o PIX agora. Tente de novo em instantes.');
      console.error('[pix]', erro);
    }
  });
}

/* ===========================================================
   PONTO DE INTEGRAÇÃO DA GATEWAY

   Troque APENAS o corpo desta função quando tiver a chave e a
   documentação. Ela precisa devolver:

     { codigo, imagemQr, expiraEm, idCobranca }

   codigo     -> o "copia e cola" do PIX (texto)
   imagemQr   -> URL ou data:image do QR devolvido pela gateway
   expiraEm   -> data/hora em milissegundos de quando expira
   idCobranca -> identificador para consultar o pagamento depois

   Enquanto isso, ela devolve uma cobrança de demonstração, para o
   fluxo inteiro poder ser testado sem a gateway ligada.
   =========================================================== */
async function gerarPix(pedidoFinal) {
  const itens = [{ nome: OFERTA.base.titulo, preco: OFERTA.base.preco }];

  OFERTA.adicionais
    .filter((a) => pedido.adicionais.includes(a.id))
    .forEach((a) => itens.push({ nome: a.titulo, preco: a.preco }));

  if (pedido.contribuicao > 0) {
    itens.push({ nome: 'Contribuição livre', preco: pedido.contribuicao });
  }

  const resposta = await fetch('/api/pix', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      valor: pedidoFinal.valor,
      descricao: OFERTA.base.titulo,
      referencia: 'funil-' + Date.now(),
      cliente: pedidoFinal.cliente,
      itens,
    }),
  });

  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) throw new Error(dados.message || 'falha ao gerar o PIX');

  return {
    idCobranca: dados.idCobranca,
    codigo: dados.codigo,
    expiraEm: Date.now() + OFERTA.minutosDoPix * 60 * 1000,
  };
}

/* ===========================================================
   TELA DO PIX
   =========================================================== */
function desenharPix(cobranca) {
  const total = calcularTotal();

  $('#palco-compra').innerHTML = `
    <div class="separador" aria-hidden="true">&#10022;</div>
    <p class="selo-pronto">PIX gerado — falta só um passo</p>
    <h2 class="checkout__titulo centro">Conclua o seu PIX</h2>
    <p class="checkout__sub centro">
      Abra o aplicativo do seu banco e pague com o código abaixo.
      Assim que cair, a oração vai para o seu e-mail.
    </p>

    <div class="pix__valor">
      <span>Valor</span>
      <strong>${moeda(total)}</strong>
    </div>

    <div class="pix__qr">
      <canvas id="qr" width="240" height="240" aria-label="QR Code do PIX"></canvas>
    </div>

    <p class="pix__prazo">
      Este código vale por <strong id="contagem">--:--</strong>
    </p>

    <p class="pix__rotulo">Código copia e cola</p>
    <div class="pix__codigo" id="codigo-pix">${cobranca.codigo}</div>
    <button class="botao botao--verde botao--largo" id="copiar">
      <span id="rotulo-copiar">Copiar código PIX</span>
    </button>

    <ol class="passos">
      <li>Abra o aplicativo do seu banco.</li>
      <li>Escolha <strong>PIX</strong> e depois <strong>Copia e cola</strong>.</li>
      <li>Cole o código e confirme o valor de <strong>${moeda(total)}</strong>.</li>
      <li>Pronto: a oração chega no seu e-mail em instantes.</li>
    </ol>

    <p class="pix__id">Pedido ${cobranca.idCobranca || '—'}</p>

    ${blocoDeRelatos()}`;

  contarPrazo(cobranca.expiraEm);
  aguardarPagamento(cobranca, total);

  // O QR é desenhado a partir do mesmo copia e cola: é exatamente
  // o que o app do banco lê quando a pessoa aponta a câmera.
  try {
    const info = desenharQr($('#qr'), cobranca.codigo);
    console.info('[pix] QR versão', info.versao, '·', info.modulos, 'módulos');
  } catch (e) {
    $('.pix__qr').innerHTML =
      '<div class="pix__qr-vazio"><strong>Use o código abaixo</strong>' +
      '<span>Não consegui desenhar o QR aqui. O copia e cola funciona igual.</span></div>';
    console.error('[pix] falha ao desenhar o QR:', e.message);
  }

  $('#copiar').addEventListener('click', async () => {
    const texto = $('#codigo-pix').textContent.trim();
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      // navegador antigo ou sem permissão: seleciona para copiar na mão
      const faixa = document.createRange();
      faixa.selectNodeContents($('#codigo-pix'));
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(faixa);
    }
    $('#rotulo-copiar').textContent = 'Código copiado';
    setTimeout(() => { $('#rotulo-copiar').textContent = 'Copiar código PIX'; }, 2500);
  });
}

/* ===========================================================
   ESPERA DA CONFIRMAÇÃO

   Pergunta ao NOSSO servidor, que recebe o aviso da gateway por
   webhook. Consultar a gateway direto em laço é proibido pela
   documentação dela e rende bloqueio de IP.

   O Purchase só sai daqui, com o pagamento confirmado — disparar
   ao gerar o PIX contaria como venda quem nunca pagou, e o Meta
   passaria a otimizar a campanha para o público errado.
   =========================================================== */
function aguardarPagamento(cobranca, valor) {
  if (!cobranca.idCobranca) return;

  const relogio = setInterval(async () => {
    try {
      const r = await fetch(`/api/status?id=${encodeURIComponent(cobranca.idCobranca)}`);
      const { status } = await r.json();
      if (status !== 'PAID') return;

      clearInterval(relogio);
      dispararCompra(valor, cobranca.idCobranca);
      mostrarPagamentoConfirmado();
    } catch {
      /* servidor fora do ar por um instante: tenta de novo no próximo ciclo */
    }
  }, 4000);

  // não fica perguntando para sempre
  setTimeout(() => clearInterval(relogio), (OFERTA.minutosDoPix + 5) * 60 * 1000);
}

function dispararCompra(valor, idCobranca) {
  if (!CONFIG.pixelId || typeof fbq !== 'function') return;
  fbq('track', 'Purchase', {
    value: Number(valor.toFixed(2)),
    currency: 'BRL',
    content_name: OFERTA.base.titulo,
    content_ids: [idCobranca],
    content_type: 'product',
  });
  console.info('[pixel] Purchase disparado:', valor, 'BRL');
}

function mostrarPagamentoConfirmado() {
  $('#palco-compra').innerHTML = `
    <div class="separador" aria-hidden="true">&#10022;</div>
    <div class="confirmado">
      <span class="confirmado__selo" aria-hidden="true">&#10003;</span>
      <h2 class="checkout__titulo centro">Pagamento confirmado</h2>
      <p class="checkout__sub centro">
        A sua oração já está a caminho do seu e-mail.
        Se não achar em alguns minutos, olhe a caixa de promoções.
      </p>
    </div>
    ${blocoDeRelatos()}`;
  rolarAte($('#palco-compra'));
}

function contarPrazo(expiraEm) {
  const alvo = $('#contagem');
  const tique = () => {
    const resta = Math.max(0, expiraEm - Date.now());
    const m = Math.floor(resta / 60000);
    const s = Math.floor((resta % 60000) / 1000);
    alvo.textContent = `${m}:${String(s).padStart(2, '0')}`;
    if (resta <= 0) {
      clearInterval(relogio);
      alvo.textContent = 'expirado';
    }
  };
  const relogio = setInterval(tique, 1000);
  tique();
}

/* ===========================================================
   AVISOS FLUTUANTES
   =========================================================== */
/* Os avisos só começam quando a pessoa chega no checkout. Antes disso
   eles apareciam durante o quiz e o vídeo, roubando atenção justamente
   nas telas em que ela precisa se concentrar. */
let avisosLigados = false;

function iniciarAvisos() {
  if (avisosLigados) return;
  avisosLigados = true;

  let i = 0;
  const caixa = $('#avisos');

  const mostrar = () => {
    const a = AVISOS[i % AVISOS.length];
    i += 1;

    const aviso = document.createElement('div');
    aviso.className = 'aviso';
    aviso.innerHTML = `
      <span class="aviso__icone" aria-hidden="true">&#10003;</span>
      <span class="aviso__texto">
        <strong>${a.nome}</strong> ${a.acao}
        <small>${a.cidade}</small>
      </span>
      <button class="aviso__fechar" aria-label="Fechar aviso">&times;</button>`;

    aviso.querySelector('.aviso__fechar').addEventListener('click', () => aviso.remove());
    caixa.appendChild(aviso);

    setTimeout(() => aviso.classList.add('saindo'), 6000);
    setTimeout(() => aviso.remove(), 6600);
  };

  setTimeout(mostrar, 6000);
  setInterval(mostrar, 10000);
}

/* ===========================================================
   PIXEL (opcional)
   =========================================================== */
function iniciarPixel() {
  if (!CONFIG.pixelId) return;
  /* eslint-disable */
  !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
    t = b.createElement(e); t.async = !0; t.src = v;
    s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  fbq('init', CONFIG.pixelId);
  fbq('track', 'PageView');
}
function dispararPixel(evento) {
  if (CONFIG.pixelId && typeof fbq === 'function') fbq('track', evento);
}

/* ===========================================================
   START
   =========================================================== */
function iniciar() {
  $('[data-acao="comecar"]').addEventListener('click', () => {
    // Começa do zero: sem isso, respostas guardadas de uma passagem
    // anterior sobrevivem e a etapa aparece com uma opção já marcada.
    respostas = {};
    salvarRespostas();
    indice = 0;
    mostrarTela('quiz');
    desenharEtapa();
    dispararPixel('Lead');
  });
  $('[data-acao="voltar"]').addEventListener('click', voltar);
  $('[data-acao="reiniciar"]').addEventListener('click', reiniciar);

  ligarCheckout();
  iniciarPixel();
}

document.addEventListener('DOMContentLoaded', iniciar);
