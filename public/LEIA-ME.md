# Funil Rezas de Fé

Funil de quiz + VSL em HTML, CSS e JavaScript puro. Sem build, sem npm, sem framework.
Para publicar, basta jogar a pasta `funil/` em qualquer hospedagem estática
(Hostinger, Vercel, Netlify, cPanel, GitHub Pages).

## Fluxo

```
hero  ->  6 perguntas  ->  tela de análise  ->  vídeo (VSL)  ->  oferta
```

A oferta fica escondida até passarem os segundos configurados de vídeo.
A resposta da 1ª pergunta muda o título do resultado (4 caminhos diferentes).

## O que trocar

Tudo que é configuração está no topo de `assets/app.js`, no objeto `CONFIG`:

| Campo | O que faz |
|---|---|
| `video.tipo` | `youtube`, `vimeo`, `wistia`, `mp4` ou `vazio` |
| `video.id` | o ID do vídeo (ou o caminho do arquivo, se for `mp4`) |
| `segundosParaLiberarOferta` | quanto tempo de vídeo antes de mostrar o botão de compra (`0` = na hora) |
| `linkCheckout` | seu link de pagamento (Hotmart, Kiwify, Monetizze...) |
| `pixelId` | ID do Meta Pixel. Vazio = rastreamento desligado |

### Exemplo com YouTube

```js
video: { tipo: 'youtube', id: 'dQw4w9WgXcQ' },
```

### Exemplo com arquivo próprio

Coloque o arquivo em `funil/videos/vsl.mp4` e configure:

```js
video: { tipo: 'mp4', id: 'videos/vsl.mp4' },
```

## A página inicial (hero)

A imagem sangra na tela inteira e o texto senta por cima, na base. O degradê
que apaga o pé da foto até virar a cor do fundo está em `.hero__veu`, no CSS —
por isso não existe uma "borda" visível onde a imagem termina.

- **Imagem** — `images/arcanjo.webp`. Há uma segunda arte em `images/arcanjo-alt.webp`,
  é só trocar o nome no `index.html` se preferir aquela.
- **Miniaturas do quiz** — `images/opcao-*.webp`, 128 px cada, entre 1,4 e 2,4 kB.
  Se trocar por imagens suas, reduza antes: a arte original tinha 2048 px e 270 kB,
  e quatro delas somavam 713 kB só para aparecer num selo de 52 px.
- **Enquadramento** — se o rosto ficar alto ou baixo demais no seu celular, ajuste
  `object-position` em `.hero__arte img` (hoje `50% 18%`). O segundo número sobe
  ou desce a foto dentro do quadro.
- **Título, subtítulo, botão e versículo** — direto no `index.html`, na seção `tela--hero`.

## O quiz

São 7 etapas no array `ETAPAS`, em `assets/app.js`: 6 perguntas e a tela de áudio.
Cada etapa é um objeto. Para adicionar, remover ou reordenar perguntas, mexa só nesse array —
a barra de progresso, o Voltar e o Reiniciar se ajustam sozinhos à quantidade de etapas.

**Pergunta com miniatura:**

```js
{
  id: 'area',
  titulo: 'Sua pergunta aqui?',
  opcoes: [
    { imagem: 'images/opcao-familia.webp', texto: 'Texto da opção', valor: 'familia' },
  ],
}
```

**Pergunta com emoji** — troque `imagem` por `emoji`:

```js
{ emoji: '\u{1F4B8}', texto: 'Texto da opção', valor: 'nao-sobra' }
```

O `valor` da **primeira** pergunta define o resultado no fim do funil — os quatro
resultados possíveis estão no objeto `CAMINHOS`. Se criar um `valor` novo lá,
crie o caminho correspondente também.

### A tela de áudio

É a 7ª etapa (`tipo: 'audio'`), no meio do quiz: vêm 6 perguntas antes e 3 depois.

- **Áudio** — `funil/audio/mensagem.mp3`, apontado em `CONFIG.audioMensagem`.
- **Retrato** — `funil/images/mensageira.jpg`, apontado em `CONFIG.retratoMensagem`.
  Se o arquivo não existir, o player mostra um emoji no lugar e nada quebra.

O player é próprio, não usa biblioteca: play/pause, onda de 34 barrinhas que vão
acendendo conforme o áudio avança, e o Continuar embaixo. Ao seguir, o áudio é
pausado — senão a voz continuaria tocando por cima da próxima pergunta.

As frases acima do player estão em `linhas`, na própria etapa.

**Importante para a hospedagem:** o servidor precisa responder a requisições de
faixa (`Range`). Sem isso o navegador reporta a duração do MP3 como infinita e a
onda do player não anda. Toda hospedagem estática séria já faz isso; o
`serve.js` de desenvolvimento passou a fazer também.

## Textos

- **Perguntas do quiz** — array `ETAPAS` em `assets/app.js`
- **Títulos de resultado** — objeto `CAMINHOS`
- **Depoimentos** — array `DEPOIMENTOS`
- **Perguntas frequentes** — array `FAQ`
- **Hero, oferta, preço, garantia, rodapé** — direto no `index.html`

## Cores e fontes

Ficam nas variáveis no topo de `assets/style.css` (`:root`). Trocar `--ouro`
muda o dourado do site inteiro: botões, títulos, bordas e a chama da vela.

## Ver rodando na sua máquina

Na pasta acima desta:

```bash
node serve.js
```

Depois abra `http://localhost:4321`.

## Eventos de rastreamento já ligados

| Evento | Quando dispara |
|---|---|
| `PageView` | ao abrir a página |
| `Lead` | ao clicar em "Começar agora" |
| `ViewContent` | ao chegar na tela do vídeo |
| `AddToCart` | quando a oferta é revelada |
| `InitiateCheckout` | ao clicar no botão de compra |

## Antes de publicar

- Troque `linkCheckout` pelo link real — os botões estão apontando para um endereço de exemplo.
- Os depoimentos são de exemplo. Use depoimentos reais de clientes seus; depoimento
  inventado é problema com o CDC e com o gestor de anúncios.
- O rodapé já traz o aviso de que o material não substitui acompanhamento médico,
  psicológico, jurídico ou financeiro. Mantenha esse aviso: plataformas de anúncio
  reprovam página devocional que promete resultado material.
- Substitua `images/hero.svg` pela sua arte, se tiver.
